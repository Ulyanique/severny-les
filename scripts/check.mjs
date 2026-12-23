// Проверки проекта (npm run check), без зависимостей:
// 1) Сборка из модулей байт-в-байт равна замороженному оригиналу legacy/minus-34-baseline.html.
//    Это главное доказательство, что порезка на модули не изменила поведение игры.
// 2) Все скрипты сборки компилируются (node vm.Script) — синтаксис цел.
// 3) В статичной разметке шаблона нет дублирующихся id.
// 4) Каждый id, который JS запрашивает через get("...")/getElementById/querySelector("#..."),
//    где-то определён: в разметке, в JS-шаблонах (id="...") или присваиванием .id = "...".
//    Динамические id с ${...} исключены.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { build, buildWeb, MAIN_CHUNKS, LOCALE_CHUNKS, BASE_CSS, NORTH_CSS } from './build.mjs';

let failures = 0;
const fail = (msg) => { failures++; console.error('FAIL', msg); };
const ok = (msg) => console.log('ok  ', msg);

const html = build();
const original = fs.readFileSync('legacy/minus-34-baseline.html', 'utf8');
if (html === original) {
  ok(`сборка == legacy/minus-34-baseline.html (${html.length} chars)`);
} else {
  let i = 0;
  while (i < Math.min(html.length, original.length) && html[i] === original[i]) i++;
  fail(`сборка отличается от оригинала с позиции ${i}:\n  сборка: ${JSON.stringify(html.slice(i - 80, i + 160))}\n  оригинал: ${JSON.stringify(original.slice(i - 80, i + 160))}`);
}

// Веб-сборка — та же игра: возвращаем ассеты внутрь и получаем single-file.
const web = buildWeb();
let inlined = web.html.replace(web.webHead, '');
for (const [url, { inline }] of web.files) if (inline !== null) inlined = inlined.split(url).join(inline);
if (inlined !== html) fail('веб-сборка с возвращёнными внутрь ассетами не равна single-file');
else ok(`веб-сборка == single-file: HTML ${web.html.length} chars + ${web.files.size} файлов в assets/`);

// Манифест: иконки есть в сборке, PNG действительно заявленного размера.
const manifest = JSON.parse(web.files.get('manifest.webmanifest').data);
const pngSize = (data) => `${data.readUInt32BE(16)}x${data.readUInt32BE(20)}`;
const badIcons = manifest.icons.filter(({ src, sizes, type }) =>
  !web.files.has(src) || type === 'image/png' && pngSize(web.files.get(src).data) !== sizes);
if (badIcons.length) fail(`манифест: неверные иконки ${JSON.stringify(badIcons)}`);
else ok(`манифест: ${manifest.icons.length} иконки на месте, размеры верны`);

// Service worker: знает ровно эту страницу и все файлы веб-сборки, звук качает заранее.
const worker = web.files.get('sw.js').data.toString();
try {
  new vm.Script(worker);
  const offline = JSON.parse(worker.match(/= (\{"pageHash".*\});/)[1]);
  const hash = 'sha256-' + crypto.createHash('sha256').update(web.html).digest('base64');
  if (offline.pageHash !== hash) fail('sw.js: хэш страницы не совпадает');
  else if (offline.sounds.length !== 4 || offline.assets.some((url) => !web.files.has(url))) fail('sw.js: неверный список файлов');
  else ok(`service worker: страница, ${offline.sounds.length} звука заранее, всего файлов ${offline.assets.length}`);
} catch (e) { fail('sw.js: ' + e.message); }
if (buildWeb({ offline: false }).files.has('sw.js')) fail('sw.js попал в dev-сборку');

// Синтаксис всех скриптов (не выполнение).
const scripts = [...html.matchAll(/<script>(.*?)<\/script>/gs)].map((m) => m[1]);
if (scripts.length !== 4) fail(`ожидалось 4 скрипта в сборке, найдено ${scripts.length}`);
scripts.forEach((code, i) => {
  try { new vm.Script(code); } catch (e) { fail(`скрипт ${i} не компилируется: ${e.message}`); }
});
ok(`скриптов: ${scripts.length}, все компилируются`);

// Дубли id в статичной разметке шаблона.
const template = fs.readFileSync('index.html', 'utf8');
const templateIds = [...template.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
const dupes = templateIds.filter((id, i) => templateIds.indexOf(id) !== i);
if (dupes.length) fail(`дублирующиеся id в index.html: ${[...new Set(dupes)].join(', ')}`);
else ok(`id в разметке: ${templateIds.length}, дублей нет`);

// Сверка запрошенных в JS id с определёнными.
const defined = new Set(templateIds);
for (const m of html.matchAll(/\bid="([^"]+)"/g)) if (!m[1].includes('$')) defined.add(m[1]);
for (const m of html.matchAll(/\.id\s*=\s*["']([^"']+)["']/g)) defined.add(m[1]);
for (const m of html.matchAll(/setAttribute\(["']id["']\s*,\s*["']([^"']+)["']\)/g)) defined.add(m[1]);
const referenced = new Set();
// DOM-хелпер игры — голый get("..."); точечные вызовы (Map.get, URLSearchParams.get,
// headers.get, WebGL-расширения) не в счёт: отсекаем по lookbehind на «.».
for (const m of html.matchAll(/(?<![\w.])get\(["']([^"']+)["']\)/g)) referenced.add(m[1]);
for (const m of html.matchAll(/getElementById\(["']([^"']+)["']\)/g)) referenced.add(m[1]);
for (const m of html.matchAll(/querySelector\(["']#([\w-]+)["']\)/g)) referenced.add(m[1]);
const missing = [...referenced].filter((id) => !defined.has(id)).sort();
if (missing.length) fail(`JS запрашивает неопределённые id (${missing.length}): ${missing.join(', ')}`);
else ok(`все ${referenced.size} запрошенных JS id определены`);

// Файлы-сироты: каждый файл в src/ (кроме россыпи флагов, которую читает генератор)
// обязан быть упомянут в scripts/build.mjs — иначе правки в файле молча не попадают в сборку.
const buildText = fs.readFileSync('scripts/build.mjs', 'utf8');
const srcFiles = fs.readdirSync('src', { recursive: true })
  .filter((f) => fs.statSync('src/' + f).isFile())
  .map((f) => 'src/' + f.split('\\').join('/'));
const manifestIcons = JSON.parse(fs.readFileSync('src/assets/icons/manifest.webmanifest', 'utf8')).icons.map(({ src }) => 'src/assets/icons/' + src);
const orphans = srcFiles.filter((f) => !manifestIcons.includes(f) && !f.startsWith('src/assets/flags/') && !f.startsWith('src/shaders/') && !buildText.includes(f));
if (orphans.length) fail(`файлы в src/, не подключённые к сборке: ${orphans.join(', ')}`);
else ok(`все ${srcFiles.length} файлов в src/ подключены к сборке`);

// Шейдеры: каждый токен __GLSL_* в чанках обязан иметь файл в src/shaders/, и наоборот без сирот.
const shaderFiles = fs.readdirSync('src/shaders').filter((f) => f.endsWith('.glsl'));
const shaderTokens = new Set([...MAIN_CHUNKS.map((f) => fs.readFileSync(f, 'utf8')).join('\n').matchAll(/__GLSL_[A-Z0-9_]+__/g)].map((m) => m[0]));
const expectedTokens = new Set(shaderFiles.map((f) => '__GLSL_' + f.replace(/\.glsl$/, '').replace(/[^A-Za-z0-9]/g, '_').toUpperCase() + '__'));
const danglingTokens = [...shaderTokens].filter((tk) => !expectedTokens.has(tk));
const danglingFiles = [...expectedTokens].filter((tk) => !shaderTokens.has(tk));
if (danglingTokens.length || danglingFiles.length) fail(`шейдеры: токены без файлов (${danglingTokens.join(', ')}), файлы без токенов (${danglingFiles.join(', ')})`);
else ok(`все ${shaderFiles.length} шейдеров подключены токенами`);

// CSS-селекторы по id должны существовать в разметке/JS (ловит опечатки в стилях).
const cssText = [...BASE_CSS, ...NORTH_CSS, 'src/styles/pioneer.css']
  .map((f) => fs.readFileSync(f, 'utf8')).join('\n')
  .replace(/\/\*[\s\S]*?\*\//g, '')
  .replace(/"([^"\\]|\\.)*"|'([^'\\]|\\.)*'/g, '""');
const cssIds = new Set();
for (const m of cssText.matchAll(/(^|[},])\s*([^{}]+)\{/g)) {
  if (m[2].trim().startsWith('@')) continue;
  for (const im of m[2].matchAll(/#([A-Za-z_-][\w-]*)/g)) cssIds.add(im[1]);
}
const cssMissing = [...cssIds].filter((id) => !defined.has(id)).sort();
if (cssMissing.length) fail(`CSS ссылается на неопределённые id (${cssMissing.length}): ${cssMissing.join(', ')}`);
else ok(`все ${cssIds.size} CSS #id-селекторов определены`);

// Инвентарь модулей.
const inventory = (files) => files.map((f) => [f, fs.statSync(f).size]);
const all = [
  ...inventory(MAIN_CHUNKS), ...inventory(LOCALE_CHUNKS),
  ['index.html', Buffer.byteLength(template)],
  ...BASE_CSS.map((f) => [f, fs.statSync(f).size]),
  ...NORTH_CSS.map((f) => [f, fs.statSync(f).size]),
  ['src/assets/flags/*.webp (249 файлов)', fs.readdirSync('src/assets/flags').filter((f) => f.endsWith('.webp')).reduce((s, f) => s + fs.statSync('src/assets/flags/' + f).size, 0)],
  ['src/styles/pioneer.css', fs.statSync('src/styles/pioneer.css').size],
  ['src/scripts/bootstrap/touch.js', fs.statSync('src/scripts/bootstrap/touch.js').size],
  ['src/scripts/bootstrap/error-handler.js', fs.statSync('src/scripts/bootstrap/error-handler.js').size],
  ['src/assets/sound-loop.mp4', fs.statSync('src/assets/sound-loop.mp4').size],
];
const total = all.reduce((s, [, n]) => s + n, 0);
console.log(`\nмодулей в сборке: ${all.length}, суммарно ${total.toLocaleString('ru-RU')} байт (dist/index.html: ${html.length.toLocaleString('ru-RU')})`);
for (const [f, n] of [...all].sort((a, b) => b[1] - a[1]).slice(0, 8)) console.log(`  ${String(n.toLocaleString('ru-RU')).padStart(10)}  ${f}`);

if (failures) { console.error(`\ncheck: ${failures} провал(ов)`); process.exit(1); }
console.log('\ncheck: всё зелёное');
