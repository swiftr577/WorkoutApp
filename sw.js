// Keeps Repertoire working with no signal. Uses the newest version when online.
const C = 'repertoire-12';
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => c.add('./'))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => /^repertoire-\d+$/.test(n) && n !== C).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  // The camera check's library never changes at these addresses, so keep one copy.
  if (/^https:\/\/(cdn\.jsdelivr\.net\/npm\/@mediapipe\/tasks-vision@0\.10\.14\/|storage\.googleapis\.com\/mediapipe-models\/)/.test(e.request.url)) {
    e.respondWith(caches.open('repertoire-pose').then(async c => (await c.match(e.request.url)) || fetch(e.request).then(r => { if (r.ok && r.type !== 'opaque') c.put(e.request.url, r.clone()); return r; })));
    return;
  }
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(C), saved = (await c.match(e.request, { ignoreSearch: true })) || (await c.match('./'));
    const net = fetch(e.request, { cache: 'no-cache' }).then(async r => {
      const out = new Response(await r.blob(), { status: r.status, headers: { 'content-type': r.headers.get('content-type') || '' } });
      if (r.ok) await c.put(e.request, out.clone());
      return r.ok || !saved ? out : saved;
    });
    e.waitUntil(net.catch(() => {}));
    if (!saved) return net.catch(() => Response.error());
    // Wait 1.5 s for the newest version, then open the saved one. The new one is kept for next time.
    return Promise.race([net.catch(() => saved), new Promise(k => setTimeout(() => k(saved), 1500))]);
  })());
});
