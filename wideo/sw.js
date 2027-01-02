/* Całe Twoje Wideo i Muzyka: program otwiera się od razu z kopii zapisanej na urządzeniu, a nowszą wersję pobiera w tle – widać ją przy następnym otwarciu.
   Tylko pliki programu: filmy, listy, logowanie (auth.html) i inne adresy idą zwykłą drogą. */
const NAME = 'wideo-1', ROOT = new URL('./', self.location).href, FILE = /\.(?:js|css|png|webp|webmanifest)$/;
const mine = (u) => u.href.startsWith(ROOT) && FILE.test(u.pathname) && !/\/(?:tests\/|sw\.js$)/.test(u.pathname);
let busy = null, last = 0;
/* Komplet plików podmieniamy na końcu, razem ze stroną, więc nigdy nie miesza się stara wersja z nową. */
function refresh() {
  if (busy || Date.now() - last < 3000) return busy || Promise.resolve();
  busy = (async () => {
    const c = await caches.open(NAME), r = await fetch(ROOT, { cache: 'no-cache', redirect: 'error' }); if (!r.ok) throw new Error('HTTP ' + r.status);
    const html = await r.clone().text(), urls = new Set(); if (!html.includes('id="app"')) throw new Error('page');
    for (const m of html.matchAll(/(?:src|href)="([^"]+)"/g)) { const u = new URL(m[1], ROOT); if (mine(u)) urls.add(u.href); }
    // Grafiki używane dynamicznie przez aplikację, także offline.
    for (const f of ['anim.webp', 'muzyka.png']) urls.add(new URL(f, ROOT).href);
    const got = await Promise.all([...urls].map(async (u) => { const x = await fetch(u, { cache: 'no-cache', redirect: 'error' }); if (!x.ok) throw new Error('HTTP ' + x.status); return [u, x]; }));
    await Promise.all(got.map(([u, x]) => c.put(u, x))); await c.put(ROOT, r);
    for (const k of await c.keys()) if (/[?&]v=/.test(k.url) && !urls.has(k.url)) await c.delete(k);
    last = Date.now();
  })().finally(() => { busy = null; });
  return busy;
}
self.addEventListener('install', (e) => e.waitUntil(refresh().then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  const q = e.request, u = new URL(q.url); if (q.method !== 'GET' || u.origin !== self.location.origin) return;
  if (q.mode === 'navigate') {
    if (u.origin + u.pathname !== ROOT && u.origin + u.pathname !== ROOT + 'index.html') return;
    const saved = () => caches.open(NAME).then((c) => c.match(ROOT)), later = new Promise((ok) => setTimeout(ok, 4000)).then(refresh).catch(() => {});
    e.waitUntil(later); // najpierw filmy na ekranie, potem sprawdzanie nowej wersji
    e.respondWith(q.cache === 'default' || q.cache === 'force-cache' ? saved().then((r) => r || fetch(q)) : fetch(q).then((r) => (r.status >= 500 ? Promise.reject(r) : r)).catch((x) => saved().then((r) => r || (x instanceof Response ? x : Response.error()))));
  } else if (mine(u)) e.respondWith(caches.open(NAME).then(async (c) => (await c.match(q.url)) || fetch(q).then((r) => { if (r.ok && r.type === 'basic') e.waitUntil(c.put(q.url, r.clone())); return r; })));
});
