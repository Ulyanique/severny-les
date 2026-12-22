// Расстановка фонарей и проводов бесконечной трассы: хэш-шум фикстур, слоты
// ламп, секции с редкими/розовыми лампами, подходы волны фонарей, плотность
// по золотому сечению. Чистая математика; ES-модуль — источник истины, build
// собирает его esbuild'ом в IIFE `lamp_placement_module`.
// deps = { rallySeed, lastLantern, smoothEdge, roadStation, trackDistance }
// Golden: scripts/golden-lamp.mjs.

export function createLampPlacement(deps) {
  const { rallySeed, lastLantern, smoothEdge, roadStation, trackDistance } = deps;

  function fixtureNoise(index, salt) {
    let x = (rallySeed ^ Math.imul(index, 2654435769) ^ salt) >>> 0;
    x = Math.imul(x ^ x >>> 16, 2146121005);
    x = Math.imul(x ^ x >>> 15, 2221713035);
    return ((x ^ x >>> 16) >>> 0) / 4294967296;
  }
  const lampsPerBlock = 106;
  function lampSection(block) {
    const base = block * lampsPerBlock - 3 - rallySeed % 6;
    const sparse = base + 11 * (5 + Math.floor(2 * fixtureNoise(block, 43474))) - 3;
    const pinkStart = block % 6 === 1 + Math.floor(5 * fixtureNoise(0, 15895)) ? base + 11 * (1 + Math.floor(3 * fixtureNoise(block, 60777))) + Math.floor(2 * fixtureNoise(block, 51975)) : null;
    return { sparse, pinkStart };
  }
  function lampSlot(s) {
    const grid = Math.round((s + 6) / 42);
    const original = grid - Math.floor((grid + 3 + rallySeed % 6) / 12);
    if (original < 0) return original;
    const block = Math.floor(original / 110), i = original - 4 * block;
    const { sparse } = lampSection(block);
    if (i < sparse) return i;
    if (i >= sparse + 6) return i - 4;
    return i < sparse + 3 ? sparse : sparse + 1;
  }
  function ordinaryLamp(i) {
    const block = i < 0 ? 0 : Math.floor(i / lampsPerBlock);
    const { sparse, pinkStart } = lampSection(block);
    const j = i + 4 * block + (i < sparse ? 0 : i < sparse + 2 ? 2 : 4);
    const grid = j + Math.floor((j + 3 + rallySeed % 6) / 11);
    const shift = i === sparse ? -18 : i === sparse + 1 ? 18 : 0;
    const s = 42 * grid - 6 + 8 * (fixtureNoise(j, 11) - 0.5) + shift;
    const rose = pinkStart !== null && i >= pinkStart && i < pinkStart + 10;
    return { s, w: rose ? 2 : +(fixtureNoise(j, 23) < 0.53), index: j };
  }
  let lanternApproach;
  function approachSites() {
    if (lanternApproach) return lanternApproach;
    const sites = /* @__PURE__ */ new Map();
    let prev = -Infinity;
    for (let j = 0; j <= 14; j++) {
      const m = 30300 + 4e3 * (Math.pow(20, j / 14) - 1) / 19, s = roadStation(m);
      let k = lampSlot(s);
      for (const n of [k - 1, k + 1]) if (Math.abs(ordinaryLamp(n).s - s) < Math.abs(ordinaryLamp(k).s - s)) k = n;
      prev = Math.max(prev + 1, k);
      sites.set(prev, { s, w: j % 2 });
    }
    lanternApproach = sites;
    return sites;
  }
  const warmLeadLamp = 35300, redLampSpacing = 1e3;
  const redLampMetres = Array.from({ length: 10 }, (_, i) => warmLeadLamp + (i + 1) * redLampSpacing);
  function lampFixture(i) {
    const p = ordinaryLamp(i);
    if (!lastLantern || p.s < 20500 || p.s > 62e3) return p;
    const m = trackDistance(p.s);
    if (m < 21300 || m >= 62e3) return p;
    if (m < 3e4) {
      p.active = i * 2 % 5 <= 0.5 + 4 * (1 - smoothEdge(21300, 26300, m));
    } else if (m < 34800) {
      const target = approachSites().get(i);
      if (target) {
        p.s = target.s;
        p.w = target.w;
      } else p.active = m < 30270 && i * 2 % 5 <= 0.5 + 4 * smoothEdge(3e4, 30270, m);
    } else if (Math.abs(m - 48300) < 300) {
      const s = roadStation(48300);
      p.active = lampSlot(s) === i;
      if (p.active) {
        p.s = s;
        p.w = 1;
      }
    } else if (m < 48300) {
      const j = Math.round((m - warmLeadLamp) / redLampSpacing), target = warmLeadLamp + redLampSpacing * j;
      p.active = j >= 0 && j <= redLampMetres.length && Math.abs(m - target) < 300 && lampSlot(roadStation(target)) === i;
      if (p.active) {
        p.s = roadStation(target);
        p.w = j === 0 ? 1 : 2 + j;
      }
    } else {
      const density = smoothEdge(48300, 62e3, m);
      p.active = i * 0.618033988749895 % 1 < density;
    }
    return p;
  }
  function lampSite(i) {
    return lampFixture(i).s;
  }
  function ordinaryWire(i) {
    const s = -14 + 36 * i, near = lampSlot(s);
    let prev = ordinaryLamp(near - 1).s;
    for (let j = near; j <= near + 1; j++) {
      const next = ordinaryLamp(j).s;
      if (next - prev > 70 && next - prev < 95 && s > prev + 4 && s < next - 4) return null;
      if (Math.abs(s - prev) < 2.4) return prev + 2.4;
      prev = next;
    }
    return Math.abs(s - prev) < 2.4 ? prev + 2.4 : s;
  }
  function wireSite(i) {
    const s = ordinaryWire(i);
    if (!lastLantern || s === null || s < 20500 || s > 62e3) return s;
    const m = trackDistance(s);
    if (m < 21300 || m >= 62e3) return s;
    if (m >= 30300 && m < 48300) return null;
    const density = m < 30300 ? 1 - smoothEdge(21300, 30300, m) : smoothEdge(48300, 62e3, m);
    return Math.floor(i / 4) * 0.618033988749895 % 1 < density ? s : null;
  }

  return { fixtureNoise, lampSection, lampSlot, ordinaryLamp, lampFixture, lampSite, ordinaryWire, wireSite };
}
