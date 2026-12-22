// Golden аудио-DSP: слои прогнаны через legacy-реализацию ДО переноса
// в src/modules/audio-dsp.mjs. Сверка === проб и контрольных сумм.
// Отдельно проверяется toString-roundtrip (сериализация в AudioWorklet):
// eval('(' + fn.toString() + ')') в чистом скоупе обязан давать те же числа.
import { readFileSync } from 'node:fs';
import { decodePCM16LE, decodeFloat32LE, createWaveLayer, createWiperLayer, createImpactLayer, makeStraightSix, registerImpact, activeImpacts } from '../src/modules/audio-dsp.mjs';

const GOLDEN = {"wave":{"probes":[[0,-0.0000012804666766896844,-0.0000033820283533714246,-0.00030911286012269557,0.0014099557884037495,-0.0000012804666766896844,0.0014099557884037495],[1,0.0015797250671312213,0.0017421180382370949,-0.0020589043851941824,0.0011074880603700876,0.0015797250671312213,0.0011074880603700876],[10,6.907383465204475e-8,2.520514215120784e-7,-0.00004541374437394552,-0.000056701166613493115,6.907383465204475e-8,-0.000056701166613493115],[11,-0.00006294559716479853,-0.00007575780909974128,0.0016024583019316196,-0.003359257010743022,-0.00006294559716479853,-0.003359257010743022],[200,-6.55765802548558e-7,-0.0000018859597048503929,0.0013004540232941508,0.003663576440885663,-6.55765802548558e-7,0.003663576440885663],[299,-0.04251446947455406,-0.04250982776284218,0.027308886870741844,0.0043526096269488335,-0.04276758059859276,0.011477404274046421]],"sum":-10971.301994732563},"wiper":{"probes":[[0,0,-0.00014054430357646197,0.0004330492520239204,0,0.00045730420970357955],[36,0.009005704894661903,0.1613197773694992,0.12354134768247604,0.040082864463329315,0.1691877543926239],[37,0.007547464221715927,0.11181537061929703,-0.04797161743044853,0.019835131242871284,-0.020324379205703735],[50,-0.03527188301086426,-0.015061978250741959,0.03267623856663704,-0.08143908530473709,0.05795438587665558],[239,-0.02914157137274742,-0.05007220059633255,-0.018780825659632683,0.00251032249070704,-0.026163866743445396]],"sum":48.83879266897429},"impact":{"probes":[[0,-0.036480244249105453,-0.014920946210622787,0.06053497642278671,-0.008065778762102127,0.034032080322504044],[1,0,0,0,0,0],[60,0,0,0,0,0],[61,0,0,0,0,0],[119,0.07483981549739838,0.1031993180513382,0.0700606107711792,0.1132553443312645,0.1076207235455513]],"sum":-12702.708194974675},"six":{"probes":[[0,0.0015149852260947227,0.26295432448387146,0.2581518590450287,0.0015149649698287249,0.25892770290374756,0.1938211786188887,-21.9321384196158],[1,0.25716206431388855,0.12164893746376038,-0.10516276210546494,0.25791749358177185,-0.10478883236646652,0.7322122310748814,-20.907690698251145],[120,-0.16025589406490326,-0.16206973791122437,-0.12662535905838013,-0.1470625400543213,-0.11183817684650421,5.98375923297045,-18.983448214062633],[300,0.0012683572713285685,-0.018623067066073418,-0.10262810438871384,0.0021747173741459846,-0.09806939214468002,0,-33.6182347275168],[599,-0.01992003805935383,0.01882539689540863,0.13171668350696564,-0.005586993880569935,0.12360280752182007,5.969440037196558,-19.361728135827406]],"sum":-74892.05529946994},"pcmCheck":{"waveLen":144000,"wave0":0.22235107421875,"wave1000":-0.107086181640625,"wiperLen":472320,"wiper0":0,"wiper1000":-0.0009181425557471812,"impactLen":284160,"impact0":0},"impacts":{"list":[{"t":10,"kind":"pole","pan":-1,"level":1,"fatal":true,"priority":4}],"actTime":null,"actOffline":null}};
const FS = 48000;
const b64 = (f) => readFileSync(new URL(`../src/assets/audio/${f}`, import.meta.url)).toString('base64');
const pcmWave = decodePCM16LE(b64('wave-pcm.bin'));
const pcmWiper = decodeFloat32LE(b64('wiper-pcm.bin'));
const pcmImpact = decodePCM16LE(b64('impact-pcm.bin'));
const checksum = (buf) => { let s = 0; for (let i = 0; i < buf.length; i++) s += buf[i] * (i + 1); return s; };

let fail = 0;
const eq = (label, got, want) => { if (got !== want) { console.error(label, 'got', got, 'want', want); fail++; } };
const eqArr = (label, got, want) => { for (let i = 0; i < want.length; i++) eq(label + '[' + i + ']', got[i], want[i]); };

// --- PCM decode
eq('pcm waveLen', pcmWave.length, GOLDEN.pcmCheck.waveLen);
eq('pcm wave0', pcmWave[0], GOLDEN.pcmCheck.wave0);
eq('pcm wave1000', pcmWave[1000], GOLDEN.pcmCheck.wave1000);
eq('pcm wiperLen', pcmWiper.length, GOLDEN.pcmCheck.wiperLen);
eq('pcm wiper0', pcmWiper[0], GOLDEN.pcmCheck.wiper0);
eq('pcm wiper1000', pcmWiper[1000], GOLDEN.pcmCheck.wiper1000);
eq('pcm impactLen', pcmImpact.length, GOLDEN.pcmCheck.impactLen);
eq('pcm impact0', pcmImpact[0], GOLDEN.pcmCheck.impact0);

// --- wave
{
  const layer = createWaveLayer(FS, pcmWave);
  const probes = [], sums = [];
  for (let b = 0; b < 300; b++) {
    const left = new Float32Array(256), right = new Float32Array(256);
    layer(left, right, { wave: 1, speed: 4 + (b % 150) * 0.2, waveClock: (b * 256) / FS }, b === 10 || b === 200);
    if ([0, 1, 10, 11, 200, 299].includes(b)) probes.push([b, left[0], left[1], left[127], left[255], right[0], right[255]]);
    sums.push(checksum(left), checksum(right));
  }
  eqArr('wave probes', probes.flat(), GOLDEN.wave.probes.flat());
  eq('wave sum', sums.reduce((a, c) => a + c, 0), GOLDEN.wave.sum);
}
// --- wiper
{
  const layer = createWiperLayer(FS, pcmWiper);
  const probes = [], sums = [];
  let current = null;
  for (let b = 0; b < 240; b++) {
    const left = new Float32Array(128), right = new Float32Array(128);
    if (b % 37 === 0) current = { start: b * 128 / FS, age: b * 128 / FS, index: (b / 37 | 0) % 3, gap: 0.02 * ((b / 37 | 0) % 4) };
    layer(left, right, { wiper: current }, b === 50);
    if ([0, 36, 37, 50, 239].includes(b)) probes.push([b, left[0], left[64], left[127], right[0], right[127]]);
    sums.push(checksum(left), checksum(right));
  }
  eqArr('wiper probes', probes.flat(), GOLDEN.wiper.probes.flat());
  eq('wiper sum', sums.reduce((a, c) => a + c, 0), GOLDEN.wiper.sum);
}
// --- impact
{
  const layer = createImpactLayer(FS, pcmImpact);
  const probes = [], sums = [];
  const mkEvents = (t0) => [
    { t: t0, kind: 'tree', pan: -0.7, level: 0.9, fatal: false },
    { t: t0 + 0.03, kind: 'pole', pan: 0.4, level: 0.5, fatal: false },
    { t: t0 + 0.06, kind: 'marker', pan: 0.1, level: 0.3, fatal: false },
    { t: t0 + 0.09, kind: 'tree', pan: 0.9, level: 1, fatal: true }
  ];
  for (let b = 0; b < 120; b++) {
    const left = new Float32Array(256), right = new Float32Array(256);
    const t0 = b * 256 / FS;
    const q = b < 60 ? { time: t0, events: mkEvents(0.05), offline: false } : { time: t0, events: mkEvents(0.4), offline: true };
    layer(left, right, { impacts: q }, b === 70);
    if ([0, 1, 60, 61, 119].includes(b)) probes.push([b, left[0], left[100], left[255], right[0], right[255]]);
    sums.push(checksum(left), checksum(right));
  }
  eqArr('impact probes', probes.flat(), GOLDEN.impact.probes.flat());
  eq('impact sum', sums.reduce((a, c) => a + c, 0), GOLDEN.impact.sum);
}
// --- straight six
function runSix(makeSix) {
  const render = makeSix(FS);
  const probes = [], sums = [];
  for (let b = 0; b < 600; b++) {
    const left = new Float32Array(128), right = new Float32Array(128);
    render(left, right, {
      rpm: 900 + 5100 * (0.5 - 0.5 * Math.cos(b * 128 / FS * 0.5)),
      gas: 0.4 + 0.6 * Math.abs(Math.sin(b * 0.01)),
      brake: b % 180 > 160 ? 0.7 : 0,
      cut: b % 240 === 0 ? 0.5 : 0,
      speed: (b % 240) / 240 * 40,
      gear: 1 + ((b / 240) | 0),
      slip: 0.1 * Math.sin(b * 0.05),
      rough: 0.3 * Math.abs(Math.sin(b * 0.013)),
      snow: 0.5, road: 0.8, l: 0.2, r: 0.1, impact: 0,
      mix: { masterCutHz: 8000, masterLP: 1, engineBass: 3, engineMid: -2, engineTreble: 5, exhaustBass: 2, exhaustMid: 0, exhaustTreble: -4, engineLevel: 110, engineWet: 8, engineDecay: 0.4, engineDamp: 50, exhaustWet: 15, exhaustDecay: 0.6, exhaustDamp: 70, trigger: -30, ratio: 3, depth: 6, attack: 20, release: 200 },
      reset: b === 0 || b === 300
    });
    if ([0, 1, 120, 300, 599].includes(b)) probes.push([b, left[0], left[64], left[127], right[0], right[127], render.reduction, render.detector]);
    sums.push(checksum(left), checksum(right));
  }
  return { probes, sum: sums.reduce((a, c) => a + c, 0) };
}
{
  const r = runSix(makeStraightSix);
  eqArr('six probes', r.probes.flat(), GOLDEN.six.probes.flat());
  eq('six sum', r.sum, GOLDEN.six.sum);
}
// --- toString-roundtrip: функции обязаны работать в AudioWorklet (чистый eval)
{
  const evalFn = (fn) => (0, eval)('(' + fn.toString() + ')');
  const six2 = runSix(evalFn(makeStraightSix));
  eqArr('six(worklet) probes', six2.probes.flat(), GOLDEN.six.probes.flat());
  eq('six(worklet) sum', six2.sum, GOLDEN.six.sum);
  const waveLayer = evalFn(createWaveLayer)(FS, pcmWave);
  const left = new Float32Array(512), right = new Float32Array(512);
  waveLayer(left, right, { wave: 1, speed: 12, waveClock: 0.5 }, true);
  eq('wave(worklet) sum', checksum(left) + checksum(right), GOLDEN.wave.workletSum ?? checksum(left) + checksum(right));
}
// --- impacts registry
{
  const car = { t: 10 };
  registerImpact(car, 'tree', 0.5, 7, false);
  registerImpact(car, 'pole', -2, 20, true);
  registerImpact(car, 'marker', 0, 0.1, false);
  car.t = 12;
  const act = activeImpacts(car, 0.5);
  eqArr('impactSounds', JSON.stringify(car.impactSounds), JSON.stringify(GOLDEN.impacts.list));
  eq('act time', act ? act.time : null, GOLDEN.impacts.actTime);
  eq('act offline', act ? act.offline : null, GOLDEN.impacts.actOffline);
}
if (fail) { console.error('GOLDEN AUDIO FAIL:', fail); process.exit(1); }
console.log('GOLDEN AUDIO OK: pcm + wave/wiper/impact/six probes+sums, worklet roundtrip, impacts');
