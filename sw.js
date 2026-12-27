// Takes the newest copy when online, and the saved copy when offline or the network is slow.
const CACHE = "grim-vault-v2";
const FILES = ["./","index.html","manifest.webmanifest","icon-180.png","icon-512.png"];
self.addEventListener("install", e => e.waitUntil(caches.open(CACHE)
  .then(c => c.addAll(FILES.map(f => new Request(f, {cache:"reload"})))).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys()
  .then(keys => Promise.all(keys.filter(k => k.startsWith("grim-vault-") && k !== CACHE).map(k => caches.delete(k))))
  .then(() => clients.claim())));
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || !e.request.url.startsWith(self.registration.scope)) return;
  e.respondWith(caches.open(CACHE).then(async c => {
    const net = fetch(e.request.url, {cache:"no-cache"}).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; });
    e.waitUntil(net.catch(() => {}));
    const hit = await c.match(e.request, {ignoreSearch:true});
    if (!hit) return net;
    const slow = new Promise(done => setTimeout(() => done(hit), 3000));
    return Promise.race([net.then(r => r.ok ? r : hit, () => hit), slow]);
  }));
});
