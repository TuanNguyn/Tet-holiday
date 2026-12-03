// Service Worker — Thành Phố Ngày Tết
const CACHE = 'thanh-pho-ngay-tet-v15';
const ASSETS = [
  './src/maps/compact-city.js',
  './',
  './index.html',
  './styles/style.css',
  './src/game.js',
  './src/maps/bay-layout.js',
  './src/maps/spawn-park.js',
  './src/vehicles.js',
  './src/maps/geography.js',
  './src/maps/collada-city.js',
  './src/core/engine.js',
  './src/core/motion.js',
  './src/core/software.js',
  './src/world.js',
  './src/skyline.js',
  './src/building-access.js',
  './data/homes.json',
  './data/quests.json',
  './manifest.json'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE).then(cache => cache.addAll(ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  if(event.request.method!=='GET'||new URL(event.request.url).origin!==self.location.origin)return;
  event.respondWith(
    caches.match(event.request).then(cached => {
      if (cached) return cached;
      return fetch(event.request).then(response => {
        if (!response || response.status !== 200 || response.type === 'opaque') return response;
        const clone = response.clone();
        caches.open(CACHE).then(cache => cache.put(event.request, clone));
        return response;
      }).catch(() => cached);
    })
  );
});
