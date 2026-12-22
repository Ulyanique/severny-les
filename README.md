# −34° · Северный лес

Зимнее ралли и спринт от первого лица из салона BMW: бесконечное ралли по сиду,
спринт на 2500 м, физика заноса на снегу, стекло и щётки, зеркала, стереомагнитола
Pioneer со своим плейлистом, запись поездки в MP4, рекорды (локальные и онлайн —
Cloudflare Worker `minus34-records.minus34-rally.workers.dev`), 9 языков интерфейса.

Игра написана на Three.js (r187, WebGL 2), весь контент процедурный или встроенный.

## Быстрый старт

Нужен Node ≥ 18. Зависимости только dev: `three` + `esbuild` для сборки,
`@sparticuz/chromium` + `puppeteer-core` для browser smoke.

```bash
npm install     # dev-зависимости (один раз)
npm run dev     # dev-сервер на http://0.0.0.0:5173 — сборка в памяти + авто-перезагрузка при правках в src/
npm run build   # собрать самодостаточный single-file dist/index.html
npm run check   # проверки: сборка == замороженный оригинал v93, синтаксис, id-разметка/JS/CSS, файлы-сироты
npm run smoke   # браузерный smoke-тест (нужен playwright + chromium, см. scripts/smoke.mjs)
```

`dist/index.html` — один файл на ~9.4 МБ, как раньше: его можно открыть напрямую,
отдать на статический хостинг (для Vercel уже настроен `vercel.json`: build → `dist/`)
или скинуть другу одним файлом. Отдельной загрузки ассетов страница не делает:
звук, флаги стран, PCM-сэмплы и текстуры зашиваются при сборке.

## Структура

```
index.html                  шаблон страницы (разметка, meta, токены %%...%%)
src/
  styles/                   base/*.css — база по компонентам (12 файлов),
                            north/*.css — ночная тема по компонентам (8 файлов),
                            pioneer.css — Shadow DOM плеера
  scripts/
    bootstrap/              touch.js (до бандла), error-handler.js
    locale/                 northLocale: 6 словарей-доменов + логика выбора языка
  assets/
    flags/*.webp            249 флагов стран, по файлу на страну (build генерирует объект)
    sound-loop.mp4          зацикленный звук салона
    audio/*.bin             PCM-сэмплы: волна, щётки, удары, салонный вход
    radio/texture-chunks.json  текстуры магнитолы (14 слоёв)
  game/
    vendor/entry.js         точка входа vendor-бандла: build собирает three@0.187.0
                            через esbuild в three_module_exports (не vendored-копия)
  shaders/                *.glsl: статические сегменты шейдеров — build
                            подставляет их токенами __GLSL_*__ в шаблонные литералы
    data/                   country-names, country-flags (генерируется из ассетов),
                            driver-book, online-board
    drive/01..46 + 28b      тело mountDrive по разделам: конфиг → лес/дорога → физика →
                            салон/стекло → камера → аудио-синтез → цикл и инициализация
    pioneer/                переводы и плеер Pioneer (Shadow DOM)
    shell-dom.js, 99-boot.js
config/
  records-api.json          URL API рекордов (env RECORDS_API_URL переопределяет)

scripts/
  build.mjs                 сборка modules → dist/index.html (+ токены ассетов)
  dev.mjs                   dev-сервер с пересборкой и автоперезагрузкой
  check.mjs                 проверки (см. выше)
  smoke.mjs                 браузерный smoke-тест через playwright (опционально)
  split-original.mjs        одноразовая порезка legacy v93 на эти модули (провенанс)
legacy/                     замороженные single-file снапшоты v42 / v44 / v93 (не редактировать)
docs/
  ANALYSIS.md               анализ проекта и план улучшений
  storage-keys.md           инвентарь ключей localStorage
  modules.md                карта модулей: файл → строки оригинала → назначение
```

## Важная оговорка про чанки `src/game/drive/`

Все файлы `drive/` — последовательные части **одного тела функции `mountDrive`**:
они намеренно делят общее замыкание (состояние машины, режим заезда, настройки,
сцены), поэтому по отдельности не запускаются и правятся с учётом порядка в
`scripts/build.mjs`. Это осознанный первый шаг модульности: файлы на диске разделены
по доменам и редактируемы по отдельности, а сборка возвращает исходный single-file
байт-в-байт. Следующие шаги — превращение чанков в настоящие ES-модули с явным
состоянием — расписаны в [docs/ANALYSIS.md](docs/ANALYSIS.md).

## Проверка перед пушем

```bash
npm run check
```

Зелёный check означает: сборка из модулей идентична оригиналу v93, все скрипты
компилируются, а каждый `id`, который JS ищет в DOM, действительно существует.
Готовый workflow для GitHub Actions лежит в `docs/ci/check.yml` — его нужно
переложить в `.github/workflows/check.yml` (токен, открывающий этот PR, не имеет
права на workflow-файлы).

Браузерный дымовой тест готов (`scripts/smoke.mjs`, job в `docs/ci/check.yml`),
но в песочнице без браузера не прогонялся — он заработает на CI-раннере.
