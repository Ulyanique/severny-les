// Service worker веб-версии: игра открывается без интернета. Только в dist/web —
// в однофайловой сборке и на dev-сервере его нет. __OFFLINE__ подставляет build.mjs.
//
// Главное правило: страница всегда берётся из сети, кеш — запасной вариант. Поэтому
// с интернетом игрок не может застрять на старой версии, что бы ни случилось с кешем.
const { pageHash, sounds, assets } = __OFFLINE__;
const CACHE = 'minus34-offline';
const PAGE = new URL('./', self.registration.scope).href;
const absolute = (url) => new URL(url, self.registration.scope).href;
const ASSETS = new Set(assets.map(absolute));
const PAGE_TIMEOUT = 5000;

// Страница кладётся последней и только с ожидаемым содержимым: пока новая версия не скачана
// целиком, в кеше остаётся рабочая старая. Имена ассетов содержат хэш, поэтому версии
// не мешают друг другу и неизменившийся звук заново не качается.
async function install() {
  const cache = await caches.open(CACHE);
  for (const url of sounds.map(absolute)) if (!await cache.match(url)) await cache.add(url);
  const response = await fetch(PAGE, { cache: 'no-cache', integrity: pageHash });
  if (!response.ok) throw Error('page ' + response.status);
  await cache.put(PAGE, response);
}

async function activate() {
  const cache = await caches.open(CACHE);
  for (const { url } of await cache.keys()) if (url !== PAGE && !ASSETS.has(url)) await cache.delete(url);
  await self.clients.claim();
}

const savedPage = async () => (await caches.open(CACHE)).match(PAGE, { ignoreVary: true });

// Сеть; если её нет, сервер сломан или молчит дольше PAGE_TIMEOUT — сохранённая страница.
async function openPage(request) {
  const network = fetch(request);
  network.catch(() => {});
  const slow = new Promise((resolve) => setTimeout(resolve, PAGE_TIMEOUT));
  const response = await Promise.race([network, slow]).catch(() => null);
  if (response && response.status < 500) return response;
  return await savedPage() || response || network;
}

// Содержимое файла с хэшем в имени не меняется: из кеша, а чего там нет — из сети в кеш (флаги).
async function openAsset(event) {
  const cache = await caches.open(CACHE);
  const saved = await cache.match(event.request.url, { ignoreVary: true });
  if (saved) return saved;
  const response = await fetch(event.request);
  if (response.status === 200) event.waitUntil(cache.put(event.request.url, response.clone()).catch(() => {}));
  return response;
}

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(install());
});
self.addEventListener('activate', (event) => event.waitUntil(activate()));
self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || request.headers.has('range')) return;
  const url = new URL(request.url);
  url.search = url.hash = '';
  // Таблица рекордов и всё остальное идут мимо.
  if (request.mode === 'navigate' && (url.href === PAGE || url.href === PAGE + 'index.html')) event.respondWith(openPage(request));
  else if (ASSETS.has(request.url)) event.respondWith(openAsset(event));
});
