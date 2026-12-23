// Smoke веб-сборки (dist/web) через локальный HTTP-сервер:
// 1) звук недоступен (503) — титул и заезд работают, а после починки слои удара и щёток
//    подключаются на следующем старте;
// 2) обычная загрузка — до window.isReady не качается ничего из assets/, затем докачиваются
//    все PCM, а флаги грузятся только на экране выбора страны; сайт можно установить.
// Использование: npm run build:web && npm run smoke:web
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { launchBrowser } from './browser.mjs';

const ROOT = 'dist/web';
if (!fs.existsSync(ROOT + '/index.html')) {
  console.error('нет dist/web/index.html — сначала npm run build:web');
  process.exit(2);
}

let audioDown = true;
let requests = [];
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.webp': 'image/webp', '.mp4': 'audio/mp4', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => {
  const pathname = new URL(req.url, 'http://localhost').pathname;
  requests.push(pathname);
  const file = path.join(ROOT, path.normalize(pathname === '/' ? '/index.html' : pathname));
  if (pathname === '/favicon.ico') { res.writeHead(204); return res.end(); }
  if (audioDown && file.endsWith('.bin')) { res.writeHead(503); return res.end(); }
  if (!fs.existsSync(file)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' });
  res.end(fs.readFileSync(file));
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const url = `http://127.0.0.1:${server.address().port}/`;

let browser;
try {
  browser = await launchBrowser();
} catch (error) {
  console.error(error.message);
  process.exit(2);
}

const errors = [];
const expect = (ok, text) => { if (!ok) errors.push(text); };
const pcm = () => requests.filter((r) => r.endsWith('.bin'));
const flags = () => requests.filter((r) => r.endsWith('.webp'));
const until = async (check, text, timeout = 300_000) => {
  const end = Date.now() + timeout;
  while (Date.now() < end) {
    if (await check()) return;
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error('не дождались: ' + text);
};
const open = async (driver) => {
  const page = await browser.newPage();
  await page.setViewport({ width: 480, height: 270 });
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (msg) => {
    // 503 на звук мы устроили сами; всё остальное — ошибка.
    if (msg.type() === 'error' && !(audioDown && msg.text().includes('503'))) errors.push('console: ' + msg.text());
  });
  await page.evaluateOnNewDocument((name) => {
    localStorage.clear();
    localStorage.setItem('minus34.v1.language', 'en');
    if (name !== null) localStorage.setItem('minus34.driver.v1', name);
    // Что именно получил аудиоворклет.
    window.__layers = {};
    const post = MessagePort.prototype.postMessage;
    MessagePort.prototype.postMessage = function (data, ...rest) {
      for (const key of ['hitPCM', 'wipers']) if (data?.[key]) window.__layers[key] = data[key].length;
      return post.call(this, data, ...rest);
    };
    let ready = false;
    Object.defineProperty(window, 'isReady', { get: () => ready, set: (v) => {
      ready = v;
      if (v) window.__assetsAtReady = performance.getEntriesByType('resource').map((e) => e.name).filter((n) => n.includes('/assets/'));
    } });
  }, driver);
  await page.goto(url + '#sprint', { waitUntil: 'domcontentloaded', timeout: 180_000 });
  await page.waitForFunction(() => window.isReady === true, { timeout: 240_000 });
  return page;
};

try {
  // 1. Звук недоступен.
  let page = await open('');
  const metres = () => page.evaluate(() => parseInt(document.getElementById('meters').textContent, 10));
  await page.keyboard.down('KeyW');
  await until(async () => await metres() > 2, 'заезд без звука не поехал');
  expect(pcm().length > 0, 'при старте заезда звук не запрашивался');
  expect(!(await page.evaluate(() => Object.keys(window.__layers).length)), 'слои звука появились без файлов');
  audioDown = false;
  await page.keyboard.up('KeyW');
  await page.keyboard.press('KeyR');
  await page.keyboard.down('KeyW');
  await until(() => page.evaluate(() => window.__layers.hitPCM && window.__layers.wipers), 'слои звука не подключились после восстановления');
  const layers = await page.evaluate(() => window.__layers);
  const samples = (name, bytes) => fs.statSync(`src/assets/audio/${name}-pcm.bin`).size / bytes;
  expect(layers.hitPCM === samples('impact', 2) && layers.wipers === samples('wiper', 4), `слои звука неполные: ${JSON.stringify(layers)}`);
  await page.close();

  // 2. Обычная загрузка, новый игрок.
  requests = [];
  page = await open(null);
  const early = await page.evaluate(() => window.__assetsAtReady);
  expect(early.length === 0, 'до титула скачаны ассеты: ' + early.join(', '));
  const cdp = await page.createCDPSession();
  const { errors: manifestErrors, url: manifestUrl } = await cdp.send('Page.getAppManifest');
  const { installabilityErrors } = await cdp.send('Page.getInstallabilityErrors');
  expect(manifestUrl && !manifestErrors.length, 'манифест не читается: ' + JSON.stringify(manifestErrors));
  expect(!installabilityErrors.length, 'сайт нельзя установить: ' + JSON.stringify(installabilityErrors));
  await until(() => new Set(pcm()).size === 4, 'фоновая докачка PCM', 60_000);
  expect(pcm()[0].includes('cabin-entry'), 'первым должен качаться звук входа, а не ' + pcm()[0]);
  expect(flags().length === 0, `флаги скачаны до выбора страны: ${flags().length}`);
  await page.type('#driverName', 'Smoke');
  await page.keyboard.press('Enter');
  await until(() => page.evaluate(() => {
    const image = document.querySelector('#countryList img');
    return image?.complete && image.naturalWidth > 0;
  }), 'флаги на экране выбора страны', 60_000);
  expect(flags().length < 249, 'флаги не ленивые: скачаны все сразу');
  expect(!requests.some((r) => r.endsWith('.mp4')), 'скачан sound-loop.mp4, который игра не проигрывает');
  console.log(`запросов: PCM ${pcm().length}, флагов ${flags().length} из 249`);
} catch (error) {
  errors.push('smoke-web failed: ' + error.message);
} finally {
  await browser.close();
  server.close();
}

if (errors.length) {
  console.error('SMOKE-WEB FAIL\n' + errors.join('\n'));
  process.exit(1);
}
console.log('SMOKE-WEB OK: титул не ждёт assets/, звук докачивается и переживает сбой, флаги ленивые, сайт устанавливается');
