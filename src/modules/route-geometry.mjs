// Геометрия трассы (чистая часть): повороты, высоты, станции, дистанции.
// ES-модуль — источник истины; build собирает его esbuild'ом в IIFE
// `route_geometry_module`, а 17-route-geometry.js в бандле получает функции
// деструктуризацией результата фабрики. Golden-тест: scripts/golden-route.mjs
// (значения сняты с legacy-реализации до переноса, сверка с точностью 0).
//
// deps = {
//   math: { sin, cos, tan, abs, sqrt, PI, min, max, mix },
//   rally: () => rallyObject,     // нужен только в endless-режиме
//   isEndless: () => boolean,
//   routeLength = 2500,
// }

export const ROUTE_BENDS = [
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

export const BEND_SPEEDS = [80, 72, 58, 55, 77, 92, 95, 70, 58, 58, 80, 87, 68, 70, 55, 68, 76, 65, 56, 60, 78];

export const HIGH_POINTS = [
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

// Плавная ступень 0..1 (quintic smoothstep без клампа) — нужна и генератору ралли.
export function contour(t) {
  return t * t * t * (10 + t * (6 * t - 15));
}

export function createRouteGeometry(deps) {
  const { sin, cos, tan, abs, sqrt, PI, min, max, mix } = deps.math;
  const rally = deps.rally;
  const isEndless = deps.isEndless;
  const routeLength = deps.routeLength ?? 2500;

  function roadSlope(s) {
    if (isEndless()) return rally().x(s, true);
    let prev = 0;
    for (const [a, b, k] of ROUTE_BENDS) {
      if (s <= a) return prev;
      if (s < b) return prev + (k - prev) * (0.5 - 0.5 * cos(PI * (s - a) / (b - a)));
      prev = k;
    }
    return prev;
  }

  function roadX(s) {
    if (isEndless()) return rally().x(s);
    let x = -6, prev = 0;
    for (const [a, b, k] of ROUTE_BENDS) {
      if (s <= a) break;
      const length = b - a, u2 = min(1, (s - a) / length);
      x += (k - prev) * (0.5 * length * (u2 - sin(PI * u2) / PI) + max(0, s - b));
      prev = k;
    }
    return x;
  }

  function profileAt(s, grade) {
    if (isEndless()) return rally().profile(s, grade);
    let [a, y] = HIGH_POINTS[0];
    if (s <= a) return grade ? 0 : y;
    for (let i = 1; i < HIGH_POINTS.length; i++) {
      const [b, z] = HIGH_POINTS[i];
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
    const [a, b, k] = ROUTE_BENDS[n - 1], prev = ROUTE_BENDS[n - 2]?.[2] || 0;
    return [a - (n === 4 ? 6 : 11), b + (n === 3 ? 6 : 10), -Math.sign(k - prev) * tan(deg * PI / 180)];
  });

  function roadTilt(s) {
    const k = roadSlope(s), d = 1 + k * k;
    let tilt2 = profileAt(s, true) * k / d;
    if (isEndless()) return tilt2 + rally().bank(s) / sqrt(d);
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
  let routeTable = null;
  function ensureTable() {
    if (routeTable || isEndless()) return routeTable;
    routeTable = new Float64Array(stationLimit * 4 + 1);
    for (let i = 1; i < routeTable.length; i++) routeTable[i] = routeTable[i - 1] + Math.hypot(0.25, roadX(i * 0.25) - roadX((i - 1) * 0.25), roadElevation(i * 0.25) - roadElevation((i - 1) * 0.25));
    return routeTable;
  }

  function roadStation(m) {
    if (isEndless()) return rally().station(m);
    if (m <= 0) return m;
    ensureTable();
    let a = 0, b = routeTable.length - 1;
    if (m >= routeTable[b]) return stationLimit + m - routeTable[b];
    while (a + 1 < b) {
      let k = a + b >> 1;
      if (routeTable[k] < m) a = k;
      else b = k;
    }
    return 0.25 * (a + (m - routeTable[a]) / (routeTable[b] - routeTable[a]));
  }

  function trackDistance(s) {
    if (isEndless()) return rally().dist(s);
    if (s <= 0) return s;
    ensureTable();
    let i = Math.floor(s * 4);
    if (i >= routeTable.length - 1) return routeTable[routeTable.length - 1] + s - stationLimit;
    return mix(routeTable[i], routeTable[i + 1], 4 * s - i);
  }

  return {
    roadSlope, roadX, contour, profileAt, roadElevation, roadTilt,
    bankReach, roadLevel, roadAt, trackDistance, roadStation,
    routeBends: ROUTE_BENDS, bendSpeeds: BEND_SPEEDS, highPoints: HIGH_POINTS,
    bankedTurns, stationLimit
  };
}
