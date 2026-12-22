// @module: цикл симуляции: input, driveTick, animate, titleFrame (первую строку build.mjs срезает; исходник — legacy v93)
      }, inputState = function() {
        if (window.pioneer.open || driverDesk?.open) return { steer: 0, throttle: 0, brake: 0, handbrake: 0, assist: assisted };
        let a = 0, gas = 0, brake = 0, hand = 0;
        let gp;
        if (desktopPad) {
          const state = desktopPad.read();
          if (state) return state;
        } else try {
          gp = Array.from(navigator.getGamepads?.() || []).find((p) => p && p.connected);
        } catch {
        }
        if (gp) {
          const b = (i) => gp.buttons[i]?.value || 0;
          const press = (i) => b(i) > 0.5 && !gamepadLast[i];
          if (press(9)) pause();
          else if (press(3)) restartGrid();
          else if (mode === "crash" && press(0)) restartGrid();
          else if (press(1)) driverWipe();
          gamepadLast = gp.buttons.map((bt) => bt.value > 0.5);
          const v = gp.axes[0] || 0;
          a = Math.sign(v) * sat((abs(v) - 0.092) / 0.908);
          gas = b(7);
          brake = b(6);
          hand = b(5);
          if (waitForTriggers) {
            if (gas <= 0.05 && brake <= 0.05) waitForTriggers = false;
            else gas = brake = 0;
          }
          if (mode === "ready" && (gas > 0.12 || brake > 0.12)) introGo();
        }
        const key = (a2, b) => +(keys.has(a2) || keys.has(b));
        const k = key("KeyD", "ArrowRight") - key("KeyA", "ArrowLeft");
        const held = key("KeyW", "ArrowUp");
        const axes = touchLayout?.axes;
        if (axes) {
          if (touchLayout.steering) a = axes.Steer;
          gas = max(gas, axes.Throttle);
        }
        if (readyGas && (held || key("KeyS", "ArrowDown") || gas > 0.05 || car.t > 1.55)) readyGas = false;
        return { steer: k || a, digital: !!k || !gp && !touchLayout?.steering, throttle: max(gas, held, readyGas ? 0.88 : 0), brake: max(brake, key("KeyS", "ArrowDown")), handbrake: max(hand, +keys.has("Space")), assist: assisted };
      }, refresh = function() {
        const m = endless ? max(0, car.distance) : driveClamp(car.distance, 0, routeLength), vel = car.speed * 3.6;
        get("kmh").textContent = Math.round(vel);
        get("gear").textContent = car.gear < 0 ? "R" : car.gear;
        if (revArc) updateDial();
        get("elapsed").textContent = display(car.t);
        get("meters").firstChild.nodeValue = endless ? formatDistance(m) : Math.floor(m) + " ";
        get("fill").style.width = (endless ? m % 1e3 / 10 : 100 * m / routeLength) + "%";
        let index, note;
        if (endless) {
          note = rally.note(m);
          index = note[0];
          get("rallyBest").textContent = previousBest ? highWater >= previousBest + 1 ? tr("\u041D\u043E\u0432\u044B\u0439 \u0440\u0435\u043A\u043E\u0440\u0434") : tr("\u0420\u0435\u043A\u043E\u0440\u0434 {0}", formatDistance(previousBest)) : tr("\u0411\u0435\u0441\u043A\u043E\u043D\u0435\u0447\u043D\u043E\u0435 \u0440\u0430\u043B\u043B\u0438");
        } else {
          index = stages.findIndex((q) => m < q[1] - 4);
          if (index < 0) index = stages.length - 1;
          note = stages[index];
        }
        const [apex, exit, side, speed] = note;
        if (index !== lastNote) {
          get("turnIcon").setAttribute("d", side === 0 ? "M7 29V4m1 1q5-4 10 0t9 0v12q-4 4-9 0t-10 0Z" : speed > 60 ? "M9 29V24Q9 18 15 13L24 4M14 4H24V14" : "M6 28V18Q6 10 14 10H27M20 3L27 10L20 17");
          get("turnIcon").style.transformOrigin = "center";
          get("turnIcon").style.transform = side < 0 ? "scaleX(-1)" : "";
          get("noteSpeed").textContent = side ? (phoneLayout ? "~ " : "\u2248 ") + unitText(speed, "\u043A\u043C/\u0447") : tr("\u0424\u0438\u043D\u0438\u0448");
          lastNote = index;
        }
        get("noteDistance").textContent = m >= apex - 6 && side ? tr(side > 0 ? "\u0412\u043F\u0440\u0430\u0432\u043E" : "\u0412\u043B\u0435\u0432\u043E") : unitText(Math.ceil(max(0, apex - m)), "\u043C");
        if (phoneLayout) get("noteSpeed").style.color = vel > speed + 5 && side ? "#ffab70" : "";
        else get("note").classList.toggle("fast", !!side && vel > speed + 5);
        let label = "", text = "";
        if (car.gear < 0) {
          label = "\u0417\u0430\u0434\u043D\u0438\u0439 \u0445\u043E\u0434";
          text = handheld ? "\u0413\u0430\u0437 \xB7 \u0432\u043F\u0435\u0440\u0451\u0434" : "W \xB7 \u0432\u043F\u0435\u0440\u0451\u0434";
        } else if (car.treeNote > 0) {
          label = "\u0423\u0434\u0430\u0440 \u0432 \u0434\u0435\u0440\u0435\u0432\u043E";
          text = handheld ? "\u0422\u043E\u0440\u043C\u043E\u0437 \xB7 \u0437\u0430\u0434\u043D\u0438\u0439 \u0445\u043E\u0434" : "S \xB7 \u0437\u0430\u0434\u043D\u0438\u0439 \u0445\u043E\u0434";
        } else if (car.slide > 0.19) {
          label = "\u0417\u0430\u043D\u043E\u0441";
          text = Math.round(abs(car.beta) * 180 / PI) + "\xB0  \xB7  " + unitText(car.slideRange.toFixed(1), "\u043C");
        } else if (car.hand > 0.2) {
          label = "\u0420\u0443\u0447\u043D\u0438\u043A";
        } else if (vel < 2 && !keys.has("KeyW") && !(touchLayout?.axes.Throttle > 0.05) && car.t > 1.5) {
          text = handheld ? "\u0423\u0434\u0435\u0440\u0436\u0438\u0432\u0430\u0439 \u0433\u0430\u0437" : "W \xB7 \u0433\u0430\u0437";
        } else if (practice) {
          label = "\u0422\u0440\u0435\u043D\u0438\u0440\u043E\u0432\u043A\u0430";
        } else if (!assisted) {
          label = "\u0411\u0435\u0437 \u043F\u043E\u043C\u043E\u0449\u0438";
        }
        get("stateLabel").textContent = tr(label);
        get("stateText").textContent = tr(text);
      }, driveTick = function(input) {
        if (endless) streamAround(car.s);
        const recovering = car.recoverableHit;
        const recycled = tracker.shift();
        stepCar(car, input, stepSize);
        updSnow.step(car);
        updateCar.step(car, stepSize);
        advanceGlass(car, stepSize);
        roadside.step(car, stepSize);
        ensureChevrons?.step?.(car, stepSize);
        put(recycled, car);
        if (recovering && !car.crashing) {
          userYaw = lookUp = userRoll = 0;
          nextRear = null;
          for (const sample of tracker) put(sample, car);
          tracker.push(recycled);
          return;
        }
        const prevKmh = tracker[2].lensKmh;
        recycled.lensKmh = driveClamp(recycled.lensKmh, prevKmh - 65 * stepSize, prevKmh + 65 * stepSize);
        tracker.push(recycled);
      }, stepSimulation = function(input) {
        const struck = car.crashing, opening = car.wakeAge < 1.32;
        if (endless && mode === "run" && !car.crashing) {
          if (rallyAssisted === null) rallyAssisted = input.assist !== false;
          else if (!rallyAssisted && input.assist !== false) {
            rallyAssisted = true;
            personal();
          }
        }
        if (mode === "run") movie.step(input);
        driveTick(input);
        if (!endless && mode === "run" && !practice) rankedRun?.checkpoint(car.distance, car.t, input);
        if (endless && mode === "run") {
          highWater = max(highWater, car.distance);
          saveDistance();
        }
        if (car.crashing && !struck) {
          get("hud").hidden = true;
          get("toast").hidden = true;
          drag = null;
          if (car.recoverableHit) {
            readyGas = false;
            closeDriveHints();
          }
          document.body.classList.add("impact");
        }
        if (opening && car.wakeAge >= 1.32) {
          document.body.classList.remove("impact");
          get("hud").hidden = mode !== "run";
          readyGas = false;
          lastNote = -1;
          if (mode === "run" && showHUD) refresh();
        }
        if (mode === "run" && car.crashed && !car.recoverableHit && car.crashAge >= 1.08) {
          crash();
          return;
        }
        if (!endless && car.distance >= routeLength && !car.crashing) finish();
      }, rearDue = function(now) {
        const hits = poleImpacts.fallen + roadside.motion.fallen + (ensureChevrons?.motion.fallen ?? 0);
        const first = nextRear === null || hits !== previousHits;
        if (!first && now + (lightPhone ? 2.5 : 0.1) < nextRear) return false;
        previousHits = hits;
        nextRear = (first || now >= nextRear + rearPeriod ? now : nextRear) + rearPeriod;
        return true;
      }, draw = function(f, now = null, exporting = false) {
        interpolate(current, tracker[2], tracker[3], f);
        interpolate(older, tracker[0], tracker[1], f);
        const full = exporting || mode === "mirrors";
        const rear = full ? "full" : now === null || rearDue(now) ? "lite" : null;
        drawDrive(current, older, rear, exporting);
        poleImpacts.presented();
        if (enteringRace && !exporting && mode === "run") {
          enteringRace = false;
          audioDrive.enterRace();
          showPioneerHint();
        }
      }, animate = function(now) {
        if (lifetime.signal.aborted) return;
        if (movie.blocked || contextLost) {
          clockLast = now;
          requestAnimationFrame(animate);
          return;
        }
        const elapsed = driveClamp((now - clockLast) * 1e-3, 0, 0.083);
        clockLast = now;
        const input = inputState();
        if (!drag && abs(userYaw) + abs(lookUp) > 1e-4 && mode !== "pause" && !tuning(mode) && mode !== "crash") {
          userYaw *= exp(-5.2 * elapsed);
          lookUp *= exp(-5.2 * elapsed);
          dirty = true;
        }
        if (mode === "run") {
          if (atGrid) {
            if (input.throttle <= 0.05 && input.brake <= 0.05) {
              if (dirty) {
                draw(1);
                if (showHUD) refresh();
                dirty = false;
              }
              audioDrive.sync();
              carry = 0;
              requestAnimationFrame(animate);
              return;
            }
            if (!exportingMovie && (endless || !practice)) rankedRun = onlineBoard.start(endless ? "rally" : "sprint");
            atGrid = false;
            waitForTriggers = false;
            frameDeadline = null;
            frameStats.previous = null;
          }
          const paint = presentDue(now);
          if (paint) trackFrames(now);
          carry += elapsed;
          while (carry >= stepSize && mode === "run") {
            carry -= stepSize;
            stepSimulation(input);
          }
          audioDrive.sync();
          if (paint || mode !== "run") {
            draw(mode === "run" ? sat(carry / stepSize) : 1, now);
            if (showHUD && !car.crashing) refresh();
            dirty = false;
          }
        } else if (mode === "crash") {
          carry += elapsed;
          if (carry >= 1 / 30 || dirty) {
            while (carry >= stepSize) {
              carry -= stepSize;
              stepSimulation(input);
            }
            draw(sat(carry / stepSize));
            dirty = false;
          }
        } else if (mode === "ready" || returnMode === "ready" && (mode === "pause" || mode === "audio")) {
          if (mode === "ready" || dirty) titleFrame(now);
        } else {
          if (mode === "ready" && (input.steer || input.handbrake || abs(car.angle) > 1e-4 || abs(car.steerInput) > 1e-4 || car.hand > 1e-4 || car.hbPhase > 0 || car.gripMotion > 1e-3)) {
            carry += elapsed;
            while (carry >= stepSize) {
              carry -= stepSize;
              const old = tracker.shift();
              stepCar(car, { ...input, throttle: 0, brake: 0 }, stepSize);
              car.t = 0;
              put(old, car);
              tracker.push(old);
            }
            dirty = true;
          }
          if (dirty) {
            draw(1);
            dirty = false;
          }
        }
        if (mode === "audio") audioDrive.sync();
        requestAnimationFrame(animate);
      }, takeSettings = function() {
        return {
          inscription: lastLantern ? { name: driverBook.name, language: langCode() } : null,
          camera: { ...driverCamera },
          speed: { ...speedLens },
          mirrors: { ...mirrorSettings },
          optics: bypass ? [0, 0, 0] : lensInputs.map((x) => +x.value),
          audio: audioDrive.preset()
        };
      }, setView = function(p) {
        Object.assign(driverCamera, p.camera);
        Object.assign(speedLens, p.speed);
        updateCar.setMirrors(p.mirrors.height, p.mirrors.size);
        applyLens(p.optics);
      }, takeSnapshot = function() {
        const saved = structuredClone({ car, tracker, userYaw, lookUp, userRoll });
        const resetParts = [glassSolver.checkpoint(), updSnow.checkpoint(), updateCar.checkpoint(), roadside.checkpoint(), poleImpacts.checkpoint()];
        if (ensureChevrons?.checkpoint) resetParts.push(ensureChevrons.checkpoint());
        if (lastLantern) resetParts.push(updateLanternWords.checkpoint());
        return () => {
          const copy = structuredClone(saved);
          car = copy.car;
          streamAround(car.s);
          tracker.splice(0, tracker.length, ...copy.tracker);
          userYaw = copy.userYaw;
          lookUp = copy.lookUp;
          userRoll = copy.userRoll;
          for (const restore of resetParts) restore();
        };
      }, primeDrive = function() {
        const target = renderer.getRenderTarget();
        const preview = {}, prior = {}, samples = [];
        put(preview, car);
        put(prior, car);
        try {
          renderer.setRenderTarget(landscape);
          renderer.compile(world, wc);
          if (lastLantern) {
            selectLanternCurve(true);
            try {
              renderer.compile(world, wc);
            } finally {
              selectLanternCurve(false);
            }
          }
          renderer.setRenderTarget(cockpit);
          renderer.compile(room, cam);
          for (const mesh of [roadside.mesh, ensureChevrons?.mesh]) {
            if (!mesh) continue;
            const sample = new T.InstancedMesh(mesh.geometry, mesh.material, 1);
            sample.setMatrixAt(0, new T.Matrix4().makeTranslation(car.x, car.roadY, 6 - car.s));
            sample.frustumCulled = false;
            samples.push(sample);
            world.add(sample);
          }
          const water = u.bladeWater.value;
          water.needsUpdate = true;
          renderer.initTexture(water);
          water.addUpdateRange(0, water.image.width * 4);
          water.needsUpdate = true;
          renderer.initTexture(water);
          preview.angle = 0.47;
          preview.t = 0.34;
          preview.prime = true;
          wipeNow(0);
          drawDrive(preview, prior);
        } finally {
          for (const sample of samples) {
            world.remove(sample);
            sample.dispose();
          }
          renderer.setRenderTarget(target);
          resetGlass();
          updateCar.reset();
        }
      }, presentDue = function(now) {
        if (!frameLimit) return true;
        const gap = 1e3 / frameLimit;
        if (frameDeadline != null && now + 0.7 < frameDeadline) return false;
        frameDeadline = (frameDeadline == null || now >= frameDeadline + gap ? now : frameDeadline) + gap;
        return true;
      }, titleFrame = function(now) {
        if (document.hidden) return;
        if (lastShot !== null && now - lastShot < 1e3 / (phoneLayout ? 18 : 30) - 0.6 && !dirty) return;
        const dt = lastShot == null ? 0 : driveClamp((now - lastShot) / 1e3, 0, 0.08);
        lastShot = now;
        shotClock += dt;
        if (!shotLens) shotLens = createMenuGlass(T, renderer, canvas);
        if (!shotCar) shotCar = newCar(18);
        const st = shotCar;
        const phase = shotClock % 90, dist = 18 + phase * 22.2;
        st.distance = dist;
        st.s = roadStation(dist);
        streamAround(st.s);
        st.x = roadX(st.s);
        st.body = Math.atan(roadSlope(st.s));
        st.u = st.speed = 22.2;
        st.rpm = 3290;
        st.gear = 3;
        st.titleShot = { x: 0.17, y: 1.021, z: -0.627, pitch: 0.257, yaw: -0.52, roll: -0.045, focal: 14 };
        if (!shotReady) waterClock = 0;
        const waterTarget = shotReady ? waterClock + dt : 1.25;
        while (waterClock < waterTarget - 1e-7) {
          const h2 = Math.min(stepSize, waterTarget - waterClock);
          st.t = waterClock += h2;
          advanceGlass(st, h2);
        }
        st.t = waterClock;
        roadAttitude(st);
        const pose = { ...driverCamera };
        try {
          Object.assign(driverCamera, { focal: st.titleShot.focal, x: 0, y: 0, forward: 0, pitch: 0 });
          drawDrive(st, st, "lite", false);
          shotLens(shotClock, 1);
        } finally {
          Object.assign(driverCamera, pose);
        }
        if (phase < 1.2 || phase > 88.8 || canvas.style.opacity) {
          const a = shotClock < 1.2 ? 1 : Math.min(1, phase / 1.2, (90 - phase) / 1.2);
          canvas.style.opacity = a < 1 ? String(a) : "";
        }
        shotReady = true;
        dirty = false;
