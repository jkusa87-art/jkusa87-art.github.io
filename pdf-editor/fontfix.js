// Czcionki wyjęte z PDF-a to zwykle podzbiory bez tabel wymaganych przez przeglądarkę (OS/2, Unicode cmap…).
// Ten moduł składa z nich poprawny plik TrueType: te same kontury, ale z nową mapą znaków Unicode → glyph,
// dzięki czemu czcionkę da się załadować w przeglądarce (FontFace) i osadzić przy zapisie (pdf-lib/fontkit).

const u16 = (v, o) => v.getUint16(o), i16 = (v, o) => v.getInt16(o), u32 = (v, o) => v.getUint32(o);

/** Odczytuje tabele pliku sfnt: { tag: Uint8Array }. */
export function readTables(bytes) {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const n = u16(v, 4), out = {};
  for (let k = 0; k < n; k++) {
    const o = 12 + k * 16;
    const tag = String.fromCharCode(bytes[o], bytes[o + 1], bytes[o + 2], bytes[o + 3]);
    const off = u32(v, o + 8), len = u32(v, o + 12);
    out[tag] = bytes.subarray(off, off + len);
  }
  return out;
}

function checksum(b) {
  let sum = 0;
  const n = b.length & ~3;
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  for (let i = 0; i < n; i += 4) sum = (sum + v.getUint32(i)) >>> 0;
  if (b.length & 3) { let last = 0; for (let i = n; i < n + 4; i++) last = (last << 8) | (b[i] ?? 0); sum = (sum + (last >>> 0)) >>> 0; }
  return sum;
}

/** cmap: jedna tablica (3,1), format 4; pairs = [[punktKodowy, glyph]] (tylko BMP). */
function buildCmap(pairs) {
  const map = [...new Map(pairs.filter(([cp, g]) => cp > 0 && cp < 0xffff && g > 0)).entries()].sort((a, b) => a[0] - b[0]);
  const segs = map.map(([cp, g]) => [cp, cp, (g - cp) & 0xffff]);
  segs.push([0xffff, 0xffff, 1]);
  const sc = segs.length, len = 16 + sc * 8;
  const b = new Uint8Array(12 + len), v = new DataView(b.buffer);
  v.setUint16(0, 0); v.setUint16(2, 1); v.setUint16(4, 3); v.setUint16(6, 1); v.setUint32(8, 12);
  let o = 12;
  v.setUint16(o, 4); v.setUint16(o + 2, len); v.setUint16(o + 4, 0); v.setUint16(o + 6, sc * 2);
  let sr = 1, es = 0; while (sr * 2 <= sc) { sr *= 2; es++; }
  v.setUint16(o + 8, sr * 2); v.setUint16(o + 10, es); v.setUint16(o + 12, sc * 2 - sr * 2);
  o += 14;
  segs.forEach((s, k) => { v.setUint16(o + k * 2, s[1]); v.setUint16(o + sc * 2 + 2 + k * 2, s[0]); v.setUint16(o + sc * 4 + 2 + k * 2, s[2]); });
  return b;
}

function buildName(family) {
  const recs = [[1, family], [2, "Regular"], [4, family], [6, family.replace(/\W/g, "")]];
  const strs = recs.map(([, s]) => { const u = new Uint8Array(s.length * 2); for (let i = 0; i < s.length; i++) { u[i * 2] = s.charCodeAt(i) >> 8; u[i * 2 + 1] = s.charCodeAt(i) & 255; } return u; });
  const head = 6 + recs.length * 12, total = head + strs.reduce((a, s) => a + s.length, 0);
  const b = new Uint8Array(total), v = new DataView(b.buffer);
  v.setUint16(2, recs.length); v.setUint16(4, head);
  let off = 0;
  recs.forEach(([id], k) => {
    const o = 6 + k * 12;
    v.setUint16(o, 3); v.setUint16(o + 2, 1); v.setUint16(o + 4, 0x409); v.setUint16(o + 6, id); v.setUint16(o + 8, strs[k].length); v.setUint16(o + 10, off);
    b.set(strs[k], head + off); off += strs[k].length;
  });
  return b;
}

function buildPost() { const b = new Uint8Array(32); new DataView(b.buffer).setUint32(0, 0x00030000); return b; }

function buildOS2(head, hhea, maxCp, minCp) {
  const b = new Uint8Array(96), v = new DataView(b.buffer);
  const hv = new DataView(head.buffer, head.byteOffset), av = new DataView(hhea.buffer, hhea.byteOffset);
  const asc = i16(av, 4), desc = i16(av, 6), gap = i16(av, 8), upm = u16(hv, 18);
  v.setUint16(0, 4);                         // version
  v.setInt16(2, Math.round(upm * 0.5));      // xAvgCharWidth
  v.setUint16(4, 400); v.setUint16(6, 5);    // weight, width
  v.setUint16(8, 0);                         // fsType: bez ograniczeń (edycja już sprawdzona w PDF-ie)
  v.setInt16(10, Math.round(upm * 0.65)); v.setInt16(12, Math.round(upm * 0.7)); v.setInt16(14, 0); v.setInt16(16, Math.round(upm * 0.14));
  v.setInt16(18, Math.round(upm * 0.65)); v.setInt16(20, Math.round(upm * 0.7)); v.setInt16(22, 0); v.setInt16(24, Math.round(upm * 0.48));
  v.setInt16(26, Math.round(upm * 0.05)); v.setInt16(28, Math.round(upm * 0.26));
  v.setUint32(42, 1); // ulUnicodeRange1: Basic Latin
  v.setUint16(58, 0x0040); // fsSelection: Regular
  v.setUint16(60, minCp); v.setUint16(62, Math.min(maxCp, 0xffff));
  v.setInt16(64, asc); v.setInt16(66, desc); v.setInt16(68, gap);
  v.setUint16(70, Math.max(asc, 0)); v.setUint16(72, Math.abs(desc));
  v.setUint32(78, 1); // ulCodePageRange1: Latin 1
  v.setInt16(86, Math.round(upm * 0.45)); v.setInt16(88, Math.round(upm * 0.65)); v.setUint16(90, 0); v.setUint16(92, 32); v.setUint16(94, 0xffff);
  return b;
}

/** Składa nowy plik TrueType z konturów źródłowej czcionki i podanej mapy znaków. Zwraca null, gdy brak wymaganych tabel. */
export function rebuildForWeb(bytes, pairs, family) {
  const src = readTables(bytes);
  for (const t of ["glyf", "loca", "head", "hhea", "hmtx", "maxp"]) if (!src[t]) return null;
  const valid = pairs.filter(([cp, g]) => cp > 0 && cp < 0xffff && g > 0);
  if (!valid.length) return null;
  const cps = valid.map(p => p[0]);
  const tables = { glyf: src.glyf, loca: src.loca, head: Uint8Array.from(src.head), hhea: src.hhea, hmtx: src.hmtx, maxp: src.maxp,
    cmap: buildCmap(valid), name: buildName(family || "PDF"), post: buildPost(), "OS/2": buildOS2(src.head, src.hhea, Math.max(...cps), Math.min(...cps)) };
  for (const t of ["cvt ", "fpgm", "prep"]) if (src[t]) tables[t] = src[t];
  new DataView(tables.head.buffer, tables.head.byteOffset).setUint32(8, 0); // checkSumAdjustment liczymy niżej
  const tags = Object.keys(tables).sort();
  const n = tags.length, dir = 12 + n * 16;
  let size = dir; for (const t of tags) size += (tables[t].length + 3) & ~3;
  const out = new Uint8Array(size), v = new DataView(out.buffer);
  v.setUint32(0, 0x00010000); v.setUint16(4, n);
  let sr = 1, es = 0; while (sr * 2 <= n) { sr *= 2; es++; }
  v.setUint16(6, sr * 16); v.setUint16(8, es); v.setUint16(10, n * 16 - sr * 16);
  let off = dir, headOff = 0;
  tags.forEach((t, k) => {
    const o = 12 + k * 16, b = tables[t];
    for (let i = 0; i < 4; i++) out[o + i] = t.charCodeAt(i);
    v.setUint32(o + 4, checksum(b)); v.setUint32(o + 8, off); v.setUint32(o + 12, b.length);
    out.set(b, off); if (t === "head") headOff = off; off += (b.length + 3) & ~3;
  });
  v.setUint32(headOff + 8, (0xb1b0afba - checksum(out)) >>> 0);
  return out;
}

/** Szuka glifu dla kodu znaku w surowej tabeli cmap (formaty 0, 4, 6; także symboliczne 0xF000+kod). */
export function cmapLookup(cmap, filter = () => true) {
  if (!cmap) return () => 0;
  const v = new DataView(cmap.buffer, cmap.byteOffset, cmap.byteLength);
  const subs = [];
  for (let i = 0; i < u16(v, 2); i++) subs.push({ p: u16(v, 4 + i * 8), e: u16(v, 6 + i * 8), off: u32(v, 8 + i * 8) });
  const read = (off, code) => {
    const fmt = u16(v, off);
    if (fmt === 0) return code < 256 ? cmap[off + 6 + code] : 0;
    if (fmt === 6) { const first = u16(v, off + 6), cnt = u16(v, off + 8); return code >= first && code < first + cnt ? u16(v, off + 10 + (code - first) * 2) : 0; }
    if (fmt === 4) {
      const sc = u16(v, off + 6) / 2, endO = off + 14, startO = endO + sc * 2 + 2, deltaO = startO + sc * 2, rangeO = deltaO + sc * 2;
      for (let s = 0; s < sc; s++) {
        if (code > u16(v, endO + s * 2)) continue;
        if (code < u16(v, startO + s * 2)) return 0;
        const ro = u16(v, rangeO + s * 2), delta = i16(v, deltaO + s * 2);
        if (!ro) return (code + delta) & 0xffff;
        const g = u16(v, rangeO + s * 2 + ro + (code - u16(v, startO + s * 2)) * 2);
        return g ? (g + delta) & 0xffff : 0;
      }
    }
    return 0;
  };
  return code => {
    for (const s of subs.filter(filter)) { const g = read(s.off, code) || (s.p === 3 && s.e === 0 ? read(s.off, 0xf000 + code) : 0); if (g) return g; }
    return 0;
  };
}

/** Wszystkie pary [Unicode, glyph] z prawdziwej tablicy Unicode (platforma 0 lub 3/1, 3/10; formaty 4 i 12). */
export function unicodePairs(cmap) {
  const out = [];
  if (!cmap) return out;
  const v = new DataView(cmap.buffer, cmap.byteOffset, cmap.byteLength);
  const lookup = cmapLookup(cmap, s => s.p === 0 || (s.p === 3 && (s.e === 1 || s.e === 10)));
  for (let i = 0; i < u16(v, 2); i++) {
    const p = u16(v, 4 + i * 8), e = u16(v, 6 + i * 8), off = u32(v, 8 + i * 8);
    if (!(p === 0 || (p === 3 && (e === 1 || e === 10)))) continue;
    const fmt = u16(v, off);
    if (fmt === 4) {
      const sc = u16(v, off + 6) / 2, endO = off + 14, startO = endO + sc * 2 + 2;
      for (let s = 0; s < sc; s++) for (let c = u16(v, startO + s * 2); c <= u16(v, endO + s * 2) && c < 0xffff; c++) { const g = lookupFmt(v, off, c, lookup); if (g) out.push([c, g]); }
    } else if (fmt === 12) {
      const ng = u32(v, off + 12);
      for (let k = 0; k < ng; k++) { const a = u32(v, off + 16 + k * 12), b = u32(v, off + 20 + k * 12), g0 = u32(v, off + 24 + k * 12); for (let c = a; c <= b && c < 0xffff; c++) out.push([c, g0 + c - a]); }
    }
  }
  return out;
}
function lookupFmt(v, off, c, lookup) { return lookup(c); }

/**
 * Przygotowuje czcionkę wyjętą z PDF-a do edycji: sprawdza prawo do osadzania i składa poprawny plik TrueType.
 * f = element z pageFonts; zwraca { bytes, font } albo null, gdy czcionki nie da się użyć.
 */
export function prepareSrcFont(f, fk) {
  let bytes = f.bytes, font = fk.create(bytes);
  const fs = font["OS/2"]?.fsType ?? 0;
  const ok = typeof fs === "object"
    ? !fs.noEmbedding && !fs.noSubsetting && !fs.bitmapOnly && !(fs.viewOnly && !fs.editable)
    : !(fs & 0x2) && !(fs & 0x100) && !(fs & 0x200) && !((fs & 0x4) && !(fs & 0x8));
  if (!ok) return null;
  const tabs = readTables(bytes), lookup = cmapLookup(tabs.cmap), pairs = unicodePairs(tabs.cmap);
  if (f.toUni?.size) for (const [code, cp] of f.toUni) { const g = f.simple ? lookup(code) : code; if (g) pairs.push([cp, g]); }
  const rebuilt = rebuildForWeb(bytes, pairs, f.base.replace(/^[A-Z]{6}\+/, ""));
  if (!rebuilt) return null;
  bytes = rebuilt; font = fk.create(bytes);
  if (!font.unitsPerEm || !["a", "e", "o", "0", "A"].some(ch => font.hasGlyphForCodePoint(ch.codePointAt(0)))) return null;
  return { bytes, font };
}
