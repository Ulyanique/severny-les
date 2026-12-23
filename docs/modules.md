# Карта модулей

Сгенерирована `scripts/split-original.mjs` из исходного v93 (`git show d2c4d1a:minus-34.html`).
Диапазоны — строки внутри соответствующего <script> оригинала.
Порядок сборки — в `scripts/build.mjs`.

| Файл | Строки оригинала | Что это |
|---|---|---|
| `src/scripts/locale/00-header.js` | 1–5 | открытие IIFE northLocale |
| `src/scripts/locale/01-menu-text.js` | 6–90 | словарь: меню |
| `src/scripts/locale/02-race-text.js` | 91–192 | словарь: заезд |
| `src/scripts/locale/03-driver-text.js` | 193–219 | словарь: водитель/рекорды |
| `src/scripts/locale/04-pad-text.js` | 220–254 | словарь: геймпад |
| `src/scripts/locale/05-online-text.js` | 255–281 | словарь: онлайн-таблица |
| `src/scripts/locale/06-phone-text.js` | 282–346 | словарь: телефонный HUD/туч |
| `src/scripts/locale/07-logic.js` | 347–397 | логика выбора языка, tr(), форматирование чисел |
| `src/shaders/*.glsl` | — | 90 файлов: статические сегменты шейдеров, подставляются токенами `__GLSL_*__` (check сверяет пары токен↔файл) |
| `src/modules/forest-placement.mjs` | — | решения раскладки леса: setback/waveStand/keepPlant/place + циклы fillBlock (createForestPlacer); golden `npm test` (scripts/golden-forest.mjs) |
| `src/modules/glass-wipers.mjs` | — | стекло и щётки: снег/слякоть + решатель капель (createGlassWipers); golden `npm test` (scripts/golden-glass.mjs) |
| `src/modules/camera-math.mjs` | — | поза камеры водителя и импакт-позы (createCameraRig); golden `npm test` (scripts/golden-camera.mjs) |
| `src/modules/marker-layout.mjs` | — | раскладка маркеров у поворотов: столбы-ориентиры, сдвиг 1.5м, сайты (createMarkerLayout); golden `npm test` (scripts/golden-layout.mjs) |
| `src/modules/marker-motion.mjs` | — | моушн маркеров-делиниаторов: удар, полёт, ремап, чекпоинты (createMarkerMotion); golden `npm test` (scripts/golden-marker.mjs) |
| `src/modules/lamp-placement.mjs` | — | расстановка фонарей/проводов трассы: хэш-шум, слоты, секции, плотность (createLampPlacement); golden `npm test` (scripts/golden-lamp.mjs) |
| `src/modules/movie-audio.mjs` | — | аудио киноэкспорта: таймлайн радио-куёв + стереомикс музыки (createRadioTimeline/createMovieStereo); golden `npm test` (scripts/golden-movie-audio.mjs) |
| `src/modules/movie-mux.mjs` | — | MP4-муксер киноэкспорта: сборка ftyp/moov из чанков (makeMovieMux); golden `npm test` (scripts/golden-mux.mjs) |
| `src/modules/pole-physics.mjs` | — | физика падения столбов: knock, поза, сэмплирование столкновений (createPolePhysics); golden `npm test` (scripts/golden-pole.mjs) |
| `src/modules/snow-terrain.mjs` | — | снежный профиль и генерация порошка; golden `npm test` (scripts/golden-snow.mjs) |
| `src/modules/rally-seed.mjs` | — | генератор бесконечной трассы по сиду (createRally); golden `npm test` (scripts/golden-rally.mjs) |
| `src/modules/audio-dsp.mjs` | — | аудио-DSP: PCM-декодеры, слои волна/дворники/удар, makeStraightSix; golden `npm test` (scripts/golden-audio.mjs) |
| `src/modules/car-physics.mjs` | — | физика машины (stepCar и подсистемы), ES-модуль; golden-replay `npm test` (scripts/golden-physics.mjs) |
| `src/modules/route-geometry.mjs` | — | геометрия трассы целиком (slope/x/profile/tilt/verges/поляны/ноты/лампы); golden `npm test` (golden-route.mjs + golden-route2.mjs) |
| `src/game/vendor/entry.js` | — | `export * from 'three'` + RoundedBoxGeometry; build собирает esbuild'ом в `three_module_exports` (three@0.187.0 из npm), классы деструктурируются shim'ом в build.mjs |
| `src/game/data/country-names.js` | 44262–44263 | данные: названия стран (en) |
| `src/game/data/country-flags.js` | 44264–44540 | лицензия flag-icons + объект, генерируемый build из `src/assets/flags/*.webp` |
| `src/game/data/driver-book.js` | 44541–44619 | рекорды водителя: localStorage, IIFE |
| `src/game/data/online-board.js` | 44620–44828 | онлайн-таблица рекордов, IIFE |
| `src/game/shell-dom.js` | 44829–44829 | снапшот исходного DOM до монтирования игры |
| `src/game/drive/01-config.js` | 44830–44836 | mountDrive: конфиг устройства и качества графики |
| `src/game/drive/02-world-shadows.js` | 44837–45089 | мировые тени: GLSL-атлас и настройка рендера |
| `src/game/drive/03-text-bindings.js` | 45090–45117 | привязка переводимых подписок к DOM |
| `src/game/drive/04-language-menu.js` | 45118–45248 | меню выбора языка |
| `src/game/drive/05-country-picker.js` | 45249–45369 | выбор страны водителя с флагами |
| `src/game/drive/06-driver-menu.js` | 45370–45746 | меню водителя и рекордов |
| `src/game/drive/07-forest.js` | 45747–46568 | генерация леса вдоль трассы; решения раскладки — `src/modules/forest-placement.mjs`, эмиссия геометрии здесь |
| `src/game/drive/08-snow-terrain.js` | 46569–46836 | снежный рельеф: Three-обёртки; профиль/порошок — `src/modules/snow-terrain.mjs` |
| `src/game/drive/09-road.js` | 46837–47445 | построение полотна дороги и обочин |
| `src/game/drive/10-wheel-cluster.js` | 47446–48109 | колесо BMW и цифровая приборная панель |
| `src/game/drive/11-radio.js` | 48110–48392 | штатная магнитола в салоне (3D) |
| `src/game/drive/12-arms.js` | 48393–48725 | руки водителя на руле (3D) |
| `src/game/drive/13-rally-seed.js` | 48726–49026 | режим/сид из URL + shim `src/modules/rally-seed.mjs` |
| `src/game/drive/14-lantern-glsl.js` | 49027–49076 | GLSL фонарей-«волны» на встречной полосе |
| `src/game/drive/15-lighting.js` | 49077–49334 | освещение: beam map, LOW_BEAM, WORLD_LIGHT, uniforms |
| `src/game/drive/16-scene-helpers.js` | 49335–49430 | сцены world/room и 3D-хелперы piece/group/emitter |
| `src/game/drive/17-route-geometry.js` | 49431–49725 | shim модуля геометрии + `allLamps` (остальное — `src/modules/route-geometry.mjs`) |
| `src/game/drive/18-car-physics.js` | 49726–50526 | shim модуля `src/modules/car-physics.mjs` + регистрация деревьев (trunkBins) |
| `src/game/drive/19-lamp-fixtures.js` | 50527–51211 | расстановка фонарей, проводов и указателей; математика слотов/фиксаций — `src/modules/lamp-placement.mjs`, моушн/раскладка маркеров — `src/modules/marker-motion.mjs` / `marker-layout.mjs` |
| `src/game/drive/20-roadside-stream.js` | 51212–51585 | стриминг дороги/леса вокруг машины, шевроны поворотов; физика падения столбов — `src/modules/pole-physics.mjs` |
| `src/game/drive/21-cabin-finish.js` | 51586–52266 | отделка салона и зеркала заднего вида |
| `src/game/drive/22-glass-wipers.js` | 52267–52755 | стекло: снег/слякоть и решатель щёток; shim модуля `src/modules/glass-wipers.mjs` + обёртки над glassSolver |
| `src/game/drive/23-glass-passes.js` | 52756–53365 | проходы стекла: blur щёток, вода, плёнка |
| `src/game/drive/24-cabin-interior.js` | 53366–54682 | интерьер салона целиком: buildInterior |
| `src/game/drive/25-sky-pane-meter.js` | 54683–54880 | небо, свет на стекле и экспозамер кадра |
| `src/game/drive/26-bonnet-optics.js` | 54881–55164 | капот, затвор и оптика камеры |
| `src/game/drive/27-fx-particles.js` | 55165–55631 | пост-обработка FX и зимние частицы снега |
| `src/game/drive/28-lantern-words.js` | 55632–56141 | слова-фонари вдоль трассы (3D-текст) |
| `src/game/drive/28b-lantern-glyphs.js` | 56142–56219 | switch масок слов-фонарей; данные — `src/assets/lantern-glyphs.json`, build генерирует case-строки |
| `src/game/drive/29-lens-renderer.js` | 56220–56456 | линза, рендерер, render targets и размер кадра |
| `src/game/drive/30-camera.js` | 56457–56658 | поза камеры водителя и отрисовка кадра; математика поз — `src/modules/camera-math.mjs` |
| `src/game/drive/31-audio-synth.js` | 56659–57249 | кэши PCM + driveSoundState; DSP-слои — `src/modules/audio-dsp.mjs` |
| `src/game/drive/32-cabin-audio.js` | 57250–57769 | сведение звука салона |
| `src/game/drive/33-radio-movie-audio.js` | 57770–58069 | shim: таймлайн/стереомикс — `src/modules/movie-audio.mjs`, MP4-муксер — `src/modules/movie-mux.mjs` |
| `src/game/drive/34-movie-recorder.js` | 58070–58371 | запись поездки (видео + звук в MP4) |
| `src/game/drive/35-menu-glass.js` | 58372–58529 | стеклянный фон меню из живого кадра |
| `src/game/drive/36-drive-state-a.js` | 58530–58684 | состояние заезда (блок): кадры, дистанция, режимы, старт/финиш |
| `src/game/drive/37-drive-state-b.js` | 58685–58855 | состояние заезда: пауза, авария, рестарт, курс |
| `src/game/drive/38-seat-lens-ui.js` | 58856–58956 | UI посадки/линзы/зеркал |
| `src/game/drive/39-touch-layout.js` | 58957–59382 | редактор сенсорного управления |
| `src/game/drive/40-pad-input.js` | 59383–59654 | геймпад: ввод, бинды, меню геймпада |
| `src/game/drive/41-simulation-loop.js` | 59655–60024 | цикл симуляции: input, driveTick, animate, titleFrame |
| `src/game/drive/42-route-start.js` | 60025–60109 | старт маршрута и подсказка качества графики |
| `src/game/drive/43-desktop-ui.js` | 60110–60445 | десктопное меню настроек (setupDesktop) |
| `src/game/drive/44-init-state.js` | 60446–60558 | инит: состояние mode/car, трекер ввода |
| `src/game/drive/45-input-bindings.js` | 60559–60931 | инит: привязки кнопок и клавиатуры |
| `src/game/drive/46-init-run.js` | 60932–60991 | инит: запуск, первый кадр, закрытие mountDrive |
| `src/game/pioneer/pioneer-copy.js` | 60992–61058 | плеер Pioneer: код; строки переводов — `src/assets/pioneer-copy-rows.txt` (токен) |
| `src/game/pioneer/pioneer-player.js` | 61059–62237 | плеер Pioneer в Shadow DOM (окно, плейлист) |
| `src/game/99-boot.js` | 62238–62239 | бутстрап: mountDrive() и закрытие IIFE |
| `src/assets/radio/texture-chunks.json` | — | текстуры-материалы радио (14 слоёв, JSON), токен `__RADIO_TEXTURE_CHUNKS__` |
| `src/assets/sound-loop.mp4` | — | зацикленный звук салона (data-URI в разметке) |
| `src/assets/audio/wave-pcm.bin` | — | PCM-поток, токен `__PCM_WAVE__`: base64 в single-file, файл в `assets/` в веб-версии |
| `src/assets/audio/wiper-pcm.bin` | — | PCM-поток, токен `__PCM_WIPER__`: base64 в single-file, файл в `assets/` в веб-версии |
| `src/assets/audio/impact-pcm.bin` | — | PCM-поток, токен `__PCM_IMPACT__`: base64 в single-file, файл в `assets/` в веб-версии |
| `src/assets/audio/cabin-entry-pcm.bin` | — | PCM-поток, токен `__PCM_CABIN_ENTRY__`: base64 в single-file, файл в `assets/` в веб-версии |

## Ассеты и конфиг (шаг 2)

| Файл | Что |
|---|---|
| `src/assets/flags/<CC>.webp` ×249 | флаги стран (flag-icons 7.9.0, 4:3 WebP); build вставляет base64 в объект `countryFlags` по коду страны |
| `src/web/sw.js` | service worker веб-версии; токен `__OFFLINE__`: хэш страницы и список файлов `assets/` |
| `src/assets/lantern-glyphs.json` | маски 36 фраз слов-фонарей (ключ — фраза); build генерирует switch |
| `src/assets/pioneer-copy-rows.txt` | строки переводов Pioneer (9 языков, `|`-разделители); токен `__PIONEER_ROWS__` |
| `config/records-api.json` | `apiBaseUrl` воркера рекордов; токен `__RECORDS_API_URL__` в online-board; env `RECORDS_API_URL` переопределяет |

## Стили по компонентам (шаг 2)

`src/styles/base/`: 01-core, 02-intro, 03-hud, 04-menus-camera, 05-finish-crash-touch,
06-adaptive-lens, 07-audio-panel, 08-seat-speedlens, 09-movie-master, 10-route-scale,
11-handheld, 12-savemix — в исходном порядке, склейка в build.mjs (`BASE_CSS`).

`src/styles/north/`: 01-theme-intro, 02-readouts, 03-mirror-quality, 04-language-text,
05-windshield-records, 06-country, 07-touch-scenes, 08-touch-controls (`NORTH_CSS`).

`src/styles/pioneer.css` — Shadow DOM плеера (токен `__PIONEER_CSS__`).
