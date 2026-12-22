// @module: таймлайн радио и аудио для киноэкспорта (первую строку build.mjs срезает; исходник — legacy v93)
    function radioTimeline() {
      const cues = [];
      let previous = null;
      return {
        cues,
        cut() {
          previous = null;
        },
        tick(tick) {
          const live = window.pioneer.captureMusic();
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
    function movieStereo(cues, rate, signal) {
      if (!cues.length) return null;
      const perTick = rate / rideTickRate;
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
          const fx2 = window.pioneer.cabinForMovie(ac, src);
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
    function makeMovieMux(width, height, fps, sampleRate = 48e3) {
      const rates = [96e3, 88200, 64e3, 48e3, 44100, 32e3, 24e3, 22050, 16e3, 12e3, 11025, 8e3, 7350];
      const rateIndex = rates.indexOf(sampleRate);
      const check = (ok, message) => {
        if (!ok) throw new Error("MP4: " + message);
      };
      check([width, height].every((x) => Number.isInteger(x) && x > 0 && x <= 65535), "invalid dimensions");
      check(rateIndex >= 0 && sampleRate < 65536, "unsupported AAC sample rate");
      check(Number.isInteger(fps) && fps > 0 && 9e4 % fps === 0 && sampleRate % fps === 0, "unsupported frame rate");
      const zeros = (n) => new Uint8Array(n), bytes = (...v2) => Uint8Array.of(...v2);
      const u16 = (n) => bytes(n >>> 8, n), u24 = (n) => bytes(n >>> 16, n >>> 8, n);
      const u32 = (n) => bytes(n >>> 24, n >>> 16, n >>> 8, n);
      const u64 = (n) => bytes(...u32(Math.floor(n / 4294967296)), ...u32(n));
      const ascii = (s) => Uint8Array.from(s, (c) => c.charCodeAt(0));
      function join(...parts) {
        const data = zeros(parts.reduce((size, p) => size + p.length, 0));
        let i = 0;
        for (const p of parts) {
          data.set(p, i);
          i += p.length;
        }
        return data;
      }
      const box = (tag, ...p) => join(u32(p.reduce((size, b) => size + b.length, 8)), ascii(tag), ...p);
      const full = (tag, flags, ...p) => box(tag, u32(flags), ...p);
      const matrix = join(u32(65536), zeros(12), u32(65536), zeros(12), u32(1073741824));
      const ftyp = box("ftyp", ascii("isom"), u32(512), ascii("isomiso2avc1mp41mp42"));
      const track = () => ({ sizes: [], offsets: [], keys: [], first: null, last: null, config: null, bytes: 0, maxSize: 0 });
      const v = track(), a = track();
      const pages = [];
      let page = null, used = 0, total = 0, done = false;
      function seal() {
        if (used) pages.push(new Blob([page.subarray(0, used)]));
        used = 0;
      }
      function append(t, c, meta) {
        check(!done, "already finished");
        const n = c.byteLength, ts = c.timestamp;
        check(n > 0 && Number.isSafeInteger(ts), "empty or invalid chunk");
        if (t === v) {
          check(t.last === null || ts > t.last, "AVC requires presentation order (no B frames)");
          check(t.last !== null || c.type === "key", "first frame must be a keyframe");
        }
        const config = meta?.decoderConfig, desc = config?.description;
        if (desc?.byteLength) {
          const b = ArrayBuffer.isView(desc) ? new Uint8Array(desc.buffer, desc.byteOffset, desc.byteLength) : new Uint8Array(desc);
          if (!t.config) t.config = b.slice();
          else check(b.length === t.config.length && b.every((x, i) => x === t.config[i]), "decoder configuration changed");
        }
        if (t === v && config?.colorSpace) t.color = config.colorSpace;
        if (used + n > (page?.length || 0)) seal();
        if (!page || n > page.length) page = zeros(Math.max(4 * 1024 * 1024, n));
        c.copyTo(page.subarray(used, used + n));
        if (t.first === null) t.first = ts;
        t.last = ts;
        if (t === v && c.type === "key") t.keys.push(t.sizes.length + 1);
        t.offsets.push(total);
        t.sizes.push(n);
        t.bytes += n;
        t.maxSize = Math.max(t.maxSize, n);
        used += n;
        total += n;
      }
      function video(chunk, metadata) {
        append(v, chunk, metadata);
      }
      function audio(chunk, metadata) {
        append(a, chunk, metadata);
      }
      function avc1() {
        check(v.config?.length >= 7 && v.config[0] === 1, "missing avcC, request AVC format avc");
        const cs = v.color;
        const prim = { bt709: 1, bt470bg: 5, smpte170m: 6, bt2020: 9 }[cs?.primaries];
        const tr2 = { bt709: 1, smpte170m: 6, "iec61966-2-1": 13, "bt2020-10": 14, pq: 16, hlg: 18 }[cs?.transfer];
        const mat = { rgb: 0, bt709: 1, bt470bg: 5, smpte170m: 6, "bt2020-ncl": 9 }[cs?.matrix];
        const colr = cs && [prim, tr2, mat].some((x) => x != null) ? box("colr", ascii("nclx"), u16(prim ?? 2), u16(tr2 ?? 2), u16(mat ?? 2), bytes(cs.fullRange ? 128 : 0)) : zeros(0);
        return box(
          "avc1",
          zeros(6),
          u16(1),
          zeros(16),
          u16(width),
          u16(height),
          u32(72 * 65536),
          u32(72 * 65536),
          zeros(4),
          u16(1),
          zeros(32),
          u16(24),
          u16(65535),
          box("avcC", v.config),
          colr
        );
      }
      function descriptor(tag, ...parts) {
        const b = join(...parts), len = [b.length & 127];
        for (let n = b.length >>> 7; n; n >>>= 7) len.unshift(128 | n & 127);
        return join(bytes(tag, ...len), b);
      }
      function mp4a() {
        const asc = a.config || u16(2 << 11 | rateIndex << 7 | 2 << 3);
        check(asc.length >= 2 && asc[0] >>> 3 === 2 && (asc[0] & 7) * 2 + (asc[1] >>> 7) === rateIndex && (asc[1] >>> 3 & 15) === 2 && !(asc[1] & 4), "expected AAC-LC stereo, 1024 samples per packet");
        const avg = Math.round(8 * a.bytes * sampleRate / (1024 * a.sizes.length));
        const maxRate = Math.ceil(8 * a.maxSize * sampleRate / 1024);
        const decoder = descriptor(4, bytes(64, 21), u24(a.maxSize), u32(maxRate), u32(avg), descriptor(5, asc));
        const es = descriptor(3, u16(2), bytes(0), decoder, descriptor(6, bytes(2)));
        return box(
          "mp4a",
          zeros(6),
          u16(1),
          zeros(8),
          u16(2),
          u16(16),
          zeros(4),
          u32(sampleRate * 65536),
          full("esds", 0, es)
        );
      }
      function table(values, base = 0, wide = false) {
        const stride = wide ? 8 : 4, data = zeros(values.length * stride), view = new DataView(data.buffer);
        for (let i = 0; i < values.length; i++) {
          const n = base + values[i], off = i * stride;
          if (wide) view.setUint32(off, Math.floor(n / 4294967296));
          view.setUint32(off + stride - 4, n);
        }
        return data;
      }
      function trak(t, base, movieDuration) {
        const video2 = t === v, n = t.sizes.length, scale = video2 ? 9e4 : sampleRate, delta = video2 ? 9e4 / fps : 1024;
        const length = n * delta;
        check(length <= 4294967295, "track too long for version 0 mdhd");
        const skip = video2 ? 0 : Math.max(0, Math.round((v.first - a.first) * sampleRate / 1e6));
        const duration = video2 ? movieDuration : Math.min(movieDuration, length - skip);
        check(duration > 0, "empty audio after priming");
        const edts = video2 || !skip && duration === length ? zeros(0) : box("edts", full("elst", 0, u32(1), u32(duration), u32(skip), u16(1), u16(0)));
        const tkhd = full(
          "tkhd",
          7,
          zeros(8),
          u32(video2 ? 1 : 2),
          zeros(4),
          u32(duration),
          zeros(12),
          u16(video2 ? 0 : 256),
          zeros(2),
          matrix,
          u32(video2 ? width * 65536 : 0),
          u32(video2 ? height * 65536 : 0)
        );
        const mdhd = full("mdhd", 0, zeros(8), u32(scale), u32(length), u16(21956), zeros(2));
        const hdlr = full(
          "hdlr",
          0,
          zeros(4),
          ascii(video2 ? "vide" : "soun"),
          zeros(12),
          ascii(video2 ? "VideoHandler" : "SoundHandler"),
          bytes(0)
        );
        const dinf = box("dinf", full("dref", 0, u32(1), full("url ", 1)));
        const wide = base + t.offsets[n - 1] > 4294967295;
        const stbl = box(
          "stbl",
          full("stsd", 0, u32(1), video2 ? avc1() : mp4a()),
          full("stts", 0, u32(1), u32(n), u32(delta)),
          video2 ? full("stss", 0, u32(t.keys.length), table(t.keys)) : zeros(0),
          full("stsc", 0, u32(1), u32(1), u32(1), u32(1)),
          full("stsz", 0, u32(0), u32(n), table(t.sizes)),
          full(wide ? "co64" : "stco", 0, u32(n), table(t.offsets, base, wide))
        );
        const minf = box("minf", video2 ? full("vmhd", 1, zeros(8)) : full("smhd", 0, zeros(4)), dinf, stbl);
        return box("trak", tkhd, edts, box("mdia", mdhd, hdlr, minf));
      }
      function finish(priming = 0) {
        if (a.first === v.first && a.sizes.length * 1024 - v.sizes.length * (sampleRate / fps) >= priming)
          a.first -= Math.round(priming * 1e6 / sampleRate);
        check(!done, "already finished");
        check(v.sizes.length > 0, "no video");
        const duration = v.sizes.length * (sampleRate / fps);
        const mdat = total + 8 > 4294967295 ? join(u32(1), ascii("mdat"), u64(total + 16)) : join(u32(total + 8), ascii("mdat"));
        const base = ftyp.length + mdat.length;
        const mvhd = full(
          "mvhd",
          0,
          zeros(8),
          u32(sampleRate),
          u32(duration),
          u32(65536),
          u16(256),
          zeros(10),
          matrix,
          zeros(24),
          u32(a.sizes.length ? 3 : 2)
        );
        const moov = box("moov", mvhd, trak(v, base, duration), a.sizes.length ? trak(a, base, duration) : zeros(0));
        seal();
        page = null;
        done = true;
        const result = new Blob([ftyp, mdat, ...pages, moov], { type: "video/mp4" });
        pages.length = 0;
        for (const t of [v, a]) t.sizes.length = t.offsets.length = t.keys.length = 0;
        return result;
      }
      return { video, audio, finish };
    }
