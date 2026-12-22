// Моушн придорожных маркеров-делиниаторов: удар (strike), полёт/приземление
// (update с пробами снега по углам), ремап при стриминге, чекпоинты. Состояние
// (down/moving) инкапсулировано фабрикой; Three (Vector3/Quaternion) и снег
// инжектятся. ES-модуль — источник истины, build собирает его esbuild'ом в
// IIFE `marker_motion_module`.
// deps = { Vector3, Quaternion, snowHeight(x, s), registerImpact }
// Golden: scripts/golden-marker.mjs.

export function createMarkerMotion(deps) {
  const { Vector3, Quaternion, snowHeight, registerImpact } = deps;

  function makeMarkerMotion(markers, write, capacity = markers.length) {
    const { sin: sin2, cos: cos2, hypot, min: min2, max: max2, abs: abs2, exp: exp2 } = Math;
    const down = new Uint8Array(capacity), moving = [];
    const up = new Vector3(0, 1, 0);
    const snow = snowHeight;
    let count = 0, lastX, lastS, lastYaw;
    function stand(p, i) {
      write(i, p.x, p.y, p.z, new Quaternion().setFromAxisAngle(up, p.yaw));
    }
    function reset() {
      down.fill(0);
      moving.length = count = 0;
      lastX = void 0;
      markers.forEach(stand);
    }
    function remap(previous) {
      const flags = down.slice(), indices = new Int32Array(capacity).fill(-1);
      down.fill(0);
      count = 0;
      for (let i = 0; i < markers.length; i++) {
        const old = previous[i];
        if (old < 0) {
          stand(markers[i], i);
          continue;
        }
        indices[old] = i;
        down[i] = flags[old];
        count += down[i];
      }
      for (let i = moving.length - 1; i >= 0; i--) {
        const index = indices[moving[i].i];
        if (index < 0) moving.splice(i, 1);
        else moving[i].i = index;
      }
    }
    function strike(i, body, cb, sb, dx, ds) {
      const x = dx * cb - ds * sb, z = dx * sb + ds * cb;
      const bx = max2(-0.705, min2(0.705, x)), bz = max2(-2.16, min2(2.13, z));
      const rx = x - bx, rz = z - bz, d2 = rx * rx + rz * rz;
      if (d2 > 0.238 * 0.238) return;
      const p = markers[i], d = Math.sqrt(d2);
      const vx = body.v + body.yawRate * bz, vz = body.u - body.yawRate * bx;
      const speed = hypot(vx, vz);
      if (speed < 1e-6) return;
      const nx = d > 1e-6 ? rx / d : vx / speed, nz = d > 1e-6 ? rz / d : vz / speed;
      const wx = cb * nx + sb * nz, ws = cb * nz - sb * nx;
      const a = cos2(p.yaw), b = sin2(p.yaw);
      if (d > 0.17 + 0.0625 * abs2(a * wx + b * ws) + 0.026 * abs2(b * wx - a * ws)) return;
      const closing = vx * nx + vz * nz;
      if (closing <= 0) return;
      const push = 0.65 * closing + 0.28 * speed;
      const ax = 0.47 * (cb * vx + sb * vz) + push * wx, as = 0.47 * (cb * vz - sb * vx) + push * ws;
      const scale = 1 / hypot(ax, as), tx = ax * scale, ts = as * scale;
      const hit = min2(42, 0.82 * closing + 0.18 * speed);
      down[i] = 1;
      count++;
      if (!body.crashing) registerImpact(body, "marker", max2(-1, min2(1, x / 0.88)), hit);
      moving.push({
        i,
        x: p.x,
        s: p.s,
        tx,
        ts,
        axis: new Vector3(-ts, 0, -tx),
        yaw: new Quaternion().setFromAxisAngle(up, p.yaw),
        theta: 0,
        omega: 1.75 + 1.12 * hit,
        slide: 0.58 * hit,
        lift: 0,
        vy: min2(0.94, max2(0, hit - 4) * 0.045),
        landed: false
      });
    }
    function update(m, h2) {
      const drag = exp2(-(m.landed ? 14 : 7.6) * h2);
      const run = m.slide * h2 * (1 + drag) * 0.5;
      m.slide *= drag;
      m.x += m.tx * run;
      m.s += m.ts * run;
      m.vy -= 9.81 * h2;
      m.lift += m.vy * h2;
      if (m.lift < 0) {
        m.lift = 0;
        m.vy = 0;
      }
      m.omega += h2 * (13.6 * sin2(m.theta) - 0.9 * m.omega);
      m.theta += m.omega * h2;
      let stop = Math.PI * 0.5;
      if (m.theta > 0.6 || m.landed) {
        for (let j = 0; j < 2; j++) {
          const span = sin2(stop), dx = m.tx * span, ds = m.ts * span;
          const rise = snow(m.x + dx * 1.01, m.s + ds * 1.01) - snow(m.x - dx * 0.14, m.s - ds * 0.14);
          stop = Math.atan2(1.15 * span, rise);
        }
        if (m.theta >= stop || m.landed) {
          m.theta = stop;
          m.omega = 0;
          m.landed = true;
        }
      }
      const q = new Quaternion().setFromAxisAngle(m.axis, m.theta).multiply(m.yaw);
      const done = m.landed && m.slide < 0.012 && m.lift === 0;
      let y = snow(m.x, m.s);
      if (m.theta > 0.6 || m.landed) {
        const dx = sin2(m.theta) * m.tx, ds = sin2(m.theta) * m.ts, dy = cos2(m.theta);
        const release = m.landed ? 1 : min2(1, (m.theta - 0.6) / max2(0.1, min2(0.55, stop - 0.6)));
        let support = -Infinity;
        const corner = new Vector3(), samples = done ? 24 : m.landed ? 12 : 4;
        for (let i = 0; i < 4; i++) {
          corner.set(i & 1 ? 0.0625 : -0.0625, 0, i & 2 ? 0.026 : -0.026).applyQuaternion(q);
          const x = m.x + corner.x, s = m.s - corner.z;
          for (let j = 0; j <= samples; j++) {
            const r = -0.14 + 1.15 * j / samples;
            support = max2(support, snow(x + dx * r, s + ds * r) - corner.y - dy * r);
          }
        }
        y += (support - 8e-3 - y) * release;
      }
      write(m.i, m.x, y + m.lift, -m.s, q);
      return done;
    }
    function step(car, h2) {
      const x = car.x, s = car.s, yaw = car.body;
      const prev = lastX !== void 0 && abs2(lastX - x) < 1 && abs2(lastS - s) < 1 && abs2(lastYaw - yaw) < 0.2;
      const x0 = prev ? lastX : x, s0 = prev ? lastS : s, a0 = prev ? lastYaw : yaw;
      lastX = x;
      lastS = s;
      lastYaw = yaw;
      let lo = 0, hi = markers.length;
      const start = min2(s, s0) - 2.55, end = max2(s, s0) + 2.55;
      while (lo < hi) {
        const mid = lo + hi >> 1;
        if (markers[mid].s < start) lo = mid + 1;
        else hi = mid;
      }
      for (let i = lo; i < markers.length && markers[i].s <= end; i++) {
        const p = markers[i];
        if (down[i] || p.x < min2(x0, x) - 2.55 || p.x > max2(x0, x) + 2.55) continue;
        const n = max2(1, Math.ceil((hypot(x - x0, s - s0) + 2.55 * abs2(yaw - a0)) / 0.075));
        for (let j = 1; j <= n && !down[i]; j++) {
          const f = j / n, a = a0 + (yaw - a0) * f;
          strike(i, car, cos2(a), sin2(a), p.x - x0 - (x - x0) * f, p.s - s0 - (s - s0) * f);
        }
      }
      if (!moving.length) return false;
      for (let i = moving.length - 1; i >= 0; i--) if (update(moving[i], h2)) moving.splice(i, 1);
      return true;
    }
    function checkpoint() {
      const saved = structuredClone({ down, count, lastX, lastS, lastYaw });
      const copy = ({ axis, yaw, ...motion }) => ({ ...motion, axis: axis.clone(), yaw: yaw.clone() });
      const active = moving.map(copy);
      return () => {
        down.set(saved.down);
        ({ count, lastX, lastS, lastYaw } = saved);
        moving.length = 0;
        for (const m of active) moving.push(copy(m));
      };
    }
    reset();
    return { step, reset, remap, checkpoint, get active() {
      return moving.length;
    }, get fallen() {
      return count;
    } };
  }

  return makeMarkerMotion;
}
