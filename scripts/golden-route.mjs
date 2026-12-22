// Golden-тест геометрии трассы: значения сняты с legacy-реализации (17-route-geometry)
// ДО переноса в src/modules/route-geometry.mjs. Сверка точная (===), без допусков:
// перенос обязан сохранять числа бит-в-бит.
import { createRouteGeometry } from '../src/modules/route-geometry.mjs';

const { sin, cos, tan, abs, sqrt, PI, min, max } = Math;
const mix = (a, b, f) => a + (b - a) * f;

const geo = createRouteGeometry({
  math: { sin, cos, tan, abs, sqrt, PI, min, max, mix },
  rally: () => undefined,
  isEndless: () => false,
  routeLength: 2500
});
const { roadSlope, roadX, profileAt, roadTilt, roadAt, trackDistance, roadStation, bankedTurns, bendSpeeds } = geo;

// [s, roadSlope, roadX, profileAt(s,false), profileAt(s,true), roadTilt, roadAt(s,2.5), roadAt(s,-4), trackDistance]
const rows = [
  [0, 0, -6, 0, 0, 0, 0, 0, 0],
  [17.5, 0, -6, 0, 0, 0, 0, 0, 17.5],
  [34, 0, -6, 0, 0, 0, 0, 0, 34],
  [71, 0.14999999999999997, -3.9832397366400767, 0, 0, 0, 0, 0, 71.09408310226532],
  [108, 0.3, 5.1, 0.008233929572260821, 0.0030116787023631384, 0.0008289023951458178, 0.006078783344881695, 0.0007132279097890586, 109.22899145769532],
  [119.25, 0.3, 8.475, 0.10313019502310103, 0.015071765035128042, 0.00414819221150313, 0.07834474655936982, 0.05655207463648743, 120.97478608922889],
  [232, -0.31, 8.14, 7.630264175641104, 0.04150893229011721, -0.011739594024209776, 7.696475485937647, 7.760616209977429, 236.5933617166552],
  [500, -0.05887150265768348, -15.42063545392304, -1.7049271716811683, 0.026523745346430923, -0.0015560995311417695, -1.723513698876712, -1.721694175130951, 513.6950266668953],
  [544, 0.038, -14.822999999999983, 0.5529955717148587, 0.07545420350823104, 0.002863125380263679, 0.5871385992238713, 0.5828637512313157, 557.7800871739739],
  [588, 0, -13.986999999999997, 4.612803930493076, 0.10326329569124058, 0, 4.612803930493076, 4.612803930493076, 601.9803218645138],
  [999.9, -0.219715577352268, -37.1233051929528, -1.6999328397378088, 0.00010560954497497606, -0.05521421145877087, -2.3625033172325476, -2.362501829556777, 1022.8528488117835],
  [1500, 0.266, -12.010500000000008, -5.690360881437911, -0.0025755599777965953, -0.0006398273314311518, -5.697848710605571, -5.69548621826091, 1539.2100984729914],
  [2360, 0, -30.77000000000002, 4.6316940007821295, -0.08643763959808409, 0, 4.6316940007821295, 4.6316940007821295, 2424.8785753544225],
  [2500, 0, -30.76999999999994, 1.3, 0, 0, 1.3, 1.3, 2564.9777016870353],
  [2692, 0, -30.77000000000001, 1.3, 0, 0, 1.3, 1.3, 2756.9777016870357],
  ["bankedTurns", 9, -0.08045808961468597, -0.09981326947148203, 0.06992681194351041],
  ["bendSpeeds", "80,72,58,55,77,92,95,70,58,58,80,87,68,70,55,68,76,65,56,60,78"]
, ['roadStation', [[0, 0], [-5, -5], [0.25, 0.25], [100, 99.15178329759466], [742.5, 727.4740998943971], [2500, 2435.022307061191], [2692, 2627.0222983129647], [3000, 2935.0222983129647], [5000, 4935.022298312964]]]
];

let fail = 0;
for (const r of rows) {
  if (typeof r[0] === 'string') {
    if (r[0] === 'bankedTurns') {
      const got = [bankedTurns.length, bankedTurns[0][2], bankedTurns[3][2], bankedTurns[8][2]];
      for (let i = 0; i < got.length; i++) if (got[i] !== r[i + 1]) { console.error('bankedTurns mismatch at', i, got[i], r[i + 1]); fail++; }
    } else if (r[0] === 'roadStation') {
      for (const [m, want] of r[1]) { const got = roadStation(m); if (got !== want) { console.error('roadStation mismatch at', m, got, want); fail++; } }
    } else if (r[0] === 'bendSpeeds') {
      if (bendSpeeds.join(',') !== r[1]) { console.error('bendSpeeds mismatch'); fail++; }
    }
    continue;
  }
  const s = r[0];
  const got = [s, roadSlope(s), roadX(s), profileAt(s, false), profileAt(s, true), roadTilt(s), roadAt(s, 2.5), roadAt(s, -4), trackDistance(s)];
  for (let i = 1; i < got.length; i++) {
    if (got[i] !== r[i]) { console.error(`s=${s} col=${i} got=${got[i]} want=${r[i]}`); fail++; }
  }
}
if (fail) { console.error('GOLDEN ROUTE FAIL:', fail); process.exit(1); }
console.log('GOLDEN ROUTE OK: ' + rows.length + ' probe rows, exact match');
