// Service worker de Pokeborne : rend le jeu installable et le garde jouable hors ligne une fois chargé.
// Tout passe par le réseau d'abord (les sons et modèles changent souvent sous le même nom : jamais de vieille version),
// et chaque réponse est gardée en cache pour servir de secours hors ligne.
const V = 'pb-v5';
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open(V).then((c) => c.addAll(['./', './manifest.webmanifest', './icons/pb-icon-192.png']))); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== V).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (r.mode === 'navigate') {
    e.respondWith(fetch(r).then((res) => { const cp = res.clone(); caches.open(V).then((c) => c.put('./', cp)); return res; }).catch(() => caches.match('./')));
    return;
  }
  const cacheable = u.origin === location.origin || /cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com/.test(u.host);
  if (!cacheable || u.pathname.endsWith('/sw.js')) return;
  e.respondWith(fetch(r).then((res) => {
    if (res.ok && (res.type === 'basic' || res.type === 'cors')) { const cp = res.clone(); caches.open(V).then((c) => c.put(r, cp)); }
    return res;
  }).catch(() => caches.match(r)));
});
