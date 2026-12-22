// Offline support. Big, unchanging files come from cache; the rest refreshes in the background.
const CACHE = 'pet-measure-2';
const FILES = ['./', 'app.js', 'measure.js', 'guide.js', 'worker.js', 'opencv.js', 'manifest.webmanifest', 'icon.png', 'markers.pdf', 'fonts/thai-400.woff2', 'fonts/thai-600.woff2', 'fonts/latin-400.woff2', 'fonts/latin-600.woff2'];
addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => skipWaiting())));
addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k.startsWith('pet-measure-')).map(k => caches.delete(k)))).then(() => clients.claim())));
addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE), hit = await cache.match(e.request, { ignoreSearch: true });
    if (hit && /opencv\.js|woff2/.test(e.request.url)) return hit;
    const net = fetch(e.request).then(r => { if (r.ok) cache.put(e.request, r.clone()); return r; });
    if (!hit) return net;
    e.waitUntil(net.catch(() => {}));
    return hit;
  })());
});
