// Запуск headless-браузера для smoke-тестов: сначала Sparticuz Chromium
// (все библиотеки в npm-пакете, работает без системного Chrome — см. AGENTS.md),
// затем playwright, если он установлен.
import { tmpdir } from 'node:os';
import path from 'node:path';

async function launchSparticuz() {
  const sparticuz = await import('@sparticuz/chromium');
  const chromium = sparticuz.default;
  const puppeteer = (await import('puppeteer-core')).default;
  // Библиотеки AL2023 пакет распаковывает только на Lambda/Vercel; в обычной
  // песочнице без libnspr4/libnss3 и др. делаем это вручную.
  try {
    const binDir = path.join(process.cwd(), 'node_modules/@sparticuz/chromium/bin');
    await sparticuz.inflate(path.join(binDir, 'al2023.tar.br'));
    sparticuz.setupLambdaEnvironment(path.join(tmpdir(), 'al2023', 'lib'));
  } catch { /* на Lambda всё уже настроено пакетом */ }
  if (typeof chromium.setGraphicsMode === 'function') chromium.setGraphicsMode(true);
  const opts = {
    args: [...chromium.args, '--enable-unsafe-swiftshader'],
    executablePath: await chromium.executablePath(),
    // Программный SwiftShader в медленной песочнице может долго отдавать кадры/скриншоты.
    protocolTimeout: 600_000,
  };
  try {
    return await puppeteer.launch({ ...opts, headless: 'shell' });
  } catch {
    return await puppeteer.launch({ ...opts, headless: true });
  }
}

async function launchPlaywright() {
  const playwright = await import('playwright');
  return await playwright.chromium.launch();
}

export async function launchBrowser() {
  const errors = [];
  for (const [name, launch] of [['sparticuz', launchSparticuz], ['playwright', launchPlaywright]]) {
    try {
      const browser = await launch();
      console.log(`browser: ${name}`);
      return browser;
    } catch (error) {
      errors.push(`${name}: ${error.message}`);
    }
  }
  throw new Error('не удалось запустить браузер:\n' + errors.join('\n')
    + '\nустановка: npm i -D puppeteer-core @sparticuz/chromium (или playwright + npx playwright install chromium)');
}
