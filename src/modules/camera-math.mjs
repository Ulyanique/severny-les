// Поза камеры водителя: базовая поза (наклон/болтанка/взгляд), pole- и
// crash-импакт позы (reach/dip/recoil/wobble), ветки titleShot/осмотра зеркал/
// фокуса Pioneer, мировая цепочка wc. Объекты Three и изменяемое состояние
// приборки инжектятся (геттерами — значения летят из чанка 29 каждый кадр).
// ES-модуль — источник истины, build собирает его esbuild'ом в IIFE
// `camera_math_module`.
// deps = { cam, wc, bodyOrientation, seatAxes, headOrigin, cockpitMassCentre,
//          driverCamera, reducedMotion, smoothEdge, mix, driverAxisX,
//          activeFocal: () => число, lookUp/userYaw/userRoll/inspectMirror: () => ...,
//          panelBelow: () => bool (панель зеркал под кадром), pioneerFocus: () => bool }
// Golden: scripts/golden-camera.mjs.

export function createCameraRig(deps) {
  const { sin, exp, abs, min, max, PI } = Math;
  const { cam, wc, bodyOrientation, seatAxes, headOrigin, cockpitMassCentre, driverCamera, reducedMotion, smoothEdge, mix, driverAxisX, activeFocal, lookUp, userYaw, userRoll, inspectMirror, panelBelow, pioneerFocus } = deps;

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
          mix(cam.rotation.x, -0.44 + 0.16 * smoothEdge(17.5, 35, activeFocal()), dip2),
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
    const narrow = smoothEdge(17.5, 35, activeFocal());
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
      -0.139 + driverCamera.pitch * PI / 180 + lookUp() + rough * 0.94 + 0.22 * st.bodyPitch - 0.24 * st.roadPitch + hit * st.strikePitch,
      st.look + userYaw() + hit * st.hitHeading,
      -0.24 * st.bodyRoll - 0.32 * st.roadRoll + rough * 0.61 + userRoll() - lean + hit * st.strikeRoll,
      "YXZ"
    );
    if (st.titleShot) {
      const f = st.titleShot;
      cam.position.set(f.x, f.y + rough * 0.25, f.z);
      cam.rotation.set(f.pitch + rough * 0.28, f.yaw, f.roll + rough * 0.12, "YXZ");
    } else if (inspectMirror()) {
      cam.position.set(driverAxisX + driverCamera.x * 0.01, 1.083 + driverCamera.y * 0.01, 0.14 - driverCamera.forward * 0.01);
      const dx = (inspectMirror() < 0 ? -0.632 : 1.283) - cam.position.x;
      const dz = 0.878 + cam.position.z;
      // Зеркало чуть левее центра: справа панель настроек. На телефоне в портрете она снизу.
      const aside = panelBelow() ? 0 : inspectMirror() < 0 ? 0.145 : 0.108;
      const yaw = Math.atan2(-dx, dz) - aside;
      cam.rotation.set(Math.atan2(1.04 - cam.position.y, Math.hypot(dx, dz)), yaw, 0, "YXZ");
    } else if (pioneerFocus()) {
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

  return { impactPose, cameraPose };
}
