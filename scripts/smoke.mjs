// Браузерный smoke-тест: открывает собранную игру, ждёт window.isReady,
// падает на любых pageerror/console.error. Скриншот — по SMOKE_SCREENSHOT=<path>.
//
// Требует playwright (в основную сборку не входит, зависимостей в проекте нет):
//   npm i -D playwright && npx playwright install chromium
// Использование:
//   npm run build && npm run smoke
//   SMOKE_URL=http://localhost:5173 npm run smoke   (против dev-сервера)
import fs from 'node:fs';

let playwright;
try {
  playwright = await import('playwright');
} catch {
  console.error('playwright не установлен. Поставь его: npm i -D playwright && npx playwright install chromium');
  process.exit(2);
}

const url = process.env.SMOKE_URL || ('file://' + process.cwd() + '/dist/index.html');
if (!process.env.SMOKE_URL && !fs.existsSync('dist/index.html')) {
  console.error('нет dist/index.html — сначала npm run build (или задай SMOKE_URL=...)');
  process.exit(2);
}

const errors = [];
const browser = await playwright.chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (msg) => { if (msg.type() === 'error') errors.push('console: ' + msg.text()); });
  await page.goto(url, { waitUntil: 'load', timeout: 60_000 });
  await page.waitForFunction(() => window.isReady === true, null, { timeout: 60_000 });
  if (process.env.SMOKE_SCREENSHOT) await page.screenshot({ path: process.env.SMOKE_SCREENSHOT });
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
