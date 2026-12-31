// PDF Editor by Paker – dodatkowe operacje na stronach (pdf-lib). Bez interfejsu – można testować osobno.
import {
  PDFDocument, StandardFonts, rgb, degrees, PDFName, PDFDict, PDFArray, PDFRef, PDFStream, PDFNumber,
} from "./lib/pdf-lib.esm.min.js";

const N = s => PDFName.of(s);
const MM = 72 / 25.4;
/** Rozmiary kartek w punktach (pionowo). */
export const SHEETS = { a3: [841.89, 1190.55], a4: [595.28, 841.89], a5: [419.53, 595.28], letter: [612, 792], legal: [612, 1008] };

export function frame(page) {
  const b = page.getCropBox(), rot = ((page.getRotation().angle % 360) + 360) % 360;
  return { x: b.x, y: b.y, w: b.width, h: b.height, rot, vw: rot % 180 ? b.height : b.width, vh: rot % 180 ? b.width : b.height };
}
function toPdf(f, vx, vy) {
  switch (f.rot) {
    case 90: return [f.x + f.w - vy, f.y + vx];
    case 180: return [f.x + f.w - vx, f.y + f.h - vy];
    case 270: return [f.x + vy, f.y + f.h - vx];
    default: return [f.x + vx, f.y + vy];
  }
}
const num = n => String(Math.round(n * 10000) / 10000);
function wrap(doc, page, before, after) {
  const ctx = doc.context, one = s => ctx.register(ctx.stream(s));
  page.node.normalize();
  if (!page.node.Contents()) page.node.set(N("Contents"), ctx.obj([]));
  const c = page.node.Contents(), list = ctx.obj([]);
  list.push(one(before + "\n"));
  for (let i = 0; i < c.size(); i++) list.push(c.get(i));
  list.push(one("\n" + after));
  page.node.set(N("Contents"), list);
}
const wanted = (doc, set) => doc.getPages().map((page, i) => ({ page, i })).filter(x => !set || set.has(x.i));

/** Przycina widoczny obszar. cut(i) → marginesy {t,r,b,l} w punktach, tak jak stronę widać; albo null. */
export function cropPages(doc, cut, set) {
  let n = 0;
  for (const { page, i } of wanted(doc, set)) {
    const c = cut(i), f = frame(page);
    if (!c || c.l + c.r > f.vw - 18 || c.t + c.b > f.vh - 18 || !(c.l || c.r || c.t || c.b)) continue;
    const a = toPdf(f, c.l, c.b), b = toPdf(f, f.vw - c.r, f.vh - c.t);
    const x = Math.min(a[0], b[0]), y = Math.min(a[1], b[1]);
    page.setCropBox(x, y, Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
    for (const k of ["TrimBox", "ArtBox", "BleedBox"]) page.node.delete(N(k));
    n++;
  }
  return n;
}
export const mm = v => v * MM;

/** Zmienia rozmiar kartki; treść jest skalowana i wyśrodkowana, a orientacja strony zostaje. */
export function resizePages(doc, sheet, set) {
  const size = SHEETS[sheet];
  for (const { page } of wanted(doc, set)) {
    const f = frame(page);
    let [vw, vh] = size; if (f.vw > f.vh) [vw, vh] = [vh, vw];
    const [W, H] = f.rot % 180 ? [vh, vw] : [vw, vh];
    const s = Math.min(W / f.w, H / f.h);
    wrap(doc, page, `q ${num(s)} 0 0 ${num(s)} 0 0 cm ${num(f.x)} ${num(f.y)} ${num(f.w)} ${num(f.h)} re W n`, "Q");
    page.scaleAnnotations(s, s);
    const x = (f.x + f.w / 2) * s - W / 2, y = (f.y + f.h / 2) * s - H / 2;
    for (const k of ["CropBox", "TrimBox", "ArtBox", "BleedBox"]) page.node.delete(N(k));
    page.setMediaBox(x, y, W, H);
  }
}

/** Wtapia w stronę widoczne adnotacje i pola formularza: zostaje sam wygląd. Odnośniki zostają klikalne. */
export function flatten(doc) {
  const ctx = doc.context;
  let n = 0;
  // wartości wpisane, ale bez narysowanego wyglądu
  if (doc.catalog.get(N("AcroForm"))) { try { doc.getForm().updateFieldAppearances(); } catch { /* zostaje wygląd z pliku */ } }
  for (const page of doc.getPages()) {
    const annots = page.node.Annots();
    if (!annots) continue;
    const keep = [], ops = [];
    for (const ref of annots.asArray()) {
      const a = ctx.lookupMaybe(ref, PDFDict);
      if (!a) continue;
      const sub = a.get(N("Subtype"));
      if (sub === N("Link")) { keep.push(ref); continue; }
      n++;
      const flags = ctx.lookup(a.get(N("F")))?.asNumber?.() || 0;
      if (flags & 2 || flags & 32 || sub === N("Popup")) continue; // ukryte
      let ap = ctx.lookupMaybe(a.get(N("AP")), PDFDict)?.get(N("N"));
      let form = ap && ctx.lookup(ap);
      if (form instanceof PDFDict) { const as = a.get(N("AS")); ap = as && form.get(as); form = ap && ctx.lookup(ap); }
      if (!(form instanceof PDFStream)) continue;
      const nums = v => { const o = ctx.lookup(v); return o instanceof PDFArray ? o.asArray().map(x => ctx.lookup(x)?.asNumber?.() ?? 0) : null; };
      const rect = nums(a.get(N("Rect"))), box = nums(form.dict.get(N("BBox"))), m = nums(form.dict.get(N("Matrix"))) || [1, 0, 0, 1, 0, 0];
      if (!rect || !box) continue;
      const pts = [[box[0], box[1]], [box[2], box[1]], [box[2], box[3]], [box[0], box[3]]].map(([x, y]) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]);
      const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
      const bx = Math.min(...xs), by = Math.min(...ys), bw = Math.max(...xs) - bx, bh = Math.max(...ys) - by;
      const rx = Math.min(rect[0], rect[2]), ry = Math.min(rect[1], rect[3]), rw = Math.abs(rect[2] - rect[0]), rh = Math.abs(rect[3] - rect[1]);
      if (!bw || !bh || !rw || !rh) continue;
      form.dict.set(N("Type"), N("XObject")); form.dict.set(N("Subtype"), N("Form"));
      const name = page.node.newXObject("PkFlat", ap instanceof PDFRef ? ap : ctx.register(form));
      const sx = rw / bw, sy = rh / bh;
      ops.push(`q ${num(sx)} 0 0 ${num(sy)} ${num(rx - bx * sx)} ${num(ry - by * sy)} cm ${name.asString()} Do Q`);
    }
    if (ops.length) wrap(doc, page, "q", "Q\n" + ops.join("\n"));
    if (keep.length) page.node.set(N("Annots"), ctx.obj(keep)); else page.node.delete(N("Annots"));
  }
  doc.catalog.delete(N("AcroForm"));
  return n;
}

/** Odcienie szarości bez zamiany stron na obraz: tekst nadal da się zaznaczać i szukać. */
export function grayPages(doc, set) {
  const ctx = doc.context;
  const gs = ctx.register(ctx.obj({ Type: "ExtGState", BM: "Saturation", ca: 1, CA: 1, SMask: "None" }));
  for (const { page } of wanted(doc, set)) {
    const f = frame(page);
    page.node.normalize();
    const name = page.node.newExtGState("PkGray", gs);
    // biały prostokąt w trybie „nasycenie” zabiera kolor temu, co jest pod nim
    wrap(doc, page, "q", `Q q ${name.asString()} gs 1 1 1 rg ${num(f.x)} ${num(f.y)} ${num(f.w)} ${num(f.h)} re f Q`);
    if (!page.node.get(N("Group"))) page.node.set(N("Group"), ctx.obj({ Type: "Group", S: "Transparency", CS: "DeviceRGB" }));
  }
}

/** Kolejność stron w broszurze: [lewa, prawa] dla każdej strony kartki; -1 to puste miejsce. */
export function bookletOrder(count) {
  const n = Math.ceil(count / 4) * 4, at = i => (i < count ? i : -1), out = [];
  for (let i = 0; i < n / 2; i += 2) out.push([at(n - 1 - i), at(i)], [at(i + 1), at(n - 2 - i)]);
  return out;
}

const GRID = { 2: [2, 1], 4: [2, 2], 6: [3, 2], 9: [3, 3], 16: [4, 4] };
/** Kilka stron na kartce. o = {per, sheet, border, booklet}. Zwraca nowy dokument. */
export async function nUp(doc, o) {
  flatten(doc);
  const pages = doc.getPages(), out = await PDFDocument.create();
  const frames = pages.map(frame);
  for (const p of pages) { p.node.normalize(); if (!p.node.Contents()) p.node.set(N("Contents"), doc.context.obj([doc.context.register(doc.context.stream(" "))])); }
  const emb = await out.embedPages(pages, frames.map(f => ({ left: f.x, bottom: f.y, right: f.x + f.w, top: f.y + f.h })));
  const wide = frames.filter(f => f.vw > f.vh).length > frames.length / 2;
  let [cols, rows] = GRID[o.booklet ? 2 : o.per];
  let [W, H] = SHEETS[o.sheet];
  if ((cols !== rows) !== wide) [W, H] = [H, W];
  if (cols !== rows && wide) [cols, rows] = [rows, cols];
  const m = o.booklet ? 0 : 14, gap = o.booklet ? 0 : 8;
  const cw = (W - 2 * m - gap * (cols - 1)) / cols, ch = (H - 2 * m - gap * (rows - 1)) / rows;
  const sheets = o.booklet ? bookletOrder(pages.length)
    : Array.from({ length: Math.ceil(pages.length / o.per) }, (_, s) => Array.from({ length: o.per }, (_, k) => (s * o.per + k < pages.length ? s * o.per + k : -1)));
  for (const list of sheets) {
    const page = out.addPage([W, H]);
    list.forEach((idx, k) => {
      if (idx < 0) return;
      const f = frames[idx], s = Math.min(cw / f.vw, ch / f.vh), w = f.vw * s, h = f.vh * s;
      const x = m + (k % cols) * (cw + gap) + (cw - w) / 2, y = H - m - (Math.floor(k / cols) + 1) * ch - Math.floor(k / cols) * gap + (ch - h) / 2;
      const [ox, oy] = { 0: [x, y], 90: [x, y + h], 180: [x + w, y + h], 270: [x + w, y] }[f.rot];
      page.drawPage(emb[idx], { x: ox, y: oy, xScale: s, yScale: s, rotate: degrees(-f.rot) });
      if (o.border) page.drawRectangle({ x, y, width: w, height: h, borderWidth: 0.5, borderColor: rgb(0.6, 0.6, 0.6) });
    });
  }
  out.setTitle(doc.getTitle() || ""); out.setAuthor(doc.getAuthor() || "");
  return out;
}

/** Tekst nagłówka lub stopki z podstawionymi polami {n} {t} {d} {f}. */
export const fillFields = (s, n, total, date, file) => s.replace(/\{([ntdf])\}/g, (_, k) => ({ n, t: total, d: date, f: file })[k]);

/** Nagłówek i stopka. o = {top, bottom, align: l|c|r, size, date, file, set, io:{fontkit, loadFont}, png(text)} */
export async function headerFooter(doc, o) {
  doc.registerFontkit(o.io.fontkit);
  const font = await doc.embedFont(await o.io.loadFont("Arimo_400Regular.ttf"), { subset: true });
  const known = new Set(font.getCharacterSet()), all = doc.getPages();
  for (const { page, i } of wanted(doc, o.set)) {
    const f = frame(page), margin = Math.max(18, Math.min(f.vw, f.vh) * 0.04);
    for (const [where, raw] of [["t", o.top], ["b", o.bottom]]) {
      const text = fillFields(raw || "", i + 1, all.length, o.date, o.file).trim();
      if (!text) continue;
      let size = o.size, w, img = null;
      if ([...text].every(c => known.has(c.codePointAt(0)))) w = font.widthOfTextAtSize(text, size);
      else { const p = await o.png(text); img = await doc.embedPng(p.png); w = size * 1.4 * p.ratio; } // pismo spoza czcionki, np. chińskie
      const room = f.vw - 2 * margin;
      if (w > room) { size *= room / w; w = room; }
      const vx = o.align === "l" ? margin : o.align === "r" ? f.vw - margin - w : (f.vw - w) / 2;
      const vy = where === "t" ? f.vh - margin - size * 0.75 : margin;
      const [x, y] = toPdf(f, vx, vy);
      if (img) page.drawImage(img, { x, y, width: w, height: size * 1.4, rotate: degrees(f.rot) });
      else page.drawText(text, { x, y, size, font, color: rgb(0.15, 0.15, 0.15), rotate: degrees(f.rot) });
    }
  }
}

/** Nowa kolejność stron: reverse, interleave (najpierw przody, potem tyły), interleaveRev (tyły od końca), oddEven. */
export function reorder(count, mode) {
  const a = [...Array(count).keys()], half = Math.ceil(count / 2);
  if (mode === "reverse") return a.reverse();
  if (mode === "oddEven") return [...a.filter(i => i % 2 === 0), ...a.filter(i => i % 2)];
  const front = a.slice(0, half), back = a.slice(half);
  if (mode === "interleaveRev") back.reverse();
  return front.flatMap((x, i) => (i < back.length ? [x, back[i]] : [x]));
}

/** Prostokąt treści na obrazie strony (RGBA). Zwraca {l,t,r,b} jako ułamki marginesów albo null, gdy strona jest pusta. */
export function contentBox(data, w, h, limit = 235) {
  let x0 = w, y0 = h, x1 = -1, y1 = -1, dark = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4;
    if (data[i] < limit || data[i + 1] < limit || data[i + 2] < limit) {
      dark++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
  }
  if (dark <= w * h * 0.00005) return null; // pojedyncze paprochy ze skanera
  return { l: x0 / w, t: y0 / h, r: (w - 1 - x1) / w, b: (h - 1 - y1) / h, dark: dark / (w * h) };
}
