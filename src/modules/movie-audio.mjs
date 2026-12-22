// Аудио киноэкспорта: таймлайн радио-куёв и стереомикс музыки в покадровый
// буфер (fade-огибающие + tanh-лимитер). ES-модуль — источник истины; build
// собирает его esbuild'ом в IIFE `movie_audio_module`. Окружение инжектится:
// deps = { OfflineAudioContext, cabinForMovie(ac, src), rideTickRate: () => число }
// (rideTickRate — геттер: константа объявлена в 34-м чанке, позже этого шима).
// Golden: scripts/golden-movie-audio.mjs.

export function createRadioTimeline(captureMusic) {
  const cues = [];
  let previous = null;
  return {
    cues,
    cut() {
      previous = null;
    },
    tick(tick) {
      const live = captureMusic();
      if (live.audible) {
        if (!previous || previous.revision !== live.revision || previous.file !== live.file || previous.volume !== live.volume || previous.processed !== live.processed) {
          previous = {
            first: tick,
            last: tick,
            revision: live.revision,
            file: live.file,
            offset: live.position,
            volume: live.volume,
            processed: live.processed,
            settings: { ...live.settings }
          };
          cues.push(previous);
        }
        previous.last = tick + 1;
      } else previous = null;
      return live.display;
    }
  };
}

export function createMovieStereo(deps) {
  const { OfflineAudioContext, cabinForMovie, rideTickRate } = deps;
  function movieStereo(cues, rate, signal) {
    if (!cues.length) return null;
    const perTick = rate / rideTickRate();
    const windowSize = rate * 8, fade = rate * 6e-3 | 0;
    let index = 0, decoded = null, file = null, buffer = null, start = 0, end = 0;
    const offline2 = (n) => new OfflineAudioContext(2, n, rate);
    async function render(cue, first) {
      if (file !== cue.file) {
        file = decoded = null;
        const bytes = await cue.file.arrayBuffer();
        signal.throwIfAborted();
        decoded = await offline2(1).decodeAudioData(bytes);
        file = cue.file;
      }
      signal.throwIfAborted();
      start = first;
      end = Math.min(cue.last * perTick, first + windowSize);
      const pos = cue.offset + (first - cue.first * perTick) / rate;
      const history2 = Math.floor(Math.min(0.18, pos) * rate);
      const ac = offline2(end - start + history2), src = ac.createBufferSource();
      src.buffer = decoded;
      if (cue.processed) {
        const fx2 = cabinForMovie(ac, src);
        fx2.tune(cue.settings, false, true);
        fx2.volume(cue.volume, true);
      } else {
        const gain = ac.createGain();
        gain.gain.value = cue.volume;
        src.connect(gain);
        gain.connect(ac.destination);
      }
      src.start(0, Math.max(0, pos - history2 / rate));
      const rendered = await ac.startRendering();
      buffer = [0, 1].map((ch) => rendered.getChannelData(ch).subarray(history2));
      signal.throwIfAborted();
    }
    const ceiling = (x) => Math.abs(x) < 0.9 ? x : Math.sign(x) * (0.9 + 0.095 * Math.tanh((Math.abs(x) - 0.9) / 0.095));
    return async (first, left, right) => {
      const limit = first + left.length;
      while (index < cues.length) {
        const cue = cues[index], from = cue.first * perTick, to = cue.last * perTick;
        if (from >= limit) return;
        if (first >= to) {
          index++;
          buffer = null;
          continue;
        }
        const sample = Math.max(first, from);
        if (!buffer || sample >= end) await render(cue, sample);
        const stop = Math.min(end, limit);
        for (let pos = sample; pos < stop; pos++) {
          const i = pos - first, k = pos - start;
          const level = Math.min(1, (pos - from) / fade, (to - 1 - pos) / fade);
          left[i] = ceiling(left[i] + buffer[0][k] * level);
          right[i] = ceiling(right[i] + buffer[1][k] * level);
        }
        first = stop;
        if (stop >= to) {
          index++;
          buffer = null;
        }
        if (stop === limit) return;
      }
    };
  }
  return movieStereo;
}
