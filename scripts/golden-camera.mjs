// Golden camera-math: снято с legacy impactPose/cameraPose (30-camera) ДО переноса
// в src/modules/camera-math.mjs. Фейковый Three-риг (честная YXZ-кватернионная
// математика), те же сценарии/env: норма, pole-hit (+reduced), crash (+recoverable),
// осмотр зеркал L/R, фокус Pioneer, shake=0. Снапшоты позы и wc после каждого вызова. === точно.
import { createCameraRig } from '../src/modules/camera-math.mjs';

const GOLDEN = {"S1normal":[[-0.05,1.083,0.14,-0.07390658503988659,0.2,-0.05,-0.03924269705453872,0.09881517374885465,-0.02116835137137864,0.9941063690898914,-0.376,1.2999999999999998,0.45,-0.03924269705453872,0.09881517374885465,-0.02116835137137864,0.9941063690898914],[0.22292962638263175,1.0160698181307755,0.15660000000000004,0.02020824400304251,0.6300000000000001,-0.27022761094022685,-0.03221185977473598,0.30827120090311777,-0.13117050304869338,0.9416610653061721,-0.12873430328519922,1.217840064414231,-4999.523288527369,-0.03045947609366995,0.30843017667106426,-0.10451141509972507,0.9449975717157205],[1,2.00005561179043,3,0.10006228520528168,0.2,0.030026693659406432,0.05125172394995454,0.09895021594215866,0.009926956110584615,0.9937220794062775,0.17179148804127908,2.21705561179043,-8996.626446430744,0.05036382211639282,0.024212744366935712,0.01373932630415912,0.9983428566102717]],"S2pole":[[-0.0397001263657734,1.0683408665317984,0.12000000000000001,-0.12592629294016625,0,-0.0028420714156029907,-0.06292148977843151,-0.00008941374394888331,-0.0014182194139103742,0.9980174681752515,-0.3657001263657734,1.2853408665317985,-2999.57,-0.06292148977843151,-0.00008941374394888331,-0.0014182194139103742,0.9980174681752515],[-0.044408163265306125,1.0678895159611963,0.061938192419825074,-0.1317770040274749,-0.004408163265306123,0.0043035655063609814,-0.06584525884664377,-0.0020576174791214043,0.0020019886789422485,0.9978257163147568,-0.3704081632653061,1.2848895159611962,0.37193819241982506,-0.06584525884664377,-0.0020576174791214043,0.0020019886789422485,0.9978257163147568],[-0.05393931755102041,1.0344438541666667,-0.06360072545772592,-0.1987293779679265,-0.013939317551020408,0.032468333333333335,-0.09929836112398582,-0.005323970225576338,0.01546168573757095,0.9949233272435019,-0.3799393175510204,1.2514438541666668,0.24639927454227406,-0.09929836112398582,-0.005323970225576338,0.01546168573757095,0.9949233272435019],[-0.0396529047686064,1.0699247479727505,0.12457174004778424,-0.12770282497458968,0.0003470952313935958,0.00258968591768374,-0.06380775555482351,0.00025581517230721196,0.0013032776585917183,0.997961325080786,-0.3656529047686064,1.2869247479727504,0.4345717400477842,-0.06380775555482351,0.00025581517230721196,0.0013032776585917183,0.997961325080786],[-0.039600619375,1.0738431368749999,0.12526041337500002,-0.11985889470228066,0.00039938062499999985,-0.0007100099999999996,-0.05989364643355301,0.0001780692884655665,-0.000342407502178767,0.998204689512789,-0.365600619375,1.290843136875,0.435260413375,-0.05989364643355301,0.0001780692884655665,-0.000342407502178767,0.998204689512789]],"S2poleReduced":[[-0.0397001263657734,1.0683408665317984,0.12000000000000001,-0.12592629294016625,0,-0.0028420714156029907,-0.06292148977843151,-0.00008941374394888331,-0.0014182194139103742,0.9980174681752515,-0.3657001263657734,1.2853408665317985,-2999.57,-0.06292148977843151,-0.00008941374394888331,-0.0014182194139103742,0.9980174681752515],[-0.03842408163265306,1.0700736108925515,0.09924290379008746,-0.12740482740666575,0.001575918367346939,-0.002464327669430365,-0.06366023924297952,0.0007079215874109921,-0.0011795030112065764,0.997970681713245,-0.36442408163265305,1.2870736108925516,0.40924290379008743,-0.06366023924297952,0.0007079215874109921,-0.0011795030112065764,0.997970681713245]],"S3crash":[[-0.05197034426163899,1.0841724322046924,0.14,-0.16789791372758922,0.1,0.020715183644862332,-0.08322527277866172,0.05066787617742669,0.014498580970275907,0.9951362275811463,-0.377970344261639,1.3011724322046923,-6999.55,-0.08322527277866172,0.05066787617742669,0.014498580970275907,0.9951362275811463],[-0.046850752487621425,1.0813379939132761,0.0754263679395052,-0.17283378636537822,0.09129487681661524,0.017803317069363955,-0.0858113778607103,0.046226992949789915,0.012797363784321582,0.995156118421948,-0.37285075248762145,1.2983379939132762,0.3854263679395052,-0.0858113778607103,0.046226992949789915,0.012797363784321582,0.995156118421948],[-0.032004668314089865,1.033524530195797,-0.22898462966947536,-0.28312616540408697,0.05025745723828541,-0.04539201081888444,-0.14157437256120925,0.021667422992113782,-0.01891580313053529,0.9895096827250897,-0.3580046683140899,1.250524530195797,0.08101537033052464,-0.14157437256120925,0.021667422992113782,-0.01891580313053529,0.9895096827250897],[-0.026846756037074163,1.0080574575183887,-0.26497594794921736,-0.28195918728688557,0.036000000000000004,-0.08596053243183753,-0.1411262423850369,0.01176754783476618,-0.04000709684752931,0.9891129059566804,-0.35284675603707416,1.2250574575183886,0.04502405205078264,-0.1411262423850369,0.01176754783476618,-0.04000709684752931,0.9891129059566804],[-0.022598250289025523,0.984737675496205,-0.3187955875264492,-0.3782908598315657,0.04364731034648755,-0.12342724948938051,-0.18893887027780132,0.009798685788446651,-0.05646494775061077,0.9803151527598093,-0.3485982502890255,1.2017376754962048,-0.008795587526449211,-0.18893887027780132,0.009798685788446651,-0.05646494775061077,0.9803151527598093],[-0.011846756037074163,0.9615173431148987,-0.3214593387632206,-0.43364192160150883,0.063,-0.17000000487735228,-0.21685432909411617,0.012391688102920916,-0.07611789348272248,0.9731529747736752,-0.33784675603707415,1.1785173431148985,-0.011459338763220583,-0.21685432909411617,0.012391688102920916,-0.07611789348272248,0.9731529747736752]],"S3crashRecoverable":[[-0.05748404956751398,1.073577012585392,0.023660333657816127,-0.16520840489387398,-0.008987613708838238,0.012367670981672744,-0.08253557674454377,-0.00396816154903866,0.005791871437436828,0.9965633880946151,-0.383484049567514,1.2905770125853921,0.3336603336578161,-0.08253557674454377,-0.00396816154903866,0.005791871437436828,0.9965633880946151],[-0.07098421841560555,1.027,-0.18619999999999998,-0.2947542857142857,-0.025199999999999997,0.0735,-0.14719133284466457,-0.007059784409791462,0.034491610667595714,0.9884812591916214,-0.39698421841560555,1.2439999999999998,0.12380000000000002,-0.14719133284466457,-0.007059784409791462,0.034491610667595714,0.9884812591916214]],"S4inspectL":[[-0.030000000000000002,1.093,0.15000000000000002,-0.044460016215869,0.38476628971245885,0,-0.02181809779759813,0.19115137412664168,0.004249996697984903,0.981308850620465,-0.35600000000000004,1.31,-1999.54,-0.02181809779759813,0.19115137412664168,0.004249996697984903,0.981308850620465]],"S4inspectR":[[-0.030000000000000002,1.093,0.15000000000000002,-0.03177228803258809,-1.0145448378104913,0,-0.013885062376935353,-0.48573365382743694,-0.007717083974911813,0.8739625101783031,-0.35600000000000004,1.31,-1999.54,-0.013885062376935353,-0.48573365382743694,-0.007717083974911813,0.8739625101783031]],"S5pioneerFocus":[[0.191,0.925,-0.108,-0.356,-0.174,0,-0.17639186248764224,-0.08551740566188218,-0.01538492781006035,0.9804774286913907,-0.135,1.142,-3999.798,-0.17639186248764224,-0.08551740566188218,-0.01538492781006035,0.9804774286913907]],"S6shake0":[[-0.05178001869771256,1.0850077418639739,0.14,-0.08711272264786457,0,0.0012247225370240627,-0.04354258225985874,0.000026663794239789383,0.000611780449490521,0.9990513843360946,-0.37778001869771255,1.302007741863974,-999.55,-0.04354258225985874,0.000026663794239789383,0.000611780449490521,0.9990513843360946]]};
class FakeVector3 {
  constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; }
  set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }
  copy(v) { this.x = v.x; this.y = v.y; this.z = v.z; return this; }
  sub(v) { this.x -= v.x; this.y -= v.y; this.z -= v.z; return this; }
  add(v) { this.x += v.x; this.y += v.y; this.z += v.z; return this; }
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
function quatMul(a, b) {
  return {
    x: a.x * b.w + a.w * b.x + a.y * b.z - a.z * b.y,
    y: a.y * b.w + a.w * b.y + a.z * b.x - a.x * b.z,
    z: a.z * b.w + a.w * b.z + a.x * b.y - a.y * b.x,
    w: a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z
  };
}
function quatFromEulerYXZ(x, y, z) {
  const aa = (ax, ay, az, a) => { const s = Math.sin(a / 2); return { x: ax * s, y: ay * s, z: az * s, w: Math.cos(a / 2) }; };
  return quatMul(quatMul(aa(0, 1, 0, y), aa(1, 0, 0, x)), aa(0, 0, 1, z));
}
class FakeQuaternion {
  constructor(x = 0, y = 0, z = 0, w = 1) { this.x = x; this.y = y; this.z = z; this.w = w; }
  setFromEuler(e) { const q = quatFromEulerYXZ(e.x, e.y, e.z); this.x = q.x; this.y = q.y; this.z = q.z; this.w = q.w; return this; }
  multiplyQuaternions(a, b) { const q = quatMul(a, b); this.x = q.x; this.y = q.y; this.z = q.z; this.w = q.w; return this; }
}
class FakeEuler {
  constructor(onSet) { this.x = 0; this.y = 0; this.z = 0; this.order = 'XYZ'; this._onSet = onSet; }
  set(x, y, z, order) { this.x = x; this.y = y; this.z = z; if (order) this.order = order; if (this._onSet) this._onSet(this); return this; }
}
function makeRig() {
  const camQuat = new FakeQuaternion();
  const cam = {
    position: new FakeVector3(),
    quaternion: camQuat,
    updateMatrixWorld() {},
    rotation: new FakeEuler((e) => { const q = quatFromEulerYXZ(e.x, e.y, e.z); camQuat.x = q.x; camQuat.y = q.y; camQuat.z = q.z; camQuat.w = q.w; })
  };
  const wc = { position: new FakeVector3(), quaternion: new FakeQuaternion(), updateMatrixWorld() {} };
  return {
    cam, wc,
    bodyOrientation: new FakeQuaternion(),
    seatAxes: new FakeEuler(null),
    headOrigin: new FakeVector3(),
    cockpitMassCentre: new FakeVector3(0.326, 0.5, -0.31)
  };
}

const sat = (x) => Math.max(0, Math.min(1, x));
const smoothEdge = (a, b, x) => { const f = sat((x - a) / (b - a)); return f * f * (3 - 2 * f); };
const mix = (a, b, f) => a + (b - a) * f;

const baseSt = () => ({
  speed: 0, s: 0, t: 0, x: 0, ht: 0, roadY: 0, body: 0,
  bodyPitch: 0, bodyRoll: 0, roadPitch: 0, roadRoll: 0,
  headLean: 0, headX: 0, headZ: 0, seatBack: 0, look: 0, rough: 0,
  strikeSide: 0, strikeUp: 0, strikePitch: 0, strikeRoll: 0, hitHeading: 0,
  crashAge: 0, crashSpeed: 0, crashSide: 1, recoverableHit: false,
  polePower: 0, poleAge: 0, poleSide: 1, titleShot: null
});
const snap = (rig) => [
  rig.cam.position.x, rig.cam.position.y, rig.cam.position.z,
  rig.cam.rotation.x, rig.cam.rotation.y, rig.cam.rotation.z,
  rig.cam.quaternion.x, rig.cam.quaternion.y, rig.cam.quaternion.z, rig.cam.quaternion.w,
  rig.wc.position.x, rig.wc.position.y, rig.wc.position.z,
  rig.wc.quaternion.x, rig.wc.quaternion.y, rig.wc.quaternion.z, rig.wc.quaternion.w
];

const SCEN = [
  { name: 'S1normal', env: { activeFocal: 18, lookUp: 0.1, userYaw: 0.2, userRoll: -0.05, inspectMirror: 0, focus: false },
    dc: { lean: 1, shake: 1, x: 0, y: 0, forward: 0, pitch: -2 }, reduced: false,
    sts: [ {}, { speed: 25, s: 5000, look: 0.4, headLean: 0.3, rough: 0.5, strikeSide: 0.2, strikeUp: -0.1, strikePitch: 0.05, strikeRoll: 0.07, hitHeading: 0.03, bodyPitch: 0.02, roadRoll: 0.05, headX: 0.01, headZ: -0.02, seatBack: 0.03 },
           { speed: 35, s: 9000, look: -0.6, body: 0.15, titleShot: { x: 1, y: 2, z: 3, pitch: 0.1, yaw: 0.2, roll: 0.03 } } ] },
  { name: 'S2pole', env: { activeFocal: 30, lookUp: 0, userYaw: 0, userRoll: 0, inspectMirror: 0, focus: false },
    dc: { lean: 0.8, shake: 1, x: 1, y: -1, forward: 2, pitch: 1 }, reduced: false,
    sts: [ { speed: 20, s: 3000 }, { polePower: 0.9, poleAge: 0.05, poleSide: -1 }, { polePower: 0.9, poleAge: 0.2, poleSide: -1 }, { polePower: 0.9, poleAge: 0.45, poleSide: -1 }, { polePower: 0.9, poleAge: 0.65, poleSide: -1 } ] },
  { name: 'S2poleReduced', env: { activeFocal: 30, lookUp: 0, userYaw: 0, userRoll: 0, inspectMirror: 0, focus: false },
    dc: { lean: 0.8, shake: 1, x: 1, y: -1, forward: 2, pitch: 1 }, reduced: true,
    sts: [ { speed: 20, s: 3000 }, { polePower: 0.9, poleAge: 0.1, poleSide: 1 } ] },
  { name: 'S3crash', env: { activeFocal: 24, lookUp: -0.03, userYaw: 0.1, userRoll: 0.02, inspectMirror: 0, focus: false },
    dc: { lean: 1, shake: 1, x: 0, y: 0, forward: 0, pitch: 0 }, reduced: false,
    sts: [ { speed: 28, s: 7000 }, { crashAge: 0.05, crashSpeed: 95, crashSide: 1 }, { crashAge: 0.15, crashSpeed: 95, crashSide: 1 }, { crashAge: 0.3, crashSpeed: 95, crashSide: 1 }, { crashAge: 0.8, crashSpeed: 95, crashSide: 1 }, { crashAge: 2.0, crashSpeed: 95, crashSide: 1 } ] },
  { name: 'S3crashRecoverable', env: { activeFocal: 24, lookUp: 0, userYaw: 0, userRoll: 0, inspectMirror: 0, focus: false },
    dc: { lean: 1, shake: 0.7, x: 0, y: 0, forward: 0, pitch: 0 }, reduced: false,
    sts: [ { crashAge: 0.1, crashSpeed: 60, crashSide: -1, recoverableHit: true }, { crashAge: 0.4, crashSpeed: 60, crashSide: -1, recoverableHit: true } ] },
  { name: 'S4inspectL', env: { activeFocal: 18, lookUp: 0, userYaw: 0, userRoll: 0, inspectMirror: -1, focus: false },
    dc: { lean: 1, shake: 1, x: 2, y: 1, forward: -1, pitch: 0 }, reduced: false,
    sts: [ { speed: 10, s: 2000, look: 0.3 } ] },
  { name: 'S4inspectR', env: { activeFocal: 18, lookUp: 0, userYaw: 0, userRoll: 0, inspectMirror: 1, focus: false },
    dc: { lean: 1, shake: 1, x: 2, y: 1, forward: -1, pitch: 0 }, reduced: false,
    sts: [ { speed: 10, s: 2000, look: 0.3 } ] },
  { name: 'S5pioneerFocus', env: { activeFocal: 18, lookUp: 0, userYaw: 0, userRoll: 0, inspectMirror: 0, focus: true },
    dc: { lean: 1, shake: 1, x: 0, y: 0, forward: 0, pitch: 0 }, reduced: false,
    sts: [ { speed: 15, s: 4000 } ] },
  { name: 'S6shake0', env: { activeFocal: 18, lookUp: 0.05, userYaw: 0, userRoll: 0, inspectMirror: 0, focus: false },
    dc: { lean: 0.5, shake: 0, x: 0, y: 0, forward: 0, pitch: 0 }, reduced: false,
    sts: [ { speed: 20, s: 1000, crashAge: 0.5, crashSpeed: 100, polePower: 1, poleAge: 0.1 } ] }
];



let fail = 0;
for (const sc of SCEN) {
  const rig = makeRig();
  const env = { ...sc.env };
  const api = createCameraRig({
    cam: rig.cam, wc: rig.wc, bodyOrientation: rig.bodyOrientation, seatAxes: rig.seatAxes,
    headOrigin: rig.headOrigin, cockpitMassCentre: rig.cockpitMassCentre,
    driverCamera: { ...sc.dc }, reducedMotion: { matches: sc.reduced },
    smoothEdge, mix, driverAxisX: -0.05,
    activeFocal: () => env.activeFocal, lookUp: () => env.lookUp, userYaw: () => env.userYaw,
    userRoll: () => env.userRoll, inspectMirror: () => env.inspectMirror, panelBelow: () => false,
    pioneerFocus: () => env.focus
  });
  const snaps = [];
  for (const over of sc.sts) {
    api.cameraPose({ ...baseSt(), ...over });
    snaps.push(snap(rig));
  }
  if (JSON.stringify(snaps) !== JSON.stringify(GOLDEN[sc.name])) { console.error('scenario mismatch:', sc.name); fail++; }
}
if (fail) { console.error('GOLDEN CAMERA FAIL:', fail); process.exit(1); }
console.log('GOLDEN CAMERA OK: normal/pole/crash/inspect/focus/shake0 exact match');
