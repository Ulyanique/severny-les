// Снежный рельеф: профиль поверхности (текстурные сэмплы) и генерация
// снежных струй (powder). ES-модуль — источник истины; build собирает его
// esbuild'ом в IIFE `snow_terrain_module`, 08-й чанк оставляет за собой
// Three-обёртки (DataTexture, InstancedBufferGeometry, рендер-таргет).
// Golden: scripts/golden-snow.mjs (=== пробы fill/stream/spans).
//
// geo = { roadX, roadLevel, roadTilt, roadSlope }

export function snowProfileRows(endless, worldEnd) {
  return endless ? 1 : Math.ceil((worldEnd + 256) / 1024);
}

export function fillSnowSamples(samples, geo) {
  for (let i = 0; i < samples.length; i += 4) {
    const s = i / 4 - 128;
    samples[i] = geo.roadX(s);
    samples[i + 1] = geo.roadLevel(s);
    samples[i + 2] = geo.roadTilt(s);
    samples[i + 3] = geo.roadSlope(s);
  }
}

// Стример окна профиля вокруг машины: состояние — текущий центр окна.
// stream(data, s) переписывает недостающие строки; возвращает true, если данные менялись.
export function createSnowStreamer(geo) {
  let centre = null;
  return {
    stream(data, s) {
      const c = Math.floor(s / 128) * 128;
      if (centre === c) return false;
      for (let p = c - 512; p < c + 512; p++) {
        if (centre !== null && p >= centre - 512 && p < centre + 512) continue;
        const j = (p + 128 & 1023) * 4;
        data[j] = geo.roadX(p);
        data[j + 1] = geo.roadLevel(p);
        data[j + 2] = geo.roadTilt(p);
        data[j + 3] = geo.roadSlope(p);
      }
      centre = c;
      return true;
    }
  };
}

export function generatePowderSpans({ endless, worldEnd, halfWidth, cos, PI }) {
  let state = 34815721;
  const rand = () => (state = Math.imul(state, 1664525) + 1013904223 >>> 0) / 4294967296;
  const range = (a, b) => a + (b - a) * rand();
  const initial = [], transport = [], shape = [], mixing = [];
  const spans = [];
  for (let s = endless ? 0 : -104; s < (endless ? 1024 : worldEnd); s += range(3.95, 6.8)) {
    if (!spans.length || s - spans.at(-1).lo >= 48) spans.push({ lo: s, start: initial.length / 4 });
    spans.at(-1).hi = s;
    const supply = range(0.68, 1.43), side = rand() < 0.8 ? 1 : -1;
    const sourceX = side * (rand() < 0.61 ? range(-halfWidth - 0.1, -halfWidth + 0.7) : range(-halfWidth + 0.8, 0.25));
    const along = range(5.5, 9.8), cross = side * range(1.65, 4.32);
    const length = range(1.78, 2.52), phase = range(0, length), turn = range(-0.65, 0.65);
    const tracks = Math.floor(range(3, 6));
    for (let j = 0; j < tracks; j++) {
      const dx = 0.32 * (j - (tracks - 1) * 0.5), ds = range(-0.79, 0.79);
      const speed = along * range(0.8, 1.13), vx = cross * range(0.81, 1.21);
      const delay = range(-0.52, 0.52), spin = range(0, 6.28), peak = range(0.157, 0.456);
      for (let i = 0; i < 55; i++) {
        const birth = (i + rand()) / 55;
        const jet = 0.019 + 0.981 * (0.5 + 0.5 * cos(birth * PI * 4 + spin)) ** 3.8;
        initial.push(sourceX + dx + range(-0.05, 0.05), s + ds + range(-0.14, 0.14), length, phase + delay + birth * length);
        transport.push(vx * range(0.966, 1.035), speed * range(0.972, 1.028), turn + range(-0.08, 0.08), spin + range(-0.38, 0.38));
        const size = range(0.65, 1.26);
        shape.push(size * range(0.102, 0.202), size * range(0.56, 1.14), peak * range(0.54, 1.3), range(0.66, 1.6) * jet * supply);
        mixing.push(range(0, 6.28), range(0.7, 1.42), range(-0.12, 0.12), rand());
      }
    }
  }
  return { spans, initial, transport, shape, mixing };
}
