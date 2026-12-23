# AGENTS.md — инструкции для ИИ-агентов и разработчиков

**−34° · Северный лес** — зимнее ралли/спринт из салона BMW на Three.js (WebGL 2).
Игра собирается из модулей `src/` в один самодостаточный `dist/index.html`.
Подробный анализ и план улучшений — в [docs/ANALYSIS.md](docs/ANALYSIS.md),
карта модулей — в [docs/modules.md](docs/modules.md).

## Команды

```bash
npm run dev        # dev-сервер 0.0.0.0:5173, пересборка по вотчеру, авто-reload, инлайн-sourcemap главного JS
npm run build      # сборка dist/index.html из src/ (нужны devDeps: three, esbuild)
npm run build:web  # dist/web/: index.html + assets/ с хэшами (Vercel и dev-сервер)
npm run check      # проверки: сборка == эталон legacy/, синтаксис, id, CSS-селекторы, файлы-сироты
npm run smoke      # браузерный smoke-тест титула (Sparticuz или playwright, см. ниже)
npm run smoke:drive    # заезд + потеря/возврат WebGL-контекста (на 2 ядрах ~6 минут)
npm run smoke:storage  # миграция localStorage
npm run smoke:web      # веб-версия по HTTP (после build:web)
npm run smoke:offline  # игра без интернета и обновление версии (после build:web, ~12 минут)
npm run smoke:rally    # ралли и смена режима (10–15 минут, как и два следующих)
npm run smoke:phone    # телефон: раскладка и касания
npm run smoke:movie    # запись MP4; AAC в Chromium для тестов нет, звуковой кодер подменён
npm test           # golden-тесты ES-модулей: геометрия ×2 + физика + аудио + ралли + снег + столбы + muxer + киноаудио + лампы + маркеры ×2 + камера + стекло + лес (scripts/golden-*.mjs)
npm run format     # prettier для CSS в src/styles/ (меняет байты сборки — обновить эталон)
```

## Headless-браузер: Chromium от Sparticuz

В песочницах/CI без системного Chrome и без доступа к CDN браузер качать нельзя.
Используем **`@sparticuz/chromium` + `puppeteer-core`** (devDependencies):
все библиотеки уже в пакете (бинарник лежит в node_modules, `chromium.executablePath()`
распаковывает его в `/tmp` при запуске), установка — обычный `npm install` с registry.

```js
import chromium from '@sparticuz/chromium';
import puppeteer from 'puppeteer-core';

const browser = await puppeteer.launch({
  args: [...chromium.args, '--enable-unsafe-swiftshader'], // WebGL2 на SwiftShader
  executablePath: await chromium.executablePath(),
  headless: 'shell',
});
```

`scripts/smoke.mjs` уже умеет этот путь (и fallback на playwright, если установлен).
Скриншот титульного кадра: `SMOKE_SCREENSHOT=dist/smoke.png npm run smoke` —
открывайте картинку и проверяйте глазами, что сцена отрисована.

## Архитектура и правила, которые нельзя ломать

- `index.html` — шаблон с токенами `%%...%%`; `scripts/build.mjs` подставляет стили,
  bootstrap-скрипты, локализацию, ассеты (mp4, PCM, флаги, глифы, строки Pioneer)
  и главный бандл. Порядок чанков в `MAIN_CHUNKS` — контракт.
- Чанки `src/game/drive/*` — части **одного тела функции `mountDrive`** (общее
  замыкание). По отдельности не запускаются; чистые домены (геометрия трассы)
  выносятся в настоящие ES-модули в `src/game/<домен>/*.mjs` и подключаются
  импортом в точке сборки, а чанк в бандле при этом урезается.
- Токены `__...__` внутри чанков build заменяет содержимым ассетов/конфига
  (PCM, радио-текстуры, Pioneer CSS/строки, флаги, глифы, URL API рекордов).
  Новый бинарный контент — всегда файлом в `src/assets/`, не строкой base64 в коде.
- **Две сборки из одного кода.** PCM-токены и флаги — base64 в single-file и URL
  `assets/<имя>.<хэш>` в веб-версии; `check` доказывает их равенство обратной
  подстановкой. PCM доступен только асинхронно (`get*PCM()` возвращают Promise и могут
  упасть): без слоёв ударов и щёток звук обязан работать, повтор — в `reset()`.
- Иконки: мастера `src/assets/icons/icon.svg` и `favicon.svg`, PNG рендерит
  `npm run icons` и они хранятся в git. Манифест и PNG попадают только в веб-версию;
  `display` должен оставаться `standalone` — по нему `touch.js` узнаёт режим приложения.
- Service worker (`src/web/sw.js`) есть только в `build:web`: страница всегда сначала из сети,
  кеш — запасной; новая версия заменяет сохранённую только целиком и с верным хэшем.
  Это защита от «застрявшей» старой версии, не менять на cache-first. Хостинг не должен
  дописывать что-либо в `index.html`: хэш не сойдётся, и офлайн не обновится.
  Dev-сервер собирает с `offline: false`.
- `config/records-api.json` — URL API рекордов (Cloudflare Worker);
  env `RECORDS_API_URL` переопределяет при сборке. `npm run dev` по умолчанию
  собирает с `off`: тестовые заезды не должны попадать в боевую таблицу.
- Потеря WebGL-контекста (`45-input-bindings.js`): пауза + заморозка `animate`.
  Кто кеширует нарисованное в render target между кадрами, обязан сбрасывать кеш
  по `webglcontextrestored` (пример — тайлы теней в `02-world-shadows.js`).
- **Эталон сборки**: `legacy/minus-34-baseline.html` — текущий принятый байт-в-байт
  эталон, `npm run check` требует равенства с ним. Содержательная правка игры
  эталон сдвигает: прогнать smoke + check, затем осознанно обновить эталон
  (`cp dist/index.html legacy/minus-34-baseline.html`) отдельным коммитом.
  Исходный v93: `git show d2c4d1a:minus-34.html`.
- `legacy/` (v42/v44 снапшоты) и `src/game/vendor/` (генерируется из npm three)
  руками не редактировать.
- Перед пушем: `npm run check && npm test && npm run smoke` — все зелёные; если трогали
  цикл, рендер или ввод — ещё `npm run smoke:drive`, хранилище — `npm run smoke:storage`,
  звук или загрузку ассетов — `npm run build:web && npm run smoke:web`,
  `sw.js` — `npm run build:web && npm run smoke:offline`,
  ралли — `smoke:rally`, сенсор и вёрстку — `smoke:phone`, запись — `smoke:movie`.
