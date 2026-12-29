const CACHE = 'shouzhang-pwa-v1';
const ASSETS = [
  './', './index.html', './manifest.webmanifest',
  './icon-192.png', './icon-512.png', './icon-maskable-512.png', './icon-180.png'
];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(e.request, { ignoreSearch: true });
    const network = fetch(e.request).then(res => {
      if (res && res.ok && new URL(e.request.url).origin === location.origin) {
        cache.put(e.request, res.clone());
      }
      return res;
    }).catch(() => null);
    if (hit) return hit;                       // 缓存优先，网络在后台刷新
    const res = await network;
    if (res) return res;
    if (e.request.mode === 'navigate') {        // 离线时回退到首页
      const fallback = await cache.match('./index.html');
      if (fallback) return fallback;
    }
    return new Response('当前离线', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  })());
});
