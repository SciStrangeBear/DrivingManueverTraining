const CACHE_NAME = 'driving-sim-v13-stages';
const ASSETS_TO_CACHE = [
  './views/index.html',
  './styles/base.css',
  './styles/layout.css',
  './styles/components.css',
  './styles/entry.css?v=6',
  './styles/visual.css?v=13',
  './scripts/main.js?v=13',
  './scripts/modules/car.js',
  './scripts/modules/config.js',
  './scripts/modules/input.js',
  './scripts/modules/level_manager.js',
  './scripts/modules/renderer.js',
  './scripts/modules/ui.js?v=13',
  './scripts/modules/entry.js?v=13',
  './scripts/modules/geometry.js',
  './scripts/modules/clock.js',
  './scripts/modules/VictoryEffect.js',
  './assets/images/car.png',
  './manifest.json',
  './assets/icons/icon-192x192.png',
  './assets/icons/icon-512x512.png',
  './scripts/modules/levels/level1.js',
  './scripts/modules/levels/level2.js',
  './scripts/modules/levels/level3.js',
  './scripts/modules/levels/level4.js',
  './scripts/modules/levels/level5.js'
];

// 安装 Service Worker
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        console.log('Opened cache');
        return cache.addAll(ASSETS_TO_CACHE.map(path => new Request(path, { cache: 'reload' })));
      })
  );
});

// 激活并清理旧缓存
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME) {
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
});

// 拦截网络请求
self.addEventListener('fetch', (event) => {
  event.respondWith(
    caches.match(event.request)
      .then((response) => {
        // 如果命中缓存，直接返回
        if (response) {
          return response;
        }
        // 否则发起网络请求
        return fetch(event.request);
      })
  );
});
