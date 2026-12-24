// Offline support. Every release is one complete set of files under its own name, so parts of two releases never run together.
// CACHE ends in a fingerprint of the files; dev/test.cjs says what it must be. Without a new name nobody gets the update.
const CACHE = 'pet-measure-3-22ad3e43';
const FILES = ['./', 'app.js', 'measure.js', 'guide.js', 'work.js', 'worker.js', 'opencv.js', 'manifest.webmanifest', 'icon.png', 'markers.pdf', 'fonts/thai-400.woff2', 'fonts/thai-600.woff2', 'fonts/latin-400.woff2', 'fonts/latin-600.woff2'];
addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(`${f}?${CACHE}`, { cache: 'reload' })))))); // the query gets past copies kept along the way
// A new release waits until every window of the app is closed, or until its button is pressed with only that window open.
addEventListener('message', e => e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(all => (all.filter(c => c.url.startsWith(registration.scope)).length > 1 ? e.source.postMessage('busy') : skipWaiting()))));
addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k.startsWith('pet-measure-')).map(k => caches.delete(k)))).then(() => clients.claim())));
// Android's share menu posts pictures here (share_target in the manifest). They wait in a cache of their own for the start page to ask whose they are.
async function keepSent(request) {
  const box = await caches.open('sent-photos'), files = (await request.formData()).getAll('photo'); let i = 0; for (const f of files.slice(0, 2)) await box.put(`./sent/${Date.now()}-${i++}`, new Response(f, { headers: { 'content-type': f.type } }));
  return Response.redirect('./', 303);
}
addEventListener('fetch', e => {
  if (e.request.method === 'POST' && new URL(e.request.url).href === registration.scope + 'share') return e.respondWith(keepSent(e.request));
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(c => c.match(e.request, { ignoreSearch: true })).then(hit => hit || fetch(e.request)));
});
