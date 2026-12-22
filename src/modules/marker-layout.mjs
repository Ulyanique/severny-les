// Раскладка маркеров-делиниаторов у поворотов: сбор столбов-ориентиров
// (лампы/провода в endless, roadLamps+шаг 36м в спринте), сдвиг целей на 1.5м
// от столбов, позиции/рысканья сайтов. Чистая математика; ES-модуль — источник
// истины, build собирает его esbuild'ом в IIFE `marker_layout_module`.
// deps = { endless, rally, lampSlot, lampFixture, wireSite, trackDistance,
//          roadStation, roadX, verges, roadLamps, worldEnd, surface(s, off) }
// Golden: scripts/golden-layout.mjs.

export function createMarkerLayout(deps) {
  const { endless, rally, lampSlot, lampFixture, wireSite, trackDistance, roadStation, roadX, verges, roadLamps, worldEnd, surface } = deps;

  function layOutMarkers(centre = 0) {
    const poles = [];
    let bends;
    if (endless) {
      const lo = centre - 188, hi = centre + 228;
      bends = rally.bendsBetween(lo, hi).filter((b) => b.a >= lo && b.a <= hi);
      const lamp = lampSlot(centre), wire = Math.round((centre + 14) / 36);
      for (let i = lamp - 7; i <= lamp + 7; i++) {
        const p = lampFixture(i);
        if (p.active !== false) poles.push(trackDistance(p.s));
      }
      for (let i = wire - 7; i <= wire + 7; i++) {
        const s = wireSite(i);
        if (s !== null) poles.push(trackDistance(s));
      }
    } else {
      bends = verges;
      for (const [s] of roadLamps) poles.push(trackDistance(s));
      for (let s = -86; s < worldEnd - 12; s += 36) poles.push(trackDistance(s));
    }
    poles.sort((a, b) => a - b);
    const sites = [];
    function pair(target) {
      let lo = target, hi = target;
      for (let i = poles.length - 1; i >= 0; i--) if (Math.abs(poles[i] - lo) < 1.5) lo = poles[i] - 1.5;
      for (const m2 of poles) if (Math.abs(m2 - hi) < 1.5) hi = m2 + 1.5;
      const m = target - lo < hi - target ? lo : hi;
      const s = roadStation(m), approach = roadStation(m - 25);
      for (const side of [-1, 1]) {
        const offset = side * (surface(s, side).edge + 0.525), x = roadX(s) + offset;
        const y = surface(s, offset).worldHeight;
        const yaw = Math.atan2(roadX(approach) - x, s - approach);
        sites.push({ m, s, side, x, y, z: -s, yaw });
      }
    }
    for (const bend of bends) {
      if (!bend.tight) continue;
      for (const ahead of [40, 20, 9, 3]) pair(bend.start - ahead);
    }
    if (endless) sites.sort((a, b) => a.s - b.s || a.side - b.side);
    return sites;
  }

  return layOutMarkers;
}
