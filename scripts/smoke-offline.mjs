// Smoke игры без интернета (dist/web, service worker):
// 1) после первой загрузки игра готова к офлайну, звук скачан один раз;
// 2) сервер недоступен — титул, заезд и звук работают;
// 3) вышла новая версия — игрок видит её сразу, а не со второго раза, и она же потом
//    открывается офлайн; лишнее из кеша удалено, звук заново не качался;
// 4) битая или недокачанная версия не портит сохранённую; сервер завис или отвечает 503 —
//    открывается сохранённая страница.
// Использование: npm run build:web && npm run smoke:offline
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { launchBrowser } from './browser.mjs';

const ROOT = 'dist/web';
if (!fs.existsSync(ROOT + '/sw.js')) {
  console.error('нет dist/web/sw.js — сначала npm run build:web');
  process.exit(2);
}
const html = fs.readFileSync(ROOT + '/index.html', 'utf8');
const worker = fs.readFileSync(ROOT + '/sw.js', 'utf8');
const sha = (text) => 'sha256-' + crypto.createHash('sha256').update(text).digest('base64');
// Следующая «версия игры»: другая страница и sw.js, который её ждёт.
const release = (version) => {
  const page = html.replace('<head>', `<head><meta name="smoke" content="${version}">`);
  return { page, worker: worker.replace(sha(html), sha(page)) };
};

let site = { page: html, worker };
let network = 'up'; // up | down | hang | broken
let requests = [];
const TYPES = { '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
// Заголовки как на Vercel: ассеты навсегда, остальное с проверкой.
const server = http.createServer((req, res) => {
  const pathname = new URL(req.url, 'http://localhost').pathname;
  if (network === 'down') return req.socket.destroy();
  if (network === 'hang') return;
  if (network === 'broken') { res.writeHead(503); return res.end('broken'); }
  requests.push(pathname);
  const send = (type, body) => {
    res.writeHead(200, { 'content-type': type, 'cache-control': pathname.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'public, max-age=0, must-revalidate' });
    res.end(body);
  };
  if (pathname === '/') return send('text/html; charset=utf-8', site.page);
  if (pathname === '/sw.js') return send('text/javascript; charset=utf-8', site.worker);
  const file = path.join(ROOT, path.normalize(pathname));
  if (!fs.existsSync(file)) { res.writeHead(404); return res.end(); }
  send(TYPES[path.extname(file)] || 'application/octet-stream', fs.readFileSync(file));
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
const started = Date.now();
const log = (text) => console.log(`[${Math.round((Date.now() - started) / 1000)} с] ${text}`);
const until = async (check, text, timeout = 120_000) => {
  const end = Date.now() + timeout;
  while (Date.now() < end) {
    if (await check()) return;
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error('не дождались: ' + text);
};
const pcm = () => requests.filter((r) => r.endsWith('.bin'));

try {
  // Каждое открытие игры — новая вкладка в том же браузере, как у вернувшегося игрока.
  let page = null;
  const open = async () => {
    await page?.close();
    page = await browser.newPage();
    await page.setViewport({ width: 480, height: 270 });
    page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
    page.on('console', (msg) => { if (msg.type() === 'error' && network === 'up') errors.push('console: ' + msg.text()); });
    await page.evaluateOnNewDocument(() => {
      localStorage.setItem('minus34.v1.language', 'en');
      localStorage.setItem('minus34.driver.v1', '');
      window.__layers = {};
      const post = MessagePort.prototype.postMessage;
      MessagePort.prototype.postMessage = function (data, ...rest) {
        for (const key of ['hitPCM', 'wipers']) if (data?.[key]) window.__layers[key] = data[key].length;
        return post.call(this, data, ...rest);
      };
    });
    await page.goto(url + '#sprint', { waitUntil: 'domcontentloaded', timeout: 180_000 });
    return page.evaluate(() => document.querySelector('meta[name=smoke]')?.content || 'первая');
  };
  const ready = () => page.waitForFunction(() => window.isReady === true, { timeout: 240_000, polling: 250 });
  const savedHash = () => page.evaluate(async () => {
    const saved = await (await caches.open('minus34-offline')).match('./');
    if (!saved) return null;
    const digest = await crypto.subtle.digest('SHA-256', await saved.arrayBuffer());
    return 'sha256-' + btoa(String.fromCharCode(...new Uint8Array(digest)));
  });
  const settled = (text) => until(() => page.evaluate(async () => {
    const worker = await navigator.serviceWorker.getRegistration();
    return worker?.active?.state === 'activated' && !worker.installing && !worker.waiting && !!navigator.serviceWorker.controller;
  }), text);

  // 1. Первая загрузка.
  await open();
  await ready();
  await until(async () => await savedHash() === sha(html), 'страница в кеше');
  await settled('service worker включился');
  expect(pcm().length === 4, `звук скачан не один раз: ${pcm().length} запросов`);
  log('готова к офлайну');

  // 2. Без интернета.
  network = 'down';
  expect(await open() === 'первая', 'офлайн открылась не та версия');
  await ready();
  await page.keyboard.down('KeyW');
  await until(() => page.evaluate(() => parseInt(document.getElementById('meters').textContent, 10) > 2), 'заезд офлайн не поехал', 300_000);
  await until(() => page.evaluate(() => window.__layers.hitPCM && window.__layers.wipers), 'звук офлайн не подключился');
  await page.keyboard.up('KeyW');
  log('офлайн: титул, заезд, звук');

  // 3. Новая версия.
  const second = release('вторая');
  site = second;
  network = 'up';
  requests = [];
  await page.evaluate(async () => (await caches.open('minus34-offline')).put('assets/old.0000000000.bin', new Response('x')));
  expect(await open() === 'вторая', 'с интернетом открылась старая версия');
  await ready();
  await until(async () => await savedHash() === sha(second.page), 'новая версия в кеше');
  await settled('новый service worker включился');
  await until(() => page.evaluate(async () => !await caches.match('assets/old.0000000000.bin')), 'лишнее удалено из кеша');
  expect(!pcm().length, 'неизменившийся звук скачан заново');
  network = 'down';
  expect(await open() === 'вторая', 'офлайн открылась старая версия после обновления');
  log('обновление: видно сразу, офлайн — новая версия');

  // 4. Битая версия: sw.js ждёт одну страницу, сервер отдаёт другую.
  const third = release('третья');
  site = { page: third.page + '<!-- лишнее -->', worker: third.worker };
  network = 'up';
  requests = [];
  expect(await open() === 'третья', 'с интернетом открылась старая версия');
  await page.evaluate(() => navigator.serviceWorker.register('sw.js').then((r) => r.update()).catch(() => {}));
  await until(() => requests.filter((r) => r === '/').length > 1, 'попытка скачать битую версию');
  await until(() => page.evaluate(async () => !(await navigator.serviceWorker.getRegistration()).installing), 'битая версия отвергнута');
  expect(await savedHash() === sha(second.page), 'битая версия попала в кеш');
  for (const state of ['hang', 'broken']) {
    network = state;
    expect(await open() === 'вторая', `сервер ${state}: не открылась сохранённая страница`);
  }
  log('битая версия отвергнута, зависший и сломанный сервер не мешают');
} catch (error) {
  errors.push('smoke-offline failed: ' + error.message);
} finally {
  await browser.close();
  server.closeAllConnections();
  server.close();
}
if (errors.length) {
  console.error('SMOKE-OFFLINE FAIL\n' + errors.join('\n'));
  process.exit(1);
}
console.log('SMOKE-OFFLINE OK: игра открывается и едет без интернета, обновления видны сразу, битая версия кеш не портит');
