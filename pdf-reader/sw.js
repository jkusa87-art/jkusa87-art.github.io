// PDF Reader by Paker – wersja w przeglądarce. Działa offline po pierwszym otwarciu.
// Pliki z pamięci podawane są od razu, a w tle pobierana jest ich nowa wersja (widoczna przy następnym otwarciu),
// więc nowe wydania docierają do użytkowników bez ręcznej zmiany numeru pamięci.
const CACHE = 'pdf-reader-web-3';
const CORE = ['paker-ads.js', 
  './', 'index.html', 'app.css', 'app.js', 'bridge.js', 'i18n.js', 'signature.js', 'pwa.js', 'manifest.webmanifest',
  'img/logo.svg', 'img/anim.webp', 'locale/locale.json', 'locale/pl.ftl',
  'pdfjs/pdf.min.mjs', 'pdfjs/pdf.worker.min.mjs', 'pdfjs/pdf_viewer.mjs', 'pdfjs/pdf_viewer.css',
  'icons/icon-192.png', 'icons/favicon-32.png',
];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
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
