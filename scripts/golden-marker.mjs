// Golden marker-motion: снято с legacy makeMarkerMotion (19-lamp-fixtures) ДО переноса
// в src/modules/marker-motion.mjs. Фейковый Three (честная кватернионная математика),
// тот же драйвер и сценарии: hit, edge-clip, teleport, crashing, checkpoint-replay,
// remap, reset. Сверяются write-лог (позиции + кватернионы), impacts и снапшоты. === точно.
import { createMarkerMotion } from '../src/modules/marker-motion.mjs';

const GOLDEN = {"A":{"impacts":[["marker",0.609298482255506,12.05386172761861]],"approachRets":[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,1,1],"writes1":[[1,-0.09987867665601394,0.3574349466747903,-130.69215609484263,-0.7034037098521176,-0.017685750520579076,-0.0682767284406503,0.7072826334275737],[1,-0.09859031030677463,0.3574468894118057,-130.70268467997155,-0.7034037333326185,-0.017685749931530968,-0.06827673071981341,0.7072826098705582],[1,-0.09757006643719261,0.35745634628033657,-130.71102215668344,-0.703403751957057,-0.01768574946430537,-0.06827673252761696,0.7072825911854281],[1,-0.09676214596175155,0.35746383478673655,-130.71762451750118,-0.7034037667246633,-0.017685749093834927,-0.06827673396105244,0.7072825763696977],[1,-0.09612236216681992,0.35746976467528613,-130.72285285814593,-0.7034037784309576,-0.01768574880016267,-0.06827673509733803,0.707282564625255],[1,-0.09561572405490221,0.3574744603782037,-130.72699312655175,-0.7034037877085628,-0.0176857485674182,-0.06827673599787995,0.7072825553174157],[1,-0.09521452262016601,0.35747817878483384,-130.73027176190416,-0.7034037950601122,-0.0176857483829921,-0.06827673671146695,0.7072825479419086],[1,-0.09489681538999907,0.357481123307372,-130.73286807903156,-0.7034038008846816,-0.01768574823687289,-0.06827673727683578,0.707282542098358],[1,-0.0946452263492801,0.35748345501589235,-130.73492407547565,-0.7034038054989494,-0.01768574812111614,-0.06827673772472526,0.7072825374690527],[1,-0.09444599561293007,0.35748530145387863,-130.73655219760815,-0.7034038091541016,-0.017685748029420436,-0.068276738079517,0.7072825338019887],[1,-0.09428822687152089,0.35748676361777515,-130.7378414905376,-0.7034038120493067,-0.0176857479567893,-0.06827673836054357,0.7072825308973484],[1,-0.09416329145130486,0.35748792148315955,-130.73886246815638,-0.7034038143424465,-0.017685747899261993,-0.06827673858312994,0.7072825285967356],[1,-0.0940643563955699,0.3574888383803176,-130.73967096968016,-0.703403816158646,-0.01768574785369954,-0.06827673875942153,0.7072825267746172],[1,-0.09398601075718843,0.35748956445887664,-130.74031121360122,-0.7034038175970553,-0.0176857478176146,-0.06827673889904247,0.7072825253315204],[1,-0.09392396966358615,0.35749013943119734,-130.7408182160822,-0.703403818736229,-0.017685747789036487,-0.06827673900961773,0.7072825241886339],[1,-0.09387483996887838,0.3574905947447037,-130.741219706057,-0.7034038196383995,-0.017685747766404004,-0.06827673909718801,0.7072825232835234],[1,-0.09383593467624199,0.3574909553020445,-130.74153764177902,-0.7034038203528633,-0.01768574774848047,-0.0682767391665383,0.7072825225667313],[1,-0.09380512598092795,0.35749124082321776,-130.74178941176007,-0.7034038209186674,-0.01768574773428631,-0.06827673922145874,0.7072825219990831],[1,-0.09378072889655632,0.3574914692077501,-130.74198878578116,-0.7034038213667393,-0.017685747723045667,-0.0682767392649514,0.7072825215495512]],"writes2":[[1,-0.09987867665601394,0.3574349466747903,-130.69215609484263,-0.7034037098521176,-0.017685750520579076,-0.0682767284406503,0.7072826334275737],[1,-0.09859031030677463,0.3574468894118057,-130.70268467997155,-0.7034037333326185,-0.017685749931530968,-0.06827673071981341,0.7072826098705582],[1,-0.09757006643719261,0.35745634628033657,-130.71102215668344,-0.703403751957057,-0.01768574946430537,-0.06827673252761696,0.7072825911854281],[1,-0.09676214596175155,0.35746383478673655,-130.71762451750118,-0.7034037667246633,-0.017685749093834927,-0.06827673396105244,0.7072825763696977],[1,-0.09612236216681992,0.35746976467528613,-130.72285285814593,-0.7034037784309576,-0.01768574880016267,-0.06827673509733803,0.707282564625255],[1,-0.09561572405490221,0.3574744603782037,-130.72699312655175,-0.7034037877085628,-0.0176857485674182,-0.06827673599787995,0.7072825553174157],[1,-0.09521452262016601,0.35747817878483384,-130.73027176190416,-0.7034037950601122,-0.0176857483829921,-0.06827673671146695,0.7072825479419086],[1,-0.09489681538999907,0.357481123307372,-130.73286807903156,-0.7034038008846816,-0.01768574823687289,-0.06827673727683578,0.707282542098358],[1,-0.0946452263492801,0.35748345501589235,-130.73492407547565,-0.7034038054989494,-0.01768574812111614,-0.06827673772472526,0.7072825374690527],[1,-0.09444599561293007,0.35748530145387863,-130.73655219760815,-0.7034038091541016,-0.017685748029420436,-0.068276738079517,0.7072825338019887],[1,-0.09428822687152089,0.35748676361777515,-130.7378414905376,-0.7034038120493067,-0.0176857479567893,-0.06827673836054357,0.7072825308973484],[1,-0.09416329145130486,0.35748792148315955,-130.73886246815638,-0.7034038143424465,-0.017685747899261993,-0.06827673858312994,0.7072825285967356],[1,-0.0940643563955699,0.3574888383803176,-130.73967096968016,-0.703403816158646,-0.01768574785369954,-0.06827673875942153,0.7072825267746172],[1,-0.09398601075718843,0.35748956445887664,-130.74031121360122,-0.7034038175970553,-0.0176857478176146,-0.06827673889904247,0.7072825253315204],[1,-0.09392396966358615,0.35749013943119734,-130.7408182160822,-0.703403818736229,-0.017685747789036487,-0.06827673900961773,0.7072825241886339],[1,-0.09387483996887838,0.3574905947447037,-130.741219706057,-0.7034038196383995,-0.017685747766404004,-0.06827673909718801,0.7072825232835234],[1,-0.09383593467624199,0.3574909553020445,-130.74153764177902,-0.7034038203528633,-0.01768574774848047,-0.0682767391665383,0.7072825225667313],[1,-0.09380512598092795,0.35749124082321776,-130.74178941176007,-0.7034038209186674,-0.01768574773428631,-0.06827673922145874,0.7072825219990831],[1,-0.09378072889655632,0.3574914692077501,-130.74198878578116,-0.7034038213667393,-0.017685747723045667,-0.0682767392649514,0.7072825215495512]],"run1Snaps":[[1,1],[1,0],[1,0],[1,0]],"run2Snaps":[[1,1],[1,0],[1,0],[1,0]],"restSnaps":[[1,0],[1,0],[1,0],[1,0],[1,0],[1,0],[1,0],[1,0],[1,0],[1,0],[1,0]],"finalState":[1,0],"writesTotal":56,"remap":{"remapWrites":[[5,-11.033098277657299,0.26104374159050536,-330,0,0.07492970727274234,0,0.9971888181122075]],"snaps":[[1,0],[1,0],[1,0]],"state":[1,0]},"reset":{"writes":[[0,-0.18457672583312323,0.33391279489507475,-130,0,-0.024997395914712332,0,0.9996875162757026],[1,-10.740170558783397,0.27805517748043046,-160,0,0.009999833334166664,0,0.9999500004166653],[2,-0.1362810292697274,0.3263213839053029,-200,0,0.14943813247359922,0,0.9887710779360422],[3,-10.78981472777954,0.2627958658341923,-240,0,-0.09983341664682815,0,0.9950041652780257],[4,-0.3143002683144074,0.3411105455694434,-290,0,0,0,1],[5,-11.033098277657299,0.26104374159050536,-330,0,0.07492970727274234,0,0.9971888181122075]],"state":[0,0]}},"B":{"impacts":[["marker",-1,5.305065310233916]],"snaps":[[0,0],[1,1],[1,0],[1,0],[1,0],[1,0],[1,0],[1,0],[1,0],[1,0]],"state":[1,0],"writes":36},"C":{"impacts":[["marker",0.3206029882589934,8.996892047648496]],"snaps":[[1,1],[1,0],[1,0],[1,0],[1,0],[1,0],[1,0],[1,0],[1,0],[1,0]],"state":[1,0],"writesAfterTeleport":31,"writesTotal":37},"D":{"impacts":[],"snaps":[[1,1],[1,1],[1,0],[1,0],[1,0],[1,0],[1,0],[1,0],[1,0],[1,0]],"state":[1,0]}};
class FakeVector3 {
  constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; }
  set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }
  clone() { return new FakeVector3(this.x, this.y, this.z); }
  applyQuaternion(q) {
    const x = this.x, y = this.y, z = this.z;
    const qx = q.x, qy = q.y, qz = q.z, qw = q.w;
    const ix = qw * x + qy * z - qz * y;
    const iy = qw * y + qz * x - qx * z;
    const iz = qw * z + qx * y - qy * x;
    const iw = -qx * x - qy * y - qz * z;
    this.x = ix * qw + iw * -qx + iy * -qz - iz * -qy;
    this.y = iy * qw + iw * -qy + iz * -qx - ix * -qz;
    this.z = iz * qw + iw * -qz + ix * -qy - iy * -qx;
    return this;
  }
}
class FakeQuaternion {
  constructor(x = 0, y = 0, z = 0, w = 1) { this.x = x; this.y = y; this.z = z; this.w = w; }
  setFromAxisAngle(axis, angle) {
    const s = Math.sin(angle / 2);
    this.x = axis.x * s; this.y = axis.y * s; this.z = axis.z * s;
    this.w = Math.cos(angle / 2);
    return this;
  }
  multiply(q) {
    const qax = this.x, qay = this.y, qaz = this.z, qaw = this.w;
    const qbx = q.x, qby = q.y, qbz = q.z, qbw = q.w;
    this.x = qax * qbw + qaw * qbx + qay * qbz - qaz * qby;
    this.y = qay * qbw + qaw * qby + qaz * qbx - qax * qbz;
    this.z = qaz * qbw + qaw * qbz + qax * qby - qay * qbx;
    this.w = qaw * qbw - qax * qbx - qay * qby - qaz * qbz;
    return this;
  }
  clone() { return new FakeQuaternion(this.x, this.y, this.z, this.w); }
}
const FakeT = { Vector3: FakeVector3, Quaternion: FakeQuaternion };


const roadX = (s) => -6 + 0.001 * s + 0.4 * Math.sin(s * 0.01);
const roadSurface = (s, off) => ({ worldHeight: 0.3 + 0.01 * Math.sin(s * 0.05) + 0.006 * off + 0.002 * Math.cos(off * 0.3), edge: 4.86 });
const snowHeight = (x, s) => roadSurface(s, x - roadX(s)).worldHeight;

let writes = [], impacts = [];
const write = (i, x, y, z, q) => writes.push([i, x, y, z, q.x, q.y, q.z, q.w]);
const registerImpact = (car, kind, side, hit) => impacts.push([kind, side, hit]);
const makeMarkerMotion = createMarkerMotion({ Vector3: FakeVector3, Quaternion: FakeQuaternion, snowHeight, registerImpact });

function markerSet() {
  const M = (s, side, yaw) => { const off = side * 5.3; return { s, side, x: roadX(s) + off, y: roadSurface(s, off).worldHeight, z: -s, yaw }; };
  return [M(100, -1, 0.1), M(130, 1, -0.05), M(160, -1, 0.02), M(200, 1, 0.3), M(240, -1, -0.2), M(290, 1, 0.0)];
}
function drive(motion, car, h, n, snapEvery = 0) {
  const rets = [], snaps = [];
  for (let k = 0; k < n; k++) {
    car.s += car.u * h; car.x += car.v * h;
    rets.push(motion.step(car, h) ? 1 : 0);
    if (snapEvery && (k + 1) % snapEvery === 0) snaps.push([motion.fallen, motion.active]);
  }
  return { rets, snaps };
}
const out = {};

// A: direct hit on marker idx1 (s=130, side +1) + full fall; then checkpoint test
{
  writes = []; impacts = [];
  const markers = markerSet();
  const motion = makeMarkerMotion(markers, write);
  const t = markers[1];
  const ds = 130 - 124;
  const car = { x: t.x - 1.6, s: 124, body: 0.03, u: 12, v: (t.x - (t.x - 1.6)) * 12 / ds, yawRate: 0.05, crashing: false };
  const approach = drive(motion, car, 1 / 60, 30); // reach marker ~step 30 (6m at 12m/s = 0.5s)
  const wMark = writes.length;
  const cp = motion.checkpoint();
  const run1 = drive(motion, car, 1 / 60, 40, 10);
  const writes1 = writes.slice(wMark);
  cp();
  const wMark2 = writes.length;
  const run2 = drive(motion, car, 1 / 60, 40, 10);
  const writes2 = writes.slice(wMark2);
  const rest = drive(motion, car, 1 / 60, 220, 20);
  out.A = {
    impacts: [...impacts],
    approachRets: approach.rets,
    writes1, writes2,
    run1Snaps: run1.snaps, run2Snaps: run2.snaps, restSnaps: rest.snaps,
    finalState: [motion.fallen, motion.active],
    writesTotal: writes.length
  };
  // remap: drop first marker, append new one at end (s=330)
  const off = 5.3;
  const extra = { s: 330, side: -1, x: roadX(330) - off, y: roadSurface(330, -off).worldHeight, z: -330, yaw: 0.15 };
  markers.splice(0, 1);
  markers.push(extra);
  const wBefore = writes.length;
  motion.remap([1, 2, 3, 4, 5, -1]);
  const remapWrites = writes.slice(wBefore);
  const after = drive(motion, { x: roadX(200), s: 195, body: 0, u: 0, v: 0, yawRate: 0, crashing: false }, 1 / 60, 30, 10);
  out.A.remap = { remapWrites, snaps: after.snaps, state: [motion.fallen, motion.active] };
  // reset
  const wBeforeReset = writes.length;
  motion.reset();
  out.A.reset = { writes: writes.slice(wBeforeReset), state: [motion.fallen, motion.active] };
}

// B: edge clip on marker idx2 (s=160, side -1)
{
  writes = []; impacts = [];
  const markers = markerSet();
  const motion = makeMarkerMotion(markers, write);
  const t = markers[2];
  const car = { x: t.x + 2.6, s: 150, body: -0.02, u: 16, v: (t.x + 0.8 - (t.x + 2.6)) * 16 / 10, yawRate: -0.03, crashing: false };
  const run = drive(motion, car, 1 / 60, 260, 26);
  out.B = { impacts: [...impacts], snaps: run.snaps, state: [motion.fallen, motion.active], writes: writes.length };
}

// C: teleport next to marker idx4 (s=240) then stationary
{
  writes = []; impacts = [];
  const markers = markerSet();
  const motion = makeMarkerMotion(markers, write);
  const t = markers[4];
  const far = { x: roadX(100), s: 100, body: 0, u: 0, v: 0, yawRate: 0, crashing: false };
  motion.step(far, 1 / 60);
  const car = { x: t.x - 0.4, s: t.s - 1.0, body: 0.12, u: 9, v: 0.8, yawRate: 0.2, crashing: false };
  const wBefore = writes.length;
  const run = drive(motion, car, 1 / 60, 200, 20);
  out.C = { impacts: [...impacts], snaps: run.snaps, state: [motion.fallen, motion.active], writesAfterTeleport: writes.slice(wBefore).length, writesTotal: writes.length };
}

// D: crashing car — no registerImpact but marker still falls
{
  writes = []; impacts = [];
  const markers = markerSet();
  const motion = makeMarkerMotion(markers, write);
  const t = markers[3];
  const car = { x: t.x - 1.2, s: 194, body: 0.05, u: 10, v: 1.2 * 10 / 6, yawRate: 0, crashing: true };
  const run = drive(motion, car, 1 / 60, 240, 24);
  out.D = { impacts: [...impacts], snaps: run.snaps, state: [motion.fallen, motion.active] };
}



let fail = 0;
for (const key of Object.keys(GOLDEN)) {
  if (JSON.stringify(out[key]) !== JSON.stringify(GOLDEN[key])) { console.error('section mismatch:', key); fail++; }
}
if (fail) { console.error('GOLDEN MARKER FAIL:', fail); process.exit(1); }
console.log('GOLDEN MARKER OK: hit/clip/teleport/crashing + checkpoint/remap/reset exact match');
