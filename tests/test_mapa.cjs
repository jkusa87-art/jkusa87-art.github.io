'use strict';
/* Własna mapa (wspolne/paker-mapa.js) w prawdziwym Chromium: położenie, kafelki, mysz, palce, klawiatura. Opcjonalnie LEAFLET=<leaflet.js> porównuje położenie z dawną biblioteką.
   NODE_PATH=…/node_modules CHROME_BIN=… node tests/test_mapa.cjs */
const assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), { chromium } = require('playwright-core');
const W = path.join(__dirname, '..', 'wspolne'), js = fs.readFileSync(path.join(W, 'paker-mapa.js'), 'utf8'), css = fs.readFileSync(path.join(W, 'paker-mapa.css'), 'utf8'), stara = process.env.LEAFLET ? fs.readFileSync(process.env.LEAFLET, 'utf8') : '';
const kafelek = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME_BIN || undefined }), bledy = [], prosby = []; let siec = true;
  async function strona(opcje) {
    const c = await b.newContext(Object.assign({ viewport: { width: 900, height: 600 } }, opcje)), p = await c.newPage(); p.on('pageerror', (e) => bledy.push(e.stack));
    await p.route('**/*', (r) => { const u = r.request().url(); if (!/\/k\//.test(u)) return r.fulfill({ contentType: 'text/html', body: '<!DOCTYPE html><body style="margin:0"><div id="m" style="width:800px;height:500px"></div><div id="l" style="width:800px;height:500px"></div>' }); prosby.push(u.split('/k/')[1]); return siec ? r.fulfill({ contentType: 'image/png', body: kafelek }) : r.abort(); });
    await p.goto('http://mapa.test/'); await p.addStyleTag({ content: css }); await p.addScriptTag({ content: js }); if (stara) await p.addScriptTag({ content: stara });
    await p.evaluate(() => { window.ruchy = 0; window.klik = []; window.m = PakerMapa(document.getElementById('m'), { srodek: [52, 19], przybl: 5, min: 2, max: 12, napisy: ['Powiększ', 'Pomniejsz'] }); m.podklad([{ adres: 'http://mapa.test/k/{z}/{x}/{y}', podpis: '© Test', odnosnik: 'https://example.com/' }]); m.po('ruch', () => ruchy++); m.kropka([52, 19], { napis: 'Środek <b>', klik: () => klik.push('s') }); m.kropka([-17, 179.5], {}); });
    await p.waitForTimeout(300); return p;
  }
  const stan = (p) => p.evaluate(() => ({ z: m.przybl(), g: m.granice(), r: ruchy, pusto: [...document.querySelectorAll('#m .pm-pietro')].length, nie: [...document.querySelectorAll('#m .pm-pietro img:not(.pm-jest)')].length }));
  const blisko = (a, c, d, n) => assert(Math.abs(a - c) <= d, `${n}: ${a} zamiast ${c}`);
  const pokrycie = (p) => p.evaluate(() => { const r = document.getElementById('m').getBoundingClientRect(), t = [...document.querySelectorAll('#m .pm-pietro img')].map((e) => e.getBoundingClientRect()); let brak = 0; for (let x = 5; x < r.width; x += 50) for (let y = 5; y < r.height; y += 50) if (!t.some((q) => r.left + x >= q.left && r.left + x < q.right && r.top + y >= q.top && r.top + y < q.bottom)) brak++; return brak; });

  let p = await strona(), s = await stan(p);
  // położenie: 512 kafelków po 16 w świecie na 5. poziomie, wzory sprawdzone ze znanymi kafelkami OpenStreetMap
  assert.equal(s.z, 5); blisko(s.g.srodek[0], 52, 1e-6, 'szerokość'); blisko(s.g.srodek[1], 19, 1e-6, 'długość'); assert(prosby.includes('5/17/10')); assert.equal(await pokrycie(p), 0); assert.equal(s.nie, 0);
  assert(prosby.every((x) => { const [z, a, c] = x.split('/').map(Number); return a >= 0 && c >= 0 && a < 2 ** z && c < 2 ** z; }), 'kafelki poza mapą'); blisko(await p.evaluate(() => PakerMapa.odleglosc([52.2297, 21.0122], [50.0647, 19.945])), 252000, 1500, 'Warszawa–Kraków');
  if (stara) { // ta sama siatka punktów i widoków w obu mapach
    const r = await p.evaluate(() => { const L = window.L, l = L.map('l', { minZoom: 2, maxZoom: 12, zoomAnimation: false }).setView([52, 19], 5), zle = []; let n = 0, n2 = 0;
      for (const [c, z] of [[[52, 19], 5], [[0, 0], 2], [[-33.9, 151.2], 9], [[64, -21], 7], [[35, 139], 12], [[10, 170], 4]]) {
        l.setView(c, z, { animate: false }); m.ustaw(c, z); const A = l.getBounds(), B = m.granice(), t = 1e-3 * 360 / 2 ** z * 4;
        for (const [x, y] of [[A.getNorth(), B.polnoc], [A.getSouth(), B.poludnie], [A.getWest(), B.zachod], [A.getEast(), B.wschod]]) { n++; if (Math.abs(x - y) > t) zle.push(['granice', c, z, x, y]); }
        for (let i = 0; i < 200; i++) { const g = [c[0] + (i % 20 - 10) * 20 / 2 ** z, c[1] + (Math.floor(i / 20) - 5) * 30 / 2 ** z], a = l.latLngToContainerPoint(g), q = m.punkt(g); n2++; if (Math.abs(a.x - q.x) > 1 || Math.abs(a.y - q.y) > 1) zle.push(['punkt', g, z, a.x, a.y, q.x, q.y]); const d = l.distance(c, g); if (Math.abs(d - m.odleglosc(c, g)) > d * 1e-6 + 0.01) zle.push(['odleglosc', g]); }
      }
      for (const pts of [[[52, 19], [50, 20]], [[54.3, 18.6], [49.2, 22], [51, 15]], [[40, -74], [48.8, 2.3]], [[52, 19], [52.0001, 19.0001]]]) { l.fitBounds(pts, { padding: [30, 30], maxZoom: 11, animate: false }); m.dopasuj(pts, 30, 11); n++; const a = l.getCenter(), c = m.granice().srodek; if (l.getZoom() !== m.przybl() || Math.abs(a.lat - c[0]) > 400 / 2 ** m.przybl() / 50 || Math.abs(a.lng - c[1]) > 400 / 2 ** m.przybl() / 50) zle.push(['dopasuj', l.getZoom(), m.przybl(), a, c]); }
      return { zle, n, n2 }; }); assert.deepEqual(r.zle, []); console.log('Zgodność z dawną mapą:', r.n, 'widoków,', r.n2, 'punktów'); await p.evaluate(() => m.ustaw([52, 19], 5));
  }
  // dymek i kliknięcie kropki, treść jako tekst
  await p.mouse.move(400, 250); await p.waitForTimeout(80); assert.equal(await p.locator('.pm-dymek').innerText(), 'Środek <b>'); await p.mouse.click(400, 250); assert.deepEqual(await p.evaluate(() => klik), ['s']);
  // przeciąganie: mapa idzie za kursorem, kropka nie dostaje kliknięcia, na końcu nie ma dziur
  let r0 = (await stan(p)).r; await p.mouse.down(); await p.mouse.move(300, 200, { steps: 5 }); await p.waitForTimeout(120); await p.mouse.move(301, 200); await p.mouse.move(300, 200); await p.waitForTimeout(150); await p.mouse.up(); await p.waitForTimeout(500);
  let q = await p.evaluate(() => m.punkt([52, 19])); blisko(q.x, 300, 2, 'x po przeciągnięciu'); blisko(q.y, 200, 2, 'y po przeciągnięciu'); assert.equal((await p.evaluate(() => klik)).length, 1); assert.equal((await stan(p)).r, r0 + 1); assert.equal(await pokrycie(p), 0);
  // rozpęd po szybkim ruchu
  await p.evaluate(() => m.ustaw([52, 19], 5)); await p.mouse.move(600, 400); await p.mouse.down(); await p.mouse.move(400, 400, { steps: 8 }); await p.mouse.up(); await p.waitForTimeout(1500); q = await p.evaluate(() => m.punkt([52, 19])); assert(q.x < 195, 'rozpęd ' + q.x); assert.equal(await pokrycie(p), 0);
  // kółko: miejsce pod kursorem stoi
  await p.evaluate(() => m.ustaw([52, 19], 5)); const przed = await p.evaluate(() => { const o = m.kropka([54, 14], { r: 3 }); return m.punkt([54, 14]); }); await p.mouse.move(przed.x, przed.y); await p.mouse.wheel(0, -120); await p.waitForTimeout(500); s = await stan(p); assert.equal(s.z, 6); q = await p.evaluate(() => m.punkt([54, 14])); blisko(q.x, przed.x, 1, 'kółko x'); blisko(q.y, przed.y, 1, 'kółko y'); await p.waitForTimeout(300); assert.equal((await stan(p)).pusto, 1, 'stare piętro zniknęło'); await p.mouse.wheel(0, 120); await p.waitForTimeout(500); assert.equal((await stan(p)).z, 5);
  // dwuklik, guziki, klawisze, ramka z Shiftem, granice przybliżenia
  await p.mouse.dblclick(700, 100); await p.waitForTimeout(500); assert.equal((await stan(p)).z, 6); await p.click('.pm-minus'); await p.waitForTimeout(400); assert.equal((await stan(p)).z, 5); await p.click('.pm-plus'); await p.click('.pm-plus'); await p.waitForTimeout(500); assert.equal((await stan(p)).z, 7, 'dwa szybkie kliknięcia'); assert.equal(await p.getAttribute('.pm-plus', 'title'), 'Powiększ');
  await p.evaluate(() => { m.ustaw([52, 19], 5); m.dom.focus(); }); await p.keyboard.press('ArrowRight'); await p.waitForTimeout(400); q = await p.evaluate(() => m.punkt([52, 19])); blisko(q.x, 320, 1, 'strzałka'); await p.keyboard.press('+'); await p.waitForTimeout(400); assert.equal((await stan(p)).z, 6);
  await p.evaluate(() => m.ustaw([52, 19], 5)); await p.keyboard.down('Shift'); await p.mouse.move(420, 260); await p.mouse.down(); await p.mouse.move(580, 360, { steps: 4 }); await p.mouse.up(); await p.keyboard.up('Shift'); await p.waitForTimeout(500); assert.equal((await stan(p)).z, 7); assert.equal(await p.locator('.pm-ramka').count(), 0);
  await p.evaluate(() => { for (let i = 0; i < 20; i++) m.przybliz(1); }); await p.waitForTimeout(500); assert.equal((await stan(p)).z, 12); await p.evaluate(() => { for (let i = 0; i < 20; i++) m.przybliz(-1); }); await p.waitForTimeout(700); assert.equal((await stan(p)).z, 2); assert.equal(await pokrycie(p), 0);
  // linia zmiany daty: kropka z drugiej strony jest widoczna; biegun nie ucieka
  await p.evaluate(() => m.ustaw([-17, -179], 6)); assert(await p.evaluate(() => m.widzi([-17, 179.5]))); q = await p.evaluate(() => { const e = [...document.querySelectorAll('.pm-kropka')][1].getBoundingClientRect(); return e.left + e.width / 2; }); assert(q > 250 && q < 400, 'kropka za linią daty ' + q); await p.evaluate(() => m.ustaw([89, 0], 3)); assert((await stan(p)).g.polnoc <= 85.1);
  // obrazki: kliknięcie, Enter; zmiana wielkości okna; brak sieci i powrót; sprzątanie
  await p.evaluate(() => { m.ustaw([52, 19], 5); m.obrazek([50, 25], null, 44, 'Zdjęcie', () => klik.push('o')); }); await p.click('.pm-obrazek'); await p.focus('.pm-obrazek'); await p.keyboard.press('Enter'); assert.equal((await p.evaluate(() => klik.filter((x) => x === 'o'))).length, 2);
  r0 = (await stan(p)).r; await p.evaluate(() => { document.getElementById('m').style.width = '400px'; }); await p.waitForTimeout(200); s = await stan(p); assert.equal(s.r, r0 + 1); blisko(s.g.srodek[1], 19, 1e-6, 'środek po zmianie okna');
  siec = false; await p.evaluate(() => m.ustaw([10, 100], 8)); await p.waitForTimeout(300); siec = true; await p.waitForTimeout(5100); await p.evaluate(() => m.pchnij(1, 0)); await p.waitForTimeout(700); assert.equal(await pokrycie(p).then((x) => x > 60), false); s = await stan(p); assert.equal(s.nie, 0);
  await p.evaluate(() => m.usun()); assert.equal(await p.evaluate(() => document.getElementById('m').childNodes.length), 0); await p.mouse.move(100, 100); await p.mouse.down(); await p.mouse.move(200, 200); await p.mouse.up();

  // telefon: prawdziwe zdarzenia dotyku
  p = await strona({ hasTouch: true, isMobile: true, viewport: { width: 900, height: 600 } }); const d = await p.context().newCDPSession(p), dot = (type, l) => d.send('Input.dispatchTouchEvent', { type, touchPoints: l.map(([x, y], id) => ({ x, y, id })) }), czekaj = (n) => p.waitForTimeout(n);
  await p.touchscreen.tap(400, 250); await czekaj(100); assert.deepEqual(await p.evaluate(() => klik), ['s'], 'stuknięcie kropki');
  await dot('touchStart', [[600, 300]]); for (let i = 1; i <= 8; i++) { await dot('touchMove', [[600 - i * 20, 300 - i * 5]]); await czekaj(16); } await czekaj(120); await dot('touchEnd', []); await czekaj(500); q = await p.evaluate(() => m.punkt([52, 19])); blisko(q.x, 240, 8, 'palec x'); assert.equal((await stan(p)).z, 5);
  await p.evaluate(() => m.ustaw([52, 19], 5)); await dot('touchStart', [[350, 250], [450, 250]]); for (let i = 1; i <= 10; i++) { await dot('touchMove', [[350 - i * 5, 250], [450 + i * 5, 250]]); await czekaj(16); } await dot('touchEnd', []); await czekaj(600); s = await stan(p); assert.equal(s.z, 6, 'rozsunięcie palców'); q = await p.evaluate(() => m.punkt([52, 19])); blisko(q.x, 400, 6, 'szczypanie x'); blisko(q.y, 250, 6, 'szczypanie y'); assert.equal(await pokrycie(p), 0);
  await dot('touchStart', [[250, 250], [550, 250]]); for (let i = 1; i <= 10; i++) { await dot('touchMove', [[250 + i * 11, 250], [550 - i * 11, 250]]); await czekaj(16); } await dot('touchEnd', [[440, 250]]); await dot('touchMove', [[300, 250]]); await czekaj(150); await dot('touchEnd', []); await czekaj(700); assert((await stan(p)).z <= 5, 'zsunięcie palców, potem jeden palec'); assert.equal((await p.evaluate(() => klik)).length, 1);
  await p.evaluate(() => m.ustaw([30, 60], 5)); await p.touchscreen.tap(200, 200); await czekaj(80); await p.touchscreen.tap(202, 201); await czekaj(600); assert.equal((await stan(p)).z, 6, 'dwa stuknięcia');
  assert.deepEqual(bledy, []); await b.close(); console.log('Mapa: OK');
})().catch((e) => { console.error(e); process.exit(1); });
