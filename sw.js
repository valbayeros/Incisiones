const CACHE = "incisiones-v1";
self.addEventListener("install", e => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET") return;
  if (u.hostname === "cdn.jsdelivr.net") {
    e.respondWith(caches.open(CACHE).then(c => c.match(e.request).then(r => r || fetch(e.request).then(n => {
      if (n.ok) c.put(e.request, n.clone()); return n; }))));
  } else if (u.origin === self.location.origin) {
    e.respondWith(fetch(e.request).then(n => { const k = n.clone();
      if (n.ok) caches.open(CACHE).then(c => c.put(e.request, k)); return n; })
      .catch(() => caches.match(e.request)));
  }
});
