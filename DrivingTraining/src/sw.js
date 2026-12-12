const CACHE_NAME = 'driving-sim-v28-replay-prediction-speed';
const ASSETS_TO_CACHE = [
  './views/index.html',
  './styles/base.css',
  './styles/layout.css',
  './styles/components.css',
  './styles/entry.css?v=6',
  './styles/visual.css?v=28',
  './scripts/main.js?v=28',
  './scripts/modules/recordings.js?v=28',
  './scripts/modules/car.js?v=28',
  './scripts/modules/config.js?v=28',
  './scripts/modules/input.js?v=28',
  './scripts/modules/level_manager.js?v=28',
  './scripts/modules/renderer.js?v=28',
  './scripts/modules/ui.js?v=28',
  './scripts/modules/entry.js?v=28',
  './scripts/modules/geometry.js?v=28',
  './scripts/modules/vision.js?v=28',
  './scripts/modules/map-view.js?v=28',
  './scripts/modules/custom-editor.js?v=28',
  './scripts/modules/levels/custom.js?v=28',
  './scripts/modules/clock.js?v=28',
  './scripts/modules/VictoryEffect.js?v=28',
  './assets/images/car.png',
  './assets/icons/steering-wheel.svg?v=1',
  './manifest.json',
  './assets/answers/index.json',
  './assets/answers/level4.json',
  './assets/icons/icon-192x192.png',
  './assets/icons/icon-512x512.png',
  './scripts/modules/levels/level1.js?v=28',
  './scripts/modules/levels/level2.js?v=28',
  './scripts/modules/levels/level3.js?v=28',
  './scripts/modules/levels/level4.js?v=28',
  './scripts/modules/levels/level5.js?v=28'
];

// 安装 Service Worker
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        console.log('Opened cache');
        return cache.addAll(ASSETS_TO_CACHE.map(path => new Request(path, { cache: 'reload' })));
      })
      .then(() => self.skipWaiting())
  );
});

// 激活并清理旧缓存
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName.startsWith('driving-sim-') && cacheName !== CACHE_NAME) {
            return caches.delete(cacheName);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

// 拦截网络请求
self.addEventListener('fetch', (event) => {
  if(event.request.method !== 'GET' || new URL(event.request.url).origin !== self.location.origin) return;
  const page=event.request.mode === 'navigate';
  event.respondWith(
    caches.open(CACHE_NAME).then(async cache => {
      // HTML must update online; versioned modules are read only from this release.
      if(page || new URL(event.request.url).pathname.includes('/assets/answers/')) {
        try {
          const response=await fetch(event.request,{cache:'no-store'});
          if(!response.ok)throw new Error('Page unavailable');
          await cache.put(event.request,response.clone());
          return response;
        } catch(error) {
          const cached=await cache.match(event.request) || (page ? await cache.match('./views/index.html') : null);
          if(cached)return cached;
          throw error;
        }
      }
      const cached=await cache.match(event.request);
      return cached || fetch(event.request);
    })
  );
});
