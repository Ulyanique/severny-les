// Smoke заезда: спринт стартует и едет, потеря WebGL-контекста ставит паузу и
// замораживает заезд, после восстановления можно продолжить. Ошибки консоли — провал.
// (scripts/smoke.mjs видит только титульный экран и до цикла симуляции не доходит.)
// Использование: npm run build && npm run smoke:drive
//                SMOKE_URL=http://localhost:5173 npm run smoke:drive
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
const expect = (ok, text) => { if (!ok) errors.push(text); };
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
try {
  const page = await browser.newPage();
  // Маленький кадр: SwiftShader в CI рисует его в разы быстрее.
  await page.setViewport({ width: 480, height: 270 });
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (msg) => { if (msg.type() === 'error') errors.push('console: ' + msg.text()); });
  // Гость: без экрана выбора имени. Английский — чтобы текст HUD не зависел от машины.
  await page.evaluateOnNewDocument(() => {
    localStorage.setItem('minus34.driver.v1', '');
    localStorage.setItem('minus34.v1.language', 'en');
  });
  await page.goto(url + '#sprint', { waitUntil: 'domcontentloaded', timeout: 180_000 });
  await page.waitForFunction(() => window.isReady === true, { timeout: 240_000 });

  const state = () => page.evaluate(() => ({
    metres: parseInt(document.getElementById('meters').textContent, 10),
    elapsed: document.getElementById('elapsed').textContent,
    paused: !document.getElementById('pause').hidden,
  }));
  const drivenPast = (metres) => page.waitForFunction(
    (m) => parseInt(document.getElementById('meters').textContent, 10) > m,
    { timeout: 300_000, polling: 250 }, metres);

  await page.keyboard.down('KeyW');
  await drivenPast(2);

  await page.evaluate(() => {
    window.__gl = document.querySelector('#stage canvas').getContext('webgl2').getExtension('WEBGL_lose_context');
    window.__gl.loseContext();
  });
  await wait(1000);
  const lost = await state();
  await wait(2000);
  const later = await state();
  expect(lost.paused, 'потеря контекста не поставила паузу');
  expect(later.elapsed === lost.elapsed, `заезд идёт без картинки: ${lost.elapsed} → ${later.elapsed}`);

  await page.evaluate(() => window.__gl.restoreContext());
  await wait(1000);
  expect((await state()).paused, 'после восстановления контекста ожидалась пауза');
  if (!errors.length) {
    await page.keyboard.up('KeyW');
    await page.keyboard.press('Escape');
    await page.keyboard.down('KeyW');
    await drivenPast(later.metres + 2);
    if (process.env.SMOKE_SCREENSHOT) await page.screenshot({ path: process.env.SMOKE_SCREENSHOT });
  }
} catch (error) {
  errors.push('smoke-drive failed: ' + error.message);
} finally {
  await browser.close();
}

if (errors.length) {
  console.error('SMOKE-DRIVE FAIL\n' + errors.join('\n'));
  process.exit(1);
}
console.log('SMOKE-DRIVE OK: заезд едет, потеря WebGL-контекста ставит паузу, после возврата едет дальше');
