// Keeps the page itself available offline. Prices are saved by the page, not here.
const CACHE = 'shell-v1';
const HOME = new URL('./', self.registration.scope).href;

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.add(HOME)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

// The page sends the files it uses; anything else is left over from an older version.
self.addEventListener('message', (e) => {
  if (!Array.isArray(e.data)) return;
  const wanted = new Set([HOME, ...e.data]);
  e.waitUntil(caches.open(CACHE).then(async (c) => {
    const have = new Set((await c.keys()).map((r) => r.url));
    await Promise.all([...wanted].filter((u) => !have.has(u)).map((u) => c.add(u).catch(() => {})));
    await Promise.all([...have].filter((u) => !wanted.has(u)).map((u) => c.delete(u)));
  }));
});

self.addEventListener('fetch', (e) => {
  const { request } = e;
  if (request.method !== 'GET' || !request.url.startsWith(HOME)) return;
  if (request.mode === 'navigate') {
    e.respondWith(fetch(request).then((res) => {
      if (res.ok) {
        const copy = res.clone();
        e.waitUntil(caches.open(CACHE).then((c) => c.put(HOME, copy)));
      }
      return res;
    }).catch(() => caches.match(HOME, { ignoreVary: true })));
    return;
  }
  // Hosts may send "Vary: Origin", which would stop scripts and styles from matching.
  e.respondWith(caches.match(request, { ignoreVary: true }).then((hit) => hit || fetch(request)));
});
