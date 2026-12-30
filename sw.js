const cacheName = 'blockglow-v4';
const files = [
  './','./index.html','./404.html','./icon.svg','./app.webmanifest','./icon-180.png','./icon-192.png','./icon-512.png','./still.webp','./style.css','./fonts/atkinson-next-latin.woff2',
  './src/app.js','./src/clock.js','./src/model.js','./src/en.js','./src/missing.js','./src/layout.js','./src/icons.js',
  './src/street.js','./src/draft.js','./src/letters.js','./vendor/qrcode.mjs'
];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(files.map(url => new Request(url,{credentials:'omit',cache:'reload'})))).then(() => self.skipWaiting()));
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
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    if (req.mode === 'navigate') {
      const path = new URL(req.url).pathname;
      if (path === '/' || path === '/index.html') return await cache.match('./') || fetch(req);
      try { return await fetch(req); }
      catch {
        const missing = await cache.match('./404.html');
        return new Response(missing.body,{status:404,headers:missing.headers});
      }
    }
    return await cache.match(req) || fetch(req);
  })());
});
