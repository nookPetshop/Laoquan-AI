const CACHE_NAME = 'laoquant-ai-v8';
const ASSETS = ['/', '/index.html', '/manifest.json', '/icons/icon-192.png', '/icons/icon-512.png'];
self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE_NAME).then((c) => c.addAll(ASSETS)));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const rawUrl = (e.notification.data && e.notification.data.url) || '/?from=notify#draw-alert-banner';
  const targetUrl = new URL(rawUrl, self.location.origin).href;
  e.waitUntil((async () => {
    if (clients.openWindow) {
      try {
        const opened = await clients.openWindow(targetUrl);
        if (opened) return opened;
      } catch (err) {}
    }
    const list = await clients.matchAll({ type: 'window', includeUncontrolled: true });
    const client = list.find((c) => c.url && c.url.startsWith(self.location.origin));
    if (client && 'focus' in client) {
      await client.focus();
      client.postMessage({ type: 'FOCUS_DRAW_ALERT' });
    }
  })());
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    fetch(e.request).then((res) => {
      const copy = res.clone();
      if (e.request.url.startsWith(self.location.origin)) {
        caches.open(CACHE_NAME).then((c) => c.put(e.request, copy)).catch(() => {});
      }
      return res;
    }).catch(() => caches.match(e.request))
  );
});
