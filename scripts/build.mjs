// Сборка −34° из модулей src/ в один самодостаточный dist/index.html (как исходный single-file релиз).
//
// - Корневой index.html — шаблон с токенами %%...%% (разметка, meta, порядок скриптов).
// - JS/CSS модули могут начинаться со строки `// @module:` / `/* @module:` — build её срезает.
// - Чанки склеиваются в исходном порядке. Внутри mountDrive все чанки — части одного
//   тела функции (общее замыкание), поэтому по отдельности они не запускаются:
//   порядок в списках ниже — часть контракта. См. docs/ANALYSIS.md.
// - Бинарные ассеты (PCM, радио-текстуры, Pioneer CSS) подставляются по токенам
//   __...__ внутри chunk'ов; звук салона — по токену %%SOUND_DATA_URI%% в шаблоне.
// Итог на неизменённых модулях байт-в-байт равен legacy/minus-34-baseline.html
// (проверка: npm run check).
import fs from 'node:fs';
import * as esbuild from 'esbuild';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const read = (file) => fs.readFileSync(file, 'utf8');

function stripModuleHeader(content, kind) {
  const marker = kind === 'css' ? '/* @module:' : '// @module:';
  if (!content.startsWith(marker)) return content;
  const nl = content.indexOf('\n');
  return nl < 0 ? '' : content.slice(nl + 1);
}

function assembleJs(files) {
  return files.map((file) => {
    const body = stripModuleHeader(read(file), 'js');
    return body.endsWith('\n') || body === '' ? body : body + '\n';
  }).join('');
}

// Порядок главного бандла: сначала vendor и данные верхнего уровня IIFE,
// затем тело mountDrive по чанкам, затем Pioneer и бут.
// Vendor Three.js больше не лежит кусками в репозитории: его генерирует build.mjs
// из npm three@0.187.0 через entry в src/game/vendor/entry.js (см. vendorBundle()).
export const MAIN_CHUNKS = [
  'src/game/data/country-names.js',
  'src/game/data/country-flags.js',
  'src/game/data/driver-book.js',
  'src/game/data/online-board.js',
  'src/game/shell-dom.js',
  'src/game/drive/01-config.js',
  'src/game/drive/02-world-shadows.js',
  'src/game/drive/03-text-bindings.js',
  'src/game/drive/04-language-menu.js',
  'src/game/drive/05-country-picker.js',
  'src/game/drive/06-driver-menu.js',
  'src/game/drive/07-forest.js',
  'src/game/drive/08-snow-terrain.js',
  'src/game/drive/09-road.js',
  'src/game/drive/10-wheel-cluster.js',
  'src/game/drive/11-radio.js',
  'src/game/drive/12-arms.js',
  'src/game/drive/13-rally-seed.js',
  'src/game/drive/14-lantern-glsl.js',
  'src/game/drive/15-lighting.js',
  'src/game/drive/16-scene-helpers.js',
  'src/game/drive/17-route-geometry.js',
  'src/game/drive/18-car-physics.js',
  'src/game/drive/19-lamp-fixtures.js',
  'src/game/drive/20-roadside-stream.js',
  'src/game/drive/21-cabin-finish.js',
  'src/game/drive/22-glass-wipers.js',
  'src/game/drive/23-glass-passes.js',
  'src/game/drive/24-cabin-interior.js',
  'src/game/drive/25-sky-pane-meter.js',
  'src/game/drive/26-bonnet-optics.js',
  'src/game/drive/27-fx-particles.js',
  'src/game/drive/28-lantern-words.js',
  'src/game/drive/28b-lantern-glyphs.js',
  'src/game/drive/29-lens-renderer.js',
  'src/game/drive/30-camera.js',
  'src/game/drive/31-audio-synth.js',
  'src/game/drive/32-cabin-audio.js',
  'src/game/drive/33-radio-movie-audio.js',
  'src/game/drive/34-movie-recorder.js',
  'src/game/drive/35-menu-glass.js',
  'src/game/drive/36-drive-state-a.js',
  'src/game/drive/37-drive-state-b.js',
  'src/game/drive/38-seat-lens-ui.js',
  'src/game/drive/39-touch-layout.js',
  'src/game/drive/40-pad-input.js',
  'src/game/drive/41-simulation-loop.js',
  'src/game/drive/42-route-start.js',
  'src/game/drive/43-desktop-ui.js',
  'src/game/drive/44-init-state.js',
  'src/game/drive/45-input-bindings.js',
  'src/game/drive/46-init-run.js',
  'src/game/pioneer/pioneer-copy.js',
  'src/game/pioneer/pioneer-player.js',
  'src/game/99-boot.js',
];

export const LOCALE_CHUNKS = [
  'src/scripts/locale/00-header.js',
  'src/scripts/locale/01-menu-text.js',
  'src/scripts/locale/02-race-text.js',
  'src/scripts/locale/03-driver-text.js',
  'src/scripts/locale/04-pad-text.js',
  'src/scripts/locale/05-online-text.js',
  'src/scripts/locale/06-phone-text.js',
  'src/scripts/locale/07-logic.js',
];

// Стили главного окна собираются из компонентных файлов по порядку.
// Pioneer CSS остаётся одиночным файлом (он вставляется в Shadow DOM плеера).
export const BASE_CSS = [
  'src/styles/base/01-core.css',
  'src/styles/base/02-intro.css',
  'src/styles/base/03-hud.css',
  'src/styles/base/04-menus-camera.css',
  'src/styles/base/05-finish-crash-touch.css',
  'src/styles/base/06-adaptive-lens.css',
  'src/styles/base/07-audio-panel.css',
  'src/styles/base/08-seat-speedlens.css',
  'src/styles/base/09-movie-master.css',
  'src/styles/base/10-route-scale.css',
  'src/styles/base/11-handheld.css',
  'src/styles/base/12-savemix.css',
];
export const NORTH_CSS = [
  'src/styles/north/01-theme-intro.css',
  'src/styles/north/02-readouts.css',
  'src/styles/north/03-mirror-quality.css',
  'src/styles/north/04-language-text.css',
  'src/styles/north/05-windshield-records.css',
  'src/styles/north/06-country.css',
  'src/styles/north/07-touch-scenes.css',
  'src/styles/north/08-touch-controls.css',
];

export function assembleCss(files) {
  return files.map((file) => {
    const body = stripModuleHeader(read(file), 'css');
    return body.endsWith('\n') || body === '' ? body : body + '\n';
  }).join('');
}

// Веб-сборка: тяжёлые ассеты — отдельными файлами с хэшем содержимого в имени
// (можно кешировать навсегда). files: URL -> { data: Buffer, inline: string }, где inline —
// то, что стоит на этом месте в single-file (check сверяет сборки обратной подстановкой).
// files === null — single-file, всё внутри HTML.
function assetRef(files, file, prefix = '') {
  const data = fs.readFileSync(file);
  const inline = prefix + data.toString('base64');
  if (!files) return inline;
  const { name, ext } = path.parse(file);
  const hash = crypto.createHash('sha256').update(data).digest('hex').slice(0, 10);
  const url = `assets/${name}.${hash}${ext}`;
  files.set(url, { data, inline });
  return url;
}

// Иконки: favicon есть в обеих сборках (в single-file — внутри HTML). PNG для Safari/iOS и
// манифест нужны только сайту: установить на экран «Домой» можно лишь страницу по HTTP.
// PNG рендерит scripts/icons.mjs из src/assets/icons/icon.svg и favicon.svg.
// Имя манифеста постоянное, без хэша: по нему браузер узнаёт установленное приложение.
const ICONS = 'src/assets/icons/';
function faviconTag(files) {
  return `<link rel="icon" type="image/svg+xml" href="${assetRef(files, 'src/assets/icons/favicon.svg', 'data:image/svg+xml;base64,')}">`;
}
function webIconTags(files) {
  const manifest = JSON.parse(read('src/assets/icons/manifest.webmanifest'));
  for (const icon of manifest.icons) icon.src = assetRef(files, ICONS + icon.src);
  files.set('manifest.webmanifest', { data: Buffer.from(JSON.stringify(manifest)), inline: null });
  return [
    `<link rel="icon" type="image/png" sizes="32x32" href="${assetRef(files, 'src/assets/icons/favicon-32.png')}">`,
    `<link rel="apple-touch-icon" href="${assetRef(files, 'src/assets/icons/apple-touch-icon.png')}">`,
    '<link rel="manifest" href="manifest.webmanifest">',
  ].map((tag) => tag + '\n').join('');
}

// Объект countryFlags генерируется из россыпи WebP-файлов: один файл — одна страна,
// порядок записей — по коду страны (как в оригинале).
function countryFlagsEntries(assets) {
  const dir = 'src/assets/flags';
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.webp')).sort();
  if (!files.length) throw new Error('нет файлов флагов в ' + dir);
  return files.map((file, i) => {
    const code = file.slice(0, -'.webp'.length);
    if (!/^[A-Z]{2}$/.test(code)) throw new Error(`файл флага должен называться <CC>.webp, получено ${file}`);
    const src = assetRef(assets, path.join(dir, file), 'data:image/webp;base64,');
    return `    ${code}: "${src}"${i < files.length - 1 ? ',' : ''}`;
  }).join('\n');
}

// Switch масок слов-фонарей генерируется из JSON: ключ — фраза, значение — [ширина, высота, маска].
// Формат выхода повторяет оригинал байт-в-байт: case с \uXXXX-эскейпами, return [w, h, "…"].
function lanternGlyphCases() {
  const data = JSON.parse(read('src/assets/lantern-glyphs.json'));
  const jsKey = (key) => '"' + [...key].map((ch) => {
    const c = ch.codePointAt(0);
    if (ch === '"') return '\\"';
    if (ch === '\\') return '\\\\';
    if (c < 0x80) return ch;
    if (c > 0xffff) throw new Error('глифы: ключ с астральным символом не поддерживается генератором: ' + key);
    return '\\u' + c.toString(16).toUpperCase().padStart(4, '0');
  }).join('') + '"';
  return Object.entries(data).map(([key, [w, h, mask]]) =>
    `        case ${jsKey(key)}:\n          return [${w}, ${h}, "${mask}"];`).join('\n');
}

// Токены внутри chunk'ов главного бандла -> содержимое файлов ассетов.
const BINARY_TOKENS = {
  __PCM_WAVE__: 'src/assets/audio/wave-pcm.bin',
  __PCM_WIPER__: 'src/assets/audio/wiper-pcm.bin',
  __PCM_IMPACT__: 'src/assets/audio/impact-pcm.bin',
  __PCM_CABIN_ENTRY__: 'src/assets/audio/cabin-entry-pcm.bin',
};
const TEXT_TOKENS = {
  __PIONEER_ROWS__: { file: 'src/assets/pioneer-copy-rows.txt' },
  __RADIO_TEXTURE_CHUNKS__: { file: 'src/assets/radio/texture-chunks.json' },
  __PIONEER_CSS__: { file: 'src/styles/pioneer.css', stripHeader: 'css' },
};

// Шейдеры: каждый src/shaders/*.glsl подставляется токеном __GLSL_<BASENAME>__
// внутрь template literal'ов чанков (raw-текст: итоговый бандл неизменен,
// пока содержимое файлов не правили). Один файл = одно вхождение токена.
const SHADER_TOKENS = {};
for (const file of fs.readdirSync('src/shaders').filter((f) => f.endsWith('.glsl')).sort()) {
  const token = '__GLSL_' + file.replace(/\.glsl$/, '').replace(/[^A-Za-z0-9]/g, '_').toUpperCase() + '__';
  SHADER_TOKENS[token] = 'src/shaders/' + file;
}

function substitute(text, token, value, where) {
  const count = text.split(token).length - 1;
  if (count !== 1) throw new Error(`${where}: токен ${token} встречается ${count} раз(а), ожидался 1`);
  return text.split(token).join(value);
}

// Vendor-бандл: esbuild собирает entry.js в IIFE с globalName three_module_exports.
// Игровой код исторически ссылается на классы голыми именами (Vector3, Scene, …) —
// shim деструктурирует все экспорты three в область видимости главного IIFE;
// список экспортов читается из установленного three.module.js при сборке.
function vendorBundle() {
  const result = esbuild.buildSync({
    entryPoints: ['src/game/vendor/entry.js'],
    bundle: true,
    format: 'iife',
    globalName: 'three_module_exports',
    platform: 'browser',
    target: 'es2020',
    write: false,
    logLevel: 'silent',
  });
  const moduleSource = read('node_modules/three/build/three.module.js');
  const exportBlocks = [...moduleSource.matchAll(/export\s*\{([^}]*)\}/g)];
  if (!exportBlocks.length) throw new Error('не найден экспорт в three.module.js');
  const names = exportBlocks[exportBlocks.length - 1][1]
    .split(',').map((s) => s.trim()).filter(Boolean)
    .map((s) => (s.includes(' as ') ? s.split(' as ')[1].trim() : s));
  // RoundedBoxGeometry — аддон, его нет в экспортах three.module.js, но игровой код зовёт его голым именем.
  if (!names.includes('RoundedBoxGeometry')) names.push('RoundedBoxGeometry');
  return result.outputFiles[0].text + `const {${names.join(',')}} = three_module_exports;\n`;
}

// ES-модули из src/modules/: esbuild собирает каждый в IIFE с собственным именем;
// игровой код получает API деструктуризацией фабрики на месте использования
// (см. shim в 17-route-geometry.js). Первый модуль — route-geometry.
function moduleBundle(file, globalName) {
  const result = esbuild.buildSync({
    entryPoints: [file],
    bundle: true,
    format: 'iife',
    globalName,
    platform: 'browser',
    target: 'es2020',
    write: false,
    logLevel: 'silent',
  });
  return result.outputFiles[0].text;
}

// Построчная сборка главного JS с провенансом (для dev-sourcemap): каждая выходная
// строка знает свой исходный файл и строку. Подстановки токенов выполняются по строкам;
// новые строки от ассетов получают провенанс ассета (шейдеры — честные .glsl-строки).
// Итоговая строка при выключенной карте байт-в-байт та же, что при прямой конкатенации.
function trackedMain(assets) {
  const lines = [];   // тексты строк без '\n'
  const prov = [];    // {file|null, line(1-based)} на строку, null = сгенерировано
  let open = false;   // последняя строка не завершена (нет trailing '\n')

  function append(text, file, firstLine = 1) {
    if (!text) return;
    const parts = text.split('\n');
    for (let i = 0; i < parts.length; i++) {
      if (i === 0 && open && lines.length) {
        // Слияние в открытую строку; пустая открытая строка фактически начинается здесь.
        if (lines[lines.length - 1] === '') prov[prov.length - 1] = file ? { file, line: firstLine } : null;
        lines[lines.length - 1] += parts[i];
      } else {
        lines.push(parts[i]);
        prov.push(file ? { file, line: firstLine + i } : null);
      }
    }
    open = true; // последняя строка открыта: следующий append вольёт в неё первую часть
  }

  function subst(token, value, assetFile, assetFirstLine = 1, where) {
    const full = lines.join('\n');
    const count = full.split(token).length - 1;
    if (count !== 1) throw new Error(`${where}: токен ${token} встречается ${count} раз(а), ожидался 1`);
    const pos = full.indexOf(token);
    let lineIdx = 0, acc = 0;
    while (acc + lines[lineIdx].length < pos) { acc += lines[lineIdx].length + 1; lineIdx++; }
    const col = pos - acc;
    const prefix = lines[lineIdx].slice(0, col);
    const suffix = lines[lineIdx].slice(col + token.length);
    const vparts = value.split('\n');
    const newLines = vparts.length === 1
      ? [prefix + vparts[0] + suffix]
      : [prefix + vparts[0], ...vparts.slice(1, -1), vparts[vparts.length - 1] + suffix];
    const newProv = vparts.length === 1
      ? [prov[lineIdx]]
      : [prov[lineIdx], ...vparts.slice(1, -1).map((_, k) => (assetFile ? { file: assetFile, line: assetFirstLine + 1 + k } : null)), assetFile ? { file: assetFile, line: assetFirstLine + vparts.length - 1 } : null];
    lines.splice(lineIdx, 1, ...newLines);
    prov.splice(lineIdx, 1, ...newProv);
  }

  append('(() => {\n', null);
  append(vendorBundle(), null);
  append(moduleBundle('src/modules/route-geometry.mjs', 'route_geometry_module'), null);
  append(moduleBundle('src/modules/car-physics.mjs', 'car_physics_module'), null);
  append(moduleBundle('src/modules/audio-dsp.mjs', 'audio_dsp_module'), null);
  append(moduleBundle('src/modules/rally-seed.mjs', 'rally_seed_module'), null);
  append(moduleBundle('src/modules/snow-terrain.mjs', 'snow_terrain_module'), null);
  append(moduleBundle('src/modules/pole-physics.mjs', 'pole_physics_module'), null);
  append(moduleBundle('src/modules/movie-mux.mjs', 'movie_mux_module'), null);
  append(moduleBundle('src/modules/movie-audio.mjs', 'movie_audio_module'), null);
  append(moduleBundle('src/modules/lamp-placement.mjs', 'lamp_placement_module'), null);
  append(moduleBundle('src/modules/marker-motion.mjs', 'marker_motion_module'), null);
  append(moduleBundle('src/modules/marker-layout.mjs', 'marker_layout_module'), null);
  append(moduleBundle('src/modules/camera-math.mjs', 'camera_math_module'), null);
  append(moduleBundle('src/modules/glass-wipers.mjs', 'glass_wipers_module'), null);
  append(moduleBundle('src/modules/forest-placement.mjs', 'forest_placement_module'), null);
  for (const file of MAIN_CHUNKS) {
    const raw = read(file);
    const stripped = raw.startsWith('// @module:');
    let body = stripModuleHeader(raw, 'js');
    if (body && !body.endsWith('\n')) body += '\n';
    append(body, file, stripped ? 2 : 1);
  }
  for (const [token, file] of Object.entries(BINARY_TOKENS)) {
    subst(token, assetRef(assets, file), null, 1, file);
  }
  for (const [token, file] of Object.entries(SHADER_TOKENS)) {
    subst(token, read(file), file, 1, file);
  }
  for (const [token, spec] of Object.entries(TEXT_TOKENS)) {
    let value = read(spec.file);
    let firstLine = 1;
    if (spec.stripHeader) { value = stripModuleHeader(value, spec.stripHeader); firstLine = 2; }
    subst(token, value, spec.file, firstLine, spec.file);
  }
  subst('__COUNTRY_FLAGS__', countryFlagsEntries(assets), null, 1, 'src/assets/flags/');
  subst('__LANTERN_GLYPHS__', lanternGlyphCases(), null, 1, 'src/assets/lantern-glyphs.json');
  // URL API рекордов: config/records-api.json, переопределяется env RECORDS_API_URL.
  const recordsApi = process.env.RECORDS_API_URL || JSON.parse(read('config/records-api.json')).apiBaseUrl;
  subst('__RECORDS_API_URL__', recordsApi, null, 1, 'config/records-api.json');
  return { lines, prov };
}

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
function vlq(value) {
  let v = value < 0 ? ((-value) << 1) | 1 : value << 1;
  let out = '';
  do {
    let digit = v & 31;
    v >>>= 5;
    if (v > 0) digit |= 32;
    out += B64[digit];
  } while (v > 0);
  return out;
}

// Source map v3: по сегменту на строку (колонка 0 -> начало исходной строки).
// Источники — пути от корня репозитория с префиксом '/': dev-сервер раздаёт src/ и config/ как статику.
function buildSourceMap(prov) {
  const sources = [];
  const sourceIndex = new Map();
  const mappings = [];
  let prevSrc = 0, prevLine = 0;
  for (const p of prov) {
    if (!p) { mappings.push(''); continue; }
    if (!sourceIndex.has(p.file)) { sourceIndex.set(p.file, sources.length); sources.push('/' + p.file); }
    const src = sourceIndex.get(p.file);
    const line0 = p.line - 1;
    mappings.push(vlq(0) + vlq(src - prevSrc) + vlq(line0 - prevLine) + vlq(0));
    prevSrc = src;
    prevLine = line0;
  }
  return { version: 3, sources, names: [], mappings: mappings.join(';') };
}

export function assembleMainJs({ sourcemap = false, files = null } = {}) {
  const { lines, prov } = trackedMain(files);
  let main = lines.join('\n');
  if (sourcemap) {
    const map = buildSourceMap(prov);
    main += '\n//# sourceMappingURL=data:application/json;base64,' + Buffer.from(JSON.stringify(map), 'utf8').toString('base64');
  }
  return main;
}

export function build({ sourcemap = false, files = null, webHead = '' } = {}) {
  let html = read('index.html');
  const values = {
    '%%ICONS%%': webHead + faviconTag(files),
    '%%TOUCH_JS%%': stripModuleHeader(read('src/scripts/bootstrap/touch.js'), 'js'),
    '%%STYLE_BASE%%': assembleCss(BASE_CSS),
    '%%STYLE_NORTH%%': assembleCss(NORTH_CSS),
    '%%LOCALE_JS%%': assembleJs(LOCALE_CHUNKS),
    '%%SOUND_DATA_URI%%': assetRef(files, 'src/assets/sound-loop.mp4', 'data:audio/mp4;base64,'),
    '%%ERROR_JS%%': stripModuleHeader(read('src/scripts/bootstrap/error-handler.js'), 'js'),
    '%%MAIN_JS%%': assembleMainJs({ sourcemap, files }),
  };
  for (const [token, value] of Object.entries(values)) html = substitute(html, token, value, 'index.html');
  if (html.includes('%%')) throw new Error('в сборке остались токены %%...%%');
  return html;
}

// Регистрация service worker — после титула и фоновой докачки звука (событие шлёт 46-init-run.js):
// первую загрузку она не задерживает, а звук попадает в кеш из HTTP-кеша, без второго скачивания.
const OFFLINE_SCRIPT = `<script>navigator.serviceWorker&&addEventListener('minus34-loaded',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}),{once:true})</script>\n`;

// Игра без интернета: sw.js знает хэш страницы, звук качает сразу, флаги — по мере показа.
function serviceWorker(html, files) {
  const assets = [...files.keys()].filter((url) => url.startsWith('assets/'));
  const offline = {
    pageHash: 'sha256-' + crypto.createHash('sha256').update(html).digest('base64'),
    sounds: assets.filter((url) => url.endsWith('.bin')),
    assets,
  };
  return Buffer.from(substitute(read('src/web/sw.js').replace(/^(\/\/.*\n)+/, ''), '__OFFLINE__', JSON.stringify(offline), 'sw.js'));
}

// Веб-сборка: { html, files, webHead }; webHead — теги, которых нет в single-file.
// offline: false — без service worker (dev-сервер: его кеш мешал бы разработке).
export function buildWeb({ sourcemap = false, offline = true } = {}) {
  const files = new Map();
  const webHead = webIconTags(files) + (offline ? OFFLINE_SCRIPT : '');
  const html = build({ sourcemap, files, webHead });
  if (offline) files.set('sw.js', { data: serviceWorker(html, files), inline: null });
  return { html, files, webHead };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain && process.argv.includes('--web')) {
  const { html, files } = buildWeb();
  // Старые хэши не должны копиться и попадать в деплой.
  fs.rmSync('dist/web', { recursive: true, force: true });
  fs.mkdirSync('dist/web/assets', { recursive: true });
  for (const [url, { data }] of files) fs.writeFileSync(path.join('dist/web', url), data);
  fs.writeFileSync('dist/web/index.html', html);
  const total = [...files.values()].reduce((sum, { data }) => sum + data.length, 0);
  console.log(`dist/web/index.html  ${html.length} chars, assets/: ${files.size} файлов, ${total} байт`);
} else if (isMain) {
  const html = build();
  fs.mkdirSync('dist', { recursive: true });
  fs.writeFileSync('dist/index.html', html);
  const sha = crypto.createHash('sha256').update(html).digest('hex').slice(0, 16);
  console.log(`dist/index.html  ${html.length} chars  sha256:${sha}`);
}
