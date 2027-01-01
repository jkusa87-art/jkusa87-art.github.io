// Zrzuty do instrukcji na telewizory VIDAA, z prawdziwych programów, w 14 językach: NODE_PATH=…/playwright CHROME_BIN=… node scripts/ekrany_vidaa.cjs → vidaa/ekrany/<język>-<nazwa>.webp
const fs = require('fs'), path = require('path'), { chromium } = require('playwright'), root = path.join(__dirname, '..'), out = path.join(root, 'vidaa/ekrany'), IPTV = path.join(root, '../iptv-by-paker/shared');
const T = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html; charset=utf-8', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.woff2': 'font/woff2' };
(async () => {
  fs.mkdirSync(out, { recursive: true }); const br = await chromium.launch({ executablePath: process.env.CHROME_BIN || undefined });
  for (const l of 'pl en de fr es it pt nl cs sk uk ru tr zh'.split(' ')) {
    const c = await br.newContext({ viewport: { width: 1280, height: 720 }, locale: l }), p = await c.newPage();
    await c.route(/^https?:/, (r) => { const u = new URL(r.request().url()); let f = path.join(root, decodeURIComponent(u.pathname)); if (f.endsWith('/')) f += 'index.html'; return u.hostname === 'pakersoft.com' && fs.existsSync(f) ? r.fulfill({ body: fs.readFileSync(f), contentType: T[path.extname(f)] || 'text/plain' }) : r.abort(); });
    const p2 = { page: p }, save = async (n) => { const png = (await p2.page.screenshot()).toString('base64'); const q = await c.newPage(); const b = await q.evaluate(async (d) => { const i = new Image(); i.src = 'data:image/png;base64,' + d; await i.decode(); const k = document.createElement('canvas'); k.width = i.width; k.height = i.height; k.getContext('2d').drawImage(i, 0, 0); return k.toDataURL('image/webp', .8).split(',')[1]; }, png); await q.close(); fs.writeFileSync(path.join(out, `${l}-${n}.webp`), Buffer.from(b, 'base64')); };
    await p.addInitScript((x) => { localStorage.setItem('paker-iptv-lang', JSON.stringify(x)); localStorage.setItem('paker-lang', x); localStorage.setItem('paker-iptv-freeEpgAsked', 'true'); }, l);
    await p.goto('https://pakersoft.com/vidaa/'); await p.waitForTimeout(700); await p.locator('a.k').first().focus(); await p.evaluate(() => scrollTo(0, 0)); await save('menu');
    await p.goto('https://pakersoft.com/vidaa/iptv/'); await p.locator('#emptyAdd').click(); await p.locator('#lType [data-t=xt]').click(); await p.evaluate(() => { for (const [k, v] of [['#lSrv', 'https://tv.example.com:8443'], ['#lUser', 'demo'], ['#lPass', 'demo']]) document.querySelector(k).value = v; }); await p.locator('#lType [data-t=xt]').focus(); await p.waitForTimeout(400); await save('xtream');
    { // program na komputerze: ustawienia przekazywania, z przykładowym adresem; pliki z ../iptv-by-paker/shared
      const q = await br.newContext({ viewport: { width: 1280, height: 720 }, locale: l }), w = await q.newPage(); await q.route(/^https?:/, (r) => r.abort());
      await w.addInitScript((x) => { let on = false; const st = () => ({ on, code: '482913', urls: on ? ['http://192.168.1.20:8099/482913'] : [] }); window.paker = new Proxy({ version: () => '2.16.0', platform: () => 'win32', rec: async () => ({ items: [] }), tv: async (o) => { if (o === 'on') on = true; return st(); } }, { get: (t, k) => t[k] || (() => {}) }); localStorage.setItem('paker-iptv-lang', JSON.stringify(x)); localStorage.setItem('paker-lang', x); }, l);
      await w.goto('file://' + path.join(IPTV, 'index.html')); await w.waitForTimeout(600); const t = (k) => w.evaluate((y) => { const d = window.PakerI18n.translator(document.documentElement.lang); return d(y); }, k); // teksty z programu
      for (const k of ['Ustawienia', 'Oglądaj na telewizorze Hisense', 'Przekazuj kanały na telewizor']) { await w.getByText(l === 'pl' ? k : await t(k), { exact: k === 'Ustawienia' }).first().click(); await w.waitForTimeout(350); }
      const was = p2.page; p2.page = w; await save('komputer'); p2.page = was; await q.close();
    }
    await c.close();
  }
  await br.close(); console.log('OK', fs.readdirSync(out).length);
})().catch((e) => { console.error(e); process.exit(1); });
