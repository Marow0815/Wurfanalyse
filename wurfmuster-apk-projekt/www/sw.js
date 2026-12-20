const V = 'wurfmuster-v1';
const SHELL = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== V).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

const store = (req, res) => {
  if (res && (res.status === 200 || res.type === 'opaque')) {
    const copy = res.clone();
    caches.open(V).then(c => c.put(req, copy)).catch(() => {});
  }
  return res;
};

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const own = new URL(req.url).origin === location.origin;
  if (own) {
    // eigene Dateien: erst Netz (Updates kommen an), sonst Cache
    e.respondWith(fetch(req).then(r => store(req, r)).catch(() => caches.match(req)));
  } else {
    // Modell, WASM, Schriften: einmal laden, danach offline aus dem Cache
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => store(req, r))));
  }
});
