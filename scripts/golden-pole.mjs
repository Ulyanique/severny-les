// Golden pole-физики: снято с legacy poleImpacts (20-roadside-stream) ДО переноса
// расчётов в src/modules/pole-physics.mjs. Сценарии — машина едет в столб серией
// step-вызовов (новая связка: poleSample -> computeFall -> мутации как в бандле);
// сверяются registerImpact-вызовы, мутации машины и poseMath-пробы. === точно.
import { createPolePhysics } from '../src/modules/pole-physics.mjs';

const GOLDEN = {"scenario1":{"c":[13.86,1.155,0.9255197773559536,-0.7225900045272112,0.8329677996203583,110.0619999999999,-0.8615000000000026],"hits":[["pole",-0.7225900045272112,18.062391868188442]],"fallen":1},"scenario2":{"c":[7.46922499732416,-0.06722302497591734,0.4411161436987416,0.0836554163788996,0.39700452932886743,47.9489741665773,-9.931540767499246],"hits":[["pole",0.0836554163788996,8.994647127366392]],"fallen":1},"scenario3":{"c":[5.945914929378318,0.1645036463794668,0.3306580653932202,-0.006407487424272239,0.2975922588538982,197.6907652488248,0.13611117188410804],"hits":[["pole",-0.006407487424272239,7.001113676783071]],"fallen":1},"pose":[[0,0,0,0,0],[0.3,0.2286,0,0,1],[1,1,0.09999999999999998,0.05163697434614855,1],[1,1,0.5999999999999999,6.3681633555662364e-18,1],[1,1,2.43,6.3681633555662364e-18,1]]};
const { sin, cos, abs, sqrt, PI, min, max } = Math;
const sat = (x) => max(0, min(1, x));
const mix = (a, b, f) => a + (b - a) * f;
const driveClamp = (v, a, b) => max(a, min(v, b));
const smoothEdge = (a, b, x) => { const f = sat((x - a) / (b - a)); return f * f * (3 - 2 * f); };
const roadX = (s) => -6 + 0.001 * s;
const roadSurface = (s, off) => ({ worldHeight: 0.3 + 0.01 * off + 0.002 * s });
const snowHeight = (x, s) => roadSurface(s, x - roadX(s)).worldHeight;
const PP = createPolePhysics({ math: { min, max, abs, sqrt, sin, cos, PI }, sat, mix, driveClamp, smoothEdge, roadX, snowHeight });

const impacts = [];
const registerImpact = (c, kind, side, speed) => impacts.push([kind, side, speed]);
function makeFixture(id, x, s, kind, height, withBulb) {
  return { id, x, s, y: roadSurface(s, x - roadX(s)).worldHeight, height, kind, active: true, bulb: withBulb ? { position: { x: 1.8 } } : null };
}
// Мини-аналог нового бандольного knock/step поверх модуля
function knockApply(p, c, speed, side, normal, u2, v, fallen) {
  const { f, direct, loss, strength } = PP.computeFall(p, c, speed, side, normal, u2, v);
  fallen.set(p.id, f);
  if (c.crashing || c.polePower > 0 && c.poleAge < 0.29) return;
  registerImpact(c, "pole", side, speed * (0.26 + 0.74 * direct));
  c.u *= 1 - loss; c.v *= 1 - loss;
  c.polePower = strength; c.poleSide = side; c.poleAge = 0;
  c.impact = max(c.impact, 0.9 * strength);
}
function driveInto(pole, c0, h) {
  const c = { ...c0, polePower: 0, poleAge: 0, impact: 0, crashing: false, crashed: false, yawRate: 0.1 };
  const fallen = new Map();
  const before = impacts.length;
  let extra = 0;
  for (let i = 0; i < 600; i++) {
    const oX = c.x, oS = c.s, oB = c.body, ou = c.u, ov = c.v;
    c.s += ou * h; c.x += ov * h;
    if (c.polePower > 0) { c.poleAge += h; if (c.poleAge >= 0.72) c.polePower = 0; }
    if (!(c.crashed || c.crashing && c.crashAge > 0 || abs(c.x - roadX(c.s)) < 3)) {
      const speed = Math.hypot(ou, ov);
      if (speed >= 0.08 && !(abs(pole.s - c.s) > 3.2 || abs(pole.x - c.x) > 3.2 || fallen.has(pole.id))) {
        const samples = max(1, Math.ceil((h * speed + 2.55 * abs(c.body - oB)) / 0.095));
        for (let j = 0; j <= samples; j++) {
          const hit = PP.poleSample(pole, oX, oS, oB, c, j / samples, ou, ov, speed);
          if (!hit) continue;
          knockApply(pole, c, speed, hit.side, hit.closing, ou, ov, fallen);
          break;
        }
      }
    }
    if (fallen.size > 0) { if (++extra >= 3) break; }
    if (c.s > pole.s + 30) break;
  }
  return { c: [c.u, c.v, c.polePower, c.poleSide, c.impact, c.s, c.x], hits: impacts.slice(before), fallen: fallen.size };
}

let fail = 0;
const eqArr = (label, a, b) => { for (let i = 0; i < b.length; i++) if (a[i] !== b[i]) { console.error(label, i, 'got', a[i], 'want', b[i]); fail++; } };
const scen = {
  scenario1: () => driveInto(makeFixture(1, roadX(112) + 4.4, 112, 'lamp', 8.5, true), { x: roadX(100) + 4.2, s: 100, body: 0.02, u: 18, v: 1.5 }, 1 / 60),
  scenario2: () => {
    const px = roadX(50) - 4.0, cx = roadX(30) - 3.8;
    return driveInto(makeFixture(2, px, 50, 'wire', 5.2, false), { x: cx, s: 30, body: -0.04, u: 9, v: (px - cx) * 9 / 20 }, 1 / 60);
  },
  scenario3: () => {
    const px = roadX(200) + 6, cx = roadX(170) + 5.2;
    return driveInto(makeFixture(3, px, 200, 'lamp', 8.5, true), { x: cx, s: 170, body: 0.03, u: 7, v: (px - cx) * 7 / 30 }, 1 / 120);
  }
};
for (const name of ['scenario1', 'scenario2', 'scenario3']) {
  const got = scen[name](), want = GOLDEN[name];
  eqArr(name + '.c', got.c, want.c);
  eqArr(name + '.hits', got.hits.flat(), want.hits.flat());
  if (got.fallen !== want.fallen) { console.error(name, 'fallen', got.fallen, want.fallen); fail++; }
}
{
  const cases = [
    { age: 0, duration: 1, skidTime: 0.3 },
    { age: 0.3, duration: 1, skidTime: 0.3 },
    { age: 0.9, duration: 0.8, skidTime: 0.5 },
    { age: 1.4, duration: 0.8, skidTime: 0.5 },
    { age: 3, duration: 0.57, skidTime: 0.125 }
  ];
  cases.forEach((f, i) => {
    const m = PP.poseMath(f);
    eqArr('pose' + i, [m.swing, m.bounce, m.shift], [GOLDEN.pose[i][1], GOLDEN.pose[i][3], GOLDEN.pose[i][4]]);
  });
}
if (fail) { console.error('GOLDEN POLE FAIL:', fail); process.exit(1); }
console.log('GOLDEN POLE OK: 3 collision scenarios + poseMath exact match');
