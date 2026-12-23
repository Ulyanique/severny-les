// Рендер PNG-иконок из SVG-мастеров в src/assets/icons/ (npm run icons).
// Запускается вручную после правки SVG; сборка берёт готовые PNG из репозитория.
import fs from 'node:fs';
import { launchBrowser } from './browser.mjs';

const DIR = 'src/assets/icons/';
const TARGETS = [
  ['icon.svg', 'apple-touch-icon.png', 180],
  ['icon.svg', 'icon-192.png', 192],
  ['icon.svg', 'icon-512.png', 512],
  ['favicon.svg', 'favicon-32.png', 32],
];
const browser = await launchBrowser();
try {
  const page = await browser.newPage();
  for (const [svg, png, size] of TARGETS) {
    await page.setViewport({ width: size, height: size });
    const src = 'data:image/svg+xml;base64,' + fs.readFileSync(DIR + svg).toString('base64');
    await page.setContent(`<style>body{margin:0}img{display:block}</style><img width="${size}" height="${size}" src="${src}">`);
    await page.evaluate(() => document.images[0].decode());
    await page.screenshot({ path: DIR + png, omitBackground: true });
    console.log(`${png}  ${size}×${size}  ${fs.statSync(DIR + png).size} байт`);
  }
} finally {
  await browser.close();
}
