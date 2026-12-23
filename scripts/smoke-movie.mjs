// Smoke записи заезда: V пишет поездку, экспорт прерывается потерей WebGL-контекста, повтор
// собирает MP4, в котором все кадры на месте и который браузер открывает и показывает.
// H.264 кодирует сам Chromium. AAC в этой сборке нет, поэтому AudioEncoder подменён, только если
// настоящий не поддержан: звук игры измеряется, в файл идут готовые кадры тишины AAC-LC.
// Использование: npm run build && npm run smoke:movie   (SMOKE_MP4=путь — сохранить файл)
import fs from 'node:fs';
import { runSmoke } from './smoke-page.mjs';

function fakeAAC() {
  window.__audio = { fake: false, samples: 0, peak: 0 };
  const Real = window.AudioEncoder;
  const wrap = class {
    static async isConfigSupported(config) {
      const real = await Real.isConfigSupported(config).catch(() => ({ supported: false }));
      window.__audio.fake = !real.supported;
      return { supported: true, config };
    }

    constructor(init) { this.init = init; this.state = 'unconfigured'; this.encodeQueueSize = 0; this.pending = 0; this.sent = 0; }

    configure(config) { this.config = config; this.state = 'configured'; }

    encode(data) {
      const plane = new Float32Array(data.numberOfFrames);
      for (let channel = 0; channel < data.numberOfChannels; channel++) {
        data.copyTo(plane, { planeIndex: channel, format: 'f32-planar' });
        for (const v of plane) window.__audio.peak = Math.max(window.__audio.peak, Math.abs(v));
      }
      window.__audio.samples += data.numberOfFrames;
      this.pending += data.numberOfFrames;
      while (this.pending >= 1024) this.emit();
    }

    emit() {
      const silence = Uint8Array.of(0x21, 0x00, 0x49, 0x90, 0x02, 0x19, 0x00, 0x23, 0x80);
      const { codec, sampleRate, numberOfChannels } = this.config;
      const chunk = new EncodedAudioChunk({
        type: 'key', data: silence,
        timestamp: Math.round(this.sent * 1e6 / sampleRate), duration: Math.round(1024e6 / sampleRate),
      });
      const meta = this.sent ? {} : { decoderConfig: { codec, sampleRate, numberOfChannels, description: Uint8Array.of(0x11, 0x90) } };
      this.sent += 1024;
      this.pending -= 1024;
      this.init.output(chunk, meta);
    }

    async flush() { if (this.pending > 0) this.emit(); }

    close() { this.state = 'closed'; }
  };
  const detect = Real.isConfigSupported({ codec: 'mp4a.40.2', sampleRate: 48e3, numberOfChannels: 2 })
    .catch(() => ({ supported: false }));
  // Настоящий кодер, если он есть, не трогаем.
  window.AudioEncoder = new Proxy(wrap, {
    get: (target, key) => key === 'isConfigSupported'
      ? async (config) => (await detect).supported ? (window.AudioEncoder = Real).isConfigSupported(config) : target.isConfigSupported(config)
      : target[key],
  });
}

// Минимальный разбор MP4: дерево коробок и таблицы дорожек.
function parseMP4(file) {
  const boxes = (start, end) => {
    const list = [];
    for (let at = start; at < end;) {
      let size = file.readUInt32BE(at), head = 8;
      if (size === 1) { size = Number(file.readBigUInt64BE(at + 8)); head = 16; }
      if (size < head || at + size > end) throw Error(`MP4: битая коробка на ${at}`);
      list.push({ type: file.toString('latin1', at + 4, at + 8), start: at + head, end: at + size });
      at += size;
    }
    return list;
  };
  const find = (box, path) => path.split('/').reduce((parent, type) => {
    const child = boxes(parent.start, parent.end).find((b) => b.type === type);
    if (!child) throw Error(`MP4: нет ${path}`);
    return child;
  }, box);
  const top = boxes(0, file.length), moov = top.find((b) => b.type === 'moov');
  const tracks = boxes(moov.start, moov.end).filter((b) => b.type === 'trak').map((trak) => {
    const hdlr = find(trak, 'mdia/hdlr'), stbl = find(trak, 'mdia/minf/stbl'), stsz = find(stbl, 'stsz');
    const tkhd = find(trak, 'tkhd');
    return {
      kind: file.toString('latin1', hdlr.start + 8, hdlr.start + 12),
      samples: file.readUInt32BE(stsz.start + 8),
      width: file.readUInt32BE(tkhd.end - 8) / 65536,
      height: file.readUInt32BE(tkhd.end - 4) / 65536,
    };
  });
  return { order: top.map((b) => b.type), video: tracks.find((t) => t.kind === 'vide'), audio: tracks.find((t) => t.kind === 'soun') };
}

await runSmoke('smoke-movie', 'запись, обрыв экспорта при потере контекста, повтор, целый MP4',
  async ({ open, expect, log, until }) => {
    const page = await open({ hash: '#sprint', viewport: { width: 480, height: 270 }, before: fakeAAC });
    const title = () => page.$eval('#movieTitle', (el) => el.textContent);

    await page.keyboard.press('KeyV');
    expect(await page.$eval('#movie', (el) => el.getAttribute('aria-pressed')) === 'true', 'V не включил запись на титуле');
    await page.keyboard.down('KeyW');
    // Доли секунды хватает: без GPU кадр Full HD рисуется секундами.
    await page.waitForFunction(() => parseInt(document.getElementById('kmh').textContent, 10) > 0, { timeout: 300_000, polling: 20 });
    await page.keyboard.up('KeyW');
    await page.keyboard.press('KeyV');
    await page.waitForFunction(() => document.getElementById('moviePanel').open
      && +document.getElementById('movieTrack').getAttribute('aria-valuenow') > 0, { timeout: 600_000, polling: 20 });

    // Потеря контекста посреди экспорта: не битый файл, а предложение повторить.
    await page.evaluate(() => {
      window.__gl = document.querySelector('#stage canvas').getContext('webgl2').getExtension('WEBGL_lose_context');
      window.__gl.loseContext();
    });
    await until(() => page.$eval('#movieAgain', (el) => !el.hidden), 'сообщение об обрыве экспорта');
    log('экспорт прерван: ' + await title());
    expect(await page.$eval('#movieDownload', (el) => el.hidden), 'после обрыва предложен битый файл');
    await page.evaluate(() => window.__gl.restoreContext());
    await new Promise((resolve) => setTimeout(resolve, 1500));

    await page.evaluate(() => { window.__audio.samples = window.__audio.peak = 0; });
    await page.click('#movieAgain');
    await until(() => page.evaluate(() => ['movieDownload', 'movieAgain'].some((id) => !document.getElementById(id).hidden)),
      'конец повторного экспорта');
    const done = await page.$eval('#movieDownload', (el) => ({ hidden: el.hidden, name: el.download, seconds: el.dataset.duration }));
    expect(!done.hidden, `повтор экспорта не удался: ${await title()}`);
    if (done.hidden) return;
    log(`экспорт готов: ${done.name}, ${done.seconds}`);

    const file = Buffer.from(await page.evaluate(async () => {
      const bytes = new Uint8Array(await (await fetch(document.getElementById('movieDownload').href)).arrayBuffer());
      let text = '';
      for (let i = 0; i < bytes.length; i += 32768) text += String.fromCharCode(...bytes.subarray(i, i + 32768));
      return btoa(text);
    }), 'base64');
    if (process.env.SMOKE_MP4) fs.writeFileSync(process.env.SMOKE_MP4, file);
    const { video, audio, order } = parseMP4(file);
    const frames = Math.round(parseFloat(done.seconds.split(':')[1]) * 30);
    expect(/^Minus-34-.+\.mp4$/.test(done.name), `имя файла ${done.name}`);
    expect(video.width === 1920 && video.height === 1080, `размер кадра ${video.width}×${video.height}`);
    expect(Math.abs(video.samples - frames) <= 1 && frames > 0, `кадров ${video.samples}, ожидалось ${frames}`);
    const sound = await page.evaluate(() => window.__audio);
    expect(Math.abs(audio.samples * 1024 / 48000 - video.samples / 30) < 0.1, `звук ${audio.samples} пакетов на ${video.samples} кадров`);
    if (sound.fake) expect(sound.peak > 0.001 && sound.peak <= 4, `громкость звука ${sound.peak}`);

    // Файл открывается, и в последнем кадре видна картинка, а не чёрный экран.
    const played = await page.evaluate(async () => {
      const video = document.createElement('video');
      video.muted = true;
      video.src = document.getElementById('movieDownload').href;
      const event = (type) => new Promise((resolve, reject) => {
        video.addEventListener(type, resolve, { once: true });
        video.addEventListener('error', () => reject(Error('видео не открылось: ' + video.error?.message)), { once: true });
      });
      await event('loadeddata');
      const seeked = event('seeked');
      video.currentTime = video.duration - 0.02;
      await seeked;
      const canvas = Object.assign(document.createElement('canvas'), { width: 64, height: 36 });
      const brush = canvas.getContext('2d');
      brush.drawImage(video, 0, 0, 64, 36);
      const { data } = brush.getImageData(0, 0, 64, 36);
      let max = 0;
      for (let i = 0; i < data.length; i += 4) max = Math.max(max, data[i], data[i + 1], data[i + 2]);
      return { width: video.videoWidth, duration: video.duration, max };
    });
    expect(played.width === 1920 && Math.abs(played.duration - video.samples / 30) < 0.1, `видео: ${JSON.stringify(played)}`);
    expect(played.max > 40, `кадр чёрный: яркость ${played.max}`);
    log(`MP4: ${order.join(' ')}, ${video.samples} кадров, ${audio.samples} пакетов звука${sound.fake ? ' (AAC подменён)' : ''}, ${(file.length / 1e6).toFixed(1)} МБ, пик ${sound.peak.toFixed(3)}`);
  });
