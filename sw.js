// Keeps Repertoire working with no signal. Uses the newest version when online.
const C = 'repertoire-11';
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => c.add('./'))); });
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  // The camera check's library never changes at these addresses, so keep one copy.
  if (/^https:\/\/(cdn\.jsdelivr\.net\/npm\/@mediapipe\/tasks-vision@0\.10\.14\/|storage\.googleapis\.com\/mediapipe-models\/)/.test(e.request.url)) {
    e.respondWith(caches.open('repertoire-pose').then(async c => (await c.match(e.request.url)) || fetch(e.request).then(r => { if (r.ok && r.type !== 'opaque') c.put(e.request.url, r.clone()); return r; })));
    return;
  }
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(C);
    try {
      // Read the whole file here, so a slow connection falls back to the saved copy instead of a blank page.
      const r = await fetch(e.request, { signal: AbortSignal.timeout(4000), cache: 'no-cache' });
      const out = new Response(await r.blob(), { status: r.status, headers: { 'content-type': r.headers.get('content-type') || '' } });
      if (r.ok) await c.put(e.request, out.clone());
      return out;
    } catch (err) {
      return (await c.match(e.request, { ignoreSearch: true })) || (await c.match('./')) || Response.error();
    }
  })());
});
