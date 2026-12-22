// Dev-сервер без зависимостей: собирает игру из src/ в памяти и раздаёт на 0.0.0.0:$PORT.
// При изменениях в src/ или шаблоне index.html — пересборка и автоперезагрузка браузера
// (крошечный поллинг /__dev/version, в production-сборку не попадает).
// Модули также доступны как статика по /src/... для отладки в браузере.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { build } from './build.mjs';

const PORT = process.env.PORT || 5173;
const RELOAD_SNIPPET = `<script>/*dev-reload*/(()=>{let v=null;setInterval(async()=>{try{const r=await fetch('/__dev/version',{cache:'no-store'});const t=await r.text();if(v===null)v=t;else if(t!==v)location.reload();}catch{}},700);})();</script>`;

let html = null;
let version = 0;
let buildError = null;

function rebuild() {
  try {
    html = build();
    buildError = null;
    version++;
    console.log(`[dev] собран dist в памяти (${html.length} chars), версия ${version}`);
  } catch (error) {
    buildError = error;
    version++;
    console.error('[dev] ошибка сборки:', error.message);
  }
}
rebuild();

let timer = null;
function scheduleRebuild() {
  clearTimeout(timer);
  timer = setTimeout(rebuild, 150);
}
fs.watch('src', { recursive: true }, scheduleRebuild);
fs.watch('index.html', scheduleRebuild);

const MIME = {
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.mp4': 'audio/mp4',
  '.bin': 'application/octet-stream',
  '.md': 'text/markdown; charset=utf-8',
};

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname === '/__dev/version') {
    res.writeHead(200, { 'content-type': 'text/plain', 'cache-control': 'no-store' });
    return res.end(String(version));
  }
  if (url.pathname === '/' || url.pathname === '/index.html' || url.pathname === '/dist/index.html') {
    if (buildError) {
      res.writeHead(500, { 'content-type': 'text/plain; charset=utf-8' });
      return res.end(`Ошибка сборки:\n${buildError.stack}`);
    }
    const page = html.replace('</body>', RELOAD_SNIPPET + '</body>');
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
    return res.end(page);
  }
  if (url.pathname.startsWith('/src/')) {
    const file = path.normalize('.' + decodeURIComponent(url.pathname));
    if (!file.startsWith('src' + path.sep) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      res.writeHead(404); return res.end('not found');
    }
    res.writeHead(200, { 'content-type': MIME[path.extname(file)] || 'application/octet-stream' });
    return fs.createReadStream(file).pipe(res);
  }
  if (url.pathname === '/favicon.ico') { res.writeHead(204); return res.end(); }
  res.writeHead(404, { 'content-type': 'text/plain' });
  res.end('not found');
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`[dev] −34° → http://0.0.0.0:${PORT}/  (src/ открывается по /src/...)`);
});
