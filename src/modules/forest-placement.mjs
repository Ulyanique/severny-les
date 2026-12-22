// Решения раскладки леса: block-сид и счётчики setback, waveStand (волна
// фонарей), keepPlant (плотность по морде трассы), place-решения (glade/
// clearance/widening/корень) и циклы кандидатов fillBlock. Эмиссия геометрии
// (матрицы, registerTree, меши) осталась в чанке 07 и зовётся через emit.
// ES-модуль — источник истины, build собирает его esbuild'ом в IIFE
// `forest_placement_module`.
// deps = { rand, setSeed, streaming, surface, widening, rallySeed, lastLantern,
//          trackDistance, lanternDensity, waveWoodland, waveForestStart,
//          waveForestFull, lanternWaveStart, bendTreeSetback, gladeWidth,
//          roadLevel, lampSlot, lampFixture, wireSite, smoothEdge }
// Golden: scripts/golden-forest.mjs.

export function createForestPlacer(deps) {
  const { rand, setSeed, streaming, surface, widening, rallySeed, lastLantern, trackDistance, lanternDensity, waveWoodland, waveForestStart, waveForestFull, lanternWaveStart, bendTreeSetback, gladeWidth, roadLevel, lampSlot, lampFixture, wireSite, smoothEdge } = deps;
  const between = (lo, hi) => lo + (hi - lo) * rand(), int = (n) => rand() * n | 0;
  const tau = Math.PI * 2, sin2 = Math.sin, cos2 = Math.cos;
  const blockLength = 36;
  const treeCounts = [0, 0];

  function treeSample(n) {
      n = Math.imul(n ^ n >>> 16, 2146121005);
      n = Math.imul(n ^ n >>> 15, 2221713035);
      return ((n ^ n >>> 16) >>> 0) / 4294967296;
    }
    function setback(side) {
      const lane = side > 0 ? 1 : 0, n = treeCounts[lane]++;
      const keep = Math.floor(5 * treeSample(1831 + Math.floor(n / 5) + lane * 45271));
      return n % 5 === keep ? 0 : 0.82 + 0.36 * treeSample(91787 + n + lane * 33739);
    }
  
  function fillBlock(s0, emit) {
      const story = streaming && lastLantern && trackDistance(s0 + blockLength) > 20300 && trackDistance(s0) < 62e3;
      let treeIndex = 0, brushIndex = 0;
      const waveBlock = story && trackDistance(s0 + blockLength) > lanternWaveStart;
      function waveStand(m, side, depth) {
        const d = m - waveForestStart;
        if (d < 0) return false;
        if (m >= waveForestFull) return true;
        const progress = smoothEdge(0, 300, d);
        const phase = rallySeed % 107 * 0.041;
        const sweep = d * (side < 0 ? 0.153 : 0.126) + 0.55 * sin2(0.073 * d + phase + side) + (side < 0 ? -0.75 : -2.61);
        const stand = cos2(sweep) + 0.22 * cos2(0.211 * d + phase - side);
        if (stand < 0.31 - 1.54 * smoothEdge(0, 198, d)) return false;
        return depth < 12.5 + 37.5 * progress + 1.3 * stand;
      }
      function keepPlant(kind, s) {
        const brush2 = kind === 9, index = brush2 ? brushIndex++ : treeIndex++;
        const density = lanternDensity(trackDistance(s), brush2);
        if (density <= 0 || density >= 1) return density >= 1;
        const key = Math.imul(s0 / blockLength, 2654435761) ^ Math.imul(Math.floor(index / 5), 1779033703) ^ rallySeed ^ (brush2 ? 97196423 : 1013904242);
        const phase = Math.floor(5 * treeSample(key));
        const rank = (index + phase) % 5;
        return rank + treeSample(key ^ Math.imul(rank + 1, 1759714724)) < 5 * density;
      }
      if (streaming) {
        const block = s0 / blockLength;
        setSeed(treeSample(Math.imul(block, 2654435761) ^ rallySeed ^ 1220483493) * 4294967296);
        treeCounts[0] = block * 95 + (block > 0 ? 2 : 0);
        treeCounts[1] = block * 95 + (block > 0 ? 1 : 0);
      }
      function place(kind, s, side, x, r, h2, shade, y = 0.34) {
        const angle = rand() * tau;
        let distance = x + (kind === 9 ? 0 : setback(side));
        if (waveBlock) {
          const m = trackDistance(s);
          if (!waveStand(m, side, distance)) return;
          if (m < 62e3 && distance < 19 && kind < 9) {
            const inset = waveWoodland(m) * (1 - smoothEdge(11, 19, distance));
            const edge = 6.57 + 0.56 * (distance - 7.08);
            distance += (edge - distance) * inset;
            if (distance < 8.05) {
              const i = lampSlot(s), lamp = lampFixture(i);
              const wire = side > 0 ? wireSite(Math.round((s + 14) / 36)) : null;
              if (lamp.active !== false && (i % 2 === 0 ? -1 : 1) === side && Math.abs(lamp.s - s) < 1.35 || wire !== null && Math.abs(wire - s) < 1.35) distance = 8.05;
            }
          }
        }
        const shift = distance < 12.5 ? widening(s, side) * Math.min(1, (12.5 - distance) / 4) : 0;
        const clearance = kind === 9 ? 0 : bendTreeSetback(s);
        let off = side * (distance + shift + clearance), ground;
        const gap = gladeWidth(s, side, true);
        if (gap > 0) {
          const seed2 = s * 15431 + x * 971 + side * 3313 | 0;
          const pick = treeSample(seed2), spread = treeSample(seed2 + 78927);
          const open = Math.min(1, gap / 18);
          if (kind === 9) {
            if (pick < open * 0.89) return;
            off += side * gap * (0.57 + 0.48 * spread);
          } else {
            if (kind >= 10) off += side * open * (3 + spread * 8);
            if (kind < 9 && h2 > 0.73 && pick < 0.069 * open) {
              off += side * gap * (0.93 + 0.26 * spread);
            }
            if (surface) ground = surface(s, off);
            const edge = ground ? ground.edge : 4.86 + widening(s, side);
            if (Math.abs(off) - edge < gap + open * pick * 3.2) return;
          }
        }
        if (story && !waveBlock && !keepPlant(kind, s)) return;
        const level = roadLevel(s, off);
        const root = surface ? Math.min(level + y, (ground || surface(s, off)).worldHeight - 0.025) : level + y;
        emit(kind, s, off, angle, r, h2, shade, root);
      }
      const empty = story && trackDistance(s0) >= 30300 && trackDistance(s0 + blockLength) <= waveForestStart;
      if (!empty) for (const side of [-1, 1]) {
        for (let j = 0; j < 10; j++) {
          const s = s0 + (j + rand()) * 3.6;
          const pine = rand() < 0.53;
          place(pine ? 5 + int(4) : int(5), s, side, between(7.43, 10.63), between(0.72, 1.2), between(0.75, 1.39), between(0.86, 1.16));
        }
        for (let j = 0; j < 7; j++) {
          const s = s0 + between(0, 36);
          place(int(5), s, side, between(7.08, 12.21), between(0.3, 0.67), between(0.18, 0.58), between(0.81, 1.14));
        }
        for (let j = 0; j < 14; j++) {
          const s = s0 + (j + rand()) * (36 / 14);
          place(rand() < 0.45 ? 5 + int(4) : int(5), s, side, between(10.3, 16), between(0.87, 1.35), between(0.8, 1.57), between(0.49, 0.82));
        }
        for (let j = 0; j < 64; j++) {
          const s = s0 + between(0, 36), x = between(15.2, 46);
          place(10 + int(4), s, side, x, between(0.64, 1.54), between(0.6, 1.45), between(0.35, 0.67), 0.15);
        }
        for (let j = 0; j < 22; j++) {
          const s = s0 + between(0, 36);
          place(9, s, side, between(6.42, 12.11), between(0.32, 1), between(0.32, 1.03), between(0.51, 0.91), 0.42);
        }
      }
      if (s0 === 0) {
        place(2, 5.6, -1, 7.15, 0.58, 0.3, 1);
        place(7, 8.35, -1, 7.36, 1.15, 0.96, 1);
        place(2, 9.8, 1, 7.22, 0.67, 0.47, 0.94);
      }
      }


  return { fillBlock };
}
