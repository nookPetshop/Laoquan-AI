const CACHE_VERSION = 'laoquant-shell-v2';
const SHELL_ASSETS = [
  './',
  './index.html',
  './manifest.json'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION)
      .then((cache) => cache.addAll(SHELL_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((k) => k !== CACHE_VERSION)
          .map((k) => caches.delete(k))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // ข้อมูล API / Google Sheets / D1: Network-only เพื่อป้องกันแสดงผลรางวัลเก่าให้เข้าใจผิด
  if (
    url.hostname.includes('workers.dev') ||
    url.hostname.includes('docs.google.com') ||
    url.hostname.includes('script.google.com')
  ) {
    event.respondWith(
      fetch(req).catch(() =>
        new Response(
          JSON.stringify({
            error: 'offline',
            offline: true,
            message: 'ขณะนี้ออฟไลน์ ไม่สามารถดึงผลรางวัลล่าสุดได้ กรุณาตรวจสอบอินเทอร์เน็ต'
          }),
          {
            status: 503,
            headers: {
              'Content-Type': 'application/json; charset=utf-8',
              'X-Offline-Fallback': '1'
            }
          }
        )
      )
    );
    return;
  }

  // Shell assets (HTML/manifest): Network-first พร้อม fallback เป็น Cache
  if (url.origin === self.location.origin) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_VERSION).then((cache) => cache.put(req, copy));
          }
          return res;
        })
        .catch(() => caches.match(req).then((cached) => cached || caches.match('./index.html')))
    );
  }
});