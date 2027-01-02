'use strict';
/* Własny odczyt kodów QR: treści z paker-qr.js, obrót, pochylenie, rozmycie, cień, mora, kilka kodów, brak kodu. node tests/test_qr_odczyt.cjs */
const assert = require('node:assert/strict'), path = require('path');
const odczyt = require(path.join(__dirname, '..', 'wspolne', 'paker-qr-odczyt.js')), qr = require(path.join(__dirname, '..', 'wspolne', 'paker-qr.js'));
let ziarno = 18004; const los = () => (ziarno = (ziarno * 48271) % 2147483647) / 2147483647;
function kod(t, p) { const q = qr(0, p || 'M'); q.addData(t); q.make(); return { n: q.getModuleCount(), ciemne: (r, c) => q.isDark(r, c) }; }
function rozmyj(g, w, h, R) {
  const t = new Float32Array(w * h), os = (z, d, krok, dl, poprz, ile) => { for (let j = 0; j < ile; j++) for (let i = 0; i < dl; i++) { let a = 0, m = 0; for (let k = -R; k <= R; k++) if (i + k >= 0 && i + k < dl) { a += z[j * poprz + (i + k) * krok] * (R + 1 - Math.abs(k)); m += R + 1 - Math.abs(k); } d[j * poprz + i * krok] = a / m; } };
  for (let p = 0; p < 2; p++) { os(g, t, 1, w, w, h); os(t, g, w, h, 1, w); }
}
function klatka(k, o) { // kod widziany przez kamerę
  const w = 960, h = 720, g = new Float32Array(w * h), C = Math.cos(o.kat), S = Math.sin(o.kat), b = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const d = 1 + (o.px || 0) * (x - w / 2), X = (x - w / 2) / (d * o.pole), Y = (y - h / 2) / (d * o.pole), u = Math.floor(X * C + Y * S + k.n / 2), v = Math.floor(-X * S + Y * C + k.n / 2);
    g[y * w + x] = d <= 0 ? 120 : u >= 0 && v >= 0 && u < k.n && v < k.n && k.ciemne(v, u) ? 30 : u >= -4 && v >= -4 && u < k.n + 4 && v < k.n + 4 ? 225 : 120;
  }
  if (o.rozmycie) rozmyj(g, w, h, o.rozmycie);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let z = g[y * w + x]; if (o.odwrotny) z = 255 - z; if (o.cien && x > w / 2) z *= 0.35; if (o.mora) z += 45 * Math.sin(x * 2.1 + y * 0.07) * Math.sin(y * 2.3); z += los() * 16 - 8; const j = (y * w + x) * 4; b[j] = b[j + 1] = b[j + 2] = z; b[j + 3] = 255; }
  return [b, w, h];
}
function plaski(k, m) { const w = (k.n + 8) * m, b = new Uint8ClampedArray(w * w * 4).fill(255); for (let y = 0; y < k.n * m; y++) for (let x = 0; x < k.n * m; x++) if (k.ciemne(y / m | 0, x / m | 0)) { const j = ((y + 4 * m) * w + x + 4 * m) * 4; b[j] = b[j + 1] = b[j + 2] = 0; } return [b, w, w]; }

for (const p of 'LMQH') for (let d = 1; d < 2900; d += 1 + (d / 3 | 0)) { const t = 'zażółć gęślą 0123 '.repeat(200).slice(0, d); let k; try { k = kod(t, p); } catch { break; } assert.equal((odczyt(...plaski(k, 4)) || {}).data, t, p + d); }
const JP = '1111111010001001001111111100000101011101100100000110111010011110100010111011011101001011010001011101101110100110010000101110110000010000001110010000011111111010101010101111111000000000111010110000000001000011101000101100000110000110000001010001000100100101111100000010111100101110101100110110100001000000001110100110010111111110011001100101100110001110000110100010000001101111010110110011011010010011100001101001111011111100100000000101011011000100111111111011000001101011001100000100001000110001010010111010000001101111110011011101001010011001010111101110100011001100001010110000010101101000011110011111111001100010011001001'; assert.equal((odczyt(...plaski({ n: 25, ciemne: (y, x) => JP[y * 25 + x] === '1' }, 4)) || {}).data, 'QR モバイル ﾃﾞｻﾞｲﾝ'); // starszy japoński kod bez podanej strony kodowej
const T = 'https://pakersoft.com/', K = kod(T);
for (const [n, o] of Object.entries({ prosty: {}, rozmyty: { rozmycie: 4 }, 'rozmyty odwrotny': { rozmycie: 4, odwrotny: 1 }, pochylony: { px: 0.0018 }, cień: { cien: 1 }, mora: { mora: 1 } })) for (let i = 0; i < 6; i++) {
  const start = Date.now(), r = odczyt(...klatka(K, { ...o, kat: i * 1.05, pole: 8 })); assert.equal((r || {}).data, T, n + ' ' + i); assert(Date.now() - start < 5000, n + ': za wolno');
}
const szum = new Uint8ClampedArray(960 * 720 * 4); for (let j = 0; j < szum.length; j += 4) { szum[j] = szum[j + 1] = szum[j + 2] = los() * 256; szum[j + 3] = 255; } assert.equal(odczyt(szum, 960, 720), null);
console.log('Odczyt QR: OK');
