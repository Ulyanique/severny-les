// Smoke бесконечного ралли: трасса из ссылки едет, рекорд переживает перезагрузку и та же
// ссылка даёт ту же трассу; смена режима на титуле (спринт и обратно) пересобирает игру без ошибок.
// Использование: npm run build && npm run smoke:rally
import { runSmoke } from './smoke-page.mjs';

const HASH = '#rally=0882B319';
await runSmoke('smoke-rally', 'трасса по ссылке, рекорд после перезагрузки, смена режима туда и обратно',
  async ({ open, ready, expect, log, metres, drivenPast }) => {
    const page = await open({ hash: HASH, viewport: { width: 480, height: 270 } });
    const state = () => page.evaluate(() => ({
      hash: location.hash,
      rally: document.body.classList.contains('marathon'),
      code: document.getElementById('pauseMode').textContent,
      note: document.getElementById('noteDistance').textContent + document.getElementById('noteSpeed').textContent,
      best: document.getElementById('rallyBest').textContent,
      paused: !document.getElementById('pause').hidden,
    }));
    const onRoad = () => page.waitForFunction(() => document.body.classList.contains('drive')
      && !document.getElementById('hud').hidden && document.getElementById('noteDistance').textContent,
    { timeout: 300_000, polling: 100 });
    const choose = async (id) => {
      await page.click('#' + id);
      await onRoad();
    };

    await choose('chooseRally');
    const first = await state();
    expect(first.hash === HASH && first.rally, `трасса из ссылки не открылась: ${JSON.stringify(first)}`);
    expect(first.code.includes('0882B319'), `в паузе не тот код трассы: ${first.code}`);
    await page.keyboard.down('KeyW');
    await drivenPast(page, 3);
    await page.keyboard.up('KeyW');
    await page.keyboard.press('Escape');
    expect((await state()).paused, 'Esc не поставил ралли на паузу');
    const driven = await metres(page);
    log(`ралли: ${driven} м`);

    await page.reload({ waitUntil: 'domcontentloaded', timeout: 180_000 });
    await ready(page);
    await choose('chooseRally');
    const again = await state();
    expect(again.hash === HASH && again.note === first.note, `та же ссылка дала другую трассу: ${first.note} → ${again.note}`);
    expect(parseInt(again.best.replace(/\D+/, ''), 10) >= driven, `рекорд ${driven} м не пережил перезагрузку: «${again.best}»`);
    log(`после перезагрузки: ${again.best}`);

    // Смена режима: на титул через «На старт», затем другой режим без перезагрузки страницы.
    const toTitle = async () => {
      await page.keyboard.press('Escape');
      await page.click('#repeat');
      await page.waitForFunction(() => document.body.classList.contains('home'), { timeout: 120_000 });
    };
    await page.evaluate(() => { window.__samePage = true; });
    for (const [button, rally] of [['chooseSprint', false], ['chooseRally', true]]) {
      await toTitle();
      await choose(button);
      await ready(page);
      const now = await state();
      expect(now.rally === rally, `${button}: режим не сменился`);
      expect(rally ? /^#rally=[0-9A-F]{8}$/.test(now.hash) && now.hash !== HASH : now.hash === '#sprint', `${button}: адрес ${now.hash}`);
      await page.keyboard.down('KeyW');
      await drivenPast(page, 1);
      await page.keyboard.up('KeyW');
      log(`${button}: едет, ${now.hash}`);
    }
    expect(await page.evaluate(() => window.__samePage === true), 'смена режима перезагрузила страницу');
    if (process.env.SMOKE_SCREENSHOT) await page.screenshot({ path: process.env.SMOKE_SCREENSHOT });
  });
