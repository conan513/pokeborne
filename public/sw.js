// Service worker de Pokeborne (pb-v6 — fast local cache-first for heavy static assets)
const V = 'pb-v6';
const ASSET_RE = /\.(glb|gltf|bin|wasm|png|webp|jpe?g|gif|svg|ico|woff2?|ttf|otf|m4a|mp3|ogg|wav)$/i;

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(
    caches.open(V).then((c) => c.addAll(['./', './manifest.webmanifest', './icons/pb-icon-192.png']).catch(() => {}))
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((ks) => Promise.all(ks.filter((k) => k !== V).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const r = e.request;
  if (r.method !== 'GET') return;
  if (r.headers.has('range')) return; // never cache partial 206 video/audio responses

  const u = new URL(r.url);
  if (u.origin !== location.origin || u.pathname.endsWith('/sw.js')) return;

  // Navigation: network first (ETag/304 fast), offline fallback to cached shell
  if (r.mode === 'navigate') {
    e.respondWith(
      fetch(r)
        .then((res) => {
          if (res.ok && res.status === 200) {
            const cp = res.clone();
            caches.open(V).then((c) => c.put('./', cp)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match('./'))
    );
    return;
  }

  // Heavy immutable assets: cache-first! Zero redundant clone/write on repeat loads.
  if (ASSET_RE.test(u.pathname)) {
    e.respondWith(
      caches.open(V).then(async (cache) => {
        const hit = await cache.match(r);
        if (hit) return hit;
        const res = await fetch(r);
        if (res.ok && res.status === 200 && res.type === 'basic') {
          cache.put(r, res.clone()).catch(() => {});
        }
        return res;
      })
    );
    return;
  }

  // Code files (.js, .css, .json) & API calls: let browser HTTP cache (ETag/304 + gzip) handle them directly
});
