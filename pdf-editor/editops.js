// PDF Editor by Paker – edycja zawartości stron: własny tekst, prostokąty, wstawione obrazy oraz
// przesuwanie / zmiana rozmiaru / usuwanie obrazów, które już są w pliku. Bez interfejsu – można testować w Node.
import {
  PDFName, PDFDict, PDFArray, PDFRawStream, PDFNumber, PDFDocument, PDFTextField, PDFCheckBox, PDFDropdown, PDFOptionList, PDFRadioGroup, rgb, degrees, decodePDFRawStream, LineCapStyle,
} from "./lib/pdf-lib.esm.min.js";
import { imageKind } from "./pdfops.js";

const N = s => PDFName.of(s);
const PDFNumberCls = PDFNumber;

/** Wymiary czcionek (ułamki rozmiaru): ascent a, descent d, odstęp między wierszami gap (Arimo, Tinos, Cousine). */
export const FM = {
  sans: { a: 0.905, d: 0.212, gap: 0.033 },
  serif: { a: 0.891, d: 0.216, gap: 0.042 },
  mono: { a: 0.833, d: 0.3, gap: 0 },
  calibri: { a: 0.952, d: 0.269, gap: 0 },
  cambria: { a: 0.9, d: 0.25, gap: 0 },
};
const fm = o => FM[o.font] || FM.sans;
/** Wysokość wiersza napisu w jednostkach PDF (domyślna albo o.lh × rozmiar). */
export const lineH = o => (o.lh || fm(o).a + fm(o).d + fm(o).gap) * o.size;
/** Odległość linii bazowej pierwszego wiersza od góry pola tekstu (tak jak układa to przeglądarka). */
export const baseTop = o => (lineH(o) - (fm(o).a + fm(o).d) * o.size) / 2 + fm(o).a * o.size;
/** Dzieli tekst na wiersze: twarde łamanie po \n i zawijanie po spacjach do szerokości w (measure(tekst) → szerokość). */
export function wrapLines(text, w, measure) {
  const out = [];
  for (const para of String(text).split("\n")) {
    if (!w) { out.push(para); continue; }
    let line = "";
    for (const word of para.split(/(?<= )/)) {
      const t = line + word;
      if (line && measure(t.replace(/ +$/, "")) > w) { out.push(line.replace(/ +$/, "")); line = word; } else line = t;
    }
    out.push(line.replace(/ +$/, ""));
  }
  return out;
}

export const FONT_FILES = {
  "sans": "Arimo_400Regular.ttf", "sans-b": "Arimo_700Bold.ttf", "sans-i": "Arimo_400Regular_Italic.ttf", "sans-bi": "Arimo_700Bold_Italic.ttf",
  "serif": "Tinos_400Regular.ttf", "serif-b": "Tinos_700Bold.ttf", "serif-i": "Tinos_400Regular_Italic.ttf", "serif-bi": "Tinos_700Bold_Italic.ttf",
  "calibri": "Carlito_400Regular.ttf", "calibri-b": "Carlito_700Bold.ttf", "calibri-i": "Carlito_400Regular_Italic.ttf", "calibri-bi": "Carlito_700Bold_Italic.ttf",
  "cambria": "Caladea_400Regular.ttf", "cambria-b": "Caladea_700Bold.ttf", "cambria-i": "Caladea_400Regular_Italic.ttf", "cambria-bi": "Caladea_700Bold_Italic.ttf",
  "mono": "Cousine_400Regular.ttf", "mono-b": "Cousine_700Bold.ttf", "mono-i": "Cousine_400Regular_Italic.ttf", "mono-bi": "Cousine_700Bold_Italic.ttf",
};
/** Czcionki wyjęte z samego PDF-a mają rodzinę „src:N” (jeden plik, bez wariantów pogrubienia i kursywy). */
export const isSrc = f => typeof f === "string" && f.startsWith("src:");
export const fontKey = (family, b, i) => (isSrc(family) ? family : `${family}${b && i ? "-bi" : b ? "-b" : i ? "-i" : ""}`);
export const fontFile = key => FONT_FILES[key] || key;

/**
 * Czcionki osadzone w pliku dla danej strony: [{ base, bytes, subset, fixed }].
 * Tylko czcionki, które da się otworzyć jako TrueType/OpenType (FontFile2 albo FontFile3 typu OpenType).
 */
/** Odczytuje /ToUnicode: kod znaku w PDF-ie → punkt kodowy Unicode (tylko mapowania jeden do jednego). */
function parseToUnicode(text) {
  const m = new Map(), hex = x => parseInt(x, 16);
  const cps = h => { const o = []; for (let i = 0; i + 4 <= h.length; i += 4) o.push(hex(h.slice(i, i + 4))); return o; };
  for (const blk of text.matchAll(/beginbfchar([\s\S]*?)endbfchar/g))
    for (const r of blk[1].matchAll(/<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]+)>/g)) { const c = cps(r[2]); if (c.length === 1) m.set(hex(r[1]), c[0]); }
  for (const blk of text.matchAll(/beginbfrange([\s\S]*?)endbfrange/g))
    for (const r of blk[1].matchAll(/<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]+)>\s*(<[0-9a-fA-F]+>|\[[^\]]*\])/g)) {
      const a = hex(r[1]), b = hex(r[2]);
      if (r[3][0] === "<") { const c = cps(r[3].slice(1, -1)); if (c.length === 1) for (let k = a; k <= b && k - a < 65536; k++) m.set(k, c[0] + k - a); }
      else [...r[3].matchAll(/<([0-9a-fA-F]+)>/g)].forEach((x, k) => { const c = cps(x[1]); if (c.length === 1) m.set(a + k, c[0]); });
    }
  return m;
}

export function pageFonts(doc, leaf) {
  const ctx = doc.context, out = [];
  const name = x => { const v = x && ctx.lookup(x); return v instanceof PDFName ? String(v).replace(/^\//, "") : ""; };
  const res = leaf.getInheritableAttribute?.(N("Resources")) ?? leaf.get(N("Resources"));
  const resDict = res ? ctx.lookupMaybe(res, PDFDict) : null;
  const fonts = resDict ? ctx.lookupMaybe(resDict.get(N("Font")), PDFDict) : null;
  if (!fonts) return out;
  for (const [, ref] of fonts.entries()) {
    try {
      const font = ctx.lookupMaybe(ref, PDFDict);
      if (!font) continue;
      let holder = font;
      if (font.get(N("Subtype")) === N("Type0")) {
        const arr = ctx.lookupMaybe(font.get(N("DescendantFonts")), PDFArray);
        holder = arr && ctx.lookupMaybe(arr.get(0), PDFDict);
      }
      const desc = holder && ctx.lookupMaybe(holder.get(N("FontDescriptor")), PDFDict);
      if (!desc) continue;
      let st = desc.get(N("FontFile2")) ? ctx.lookup(desc.get(N("FontFile2"))) : null;
      if (!st && desc.get(N("FontFile3"))) {
        const f3 = ctx.lookup(desc.get(N("FontFile3")));
        if (f3?.dict?.get(N("Subtype")) === N("OpenType")) st = f3;
      }
      if (!(st instanceof PDFRawStream)) continue;
      const base = name(desc.get(N("FontName"))) || name(font.get(N("BaseFont")));
      const flags = ctx.lookupMaybe(desc.get(N("Flags")), PDFNumber)?.asNumber() || 0;
      let toUni = null;
      try {
        const tu = font.get(N("ToUnicode")) ? ctx.lookup(font.get(N("ToUnicode"))) : null;
        if (tu instanceof PDFRawStream) toUni = parseToUnicode(new TextDecoder("latin1").decode(decodePDFRawStream(tu).decode()));
      } catch { /* bez ToUnicode */ }
      out.push({ base, bytes: decodePDFRawStream(st).decode(), subset: /^[A-Z]{6}\+/.test(base), fixed: !!(flags & 1), simple: holder === font, toUni });
    } catch { /* pomiń tę czcionkę */ }
  }
  return out;
}

// ───────── macierze 2D (PDF: wiersze [a b c d e f]; mul(A, B) = najpierw A, potem B) ─────────
export const mul = (A, B) => [
  A[0] * B[0] + A[1] * B[2], A[0] * B[1] + A[1] * B[3],
  A[2] * B[0] + A[3] * B[2], A[2] * B[1] + A[3] * B[3],
  A[4] * B[0] + A[5] * B[2] + B[4], A[4] * B[1] + A[5] * B[3] + B[5],
];
export function inv(M) {
  const det = M[0] * M[3] - M[1] * M[2];
  if (!det) return null;
  const a = M[3] / det, b = -M[1] / det, c = -M[2] / det, d = M[0] / det;
  return [a, b, c, d, -(M[4] * a + M[5] * c), -(M[4] * b + M[5] * d)];
}
const ap = (M, x, y) => [M[0] * x + M[2] * y + M[4], M[1] * x + M[3] * y + M[5]];

// ───────── odczyt treści strony ─────────
const toStr = u8 => { let s = ""; for (let i = 0; i < u8.length; i += 8192) s += String.fromCharCode.apply(null, u8.subarray(i, i + 8192)); return s; };
const toBytes = s => { const u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i) & 255; return u; };

function pageContent(doc, leaf) {
  const parts = [];
  const add = o => {
    const v = doc.context.lookup(o);
    if (!v) return;
    if (v instanceof PDFArray) { for (let i = 0; i < v.size(); i++) add(v.get(i)); return; }
    try { parts.push(toStr(v instanceof PDFRawStream ? decodePDFRawStream(v).decode() : v.getContents())); } catch { /* pomiń uszkodzony strumień */ }
  };
  const c = leaf.get(N("Contents"));
  if (c) add(c);
  return parts.join("\n");
}

/** Rozbija strumień treści na operatory (z położeniem w tekście – do wycinania i podmiany). */
function parseOps(s) {
  const ops = [];
  const n = s.length;
  let i = 0, args = [];
  const ws = c => c === 32 || c === 10 || c === 13 || c === 9 || c === 12 || c === 0;
  const isDelim = c => c === 40 || c === 41 || c === 60 || c === 62 || c === 91 || c === 93 || c === 123 || c === 125 || c === 47 || c === 37;
  const skipStr = () => { // i wskazuje na „(”
    let depth = 1; i++;
    while (i < n && depth) { const d = s.charCodeAt(i); if (d === 92) i += 2; else { if (d === 40) depth++; else if (d === 41) depth--; i++; } }
  };
  while (i < n) {
    const c = s.charCodeAt(i);
    if (ws(c)) { i++; continue; }
    if (c === 37) { while (i < n && s.charCodeAt(i) !== 10 && s.charCodeAt(i) !== 13) i++; continue; }
    const start = i;
    let tok;
    if (c === 40) { skipStr(); tok = { t: "str" }; }
    else if (c === 60 && s.charCodeAt(i + 1) === 60) {
      let depth = 1; i += 2;
      while (i < n && depth) {
        if (s.startsWith("<<", i)) { depth++; i += 2; }
        else if (s.startsWith(">>", i)) { depth--; i += 2; }
        else if (s.charCodeAt(i) === 40) skipStr();
        else i++;
      }
      tok = { t: "dict" };
    } else if (c === 60) { const e = s.indexOf(">", i); i = e < 0 ? n : e + 1; tok = { t: "hex" }; }
    else if (c === 91) {
      let depth = 1; i++;
      while (i < n && depth) { const d = s.charCodeAt(i); if (d === 40) skipStr(); else { if (d === 91) depth++; else if (d === 93) depth--; i++; } }
      tok = { t: "arr" };
    } else if (c === 47) {
      i++; while (i < n && !ws(s.charCodeAt(i)) && !isDelim(s.charCodeAt(i))) i++;
      tok = { t: "name", v: s.slice(start + 1, i) };
    } else if (c === 41 || c === 62 || c === 93 || c === 123 || c === 125) { i++; continue; }
    else {
      while (i < n && !ws(s.charCodeAt(i)) && !isDelim(s.charCodeAt(i))) i++;
      const w = s.slice(start, i);
      tok = /^[+-]?(\d+\.?\d*|\.\d+)$/.test(w) ? { t: "num", v: parseFloat(w) } : { t: "op", v: w };
    }
    tok.start = start; tok.end = i;
    if (tok.t !== "op") { args.push(tok); continue; }
    if (tok.v === "BI") { // obraz w treści: BI … ID <dane> EI
      const id = s.slice(i).search(/[\s]ID[\s]/);
      let end = n;
      if (id >= 0) {
        const from = i + id + 4;
        const m = /[\s]EI(?=[\s]|$)/g; m.lastIndex = from;
        const r = m.exec(s);
        end = r ? r.index + 3 : n;
      }
      i = end;
      ops.push({ op: "BI", args: [], start, end: i });
      args = [];
      continue;
    }
    ops.push({ op: tok.v, args, start: args.length ? args[0].start : start, end: i });
    args = [];
  }
  return ops;
}

/**
 * Obrazy narysowane bezpośrednio na stronie (kolejność jak w pliku).
 * Zwraca { text, images: [{ k, kind, name, ctm, bbox: [x0, y0, x1, y1], start, end }] }; bbox w układzie strony PDF.
 */
export function scanImages(doc, leaf) {
  const text = pageContent(doc, leaf);
  const res = leaf.getInheritableAttribute?.(N("Resources")) ?? leaf.get(N("Resources"));
  const resDict = res ? doc.context.lookupMaybe(res, PDFDict) : null;
  const xo = resDict ? doc.context.lookupMaybe(resDict.get(N("XObject")), PDFDict) : null;
  const images = [];
  let ctm = [1, 0, 0, 1, 0, 0];
  const stack = [];
  const put = (kind, name, o) => {
    const pts = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([x, y]) => ap(ctm, x, y));
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
    images.push({ k: images.length, kind, name, ctm: [...ctm], bbox: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)], start: o.start, end: o.end });
  };
  for (const o of parseOps(text)) {
    if (o.op === "q") stack.push([...ctm]);
    else if (o.op === "Q") { if (stack.length) ctm = stack.pop(); }
    else if (o.op === "cm" && o.args.length === 6 && o.args.every(a => a.t === "num")) ctm = mul(o.args.map(a => a.v), ctm);
    else if (o.op === "Do" && o.args[0]?.t === "name" && xo) {
      const obj = doc.context.lookup(xo.get(N(o.args[0].v)));
      const sub = obj?.dict?.get(N("Subtype"));
      if (sub === N("Image")) put("xobj", o.args[0].v, o);
    } else if (o.op === "BI") put("inline", null, o);
  }
  return { text, images };
}

/** Linie poziome i pionowe narysowane na stronie (ramki tabel, podkreślenia) – do dzielenia tekstu na komórki. */
export function scanRules(doc, leaf) {
  const text = pageContent(doc, leaf);
  const hs = [], vs = [];
  let ctm = [1, 0, 0, 1, 0, 0], segs = [], cur = null, start = null;
  const stack = [];
  const num = o => o.args.every(a => a.t === "num") ? o.args.map(a => a.v) : null;
  const line = (p, q, force) => {
    const dx = q[0] - p[0], dy = q[1] - p[1];
    if (Math.abs(dy) < 0.8 && Math.abs(dx) > 3) hs.push({ y: (p[1] + q[1]) / 2, x0: Math.min(p[0], q[0]), x1: Math.max(p[0], q[0]) });
    else if (Math.abs(dx) < 0.8 && Math.abs(dy) > 3) vs.push({ x: (p[0] + q[0]) / 2, y0: Math.min(p[1], q[1]), y1: Math.max(p[1], q[1]) });
  };
  const paint = (stroke, fill) => {
    for (const g of segs) {
      if (g.re) {
        const [a, b, c, d] = g.re, w = Math.abs(c[0] - a[0]), h = Math.abs(d[1] - a[1]);
        if (fill && !stroke) { // cienki wypełniony prostokąt to po prostu linia
          if (h <= 2.5 && w > 3) line([Math.min(a[0], c[0]), (a[1] + d[1]) / 2], [Math.max(a[0], c[0]), (a[1] + d[1]) / 2]);
          else if (w <= 2.5 && h > 3) line([(a[0] + c[0]) / 2, Math.min(a[1], d[1])], [(a[0] + c[0]) / 2, Math.max(a[1], d[1])]);
        } else if (stroke) { line(a, g.re[1]); line(g.re[1], c); line(c, d); line(d, a); }
      } else if (stroke) line(g.p, g.q);
    }
  };
  for (const o of parseOps(text)) {
    const a = o.args;
    switch (o.op) {
      case "q": stack.push([...ctm]); break;
      case "Q": if (stack.length) ctm = stack.pop(); break;
      case "cm": { const v = num(o); if (v?.length === 6) ctm = mul(v, ctm); break; }
      case "m": { const v = num(o); if (v?.length === 2) { cur = ap(ctm, v[0], v[1]); start = cur; } break; }
      case "l": { const v = num(o); if (v?.length === 2 && cur) { const q = ap(ctm, v[0], v[1]); segs.push({ p: cur, q }); cur = q; } break; }
      case "h": if (cur && start) { segs.push({ p: cur, q: start }); cur = start; } break;
            case "re": { const v = num(o); if (v?.length === 4) { const [x, y, w, h] = v; segs.push({ re: [ap(ctm, x, y), ap(ctm, x + w, y), ap(ctm, x + w, y + h), ap(ctm, x, y + h)] }); } break; }
      case "S": case "s": paint(true, false); segs = []; cur = null; break;
      case "B": case "B*": case "b": case "b*": paint(true, true); segs = []; cur = null; break;
      case "f": case "F": case "f*": paint(false, true); segs = []; cur = null; break;
      case "n": segs = []; cur = null; break;
      default: break;
    }
  }
  return { h: hs, v: vs };
}

/**
 * Zmienia obrazy na stronie: edits = [{ k, del: true } | { k, bbox: [x0, y0, x1, y1] }] (k z scanImages).
 * Obraz „usunięty” znika z treści strony, „przesunięty/zmieniony” dostaje dodatkową macierz.
 */
export function applyImageEdits(doc, leaf, edits) {
  const { text, images } = scanImages(doc, leaf);
  const list = [];
  for (const e of edits) {
    const im = images[e.k];
    if (!im) continue;
    if (e.del) { list.push({ start: im.start, end: im.end, rep: "" }); continue; }
    const [bx0, by0, bx1, by1] = im.bbox, [nx0, ny0, nx1, ny1] = e.bbox;
    const bw = bx1 - bx0, bh = by1 - by0;
    if (bw <= 0 || bh <= 0) continue;
    const sx = (nx1 - nx0) / bw, sy = (ny1 - ny0) / bh;
    let T = [sx, 0, 0, sy, nx0 - sx * bx0, ny0 - sy * by0]; // w układzie strony: stary prostokąt → nowy
    if (e.rot) { // obrót wokół środka nowego prostokąta
      const th = (e.rot * Math.PI) / 180, c = Math.cos(th), s = Math.sin(th), cx = (nx0 + nx1) / 2, cy = (ny0 + ny1) / 2;
      T = mul(T, [c, s, -s, c, cx - cx * c + cy * s, cy - cx * s - cy * c]);
    }
    const ci = inv(im.ctm);
    if (!ci) continue;
    const M = mul(mul(im.ctm, T), ci); // macierz „na miejscu” – dodawana tuż przed rysowaniem obrazu
    const f = v => (Math.abs(v) < 1e-9 ? 0 : +v.toFixed(5));
    list.push({ start: im.start, end: im.end, rep: `q ${M.map(f).join(" ")} cm ${text.slice(im.start, im.end)} Q` });
  }
  if (!list.length) return false;
  list.sort((a, b) => b.start - a.start);
  let out = text;
  for (const r of list) out = out.slice(0, r.start) + r.rep + out.slice(r.end);
  const ref = doc.context.register(doc.context.flateStream(toBytes(out)));
  leaf.set(N("Contents"), ref);
  return true;
}

/** Dwa odcinki grotu strzałki na końcu łamanej pts ([[x, y], …]). */
export function arrowSegs(pts, w) {
  if (!pts || pts.length < 2) return [];
  const [x1, y1] = pts[pts.length - 1];
  let k = pts.length - 2, x0 = pts[k][0], y0 = pts[k][1];
  while (k > 0 && Math.hypot(x1 - x0, y1 - y0) < 1) { k--; x0 = pts[k][0]; y0 = pts[k][1]; }
  const a = Math.atan2(y1 - y0, x1 - x0), L = Math.max(8, w * 4.5), sp = 0.45;
  return [0, 1].map(s => { const b = a + Math.PI + (s ? sp : -sp); return [[x1, y1], [x1 + L * Math.cos(b), y1 + L * Math.sin(b)]]; });
}

/** Ramka obiektu (środek, wymiary, kąt w radianach) ↔ prostokąt bez obrotu x0..y1. */
export const frameOf = o => {
  const x0 = Math.min(o.x0, o.x1), x1 = Math.max(o.x0, o.x1), y0 = Math.min(o.y0, o.y1), y1 = Math.max(o.y0, o.y1);
  return { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, w: x1 - x0, h: y1 - y0, th: ((o.rot || 0) * Math.PI) / 180 };
};

// ───────── prawdziwe usuwanie tekstu z treści strony ─────────
const numOf = o => { try { return o && typeof o.asNumber === "function" ? o.asNumber() : NaN; } catch { return NaN; } };

/** Odczytuje argument operatora pokazania tekstu: lista kodów znaków i przesunięć (TJ). */
function readShow(text, o) {
  const items = [];
  const a = o.args[0];
  if (!a) return items;
  const src = text.slice(a.start, a.end);
  const readStr = (i) => { // i na „(”
    const codes = []; let depth = 1; i++;
    while (i < src.length && depth) {
      const c = src[i];
      if (c === "\\") {
        const n = src[i + 1];
        if (/[0-7]/.test(n)) { let m = /^[0-7]{1,3}/.exec(src.slice(i + 1))[0]; codes.push(parseInt(m, 8) & 255); i += 1 + m.length; continue; }
        const map = { n: 10, r: 13, t: 9, b: 8, f: 12 };
        if (n === "\n" || n === "\r") { i += 2; continue; }
        codes.push(n in map ? map[n] : n.charCodeAt(0) & 255); i += 2; continue;
      }
      if (c === "(") depth++; else if (c === ")") { depth--; if (!depth) { i++; break; } }
      codes.push(c.charCodeAt(0) & 255); i++;
    }
    return [codes, i];
  };
  const readHex = (i) => {
    const e = src.indexOf(">", i); const h = src.slice(i + 1, e < 0 ? src.length : e).replace(/\s+/g, "");
    const codes = []; for (let k = 0; k < h.length; k += 2) codes.push(parseInt(h.substr(k, 2).padEnd(2, "0"), 16));
    return [codes, e < 0 ? src.length : e + 1];
  };
  if (a.t === "str") items.push({ codes: readStr(0)[0] });
  else if (a.t === "hex") items.push({ codes: readHex(0)[0] });
  else if (a.t === "arr") {
    let i = 1;
    while (i < src.length) {
      const c = src[i];
      if (c === "(") { const [codes, n] = readStr(i); items.push({ codes }); i = n; }
      else if (c === "<") { const [codes, n] = readHex(i); items.push({ codes }); i = n; }
      else if (/[-+.\d]/.test(c)) { const m = /^[-+]?(\d+\.?\d*|\.\d+)/.exec(src.slice(i)); if (!m) { i++; continue; } items.push({ num: parseFloat(m[0]) }); i += m[0].length; }
      else i++;
    }
  }
  return items;
}

/** Szerokości znaków czcionki (1/1000 rozmiaru) albo null, gdy nie da się ich ustalić. */
async function fontInfo(doc, fd, std) {
  const ctx = doc.context;
  const sub = fd.get(N("Subtype"))?.toString();
  if (sub === "/Type0") {
    const enc = fd.get(N("Encoding"))?.toString();
    if (enc !== "/Identity-H") return null;
    const arr = ctx.lookupMaybe(fd.get(N("DescendantFonts")), PDFArray);
    const df = arr && ctx.lookupMaybe(arr.get(0), PDFDict);
    if (!df) return null;
    const dw = numOf(ctx.lookupMaybe(df.get(N("DW")), PDFNumberCls)) || 1000;
    const W = ctx.lookupMaybe(df.get(N("W")), PDFArray);
    const map = new Map();
    if (W) {
      for (let i = 0; i < W.size();) {
        const c = numOf(ctx.lookup(W.get(i)));
        const nx = ctx.lookup(W.get(i + 1));
        if (nx instanceof PDFArray) { for (let k = 0; k < nx.size(); k++) map.set(c + k, numOf(ctx.lookup(nx.get(k)))); i += 2; }
        else { const c2 = numOf(nx), w = numOf(ctx.lookup(W.get(i + 2))); for (let k = c; k <= c2 && k - c < 70000; k++) map.set(k, w); i += 3; }
      }
    }
    return { two: true, width: code => map.get(code) ?? dw };
  }
  const widths = ctx.lookupMaybe(fd.get(N("Widths")), PDFArray);
  if (widths) {
    const fc = numOf(ctx.lookupMaybe(fd.get(N("FirstChar")), PDFNumberCls)) || 0;
    const arr = []; for (let i = 0; i < widths.size(); i++) arr.push(numOf(ctx.lookup(widths.get(i))));
    const desc = ctx.lookupMaybe(fd.get(N("FontDescriptor")), PDFDict);
    const mw = (desc && numOf(ctx.lookupMaybe(desc.get(N("MissingWidth")), PDFNumberCls))) || 0;
    return { two: false, width: code => { const w = arr[code - fc]; return code >= fc && Number.isFinite(w) ? w : mw; } };
  }
  const base = (fd.get(N("BaseFont"))?.toString() || "").replace(/^\/([A-Z]{6}\+)?/, "");
  const bold = /Bold|Black|Heavy/i.test(base), ital = /Italic|Oblique/i.test(base);
  let name = null;
  if (/Courier|Mono/i.test(base)) name = bold && ital ? "Courier-BoldOblique" : bold ? "Courier-Bold" : ital ? "Courier-Oblique" : "Courier";
  else if (/Times|Serif/i.test(base) && !/Sans/i.test(base)) name = bold && ital ? "Times-BoldItalic" : bold ? "Times-Bold" : ital ? "Times-Italic" : "Times-Roman";
  else if (/Helvetica|Arial/i.test(base)) name = bold && ital ? "Helvetica-BoldOblique" : bold ? "Helvetica-Bold" : ital ? "Helvetica-Oblique" : "Helvetica";
  if (!name) return null;
  if (!std.has(name)) std.set(name, await std.doc.embedFont(name));
  const f = std.get(name);
  return { two: false, width: code => (code >= 32 && code < 127 ? f.widthOfTextAtSize(String.fromCharCode(code), 1000) : 556) };
}

/**
 * Usuwa z treści strony tekst, którego początek leży w którymś z prostokątów rects (układ PDF).
 * Gdy da się ustalić szerokości znaków, polecenie pokazania tekstu jest zastępowane samym przesunięciem
 * (reszta tekstu zostaje na swoim miejscu). W pozostałych przypadkach tekst jest ukrywany (tryb 3 – niewidoczny).
 * Zwraca zbiór indeksów prostokątów, w których coś zmieniono. Tekst w obiektach formularza (Form XObject) nie jest ruszany.
 */
export async function removeText(doc, leaf, rects) {
  const text = pageContent(doc, leaf);
  const ops = parseOps(text);
  const I = [1, 0, 0, 1, 0, 0];
  const res = leaf.getInheritableAttribute?.(N("Resources")) ?? leaf.get(N("Resources"));
  const resDict = res ? doc.context.lookupMaybe(res, PDFDict) : null;
  const fonts = resDict ? doc.context.lookupMaybe(resDict.get(N("Font")), PDFDict) : null;
  const std = new Map(); std.doc = await PDFDocument.create();
  const infos = new Map();
  const getInfo = async name => {
    if (!infos.has(name)) {
      let inf = null;
      try { const fd = fonts && doc.context.lookupMaybe(fonts.get(N(name)), PDFDict); if (fd) inf = await fontInfo(doc, fd, std); } catch { inf = null; }
      infos.set(name, inf);
    }
    return infos.get(name);
  };
  let ctm = I, tm = I, tlm = I, tl = 0, last = -1, positioned = true;
  let g = { tr: 0, font: null, fs: 0, tc: 0, tw: 0, tz: 100 };
  const stack = [];
  const hit = m => {
    const [x, y] = ap(mul(m, ctm), 0, 0);
    return rects.findIndex(r => x >= r.x0 - 1 && x <= r.x1 + 1 && y >= r.y0 - 1 && y <= r.y1 + 1);
  };
  const edits = [], matched = new Set();
  const nums = o => o.args.map(a => a.v);
  for (const o of ops) {
    const a = o.args;
    switch (o.op) {
      case "q": stack.push([ctm, { ...g }]); break;
      case "Q": if (stack.length) [ctm, g] = stack.pop(); break;
      case "cm": if (a.length === 6) ctm = mul(nums(o), ctm); break;
      case "BT": tm = tlm = I; positioned = true; break;
      case "Tm": if (a.length === 6) { tm = tlm = nums(o); positioned = true; } break;
      case "Td": case "TD": if (a.length === 2) { const [tx, ty] = nums(o); if (o.op === "TD") tl = -ty; tlm = mul([1, 0, 0, 1, tx, ty], tlm); tm = tlm; positioned = true; } break;
      case "TL": if (a.length === 1) tl = a[0].v; break;
      case "T*": tlm = mul([1, 0, 0, 1, 0, -tl], tlm); tm = tlm; positioned = true; break;
      case "Tr": if (a.length === 1) g.tr = a[0].v; break;
      case "Tf": if (a.length === 2 && a[0].t === "name") { g.font = a[0].v; g.fs = a[1].v; } break;
      case "Tc": if (a.length === 1) g.tc = a[0].v; break;
      case "Tw": if (a.length === 1) g.tw = a[0].v; break;
      case "Tz": if (a.length === 1) g.tz = a[0].v; break;
      case "Tj": case "TJ": case "'": case '"': {
        const simple = o.op === "Tj" || o.op === "TJ";
        if (!simple) { tlm = mul([1, 0, 0, 1, 0, -tl], tlm); tm = tlm; positioned = true; }
        // szerokość pokazywanego tekstu (jeśli da się ją ustalić)
        let tx = null;
        if (g.font && g.fs) {
          const inf = await getInfo(g.font);
          if (inf) {
            const th = g.tz / 100;
            tx = 0;
            for (const it of readShow(text, o)) {
              if (it.num !== undefined) tx -= (it.num / 1000) * g.fs * th;
              else if (inf.two) for (let k = 0; k + 1 < it.codes.length; k += 2) tx += ((inf.width((it.codes[k] << 8) | it.codes[k + 1]) / 1000) * g.fs + g.tc) * th;
              else for (const c of it.codes) tx += ((inf.width(c) / 1000) * g.fs + g.tc + (c === 32 ? g.tw : 0)) * th;
            }
            if (!Number.isFinite(tx)) tx = null;
          }
        }
        const idx = (positioned || tx !== null) ? hit(tm) : last;
        positioned = false;
        const adv = tx;
        if (idx >= 0) {
          matched.add(idx);
          let rep;
          if (simple && adv !== null) {
            const adj = (-adv * 1000) / (g.fs * (g.tz / 100));
            rep = Math.abs(adj) < 1e-6 ? "" : `[${adj.toFixed(3)}] TJ`;
          } else rep = `3 Tr ${text.slice(o.start, o.end)} ${g.tr} Tr`;
          edits.push({ start: o.start, end: o.end, rep });
        }
        last = idx;
        if (adv !== null) tm = mul([1, 0, 0, 1, adv, 0], tm);
        break;
      }
      default: break;
    }
  }
  if (edits.length) {
    edits.sort((x, y) => y.start - x.start);
    let out = text;
    for (const r of edits) out = out.slice(0, r.start) + r.rep + out.slice(r.end);
    leaf.set(N("Contents"), doc.context.register(doc.context.flateStream(toBytes(out))));
  }
  return matched;
}

const hexRgb = h => {
  const m = /^#?([0-9a-f]{6})$/i.exec(h || "");
  const v = m ? parseInt(m[1], 16) : 0;
  return rgb(((v >> 16) & 255) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255);
};

/**
 * Nanosi zmiany na gotowy dokument. list[i].ov dotyczy strony i (patrz app.js: p.ov).
 * io: { fontkit, loadFont(nazwaPliku) → Uint8Array, imageBytes(id) → Uint8Array }
 */
export async function applyEdits(doc, list, io) {
  const pages = doc.getPages();
  const fonts = new Map();
  const images = new Map();
  let kitDone = false;
  const getFont = async (family, b, i) => {
    const key = fontFileKey(family, b, i);
    const file = fontFile(key);
    if (!fonts.has(file)) {
      if (!kitDone) { doc.registerFontkit(io.fontkit); kitDone = true; }
      fonts.set(file, await doc.embedFont(await io.loadFont(file), { subset: true }));
    }
    return fonts.get(file);
  };
  for (let i = 0; i < list.length; i++) {
    const ov = list[i].ov;
    if (!ov?.length) continue;
    const page = pages[i];
    const ie = ov.filter(o => o.t === "imgedit").map(o => (o.del ? { k: o.k, del: true } : { k: o.k, bbox: o.bbox, rot: o.rot || 0 }));
    if (ie.length) applyImageEdits(doc, page.node, ie);
    // Zapisuj wartość do rzeczywistego pola AcroForm, zamiast usuwać widżet.
    // Weryfikuj, że pole należy do tej strony (np. po połączeniu dokumentów).
    for (const o of ov.filter(o => o.fieldRect)) {
      const form = doc.getForm(), annots = page.node.Annots()?.asArray() || [];
      const matchingWidget = f => f?.acroField.getWidgets().find(w => {
        if (!annots.some(ref => doc.context.lookup(ref) === w.dict)) return false;
        const r = w.getRectangle(), box = [r.x, r.y, r.x + r.width, r.y + r.height];
        return o.fieldRect.every((v, i) => Math.abs(v - box[i]) < 0.6);
      });
      let field = form.getFieldMaybe(o.fieldName);
      if (!matchingWidget(field)) {
        const candidates = form.getFields().filter(matchingWidget);
        field = candidates.length === 1 ? candidates[0] : null;
      }
      if (!field) throw new Error("Cannot edit disconnected form field: " + (o.fieldName || o.field));
      if (field.isReadOnly()) throw new Error("Read-only form field: " + o.fieldName);
      if (field instanceof PDFTextField) {
        field.setText(o.text || "");
        field.updateAppearances(await getFont("sans", false, false));
      } else if (field instanceof PDFCheckBox) {
        if (o.fieldChecked) field.check(); else field.uncheck();
      } else if (field instanceof PDFRadioGroup) {
        if (o.fieldChecked === false) continue; // wizualnie odznaczony widżet tej samej grupy
        // PDF.js raportuje stan widżetu (np. /0), niekoniecznie wartość eksportową (np. "Tak").
        const widgets = field.acroField.getWidgets();
        const index = widgets.findIndex(w => w.dict === matchingWidget(field).dict);
        const exports = field.acroField.getExportValues();
        const value = exports?.[index]?.decodeText() ?? widgets[index]?.getOnValue()?.decodeText();
        if (value == null || !field.getOptions().includes(value)) throw new Error("Unknown radio option: " + o.fieldName);
        field.select(value);
      } else if (field instanceof PDFDropdown || field instanceof PDFOptionList) {
        const values = o.fieldValues ?? (o.text ? [o.text] : []);
        // pdf-lib traktuje wyświetlane etykiety jak wartości; nie zmieniaj flag ani znaczenia
        // formularza, gdy dokument używa niestandardowego odwzorowania wartości eksportowych.
        const opts = field.acroField.getOptions().map(x => ({
          value: x.value.decodeText(), label: (x.display ?? x.value).decodeText(),
        }));
        if (values.some(v => !opts.some(x => x.value === v && x.label === v))) throw new Error("Unsupported or invalid choice value: " + o.fieldName);
        if (values.length > 1 && !field.isMultiselect()) throw new Error("Field does not allow multiple choices: " + o.fieldName);
        if (values.length) field.select(values); else field.clear();
        field.updateAppearances(await getFont("sans", false, false));
      } else throw new Error("Unsupported form field: " + o.fieldName);
    }
    const covers = ov.filter(o => o.t === "text" && o.cover && !o.fieldRect);
    const done = covers.length ? await removeText(doc, page.node, covers.map(o => o.cover)) : new Set();
    for (const o of ov) {
      if (o.fieldRect) continue; // pole ma własny wygląd, wygenerowany wyżej
      if (o.t === "text") {
        if (o.cover && !done.has(covers.indexOf(o))) {
          const c = o.cover;
          page.drawRectangle({ x: c.x0, y: c.y0, width: c.x1 - c.x0, height: c.y1 - c.y0, color: hexRgb(c.color) });
        }
        if (!o.text) continue;
        const font = await getFont(o.font, o.b, o.i);
        if (!isSrc(o.font)) {
          const lines = wrapLines(o.text, o.w, t => font.widthOfTextAtSize(t, o.size));
          page.drawText(lines.join("\n"), {
            x: o.x, y: o.y, size: o.size, font, color: hexRgb(o.color), lineHeight: lineH(o),
            rotate: degrees(o.rot || 0),
          });
          continue;
        }
        // czcionka z pliku zwykle ma tylko litery użyte w dokumencie – brakujące znaki rysujemy zamiennikiem, resztę oryginałem
        const cs = new Set(font.getCharacterSet());
        const fb = await getFont(io.srcFallback?.(o.font) || "sans", o.b, o.i);
        const runs = str => {
          const out = [];
          for (const ch of str) {
            const f = cs.has(ch.codePointAt(0)) ? font : fb;
            const last = out[out.length - 1];
            if (last && last.f === f) last.t += ch; else out.push({ f, t: ch });
          }
          return out;
        };
        const widthOf = str => runs(str).reduce((acc, r) => acc + r.f.widthOfTextAtSize(r.t, o.size), 0);
        const th = ((o.rot || 0) * Math.PI) / 180, cos = Math.cos(th), sin = Math.sin(th), lh = lineH(o);
        wrapLines(o.text, o.w, widthOf).forEach((ln, k) => {
          let dx = 0;
          for (const r of runs(ln)) {
            page.drawText(r.t, { x: o.x + sin * k * lh + cos * dx, y: o.y - cos * k * lh + sin * dx, size: o.size, font: r.f, color: hexRgb(o.color), rotate: degrees(o.rot || 0) });
            dx += r.f.widthOfTextAtSize(r.t, o.size);
          }
        });
      } else if (o.t === "rect") {
        const f = frameOf(o), c = Math.cos(f.th), s = Math.sin(f.th), fill = o.fill !== false;
        const col = hexRgb(o.color), op = o.alpha ?? 1;
        if (o.kind === "ellipse") {
          page.drawEllipse({ x: f.cx, y: f.cy, xScale: f.w / 2, yScale: f.h / 2, rotate: degrees(o.rot || 0),
            ...(fill ? { color: col, opacity: op } : { borderColor: col, borderWidth: o.sw || 2, borderOpacity: op }) });
        } else {
          page.drawRectangle({ x: f.cx - (f.w / 2) * c + (f.h / 2) * s, y: f.cy - (f.w / 2) * s - (f.h / 2) * c, width: f.w, height: f.h, rotate: degrees(o.rot || 0),
            ...(fill ? { color: col, opacity: op } : { borderColor: col, borderWidth: o.sw || 2, borderOpacity: op }) });
        }
      } else if (o.t === "ink") {
        const c = hexRgb(o.color);
        const pts = o.pts.length === 1 ? [o.pts[0], [o.pts[0][0] + 0.01, o.pts[0][1]]] : o.pts;
        for (let k = 1; k < pts.length; k++) {
          page.drawLine({ start: { x: pts[k - 1][0], y: pts[k - 1][1] }, end: { x: pts[k][0], y: pts[k][1] }, thickness: o.w, color: c, lineCap: LineCapStyle.Round });
        }
        if (o.arrow) for (const [p0, p1] of arrowSegs(o.pts, o.w)) page.drawLine({ start: { x: p0[0], y: p0[1] }, end: { x: p1[0], y: p1[1] }, thickness: o.w, color: c, lineCap: LineCapStyle.Round });
      } else if (o.t === "img") {
        if (!images.has(o.data)) {
          const bytes = io.imageBytes(o.data);
          images.set(o.data, imageKind(bytes) === "jpg" ? await doc.embedJpg(bytes) : await doc.embedPng(bytes));
        }
        const f = frameOf(o), c = Math.cos(f.th), s = Math.sin(f.th);
        page.drawImage(images.get(o.data), { x: f.cx - (f.w / 2) * c + (f.h / 2) * s, y: f.cy - (f.w / 2) * s - (f.h / 2) * c, width: f.w, height: f.h, rotate: degrees(o.rot || 0) });
      }
    }
  }
}
function fontFileKey(family, b, i) { return fontKey(family, !!b, !!i); }
