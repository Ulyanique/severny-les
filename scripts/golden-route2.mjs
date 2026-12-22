// Golden остатка геометрии (verges/поляны/фонари/ноты): снято с legacy 17-го чанка
// ДО переноса в createRouteGeometry. Sprint-ветка полностью + endless-делегирование
// в мок-rally. Сверка === (объекты verges — по JSON).
import { createRouteGeometry } from '../src/modules/route-geometry.mjs';
import { createCarPhysics } from '../src/modules/car-physics.mjs';

const { sin, cos, tan, abs, sqrt, exp, PI, min, max } = Math;
const sat = (x) => max(0, min(1, x));
const mix = (a, b, f) => a + (b - a) * f;
const bell = (x, c, w2) => exp(-((x - c) ** 2) / (w2 * w2));
const phys = createCarPhysics({ math: { sin, cos, abs, sqrt, exp, PI, min, max }, sat, mix, bell, roadAt: () => 0, roadX: () => 0, roadSlope: () => 0, trackDistance: (s) => s, roadStation: (m) => m, trunkBins: new Map(), registerImpact: () => {}, poleImpacts: () => undefined, roadSurface: () => null });
const smoothEdge = phys.smoothEdge;

const mockRally = {
  width: (s) => (s > 1000 ? 1.5 : 0),
  glade: () => 7.25,
  dist: (s) => s,
  sector: () => ({ turns: [{ start: 0, end: 100, until: 120, outside: 1, length: 100, tight: false }], glade: null })
};
function make(endless, rally, lastLantern) {
  return createRouteGeometry({
    math: { sin, cos, tan, abs, sqrt, PI, min, max, mix },
    rally: () => rally,
    isEndless: () => endless,
    routeLength: 2500,
    smoothEdge: () => smoothEdge,
    lastLantern,
    lanternWaveStart: 48300
  });
}
const GOLDEN = {"sprint":[["vergesLen",21],["verge0",{"start":34,"end":109.22899145769532,"length":75.22899145769532,"until":109.22899145769532,"tight":false,"outside":-1}],["verge7",{"start":812.1536449469934,"end":911.709090751178,"length":99.55544580418461,"until":911.709090751178,"tight":false,"outside":-1}],["verge20",{"start":2334.1448506112456,"end":2424.8785753544225,"length":90.73372474317694,"until":2424.8785753544225,"tight":false,"outside":-1}],["sprintRanges3",{"a":343,"b":410}],["finishStation",2435.022307061191,"worldEnd",2592],["bendNotesLen",21],["bendNote0",[71,109.22899145769532,1,80,0]],["bendNote10",[1216,1275.0438112954346,-1,80,1136]],["roadLampsLen",53],["roadLamp0",[-75,-1,0]],["roadLamp25",[1163.6534984326026,1,0]],["roadLamp50",[2473.0222983129647,-1,1]],["ow",0,0,0,0],["ow",50,0,0,1],["ow",108,0,0,0],["ow",200,1.841085308334368,0,1],["ow",500,0,1.9883395294053712,1],["ow",1000,0,0,1],["ow",1500,0,0,0],["ow",2000,2.5,0,1],["ow",2360,0,0,0],["ow",2500,0,0,0],["gw",900,0,0],["gw",1010,6.286373873304566,3.547040911089919],["gw",1050,18.57684132160671,9.899884109154353],["gw",1200,37.585800064329334,34.19524981147257],["gw",1350,19.80767957297088,21.99453158513867],["gw",1499,0,0],["gw",1500,0,0],["gw",1700,0,0],["ld",0,1,1,1],["ld",20300,1,1,1],["ld",20800,0.6,1,1],["ld",21300,0.2,1,1],["ld",24000,0.2,1,1],["ld",26300,0.2,1,1],["ld",27000,0.8695359999999999,1,1],["ld",27300,1,1,1],["ld",29500,1,1,1],["ld",30000,1,1,1],["ld",30300,0,0,1],["ld",31000,0,0,1],["ld",48300,0,0,1],["ld",48800,0,0,1],["ld",49000,0.7407407407407407,0.7407407407407407,1],["ld",59600,1,1,1],["ld",62000,1,1,0],["ld",70000,1,1,0]],"endless":[["ow-endless",0,1.5,7.25,7.25],["verges-endless",0,0,156,0,0]]};
let fail = 0;
const eq = (label, a, b) => {
  const sa = a !== null && typeof a === 'object' ? JSON.stringify(a) : a;
  const sb = b !== null && typeof b === 'object' ? JSON.stringify(b) : b;
  if (sa !== sb) { console.error(label, 'got', sa, 'want', sb); fail++; }
};
{
  const G = make(false, undefined, true);
  const rows = [];
  rows.push(['vergesLen', G.verges.length]);
  rows.push(['verge0', G.verges[0]]);
  rows.push(['verge7', G.verges[7]]);
  rows.push(['verge20', G.verges[20]]);
  rows.push(['sprintRanges3', G.sprintRanges[3]]);
  rows.push(['finishStation', G.finishStation, 'worldEnd', G.worldEnd]);
  rows.push(['bendNotesLen', G.bendNotes.length]);
  rows.push(['bendNote0', G.bendNotes[0]]);
  rows.push(['bendNote10', G.bendNotes[10]]);
  rows.push(['roadLampsLen', G.roadLamps.length]);
  rows.push(['roadLamp0', G.roadLamps[0]]);
  rows.push(['roadLamp25', G.roadLamps[25]]);
  rows.push(['roadLamp50', G.roadLamps[50]]);
  for (const s of [0, 50, 108, 200, 500, 1000, 1500, 2000, 2360, 2500]) {
    rows.push(['ow', s, G.outerWidening(s, 1), G.outerWidening(s, -1), G.bendTreeSetback(s)]);
  }
  for (const s of [900, 1010, 1050, 1200, 1350, 1499, 1500, 1700]) {
    rows.push(['gw', s, G.gladeWidth(s, 1), G.gladeWidth(s, -1)]);
  }
  for (const m of [0, 20300, 20800, 21300, 24000, 26300, 27000, 27300, 29500, 30000, 30300, 31000, 48300, 48800, 49000, 59600, 62000, 70000]) {
    rows.push(['ld', m, G.lanternDensity(m), G.lanternDensity(m, true), G.waveWoodland(m)]);
  }
  for (let i = 0; i < GOLDEN.sprint.length; i++) {
    const a = rows[i], b = GOLDEN.sprint[i];
    for (let j = 0; j < b.length; j++) eq(`sprint row${i} col${j}`, a[j], b[j]);
  }
}
{
  const G = make(true, mockRally, false);
  eq('ow-endless', [G.outerWidening(500, 1), G.outerWidening(1500, 1), G.gladeWidth(1500, 1), G.gladeWidth(500, -1)], GOLDEN.endless[0].slice(1));
  eq('verges-endless', [G.verges.length, G.finishStation, G.worldEnd, G.bendNotes.length, G.roadLamps.length], GOLDEN.endless[1].slice(1));
}
if (fail) { console.error('GOLDEN ROUTE2 FAIL:', fail); process.exit(1); }
console.log('GOLDEN ROUTE2 OK: verges/glades/density/notes/lamps exact match');
