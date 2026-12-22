// Проверки проекта (npm run check), без зависимостей:
// 1) Сборка из модулей байт-в-байт равна замороженному оригиналу legacy/minus-34-v93-original.html.
//    Это главное доказательство, что порезка на модули не изменила поведение игры.
// 2) Все скрипты сборки компилируются (node vm.Script) — синтаксис цел.
// 3) В статичной разметке шаблона нет дублирующихся id.
// 4) Каждый id, который JS запрашивает через get("...")/getElementById/querySelector("#..."),
//    где-то определён: в разметке, в JS-шаблонах (id="...") или присваиванием .id = "...".
//    Динамические id с ${...} исключены.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { build, MAIN_CHUNKS, LOCALE_CHUNKS, BASE_CSS, NORTH_CSS } from './build.mjs';

let failures = 0;
const fail = (msg) => { failures++; console.error('FAIL', msg); };
const ok = (msg) => console.log('ok  ', msg);

const html = build();
const original = fs.readFileSync('legacy/minus-34-v93-original.html', 'utf8');
if (html === original) {
  ok(`сборка == legacy/minus-34-v93-original.html (${html.length} chars)`);
} else {
  let i = 0;
  while (i < Math.min(html.length, original.length) && html[i] === original[i]) i++;
  fail(`сборка отличается от оригинала с позиции ${i}:\n  сборка: ${JSON.stringify(html.slice(i - 80, i + 160))}\n  оригинал: ${JSON.stringify(original.slice(i - 80, i + 160))}`);
}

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
