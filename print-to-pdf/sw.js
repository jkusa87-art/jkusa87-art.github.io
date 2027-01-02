// Print to PDF by Paker – wersja w przeglądarce. Działa offline po pierwszym otwarciu.
// Pliki z pamięci podawane od razu, nowa wersja pobierana w tle (widoczna przy następnym otwarciu).
const CACHE = 'print-to-pdf-web-0.10.24-6641';
const CORE = ['paker-ads.js', './', 'index.html', 'pwa.js', 'paker-theme.js', 'app.css', 'app.js', 'office.js', 'manifest.webmanifest', 'img/logo.png', 'img/anim.webp',
  'lib/pdf-lib.min.js', 'lib/fontkit.umd.min.js', 'icons/icon-192.png', 'icons/favicon-32.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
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
    try { return await net; } catch { if (req.mode === 'navigate') return cache.match('index.html'); throw new Error('offline'); }
  })());
});
