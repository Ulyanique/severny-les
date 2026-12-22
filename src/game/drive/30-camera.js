// @module: поза камеры водителя и отрисовка кадра (первую строку build.mjs срезает; исходник — legacy v93)
    const bodyOrientation = new T.Quaternion(), seatAxes = new T.Euler(), localSeat = V();
    const tilt = V(), headOrigin = V();
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    function impactPose(st) {
      const age = st.crashAge;
      if (driverCamera.shake === 0) return;
      if (!(age > 0)) {
        if (st.polePower > 0) {
          const t = st.poleAge, weight = st.polePower * min(1, driverCamera.shake) * (reducedMotion.matches ? 0.13 : 1);
          const rebound = smoothEdge(0.35, 0.52, t) * (1 - smoothEdge(0.52, 0.72, t));
          const reach2 = weight * (0.48 * smoothEdge(0, 0.14, t) * (1 - smoothEdge(0.14, 0.49, t)) - 0.045 * rebound);
          const dip2 = weight * (0.46 * smoothEdge(0.015, 0.17, t) * (1 - smoothEdge(0.17, 0.53, t)) - 0.035 * rebound);
          cam.position.z = mix(cam.position.z, -0.341, reach2);
          cam.position.y = mix(cam.position.y, 0.978, dip2);
          cam.position.x += 0.035 * reach2 * st.poleSide;
          cam.rotation.set(
            mix(cam.rotation.x, -0.44 + 0.16 * smoothEdge(17.5, 35, activeFocal), dip2),
            cam.rotation.y + 0.035 * reach2 * st.poleSide,
            cam.rotation.z - 0.08 * dip2 * st.poleSide,
            "YXZ"
          );
        }
        return;
      }
      const severity = smoothEdge(70, 115, st.crashSpeed);
      const side = st.crashSide;
      const amount = min(1, driverCamera.shake) * (reducedMotion.matches ? 0.13 : 1);
      const contact = 0.248 - 0.055 * severity;
      const forward = smoothEdge(0, contact, age);
      const dip = smoothEdge(0.032, contact + 0.045, age);
      const hit = max(0, age - contact), rest = smoothEdge(0.24, 1.22, hit);
      const recoil = st.recoverableHit ? 0 : (1 - exp(-hit * 18)) * exp(-hit * 3.1) * (1 + 0.25 * sin(20 * hit));
      const wobble = st.recoverableHit ? 0 : sin(hit * 27) * exp(-9 * hit);
      const reach = amount * forward, down = amount * dip;
      const offset = 0.021 * side + 9e-3 * sin(2.2 * side + 0.7);
      cam.position.x = mix(cam.position.x, driverAxisX + offset + 0.015 * side * rest, reach);
      cam.position.y = mix(cam.position.y, 1.003 - 0.025 * severity - 0.027 * rest + 0.03 * recoil - 8e-3 * wobble, down);
      cam.position.z = mix(cam.position.z, -0.326 - 0.015 * severity + 0.093 * recoil + (st.recoverableHit ? -5e-3 : 0.013) * rest, reach);
      const narrow = smoothEdge(17.5, 35, activeFocal);
      const nod = -0.416 - 0.044 * severity - 0.047 * rest + 0.168 * recoil - 0.058 * wobble + 0.175 * narrow;
      cam.rotation.set(
        mix(cam.rotation.x, nod, down),
        mix(cam.rotation.y, 0.036 * side + 0.027 * rest, reach),
        mix(cam.rotation.z, -0.105 * side - 0.065 * rest + 0.053 * side * wobble, down),
        "YXZ"
      );
    }
    function cameraPose(st) {
      const motion = smoothEdge(0.2, 14, st.speed), distance = st.s;
      const lean = driverCamera.lean * st.headLean, hit = driverCamera.shake;
      const rough = motion * (85e-5 * sin(1.74 * distance) + 145e-5 * sin(distance * 0.81) + 32e-4 * sin(distance * 0.46) + 0.085 * st.rough);
      cam.position.set(
        driverAxisX + driverCamera.x * 0.01 + st.headX + 2e-3 * motion * sin(distance * 0.243) + 0.205 * lean + hit * st.strikeSide,
        1.083 + driverCamera.y * 0.01 + rough - 0.102 * lean * lean + hit * st.strikeUp,
        0.14 - driverCamera.forward * 0.01 + st.headZ + st.seatBack - 0.016 * abs(st.look) + hit * 0.26 * st.strikePitch
      );
      cam.rotation.set(
        -0.139 + driverCamera.pitch * PI / 180 + lookUp + rough * 0.94 + 0.22 * st.bodyPitch - 0.24 * st.roadPitch + hit * st.strikePitch,
        st.look + userYaw + hit * st.hitHeading,
        -0.24 * st.bodyRoll - 0.32 * st.roadRoll + rough * 0.61 + userRoll - lean + hit * st.strikeRoll,
        "YXZ"
      );
      if (st.titleShot) {
        const f = st.titleShot;
        cam.position.set(f.x, f.y + rough * 0.25, f.z);
        cam.rotation.set(f.pitch + rough * 0.28, f.yaw, f.roll + rough * 0.12, "YXZ");
      } else if (inspectMirror) {
        cam.position.set(driverAxisX + driverCamera.x * 0.01, 1.083 + driverCamera.y * 0.01, 0.14 - driverCamera.forward * 0.01);
        const dx = (inspectMirror < 0 ? -0.632 : 1.283) - cam.position.x;
        const dz = 0.878 + cam.position.z;
        const yaw = Math.atan2(-dx, dz) - (inspectMirror < 0 ? 0.145 : 0.108);
        cam.rotation.set(Math.atan2(1.04 - cam.position.y, Math.hypot(dx, dz)), yaw, 0, "YXZ");
      } else if (window.pioneer.focus) {
        cam.position.set(0.191, 0.925, -0.108);
        cam.rotation.set(-0.356, -0.174, 0, "YXZ");
      } else impactPose(st);
      bodyOrientation.setFromEuler(seatAxes.set(st.roadPitch + st.bodyPitch, -st.body, st.roadRoll + st.bodyRoll, "YXZ"));
      wc.quaternion.multiplyQuaternions(bodyOrientation, cam.quaternion);
      headOrigin.set(st.x, cockpitMassCentre.y + 0.217 + st.ht + st.roadY, -st.s);
      wc.position.copy(cam.position).sub(cockpitMassCentre).applyQuaternion(bodyOrientation).add(headOrigin);
      wc.updateMatrixWorld();
      cam.updateMatrixWorld();
    }
    const skyBase = new T.Color(), sortedLights = [];
    const darkLampSlots = Array.from({ length: 6 }, (_, i) => new T.Vector4(0, 4096, 4096 + 32 * i, -1));
    const curvedMaterials = /* @__PURE__ */ new Set();
    if (lastLantern) world.traverse((o) => {
      const m = o.material;
      if (m?.isShaderMaterial && (m.uniforms.forestAlbedo || m.uniforms.roadProfile)) curvedMaterials.add(m);
    });
    let curveProgram = false;
    function selectLanternCurve(active) {
      if (active === curveProgram) return;
      curveProgram = active;
      for (const mat of curvedMaterials) {
        if (active) mat.defines.LANTERN_CURVE = 1;
        else delete mat.defines.LANTERN_CURVE;
        mat.needsUpdate = true;
      }
    }
    const updateLanternWords = createLanternWords(T, world);
    function updateScene(st) {
      if (lastLantern) {
        presentLanternArc(st);
        selectLanternCurve(lanternArc.value.w > 0);
        updateLanternWords(st, wc);
      }
      const { x, s, t, body } = st;
      const aim = lightUniforms.aim.value.set(0, 0, -1).applyQuaternion(bodyOrientation);
      lightUniforms.beamUp.value.set(0, 1, 0).applyQuaternion(bodyOrientation);
      lightUniforms.car.value.set(x, 0.85 + st.ht + st.roadY, -s).addScaledVector(aim, 0.53);
      lightUniforms.airTime.value = t;
      lightUniforms.unshadowedMist.value = detail.mobileDrive;
      lightUniforms.fogSamples.value = detail.fog ? 2 : 6;
      sortedLights.length = 0;
      for (const lamp of allLamps) if (!lamp.disabled) sortedLights.push(lamp);
      const rankLamp = (L) => {
        const back = L.z + s;
        return abs(back) + (back > 70 ? forwardLampExtra * 2.7 : 0);
      };
      sortedLights.sort((a, b) => rankLamp(a) - rankLamp(b) || b.z - a.z);
      while (sortedLights.length < 6) sortedLights.push(darkLampSlots[sortedLights.length]);
      for (let i = 0; i < 6; i++) lightUniforms.lamps.value[i].copy(sortedLights[i]);
      st.sorted = sortedLights;
      const sky = 0.45 + 0.21 * cos(0.031 * s - 0.46) + 0.12 * sin(0.069 * s);
      lightUniforms.skyGlow.value = sky;
      lightUniforms.clearing.value = smoothEdge(1, 23, (gladeWidth(s, -1) + gladeWidth(s, 1)) * 0.5);
      world.background = skyBase.setRGB(0.035 + 0.104 * sky, 0.044 + 0.106 * sky, 0.061 + 0.109 * sky);
      updRoad.ensure?.(s);
      updForest(t, s);
    }
    const visibleFrame = { x: 0, y: 0, top: 0 };
    function updateFrameBounds(stage) {
      const sw = stage.clientWidth, sh = stage.clientHeight;
      const aspect2 = sw && sh ? sw / sh : 16 / 9;
      visibleFrame.x = Math.max(0, 0.5 * (1 - aspect2 * 9 / 16));
      const y = Math.max(0, 0.5 * (1 - 16 / (9 * aspect2)));
      const offset = Math.max(0, y - 0.112);
      visibleFrame.top = y - offset;
      visibleFrame.y = y + offset;
      stage.style.setProperty("--framing-offset", offset * 100 + "%");
      if (lightPhone && !offline && cockpit.width === 1216) sizeDrive(cockpit.width);
    }
    function clipDrive(target, margin, crop) {
      target.scissorTest = false;
      if (!crop) return;
      const x = Math.max(0, Math.floor(target.width * (crop.x - margin)) - 2);
      const y = Math.max(0, Math.floor(target.height * (crop.y - margin)) - 2);
      const top = Math.max(0, Math.floor(target.height * (crop.top - margin)) - 2);
      target.scissor.set(x, y, target.width - 2 * x, target.height - top - y);
      target.scissorTest = !!(x || y);
    }
    function renderDriveFrame(st, prior, rear = "lite", exporting = false) {
      const crop = handheld && !exporting && detail.crop ? visibleFrame : null;
      const border = Math.max(u.fringe.value, u.softEdge.value) > 1e-3 ? 0.013 : 0;
      clipDrive(cockpit, 0.015 + border, outputRect ? null : crop);
      clipDrive(landscape, 0.08 + border, outputRect ? null : crop);
      const t = st.t;
      setDriveFocal(prior.lensKmh ?? prior.speed * 3.6);
      cameraPose(prior);
      u.previous.value.multiplyMatrices(wc.projectionMatrix, wc.matrixWorldInverse);
      setDriveFocal(st.lensKmh ?? st.speed * 3.6);
      cameraPose(st);
      u.previous.value.multiply(wc.matrixWorld).multiply(wc.projectionMatrixInverse);
      u.localBeam.value.extractRotation(cam.matrixWorld).multiply(cam.projectionMatrixInverse);
      updateScene(st);
      updRoad.wind(renderer, st.s, t);
      updSnow(st);
      updateShadows(st);
      handShutter.begin(st, prior);
      updateCar(st, rear);
      u.tick.value = t;
      u.view.value = st.look + userYaw;
      u.peek.value = +peek;
      u.rallyFlash.value = st.recoverableHit ? smoothEdge(0, 0.15, st.crashAge) * (1 - smoothEdge(0.23, 0.94, st.crashAge)) * (reducedMotion.matches ? 0.4 : 1) : 0;
      u.eyelids.value = st.recoverableHit ? smoothEdge(2, 3.9, st.crashAge) : st.wakeAge < 1.32 ? 1 - smoothEdge(0.14, 1.32, st.wakeAge) : 0;
      u.spray.value.set(st.sprayL, st.sprayR);
      belowDash.quaternion.copy(wc.quaternion).multiply(rotationInv.copy(cam.quaternion).invert());
      belowDash.position.copy(wc.position).sub(offsetEye.copy(cam.position).applyQuaternion(belowDash.quaternion));
      belowDash.visible = !peek;
      updRoad(t, st.s, wc);
      cacheFog(wc);
      renderer.setRenderTarget(landscape);
      if (detail.trees && !exporting) updForest.renderFront(renderer, wc);
      else renderer.render(world, wc);
      belowDash.visible = false;
      drawBonnet(peek);
      drawCockpit(t, peek);
      handShutter.draw();
      updateMeter(st);
      if (!peek) flushFilm(t);
      captureLens(fx, cockpit.width, cockpit.sensorHeight || cockpit.height, crop);
    }
    function drawDrive(st, prior, rear = "lite", exporting = false) {
      const saved = detail;
      if (exporting) detail = originalDetail;
      try {
        renderDriveFrame(st, prior, rear, exporting);
      } finally {
        detail = saved;
      }
    }
