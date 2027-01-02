// PDF Editor by Paker – wersja w przeglądarce. Działa offline po pierwszym otwarciu.
// Pliki z pamięci podawane są od razu, a w tle pobierana jest ich nowa wersja (widoczna przy następnym otwarciu).
const CACHE = 'pdf-editor-web-0.22.4-32871';
const CORE = ['paker-ads.js', 
  './', 'index.html', 'app.css', 'app.js', 'compareview.js', 'compare.js', 'toword.js', 'docx.js', 'layout.js', 'pageread.js', 'pdfextra.js', 'tools.js', 'i18n-tools.js', 'recovery.js', 'bridge.js', 'i18n.js', 'i18n-more.js', 'paker-theme.js', 'pdfops.js', 'edit.js', 'editops.js', 'fontfix.js', 'logo-anim.js', 'lib/fontkit.esm.js', 'pwa.js', 'manifest.webmanifest',
  'img/logo.svg', 'lib/pdf-lib.esm.min.js', 'lib/pdfjs/pdf.min.mjs', 'lib/pdfjs/pdf.worker.min.mjs',
  'icons/icon-192.png', 'icons/favicon-32.png',
];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('pdf-editor-web-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  if (/^\/banners?(\.json|\/)/.test(new URL(req.url).pathname)) return; // baner zawsze świeży
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(req, { ignoreSearch: true });
    const net = fetch(req).then(res => { if (res.ok) cache.put(req, res.clone()); return res; });
    if (hit) { e.waitUntil(net.catch(() => {})); return hit; }
    try { return await net; }
    catch { if (req.mode === 'navigate') return cache.match('index.html'); throw new Error('offline'); }
  })());
});
