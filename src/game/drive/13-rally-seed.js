// @module: режим игры и генерация трассы по сиду ралли (первую строку build.mjs срезает; исходник — legacy v93)
    const raceHash = launch?.fragment ?? location.hash;
    const endless = raceHash !== "#sprint";
    const lastLantern = endless;
    const seedParam = /^#rally=([0-9a-f]{8})$/i.exec(raceHash);
    const rallySeed = seedParam ? parseInt(seedParam[1], 16) : crypto.getRandomValues(new Uint32Array(1))[0];
    const rallyCode = rallySeed.toString(16).padStart(8, "0").toUpperCase();
    if (endless && !seedParam) try {
      history.replaceState(null, "", "#rally=" + rallyCode);
    } catch {
    }
    const rally = endless ? (() => {
      const L = 720, D = 734, cache = /* @__PURE__ */ new Map();
      let hot = null;
      const n = 4 * L + 1;
      const fixed = new Float64Array(n), swing = new Float64Array(n), dyz = new Float64Array(n);
      function noise(i, k) {
        let h2 = (rallySeed ^ Math.imul(i, 2654435761) ^ Math.imul(k, 1663821227)) >>> 0;
        h2 = Math.imul(h2 ^ h2 >>> 16, 2146121005);
        h2 = Math.imul(h2 ^ h2 >>> 15, 2221713035);
        return ((h2 ^ h2 >>> 16) >>> 0) / 4294967296;
      }
      const edgeX = (i) => i ? noise(i, 8) * 24 - 12 : -6, edgeY = (i) => i ? noise(i, 9) * 12 - 6 : 0;
      const index = (s) => max(0, Math.floor(s / L));
      const meadow = (i) => i === 1 || i >= 3 && i % 3 === Math.floor(noise(Math.floor(i / 3), 5) * 3);
      function runout(i) {
        if (i % 5 !== 2 + Math.floor(noise(Math.floor(i / 5), 18) * 3)) return 0;
        return 125 + noise(i, 19) * 75;
      }
      function longHill(i) {
        return i % 2 === Math.floor(noise(Math.floor(i / 2), 91) * 2);
      }
      function straightAt(id, span) {
        const chance = noise(id, 92);
        const shift = chance < 0.2 ? -0.5 : chance < 0.2 + 1 / 7 ? 1.5 : 0;
        return { id, centre: id * L, span, shift };
      }
      function straightShift(s, p) {
        if (!p || !p.shift) return 0;
        const d = s - p.centre;
        const margin = d < 0 ? p.span + d - 26 : p.span - d - 8;
        if (margin <= 0) return 0;
        return p.shift * (margin >= 48 ? 1 : contour(margin / 48));
      }
      function build(i) {
        let k = 30;
        const rand = () => noise(i, k++), start = i * L, base = i * D, x0 = edgeX(i), y0 = edgeY(i);
        const approach = runout(i), departure = runout(i + 1);
        const straight = approach ? straightAt(i, approach) : departure ? straightAt(i + 1, departure) : null;
        let count = approach || departure ? 5 : 5 + Math.floor(rand() * 3);
        const first = approach || 34 + rand() * 19, last = L - (departure || 15 + rand() * 22);
        let side = rand() < 0.5 ? 1 : -1;
        const turns = [], heights = [[start, y0]];
        const gaps = Array.from({ length: count - 1 }, () => 10 + rand() ** 2 * 56);
        const lengths = Array.from({ length: count }, () => 0.65 + rand() * 0.65);
        if (approach) lengths[0] = 2.15;
        const sum = (a) => a.reduce((x2, y) => x2 + y, 0);
        const allowed = last - first - count * 60;
        const gapScale = min(1, (allowed - 10 * gaps.length) / (sum(gaps) - 10 * gaps.length));
        for (let j = 0; j < gaps.length; j++) gaps[j] = 10 + (gaps[j] - 10) * gapScale;
        const spare = last - first - sum(gaps) - count * 58;
        const f = spare / sum(lengths);
        let pos = start + first;
        for (let j = 0; j < count; j++) {
          const a = pos, b = pos + 58 + f * lengths[j];
          turns.push({ a, b, k: j === count - 1 ? 0 : side * (0.66 + 0.48 * rand()), bank: rand() });
          side *= -1;
          pos = b + (gaps[j] || 0);
        }
        if (count >= 6 && rand() < 0.52) {
          const j = 1 + Math.floor(rand() * (count - 4));
          turns[j].k = 0.34 * turns[j - 1].k;
          for (let q = j + 1; q < count - 1; q++) turns[q].k *= -1;
        }
        const elevationSign = rand() < 0.5 ? -1 : 1;
        for (let j = 1; j <= 2; j++) heights.push([
          start + L * j / 3 + rand() * 64 - 32,
          (j === 1 ? 1 : -1) * elevationSign * (2.8 + rand() * 4.6)
        ]);
        heights.push([start + L, edgeY(i + 1)]);
        let hill = null;
        if (longHill(i)) {
          const y1 = edgeY(i + 1), peak = 0.5 * (y0 + y1) + 20 + noise(i, 93) * 4;
          const a = sqrt(peak - y0), b = sqrt(peak - y1);
          const summit = start + L * a / (a + b);
          hill = { start, end: start + L, summit, y0, y1, peak, up: 1 / (summit - start), down: 1 / (start + L - summit) };
        }
        const quiet = lastLantern && base >= 27300 && base + D <= 30300;
        if (quiet) {
          const len = last - first, a = start + first, b = start + last;
          const left = len * (0.14 + 0.035 * noise(i, 111)), right = len * (0.14 + 0.035 * noise(i, 112));
          const middle = a + len * (0.46 + 0.08 * noise(i, 113)), half = len * (0.14 + 0.025 * noise(i, 114));
          const sign2 = Math.sign(turns[0].k);
          turns.splice(
            0,
            turns.length,
            { a, b: a + left, k: sign2, bank: turns[0].bank },
            { a: middle - half, b: middle + half, k: -sign2, bank: turns[1].bank },
            { a: b - right, b, k: 0, bank: turns[2].bank }
          );
          count = turns.length;
        }
        const group2 = 69 + 4 * Math.floor((i - 69) / 4);
        const woodBend = lastLantern && (i === 67 || i >= 69 && i <= 80 && i === group2 + Math.floor(3 * noise(group2, 117)));
        if (woodBend) {
          let add = function(len, k2, space) {
            const j = turns.length;
            turns.push({ a: line, b: line + len, k: dir * k2, bank: bank[j] });
            line += len + space;
          };
          const dir = -Math.sign(turns[0].k);
          const span = last - first;
          const a = 68 + 9 * noise(i, 119), b = 70 + 9 * noise(i, 120);
          const c = 89 + 11 * noise(i, 121), d = 84 + 11 * noise(i, 122);
          const e = 64 + 9 * noise(i, 123);
          const link = 13 + 5 * noise(i, 124), gap = 16 + 8 * noise(i, 125);
          const fit = Math.min(1, (span - c - d - 2 * link - gap - 58) / (a + b + e));
          const room2 = span - ((a + b + e) * fit + c + d + 2 * link + gap);
          const pause = room2 * (0.39 + 0.19 * noise(i, 126));
          const entry = (room2 - pause) * (0.67 + 0.24 * noise(i, 127));
          const bank = turns.map((t) => t.bank);
          let line = start + first + entry;
          turns.length = 0;
          const early = 0.56 + 0.1 * noise(i, 128), late = 0.58 + 0.13 * noise(i, 129);
          if (i !== 67 && noise(i, 130) > 0.5) {
            add(e * fit, -late, link);
            add(d, 1.07, gap);
            add(c, -1, link);
            add(b * fit, -early, pause);
            add(a * fit, 0, 0);
          } else {
            add(a * fit, early, pause);
            add(b * fit, 1, link);
            add(c, -1.07, gap);
            add(d, late, link);
            add(e * fit, 0, 0);
          }
          count = turns.length;
        }
        let norm = 0, area2 = 0;
        for (let j = 0; j < count - 1; j++) {
          const p = turns[j], q = turns[j + 1], w2 = (q.a + q.b - p.a - p.b) * 0.5;
          norm += w2;
          area2 += w2 * p.k;
        }
        const bias = (edgeX(i + 1) - x0) / norm;
        function scale(t) {
          let prev = 0, x2 = x0, end = start;
          for (let j = 0; j < count; j++) {
            const b = turns[j];
            b.x = x2 + prev * (b.a - end);
            b.prev = prev;
            b.slope = j === count - 1 ? 0 : bias + t * (b.k - area2 / norm);
            b.delta = b.slope - prev;
            x2 = b.x + (b.b - b.a) * 0.5 * (prev + b.slope);
            prev = b.slope;
            end = b.b;
          }
        }
        const elev = (s, grade) => {
          if (hill) {
            const up = s <= hill.summit, inv = up ? hill.up : hill.down;
            const t2 = sat((up ? s - start : hill.end - s) * inv), base2 = up ? y0 : hill.y1;
            if (grade) return (up ? 1 : -1) * inv * (hill.peak - base2) * 4 * t2 * t2 * (1 - t2) * (6 - 5 * t2);
            return base2 + (hill.peak - base2) * t2 * t2 * t2 * (8 + t2 * (-11 + 4 * t2));
          }
          let j = s < heights[1][0] ? 0 : s < heights[2][0] ? 1 : 2;
          const a = heights[j], b = heights[j + 1], l = b[0] - a[0], t = sat((s - a[0]) / l);
          return grade ? (b[1] - a[1]) * 30 * t * t * (1 - t) * (1 - t) / l : mix(a[1], b[1], contour(t));
        };
        const x = (s, slope) => {
          for (const b of turns) {
            if (s <= b.a) return slope ? b.prev : b.x + (s - b.a) * b.prev;
            if (s < b.b) {
              const l = b.b - b.a, u2 = (s - b.a) / l;
              return slope ? b.prev + 0.5 * b.delta * (1 - cos(PI * u2)) : b.x + b.prev * (s - b.a) + 0.5 * b.delta * l * (u2 - sin(PI * u2) / PI);
            }
          }
          return slope ? 0 : edgeX(i + 1);
        };
        const arc = new Float64Array(n);
        scale(0);
        let prevX = x0, prevY = y0;
        for (let j = 1; j < n; j++) {
          const s = start + 0.25 * j, px2 = x(s), py2 = elev(s);
          fixed[j] = px2 - prevX;
          dyz[j] = 0.0625 + (py2 - prevY) ** 2;
          prevY = py2;
          prevX = px2;
        }
        scale(1);
        prevX = x0;
        for (let j = 1; j < n; j++) {
          const px2 = x(start + 0.25 * j);
          swing[j] = px2 - prevX - fixed[j];
          prevX = px2;
        }
        let amp = 0.3;
        for (let iter = 0; iter < 8; iter++) {
          let d = 0, g = 0;
          for (let j = 1; j < n; j++) {
            const dx = fixed[j] + amp * swing[j], v = sqrt(dyz[j] + dx * dx);
            d += v;
            g += dx * swing[j] / v;
            arc[j] = d;
          }
          if (abs(d - D) < 1e-9) break;
          amp += (D - d) / g;
        }
        scale(amp);
        arc[n - 1] = D;
        function metres(s) {
          const u2 = min(n - 1, max(0, (s - start) * 4)), j = min(n - 2, Math.floor(u2));
          return base + mix(arc[j], arc[j + 1], u2 - j);
        }
        function station(m) {
          const q = m - base;
          let a = 0, b = n - 1;
          while (a + 1 < b) {
            const j = a + b >> 1;
            if (arc[j] < q) a = j;
            else b = j;
          }
          return start + 0.25 * (a + (q - arc[a]) / (arc[b] - arc[a]));
        }
        for (let j = 0; j < count; j++) {
          const p = turns[j], radius = 2 * (p.b - p.a) * (1 + ((p.prev + p.slope) * 0.5) ** 2) ** 1.5 / (PI * abs(p.delta));
          p.afterStraight = j === 0 && approach > 0;
          p.tight = radius <= 100;
          p.outside = -Math.sign(p.delta);
          p.direction = -p.outside;
          p.start = metres(p.a);
          p.end = metres(p.b);
          p.length = p.end - p.start;
          p.until = min(p.end + 25, j < count - 1 ? metres(turns[j + 1].a) : base + D);
          p.apex = Math.round(metres((p.a + p.b) * 0.5));
          p.speed = Math.round(max(50, min(100, 6.6 * sqrt(radius))) / 5) * 5;
          p.note = [p.apex, p.end, p.direction, p.speed];
          p.tilt = p.bank < 0.34 && !p.tight ? 0 : p.outside * (0.035 + 0.06 * p.bank);
        }
        const glade = !quiet && meadow(i) ? { centre: start + 310 + rand() * 100, span: 100 + rand() * 68, phase: rand() * 6 } : null;
        const opening = !glade && (quiet ? base <= 28800 && base + D > 28800 : noise(i, 94) < 0.43) ? {
          side: noise(i, 95) < 0.5 ? -1 : 1,
          centre: start + 160 + noise(i, 96) * 400,
          span: 40 + 35 * noise(i, 97),
          phase: noise(i, 98) * PI * 2
        } : null;
        return { i, x, elev, turns, metres, station, glade, opening, straight, hill };
      }
      function get(i) {
        if (hot && hot.i === i) return hot;
        let v = cache.get(i);
        if (!v) {
          v = build(i);
          if (cache.size >= 8) cache.delete(cache.keys().next().value);
          cache.set(i, v);
        }
        return hot = v;
      }
      const at = (s) => get(index(s));
      function bendsBetween(lo, hi) {
        const out = [];
        for (let i = index(lo); i <= index(hi); i++) for (const p of get(i).turns) if (p.b >= lo && p.a <= hi) out.push(p);
        return out;
      }
      return {
        x: (s, slope = false) => at(s).x(s, slope),
        profile: (s, grade) => at(s).elev(s, grade),
        dist: (s) => s <= 0 ? s : at(s).metres(s),
        station: (m) => m <= 0 ? m : get(Math.floor(m / D)).station(m),
        bendsBetween,
        sector: at,
        width: (s) => straightShift(s, at(s).straight),
        note(m) {
          let i = max(0, Math.floor(m / D));
          for (const p of get(i).turns) if (m < p.end - 4) return p.note;
          return get(i + 1).turns[0].note;
        },
        bank(s) {
          for (const b of at(s).turns) {
            if (s <= b.a - 5) break;
            if (s < b.b + 5) {
              const t = (s - b.a + 5) / (b.b - b.a + 10);
              return b.tilt * contour(min(1, t / 0.48, (1 - t) / 0.41));
            }
          }
          return 0;
        },
        glade(s, side) {
          const sector = at(s), g = sector.glade;
          if (!g) {
            const p = sector.opening;
            if (!p || side !== p.side) return 0;
            const d = s - p.centre, margin = p.span - abs(d);
            if (margin <= 0) return 0;
            return contour(min(1, margin / (p.span * 0.48))) * (9.48 + 0.38 * sin(d * 0.13 + p.phase) + 0.21 * cos(d * 0.28));
          }
          const q = s - g.centre, fall = contour(sat((g.span + 105 - abs(q + side * 13)) / 105));
          return fall * (27 + 6 * sin(q * 0.035 + side + g.phase) + 3 * cos(0.07 * q - side) + 1.2 * sin(q * 0.16));
        }
      };
    })() : null;
