// Проверка миграции storage: засевает легаси-ключи (sever.*/sever2500.*/sever600.*/mvh.*)
// до загрузки игры, ждёт minus34.v1.* копии после старта — включая язык из старого ключа.
// Затем сбрасывает новый ключ и перезагружает страницу: миграция не должна его воскресить.
// Использование: npm run build && node scripts/smoke-storage.mjs
//                SMOKE_URL=http://localhost:5173 node scripts/smoke-storage.mjs
import fs from 'node:fs';
import { launchBrowser } from './browser.mjs';

const url = process.env.SMOKE_URL || ('file://' + process.cwd() + '/dist/index.html');
if (!process.env.SMOKE_URL && !fs.existsSync('dist/index.html')) {
  console.error('нет dist/index.html — сначала npm run build (или задай SMOKE_URL=...)');
  process.exit(2);
}

const seeds = {
  'sever.desktop.language': 'de',
  'sever.graphics.mode': 'hd',
  'sever2500.audio.level': '0.42',
  'sever2500.camera.speedEnabled': '0',
  'sever600.camera.speedStart': '60',
  'sever2500.camera.speedStart': '80',
  'sever600.camera.seatPitch': '5',
  'sever2500.mirrors.height': '10',
  'sever.rally.distance.1': '12345',
  'sever2500.time.0': '98.5',
  'sever.desktop.touch-layout.1': '{}',
  'mvh.sound.driver.v1': '{"sub":0.5,"rattle":0.5,"threshold":0.5}',
};
const expected = {
  'minus34.v1.language': 'de',
  'minus34.v1.graphics.mode': 'hd',
  'minus34.v1.audio.level': '0.42',
  'minus34.v1.camera.speedEnabled': '0',
  'minus34.v1.camera.speedStart': '80',
  'minus34.v1.camera.seatPitch': '5',
  'minus34.v1.mirrors.height': '10',
  'minus34.v1.records.distance.1': '12345',
  'minus34.v1.records.time.0': '98.5',
  'minus34.v1.desktop.touch-layout.1': '{}',
  'minus34.v1.mvh.sound.driver.v1': seeds['mvh.sound.driver.v1'],
};

let browser;
try {
  browser = await launchBrowser();
} catch (error) {
  console.error(error.message);
  process.exit(2);
}

const errors = [];
let result = null, revived = null;
const resetKey = 'minus34.v1.desktop.touch-layout.1';
try {
  const page = await browser.newPage();
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (msg) => { if (msg.type() === 'error') errors.push('console: ' + msg.text()); });
  await page.evaluateOnNewDocument((seedMap) => {
    for (const [k, v] of Object.entries(seedMap)) localStorage.setItem(k, v);
  }, seeds);
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 180_000 });
  await page.waitForFunction(() => window.isReady === true, { timeout: 240_000 });
  result = await page.evaluate(() => ({
    title: document.title,
    lang: document.documentElement.lang,
    store: Object.fromEntries(Object.entries(localStorage)),
  }));
  await page.evaluate((key) => localStorage.removeItem(key), resetKey);
  await page.reload({ waitUntil: 'domcontentloaded', timeout: 180_000 });
  await page.waitForFunction(() => window.isReady === true, { timeout: 240_000 });
  revived = await page.evaluate((key) => localStorage.getItem(key), resetKey);
} catch (error) {
  errors.push('smoke-storage failed: ' + error.message);
} finally {
  await browser.close();
}

const failures = [...errors];
if (result) {
  for (const [k, v] of Object.entries(expected)) {
    if (result.store[k] !== v) failures.push(`ключ ${k}: ожидалось ${JSON.stringify(v)}, получено ${JSON.stringify(result.store[k])}`);
  }
  if (!result.title.includes('Rallye und Sprint')) failures.push(`язык не применился из легаси-ключа, title=${JSON.stringify(result.title)}`);
  if (revived !== null) failures.push(`сброшенный ключ ${resetKey} вернулся из легаси после перезагрузки`);
  if (result.lang !== 'de') failures.push(`html lang=${JSON.stringify(result.lang)}, ожидался de`);
}

if (failures.length) {
  console.error('SMOKE-STORAGE FAIL\n' + failures.join('\n'));
  process.exit(1);
}
console.log('SMOKE-STORAGE OK: все легаси-ключи мигрировали в minus34.v1.*, немецкий язык применился');
