// @module: геометрия трассы: повороты, высоты, станции, поляны (первую строку build.mjs срезает; исходник — legacy v93)
    let allLamps = [];
    const routeLength = 2500;
    const routeBends = [
      [34, 108, 0.3],
      [120, 232, -0.31],
      [252, 322, 0.315],
      [343, 410, -0.335],
      [438, 532, 0.038],
      [544, 588, 0],
      [634, 752, -0.255],
      [795, 892, 0.334],
      [903, 973, -0.267],
      [987, 1059, 0.346],
      [1127, 1244, -0.17],
      [1260, 1328, -0.33],
      [1346, 1447, 0.266],
      [1512, 1614, -0.345],
      [1631, 1690, 0.216],
      [1710, 1778, -0.19],
      [1804, 1920, 0.356],
      [1929, 2028, -0.28],
      [2052, 2118, 0.32],
      [2152, 2246, -0.39],
      [2272, 2360, 0]
    ];
    const bendSpeeds = [80, 72, 58, 55, 77, 92, 95, 70, 58, 58, 80, 87, 68, 70, 55, 68, 76, 65, 56, 60, 78];
    function roadSlope(s) {
      if (endless) return rally.x(s, true);
      let prev = 0;
      for (const [a, b, k] of routeBends) {
        if (s <= a) return prev;
        if (s < b) return prev + (k - prev) * (0.5 - 0.5 * cos(PI * (s - a) / (b - a)));
        prev = k;
      }
      return prev;
    }
    function roadX(s) {
      if (endless) return rally.x(s);
      let x = -6, prev = 0;
      for (const [a, b, k] of routeBends) {
        if (s <= a) break;
        const length = b - a, u2 = min(1, (s - a) / length);
        x += (k - prev) * (0.5 * length * (u2 - sin(PI * u2) / PI) + max(0, s - b));
        prev = k;
      }
      return x;
    }
    const highPoints = [
      [100, 0],
      [268, 8.2],
      [459, -2.1],
      [736, 13.3],
      [998, -1.7],
      [1232, 11],
      [1511, -5.7],
      [1749, 8.2],
      [1965, -3.6],
      [2227, 12.4],
      [2445, 1.3]
    ];
    function contour(t) {
      return t * t * t * (10 + t * (6 * t - 15));
    }
    function profileAt(s, grade) {
      if (endless) return rally.profile(s, grade);
      let [a, y] = highPoints[0];
      if (s <= a) return grade ? 0 : y;
      for (let i = 1; i < highPoints.length; i++) {
        const [b, z] = highPoints[i];
        if (s < b) {
          const t = (s - a) / (b - a);
          return grade ? (z - y) * 30 * t * t * (1 - t) * (1 - t) / (b - a) : mix(y, z, contour(t));
        }
        a = b;
        y = z;
      }
      return grade ? 0 : y;
    }
    function roadElevation(s) {
      return profileAt(s, false);
    }
    const bankedTurns = [[3, 4.6], [4, 3.2], [8, 5.2], [10, 5.7], [11, 4.1], [15, 5.4], [18, 3.5], [19, 5.6], [20, 4]].map(([n, deg]) => {
      const [a, b, k] = routeBends[n - 1], prev = routeBends[n - 2]?.[2] || 0;
      return [a - (n === 4 ? 6 : 11), b + (n === 3 ? 6 : 10), -Math.sign(k - prev) * Math.tan(deg * PI / 180)];
    });
    function roadTilt(s) {
      const k = roadSlope(s), d = 1 + k * k;
      let tilt2 = profileAt(s, true) * k / d;
      if (endless) return tilt2 + rally.bank(s) / sqrt(d);
      for (const [a, b, slope] of bankedTurns) {
        if (s <= a) break;
        if (s < b) {
          const t = (s - a) / (b - a);
          tilt2 += slope * contour(min(1, t / 0.48, (1 - t) / 0.41)) / sqrt(d);
          break;
        }
      }
      return tilt2;
    }
    function bankReach(off) {
      const x = abs(off);
      return x <= 8 ? off : Math.sign(off) * (8 + 4 * Math.tanh((x - 8) / 4));
    }
    function roadLevel(s, off = 0) {
      return roadElevation(s) + bankReach(off) * roadTilt(s);
    }
    function roadAt(s, x) {
      return roadLevel(s, x - roadX(s));
    }
    const stationLimit = routeLength + 192;
    const routeTable = endless ? null : new Float64Array(stationLimit * 4 + 1);
    if (!endless) for (let i = 1; i < routeTable.length; i++) routeTable[i] = routeTable[i - 1] + Math.hypot(0.25, roadX(i * 0.25) - roadX((i - 1) * 0.25), roadElevation(i * 0.25) - roadElevation((i - 1) * 0.25));
    function trackDistance(s) {
      if (endless) return rally.dist(s);
      if (s <= 0) return s;
      let i = Math.floor(s * 4);
      if (i >= routeTable.length - 1) return routeTable[routeTable.length - 1] + s - stationLimit;
      return mix(routeTable[i], routeTable[i + 1], 4 * s - i);
    }
    const verges = endless ? [] : routeBends.map(([a, b, k], i) => {
      const prev = routeBends[i - 1]?.[2] ?? 0, mid = (k + prev) * 0.5;
      const radius = 2 * (b - a) * (1 + mid * mid) ** 1.5 / (PI * abs(k - prev));
      const start = trackDistance(a), end = trackDistance(b), length = end - start;
      const tight = radius <= 100;
      const next = routeBends[i + 1];
      const until = tight ? min(end + 25, next ? trackDistance(next[0]) : routeLength) : end;
      return { start, end, length, until, tight, outside: -Math.sign(k - prev) };
    });
    function outerWidening(s, side) {
      if (endless) {
        const delta = rally.width(s);
        if (delta) return delta;
      }
      const m = trackDistance(s);
      for (const v of endless ? rally.sector(s).turns : verges) {
        if (m <= v.start) return 0;
        if (m >= v.until) continue;
        if (side !== v.outside) return 0;
        const u2 = (m - v.start) / v.length;
        if (v.tight) {
          const entry = 1 + (m - v.start - 0.55 * v.length) / 24;
          const exit = (v.until - m) / (v.until - v.end + 5);
          return 2.5 * contour(max(0, min(1, entry, exit)));
        }
        const t = max(0, min(1, (u2 - 0.34) / 0.21, (1 - u2) / 0.35));
        return 2 * t * t * (3 - 2 * t);
      }
      return 0;
    }
    const sprintRanges = routeBends.map(([a, b]) => ({ a, b }));
    function bendTreeSetback(s) {
      for (const { a, b } of endless ? rally.sector(s).turns : sprintRanges) {
        if (s <= a) return 0;
        if (s < b) {
          const m = trackDistance(s);
          const t = min(1, (m - trackDistance(a)) / 6, (trackDistance(b) - m) / 6);
          return t * t * (3 - 2 * t);
        }
      }
      return 0;
    }
    const gladeBounds = [
      [1010, 0, 0],
      [1048, 5, 9],
      [1100, 19, 26],
      [1145, 29, 21],
      [1190, 37, 29],
      [1238, 32, 39],
      [1290, 25, 36],
      [1330, 31, 24],
      [1373, 26, 19],
      [1400, 19, 22],
      [1458, 9, 6],
      [1500, 0, 0]
    ];
    const openSnowStart = 30300;
    const waveForestStart = lanternWaveStart + 500, waveForestFull = waveForestStart + 300;
    function waveWoodland(m) {
      return 1 - smoothEdge(59600, 62e3, m);
    }
    function lanternDensity(m, brush = false) {
      if (m <= 20300 || m >= 62e3) return 1;
      if (m < 3e4) {
        if (brush || m >= 27300) return 1;
        if (m < 21300) return 1 - 0.8 * contour((m - 20300) / 1e3);
        if (m <= 26300) return 0.2;
        return 0.2 + 0.8 * contour((m - 26300) / 1e3);
      }
      if (m < openSnowStart) return 1 - contour((m - 3e4) / 300);
      if (m <= waveForestStart) return 0;
      return smoothEdge(waveForestStart, waveForestFull, m);
    }
    function gladeWidth(s, side, planting = false) {
      if (endless) {
        const gap = rally.glade(s, side);
        if (!lastLantern) return gap;
        const m2 = trackDistance(s);
        if (m2 <= 26300 || m2 >= 62e3) return gap;
        if (m2 >= lanternWaveStart) {
          const opening = gap * (1 - waveWoodland(m2));
          if (planting) return opening;
          return mix(opening, 65, (1 - lanternDensity(m2)) ** 3);
        }
        const close = contour(sat((m2 - 26300) / 1e3)) * (1 - contour(sat((m2 - 3e4) / 300)));
        const edge = gap && close && rally.sector(s).glade ? gap * (1 - close) : gap;
        if (planting || m2 <= 3e4) return edge;
        const bare = 1 - lanternDensity(m2);
        return mix(edge, 65, m2 < 30300 ? bare : bare * bare * bare);
      }
      const m = trackDistance(s);
      if (m <= 1010 || m >= 1500) return 0;
      const k = side < 0 ? 1 : 2;
      let i = 1;
      while (m > gladeBounds[i][0]) i++;
      const a = gladeBounds[i - 1], b = gladeBounds[i];
      const t = (m - a[0]) / (b[0] - a[0]);
      const width = mix(a[k], b[k], t * t * (3 - 2 * t));
      const ripple = 1.35 * sin(0.099 * m + side * 0.9) + 0.78 * sin(0.178 * m - 1.6 * side);
      return width + ripple * Math.min(1, width / 12);
    }
    function roadStation(m) {
      if (endless) return rally.station(m);
      if (m <= 0) return m;
      let a = 0, b = routeTable.length - 1;
      if (m >= routeTable[b]) return stationLimit + m - routeTable[b];
      while (a + 1 < b) {
        let k = a + b >> 1;
        if (routeTable[k] < m) a = k;
        else b = k;
      }
      return 0.25 * (a + (m - routeTable[a]) / (routeTable[b] - routeTable[a]));
    }
    const finishStation = endless ? 0 : roadStation(routeLength);
    const worldEnd = Math.ceil(finishStation) + 156;
    const bendNotes = endless ? [] : routeBends.map(([a, b, k], i) => {
      const direction = Math.sign(k - (i ? routeBends[i - 1][2] : 0));
      const from = trackDistance(a), to = trackDistance(b);
      const restartAt = i < 5 ? [0, 108, 231, 327, 426][i] : Math.floor(from - 19);
      return [Math.round(trackDistance((a + b) * 0.5)), to, direction, bendSpeeds[i], restartAt];
    });
    const roadLamps = endless ? [] : [
      [-75, -1, 0],
      [-34, 1, 1],
      [-6, -1, 1],
      [32, 1, 1],
      [65, -1, 0],
      [103, 1, 0],
      [203, -1, 1],
      [241, 1, 1],
      [283, -1, 0],
      [320, 1, 0],
      [363, 1, 1],
      [407, -1, 1],
      [505, -1, 0],
      [547, 1, 0],
      [581, -1, 1],
      [612, 1, 1],
      [658, -1, 0],
      [726, 1, 0],
      [814, -1, 1],
      [851, -1, 1],
      [898, 1, 0],
      [938, 1, 0],
      [1004, -1, 1],
      [1043, -1, 1],
      [1148, 1, 0],
      [1194, 1, 0],
      [1240, 1, 0],
      [1310, 1, 1],
      [1357, -1, 1],
      [1409, -1, 1],
      [1507, 1, 0],
      [1554, 1, 0],
      [1600, 1, 1],
      [1645, -1, 1],
      [1691, -1, 1],
      [1740, 1, 0],
      [1793, 1, 0],
      [1898, -1, 1],
      [1941, -1, 1],
      [1988, 1, 1],
      [2032, 1, 0],
      [2073, 1, 0],
      [2127, -1, 1],
      [2175, -1, 1],
      [2223, 1, 0],
      [2264, 1, 0],
      [2361, -1, 1],
      [2414, -1, 1],
      [2454, 1, 0],
      [2496, 1, 1],
      [2538, -1, 1],
      [2592, 1, 0],
      [2630, 1, 0]
    ].map(([m, k, w2]) => [roadStation(m), k, w2]);
