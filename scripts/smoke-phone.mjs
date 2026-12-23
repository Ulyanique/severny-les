// Smoke телефона (эмуляция сенсорного экрана): кнопки целиком на экране, не накрывают друг друга
// и спидометр ни на одном размере; едут от касаний, в том числе двумя пальцами;
// боковые зеркала настраиваются с телефона, а панель помещается на экран;
// слайдер газа из редактора раскладки сохраняется и работает.
// Использование: npm run build && npm run smoke:phone
import { runSmoke } from './smoke-page.mjs';

const phone = (width, height) => ({ width, height, isMobile: true, hasTouch: true, isLandscape: width > height });
const SCREENS = [[568, 320], [667, 375], [844, 390], [932, 430], [390, 844], [320, 568], [1024, 768]];

await runSmoke('smoke-phone', 'раскладка на всех размерах, езда касаниями, зеркала, слайдер газа',
  async ({ open, expect, log, metres, drivenPast }) => {
    const page = await open({
      hash: '#rally=0882B319',
      viewport: phone(...SCREENS[0]),
      storage: { 'minus34.v1.mobile.percent': '50' },
    });
    expect(await page.evaluate(() => document.documentElement.classList.contains('handheld')), 'телефонная раскладка не включилась');

    // Все видимые элементы управления: в пределах экрана, не меньше 40 px,
    // касание по центру и у краёв попадает в сам элемент, а кнопки заезда ещё и не пересекаются
    // (на титуле кнопка языка намеренно лежит поверх двух половин экрана).
    const checkLayout = async (label) => {
      const problems = await page.evaluate(() => {
        const seen = [...document.querySelectorAll('button, a, [role=slider], #speedo')]
          .filter((el) => el.checkVisibility({ visibilityProperty: true, opacityProperty: true }))
          .map((el) => ({ el, name: el.id || el.dataset.key || el.textContent.trim(), box: el.getBoundingClientRect() }))
          .filter(({ box }) => box.width && box.height);
        const found = seen.length < 4 ? ['элементов управления почти нет: ' + seen.length] : [];
        const driving = document.body.classList.contains('drive');
        seen.forEach(({ el, name, box }, i) => {
          if (box.left < -1 || box.top < -1 || box.right > innerWidth + 1 || box.bottom > innerHeight + 1) found.push(name + ' за краем экрана');
          if (name !== 'speedo' && Math.min(box.width, box.height) < 39.5) found.push(`${name} мельче 40 px`);
          if (name !== 'speedo') for (const at of [0.1, 0.5, 0.9]) {
            const hit = document.elementFromPoint(box.left + box.width * at, box.top + box.height / 2);
            // Середину экрана на титуле отдаёт кнопке языка сам дизайн.
            if (!el.contains(hit) && !(!driving && hit?.closest('#languageButton'))) found.push(`${name} закрыт: ${hit?.id || hit?.className || hit?.localName}`);
          }
          if (!driving) return;
          for (const other of seen.slice(i + 1)) {
            const x = Math.min(box.right, other.box.right) - Math.max(box.left, other.box.left);
            const y = Math.min(box.bottom, other.box.bottom) - Math.max(box.top, other.box.top);
            if (x > 1 && y > 1) found.push(`${name} накрывает ${other.name}`);
          }
        });
        return found;
      });
      expect(!problems.length, `${label}: ${problems.join(', ')}`);
    };
    // Свою раскладку игра пересчитывает по resize и ResizeObserver: ждём два кадра, а не время.
    const resize = async (w, h) => {
      await page.setViewport(phone(w, h));
      await page.waitForFunction((width) => innerWidth === width, { timeout: 120_000, polling: 50 }, w);
      await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(done)))));
    };
    const checkScreens = async (label, screens = SCREENS) => {
      for (const [w, h] of screens) {
        await resize(w, h);
        await checkLayout(`${label} ${w}×${h}`);
      }
      await resize(...SCREENS[0]);
      log('раскладка проверена: ' + label);
    };
    const center = (selector) => page.$eval(selector, (el) => {
      const box = el.getBoundingClientRect();
      return [box.x + box.width / 2, box.y + box.height / 2, box.height];
    });
    const pressed = () => page.$$eval('#touch .down, #touch .engaged', (els) => els.map((el) => el.dataset.key).sort().join());

    await checkScreens('титул');
    await page.tap('#chooseRally');
    await page.waitForFunction(() => document.body.classList.contains('drive') && !document.getElementById('hud').hidden,
      { timeout: 300_000, polling: 100 });
    await checkScreens('заезд');
    expect(await metres(page) === 0, 'машина поехала без газа');

    // Газ одним пальцем, руль вторым.
    const [gasX, gasY] = await center('[data-key=KeyW]');
    const [leftX, leftY] = await center('[data-key=KeyA]');
    const gas = await page.touchscreen.touchStart(gasX, gasY);
    await drivenPast(page, 1);
    const left = await page.touchscreen.touchStart(leftX, leftY);
    expect(await pressed() === 'KeyA,KeyW', `два касания: нажаты «${await pressed()}»`);
    await left.end();
    expect(await pressed() === 'KeyW', `руль отпущен: нажаты «${await pressed()}»`);
    await gas.end();
    expect(await pressed() === '', `всё отпущено: нажаты «${await pressed()}»`);
    log(`едет от касаний: ${await metres(page)} м`);
    if (process.env.SMOKE_SCREENSHOT) await page.screenshot({ path: process.env.SMOKE_SCREENSHOT });

    // Слайдер газа из редактора раскладки. Машина уже катится, каждый кадр рисуется заново
    // и без GPU идёт секундами, поэтому экранов здесь два: самый ходовой и самый тесный.
    await page.tap('#options');
    await page.waitForFunction(() => !document.getElementById('pause').hidden, { timeout: 300_000 });

    // Боковые зеркала: пункт меню паузы, панель переведена и видна целиком, значения сохраняются.
    await page.$eval('#openMirrors', (el) => el.scrollIntoView({ block: 'center' }));
    await page.tap('#openMirrors');
    await page.waitForFunction(() => !document.getElementById('mirrorPanel').hidden, { timeout: 300_000 });
    const russian = await page.$eval('#mirrorPanel', (el) => [el, ...el.querySelectorAll('*')]
      .flatMap((x) => [x.title, x.ariaLabel, x.children.length ? '' : x.textContent]).filter((x) => /[а-яё]/i.test(x)));
    expect(!russian.length, 'зеркала не переведены: ' + russian.join(', '));
    for (const [w, h] of [[320, 568], [844, 390], SCREENS[0]]) {
      await resize(w, h);
      const box = await page.$eval('#mirrorPanel', (el) => {
        const { left, top, right, bottom } = el.getBoundingClientRect();
        return { fits: left >= 0 && top >= 0 && right <= innerWidth && bottom <= innerHeight, scroll: el.scrollHeight - el.clientHeight };
      });
      expect(box.fits && box.scroll <= 1, `панель зеркал ${w}×${h}: ${JSON.stringify(box)}`);
    }
    const mirrors = () => page.evaluate(() => ['height', 'size'].map((key) => localStorage.getItem('minus34.v1.mirrors.' + key)).join());
    const defaults = await page.$$eval('#mirrorPanel input', (inputs) => inputs.map((el) => el.defaultValue).join());
    for (const id of ['mirrorHeight', 'mirrorSize']) {
      const box = await page.$eval('#' + id, (el) => { const { x, y, width, height } = el.getBoundingClientRect(); return { x, y, width, height }; });
      await page.touchscreen.tap(box.x + box.width * 0.9, box.y + box.height / 2);
    }
    const chosen = await page.$$eval('#mirrorPanel input', (inputs) => inputs.map((el) => el.value).join());
    expect(chosen !== defaults && await mirrors() === chosen, `зеркала: выбрано ${chosen}, сохранено ${await mirrors()}`);
    await page.tap('#mirrorRight');
    expect(await page.$eval('#mirrorRight', (el) => el.ariaPressed) === 'true', 'вид на правое зеркало не включился');
    await page.tap('#resetMirrors');
    expect(await mirrors() === defaults, 'сброс зеркал не сработал: ' + await mirrors());
    await page.tap('#closeMirrors');
    expect(await page.evaluate(() => !document.getElementById('pause').hidden && document.activeElement.id === 'openMirrors'), 'из зеркал не вернулись в меню паузы');
    log('зеркала: ' + defaults + ' → ' + chosen + ' → сброс');

    await page.$eval('#editTouch', (el) => el.scrollIntoView({ block: 'center' }));
    await page.tap('#editTouch');
    await page.waitForFunction(() => document.getElementById('touchEditor')?.open, { timeout: 300_000 });
    await page.tap('#gasMode');
    await page.tap('#saveTouch');
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('minus34.v1.mobile.touch-layout.1')));
    expect(saved?.gas === true, 'слайдер газа не сохранился');
    await page.$eval('#resume', (el) => el.scrollIntoView({ block: 'center' }));
    await page.tap('#resume');
    await page.waitForFunction(() => document.getElementById('pause').hidden, { timeout: 300_000 });
    await checkScreens('заезд со слайдером', [[844, 390], [320, 568]]);

    const before = await metres(page);
    const [x, y, height] = await center('.touchAxis[data-key=Throttle]');
    const slider = await page.touchscreen.touchStart(x, y);
    await slider.move(x, y - height * 0.45);
    expect(await pressed() === 'Throttle', `слайдер газа не взялся: «${await pressed()}»`);
    await drivenPast(page, before + 1);
    await slider.end();
    expect(await pressed() === '', 'слайдер газа не отпустился');
    log(`слайдер газа: ${before} → ${await metres(page)} м`);
  });
