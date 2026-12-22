// Физика падения придорожных столбов: расчёт knock (сила/потеря скорости/траектория
// падения), математика позы и сэмплирование столкновения машина↔столб.
// ES-модуль — источник истины; build собирает его esbuild'ом в IIFE
// `pole_physics_module`. Состояние (Map падающих столбов, применение к mesh,
// свет ламп) осталось в 20-м чанке. Golden: scripts/golden-pole.mjs.
//
// deps = {
//   math: { min, max, abs, sqrt, sin, cos, PI },
//   sat, mix, driveClamp, smoothEdge,
//   roadX, snowHeight(x, s) -> worldHeight снега в точке,
// }

export function createPolePhysics(deps) {
  const { min, max, abs, sqrt, sin, cos, PI } = deps.math;
  const { sat, mix, driveClamp, smoothEdge, roadX, snowHeight } = deps;

  function computeFall(p, c, speed, side, normal, u2, v) {
    const direct = sat(normal / max(0.1, speed));
    const strength = (0.12 + 0.88 * smoothEdge(0, 22, speed)) * (0.4 + 0.6 * direct);
    const loss = (0.045 + 0.185 * direct) * (0.48 + 0.52 * smoothEdge(0, 18, speed));
    const vx = (u2 * sin(c.body) + v * cos(c.body)) / speed, vs = (u2 * cos(c.body) - v * sin(c.body)) / speed;
    const offset = (p.x - c.x) * vs - (p.s - c.s) * vx;
    const outward = Math.sign(p.x - roadX(p.s));
    const sign2 = abs(offset) > 0.08 ? Math.sign(offset) : (Math.sign(vs) || 1) * outward;
    const skew = 0.36 * sign2, norm = 1 / Math.hypot(1, skew);
    const dx = (vx + skew * vs) * norm, ds = (vs - skew * vx) * norm;
    const slide = 0.2 + min(2.6, 0.078 * speed) * (0.56 + 0.44 * direct);
    const eject = sign2 * driveClamp(1.71 - abs(offset), 0.24, 1.71);
    const sx = slide * vx + eject * vs, ss = slide * vs - eject * vx;
    const skidTime = driveClamp(5.3 / speed, 0.125, 0.54);
    const x = p.x + sx, s = p.s + ss;
    const base = snowHeight(x, s) + 0.11;
    let grade = -1;
    for (const ratio of [0.25, 0.5, 0.75, 1]) {
      const r = p.height * ratio;
      grade = max(grade, (snowHeight(x + dx * r, s + ds * r) + 0.085 - base) / r);
    }
    if (p.bulb) {
      const reach = p.bulb.position.x;
      const tx = x + dx * p.height + reach * (1 - dx * dx), ts = s + ds * p.height - reach * dx * ds;
      grade = max(grade, (snowHeight(tx, ts) + 0.16 - base + reach * dx) / p.height);
    }
    const f = { s: p.s, dx, ds, sx, ss, skidTime, angle: PI / 2 - Math.atan(grade), base, age: 0, duration: 1.04 - 0.47 * strength };
    return { f, direct, loss, strength };
  }

  function poseMath(f) {
    const t = min(1, f.age / f.duration);
    const swing = t * (0.66 + 0.34 * t);
    const tau = max(0, f.age - f.duration);
    const bounce = 0.052 * sin(PI * min(1, tau / 0.186));
    const shift = 1 - (1 - min(1, f.age / f.skidTime)) ** 2;
    return { swing, bounce, shift };
  }

  // Сэмпл столкновения в момент t (0..1) между старой и новой позой машины.
  function poleSample(p, oldX, oldS, oldBody, c, t, u2, v, speed) {
    const r = 0.17 + (p.kind === "lamp" ? 0.15 : 0.14);
    const b = mix(oldBody, c.body, t), co = cos(b), si = sin(b);
    const dx = p.x - mix(oldX, c.x, t), ds = p.s - mix(oldS, c.s, t);
    const x = dx * co - ds * si, z = dx * si + ds * co;
    const bx = driveClamp(x, -0.705, 0.705), bz = driveClamp(z, -2.16, 2.13);
    const rx = x - bx, rz = z - bz, dd = rx * rx + rz * rz;
    if (dd > r * r) return null;
    const closing = dd > 1e-10 ? (v * rx + u2 * rz + (bz * rx - bx * rz) * c.yawRate) / sqrt(dd) : speed;
    return { closing, side: driveClamp(x / 0.88, -1, 1) };
  }

  return { computeFall, poseMath, poleSample };
}
