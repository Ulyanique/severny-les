// @module: стекло: снег/слякоть и решатель щёток (первую строку build.mjs срезает; исходник — legacy v93)
    const slushLimit = 384, waterLineLimit = 2400;
    function makeGlassSnow(rubber, collected) {
      const patches = [], lines = [];
      const gates = [{}, {}];
      let seed, autoAt;
      const rand = () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296;
      function reset() {
        seed = 130419;
        autoAt = Infinity;
        patches.length = lines.length = 0;
        for (const g of gates) Object.assign(g, { last: -10, ready: true, peak: 0, time: Infinity });
      }
      function checkpoint() {
        const snap = structuredClone({ seed, autoAt, gates, patches, lines });
        return () => {
          const q = structuredClone(snap);
          seed = q.seed;
          autoAt = q.autoAt;
          for (const [a, b] of [[gates, q.gates], [patches, q.patches], [lines, q.lines]]) {
            a.length = 0;
            for (const item of b) a.push(item);
          }
        };
      }
      function put(pane, t, x, y, r, side) {
        if (patches.length >= slushLimit) return;
        const f = rand(), phase = rand() * 6.283185;
        patches.push({
          pane,
          start: t,
          x,
          y,
          anchorX: x,
          anchorY: y,
          r,
          side,
          dryAt: 6.56 + f * 0.55 + min(0.58, r * 30),
          ice: pane ? 0 : 1,
          vx: 0,
          vy: 0,
          phase,
          spread: 0.66 + 0.67 * rand(),
          wander: rand() * PI * 2,
          mobility: 0.68 + 0.7 * rand(),
          bead: (pane ? 1 : 0.79) * min(58e-4, r * (0.27 + 0.12 * rand()))
        });
      }
      function scatter(t, side, amount) {
        const load = smoothEdge(0.14, 0.81, amount);
        const clusters = 2 + Math.floor(load * 3.3 + rand());
        for (const pane of [0, side]) {
          for (let k = 0; k < clusters + (pane ? 1 : 0); k++) {
            const y = pane ? 0.055 + 0.174 * rand() : 0.089 + 0.232 * rand();
            const x = pane ? 0.398 + rand() * (0.493 - y * 0.55) : side < 0 ? -0.275 + rand() * 0.157 : 0.481 + rand() * (0.244 - 0.24 * y);
            const radius = (0.011 + 0.013 * rand()) * (0.73 + 0.53 * load) * (pane ? 0.9 : 1);
            const when = t + rand() * 0.165 + (pane ? 0 : 0.043);
            put(pane, when, x, y, radius, side);
            const fragments = 5 + Math.floor(6 * rand());
            for (let j = 0; j < fragments; j++) {
              const a = rand() * PI * 2, far = j >= 3;
              const radiusScale = far ? 0.075 + 0.248 * rand() : 0.26 + 0.44 * rand();
              const d = radius * (far ? 1.5 + 3.1 * rand() : 0.48 + 0.85 * rand());
              put(
                pane,
                when + rand() * (far ? 0.068 : 0.023),
                x + d * cos(a),
                y + 0.69 * d * sin(a),
                max(18e-4, radius * radiusScale),
                side
              );
            }
          }
        }
        if (!Number.isFinite(autoAt)) autoAt = t + 4.38;
      }
      function impact(st) {
        for (let i = 0; i < 2; i++) {
          const g = gates[i], v = i ? st.sprayR : st.sprayL;
          if (v < 0.068) g.ready = true;
          if (v > 0.153 && g.ready && st.t - g.last > 1.15) {
            g.last = st.t;
            g.time = st.t + 0.168;
            g.peak = v;
            g.ready = false;
          }
          if (g.time !== Infinity) {
            g.peak = max(g.peak, v);
            if (st.t >= g.time) {
              scatter(st.t, i ? 1 : -1, g.peak);
              g.time = Infinity;
            }
          }
        }
      }
      function hit(p, lo, hi) {
        for (let j = 0; j < 2; j++) {
          const a = threadAngle(p.x, p.y, blades[j]);
          if (a < 0 || a < lo || a > hi) continue;
          if (p.bead) {
            const b = blades[j], r = Math.hypot(p.x - b.pivotX, p.y - b.pivotY);
            const wet = min(45e-4, p.bead);
            rubber.pickup(j, r, wet);
            collected[j] += (wet / 25e-4) ** 3;
          }
          return true;
        }
        return false;
      }
      function run(p, t, dt, wind, forward, sideFlow, response) {
        const wet = smoothEdge(0.34, 0.97, 1 - p.ice);
        const slide = smoothEdge(72e-5, 39e-4, p.bead) * p.mobility * wet;
        const pin = 0.76 + 0.24 * sin(p.phase + 11 * t + 24 * p.x);
        const drift = sin(p.wander + 4.3 * t + p.x * 28) + 0.35 * sin(p.phase * 2 + 10 * t);
        const air = wind * slide * pin;
        const vx = p.pane ? -0.285 * air * forward : air * (0.08 * p.side - sideFlow + 0.021 * drift);
        const vy = p.pane ? -0.046 * slide + 0.023 * air + 0.018 * drift * slide : -0.04 * slide + (0.134 + 0.018 * drift) * air * forward;
        p.vx += (vx - p.vx) * response;
        p.vy += (vy - p.vy) * response;
        p.x += dt * p.vx;
        p.y += dt * p.vy;
        const dx = p.x - p.anchorX, dy = p.y - p.anchorY;
        if (dx * dx + dy * dy > 52e-4 ** 2) {
          const d = Math.hypot(dx, dy);
          if (lines.length < waterLineLimit) lines.push({
            x: p.x - 0.5 * dx,
            y: p.y - 0.5 * dy,
            pane: p.pane,
            r: max(68e-5, p.bead * (0.275 + 0.052 * drift)),
            len: 0.5 * d + 115e-5,
            ang: Math.atan2(dx, dy),
            start: t,
            life: 0.46 + 0.46 * p.spread,
            phase: p.phase
          });
          p.anchorX = p.x;
          p.anchorY = p.y;
          p.bead *= exp(-d * 0.93);
        }
      }
      function advance(st, dt, wiping, lo, hi) {
        const t = st.t;
        let n = 0;
        for (const l of lines) {
          if (t - l.start > l.life || !l.pane && wiping && hit(l, lo, hi)) continue;
          lines[n++] = l;
        }
        lines.length = n;
        n = 0;
        if (!patches.length) return;
        const u2 = st.u ?? st.speed, wind = min(2.5, (u2 / 21) ** 2), forward = Math.sign(u2);
        const sideFlow = 0.092 * sin(st.beta), response = 1 - exp(-dt * 12);
        for (const p of patches) {
          const age = t - p.start;
          if (age < 0) {
            patches[n++] = p;
            continue;
          }
          if (age > p.dryAt || !p.pane && wiping && hit(p, lo, hi)) continue;
          p.ice = p.pane ? 0 : 1 - smoothEdge(0.035, 0.5, age);
          if (p.ice < 0.67) run(p, t, dt, wind, forward, sideFlow, response);
          if (p.y < -0.01 || p.y > 0.542 || p.x < (p.pane ? -0.12 : -0.49) || p.x > 1.12) continue;
          patches[n++] = p;
        }
        patches.length = n;
      }
      reset();
      return {
        patches,
        lines,
        checkpoint,
        reset,
        impact,
        advance,
        get nextWipe() {
          return autoAt;
        },
        swept() {
          autoAt = Infinity;
        }
      };
    }
    const strokeTime = 1.46;
    const paneTilt = 0.718, paneZ = 0.016, bladeRest = -0.4, bladeCant = 0.401;
    const bladeAlong = 0.284;
    const blades = [
      { pivotX: -0.195, pivotY: -0.053, bladeCross: 0.069, length: 0.428, sweep: 1.782 },
      { pivotX: 0.331, pivotY: -0.029, bladeCross: 0.045, length: 0.478, sweep: 1.89 }
    ].map((spec) => {
      const halfBlade = spec.length / 2, rMin = Math.hypot(bladeAlong - halfBlade, spec.bladeCross), rMax = Math.hypot(bladeAlong + halfBlade, spec.bladeCross);
      return { ...spec, halfBlade, rMin, rMax };
    });
    const sweepAngle = blades.map((b) => b.sweep);
    const glassDropLimit = 2048, glassTrailLimit = 6144;
    let glassSolver = null;
    function resetGlass() {
      glassSolver?.reset();
    }
    function wipeNow(t) {
      return glassSolver?.wipe(t) ?? false;
    }
    function advanceGlass(st, dt) {
      if (dt > 0) glassSolver?.advance(st, dt);
    }
    function bladePhase(t) {
      const elapsed = t - (glassSolver?.start ?? -Infinity);
      return elapsed > 0 && elapsed < strokeTime ? sin(PI * elapsed / strokeTime) ** 1.5 : 0;
    }
    function threadAngle(x, y, b) {
      const dx = x - b.pivotX, dy = y - b.pivotY, r = sqrt(dx * dx + dy * dy);
      if (r < b.rMin || r > b.rMax) return -1;
      return (Math.atan2(dy, dx) - Math.asin(min(0.999, b.bladeCross / r)) - bladeCant - bladeRest) / b.sweep;
    }
    function liveGlass(rubber) {
      const drops = Array.from({ length: glassDropLimit }, () => ({})), trails = Array.from({ length: glassTrailLimit }, () => ({}));
      const grid = new Int32Array(180 * 63);
      const sweepWindow = blades.map(() => ({ nx: 0, ny: 0, halfSpan: 0 }));
      let seed, airCarry, sprayCarry, dirty, driving, revision = 0;
      const rand = () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296;
      const smooth = (x) => {
        x = sat(x);
        return x * x * (3 - 2 * x);
      };
      const state = {
        drops,
        trails,
        count: 0,
        threads: 0,
        start: -Infinity,
        previous: -Infinity,
        strokeIndex: 0,
        left: 0.18,
        right: 0.18,
        reset,
        wipe,
        advance,
        checkpoint,
        get revision() {
          return revision;
        }
      };
      const collected = [0, 0];
      const snow = state.snow = makeGlassSnow(rubber, collected);
      function checkpoint() {
        const { count, threads, start, previous, left, right, strokeIndex } = state;
        const saved = structuredClone({ seed, airCarry, sprayCarry, dirty, driving, collected, drops, trails });
        const restoreRubber = rubber.checkpoint(), restoreSnow = snow.checkpoint();
        return () => {
          ({ seed, airCarry, sprayCarry, dirty, driving } = saved);
          Object.assign(state, { count, threads, start, previous, left, right, strokeIndex });
          Object.assign(collected, saved.collected);
          for (let i = 0; i < drops.length; i++) drops[i] = { ...saved.drops[i] };
          for (let i = 0; i < trails.length; i++) trails[i] = { ...saved.trails[i] };
          restoreRubber();
          restoreSnow();
          revision++;
        };
      }
      function strike(t, x, y, r, snow2, age = 0) {
        if (state.count >= glassDropLimit) return;
        const p = drops[state.count++];
        p.start = t - age;
        p.x = x;
        p.y = y;
        p.lastX = x;
        p.lastY = y;
        p.r = r;
        p.snow = snow2;
        p.freeze = 0.15 + 0.54 * rand() + snow2 * 0.13;
        p.gain = 0.52 + rand() * 0.91;
        p.seed = rand();
        p.phase = rand() * 2 * PI;
        p.vx = p.vy = 0;
        p.bias = (rand() - 0.5) * 0.37;
        p.ice = snow2 * (1 - smooth((age - 0.035) / p.freeze));
        if (x > -0.235 && x < 0.59 && y < 0.466) dirty += r * r * 374;
      }
      function reset() {
        seed = 285193;
        airCarry = sprayCarry = driving = dirty = 0;
        state.strokeIndex = 0;
        state.start = state.previous = -Infinity;
        state.count = state.threads = 0;
        state.left = state.right = 0.18;
        collected[0] = collected[1] = 0;
        rubber.reset();
        snow.reset();
        for (let j = 0; j < 364; j++) strike(
          0,
          -0.474 + 1.585 * rand(),
          0.017 + rand() * 0.5,
          74e-5 + 333e-5 * rand() ** 3.25,
          0.25 + 0.71 * rand(),
          0.02 + 2.68 * rand()
        );
        revision++;
      }
      function wipe(t) {
        if (!Number.isFinite(t) || t < state.start + strokeTime) return false;
        if (Number.isFinite(state.start)) state.strokeIndex = (state.strokeIndex + 1) % 3;
        state.previous = state.start;
        state.start = t;
        rubber.begin(t - state.previous - strokeTime);
        snow.swept();
        dirty = driving = 0;
        collected[0] = collected[1] = 0;
        revision++;
        return true;
      }
      function splash(t, left) {
        const u2 = rand() ** 1.41, x = left ? -0.436 + 0.462 * u2 : 0.971 - 0.495 * u2;
        const y = 0.012 + 0.466 * rand() ** 1.38, radius = 94e-5 + 432e-5 * rand() ** 2.5;
        strike(t, x, y, radius, 0.71 + 0.29 * rand());
        if (radius > 38e-4) for (let z = 0; z < 3; z++) {
          const a = rand() * 2 * PI, r = radius * (1.55 + 2.6 * rand());
          strike(t, x + r * cos(a), y + r * sin(a), 68e-5 + rand() * 12e-4, 0.91);
        }
      }
      function reversal(t) {
        for (let k = 0; k < 2; k++) {
          const { pivotX, pivotY, halfBlade, bladeCross } = blades[k];
          const a = sweepAngle[k] + bladeCant + bladeRest;
          const n = min(k ? 14 : 26, Math.round(collected[k] * 0.27));
          for (let j = 0; j < n; j++) {
            const along = bladeAlong + (2 * rand() - 1) * (halfBlade - 0.024), cross = bladeCross + 58e-4 + 22e-4 * rand();
            for (let h2 = 0; h2 < 3; h2++) {
              const f = along + 0.012 * (rand() - 0.5);
              strike(
                t,
                pivotX + f * cos(a) - cross * sin(a),
                pivotY + f * sin(a) + cross * cos(a),
                68e-5 + 183e-5 * rand() ** 2,
                0.12
              );
            }
          }
        }
      }
      function thread(p, t, distance) {
        if (state.threads >= glassTrailLimit) return;
        const q = trails[state.threads++];
        q.x = (p.x + p.lastX) * 0.5;
        q.y = (p.y + p.lastY) * 0.5;
        q.start = t;
        q.end = t + 0.54 + 0.65 * p.seed;
        q.s = p.seed;
        q.flow = 0.52 + 0.48 * sin(p.phase + 132 * q.y + 1.4 * sin(59 * q.x));
        q.r = max(68e-5, p.r * (0.122 + 0.127 * p.seed + 0.086 * q.flow));
        q.length = 0.5 * distance + 64e-5;
        q.a = Math.atan2(p.x - p.lastX, p.y - p.lastY);
        q.left = threadAngle(q.x, q.y, blades[0]);
        q.right = threadAngle(q.x, q.y, blades[1]);
      }
      function advance(st, dt) {
        const t = st.t, speed = max(0, st.speed), left = sat(st.sprayL), right = sat(st.sprayR);
        const v = min(1.48, speed / 21.5), pressure = v * v;
        const cross = -0.91 * sin(st.beta) + 0.026 * sin(4 * t);
        const air = 10 + 131 * v;
        airCarry += air * dt;
        while (airCarry >= 1) {
          airCarry--;
          strike(t, -0.474 + 1.585 * rand(), 0.017 + rand() * 0.5, 74e-5 + 333e-5 * rand() ** 3.25, 0.25 + 0.71 * rand());
        }
        const reachL = left * sqrt(left), reachR = right * sqrt(right), spray = reachL + reachR;
        snow.impact(st);
        sprayCarry += dt * 490 * min(1.32, spray);
        while (sprayCarry >= 1) {
          sprayCarry--;
          splash(t, rand() * spray < reachL);
        }
        const base = 0.18 + 0.104 * v;
        state.left = sat(state.left + dt * ((base - state.left) * 0.22 + left * (1 - state.left) * 2.65));
        state.right = sat(state.right + dt * ((base - state.right) * 0.22 + right * (1 - state.right) * 2.65));
        if (speed > 2.4 && !st.titleShot) {
          driving += dt * (0.4 + 0.6 * v);
          const due = Number.isFinite(snow.nextWipe) ? t >= snow.nextWipe : driving >= 6.8 || dirty >= 0.86;
          if (t - state.start > 2.4 && due) wipe(t);
        }
        const cycle = t - state.start;
        const wiping = cycle >= 0 && cycle < strokeTime + dt;
        const a0 = wiping ? bladePhase(t - dt) : 0, a1 = wiping ? bladePhase(t) : 0;
        const reversing = wiping && cycle >= strokeTime * 0.5 && cycle - dt < strokeTime * 0.5;
        const lo = min(a0, a1), hi = reversing ? 1 : max(a0, a1);
        if (wiping) for (let k = 0; k < 2; k++) {
          const w2 = sweepWindow[k], sweep = blades[k].sweep;
          const mid = (lo + hi) * 0.5 * sweep + bladeCant + bladeRest;
          w2.nx = -sin(mid);
          w2.ny = cos(mid);
          w2.halfSpan = (hi - lo) * 0.5 * sweep;
        }
        let n = 0;
        for (let i = 0; i < state.threads; i++) {
          const q = trails[i];
          if (q.end <= t || wiping && (q.left >= lo && q.left <= hi || q.right >= lo && q.right <= hi)) continue;
          if (i !== n) {
            trails[i] = trails[n];
            trails[n] = q;
          }
          n++;
        }
        state.threads = n;
        const ax = 1 - Math.pow(0.852, 80 * dt), ay = 1 - Math.pow(0.897, 80 * dt);
        grid.fill(-1);
        n = 0;
        for (let i = 0; i < state.count; i++) {
          const p = drops[i], age = t - p.start;
          if (age > 4.8) continue;
          p.ice = age - 0.035 >= p.freeze ? 0 : p.snow * (1 - smooth((age - 0.035) / p.freeze));
          const liquid = 1 - p.ice;
          if (p.r > 162e-5 || p.vy > 5e-5 || p.vy < -5e-5) {
            const mobile = smooth((p.r - 162e-5) / 252e-5);
            const force = mobile * pressure * p.gain * smooth((liquid - 0.36) / 0.64);
            const drag = 0.93 + 0.226 * sin(13 * t + p.phase) + 0.173 * sin(128 * p.y + 5 * p.phase);
            const pin = 0.65 * smooth((sin(p.phase + 7 * t + 38 * p.x) - 0.695) * 3.3);
            const up = max(0, 0.24 * force * drag * (1 - pin) - 0.012) - 0.025 * mobile * liquid * max(0, 1 - v * 2);
            const lateral = up * (0.61 * (p.x - 0.271) + cross + p.bias + 0.194 * sin(109 * p.y + p.phase) + 0.122 * sin(t * 18 + p.phase));
            p.vx += (lateral - p.vx) * ax;
            p.vy += (up - p.vy) * ay;
            p.x += dt * p.vx;
            p.y += dt * p.vy;
          }
          if (p.y > 0.556 || p.y < -0.02 || p.x < -0.51 || p.x > 1.174) continue;
          if (wiping) {
            let removed = false;
            for (let k = 0; k < 2; k++) {
              const { pivotX, pivotY, bladeCross, rMin, rMax, sweep } = blades[k];
              const dx = p.x - pivotX, dy = p.y - pivotY, r = sqrt(dx * dx + dy * dy);
              if (r < rMin - p.r || r > rMax + p.r) continue;
              const contact = 34e-4 / sqrt(max(25e-4, r * r - bladeCross * bladeCross));
              const w2 = sweepWindow[k];
              if (r * 0.999 >= bladeCross && abs(w2.nx * dx + w2.ny * dy - bladeCross) > r * (w2.halfSpan + contact) + 1e-10) continue;
              const a = Math.atan2(dy, dx) - Math.asin(min(0.999, bladeCross / r)) - bladeCant - bladeRest;
              if (a > lo * sweep - contact && a < hi * sweep + contact) {
                rubber.pickup(k, r, p.r);
                collected[k] += (p.r / 25e-4) ** 3;
                removed = true;
                break;
              }
            }
            if (removed) continue;
          }
          if (liquid > 0.87 && p.r > 14e-4) {
            const index = Math.floor((p.y + 0.043) * 100) * 180 + Math.floor((p.x + 0.54) * 100);
            let merged = false;
            for (let yy = -1; yy <= 1 && !merged; yy++) for (let xx = -1; xx <= 1; xx++) {
              const a = grid[index + xx + 180 * yy];
              if (a < 0) continue;
              const b = drops[a];
              if (abs(p.vy) + abs(b.vy) < 0.011) continue;
              const dx = b.x - p.x, dy = b.y - p.y;
              if (dx * dx + dy * dy > (b.r + p.r) ** 2 * 0.81) continue;
              const sum = p.r ** 3 + b.r ** 3, f = p.r ** 3 / sum;
              b.x += f * (p.x - b.x);
              b.y += f * (p.y - b.y);
              b.vx = mix(b.vx, p.vx, f);
              b.vy = mix(b.vy, p.vy, f);
              b.r = min(65e-4, Math.cbrt(sum));
              merged = true;
              break;
            }
            if (merged) continue;
            grid[index] = n;
          }
          if (abs(p.vy) > 0.013) {
            const dx = p.x - p.lastX, dy = p.y - p.lastY, d2 = dx * dx + dy * dy;
            if (d2 > 36e-4 * 36e-4) {
              const distance = sqrt(d2);
              thread(p, t, distance);
              p.lastX = p.x;
              p.lastY = p.y;
              p.r *= 1 - 0.56 * distance;
            }
          }
          if (i !== n) {
            drops[i] = drops[n];
            drops[n] = p;
          }
          n++;
        }
        state.count = n;
        snow.advance(st, dt, wiping, lo, hi);
        if (wiping) {
          rubber.advance(cycle);
          if (reversing) reversal(t);
        }
        revision++;
      }
      reset();
      return state;
    }
