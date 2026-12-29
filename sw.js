const cacheName = 'blockglow-v1';
const files = [
  './','./index.html','./404.html','./icon.svg','./style.css','./fonts/atkinson-next-latin.woff2',
  './src/app.js','./src/clock.js','./src/model.js','./src/en.js','./src/layout.js','./src/icons.js',
  './src/street.js','./vendor/qrcode.mjs'
];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(files)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) if (key.startsWith('blockglow-') && key !== cacheName) await caches.delete(key);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  event.respondWith(caches.open(cacheName).then(async cache => await cache.match(req) || fetch(req)));
});
