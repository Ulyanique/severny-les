// @module: синтез звука: WAV-слои, двигатель «прямая шестёрка» (первую строку build.mjs срезает; исходник — legacy v93)
    let waveCache;
    function getWavePCM() {
      if (!waveCache) {
        const data = atob("__PCM_WAVE__");
        waveCache = new Float32Array(data.length / 2);
        for (let i = 0; i < waveCache.length; i++) {
          const v = data.charCodeAt(2 * i) | data.charCodeAt(2 * i + 1) << 8;
          waveCache[i] = (v << 16) / 2147483648;
        }
      }
      return waveCache;
    }
    function createWaveLayer(fs, pcm) {
      const period = pcm.length, n = 8e3 / fs, sin2 = Math.sin, cos2 = Math.cos, pi = Math.PI;
      const wrap = (p2) => (p2 % period + period) % period;
      const read = (p2) => {
        const i = Math.floor(p2), j = i + 1 === period ? 0 : i + 1;
        return pcm[i] + (pcm[j] - pcm[i]) * (p2 - i);
      };
      function band(q) {
        let a2 = 0, b2 = 0, c = 0, u2 = 0, v = 0;
        function step(x) {
          const y = a2 * u2 + b2 * (x - v), z = v + b2 * u2 + c * (x - v);
          u2 = 2 * y - u2;
          v = 2 * z - v;
          return y / q;
        }
        step.tune = (f) => {
          const g = Math.tan(pi * f / fs);
          a2 = 1 / (1 + g * (g + 1 / q));
          b2 = g * a2;
          c = g * b2;
        };
        step.clear = () => {
          u2 = v = 0;
        };
        return step;
      }
      const low = band(2.4), high = band(3.9), body = band(1.3), pulse = band(4.15);
      body.tune(99);
      const attack = 1 - Math.exp(-1 / (0.085 * fs)), release = 1 - Math.exp(-1 / (0.17 * fs));
      const a = new Float32Array(Math.round(fs * 0.0973)), b = new Float32Array(Math.round(fs * 0.1467));
      const follow = 1 - Math.exp(-1 / (0.035 * fs));
      const easeDown = 1 - Math.exp(-1 / (0.052 * fs)), easeUp = 1 - Math.exp(-1 / (0.225 * fs));
      let keyPower = 0, carGain = 1;
      let ai = 0, bi = 0, t = 0, p = 0, r = 0, amp = 0, running = false;
      return function playWave(left, right, s, reset) {
        if (!s.wave) {
          running = false;
          return;
        }
        if (!running || reset) {
          t = s.waveClock || 0;
          p = wrap(8e3 * (0.8 * t - 0.018 / 0.317 * cos2(t * 0.317) - 9e-3 / 0.109 * cos2(t * 0.109)));
          r = wrap(8e3 * (0.797 * t + 7.13 - 0.017 / 0.241 * cos2(t * 0.241 + 2.6) - 9e-3 / 0.511 * cos2(t * 0.511)));
          ai = bi = 0;
          a.fill(0);
          b.fill(0);
          low.clear();
          high.clear();
          body.clear();
          pulse.clear();
          amp = keyPower = 0;
          carGain = 1;
          running = true;
        }
        const level = 1.18 * s.wave * (0.25 + 0.75 * Math.min(1, s.speed / 16));
        for (let i = 0; i < left.length; ) {
          const end = Math.min(i + 64, left.length);
          const dp = n * (0.8 + 0.018 * sin2(0.317 * t) + 9e-3 * sin2(0.109 * t));
          const dr = n * (0.797 + 0.017 * sin2(0.241 * t + 2.6) + 9e-3 * sin2(0.511 * t));
          const lift = 0.56 * sin2(0.421 * t) + 0.31 * sin2(0.913 * t + 1.6) + 0.13 * sin2(0.148 * t);
          const drift = 0.53 * sin2(0.333 * t + 2.2) + 0.32 * sin2(0.792 * t) + 0.15 * sin2(0.109 * t + 2.1);
          low.tune(202 * Math.pow(2, 1.02 * lift));
          high.tune(516 * Math.pow(2, 0.88 * drift));
          const swell = 0.68 + 0.22 * sin2(t * 0.614 + 0.92 * sin2(0.173 * t)) + 0.14 * sin2(0.248 * t + 1.7) + 0.09 * sin2(1.13 * t);
          const push = 0.5 - 0.5 * cos2(2 * pi * t / 1.53 + 0.68 * sin2(t * 0.463) + 0.38 * sin2(t * 0.177));
          const weight = 0.13 + 1.65 * push * push * (0.92 + 0.08 * sin2(0.862 * t));
          pulse.tune(150 + 6 * sin2(0.512 * t) + 3 * sin2(0.82 * t));
          const target = level * (0.37 + 0.63 * swell), shade = 0.42 + 0.17 * sin2(0.392 * t + 0.4);
          t += (end - i) / fs;
          for (; i < end; i++) {
            const x = read(p), y = read(r);
            p += dp;
            r += dr;
            if (p >= period) p -= period;
            if (r >= period) r -= period;
            const mid = x * (1 - shade) + y * shade;
            const bottom = body(mid), hit = weight * pulse(mid), l = low(0.77 * x + 0.23 * y), h2 = high(0.35 * x + 0.65 * y);
            const wide = a[ai], late = b[bi];
            a[ai] = 0.37 * l + 0.69 * h2 + 0.09 * x + 0.46 * hit + 0.59 * late;
            b[bi] = 0.4 * l + 0.58 * h2 + 0.11 * y + 0.36 * hit - 0.56 * wide;
            if (++ai === a.length) ai = 0;
            if (++bi === b.length) bi = 0;
            amp += (target - amp) * (target > amp ? attack : release);
            const key = amp * hit;
            keyPower += follow * (key * key - keyPower);
            const over = Math.max(0, keyPower - 225e-6);
            const aim = 1 - 0.438 * over / (over + 25e-4);
            carGain += (aim - carGain) * (aim < carGain ? easeDown : easeUp);
            const mono = 0.07 * mid + 0.09 * bottom + 0.4 * l + 0.74 * h2 + hit;
            const wetL = 0.58 * wide + 0.08 * late, wetR = 0.56 * late + 0.08 * wide;
            left[i] = Math.max(-1, Math.min(1, left[i] * carGain + amp * (mono + wetL)));
            right[i] = Math.max(-1, Math.min(1, right[i] * carGain + amp * (mono + wetR)));
          }
        }
      };
    }
    let wiperBank;
    function getWiperPCM() {
      if (!wiperBank) {
        const bytes = atob("__PCM_WIPER__");
        const bytesLE = new Uint8Array(bytes.length);
        for (let i = 0; i < bytes.length; i++) bytesLE[i] = bytes.charCodeAt(i);
        const view = new DataView(bytesLE.buffer);
        wiperBank = new Float32Array(bytes.length / 4);
        for (let i = 0; i < wiperBank.length; i++) wiperBank[i] = view.getFloat32(i * 4, true);
      }
      return wiperBank;
    }
    function createWiperLayer(fs, pcm) {
      const hz = 48e3, length = pcm.length / 6, step = hz / fs;
      let previous = null, clock = 0;
      function add(left, right, index, age) {
        let p = age * hz;
        if (p >= length || p + left.length * step <= 0) return;
        const offset = index * length * 2;
        for (let i = 0; i < left.length && p < length - 1; i++, p += step) {
          if (p < 0) continue;
          const j = Math.floor(p), k = offset + 2 * j, t = p - j;
          const gain = 1.15;
          left[i] = Math.max(-1, Math.min(1, left[i] + gain * (pcm[k] + (pcm[k + 2] - pcm[k]) * t)));
          right[i] = Math.max(-1, Math.min(1, right[i] + gain * (pcm[k + 1] + (pcm[k + 3] - pcm[k + 1]) * t)));
        }
      }
      return function wiperLayer(left, right, s, reset) {
        const w2 = s.wiper;
        if (!w2) {
          previous = null;
          return;
        }
        if (w2 !== previous) {
          if (reset || !previous || w2.start !== previous.start || Math.abs(w2.age - clock) > 0.055) clock = w2.age;
          previous = w2;
        }
        if (w2.gap < length / hz) add(left, right, (w2.index + 2) % 3, clock + w2.gap);
        add(left, right, w2.index, clock);
        clock += left.length / fs;
      };
    }
    function registerImpact(car, kind, side, speed, fatal = false) {
      if (!Number.isFinite(speed) || speed < 0.32 || !Number.isFinite(car.t)) return;
      const t = car.t;
      const priority = fatal ? 4 : kind === "tree" ? 3 : kind === "pole" ? 2 : 1;
      const history2 = car.impactSounds || [];
      const last = history2[history2.length - 1];
      const bundled = last && t - last.t < 0.065;
      if (bundled && last.priority >= priority) return;
      const recent = history2.filter((h2) => t - h2.t < 1.12 && (!bundled || h2 !== last));
      const force = Math.min(1, speed / (kind === "marker" ? 15 : kind === "pole" ? 19 : 14));
      const level = Math.sqrt(force);
      const pan = Math.max(-1, Math.min(1, side));
      recent.push({ t, kind, pan, level, fatal, priority });
      car.impactSounds = recent.slice(-4);
    }
    function activeImpacts(car, blockSeconds) {
      const events = car.impactSounds;
      if (!events?.length) return null;
      const time = car.t - blockSeconds;
      if (time - events[events.length - 1].t > 1.12) return null;
      return { time, events, offline: blockSeconds > 0 };
    }
    let impactPCM;
    function getImpactPCM() {
      if (!impactPCM) {
        const data = atob("__PCM_IMPACT__");
        impactPCM = new Float32Array(data.length / 2);
        for (let j = 0; j < impactPCM.length; j++) {
          const n = data.charCodeAt(2 * j) | data.charCodeAt(2 * j + 1) << 8;
          impactPCM[j] = (n << 16) / 2147483648;
        }
      }
      return impactPCM;
    }
    function createImpactLayer(fs, pcm) {
      const hz = 48e3, step = hz / fs;
      let previous = null, clock = 0, latest = -Infinity;
      function voice(l, r, age, start, frames, gain, pan, fade = 0) {
        let p = age * hz;
        if (p >= frames || p + step * l.length <= 0) return;
        const gl = gain * Math.sqrt(1 - 0.55 * pan), gr = gain * Math.sqrt(1 + 0.55 * pan);
        for (let i = 0; i < l.length && p < frames - 1; i++, p += step) {
          if (p < 0) continue;
          const j = Math.floor(p), k = 2 * (start + j), d = p - j;
          const a = fade && p > frames - fade ? (frames - p) / fade : 1;
          const e = a * a * (3 - 2 * a);
          l[i] += (pcm[k] + d * (pcm[k + 2] - pcm[k])) * gl * e;
          r[i] += (pcm[k + 1] + d * (pcm[k + 3] - pcm[k + 1])) * gr * e;
        }
      }
      return function impactLayer(l, r, s, reset) {
        const q = s.impacts;
        if (!q) {
          previous = null;
          latest = -Infinity;
          return;
        }
        if (previous !== q) {
          const t = q.events[q.events.length - 1].t;
          if (!previous || reset || q.offline || Math.abs(q.time - clock) > 0.055) clock = q.time;
          if (!q.offline && t !== latest && q.time - t < 0.09) clock = t;
          latest = t;
          previous = q;
        }
        for (let i = 0; i < q.events.length; i++) {
          const h2 = q.events[i], age = clock - h2.t;
          if (age > 1.1) continue;
          const pan = h2.pan, g = h2.level;
          if (h2.kind === "marker") {
            voice(l, r, age, 133440, 8640, 0.086 * g, pan);
          } else if (h2.kind === "pole") {
            voice(l, r, age, 0, 52800, 0.205 * g, pan);
          } else {
            const side = !h2.fatal && Math.abs(pan) > 0.6;
            voice(l, r, age, 52800, side ? 13920 : 32640, (side ? 0.175 : 0.244) * g, pan, side ? 6e3 : 0);
            if (h2.fatal) voice(l, r, age, 85440, 48e3, 0.155 * g, pan * 0.27);
          }
        }
        clock += l.length / fs;
      };
    }
    function makeStraightSix(fs) {
      const orders = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 15, 18, 24, 30, 36, 42, 48];
      const phase = [0.23, 1.21, -0.74, 2.38, 0.55, 0, 1.13, -2.16, -0.93, 2.1, -1.23, 0.55, -2.24, 2.57, 0.79, -0.56, 2.3, -1.54];
      const fit = [
        [39, 1, 4, 9, 11, 5, 110, 7, 9, 7, 7, 62, 7, 19, 12, 6, 5, 2, 2],
        [52, 1, 4, 9, 10, 5, 133, 6, 6, 7, 6, 59, 5, 14, 9, 4, 3, 3, 2],
        [67, 1, 3, 11, 10, 5, 136, 9, 7, 9, 6, 28, 5, 11, 9, 6, 5, 4, 2],
        [89, 1, 3, 14, 10, 6, 161, 7, 6, 7, 5, 36, 6, 13, 9, 9, 7, 5, 3],
        [107, 2, 6, 18, 11, 7, 145, 7, 7, 10, 4, 31, 6, 14, 11, 7, 5, 4, 2],
        [128, 2, 9, 14, 10, 6, 124, 5, 12, 18, 7, 43, 5, 18, 20, 6, 3, 3, 2],
        [141, 3, 24, 15, 13, 6, 130, 9, 9, 13, 7, 39, 7, 20, 29, 5, 3, 2, 2],
        [155, 4, 39, 25, 26, 8, 102, 10, 9, 18, 7, 29, 9, 14, 23, 4, 4, 2, 2],
        [169, 4, 34, 32, 43, 10, 86, 6, 6, 20, 11, 28, 11, 12, 18, 5, 4, 3, 2],
        [182, 6, 28, 31, 42, 11, 92, 7, 18, 16, 14, 37, 15, 15, 22, 6, 3, 2, 2],
        [195, 7, 35, 33, 39, 11, 94, 8, 10, 12, 10, 31, 10, 24, 10, 4, 3, 2, 2],
        [205, 8, 24, 28, 37, 12, 100, 9, 7, 11, 15, 41, 7, 24, 13, 5, 3, 2, 1],
        [217, 11, 21, 24, 38, 10, 95, 9, 8, 10, 20, 31, 6, 36, 12, 5, 4, 3, 2],
        [225, 12, 20, 20, 39, 9, 86, 7, 8, 9, 23, 29, 7, 40, 9, 6, 5, 3, 2],
        [247, 10, 26, 18, 31, 11, 86, 12, 11, 15, 17, 41, 6, 31, 12, 6, 3, 3, 1],
        [271, 8, 29, 20, 25, 8, 91, 11, 13, 16, 14, 42, 5, 25, 15, 7, 4, 2, 1],
        [300, 11, 25, 27, 24, 8, 80, 10, 12, 13, 12, 33, 9, 28, 11, 5, 5, 3, 1],
        [350, 10, 21, 28, 25, 8, 74, 10, 11, 15, 12, 25, 8, 25, 13, 5, 4, 2, 1]
      ];
      const N = 1024, low = [], high = [], breath = [];
      const waves = orders.map((order, h2) => Float32Array.from({ length: N }, (_, i) => 1e-3 * Math.cos(i * order * 2 * Math.PI / N + phase[h2])));
      for (const row of fit) {
        const bottom = new Float32Array(N + 1), top = new Float32Array(N + 1), res = new Float32Array(N + 1);
        for (let h2 = 0; h2 < orders.length; h2++) {
          const table = orders[h2] < 7 ? bottom : top;
          for (let i = 0; i < N; i++) {
            table[i] += row[h2 + 1] * waves[h2][i];
            if (orders[h2] === 3 || orders[h2] === 4) res[i] += row[h2 + 1] * waves[h2][i];
          }
        }
        bottom[N] = bottom[0];
        top[N] = top[0];
        res[N] = res[0];
        low.push(bottom);
        high.push(top);
        breath.push(res);
      }
      function band(hz2, q) {
        const w2 = 2 * Math.PI * hz2 / fs, alpha = Math.sin(w2) / (2 * q), a = 2 * Math.cos(w2) / (1 + alpha), b = (1 - alpha) / (1 + alpha), g = Math.sqrt(3 * alpha / (1 + alpha));
        let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
        return (x) => {
          const y = g * (x - x2) + a * y1 - b * y2;
          x2 = x1;
          x1 = x;
          y2 = y1;
          y1 = y;
          return y;
        };
      }
      const chassis = band(38, 1.75), roll = band(83, 0.95), tyre = band(252, 0.66), hiss = band(1360, 0.71), inlet = band(620, 2.1), fire = band(162, 1.23), valve = band(1320, 1.15), lowAir = band(79, 1.5), powderL = band(880, 0.78), powderR = band(970, 0.8), gravelL = band(3090, 1.1), gravelR = band(3230, 1.3), rattle = band(72, 3.8), box = band(213, 1.85), wander = band(9, 0.59), buffet = band(4, 0.72);
      let seed = 50133;
      const noise = () => {
        seed ^= seed << 13;
        seed ^= seed >>> 17;
        seed ^= seed << 5;
        return seed / 2147483648;
      };
      const c = (t) => 1 - Math.exp(-1 / (fs * t)), toHz = c(0.022), open = c(0.032), close = c(0.044), hang = c(0.097), fast = c(0.012), slow = c(0.084), tail = c(0.136);
      const clamp2 = (x) => Math.min(1, Math.max(0, x));
      let theta = 0, hz = 43.5, load = 0, rumble = 0, speed = 0, slip = 0, L = 0, R = 0, gear = 1, clack = 0, thump = 0, flutter = 0, rough = 0, prevHit = 0;
      let snow = 0, index = 0, roadLevel2 = 0.75;
      const delay = new Float32Array(Math.max(1, Math.floor(fs * 0.0113)));
      let smoothed = 0, next = 0, pos = 0, lp = 0, lp2 = 0, softL = 0, softR = 0, airL = 0, airR = 0;
      const shelf = 1 - Math.exp(-2 * Math.PI * 4450 / fs);
      const banks = [0, 1, 0, 0, 1, 0, 1, 1];
      const hitGain = [1.53, 0.47, 0.74, 0.87, 1.06, 1.23, 0.49, 0.28];
      const arrival = [0, 1.105, 2, 3, 4.105, 5, 6.105, 7.105];
      function resonance(hz2, ms) {
        const a = 2 * Math.PI * hz2 / fs, d = Math.exp(-1e3 / (ms * fs));
        const re = d * Math.cos(a), im = d * Math.sin(a);
        let x = 0, y = 0;
        return (impulse) => {
          x += impulse;
          const nx = x * re - y * im;
          y = x * im + y * re;
          x = nx;
          return y;
        };
      }
      const rearBody = resonance(72, 12), pipeA = resonance(119, 9.5), pipeB = resonance(142, 9.1);
      const bark = resonance(226, 6.4), neck = resonance(335, 4.6);
      const cover2 = c(33e-5), blockDC = c(54e-4), pulseTail = c(0.044);
      const rush = band(215, 1.85), chuff = band(361, 2.1), shell = band(493, 2.4);
      const attack = c(17e-4), decay = c(0.012), unwind = c(0.16);
      let exhaust = 0.68, port = 0, previousAngle = -1, tail1 = 0, tail2 = 0, dc = 0;
      let rollOff = 0, env = 0, envSmooth = 0, over = 0;
      let exhaustSeed = 8721163;
      function tailpipe(theta2, hz2, load2, rumble2, unload, puff, random) {
        const a = theta2 * (8 / N);
        if (a < previousAngle) port = 0;
        previousAngle = a;
        let A = 0, B = 0;
        if (port < 8 && a >= arrival[port]) {
          const idle = clamp2((117 - hz2) / 68);
          const level = (0.63 + 0.99 * load2 + 0.6 * rumble2 + 0.88 * rollOff) * Math.sqrt(54 / (hz2 + 10));
          const beat = port === 0 ? 1.31 : port === 5 ? 1.08 : port === 4 ? 0.74 : 0.56;
          const hit = hitGain[port] * level * (1 + (0.12 + 0.14 * idle) * random + 0.083 * puff) * (1 + (beat - 1) * (0.35 + 0.65 * idle));
          if (banks[port]) B = hit;
          else A = hit;
          env += hit * (port === 0 ? 1.55 : port === 5 ? 1.29 : 0.6);
          port++;
        }
        const body = rearBody(A + 0.79 * B), first = pipeA(A + 0.18 * B), second = pipeB(B + 0.17 * A);
        const wall = bark(A + 0.52 * B), edge = neck(0.68 * A + B);
        over += unwind * (load2 - over);
        rollOff += pulseTail * (Math.max(unload, over - load2) - rollOff);
        env -= decay * env;
        envSmooth += attack * (env - envSmooth);
        exhaustSeed = Math.imul(exhaustSeed, 1664525) + 1013904223 | 0;
        const air = exhaustSeed / 2147483648;
        const breath2 = (0.13 * rush(air) + 0.077 * chuff(air) + 0.049 * shell(air)) * (1 + 0.7 * rollOff) * envSmooth;
        const pressure = 0.81 * body + 0.73 * first + 0.67 * second + (0.56 + 0.27 * load2 + 0.41 * rollOff) * wall + (0.34 + 0.16 * load2) * edge + breath2;
        tail1 += cover2 * (pressure - tail1);
        tail2 += cover2 * (tail1 - tail2);
        dc += blockDC * (tail2 - dc);
        const portPressure = tail2 - dc;
        return 0.263 * portPressure / Math.sqrt(1 + 0.47 * portPressure * portPressure);
      }
      function tone(lo, hi) {
        const a = 1 - Math.exp(-2 * Math.PI * lo / fs), b = 1 - Math.exp(-2 * Math.PI * hi / fs);
        let bottom = 0, body = 0, B = 1, M = 1, T2 = 1, tB = 1, tM = 1, tT = 1;
        function eq(x) {
          bottom += a * (x - bottom);
          body += b * (x - body);
          B += fast * (tB - B);
          M += fast * (tM - M);
          T2 += fast * (tT - T2);
          return B * bottom + M * (body - bottom) + T2 * (x - body);
        }
        eq.set = (l, m, h2) => {
          tB = 10 ** ((l || 0) / 20);
          tM = 10 ** ((m || 0) / 20);
          tT = 10 ** ((h2 || 0) / 20);
        };
        return eq;
      }
      function chamber(times) {
        const buf = times.map((t) => new Float32Array(Math.round(fs * t)));
        const idx = new Uint32Array(4), fb = new Float64Array(4), tap = new Float64Array(4);
        let tone2 = 0.25, targetTone = 0.25, wet = 0, wetTarget = 0, sub = 0, prevTime = -1;
        function tail3(x) {
          wet += fast * (wetTarget - wet);
          tone2 += slow * (targetTone - tone2);
          sub += 0.011 * (x - sub);
          const y = (x - sub) * 0.37;
          for (let i = 0; i < 4; i++) tap[i] += tone2 * (buf[i][idx[i]] - tap[i]);
          const a = tap[0], b = tap[1], d = tap[2], e = tap[3];
          buf[0][idx[0]] = y + 0.5 * fb[0] * (a + b + d + e);
          buf[1][idx[1]] = y + 0.5 * fb[1] * (a - b + d - e);
          buf[2][idx[2]] = -y + 0.5 * fb[2] * (a + b - d - e);
          buf[3][idx[3]] = y + 0.5 * fb[3] * (a - b - d + e);
          for (let i = 0; i < 4; i++) if (++idx[i] === buf[i].length) idx[i] = 0;
          tail3.left = wet * (a + 0.58 * b - 0.68 * d - 0.32 * e);
          tail3.right = wet * (b + 0.58 * a - 0.68 * e - 0.32 * d);
        }
        tail3.set = (w2, t, damp2) => {
          wetTarget = clamp2(w2 / 100);
          targetTone = 1 - Math.exp(-2 * Math.PI * (7800 * Math.pow(0.075, damp2 / 100)) / fs);
          if (t === prevTime) return;
          prevTime = t;
          for (let i = 0; i < 4; i++) fb[i] = Math.pow(1e-3, buf[i].length / (fs * Math.max(0.1, t)));
        };
        return tail3;
      }
      const eqMotor = tone(135, 1150), eqPipe = tone(100, 480);
      const motorRoom = chamber([0.0117, 0.0161, 0.0197, 0.0269]);
      const pipeRoom = chamber([0.0157, 0.0213, 0.0271, 0.0337]);
      const detectionRate = c(0.014);
      let energy = 0, duck = 1, want = 1, controlClock = 0, motorVolume = 1;
      function saturate(x) {
        const a = Math.abs(x);
        return a < 0.67 ? x : Math.sign(x) * (0.67 + 0.3 * Math.tanh((a - 0.67) / 0.3));
      }
      let cutoffG = 0, amount = 0, left1 = 0, left2 = 0, right1 = 0, right2 = 0;
      const transition = c(8e-3);
      function master(left, right, set, reset) {
        const cutoff = Math.max(300, Math.min(2e4, fs * 0.475, Number(set.masterCutHz) || 4200));
        const target = Math.tan(Math.PI * cutoff / fs), active = set.masterLP ?? 1 ? 1 : 0;
        if (reset || !cutoffG) {
          cutoffG = target;
          amount = active;
          left1 = left2 = right1 = right2 = 0;
        }
        for (let i = 0; i < left.length; i++) {
          cutoffG += fast * (target - cutoffG);
          amount += transition * (active - amount);
          if (Math.abs(amount - active) < 1e-7) amount = active;
          const g = cutoffG, a = 1 / (1 + g * (g + Math.SQRT2)), b = a * g, d = b * g;
          const x = left[i], y = right[i];
          const l = x - left2, r = y - right2;
          const vL = a * left1 + b * l, vR = a * right1 + b * r;
          const outL = left2 + b * left1 + d * l, outR = right2 + b * right1 + d * r;
          left1 = 2 * vL - left1;
          left2 = 2 * outL - left2;
          right1 = 2 * vR - right1;
          right2 = 2 * outR - right2;
          if (amount) {
            left[i] = Math.max(-1, Math.min(1, x + amount * (outL - x)));
            right[i] = Math.max(-1, Math.min(1, y + amount * (outR - y)));
          }
        }
      }
      function read(table, i, q) {
        return table[i] + q * (table[i + 1] - table[i]);
      }
      function render(left, right, s) {
        const aim = Math.max(39, Math.min(340, s.rpm / 20));
        const power = s.gas * (1 - 0.88 * s.cut) * (1 - 0.9 * s.brake);
        const v = Math.min(1.3, s.speed / 26);
        const exhaustTarget = clamp2(s.exhaust ?? 0.68);
        const set = s.mix || {}, resetMaster = s.reset;
        eqMotor.set(set.engineBass, set.engineMid, set.engineTreble);
        eqPipe.set(set.exhaustBass, set.exhaustMid, set.exhaustTreble);
        motorRoom.set(set.engineWet ?? 6, set.engineDecay ?? 0.32, set.engineDamp ?? 58);
        pipeRoom.set(set.exhaustWet ?? 13, set.exhaustDecay ?? 0.54, set.exhaustDamp ?? 64);
        const vol = (set.engineLevel ?? 100) * 0.01;
        const threshold = set.trigger ?? -28, ratio = 1 - 1 / (set.ratio ?? 2.5);
        const limit = set.depth ?? 5, attackDuck = c((set.attack ?? 24) * 1e-3), releaseDuck = c((set.release ?? 230) * 1e-3);
        if (s.reset) {
          motorVolume = vol;
          energy = 0;
          duck = want = 1;
          hz = aim;
          load = power;
          rumble = power;
          speed = v;
          slip = s.slip;
          L = R = 0;
          exhaust = exhaustTarget;
          clack = thump = prevHit = 0;
          gear = s.gear;
          s.reset = false;
        }
        if (s.gear !== gear) {
          gear = s.gear;
          clack = 0.8;
        }
        if (!s.impacts && s.impact > prevHit + 0.01) thump = Math.max(thump, s.impact);
        prevHit = s.impact;
        for (let i = 0; i < left.length; i++) {
          const n = noise(), b = noise(), r = noise(), f = noise();
          hz += toHz * (aim - hz);
          load += (power > load ? open : close) * (power - load);
          rumble += hang * (load - rumble);
          flutter += fast * (s.cut - flutter);
          speed += slow * (v - speed);
          slip += slow * (s.slip - slip);
          rough += slow * (s.rough - rough);
          snow += slow * (s.snow - snow);
          roadLevel2 += fast * (s.road - roadLevel2);
          L += (s.l > L ? open : tail) * (s.l - L);
          R += (s.r > R ? open : tail) * (s.r - R);
          const rpmLoad = clamp2((hz - 46) / 120), running = clamp2((hz - 42) / 35);
          const instability = 0.63 * wander(n), puff = buffet(r);
          const cycle = hz * (1 + (28e-4 + 31e-4 * (1 - running)) * instability);
          theta += cycle * (N / 6 / fs);
          if (theta >= N) theta -= N;
          while (index > 0 && fit[index][0] > hz) index--;
          while (index < fit.length - 2 && fit[index + 1][0] < hz) index++;
          const h2 = theta | 0, m = theta - h2, j = index + 1, w2 = (hz - fit[index][0]) / (fit[j][0] - fit[index][0]);
          const bass = read(low[index], h2, m) * (1 - w2) + read(low[j], h2, m) * w2;
          const treble = read(high[index], h2, m) * (1 - w2) + read(high[j], h2, m) * w2;
          const sub = read(breath[index], h2, m) * (1 - w2) + read(breath[j], h2, m) * w2;
          const torque = 0.2 + 0.145 * running + 0.28 * rumble + 0.345 * load;
          const pressure = (0.7 + 0.3 * running) * (0.16 + 0.27 * rumble + 0.57 * load);
          const inletAir = inlet(n), combustion = fire(b), timing = valve(f);
          const growl = clamp2(0.24 + rpmLoad * 0.66 + speed * 0.23);
          const smooth = clamp2((hz - 85) / 112);
          const air = pressure * (0.02 * combustion + 0.021 * lowAir(n) + 0.021 * growl * inletAir + (3e-3 + 4e-3 * rpmLoad) * timing) * (1 + 1.12 * bass + 1.35 * treble);
          const airG = 1 - Math.exp(-6.28318 * (1180 + 2300 * smooth) / fs);
          smoothed += airG * (air - smoothed);
          next += airG * (smoothed - next);
          const block = torque * (bass + sub * (0.9 * speed - 0.12)) * (1 + 0.042 * puff + 0.049 * instability) + 1.1 * treble * torque * (0.47 + 0.53 * load) * (0.98 + 0.072 * instability) + next;
          const unload = Math.max(0, rumble - load);
          const mechanical = (0.026 * clack + 9e-3 * flutter) * box(b) + (0.039 * clack + (0.127 - 0.052 * exhaust) * unload + 0.125 * thump) * rattle(r);
          clack *= 1 - open;
          thump *= 1 - slow;
          const wheel = 0.069 * speed + 8e-3 * slip + 0.024 * snow;
          const body = chassis(r) * (3e-3 + 0.035 * speed + 0.017 * slip + 0.041 * rough + 0.018 * snow + 0.011 * rumble + 0.085 * unload);
          const road = (body + wheel * (0.42 * roll(r) + 0.19 * tyre(n)) + (4e-3 * speed * speed + 6e-3 * slip + 4e-3 * snow) * hiss(b)) * (1 + 0.1 * puff);
          const blend = 7e-4 * speed + 14e-4 * slip;
          const snowL = (blend + 0.06 * L) * (0.75 * powderL(f) + 0.38 * gravelL(f));
          const snowR = (blend + 0.06 * R) * (0.75 * powderR(r) + 0.38 * gravelR(r));
          exhaust += open * (exhaustTarget - exhaust);
          const tailSound = tailpipe(theta, hz, load, rumble, unload, puff, f);
          const pipe = exhaust * eqPipe(tailSound);
          energy += detectionRate * (pipe * pipe - energy);
          if ((controlClock++ & 15) === 0) {
            const above = 10 * Math.log10(energy + 1e-12) - threshold;
            const knee = above >= 2 ? above : above <= -2 ? 0 : (above + 2) * (above + 2) / 8;
            want = 10 ** (-Math.min(limit, ratio * knee) / 20);
          }
          duck += (want < duck ? attackDuck : releaseDuck) * (want - duck);
          motorVolume += fast * (vol - motorVolume);
          const drive = eqMotor(block + mechanical) * motorVolume * duck;
          motorRoom(drive);
          pipeRoom(pipe);
          const motor = drive + pipe;
          const echo = delay[pos];
          delay[pos] = motor;
          if (++pos === delay.length) pos = 0;
          lp += 0.165 * (echo - lp);
          lp2 += 0.12 * (lp - lp2);
          const stereo = 0.067 * (lp - lp2);
          const dry = 0.96 * motor + 0.068 * lp + road * roadLevel2;
          const a = dry + stereo + motorRoom.left + pipeRoom.left + roadLevel2 * (snowL + 0.23 * snowR);
          const d = dry - stereo + motorRoom.right + pipeRoom.right + roadLevel2 * (snowR + 0.23 * snowL);
          softL += shelf * (a - softL);
          airL += shelf * (softL - airL);
          softR += shelf * (d - softR);
          airR += shelf * (softR - airR);
          left[i] = saturate(airL);
          right[i] = saturate(airR);
        }
        if (render.impactFx) render.impactFx(left, right, s, resetMaster);
        if (render.waveFx) render.waveFx(left, right, s, resetMaster);
        master(left, right, set, resetMaster);
        if (render.wiperFx) render.wiperFx(left, right, s, resetMaster);
        render.reduction = -20 * Math.log10(duck);
        render.detector = 10 * Math.log10(energy + 1e-12);
      }
      return render;
    }
    function driveSoundState(c, road, reset = false, blockSeconds = 0) {
      const v = Math.abs(c.speed), spd = Math.min(1, v / 6), t = c.wheels;
      let dirt = 0, scrub = 0;
      for (let i = 0; i < 4; i++) {
        const w2 = t[i];
        dirt += w2.deep;
        scrub += Math.min(1, Math.abs(w2.slip) * 0.78 + Math.abs(w2.lat) * 1.32);
      }
      const wave = lanternBend(c.distance);
      const g = glassSolver;
      const age = g ? c.t - blockSeconds - g.start : Infinity;
      const wiper = g && c.t > 0 && age < 1.64 ? { start: g.start, age, index: g.strokeIndex, gap: g.start - g.previous } : null;
      return {
        impacts: activeImpacts(c, blockSeconds),
        wiper,
        wave,
        waveClock: wave ? c.t + rallySeed % 10007 * 0.137 : 0,
        rpm: c.rpm,
        gear: c.gear,
        gas: c.crashing ? 0 : c.gas,
        brake: c.brake,
        cut: c.shift < 0 ? 0 : Math.exp(-(((c.shift - 0.46) / 0.196) ** 2)),
        speed: v,
        rough: Math.min(1, Math.abs(c.rough) * 110) * spd,
        slip: Math.min(1, scrub * 0.29) * spd,
        snow: 0.25 * dirt * spd,
        l: Math.min(1, c.sprayL),
        r: Math.min(1, c.sprayR),
        impact: Math.min(1, c.impact),
        road,
        reset
      };
    }
