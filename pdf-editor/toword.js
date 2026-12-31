// PDF Editor by Paker – zamiana PDF na dokument Worda: odczyt stron, skany (OCR), wycinanie obrazów, zapis .docx.
import { readPage, charsFromOcr } from "./pageread.js";
import { buildDocument } from "./layout.js";
import { writeDocx } from "./docx.js";

const canvas = (w, h) => Object.assign(document.createElement("canvas"), { width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(h)) });

/** Rozpoznaje pismo na stronie bez tekstu. ocr(canvas) → bloki Tesseracta. */
export async function ocrPage(page, turn, ocr) {
  const rotation = (page.rotate + turn + 360) % 360, k = Math.min(4, Math.max(1.5, 2600 / page.getViewport({ scale: 1, rotation }).width));
  const vp = page.getViewport({ scale: k, rotation }), c = canvas(vp.width, vp.height), g = c.getContext("2d", { willReadFrequently: true });
  g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height);
  await page.render({ canvas: c, canvasContext: g, viewport: vp }).promise;
  try { return charsFromOcr(await ocr(c), k); } finally { c.width = c.height = 0; }
}
/** Skan albo plik, w którym litery nie mają podanego znaczenia (kopiują się jako krzaczki). */
export const isScan = p => p.bad > 0.25 * (p.chars.length + p.bad) && p.bad > 20 || p.chars.length < 5 && p.images.some(i => (i.b[2] - i.b[0]) * (i.b[3] - i.b[1]) > 0.3 * p.w * p.h);

/** Czyta stronę; gdy całe pismo leży bokiem, obraca ją tak, żeby dało się czytać. */
export async function readUpright(page, OPS) {
  let p = await readPage(page, OPS), turn = 0;
  const count = new Map(); for (const c of p.chars) { const r = (Math.round(c.rot / 90) * 90 + 360) % 360; count.set(r, (count.get(r) || 0) + 1); }
  const top = [...count].sort((a, b) => b[1] - a[1])[0];
  if (top && top[0] && top[1] > 0.8 * p.chars.length && p.chars.length > 20) { turn = (360 - top[0]) % 360; p = await readPage(page, OPS, turn); }
  p.turn = turn;
  return p;
}

/** Fragment strony jako obraz. */
async function cut(page, turn, q, b) {
  const w = b[2] - b[0], h = b[3] - b[1];
  let scale = q.art ? 3 : 2.5;
  if (q.obj?.kind === "obj") { const o = await new Promise(r => { const k = setTimeout(() => r(null), 8000); const s = String(q.obj.obj).startsWith("g_") ? page.commonObjs : page.objs; s.get(q.obj.obj, x => { clearTimeout(k); r(x); }); }).catch(() => null); if (o?.width) scale = Math.min(4.2, Math.max(1, Math.max(o.width, o.height) / Math.max(w, h))); }
  scale = Math.min(scale, Math.sqrt(12e6 / (w * h)), 6000 / Math.max(w, h));
  const vp = page.getViewport({ scale, rotation: (page.rotate + turn + 360) % 360, offsetX: -b[0] * scale, offsetY: -b[1] * scale }), c = canvas(w * scale, h * scale), g = c.getContext("2d", { willReadFrequently: true });
  g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height);
  await page.render({ canvas: c, canvasContext: g, viewport: vp }).promise;
  return encode(c, g);
}
async function encode(c, g) {
  // zdjęcie → JPG, rysunek z małą liczbą kolorów → PNG
  const d = g.getImageData(0, 0, c.width, c.height).data, seen = new Set(), step = Math.max(1, Math.floor(d.length / 4 / 6000)) * 4;
  for (let i = 0; i < d.length; i += step) seen.add((d[i] >> 3) << 10 | (d[i + 1] >> 3) << 5 | d[i + 2] >> 3);
  const photo = c.width * c.height > 40000 && seen.size > 400;
  const blob = await new Promise(r => c.toBlob(r, photo ? "image/jpeg" : "image/png", 0.92));
  c.width = c.height = 0;
  return blob && { bytes: new Uint8Array(await blob.arrayBuffer()), ext: photo ? "jpg" : "png" };
}
/** Tło pod tekstem: sam obraz z pliku, bez liter, które na nim leżą. */
async function backdrop(page, q, toCanvas) {
  if (q.kind !== "obj" || q.m[0] <= 0 || q.m[3] >= 0 || Math.abs(q.m[1]) > 0.01 || Math.abs(q.m[2]) > 0.01) return null;
  const store = String(q.obj).startsWith("g_") ? page.commonObjs : page.objs;
  const src = await toCanvas(await new Promise(r => { const k = setTimeout(() => r(null), 8000); store.get(q.obj, x => { clearTimeout(k); r(x); }); }));
  if (!src) return null;
  const k = Math.min(1, 2400 / Math.max(src.width, src.height)), c = canvas(src.width * k, src.height * k), g = c.getContext("2d", { willReadFrequently: true });
  g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.globalAlpha = q.alpha ?? 1; g.drawImage(src, 0, 0, c.width, c.height);
  src.width = src.height = 0;
  return encode(c, g);
}

/** pdf – dokument pdf.js; o = {OPS, ocr (funkcja albo null), keepPages, title, lang, progress, toCanvas}. Zwraca bajty .docx albo null, gdy nie ma czego zapisać. */
export async function pdfToWord(pdf, o) {
  const list = [], n = pdf.numPages;
  for (let i = 1; i <= n; i++) {
    o.progress((i - 1) / n * 0.6);
    const page = await pdf.getPage(i), p = await readUpright(page, o.OPS);
    if (o.ocr && isScan(p)) { const chars = await ocrPage(page, 0, c => o.ocr(c, i, n)); if (chars.length) { p.chars = chars; p.ocr = true; } }
    list.push(p);
  }
  if (!list.some(p => p.chars.length || p.images.length || p.shapes.length)) return null;
  const d = buildDocument(list, { keepPages: o.keepPages, measure: o.measure && await o.measure() });
  const pics = bs => bs.flatMap(b => (b.kind === "pic" ? [b] : b.kind === "columns" ? b.cols.flatMap(c => pics(c.blocks)) : b.kind === "table" ? b.cells.flatMap(c => pics(c.blocks || [])) : []));
  for (let i = 0; i < d.pages.length; i++) {
    o.progress(0.6 + i / n * 0.35);
    const g = d.pages[i], page = await pdf.getPage(i + 1);
    for (const q of [...pics(g.blocks), ...g.float]) q.data = await cut(page, list[i].turn, q, q.b).catch(e => { console.warn(e); return null; });
    for (const q of g.back) q.data = await backdrop(page, q, o.toCanvas).catch(() => null);
    page.cleanup();
  }
  return writeDocx(d, o);
}
