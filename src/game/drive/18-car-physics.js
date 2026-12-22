// @module: физика машины: модель, занос, шаг симуляции stepCar (первую строку build.mjs срезает; исходник — legacy v93)
    const driveMass = 1445, frontDist = 1.35, rearDist = 1.411, driveWB = frontDist + rearDist;
    const driveClamp = (v, a, b) => max(a, min(v, b));
    const respond = (x, y, k, h2) => x + (y - x) * (1 - exp(-h2 * k));
    const smoothEdge = (a, b, x) => {
      let f = sat((x - a) / (b - a));
      return f * f * (3 - 2 * f);
    };
    const gearRatios = [0, 11.45, 7.36, 5.09, 3.98, 3.1];
    const topSpeedKmh = 150;
    const upshiftRpm = [0, 5300, 5300, 5300, 4750];
    function roadAttitude(c) {
      const cb = cos(c.body), sb = sin(c.body);
      let front = 0, rear = 0, right = 0;
      for (const w2 of c.wheels) {
        const y = roadAt(c.s + cb * w2.z - sb * w2.b, c.x + sb * w2.z + cb * w2.b);
        if (w2.z > 0) front += y;
        else rear += y;
        right += y * w2.side;
      }
      c.roadY = roadAt(c.s, c.x);
      c.roadPitch = Math.atan2(front - rear, 2 * driveWB);
      c.roadRoll = Math.atan2(right, 2 * (0.735 + 0.7475));
    }
    function rallyProtection(metres) {
      return metres >= 1e4 && typeof endless !== "undefined" && endless;
    }
    function newCar(metres = 0) {
      let s = roadStation(metres);
      const car = {
        s,
        x: roadX(s),
        body: Math.atan(roadSlope(s)),
        u: 0,
        v: 0,
        t: 0,
        speed: 0,
        yawRate: 0,
        yawAcc: 0,
        ax: 0,
        az: 0,
        delta: 0,
        angle: 0,
        handRate: 0,
        turnHold: 0,
        gripMotion: 0,
        leftGrip: 0.025,
        hbPhase: 0,
        hbReach: 0,
        hbLift: 0,
        hbTap: 0,
        gas: 0,
        brake: 0,
        hand: 0,
        beta: 0,
        sprayL: 0,
        sprayR: 0,
        plumes: [snowPulse(-1), snowPulse(1)],
        rpm: 870,
        gear: 1,
        fromGear: 1,
        nextGear: 1,
        shift: -1,
        wait: 0,
        ht: 0,
        bounce: 0,
        bodyPitch: 0,
        bodyRoll: 0,
        pitchRate: 0,
        rollRate: 0,
        lean: 0,
        headX: 0,
        headZ: 0,
        polePower: 0,
        poleSide: 0,
        poleAge: 0,
        recoveryUnlocked: rallyProtection(metres),
        recoverableHit: false,
        impactDistance: 0,
        wakeAge: 2,
        crashing: false,
        crashed: false,
        crashAge: 0,
        crashSide: 0,
        crashDrag: 0,
        bankRise: 0,
        treeNote: 0,
        crashSpeed: 0,
        headLean: 0,
        leanSpeed: 0,
        contactLoad: 0,
        edgeLoad: 0,
        catchTime: 0,
        catchHold: 0,
        leftHold: 0,
        liftTime: 0,
        exitTime: 0,
        exitSide: 0,
        exitDrive: 0,
        exitGrip: 0,
        exitIntent: 0,
        seatBack: 0,
        seatRate: 0,
        pullArmed: true,
        pullTime: 0,
        pull: 0,
        driftSide: 0,
        driftPress: 0,
        driftReturn: 0,
        strikeSide: 0,
        strikeUp: 0,
        strikeRoll: 0,
        strikePitch: 0,
        hitHeading: 0,
        sideRate: 0,
        upRate: 0,
        tiltRate: 0,
        nodRate: 0,
        turnRate: 0,
        look: 0,
        roll: 0,
        rough: 0,
        correct: 0,
        frontSet: 0,
        reverseHold: 0,
        wallTime: 0,
        damage: 0,
        impact: 0,
        bank: 0,
        slide: 0,
        slideRange: 0,
        maxSlide: 0,
        bestAngle: 0,
        distance: metres,
        steerInput: 0,
        wheels: [0, 1, 2, 3].map((i) => ({
          side: i % 2 ? 1 : -1,
          z: i < 2 ? frontDist : -rearDist,
          b: (i % 2 ? 1 : -1) * (i < 2 ? 0.735 : 0.7475),
          rolling: 0,
          slip: 0,
          lat: 0,
          fz: 0,
          deep: 0,
          fx: 0,
          fy: 0
        }))
      };
      roadAttitude(car);
      return car;
    }
    function shiftTo(c, next) {
      c.shift = 0;
      c.fromGear = c.gear;
      c.nextGear = next;
      c.wait = 1.08;
    }
    const trunkBins = /* @__PURE__ */ new Map();
    function registerTree(x, s, radius, batch) {
      const tree = { x, s, radius };
      if (batch) batch.push(tree);
      else indexTrunk(tree);
    }
    function indexTrunk(tree) {
      const { s, radius } = tree;
      const reach = 2.6 + radius;
      for (let b = Math.floor((s - reach) / 8); b <= Math.floor((s + reach) / 8); b++) {
        if (!trunkBins.has(b)) trunkBins.set(b, []);
        trunkBins.get(b).push(tree);
      }
    }
    function replaceTreeBatches(batches) {
      trunkBins.clear();
      for (const trees of batches) for (const tree of trees) indexTrunk(tree);
    }
    function advanceBody(c, h2, rot) {
      c.treeNote = max(0, c.treeNote - h2);
      let hit = null;
      const speed = Math.hypot(c.u, c.v);
      c.body += rot;
      const off = abs(c.x - roadX(c.s));
      const steps = off < 3 ? 1 : max(1, Math.ceil((h2 * speed + 2.55 * abs(rot)) / 0.1));
      const dt = h2 / steps;
      const cb = cos(c.body), sb = sin(c.body);
      for (let j = 0; j < steps; j++) {
        c.s += dt * (c.u * cb - c.v * sb);
        c.x += dt * (c.u * sb + c.v * cb);
        if (off < 3) continue;
        const near = trunkBins.get(Math.floor(c.s / 8));
        if (!near) continue;
        for (const tree of near) {
          const dx = tree.x - c.x, ds = tree.s - c.s;
          if (abs(dx) > 3.1 || abs(ds) > 3.1) continue;
          const x = dx * cb - ds * sb, z = dx * sb + ds * cb;
          const bx = driveClamp(x, -0.705, 0.705), bz = driveClamp(z, -2.16, 2.13);
          const rx = x - bx, rz = z - bz, r = tree.radius + 0.17;
          const d2 = rx * rx + rz * rz;
          if (d2 >= r * r || d2 < 1e-14) continue;
          const d = sqrt(d2), nx = rx / d, nz = rz / d, depth = r - d + 1e-5;
          c.x -= (cb * nx + sb * nz) * depth;
          c.s -= (cb * nz - sb * nx) * depth;
          const arm = bz * nx - bx * nz;
          const closing = c.v * nx + c.u * nz + arm * c.yawRate;
          if (closing <= 0) continue;
          const incoming = Math.hypot(c.u, c.v);
          const nose = bz === 2.13 && nz > 0.6 && c.u > 0.55 * incoming && closing > 0.32 * incoming;
          const fatal = nose && incoming > 70 / 3.6;
          const push = 1.018 * closing / (1 + driveMass * arm * arm / 2480);
          c.v -= push * nx;
          c.u -= push * nz;
          c.yawRate = driveClamp(c.yawRate - push * arm * driveMass / 2480, -2.35, 2.35);
          if (closing > 0.4) c.treeNote = 1.25;
          if (!hit || closing > hit.closing) {
            hit = {
              closing,
              side: driveClamp(nx + 0.5 * bx * abs(nz), -1, 1),
              arm: bz / 2.16,
              strength: 1.88 * (1 - exp(-closing * 0.205))
            };
          }
          if (fatal && !c.crashing) {
            c.impactDistance = trackDistance(c.s);
            c.recoveryUnlocked ||= rallyProtection(c.impactDistance);
            c.recoverableHit = c.recoveryUnlocked;
            c.crashing = true;
            c.crashSide = driveClamp(x / 0.78, -1, 1);
            c.crashAge = 0;
            c.crashSpeed = 3.6 * incoming;
            c.crashDrag = 20;
            c.u *= 0.1;
            c.v *= 0.1;
            c.yawRate *= 0.35;
            c.contactLoad *= 0.2;
            c.pitchRate -= 0.44;
          }
        }
      }
      return hit;
    }
    function cornerExit(c, throttle, steer, raw, h2) {
      const enabled = c.gear > 0 && c.u > 15 && !c.crashing && c.bank < 0.34 && c.brake < 0.08 && c.hand < 0.06;
      if (!enabled) {
        c.liftTime = c.exitTime = c.exitSide = c.exitDrive = c.exitGrip = c.exitIntent = 0;
        return;
      }
      if (throttle < 0.13) {
        c.liftTime = min(0.6, c.liftTime + h2);
        c.exitTime = 0;
      } else if (throttle > 0.28) {
        if (c.liftTime >= 0.105 && abs(steer) > 0.46 && steer * c.delta > 0 && raw * steer > 0.12) {
          c.exitTime = 1.2;
          c.exitSide = Math.sign(steer);
          c.exitIntent = 0;
        }
        c.liftTime = 0;
      }
      const side = c.exitSide;
      if (raw * side < -0.06 || c.yawRate * side < -0.12 || c.beta * side > 0.055 || abs(c.beta) > 0.29) c.exitTime = 0;
      const pressing = smoothEdge(0.14, 0.8, throttle);
      const turn = smoothEdge(0.46, 0.87, steer * side);
      if (c.exitTime > 0) c.exitIntent = max(c.exitIntent, turn);
      const speed = smoothEdge(15, 21, c.u);
      const stable = 1 - smoothEdge(0.09, 0.24, abs(c.beta));
      const intent = 0.64 * c.exitIntent + 0.36 * turn;
      const target = intent * pressing * speed * smoothEdge(0, 0.59, c.exitTime) * stable;
      c.exitDrive = respond(c.exitDrive, target, target > c.exitDrive ? 24 : 17, h2);
      c.exitTime = max(0, c.exitTime - h2);
      const settling = smoothEdge(0.065, 0.19, abs(c.beta));
      c.exitGrip = respond(c.exitGrip, c.exitDrive, c.exitDrive > c.exitGrip ? 40 : 5 - 2 * settling, h2);
      if (c.exitDrive < 1e-4) c.exitDrive = 0;
      if (c.exitGrip < 1e-4) c.exitGrip = 0;
    }
    function slidePickup(c, throttle, braking, handbrake, h2) {
      const slip = abs(c.beta);
      if (c.gear <= 0 || c.crashing || braking > 0.04 || handbrake > 0.08) {
        c.pullTime = c.pull = 0;
        c.pullArmed = throttle < 0.13 || handbrake > 0.08 && c.pullArmed && c.gas < 0.72;
        return 0;
      }
      if (throttle < 0.13) {
        c.pullTime = 0;
        if (c.gas < 0.47) c.pullArmed = true;
      } else if (c.pullArmed && throttle > 0.26) {
        c.pullArmed = false;
        if (slip > 0.16 && c.speed > 3 && c.u > 0) c.pullTime = 1.15;
      }
      const envelope = smoothEdge(0, 0.37, c.pullTime);
      const target = envelope * smoothEdge(0.12, 0.85, throttle) * smoothEdge(0.04, 0.55, c.gas);
      c.pull = respond(c.pull, target, target > c.pull ? 30 : 22, h2);
      c.pullTime = max(0, c.pullTime - h2);
      if (c.pull < 1e-4) c.pull = 0;
      const forward = smoothEdge(0.01, 0.32, c.u / max(1, c.speed));
      return c.pull * forward * smoothEdge(0.165, 0.52, slip) * smoothEdge(3, 8, c.speed) * (1 - smoothEdge(0.04, 0.57, c.hand)) * (1 - smoothEdge(0.02, 0.35, c.brake));
    }
    function driftControl(c, input, raw, h2) {
      const slip = abs(c.beta);
      if (c.gear < 0 || c.speed < 3.5 || c.crashing || c.brake > 0.28) {
        c.driftSide = c.driftPress = c.driftReturn = 0;
        return 0;
      }
      if (input.handbrake > 0.08 && c.hand > 0.4 && abs(c.yawRate) > 0.12) {
        c.driftSide = slip > 0.055 ? Math.sign(c.beta) : -Math.sign(c.yawRate);
        c.driftPress = c.driftReturn = 0;
      }
      c.driftReturn = max(0, c.driftReturn - h2);
      if (!c.driftSide) return 0;
      const correction = c.driftSide * raw;
      if (input.handbrake > 0.08) c.driftPress = 0;
      else c.driftPress = driveClamp(c.driftPress + h2 * (correction > 0.38 ? smoothEdge(0.38, 0.93, correction) : -2.8), 0, 0.55);
      if (c.hand < 0.14 && (c.beta * c.driftSide < 0.052 || c.driftPress >= 0.54 || c.catchTime <= 0)) {
        c.driftReturn = 1.1;
        c.driftSide = c.driftPress = 0;
        return 0;
      }
      return (1 - smoothEdge(0.16, 0.54, c.driftPress)) * (1 - smoothEdge(0.405, 0.73, slip)) * smoothEdge(0.052, 0.15, slip) * smoothEdge(0, 0.7, c.catchTime) * (1 - smoothEdge(0.16, 0.82, c.hand)) * smoothEdge(3.5, 8, c.speed);
    }
    function settleImpact(c, h2) {
      c.t += h2;
      c.crashAge += h2;
      const decay = exp(-h2 * 12);
      c.ax *= decay;
      c.az *= decay;
      c.yawAcc *= decay;
      c.impact *= decay;
      c.seatBack *= decay;
      c.headX *= decay;
      c.headZ *= decay;
      c.look *= decay;
      c.rollRate += h2 * (-105 * c.bodyRoll - 16 * c.rollRate);
      c.pitchRate += h2 * (-145 * c.bodyPitch - 17 * c.pitchRate);
      c.bodyRoll += h2 * c.rollRate;
      c.bodyPitch += h2 * c.pitchRate;
      c.sprayL *= decay;
      c.sprayR *= decay;
      c.rpm = respond(c.rpm, 870 + 14 * sin(c.t * 11), 7, h2);
      headDynamics(c, 0, 0, 0, 0, h2);
    }
    function returnToRoad(c) {
      const pose = newCar(max(0, c.impactDistance - 4));
      const rolling = 5;
      for (const wheel of pose.wheels) wheel.rolling = rolling;
      Object.assign(c, pose, {
        t: c.t,
        bestAngle: c.bestAngle,
        maxSlide: c.maxSlide,
        recoveryUnlocked: true,
        wakeAge: 0,
        speed: rolling,
        u: rolling,
        rpm: rolling * 30.15 * gearRatios[1]
      });
    }
    function stepCar(c, input, h2) {
      if (c.crashed) {
        settleImpact(c, h2);
        if (typeof poleImpacts !== "undefined") poleImpacts.step(c, h2, c.x, c.s, c.body);
        if (c.recoverableHit && c.crashAge >= 4 - 1e-8) returnToRoad(c);
        return;
      }
      if (c.wakeAge < 2) {
        c.wakeAge = min(2, c.wakeAge + h2);
        if (c.wakeAge < 0.62) input = { steer: 0, brake: 0, throttle: 0, handbrake: 0, assist: input.assist };
      }
      const mass = driveMass, spd = c.speed;
      if (c.crashing) input = { brake: 0.32, steer: c.steerInput, throttle: 0 };
      c.t += h2;
      c.wait = max(0, c.wait - h2);
      let throttle = sat(input.throttle || 0), braking = sat(input.brake || 0);
      if (c.gear < 0) {
        if (throttle > 0.1 && c.u > -0.48) {
          c.gear = 1;
          c.shift = -1;
          c.wait = 0.45;
          c.reverseHold = 0;
        } else {
          let tmp3 = throttle;
          throttle = braking;
          braking = tmp3;
        }
      } else {
        if (braking > 0.55 && spd < 0.45 && throttle < 0.05) c.reverseHold += h2;
        else c.reverseHold = 0;
        if (c.reverseHold > 0.42) {
          c.gear = -1;
          c.shift = -1;
          c.wait = 0.45;
          c.reverseHold = 0;
          throttle = braking;
          braking = 0;
        }
      }
      if (c.shift >= 0) {
        c.shift += h2 / 0.59;
        if (c.shift >= 0.5) c.gear = c.nextGear;
        if (c.shift >= 1) c.shift = -1;
      } else if (c.gear > 0 && !c.wait) {
        if (c.gear < 5 && spd * 30.15 * gearRatios[c.gear] > upshiftRpm[c.gear]) shiftTo(c, c.gear + 1);
        else if (c.gear > 1 && spd * 30.15 * gearRatios[c.gear - 1] < 3560) shiftTo(c, c.gear - 1);
      }
      const reverse = c.gear < 0;
      c.gas = respond(c.gas, throttle, throttle > c.gas ? 7 : 13, h2);
      c.brake = respond(c.brake, braking, 16, h2);
      c.hand = respond(c.hand, sat(+input.handbrake || 0), input.handbrake ? 20 : 11, h2);
      const fast = smoothEdge(18.9, 25, c.u);
      const coasting = fast * (1 - smoothEdge(0.04, 0.55, c.gas)) * (1 - c.brake) * (1 - c.hand);
      c.frontSet = respond(c.frontSet, coasting, coasting > c.frontSet ? 10 : 2.08, h2);
      const set = fast * c.frontSet * (1 - smoothEdge(0.085, 0.2, abs(c.beta))) * (1 - c.hand);
      const offGas = c.frontSet * coasting * (1 - smoothEdge(0.105, 0.235, abs(c.beta)));
      const pickup = set * c.gas * smoothEdge(0.014, 0.073, abs(c.delta));
      let raw = driveClamp(input.steer || 0, -1, 1);
      c.catchTime = c.hand > 0.12 ? 2.85 : max(0, c.catchTime - h2);
      const drift = driftControl(c, input, raw, h2);
      const handRecovery = smoothEdge(0, 0.7, c.catchTime) * (1 - smoothEdge(0.04, 0.65, c.hand)) * smoothEdge(0.136, 0.48, abs(c.beta)) * smoothEdge(3, 10, spd) * (reverse ? 0 : 1);
      const slideSide = Math.sign(c.beta);
      const severe = reverse || c.crashing ? 0 : smoothEdge(0.26, 0.55, abs(c.beta)) * smoothEdge(1.4, 4.2, spd) * (1 - smoothEdge(0.04, 0.64, c.hand)) * smoothEdge(-0.48, 0.02, c.u / max(spd, 1));
      const manualCatch = severe * smoothEdge(0.035, 0.68, max(slideSide * raw, slideSide * c.steerInput));
      const recovery = max(handRecovery, manualCatch);
      const slideSpeed = input.assist === false || reverse || c.crashing ? 0 : smoothEdge(15, 25, spd) * smoothEdge(0.1, 0.3, abs(c.beta)) * (1 - smoothEdge(0.12, 0.55, c.hand));
      const easeIn = slideSpeed * smoothEdge(0, 0.55, raw * slideSide) * (1 - 0.22 * drift);
      const sustainedCatch = smoothEdge(0.38, 0.87, slideSide * c.steerInput);
      const digitalRate = raw === 0 ? 10 + 3.8 * recovery + 5.3 * manualCatch : (raw * c.steerInput < 0 ? 14 : 5.2) + recovery * 3.55 + manualCatch * (2.35 + 5.9 * sustainedCatch);
      c.steerInput = respond(c.steerInput, raw, (input.digital ? digitalRate : 18 + 4 * manualCatch) * (1 - 0.18 * easeIn), h2);
      const low = smoothEdge(0.5, 7, spd), maxLock = 0.066 + 0.497 / (1 + 0.012 * spd * spd);
      const slipHelp = input.assist === false || reverse ? 0 : low;
      const desiredAssist = slipHelp * driveClamp(0.66 * c.beta - 0.096 * c.yawRate, -0.36, 0.36) * smoothEdge(0.028, 0.22, abs(c.beta) + abs(c.yawRate) * 0.09);
      c.correct = respond(c.correct, desiredAssist * (1 - drift * (0.2 - 0.155 * c.gas)), 10, h2);
      const steer = c.steerInput;
      const catchInput = steer * slideSide;
      const caught = recovery * max(slipHelp, input.assist === false ? 0 : manualCatch) * smoothEdge(0.12, 0.76, catchInput) * (1 - 0.85 * drift);
      const gripRise = raw * slideSide > 0 ? min(caught, c.catchHold + 7.75 * h2) : 0;
      c.catchHold = max(gripRise, max(0, c.catchHold - h2 * mix(1.42, 0.82, smoothEdge(0.24, 0.86, c.catchHold)))) * (reverse || input.assist === false || input.handbrake ? 0 : 1);
      const unwind = driveClamp(abs(c.beta) - (0.21 + 0.06 * slideSpeed) * slideSide * c.yawRate, 0.085, 0.555);
      const driverLock = mix(mix(maxLock, 0.555, recovery), unwind, c.catchHold * smoothEdge(0, 0.6, catchInput));
      const blendedAssist = c.correct * (1 - max(c.catchHold, recovery) * smoothEdge(0, 0.82, abs(steer)));
      const manual = driverLock * steer * (0.64 + 0.36 * steer * steer) + blendedAssist;
      const aligned = catchInput > 0 ? max(severe, handRecovery) * smoothEdge(0, 0.15, slideSide * c.correct) : 0;
      const progressive = mix(c.correct, slideSide * mix(0.555, unwind, c.catchHold), abs(steer) ** 4.5);
      const adjusting = smoothEdge(0.02, 0.52, catchInput) * drift;
      const trimAngle = slideSide * min(0.52, 0.92 * abs(c.beta) + 0.015);
      const fine = mix(c.correct, trimAngle, smoothEdge(0, 1, catchInput));
      const turnBack = slideSide * c.yawRate;
      const settling = max(c.driftSide ? 1 : smoothEdge(0, 0.65, c.driftReturn), 0.48 * slideSpeed) * slipHelp * smoothEdge(0.06, 0.57, turnBack) * smoothEdge(0.04, 0.74, catchInput) * (1 - smoothEdge(0.27, 0.59, abs(c.beta)));
      const trimEnd = slideSide * max(0.028, abs(c.beta) - (0.14 + 0.07 * slideSpeed) * turnBack);
      const rackTarget = mix(mix(manual, progressive, aligned), fine, adjusting);
      const eased = mix(rackTarget, trimEnd, (0.81 + 0.1 * slideSpeed) * settling);
      const reserve = slideSpeed * smoothEdge(0.36, 0.92, catchInput) * (1 - smoothEdge(0.62, 1.05, abs(c.beta))) * (1 - 0.36 * drift);
      const request = driveClamp(eased * (1 - 0.13 * reserve), -0.555, 0.555);
      const rackSpeed = 1.72 + 1.08 * recovery + manualCatch * (0.42 + 0.76 * sustainedCatch);
      c.delta += driveClamp(request - c.delta, -h2 * rackSpeed, h2 * rackSpeed);
      const yawNeed = driveClamp(2.6 * abs(c.beta) - slideSide * c.yawRate, -0.65, 1);
      const growing = smoothEdge(0, 0.85, -slideSide * c.yawRate);
      const driftReserve = c.driftSide ? 0.29 * smoothEdge(0.26, 0.56, abs(c.beta)) * smoothEdge(0.025, 0.49, -slideSide * c.yawRate) * (1 - smoothEdge(0.12, 0.75, c.hand)) : 0;
      const driftExit = c.driftSide ? max(
        smoothEdge(0.29, 0.54, c.driftPress),
        1 - smoothEdge(0.052, 0.15, abs(c.beta)),
        1 - smoothEdge(0, 0.46, c.catchTime)
      ) * (1 - smoothEdge(0.14, 0.66, c.hand)) : smoothEdge(0, 0.75, c.driftReturn);
      const liftBite = 1 + 0.44 * manualCatch * growing * (1 - 0.65 * c.gas);
      const recoveryLoad = (catchInput > 0 ? recovery * catchInput * yawNeed * liftBite : 0.48 * handRecovery * catchInput) * (1 - 0.79 * drift);
      cornerExit(c, throttle, steer, raw, h2);
      const pull = slidePickup(c, throttle, braking, input.handbrake, h2);
      const cruise = -2.24 * Math.tanh(15.7 * c.delta / 2.24);
      const sustained = abs(raw) > 0.58 && raw * c.steerInput > 0;
      c.turnHold = sustained ? min(1.05, c.turnHold + h2) : max(0, c.turnHold - 3 * h2);
      const parking = (1 - smoothEdge(4.17, 6.11, spd)) * smoothEdge(0.34, 1.05, c.turnHold) * smoothEdge(0.1, 0.31, abs(c.delta));
      const target = mix(cruise, -15.7 * c.delta, parking);
      const error2 = target - c.angle;
      const winding = abs(target) > abs(c.angle) && target * c.angle >= 0;
      const rateLimit = winding ? mix(5.25, 3.24, parking) : 6.65;
      const response = 16.5 - 4 * parking;
      const travelLimit = min(rateLimit, sqrt(122 * abs(error2)));
      const desiredRate = driveClamp(0.99 * response * error2, -travelLimit, travelLimit);
      const slowing = (desiredRate - c.handRate) * c.handRate < 0;
      const acceleration = driveClamp((desiredRate - c.handRate) * response * 1.94, slowing ? -89 : -47, slowing ? 89 : 47);
      c.handRate += h2 * acceleration;
      const before = c.angle;
      c.angle += h2 * c.handRate;
      if (abs(error2) < 3e-5 && abs(c.handRate) < 1e-3) {
        c.angle = target;
        c.handRate = 0;
      }
      const rimStep = rimFromGrip(c.angle) - rimFromGrip(before);
      c.gripMotion = respond(c.gripMotion, smoothEdge(0.12, 2.4, abs(c.handRate)), 17, h2);
      if (input.handbrake > 0.08) c.hbTap = max(c.hbTap, 0.279 - 0.125 * c.hbPhase);
      c.hbTap = max(0, c.hbTap - h2);
      const grabbing = c.hbTap > 0 || input.handbrake > 0.08;
      c.hbPhase = driveClamp(c.hbPhase + h2 * (grabbing ? c.hbPhase < 1 ? 6.85 : 9.6 : c.hbPhase > 1 ? -10.6 : -5.85), 0, 2);
      c.hbReach = smoothEdge(0, 1, c.hbPhase);
      c.hbLift = smoothEdge(1, 2, c.hbPhase);
      const hold = c.hbReach > 0 || c.shift >= 0;
      if (hold && c.leftHold < 1) {
        const base = gripPose(before, -1, 0).pitch;
        c.leftGrip = mix(base, c.leftGrip, smoothEdge(0, 1, c.leftHold));
      }
      c.leftHold = hold ? 1 : max(0, c.leftHold - h2 / 0.16);
      if (c.leftHold > 0) c.leftGrip = driveClamp(c.leftGrip - rimStep, -1.67, 1.72);
      else c.leftGrip = gripPose(c.angle, -1, 0).pitch;
      const turn = c.delta, cb = cos(c.body), sb = sin(c.body);
      const ratio = reverse ? 10.3 : gearRatios[c.gear], cut = c.shift < 0 ? 1 : 1 - 0.73 * bell(c.shift, 0.49, 0.195);
      const rearSpin = 0.5 * (c.wheels[2].rolling + c.wheels[3].rolling);
      c.rpm = respond(c.rpm, max(860 + sin(c.t * 11) * 14, min(6750, abs(rearSpin) * 30.15 * ratio + max(0, 1 - spd / 6) * c.gas * 1660)), 14, h2);
      const torque = 195 + 43 * bell(c.rpm, 3900, 1880) - 36 * smoothEdge(5450, 6500, c.rpm);
      const limiter = reverse ? 1 - smoothEdge(4.1, 7, spd) : 1 - smoothEdge(topSpeedKmh - 3, topSpeedKmh + 3, spd * 3.6);
      const drive = (reverse ? -1 : 1) * min(5500, torque * ratio * 0.89 / 0.318) * c.gas * cut * limiter * (1 - 0.98 * c.hand) * (1 - 0.9 * c.brake) * (1 + max(0.5 * c.exitDrive, 0.38 * pull));
      const slideBrake = reverse || c.crashing || c.brake < 1e-4 || input.handbrake > 0.08 ? 0 : c.brake * smoothEdge(36, 60, spd * 3.6) * smoothEdge(0.102, 0.28, abs(c.beta)) * (1 - smoothEdge(0.04, 0.55, c.hand)) * smoothEdge(-0.8, 0, c.u / max(spd, 1));
      let brakeSupport = 0;
      let F = 0, L = 0, M = 0, rough = 0, bank = 0, compression = 0, weight = 0;
      let impulse = 0, hitDirection = 0, hitArm = 0, closing = 0;
      let rise = 0, riseRoll = 0, risePitch = 0, pack = 0;
      for (let i = 0; i < 4; i++) {
        const w2 = c.wheels[i], front = i < 2, b = w2.b, z = w2.z;
        const wx = c.x + cb * b + sb * z, ws = c.s + cb * z - sb * b, off = wx - roadX(ws);
        const edge = typeof roadSurface === "function" ? roadSurface(ws, off) : null;
        const beyond = abs(off) - (edge?.edge ?? 4.86);
        const loose = smoothEdge(-1.16, 0.19, beyond), deep = smoothEdge(-0.17, 0.8, beyond);
        const rut = edge ? edge.rut : bell(abs(off) - 0.78, 0, 0.26);
        const height = edge ? edge.height : 0.014 * sin(ws * 1.5 + off) + deep * 0.42;
        const ground = min(0.32, max(0, height - 0.014) * 0.61 * smoothEdge(-0.45, 0.14, beyond));
        w2.rise = ground;
        rise += ground * 0.25;
        riseRoll += ground * 0.25 * w2.side;
        risePitch += ground * 0.25 * z;
        pack += deep * 0.25;
        w2.deep = loose;
        bank = max(bank, deep);
        const steerAngle = front ? Math.atan2(Math.tan(turn), 1 - b * Math.tan(turn) / driveWB) : 0;
        const sn = sin(steerAngle), cs = cos(steerAngle), across = c.v + c.yawRate * z, forward = c.u - c.yawRate * b;
        const long = forward * cs + across * sn, lat = across * cs - forward * sn;
        const fz = max(420, mass * ((front ? rearDist : frontDist) * 9.81 + (front ? -1 : 1) * 0.52 * c.az) / driveWB * 0.5 - w2.side * mass * 0.52 * c.ax / (front ? 2.77 : 3.18));
        const mu = (0.583 + 0.026 * rut + 0.019 * sin(ws * 0.131) + 9e-3 * sin(ws * 0.333 + off) - 0.157 * loose) * (front ? 1 : 1.034);
        const bite = pull * (1 - 0.85 * deep);
        const cap = fz * mu * (front ? 1 + 0.031 * set + 0.035 * offGas + 0.18 * c.exitGrip : 1 + 0.034 * offGas + 0.31 * c.exitGrip + 0.32 * recoveryLoad + 0.18 * c.catchHold) * (1 + (front ? 0.17 : 0.21) * bite);
        const longitudinal = front ? cap : cap * (1 + 0.22 * bite);
        const angle = Math.atan2(lat, max(3.7, abs(long)));
        const hand = front ? 0 : c.hand;
        const direction = Math.tanh(long * 2.7);
        const brakeDemand = c.brake * (front ? 0.32 : 0.18) * mass * 7.7;
        const engineDrag = front ? 0 : (1 - c.gas) * (min(295, abs(long) * 14) + 106 * coasting);
        const diff = front ? 0 : driveClamp((rearSpin - w2.rolling) * 52, -340, 340);
        const share = 0.5 - driveClamp(0.024 * c.ax, -0.14, 0.14) * w2.side * c.exitDrive;
        const ask = (front ? 0 : share * drive + diff) - (engineDrag + brakeDemand) * direction;
        const slideReserve = front ? 0 : max(
          0.19 * c.exitGrip * smoothEdge(0.055, 0.185, abs(c.beta)),
          0.51 * max(c.catchHold, recovery * smoothEdge(0.025, 0.68, catchInput) * (1 - 0.8 * drift)),
          driftReserve,
          0.29 * driftExit
        );
        brakeSupport += mu * fz;
        const brakeLimit = front ? 0.93 : 0.93 - 0.34 * slideBrake;
        const driveForce = driveClamp(ask, -brakeLimit * longitudinal, (0.93 - slideReserve) * longitudinal);
        const balance = sqrt(max(0.01, 1 - (driveForce / longitudinal) ** 2));
        const flex = Math.tanh(angle * (front ? 14 * (1 + 0.066 * set + 0.048 * offGas) : 15.5 * (1 + 0.05 * offGas))) * (1 - 0.15 * smoothEdge(0.135, 0.51, abs(angle)));
        const resisting = front ? smoothEdge(0, 0.15, angle * slideSide) : 0;
        const lateral = -cap * balance * flex * (front ? 1 - 0.56 * recoveryLoad * resisting : 1 - 0.085 * pickup);
        const lock = -0.78 * cap / max(1.7, Math.hypot(lat, long));
        const fx2 = mix(driveForce, lock * long, hand), fy = mix(lateral, lock * lat, hand);
        const surfaceDrag = (0.014 + 0.047 * loose + (0.025 + 0.075 * smoothEdge(4, 17, spd)) * deep) * fz;
        const drag = surfaceDrag / max(1.8, Math.hypot(long, lat));
        const fl = fx2 * cs - fy * sn - drag * forward, fr = fy * cs + fx2 * sn - drag * across;
        F += fl;
        L += fr;
        M += fr * z - fl * b;
        const slipTarget = driveClamp(ask / longitudinal, -1, 1) * 0.091 + driveClamp((ask - driveForce) / longitudinal, -0.26, 0.59) * 0.98;
        w2.rolling = respond(w2.rolling, (long + slipTarget * max(3, abs(long))) * (1 - hand), 21, h2);
        w2.fz = fz;
        w2.fx = fx2;
        w2.fy = fy;
        w2.slip = (w2.rolling - long) / max(3, abs(long));
        w2.lat = angle;
        const textureHeight = mix(height, 7e-3, smoothEdge(-0.41, 0.2, beyond));
        rough += 0.25 * (textureHeight + 0.012);
        compression += 0.25 * textureHeight * z;
        weight += 0.25 * textureHeight * w2.side;
        if (beyond > -0.32) {
          const side = Math.sign(off), k = roadSlope(ws), Linv = side / Math.hypot(1, k);
          const nr = (cb + k * sb) * Linv, nf = (sb - k * cb) * Linv;
          const outward = max(0, across * nr + forward * nf);
          const face = smoothEdge(-0.32, 0.52, beyond) * (1 - smoothEdge(0.67, 1.3, beyond));
          const uphill = face * (0.135 + 0.035 * loose);
          const compaction = (0.26 * face + 0.26 * deep) * Math.tanh(outward / 3.3);
          const resistance = fz * (uphill + compaction);
          F -= resistance * nf;
          L -= resistance * nr;
          M -= resistance * (nr * z - nf * b);
          const shock = min(1.3, face * (0.18 + 0.13 * outward) + 0.092 * deep) * smoothEdge(1, 8, spd);
          if (shock > impulse) {
            impulse = shock;
            hitDirection = nr;
            hitArm = z / 1.41;
            closing = outward;
          }
        }
      }
      c.bankRise = rise;
      c.wallTime = pack > 0.075 ? c.wallTime + h2 : max(0, c.wallTime - 3 * h2);
      const plough = pack * (0.58 + 0.084 * spd) * mass / max(1.7, spd);
      F -= plough * c.u;
      L -= plough * c.v;
      if (pull > 0) {
        const available = pull * (1 - 0.83 * smoothEdge(0.12, 0.94, pack));
        const redirect = available * min(4.5, 1.1 * abs(c.v));
        F += mass * redirect * abs(c.v) / spd;
        L -= mass * redirect * Math.sign(c.v) * c.u / spd;
      }
      if (slideBrake > 0) {
        const extra = 0.5 * slideBrake * brakeSupport / spd;
        F -= extra * c.u;
        L -= extra * c.v;
      }
      F -= 0.448 * c.u * abs(c.u);
      L -= 0.84 * c.v * abs(c.v);
      if (!c.crashing) {
        const gravity = mass * 9.81 * smoothEdge(0.05, 0.46, spd);
        F -= gravity * sin(c.roadPitch);
        L -= gravity * cos(c.roadPitch) * sin(c.roadRoll);
      }
      M -= c.yawRate * (470 + 1700 * sat(abs(c.beta) * 2.5) + max(0, 4 - spd) * 375);
      const ax = L / mass, az = F / mass, yawAcc = M / 2480;
      const oldYaw = c.yawRate;
      c.yawRate = driveClamp(oldYaw + yawAcc * h2, -3.6, 3.6);
      const rot = 0.5 * h2 * (c.yawRate + oldYaw), co = cos(rot), si = sin(rot);
      const u2 = c.u + az * h2, v = c.v + ax * h2;
      c.u = u2 * co + v * si;
      c.v = v * co - u2 * si;
      if (c.brake > 0.09 && c.u * u2 < 0 && abs(c.u) < 0.2) c.u = 0;
      if (abs(c.u) < 0.065 && c.gas < 0.05 && spd < 0.14) {
        c.u = 0;
        c.v = 0;
        c.yawRate = 0;
      }
      if (c.crashing) {
        c.crashAge += h2;
        const brake = exp(-h2 * c.crashDrag);
        c.u *= brake;
        c.v *= brake;
        c.yawRate *= exp(-h2 * 12);
        if (c.crashAge >= 0.208) {
          c.u = 0;
          c.v = 0;
          c.yawRate = 0;
          c.crashed = true;
        }
      }
      const oldX = c.x, oldS = c.s, oldBody = c.body, oldU = c.u, oldV = c.v;
      const wasCrashing = c.crashing;
      const contact = advanceBody(c, h2, rot);
      if (contact && !wasCrashing && (c.crashing || contact.closing > 0.32)) {
        if (c.crashing || c.t - (c.lastTreeTouch ?? -1) > 0.22)
          registerImpact(c, "tree", c.crashing ? c.crashSide : contact.side, contact.closing, c.crashing);
        c.lastTreeTouch = c.t;
      }
      if (typeof poleImpacts !== "undefined") poleImpacts.step(c, h2, oldX, oldS, oldBody, oldU, oldV);
      if (contact && contact.strength > impulse) {
        impulse = contact.strength;
        hitDirection = contact.side;
        hitArm = contact.arm;
        closing = contact.closing;
      }
      if (c.s < -4) {
        c.s = -4;
        c.v = c.u = 0;
      }
      roadAttitude(c);
      c.speed = Math.hypot(c.u, c.v);
      c.distance = trackDistance(c.s);
      if (!c.crashing && !c.recoveryUnlocked) c.recoveryUnlocked = rallyProtection(c.distance);
      c.beta = Math.atan2(c.v, max(abs(c.u), 1.85));
      c.ax = respond(c.ax, driveClamp(ax, -16, 16), 16, h2);
      c.az = respond(c.az, driveClamp(az, -17, 17), 16, h2);
      c.yawAcc = respond(c.yawAcc, driveClamp(yawAcc, -14, 14), 19, h2);
      c.bank = bank;
      c.impact = respond(c.impact, impulse, impulse > c.impact ? 39 : 9, h2);
      const crossSpeed = c.v - rearDist * c.yawRate;
      c.sprayL = emitSnow(c, c.plumes[0], crossSpeed, max(c.wheels[0].deep, c.wheels[2].deep), h2);
      c.sprayR = emitSnow(c, c.plumes[1], crossSpeed, max(c.wheels[1].deep, c.wheels[3].deep), h2);
      const bob = driveClamp(rough, -0.037, 0.045) * 0.53 + 0.93 * rise;
      c.bounce += h2 * ((bob - c.ht) * 174 - 14 * c.bounce);
      c.ht += h2 * c.bounce;
      const rollGoal = driveClamp(c.ax * 78e-4 + weight * 0.19, -0.086, 0.086) + driveClamp(1.09 * riseRoll, -0.142, 0.142);
      const pitchGoal = driveClamp(c.az * 58e-4 + compression * 0.125, -0.066, 0.066) + driveClamp(0.439 * risePitch, -0.083, 0.083);
      c.rollRate += h2 * ((rollGoal - c.bodyRoll) * 99 - 14 * c.rollRate);
      c.pitchRate += h2 * ((pitchGoal - c.bodyPitch) * 122 - 15 * c.pitchRate);
      c.bodyRoll += h2 * c.rollRate;
      c.bodyPitch += h2 * c.pitchRate;
      c.rough = respond(c.rough, driveClamp(rough + 0.93 * rise - bob, -0.025, 0.025), 30, h2);
      c.headX = respond(c.headX, driveClamp(-43e-4 * c.ax, -0.04, 0.04), 8.4, h2);
      const forwardAccel = (c.speed - spd) / h2;
      const push = smoothEdge(0.2, 2.52, forwardAccel) * max(c.exitDrive, pull);
      c.seatRate += h2 * (178 * (0.022 * push - c.seatBack) - 23 * c.seatRate);
      c.seatBack = driveClamp(c.seatBack + c.seatRate * h2, 0, 0.022);
      c.headZ = respond(c.headZ, driveClamp(37e-4 * c.az, -0.036, 0.036), 9, h2);
      headDynamics(c, impulse, hitDirection, hitArm, closing, h2);
      c.look = respond(c.look, (-0.37 * driveClamp(c.beta, -0.39, 0.39) - 0.11 * c.yawRate) * smoothEdge(2, 10, c.u), 7.8, h2);
      c.roll = c.bodyRoll * 0.74;
      const slipping = abs(c.beta) > 0.102 && c.u > 6 && bank < 0.85;
      c.slide = respond(c.slide, slipping ? 1 : 0, slipping ? 16 : 6, h2);
      if (slipping) {
        c.slideRange += c.speed * h2;
        c.maxSlide = max(c.maxSlide, c.slideRange);
        c.bestAngle = max(c.bestAngle, abs(c.beta));
      } else if (c.slide < 0.08) c.slideRange = 0;
    }
    function snowPulse(side) {
      return {
        side,
        seed: side < 0 ? 642171 : 235173,
        age: 10,
        width: 0.28,
        strength: 0,
        cool: 0,
        loaded: false,
        shoulder: false,
        previous: 0
      };
    }
    function emitSnow(c, p, crossSpeed, depth, h2) {
      const sweep = p.side * crossSpeed;
      const movement = smoothEdge(1.7, 9.3, c.speed);
      const sideLoad = smoothEdge(0.65, 3.8, sweep) * movement;
      const digging = smoothEdge(0.1, 0.94, depth) * movement;
      const energy = max(sideLoad, digging);
      const shoulder = digging > 0.19, loaded = energy > 0.042;
      const hit = shoulder && !p.shoulder;
      p.age += h2;
      p.cool -= h2;
      if (loaded && (p.cool <= 0 || hit || !p.loaded && p.age > 0.38)) {
        const noise = () => (p.seed = Math.imul(p.seed, 1664525) + 1013904223 >>> 0) / 4294967296;
        p.age = 0;
        p.width = 0.31 + 0.2 * noise() + 0.084 * digging;
        p.strength = (0.74 + 0.26 * noise()) * (shoulder ? 0.94 : 0.85);
        p.cool = p.width + 0.23 + 0.68 * noise();
      }
      p.loaded = loaded;
      p.shoulder = shoulder;
      const f = p.age / p.width;
      const env = smoothEdge(0, 0.17, f) * (1 - smoothEdge(0.4, 1, f));
      const active = env * p.strength * sqrt(energy);
      p.previous = respond(p.previous, active, active > p.previous ? 26 : 13, h2);
      return p.previous < 15e-5 ? 0 : p.previous;
    }
    function upperGrip(p) {
      return 0.025 + min(p, 1.25) + 0.442 * Math.tanh(max(0, p - 1.25) / 0.442);
    }
    function rimFromGrip(a) {
      const p = abs(a);
      return Math.sign(a) * (upperGrip(min(p, 3.55)) - 0.025 + max(0, p - 3.55));
    }
    function gripPose(a, side, motion) {
      const p = abs(a), up = a * side >= 0;
      let pitch, release = 0;
      if (p <= 3.55) {
        const stretch = max(0, p - 0.54);
        const pickup = smoothEdge(2.24, 3.55, p);
        if (up) {
          pitch = upperGrip(p);
        } else {
          pitch = 0.025 - min(0.54, p) - 0.39 * Math.tanh(stretch * 2.7) + 1.745 * pickup;
          release = 4 * pickup * (1 - pickup);
        }
      } else {
        const cycle = (p - 3.55) % 4.26, pulling = cycle < 1.9;
        const q = pulling ? cycle : cycle - 1.9;
        const f = smoothEdge(0, pulling ? 1.9 : 2.36, q);
        if (pulling) pitch = up ? upperGrip(3.55) - 2.36 * f : 0.84 - q;
        else pitch = up ? upperGrip(3.55) - 2.36 + q : -1.06 + 1.9 * f;
        if (pulling === up) release = 4 * f * (1 - f);
      }
      return { pitch, release: release * motion };
    }
    function headDynamics(c, impact, side, arm, closing, h2) {
      const intensity = smoothEdge(1.7, 9, c.speed) * smoothEdge(0.12, 1, abs(c.v));
      const direction = Math.atan2(c.v, max(abs(c.u), 3.7));
      const want = 0.085 * Math.tanh(direction * 3.1) * intensity;
      c.leanSpeed += h2 * (183 * (want - c.headLean) - 21 * c.leanSpeed);
      c.headLean += h2 * c.leanSpeed;
      const rise = max(0, impact - c.contactLoad);
      const edgeL = max(c.wheels[0].deep, c.wheels[2].deep);
      const edgeR = max(c.wheels[1].deep, c.wheels[3].deep);
      const edge = max(edgeL, edgeR), edgeSign = edgeR > edgeL ? 1 : -1;
      const brush = max(0, edge - c.edgeLoad) * smoothEdge(2, 13, c.speed);
      c.edgeLoad = max(edge, c.edgeLoad * exp(-h2 * 4));
      c.contactLoad = max(impact, c.contactLoad * exp(-h2 * 5.2));
      const shock = rise * (0.83 + 0.28 * min(1.8, closing / 4.5));
      const push = shock * side + brush * 0.33 * edgeSign;
      const lift = shock + 0.36 * brush;
      const rumble = impact * min(1, c.speed / 8) * sin(2.07 * c.s + 3.1 * arm);
      c.sideRate += 0.76 * push;
      c.upRate += 0.94 * lift;
      c.tiltRate -= 1.38 * push;
      c.nodRate -= 1.45 * lift;
      c.turnRate += 0.91 * shock * arm * side;
      c.sideRate += h2 * (-860 * c.strikeSide - 19 * c.sideRate);
      c.upRate += h2 * (7.5 * rumble - 1590 * c.strikeUp - 20 * c.upRate);
      c.tiltRate += h2 * (-710 * c.strikeRoll - 16 * c.tiltRate);
      c.nodRate += h2 * (6.9 * rumble - 1320 * c.strikePitch - 20 * c.nodRate);
      c.turnRate += h2 * (-1080 * c.hitHeading - 19 * c.turnRate);
      c.strikeSide = driveClamp(c.strikeSide + h2 * c.sideRate, -0.03, 0.03);
      c.strikeUp = driveClamp(c.strikeUp + h2 * c.upRate, -0.031, 0.031);
      c.strikeRoll = driveClamp(c.strikeRoll + h2 * c.tiltRate, -0.064, 0.064);
      c.strikePitch = driveClamp(c.strikePitch + h2 * c.nodRate, -0.058, 0.058);
      c.hitHeading = driveClamp(c.hitHeading + h2 * c.turnRate, -0.04, 0.04);
    }
