// @module: поза камеры водителя и отрисовка кадра (первую строку build.mjs срезает; исходник — legacy v93)
    const bodyOrientation = new T.Quaternion(), seatAxes = new T.Euler(), localSeat = V();
    const tilt = V(), headOrigin = V();
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    // Поза камеры водителя/импактов — ES-модуль src/modules/camera-math.mjs (golden: scripts/golden-camera.mjs).
    const stackedPanel = window.matchMedia("(max-width: 565px) and (orientation: portrait)");
    const cameraRig = camera_math_module.createCameraRig({
      cam, wc, bodyOrientation, seatAxes, headOrigin, cockpitMassCentre,
      driverCamera, reducedMotion, smoothEdge, mix, driverAxisX,
      activeFocal: () => activeFocal,
      lookUp: () => lookUp,
      userYaw: () => userYaw,
      userRoll: () => userRoll,
      inspectMirror: () => inspectMirror,
      panelBelow: () => stackedPanel.matches,
      pioneerFocus: () => window.pioneer.focus
    });
    const impactPose = cameraRig.impactPose;
    const cameraPose = cameraRig.cameraPose;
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
