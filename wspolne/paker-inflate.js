/* Rozpakowywanie danych „deflate” by Paker: napisane od zera według RFC 1950 i RFC 1951 (pakersoft.com).
   Użycie: PakerInflate(bajty) -> Uint8Array. Dane z nagłówkiem zlib. Uszkodzona suma kontrolna to błąd;
   ucięty plik oddaje tyle, ile się dało odczytać. */
var PakerInflate = (function () {
  'use strict';
  const DL = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258];
  const DLB = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
  const OD = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577];
  const ODB = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13];
  const KOLEJ = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];
  const UCIETE = {};
  const zly = () => { throw new Error('deflate: uszkodzone dane'); };

  // Tablica indeksowana następnymi bitami strumienia: wartość << 4 | długość kodu (0 = nie ma takiego kodu)
  function kody(dl) {
    let max = 0; const ile = new Uint16Array(16), nast = new Uint16Array(16);
    for (const d of dl) { ile[d]++; if (d > max) max = d; }
    if (!max) return { t: new Uint16Array(2), b: 1 };
    ile[0] = 0; let wolne = 1;
    for (let d = 1; d <= max; d++) { nast[d] = (nast[d - 1] + ile[d - 1]) << 1; wolne = wolne * 2 - ile[d]; if (wolne < 0) zly(); }
    const t = new Uint16Array(1 << max);
    for (let v = 0; v < dl.length; v++) {
      const d = dl[v]; if (!d) continue;
      let k = nast[d]++, o = 0; for (let i = 0; i < d; i++) { o = o << 1 | k & 1; k >>= 1; }
      for (; o < t.length; o += 1 << d) t[o] = v << 4 | d;
    }
    return { t, b: max };
  }
  let stale = null;
  function staleKody() {
    if (!stale) {
      const a = new Uint8Array(288); a.fill(8, 0, 144); a.fill(9, 144, 256); a.fill(7, 256, 280); a.fill(8, 280);
      stale = [kody(a), kody(new Uint8Array(30).fill(5))];
    }
    return stale;
  }

  return function (we) {
    if (we.length < 2 || (we[0] & 15) !== 8 || we[0] >> 4 > 7 || (we[0] << 8 | we[1]) % 31 || we[1] & 32) throw new Error('deflate: zły nagłówek');
    let p = 2, zap = 0, ile = 0, wy = new Uint8Array(Math.max(1024, we.length * 4)), n = 0;
    const rosnij = (x) => { if (n + x > wy.length) { const c = new Uint8Array(Math.max(wy.length * 2, n + x)); c.set(wy.subarray(0, n)); wy = c; } };
    const bity = (x) => { while (ile < x) { if (p >= we.length) throw UCIETE; zap |= we[p++] << ile; ile += 8; } const v = zap & (1 << x) - 1; zap >>>= x; ile -= x; return v; };
    const znak = (k) => {
      while (ile < k.b && p < we.length) { zap |= we[p++] << ile; ile += 8; }
      const v = k.t[zap & (1 << k.b) - 1], d = v & 15;
      if (!d) { if (p >= we.length && ile < k.b) throw UCIETE; zly(); }
      if (d > ile) throw UCIETE;
      zap >>>= d; ile -= d; return v >> 4;
    };
    try {
      for (let ostatni = 0; !ostatni;) {
        ostatni = bity(1); const typ = bity(2);
        if (typ === 3) zly();
        if (typ === 0) {
          bity(ile & 7); const dl = bity(16); if ((dl ^ bity(16)) !== 65535) zly();
          // po wyrównaniu w zapasie mogą zostać całe bajty, więc cofamy się o nie
          p -= ile >> 3; zap = 0; ile = 0;
          const jest = Math.min(dl, we.length - p); rosnij(jest); wy.set(we.subarray(p, p + jest), n); n += jest; p += jest;
          if (jest < dl) throw UCIETE;
          continue;
        }
        let L, D;
        if (typ === 1) [L, D] = staleKody();
        else {
          const nl = bity(5) + 257, nd = bity(5) + 1, nk = bity(4) + 4, kk = new Uint8Array(19);
          if (nl > 286 || nd > 30) zly();
          for (let i = 0; i < nk; i++) kk[KOLEJ[i]] = bity(3);
          const K = kody(kk), dl = new Uint8Array(nl + nd);
          for (let i = 0; i < dl.length;) {
            const z = znak(K);
            if (z < 16) { dl[i++] = z; continue; }
            if (z === 16 && !i) zly();
            const v = z === 16 ? dl[i - 1] : 0, r = z === 16 ? 3 + bity(2) : z === 17 ? 3 + bity(3) : 11 + bity(7);
            if (i + r > dl.length) zly();
            dl.fill(v, i, i += r);
          }
          if (!dl[256]) zly();
          L = kody(dl.subarray(0, nl)); D = kody(dl.subarray(nl));
        }
        for (;;) {
          const z = znak(L);
          if (z < 256) { if (n === wy.length) rosnij(1); wy[n++] = z; continue; }
          if (z === 256) break;
          if (z > 285) zly();
          const dl = DL[z - 257] + bity(DLB[z - 257]), q = znak(D); if (q > 29) zly();
          const od = OD[q] + bity(ODB[q]); if (od > n) zly();
          rosnij(dl); for (let i = 0; i < dl; i++, n++) wy[n] = wy[n - od];
        }
      }
      bity(ile & 7); p -= ile >> 3;
      if (p + 4 <= we.length) {
        let a = 1, b = 0; for (let i = 0; i < n;) { const k = Math.min(n, i + 3800); for (; i < k; i++) { a += wy[i]; b += a; } a %= 65521; b %= 65521; }
        if (((b << 16 | a) >>> 0) !== ((we[p] << 24 | we[p + 1] << 16 | we[p + 2] << 8 | we[p + 3]) >>> 0)) throw new Error('deflate: zła suma kontrolna');
      }
    } catch (e) { if (e !== UCIETE) throw e; }
    return wy.slice(0, n);
  };
})();
if (typeof module !== 'undefined') module.exports = PakerInflate;
