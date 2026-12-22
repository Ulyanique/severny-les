// Одноразовая порезка исходного v93 (9.4 МБ) на модули в src/.
// Исходник: git show d2c4d1a:minus-34.html > legacy/minus-34-v93-original.html
// (текущий эталон сборки — legacy/minus-34-baseline.html, таблицы строк ниже
// относятся именно к v93 и упадут на assert'ах на любом другом файле).
//
// Границы заданы по номерам строк внутри <script> бандла и скрипта локализации;
// каждая граница проверяется assert'ом по содержимому первой строки чанка,
// поэтому случайный сдвиг оригинального файла упадёт здесь, а не тихо порежет не то.
//
// ВНИМАНИЕ: скрипт воспроизводит раскладку шага 1. Шаг 2 (vendor/ по маркерам,
// assets/flags/*.webp, styles/base|north по компонентам, config/records-api.json)
// сделан поверх вручную; актуальную раскладку смотри в scripts/build.mjs и docs/modules.md.
// Результат: корневой index.html становится шаблоном с токенами %%...%%,
// откуда build.mjs собирает dist/index.html байт-в-байт равный оригиналу
// (проверяет scripts/check.mjs). Запуск после этой порезки не нужен и перезапишет src/.
import fs from 'node:fs';
import path from 'node:path';

const ORIGINAL = 'legacy/minus-34-v93-original.html'; // воссоздать из git, см. шапку
const text = fs.readFileSync(ORIGINAL, 'utf8');

function fail(msg) { throw new Error(msg); }
function write(file, content) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
  console.log(`${file}  ${content.length} chars`);
}
const jsHeader = (desc) => `// @module: ${desc} (первую строку build.mjs срезает; исходник — legacy v93)\n`;
const cssHeader = (desc) => `/* @module: ${desc} (первую строку build.mjs срезает; исходник — legacy v93) */\n`;

// --- Строковый слайсер: строки 1-indexed, с сохранением переводов строк как в оригинале.
function lineStarts(s) {
  const starts = [0];
  for (let i = 0; i < s.length; i++) if (s[i] === '\n') starts.push(i + 1);
  return starts;
}
function sliceLines(s, from, to, expect, label) {
  const starts = lineStarts(s);
  const line = s.slice(starts[from - 1], starts[from] ?? s.length);
  if (expect && !line.includes(expect)) fail(`${label}: строка ${from} должна содержать ${JSON.stringify(expect)}, а содержит ${JSON.stringify(line.slice(0, 120))}`);
  return s.slice(starts[from - 1], to < starts.length ? starts[to] : s.length);
}
function sliceTable(s, label, table) {
  // table: [{file, from, expect, desc}] — конец чанка = начало следующего - 1
  return table.map((chunk, i) => {
    const to = i + 1 < table.length ? table[i + 1].from - 1 : s.split('\n').length - (s.endsWith('\n') ? 1 : 0);
    const body = sliceLines(s, chunk.from, to, chunk.expect, label);
    return { ...chunk, to, body };
  });
}

// --- Сегменты верхнего уровня: 4 скрипта и 2 стиля в <head> (третий <style> в файле —
//     внутри JS-шаблона плеера Pioneer, он достаётся отдельно ниже).
const scripts = [...text.matchAll(/<script>(.*?)<\/script>/gs)];
if (scripts.length !== 4) fail(`ожидалось 4 <script>, найдено ${scripts.length}`);
const headEnd = text.indexOf('</head>');
const headStyles = [...text.slice(0, headEnd).matchAll(/<style>(.*?)<\/style>/gs)];
if (headStyles.length !== 2) fail(`ожидалось 2 <style> в <head>, найдено ${headStyles.length}`);

const [touchScript, localeScript, errorScript, mainScript] = scripts.map((m) => m[1]);
const [baseCss, northCss] = headStyles.map((m) => m[1]);

// --- CSS Pioneer вырезаем из JS-шаблона плеера в отдельный файл — единый источник.
//     В src-варианте плеера на его месте токен __PIONEER_CSS__, build подставляет CSS обратно.
const shadowMatch = mainScript.match(/shadow\.innerHTML = `<style>(.*?)<\/style>/s);
if (!shadowMatch) fail('не найден <style> в шаблоне Pioneer');
const pioneerCss = shadowMatch[1];
if (pioneerCss.includes('`') || pioneerCss.includes('${')) fail('CSS Pioneer содержит ` или ${ — токен-подстановка небезопасна');
write('src/styles/pioneer.css', cssHeader('стили Shadow DOM плеера Pioneer') + pioneerCss);
write('src/styles/base.css', cssHeader('базовые стили игры (head, блок 1)') + baseCss);
write('src/styles/north.css', cssHeader('ночная тема оформления для мыши/клавиатуры (head, блок 2)') + northCss);

// --- Аудио: data-URI декодируем в настоящий бинарный ассет.
const audioMatch = text.match(/src="(data:audio\/mp4;base64,[^"]+)"/);
if (!audioMatch) fail('не найден data-URI аудио');
const audioB64 = audioMatch[1].slice('data:audio/mp4;base64,'.length);
const soundBytes = Buffer.from(audioB64, 'base64');
if (soundBytes.toString('base64') !== audioB64) fail('round-trip base64 аудио не совпал с оригиналом');
fs.writeFileSync('src/assets/sound-loop.mp4', soundBytes);
console.log(`src/assets/sound-loop.mp4  ${soundBytes.length} bytes`);

// --- Bootstrap-скрипты: touch и error-handler — по файлу целиком.
write('src/scripts/bootstrap/touch.js', jsHeader('touch bootstrap: выполняется до парсинга бандла') + touchScript);
write('src/scripts/bootstrap/error-handler.js', jsHeader('глобальный обработчик ошибок загрузки 3D') + errorScript);

// --- Локализация: словари по доменам + логика, границы по строкам внутри script[1].
const localeChunks = sliceTable(localeScript, 'locale', [
  { file: 'src/scripts/locale/00-header.js', from: 1, expect: 'Runs before', desc: 'открытие IIFE northLocale' },
  { file: 'src/scripts/locale/01-menu-text.js', from: 6, expect: 'menuText', desc: 'словарь: меню' },
  { file: 'src/scripts/locale/02-race-text.js', from: 91, expect: 'raceText', desc: 'словарь: заезд' },
  { file: 'src/scripts/locale/03-driver-text.js', from: 193, expect: 'driverText', desc: 'словарь: водитель/рекорды' },
  { file: 'src/scripts/locale/04-pad-text.js', from: 220, expect: 'padText', desc: 'словарь: геймпад' },
  { file: 'src/scripts/locale/05-online-text.js', from: 255, expect: 'onlineText', desc: 'словарь: онлайн-таблица' },
  { file: 'src/scripts/locale/06-phone-text.js', from: 282, expect: 'phoneText', desc: 'словарь: телефонный HUD/туч' },
  { file: 'src/scripts/locale/07-logic.js', from: 347, expect: null, desc: 'логика выбора языка, tr(), форматирование чисел' },
]);
for (const c of localeChunks) write(c.file, jsHeader(c.desc) + c.body);

// --- Встроенный бинарный контент главного бандла вырезается в ассеты и заменяется
//     токенами: 4 PCM-потока atob() (~4.2 МБ base64) и текстуры радио одной строкой
//     (866 КБ). Build подставляет содержимое обратно (см. scripts/build.mjs).
let mainForSlice = mainScript;
const PCM_BLOBS = [
  { token: '__PCM_WAVE__', file: 'src/assets/audio/wave-pcm.bin', near: 'getWavePCM' },
  { token: '__PCM_WIPER__', file: 'src/assets/audio/wiper-pcm.bin', near: 'getWiperPCM' },
  { token: '__PCM_IMPACT__', file: 'src/assets/audio/impact-pcm.bin', near: 'getImpactPCM' },
  { token: '__PCM_CABIN_ENTRY__', file: 'src/assets/audio/cabin-entry-pcm.bin', near: 'entryBuffer' },
];
{
  const blobs = [...mainForSlice.matchAll(/atob\("([^"]{10000,})"\)/g)];
  if (blobs.length !== PCM_BLOBS.length) fail(`ожидалось ${PCM_BLOBS.length} больших atob(), найдено ${blobs.length}`);
  // Идём с конца: замена более поздних блоков не сдвигает индексы более ранних.
  for (let i = blobs.length - 1; i >= 0; i--) {
    const m = blobs[i];
    const spec = PCM_BLOBS[i];
    const before = mainScript.slice(Math.max(0, m.index - 400), m.index);
    if (!before.includes(spec.near)) fail(`PCM-блок ${i}: рядом нет ${spec.near}`);
    const bytes = Buffer.from(m[1], 'base64');
    if (bytes.toString('base64') !== m[1]) fail(`PCM-блок ${spec.token}: base64 round-trip не совпал`);
    fs.mkdirSync(path.dirname(spec.file), { recursive: true });
    fs.writeFileSync(spec.file, bytes);
    console.log(`${spec.file}  ${bytes.length} bytes (токен ${spec.token})`);
    const start = m.index + m[0].indexOf(m[1]);
    mainForSlice = mainForSlice.slice(0, start) + spec.token + mainForSlice.slice(start + m[1].length);
  }
}
{
  const lines = mainForSlice.split('\n');
  const idx = lines.findIndex((l) => l.includes('const chunks = {') && l.length > 100000);
  if (idx < 0) fail('не найден гигантский const chunks текстур радио');
  const line = lines[idx];
  const rhs = line.slice(line.indexOf('{'), line.lastIndexOf('}') + 1);
  JSON.parse(rhs); // ассерт: объект — валидный JSON
  fs.mkdirSync('src/assets/radio', { recursive: true });
  fs.writeFileSync('src/assets/radio/texture-chunks.json', rhs);
  console.log(`src/assets/radio/texture-chunks.json  ${rhs.length} chars (токен __RADIO_TEXTURE_CHUNKS__)`);
  lines[idx] = line.replace(rhs, '__RADIO_TEXTURE_CHUNKS__');
  mainForSlice = lines.join('\n');
}

// --- Главный бандл: vendor Three.js, данные, затем mountDrive одной замыкающей функцией.
//     Границы внутри mountDrive — по декларациям верхнего уровня её тела (4 пробела).
const mainChunks = sliceTable(mainForSlice, 'main', [
  { file: 'src/game/vendor/three.js', from: 1, expect: '(() => {', desc: 'vendor: Three.js r187 + RoundedBoxGeometry (esbuild-бандл)' },
  { file: 'src/game/data/country-names.js', from: 44262, expect: '<stdin>', desc: 'данные: названия стран (en)' },
  { file: 'src/game/data/country-flags.js', from: 44264, expect: '/*!', desc: 'данные: 250 флагов WebP data-URI (flag-icons 7.9.0)' },
  { file: 'src/game/data/driver-book.js', from: 44541, expect: 'driverBook', desc: 'рекорды водителя: localStorage, IIFE' },
  { file: 'src/game/data/online-board.js', from: 44620, expect: 'onlineBoard', desc: 'онлайн-таблица рекордов, IIFE' },
  { file: 'src/game/shell-dom.js', from: 44829, expect: 'initialDOM', desc: 'снапшот исходного DOM до монтирования игры' },
  { file: 'src/game/drive/01-config.js', from: 44830, expect: 'function mountDrive', desc: 'mountDrive: конфиг устройства и качества графики' },
  { file: 'src/game/drive/02-world-shadows.js', from: 44837, expect: 'WORLD_SHADOWS', desc: 'мировые тени: GLSL-атлас и настройка рендера' },
  { file: 'src/game/drive/03-text-bindings.js', from: 45090, expect: 'bindDrivingText', desc: 'привязка переводимых подписок к DOM' },
  { file: 'src/game/drive/04-language-menu.js', from: 45118, expect: 'languageMenu', desc: 'меню выбора языка' },
  { file: 'src/game/drive/05-country-picker.js', from: 45249, expect: 'countryPicker', desc: 'выбор страны водителя с флагами' },
  { file: 'src/game/drive/06-driver-menu.js', from: 45370, expect: 'buildDriverMenu', desc: 'меню водителя и рекордов' },
  { file: 'src/game/drive/07-forest.js', from: 45747, expect: 'buildForest', desc: 'генерация леса вдоль трассы' },
  { file: 'src/game/drive/08-snow-terrain.js', from: 46569, expect: 'snowProfile', desc: 'снежный рельеф: профиль, порошок, ветер' },
  { file: 'src/game/drive/09-road.js', from: 46837, expect: 'buildRoad', desc: 'построение полотна дороги и обочин' },
  { file: 'src/game/drive/10-wheel-cluster.js', from: 47446, expect: 'buildWheel', desc: 'колесо BMW и цифровая приборная панель' },
  { file: 'src/game/drive/11-radio.js', from: 48110, expect: 'buildRadio', desc: 'штатная магнитола в салоне (3D)' },
  { file: 'src/game/drive/12-arms.js', from: 48393, expect: 'buildArms', desc: 'руки водителя на руле (3D)' },
  { file: 'src/game/drive/13-rally-seed.js', from: 48726, expect: 'raceHash', desc: 'режим игры и генерация трассы по сиду ралли' },
  { file: 'src/game/drive/14-lantern-glsl.js', from: 49027, expect: 'lanternWaveStart', desc: 'GLSL фонарей-«волны» на встречной полосе' },
  { file: 'src/game/drive/15-lighting.js', from: 49077, expect: 'const T =', desc: 'освещение: beam map, LOW_BEAM, WORLD_LIGHT, uniforms' },
  { file: 'src/game/drive/16-scene-helpers.js', from: 49335, expect: 'const world', desc: 'сцены world/room и 3D-хелперы piece/group/emitter' },
  { file: 'src/game/drive/17-route-geometry.js', from: 49431, expect: 'allLamps', desc: 'геометрия трассы: повороты, высоты, станции, поляны' },
  { file: 'src/game/drive/18-car-physics.js', from: 49726, expect: 'driveMass', desc: 'физика машины: модель, занос, шаг симуляции stepCar' },
  { file: 'src/game/drive/19-lamp-fixtures.js', from: 50527, expect: 'fixtureNoise', desc: 'расстановка фонарей, проводов и указателей' },
  { file: 'src/game/drive/20-roadside-stream.js', from: 51212, expect: 'updRoad', desc: 'стриминг дороги/леса вокруг машины, шевроны поворотов' },
  { file: 'src/game/drive/21-cabin-finish.js', from: 51586, expect: 'skipDarkCabinLights', desc: 'отделка салона и зеркала заднего вида' },
  { file: 'src/game/drive/22-glass-wipers.js', from: 52267, expect: 'slushLimit', desc: 'стекло: снег/слякоть и решатель щёток' },
  { file: 'src/game/drive/23-glass-passes.js', from: 52756, expect: 'bladeBlurGLSL', desc: 'проходы стекла: blur щёток, вода, плёнка' },
  { file: 'src/game/drive/24-cabin-interior.js', from: 53366, expect: 'cockpitMassCentre', desc: 'интерьер салона целиком: buildInterior' },
  { file: 'src/game/drive/25-sky-pane-meter.js', from: 54683, expect: 'skyDome', desc: 'небо, свет на стекле и экспозамер кадра' },
  { file: 'src/game/drive/26-bonnet-optics.js', from: 54881, expect: 'optics', desc: 'капот, затвор и оптика камеры' },
  { file: 'src/game/drive/27-fx-particles.js', from: 55165, expect: 'FX_SHADER', desc: 'пост-обработка FX и зимние частицы снега' },
  { file: 'src/game/drive/28-lantern-words.js', from: 55632, expect: 'drawLanternLinework', desc: 'слова-фонари вдоль трассы (3D-текст)' },
  { file: 'src/game/drive/28b-lantern-glyphs.js', from: 56142, expect: 'lanternMaskData', desc: 'данные глифов букв для слов-фонарей (маски, base64)' },
  { file: 'src/game/drive/29-lens-renderer.js', from: 56220, expect: 'finishLens', desc: 'линза, рендерер, render targets и размер кадра' },
  { file: 'src/game/drive/30-camera.js', from: 56457, expect: 'bodyOrientation', desc: 'поза камеры водителя и отрисовка кадра' },
  { file: 'src/game/drive/31-audio-synth.js', from: 56659, expect: 'waveCache', desc: 'синтез звука: WAV-слои, двигатель «прямая шестёрка»' },
  { file: 'src/game/drive/32-cabin-audio.js', from: 57250, expect: 'inCarAudio', desc: 'сведение звука салона' },
  { file: 'src/game/drive/33-radio-movie-audio.js', from: 57770, expect: 'radioTimeline', desc: 'таймлайн радио и аудио для киноэкспорта' },
  { file: 'src/game/drive/34-movie-recorder.js', from: 58070, expect: 'rideVideo', desc: 'запись поездки (видео + звук в MP4)' },
  { file: 'src/game/drive/35-menu-glass.js', from: 58372, expect: 'createMenuGlass', desc: 'стеклянный фон меню из живого кадра' },
  { file: 'src/game/drive/36-drive-state-a.js', from: 58530, expect: null, desc: 'состояние заезда (блок): кадры, дистанция, режимы, старт/финиш' },
  { file: 'src/game/drive/37-drive-state-b.js', from: 58685, expect: 'clearKeys', desc: 'состояние заезда: пауза, авария, рестарт, курс' },
  { file: 'src/game/drive/38-seat-lens-ui.js', from: 58856, expect: 'cameraRange', desc: 'UI посадки/линзы/зеркал' },
  { file: 'src/game/drive/39-touch-layout.js', from: 58957, expect: 'makeTouchLayout', desc: 'редактор сенсорного управления' },
  { file: 'src/game/drive/40-pad-input.js', from: 59383, expect: 'deviceToken', desc: 'геймпад: ввод, бинды, меню геймпада' },
  { file: 'src/game/drive/41-simulation-loop.js', from: 59655, expect: 'inputState', desc: 'цикл симуляции: input, driveTick, animate, titleFrame' },
  { file: 'src/game/drive/42-route-start.js', from: 60025, expect: 'leaveTitle', desc: 'старт маршрута и подсказка качества графики' },
  { file: 'src/game/drive/43-desktop-ui.js', from: 60110, expect: 'syncDesktopMenu', desc: 'десктопное меню настроек (setupDesktop)' },
  { file: 'src/game/drive/44-init-state.js', from: 60446, expect: 'const opts', desc: 'инит: состояние mode/car, трекер ввода' },
  { file: 'src/game/drive/45-input-bindings.js', from: 60559, expect: 'const click', desc: 'инит: привязки кнопок и клавиатуры' },
  { file: 'src/game/drive/46-init-run.js', from: 60932, expect: 'shotCar', desc: 'инит: запуск, первый кадр, закрытие mountDrive' },
  { file: 'src/game/pioneer/pioneer-copy.js', from: 60992, expect: 'pioneerCopy', desc: 'переводы плеера Pioneer (9 языков)' },
  { file: 'src/game/pioneer/pioneer-player.js', from: 61059, expect: 'window.pioneer', desc: 'плеер Pioneer в Shadow DOM (окно, плейлист)' },
  { file: 'src/game/99-boot.js', from: 62238, expect: 'mountDrive();', desc: 'бутстрап: mountDrive() и закрытие IIFE' },
]);
for (const c of mainChunks) {
  let body = c.body;
  if (c.file.endsWith('pioneer-player.js')) {
    if (!body.includes(pioneerCss)) fail('pioneer-player: не найден CSS в шаблоне');
    body = body.replace(pioneerCss, '__PIONEER_CSS__');
  }
  write(c.file, jsHeader(c.desc) + body);
}

// --- Корневой шаблон: оригинал с токенами вместо сегментов (разметка остаётся как есть).
function tokenize(segmentMatch, token) {
  const [, content] = segmentMatch;
  const start = segmentMatch.index + segmentMatch[0].indexOf(content);
  return [start, start + content.length, token];
}
const replacements = [
  tokenize(scripts[0], '%%TOUCH_JS%%'),
  tokenize(headStyles[0], '%%STYLE_BASE%%'),
  tokenize(headStyles[1], '%%STYLE_NORTH%%'),
  tokenize(scripts[1], '%%LOCALE_JS%%'),
  [audioMatch.index + 'src="'.length, audioMatch.index + 'src="'.length + audioMatch[1].length, '%%SOUND_DATA_URI%%'],
  tokenize(scripts[2], '%%ERROR_JS%%'),
  tokenize(scripts[3], '%%MAIN_JS%%'),
].sort((a, b) => b[0] - a[0]);
let template = text;
for (const [start, end, token] of replacements) template = template.slice(0, start) + token + template.slice(end);
write('index.html', template);

// --- Карта модулей для людей.
const rows = [
  ...localeChunks.map((c) => `| \`${c.file}\` | ${c.from}–${c.to} | ${c.desc} |`),
  ...mainChunks.map((c) => `| \`${c.file}\` | ${c.from}–${c.to} | ${c.desc} |`),
];
const assetRows = PCM_BLOBS.map((b) => `| \`${b.file}\` | — | PCM-поток для \`atob("${b.token}")\`, build кодирует в base64 |`).join('\n');
fs.writeFileSync('docs/modules.md', `# Карта модулей\n\nСгенерирована \`scripts/split-original.mjs\` из \`legacy/minus-34-baseline.html\`.\nДиапазоны — строки внутри соответствующего <script> оригинала.\nПорядок сборки — в \`scripts/build.mjs\`.\n\n| Файл | Строки оригинала | Что это |\n|---|---|---|\n${rows.join('\n')}\n| \`src/assets/radio/texture-chunks.json\` | — | текстуры-материалы радио (14 слоёв, JSON), токен \`__RADIO_TEXTURE_CHUNKS__\` |\n| \`src/assets/sound-loop.mp4\` | — | зацикленный звук салона (data-URI в разметке) |\n${assetRows}\n`);
console.log('docs/modules.md');
console.log('OK');
