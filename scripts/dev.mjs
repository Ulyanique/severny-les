// Dev-сервер без зависимостей: собирает веб-версию из src/ в памяти и раздаёт на 0.0.0.0:$PORT.
// При изменениях в src/, шаблоне index.html, config/ или самом сборщике — пересборка
// и автоперезагрузка браузера (крошечный поллинг /__dev/version, в production не попадает).
// build.mjs импортируется динамически с cache-busting query, поэтому правки сборщика
// подхватываются без перезапуска. Модули и ассеты также доступны как статика по /src/….
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

// Dev-сборка не пишет в боевую таблицу рекордов: API включается на любом https-адресе,
// то есть и в туннеле/превью. Для работы с таблицей задай RECORDS_API_URL явно.
process.env.RECORDS_API_URL ||= 'off';

let buildWeb = null;
async function loadBuild() {
  const mod = await import('./build.mjs?dev=' + Date.now());
  buildWeb = mod.buildWeb;
}

const PORT = process.env.PORT || 5173;
const RELOAD_SNIPPET = `<script>/*dev-reload*/(()=>{let v=null;setInterval(async()=>{try{const r=await fetch('/__dev/version',{cache:'no-store'});const t=await r.text();if(v===null)v=t;else if(t!==v)location.reload();}catch{}},700);})();</script>`;

let html = null;
let files = new Map();
let version = 0;
let buildError = null;

async function rebuild() {
  try {
    await loadBuild();
    ({ html, files } = buildWeb({ sourcemap: true, offline: false }));
    buildError = null;
    version++;
    console.log(`[dev] собран dist в памяти (${html.length} chars), версия ${version}`);
  } catch (error) {
    buildError = error;
    version++;
    console.error('[dev] ошибка сборки:', error.message);
  }
}
await rebuild();

let timer = null;
function scheduleRebuild() {
  clearTimeout(timer);
  timer = setTimeout(() => { void rebuild(); }, 150);
}
fs.watch('src', { recursive: true }, scheduleRebuild);
fs.watch('index.html', scheduleRebuild);
fs.watch('config', { recursive: true }, scheduleRebuild);
fs.watch('scripts/build.mjs', scheduleRebuild);

const MIME = {
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.mp4': 'audio/mp4',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.bin': 'application/octet-stream',
  '.md': 'text/markdown; charset=utf-8',
};

const server = http.createServer((req, res) => {
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  } catch {
    // Битый %-код в URL не должен ронять сервер.
    res.writeHead(400, { 'content-type': 'text/plain' });
    return res.end('bad request');
  }
  if (pathname === '/__dev/version') {
    res.writeHead(200, { 'content-type': 'text/plain', 'cache-control': 'no-store' });
    return res.end(String(version));
  }
  if (pathname === '/' || pathname === '/index.html' || pathname === '/dist/index.html') {
    if (buildError) {
      res.writeHead(500, { 'content-type': 'text/plain; charset=utf-8' });
      return res.end(`Ошибка сборки:\n${buildError.stack}`);
    }
    const page = html.replace('</body>', RELOAD_SNIPPET + '</body>');
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
    return res.end(page);
  }
  const asset = files.get(pathname.slice(1));
  if (asset) {
    res.writeHead(200, { 'content-type': MIME[path.extname(pathname)] || 'application/octet-stream', 'content-length': asset.data.length, 'cache-control': pathname.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-store' });
    return res.end(asset.data);
  }
  if (pathname.startsWith('/src/') || pathname.startsWith('/config/')) {
    const file = path.normalize('.' + pathname);
    if (!(file.startsWith('src' + path.sep) || file.startsWith('config' + path.sep)) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      res.writeHead(404); return res.end('not found');
    }
    res.writeHead(200, { 'content-type': MIME[path.extname(file)] || 'application/octet-stream' });
    return fs.createReadStream(file).pipe(res);
  }
  if (pathname === '/favicon.ico') { res.writeHead(204); return res.end(); }
  res.writeHead(404, { 'content-type': 'text/plain' });
  res.end('not found');
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`[dev] −34° → http://0.0.0.0:${PORT}/  (src/ открывается по /src/..., конфиг — /config/...)`);
});
