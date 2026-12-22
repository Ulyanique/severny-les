// Golden снежного рельефа: пробы сняты с legacy 08-го чанка ДО переноса
// в src/modules/snow-terrain.mjs. Сверка ===: fillSnowSamples, streamer окна,
// generatePowderSpans (обе ветки endless, контрольные суммы массивов).
import { createRouteGeometry } from '../src/modules/route-geometry.mjs';
import { snowProfileRows, fillSnowSamples, createSnowStreamer, generatePowderSpans } from '../src/modules/snow-terrain.mjs';

const { sin, cos, tan, abs, sqrt, PI, min, max } = Math;
const mix = (a, b, f) => a + (b - a) * f;
const geo = createRouteGeometry({ math: { sin, cos, tan, abs, sqrt, PI, min, max, mix }, rally: () => undefined, isEndless: () => false, routeLength: 2500, smoothEdge: () => () => 0, lastLantern: true, lanternWaveStart: 48300 });
const goldGeo = { roadX: geo.roadX, roadLevel: geo.roadLevel, roadTilt: geo.roadTilt, roadSlope: geo.roadSlope };
const GOLDEN = {"fillProbes":[-6,0,0,0,-6,0,0,0,-34.829498291015625,2.787139415740967,-0.03052709624171257,0.33399999141693115,-30.770000457763672,0],"fillLen":12288,"streamProbes":[-30.770000457763672,1.2999999523162842,0,0,-30.770000457763672,1.2999999523162842,0,0],"worldEnd":2592,"powder":{"true":{"spansLen":21,"span0":{"lo":0,"start":0,"hi":43.13511431720107},"span5":{"lo":252.9456983272103,"start":10230,"hi":295.414061689109},"spanLast":{"lo":1013.900099282863,"start":41305,"hi":1020.1393255915609},"lens":[166980,166980,166980,166980],"sums":[2381771286983.039,43392118801.19855,5547694625.726896,16332916917.60293],"probes":[-3.832834603486117,-0.3207527635712176,2.0761432918999345,1.3298900444524806,3.600690592010592,0.14804547915683516,4.146021383237094]},"false":{"spansLen":54,"span0":{"lo":-104,"start":0,"hi":-60.86488568279892},"span5":{"lo":148.9456983272103,"start":10230,"hi":191.4140616891091},"spanLast":{"lo":2580.067800863263,"start":109065,"hi":2586.7172154365003},"lens":[438020,438020,438020,438020],"sums":[40568369308529.33,297134174018.74365,38123860259.48852,112665668107.09047],"probes":[-3.832834603486117,-104.32075276357122,2.0761432918999345,1.3298900444524806,3.600690592010592,0.14804547915683516,4.146021383237094]}}};

let fail = 0;
const eq = (label, a, b) => { if (a !== b) { console.error(label, 'got', a, 'want', b); fail++; } };
const eqArr = (label, a, b) => { for (let i = 0; i < b.length; i++) eq(label + '[' + i + ']', a[i], b[i]); };

eq('worldEnd', geo.worldEnd, GOLDEN.worldEnd);
{
  const rows = snowProfileRows(false, GOLDEN.worldEnd);
  const data = new Float32Array(4 * 1024 * rows);
  fillSnowSamples(data, goldGeo);
  eq('fillLen', data.length, GOLDEN.fillLen);
  const probes = [0, 1, 2, 3, 404, 405, 406, 407, 4096, 4097, 4098, 4099, data.length - 4, data.length - 1].map((i) => data[i]);
  eqArr('fillProbes', probes, GOLDEN.fillProbes);
  const streamer = createSnowStreamer(goldGeo);
  eq('stream dirty', streamer.stream(data, 5000), true);
  eq('stream same', streamer.stream(data, 5001), false);
  const streamProbes = [0, 1, 2, 3, 100, 101, 102, 103].map((i) => data[i]);
  eqArr('streamProbes', streamProbes, GOLDEN.streamProbes);
}
const checksum = (arr) => { let s = 0; for (let i = 0; i < arr.length; i++) s += arr[i] * (i + 1); return s; };
for (const endless of [true, false]) {
  const g = generatePowderSpans({ endless, worldEnd: GOLDEN.worldEnd, halfWidth: 4.86, cos, PI });
  const want = GOLDEN.powder[String(endless)];
  const label = 'powder endless=' + endless;
  eq(label + ' spansLen', g.spans.length, want.spansLen);
  eq(label + ' span0.lo', g.spans[0].lo, want.span0.lo);
  eq(label + ' span0.start', g.spans[0].start, want.span0.start);
  eq(label + ' span0.hi', g.spans[0].hi, want.span0.hi);
  eq(label + ' span5.lo', g.spans[5].lo, want.span5.lo);
  eq(label + ' spanLast.hi', g.spans[g.spans.length - 1].hi, want.spanLast.hi);
  eqArr(label + ' lens', [g.initial.length, g.transport.length, g.shape.length, g.mixing.length], want.lens);
  eqArr(label + ' sums', [checksum(g.initial), checksum(g.transport), checksum(g.shape), checksum(g.mixing)], want.sums);
  eqArr(label + ' probes', [g.initial[0], g.initial[1], g.initial[2], g.initial[3], g.transport[100], g.shape[1000], g.mixing[5000]], want.probes);
}
if (fail) { console.error('GOLDEN SNOW FAIL:', fail); process.exit(1); }
console.log('GOLDEN SNOW OK: fill + stream + powder spans exact match');
