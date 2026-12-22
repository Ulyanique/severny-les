// Браузерный smoke-тест: открывает собранную игру, ждёт window.isReady,
// падает на любых pageerror/console.error. Скриншот: dist/smoke.png
// (или SMOKE_SCREENSHOT=<path>), отключение — SMOKE_NO_SCREENSHOT=1.
//
// Браузер: @sparticuz/chromium + puppeteer-core (см. scripts/browser.mjs и AGENTS.md),
// fallback — playwright, если установлен.
//
// Использование:
//   npm run build && npm run smoke
//   SMOKE_URL=http://localhost:5173 npm run smoke   (против dev-сервера)
import fs from 'node:fs';
import { launchBrowser } from './browser.mjs';

const url = process.env.SMOKE_URL || ('file://' + process.cwd() + '/dist/index.html');
if (!process.env.SMOKE_URL && !fs.existsSync('dist/index.html')) {
  console.error('нет dist/index.html — сначала npm run build (или задай SMOKE_URL=...)');
  process.exit(2);
}

let browser;
try {
  browser = await launchBrowser();
} catch (error) {
  console.error(error.message);
  process.exit(2);
}

const errors = [];
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 854, height: 480 });
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (msg) => { if (msg.type() === 'error') errors.push('console: ' + msg.text()); });
  // DOMContentLoaded, а не load: главному потоку нужно время на компиляцию
  // 9-МБ страницы (в медленной песочнице — десятки секунд, таймауты с запасом).
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 180_000 });
  await page.waitForFunction(() => window.isReady === true, { timeout: 240_000 });
  await new Promise((resolve) => setTimeout(resolve, 1500));
  if (!process.env.SMOKE_NO_SCREENSHOT) {
    await page.screenshot({ path: process.env.SMOKE_SCREENSHOT || 'dist/smoke.png' });
  }
} catch (error) {
  errors.push('smoke failed: ' + error.message);
} finally {
  await browser.close();
}

if (errors.length) {
  console.error('SMOKE FAIL\n' + errors.join('\n'));
  process.exit(1);
}
console.log('SMOKE OK: window.isReady, ошибок консоли нет');
