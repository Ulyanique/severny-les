// Общая обвязка smoke-тестов заезда: адрес игры, страница гостя, сбор ошибок консоли, итог.
import fs from 'node:fs';
import { launchBrowser } from './browser.mjs';

export async function runSmoke(name, success, test) {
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
  const started = Date.now();
  const log = (text) => console.log(`[${Math.round((Date.now() - started) / 1000)} с] ${text}`);
  const ready = (page) => page.waitForFunction(() => window.isReady === true, { timeout: 300_000, polling: 250 });
  // Гость: без экрана выбора имени. Английский — чтобы текст HUD не зависел от машины.
  const open = async ({ hash, viewport, storage = {}, before = null }) => {
    const page = await browser.newPage();
    await page.setViewport(viewport);
    page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
    page.on('console', (msg) => { if (msg.type() === 'error') errors.push('console: ' + msg.text()); });
    await page.evaluateOnNewDocument((values) => {
      for (const [key, value] of Object.entries(values)) localStorage.setItem(key, value);
    }, { 'minus34.driver.v1': '', 'minus34.v1.language': 'en', ...storage });
    if (before) await page.evaluateOnNewDocument(before);
    await page.goto(url + hash, { waitUntil: 'domcontentloaded', timeout: 180_000 });
    await ready(page);
    log('титул готов ' + hash);
    return page;
  };
  const metres = (page) => page.evaluate(() => parseInt(document.getElementById('meters').textContent, 10));
  const drivenPast = (page, m) => page.waitForFunction(
    (value) => parseInt(document.getElementById('meters').textContent, 10) >= value,
    { timeout: 300_000, polling: 100 }, m);

  // Для долгих ожиданий: один вызов waitForFunction ограничен protocolTimeout (10 минут).
  const until = async (check, text, timeout = 1_200_000) => {
    const end = Date.now() + timeout;
    while (Date.now() < end) {
      if (await check()) return;
      await new Promise((resolve) => setTimeout(resolve, 250));
    }
    throw new Error('не дождались: ' + text);
  };

  try {
    await test({ open, ready, expect, log, metres, drivenPast, until });
  } catch (error) {
    errors.push(`${name} failed: ${error.message}`);
  } finally {
    await browser.close();
  }
  if (errors.length) {
    console.error(`${name.toUpperCase()} FAIL\n${errors.join('\n')}`);
    process.exit(1);
  }
  console.log(`${name.toUpperCase()} OK: ${success}`);
}
