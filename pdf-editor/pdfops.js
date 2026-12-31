// PDF Editor by Paker – operacje na plikach PDF (pdf-lib). Bez interfejsu – można testować osobno.
import {
  PDFDocument, StandardFonts, rgb, degrees,
  PDFName, PDFNumber, PDFDict, PDFArray, PDFRef, PDFStream, PDFRawStream, PDFHexString,
} from "./lib/pdf-lib.esm.min.js";

export { PDFDocument };
export const pdfName = s => PDFName.of(s);

const INHERITABLE = ["Resources", "MediaBox", "CropBox", "Rotate"];
const N = s => PDFName.of(s);

export const PRODUCER = "PDF Editor by Paker";

/** Czy dane wyglądają na PDF (nagłówek %PDF w pierwszym kilobajcie). */
export function isPdf(bytes) {
  const n = Math.min(bytes.length - 4, 1024);
  for (let i = 0; i < n; i++) {
    if (bytes[i] === 0x25 && bytes[i + 1] === 0x50 && bytes[i + 2] === 0x44 && bytes[i + 3] === 0x46) return true;
  }
  return false;
}

/** Rodzaj obrazu po pierwszych bajtach: "jpg", "png" albo null (inny – do przerobienia przez canvas). */
export function imageKind(bytes) {
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "jpg";
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return "png";
  return null;
}

/** Wczytuje dokument do zmian (hasło – gdy plik jest zaszyfrowany). */
export async function loadLib(bytes, password) {
  const opts = { updateMetadata: false, throwOnInvalidObject: false };
  if (password) opts.password = password;
  return PDFDocument.load(bytes, opts);
}

/** Usuwa obiekty, do których nic już nie prowadzi (np. po usunięciu stron) – plik robi się mniejszy. */
function collectGarbage(doc) {
  const ctx = doc.context;
  const seen = new Set();
  const stack = [ctx.trailerInfo.Root, ctx.trailerInfo.Info].filter(Boolean);
  while (stack.length) {
    let o = stack.pop();
    if (o instanceof PDFRef) {
      const k = o.tag;
      if (seen.has(k)) continue;
      seen.add(k);
      o = ctx.lookup(o);
      if (!o) continue;
    }
    if (o instanceof PDFDict) { for (const [, v] of o.entries()) stack.push(v); }
    else if (o instanceof PDFArray) { for (let i = 0; i < o.size(); i++) stack.push(o.get(i)); }
    else if (o instanceof PDFStream) { stack.push(o.dict); }
  }
  for (const [ref] of ctx.enumerateIndirectObjects()) if (!seen.has(ref.tag)) ctx.delete(ref);
}

/** Dołącz pola AcroForm skopiowanych stron; copyPages kopiuje widżety, ale nie katalog pól. */
function includeForeignFields(doc, imported) {
  const ctx = doc.context, widgets = new Set(), roots = new Map();
  for (const { ref, leaf } of imported) {
    for (const ar of leaf.Annots()?.asArray() || []) {
      const dict = ctx.lookupMaybe(ar, PDFDict);
      if (!(ar instanceof PDFRef) || !dict || dict.get(N("Subtype")) !== N("Widget")) continue;
      dict.set(N("P"), ref);
      widgets.add(ar.tag);
      let rootRef = ar, root = dict;
      const seen = new Set([ar.tag]);
      while (root.get(N("Parent")) instanceof PDFRef) {
        const parent = root.get(N("Parent"));
        if (seen.has(parent.tag)) throw new Error("Circular PDF form field parent");
        const pd = ctx.lookupMaybe(parent, PDFDict);
        if (!pd) break;
        seen.add(parent.tag); rootRef = parent; root = pd;
      }
      roots.set(rootRef.tag, rootRef);
    }
  }
  if (!roots.size) return;
  const form = doc.getForm();
  const names = new Set(form.getFields().map(f => f.getName().split(".")[0]));
  const prune = (ref, seen = new Set()) => {
    if (!(ref instanceof PDFRef) || seen.has(ref.tag)) return false;
    seen.add(ref.tag);
    const dict = ctx.lookupMaybe(ref, PDFDict);
    if (!dict) return false;
    const kids = ctx.lookupMaybe(dict.get(N("Kids")), PDFArray);
    if (!kids) return widgets.has(ref.tag);
    for (let i = kids.size() - 1; i >= 0; i--) {
      if (!prune(kids.get(i), seen)) kids.remove(i);
    }
    return kids.size() > 0 || widgets.has(ref.tag);
  };
  for (const ref of roots.values()) {
    if (!prune(ref)) continue;
    const d = ctx.lookup(ref, PDFDict);
    const original = d.get(N("T"))?.decodeText?.() || "ImportedField";
    let name = original;
    for (let n = 2; names.has(name); n++) name = original + " (" + n + ")";
    if (name !== original || !d.get(N("T"))) d.set(N("T"), PDFHexString.fromText(name));
    names.add(name);
    form.acroForm.addField(ref);
  }
}

/**
 * Składa nowy dokument z listy stron.
 * list: [{src, idx, rot}] – src to klucz w libs, idx – numer strony (od 0), rot – dodatkowy obrót (90/180/270).
 * baseSrc: źródło, które staje się „podstawą” (zachowuje formularze, zakładki i opis dokumentu).
 * getBytes(src) → {bytes, password}; zwraca PDFDocument (jeszcze niezapisany).
 */
export async function assemble(list, getSource, baseSrc) {
  if (!list.length) throw new Error("no pages");
  if (!list.some(p => p.src === baseSrc)) baseSrc = list[0].src;
  const bs = await getSource(baseSrc);
  const base = await loadLib(bs.bytes, bs.password);
  const ctx = base.context;

  // strony podstawy – z przepisanymi dziedziczonymi wartościami (rozmiar, zasoby, obrót)
  const leaves = base.getPages().map(p => {
    const leaf = p.node;
    for (const k of INHERITABLE) {
      if (!leaf.get(N(k))) {
        const v = leaf.getInheritableAttribute(N(k));
        if (v) leaf.set(N(k), v);
      }
    }
    return { ref: p.ref, leaf, rotation: p.getRotation().angle };
  });

  // Usuń pola, których wszystkie widżety znajdowały się na usuniętych stronach.
  // W przeciwnym razie AcroForm utrzymuje odwołania do stron usuniętych z drzewa.
  if (base.catalog.get(N("AcroForm"))) {
    const kept = new Set(list.filter(p => p.src === baseSrc).map(p => p.idx));
    const pageForWidget = w => leaves.findIndex(({ leaf }) =>
      (leaf.Annots()?.asArray() || []).some(ref => ctx.lookup(ref) === w.dict));
    const form = base.getForm();
    for (const field of form.getFields()) {
      const widgets = field.acroField.getWidgets();
      const removed = widgets.map((w, i) => ({ i, page: pageForWidget(w) }))
        .filter(x => x.page >= 0 && !kept.has(x.page));
      if (removed.length && removed.length === widgets.length) form.removeField(field);
      else for (const { i } of removed.reverse()) field.acroField.removeWidget(i);
    }
  }

  // strony z innych plików
  const foreign = new Map();
  const others = [...new Set(list.filter(p => p.src !== baseSrc).map(p => p.src))];
  for (const src of others) {
    const s = await getSource(src);
    const lib = await loadLib(s.bytes, s.password);
    const idxs = list.filter(p => p.src === src).map(p => p.idx);
    const unique = [...new Set(idxs)];
    const initial = await base.copyPages(lib, unique);
    const first = new Map(unique.map((idx, i) => [idx, initial[i]]));
    const copies = [];
    for (const idx of idxs) {
      if (first.has(idx)) { copies.push(first.get(idx)); first.delete(idx); }
      else copies.push((await base.copyPages(lib, [idx]))[0]);
    }
    foreign.set(src, { pages: copies, next: 0 });
  }

  const pagesRef = base.catalog.get(N("Pages"));
  const kids = [], imported = [];
  const used = new Set();
  let duplicateLib = null;
  for (const it of list) {
    let ref, leaf, originalRotation;
    if (it.src === baseSrc) {
      ({ ref, leaf, rotation: originalRotation } = leaves[it.idx]);
      if (used.has(it.idx)) {
        // Niezależna kopia strony, włącznie z adnotacjami i widżetami formularza.
        duplicateLib ||= await loadLib(bs.bytes, bs.password);
        const copy = (await base.copyPages(duplicateLib, [it.idx]))[0];
        ref = copy.ref; leaf = copy.node;
        imported.push({ ref, leaf });
      }
      used.add(it.idx);
    } else {
      const f = foreign.get(it.src);
      const p = f.pages[f.next++];
      ref = p.ref;
      leaf = p.node;
      originalRotation = p.getRotation().angle;
      imported.push({ ref, leaf });
    }
    leaf.set(N("Parent"), pagesRef);
    // Każda kopia ma niezależny dodatkowy obrót, liczony od oryginału.
    leaf.set(N("Rotate"), PDFNumber.of((((originalRotation + (it.rot || 0)) % 360) + 360) % 360));
    kids.push(ref);
  }
  const pagesDict = ctx.lookup(pagesRef, PDFDict);
  pagesDict.set(N("Kids"), ctx.obj(kids));
  pagesDict.set(N("Count"), PDFNumber.of(kids.length));
  for (const k of INHERITABLE) pagesDict.delete(N(k));
  includeForeignFields(base, imported);
  collectGarbage(base);
  // pdf-lib trzyma własną listę stron – po przebudowie drzewa trzeba ją odświeżyć
  return PDFDocument.load(await base.save({ useObjectStreams: true, updateFieldAppearances: false }), { updateMetadata: false });
}

/** Opis dokumentu (tytuł, autor…). */
export function readMeta(doc) {
  return {
    title: doc.getTitle() || "", author: doc.getAuthor() || "",
    subject: doc.getSubject() || "", keywords: doc.getKeywords() || "",
  };
}

/** Ustawia opis dokumentu (tytuł, autor, temat, słowa kluczowe). */
export function applyMeta(doc, meta) {
  doc.setTitle(meta.title || "", { showInWindowTitleBar: !!meta.title });
  doc.setAuthor(meta.author || "");
  doc.setSubject(meta.subject || "");
  doc.setKeywords(meta.keywords ? meta.keywords.split(/[,;]\s*/).filter(Boolean) : []);
}

/** Zapisuje dokument: opis, producent, opcjonalnie hasło. */
export async function finish(doc, { meta, password } = {}) {
  if (meta) applyMeta(doc, meta);
  doc.setProducer(PRODUCER);
  doc.setModificationDate(new Date());
  if (password) {
    doc.encrypt({
      userPassword: password, ownerPassword: password,
      permissions: { printing: "highResolution", modifying: true, copying: true, annotating: true, fillingForms: true, contentAccessibility: true, documentAssembly: true },
    });
  }
  return doc.save({ useObjectStreams: true });
}

/** Jednostronicowy PDF ze zdjęcia. fit = "a4" (zdjęcie na stronie A4) albo "fit" (strona w rozmiarze zdjęcia). */
export async function imageToPdf(bytes, kind, fit = "a4") {
  const doc = await PDFDocument.create();
  const img = kind === "jpg" ? await doc.embedJpg(bytes) : await doc.embedPng(bytes);
  let pw, ph;
  if (fit === "fit") {
    // 150 DPI – rozsądny rozmiar strony dla zdjęć z telefonu i skanów
    const k = 72 / 150;
    pw = img.width * k; ph = img.height * k;
    if (Math.max(pw, ph) > 2000) { const s = 2000 / Math.max(pw, ph); pw *= s; ph *= s; }
  } else {
    [pw, ph] = img.width > img.height ? [842, 595] : [595, 842];
  }
  const page = doc.addPage([pw, ph]);
  const m = fit === "fit" ? 0 : 18;
  const s = Math.min((pw - 2 * m) / img.width, (ph - 2 * m) / img.height);
  const w = img.width * s, h = img.height * s;
  page.drawImage(img, { x: (pw - w) / 2, y: (ph - h) / 2, width: w, height: h });
  doc.setProducer(PRODUCER);
  return doc.save();
}

/** Pusta strona o podanym rozmiarze (w punktach). */
export async function blankPdf(w, h) {
  const doc = await PDFDocument.create();
  doc.addPage([w, h]);
  doc.setProducer(PRODUCER);
  return doc.save();
}

/** Widoczny prostokąt strony i jej obrót. */
function pageFrame(page) {
  const box = page.getCropBox();
  const rot = ((page.getRotation().angle % 360) + 360) % 360;
  return { x: box.x, y: box.y, w: box.width, h: box.height, rot };
}

/** Punkt (vx, vy) w układzie strony „tak jak ją widać” → układ PDF strony. */
function fromVisual(f, vx, vy) {
  switch (f.rot) {
    case 90: return { x: f.x + f.w - vy, y: f.y + vx };
    case 180: return { x: f.x + f.w - vx, y: f.y + f.h - vy };
    case 270: return { x: f.x + vy, y: f.y + f.h - vx };
    default: return { x: f.x + vx, y: f.y + vy };
  }
}

/** Tekst numeru strony. */
export function numberLabel(format, n, total, pageWord) {
  switch (format) {
    case "nN": return `${n} / ${total}`;
    case "word": return pageWord.replace("{n}", n).replace("{t}", total);
    case "dash": return `- ${n} -`;
    default: return String(n);
  }
}

/** Dodaje numery stron. o = {pos:"bc", format, start, size, skipFirst, pageWord, io}
 *  io = {fontkit, loadFont(plik)} – czcionka Arimo dla liter spoza Helvetiki (cyrylica, czeskie, tureckie…). */
export async function addPageNumbers(doc, o) {
  const pages = doc.getPages();
  const total = o.start + pages.length - 1;
  // Helvetica zna tylko część alfabetów; pozostałe znaki obsługuje osadzona Arimo.
  const sample = numberLabel(o.format, total, total, o.pageWord);
  let font, fix = toWinAnsi, format = o.format;
  if (/^[\x20-\x7e\u00a0-\u00ff€–—‘’“”…]*$/.test(sample) || !o.io) font = await doc.embedFont(StandardFonts.Helvetica);
  else {
    doc.registerFontkit(o.io.fontkit);
    font = await doc.embedFont(await o.io.loadFont("Arimo_400Regular.ttf"), { subset: true });
    fix = s => s;
    // pismo bez liter w Arimo (np. chińskie) – sam numer „n / razem”
    if (format === "word" && [...sample].some(c => !font.getCharacterSet().includes(c.codePointAt(0)))) format = "nN";
  }
  pages.forEach((page, i) => {
    if (o.skipFirst && i === 0) return;
    const label = fix(numberLabel(format, o.start + i, total, o.pageWord));
    const f = pageFrame(page);
    const vw = f.rot % 180 ? f.h : f.w, vh = f.rot % 180 ? f.w : f.h;
    const size = o.size;
    const tw = font.widthOfTextAtSize(label, size);
    const margin = Math.max(18, Math.min(vw, vh) * 0.045);
    const h = o.pos[1], v = o.pos[0];
    const vx = h === "l" ? margin : h === "r" ? vw - margin - tw : (vw - tw) / 2;
    const vy = v === "t" ? vh - margin - size * 0.75 : margin;
    const p = fromVisual(f, vx, vy);
    page.drawText(label, { x: p.x, y: p.y, size, font, color: rgb(0.15, 0.15, 0.15), rotate: degrees(f.rot) });
  });
}

const PL_MAP = { "ą": "a", "ć": "c", "ę": "e", "ł": "l", "ń": "n", "ó": "ó", "ś": "s", "ź": "z", "ż": "z", "Ą": "A", "Ć": "C", "Ę": "E", "Ł": "L", "Ń": "N", "Ó": "Ó", "Ś": "S", "Ź": "Z", "Ż": "Z" };
function toWinAnsi(s) { return s.replace(/[ąćęłńóśźżĄĆĘŁŃÓŚŹŻ]/g, c => PL_MAP[c]); }

/**
 * Znak wodny z gotowego obrazu PNG (tekst narysowany w przeglądarce – dowolne litery).
 * o = {png, ratio (szer./wys. obrazu), size (pt dla strony A4), opacity (0–1), angle (stopnie), pages: Set indeksów albo null}
 */
export async function addWatermark(doc, o) {
  const img = await doc.embedPng(o.png);
  doc.getPages().forEach((page, i) => {
    if (o.pages && !o.pages.has(i)) return;
    const f = pageFrame(page);
    const k = Math.min(f.w, f.h) / 595;
    // wysokość obrazu ≈ wielkość liter * 1.4 (obraz ma marginesy)
    let ih = o.size * k * 1.4, iw = ih * o.ratio;
    const maxW = Math.hypot(f.w, f.h) * 0.92;
    if (iw > maxW) { ih *= maxW / iw; iw = maxW; }
    const th = (f.rot + o.angle) * Math.PI / 180;
    const cx = f.x + f.w / 2, cy = f.y + f.h / 2;
    const x = cx - (Math.cos(th) * iw / 2 - Math.sin(th) * ih / 2);
    const y = cy - (Math.sin(th) * iw / 2 + Math.cos(th) * ih / 2);
    page.drawImage(img, { x, y, width: iw, height: ih, rotate: degrees(f.rot + o.angle), opacity: o.opacity });
  });
}

/**
 * Zmniejsza zdjęcia JPEG w dokumencie. recode(bytes, w, h) → {bytes, w, h} albo null (robi to przeglądarka).
 * Zwraca liczbę zmienionych obrazów.
 */
export async function compressImages(doc, recode, onProgress) {
  const ctx = doc.context;
  const list = [];
  for (const [ref, obj] of ctx.enumerateIndirectObjects()) {
    if (!(obj instanceof PDFRawStream)) continue;
    const d = obj.dict;
    if (d.get(N("Subtype")) !== N("Image")) continue;
    let filter = d.get(N("Filter"));
    if (filter instanceof PDFArray) filter = filter.size() === 1 ? filter.get(0) : null;
    if (filter !== N("DCTDecode")) continue;
    if (d.get(N("Decode")) || d.get(N("ImageMask"))) continue;
    const bpc = d.get(N("BitsPerComponent"));
    if (bpc && bpc.asNumber && bpc.asNumber() !== 8) continue;
    let cs = d.get(N("ColorSpace"));
    if (cs instanceof PDFRef) cs = ctx.lookup(cs);
    let comps = 0;
    if (cs === N("DeviceRGB") || cs === N("CalRGB")) comps = 3;
    else if (cs === N("DeviceGray") || cs === N("CalGray")) comps = 1;
    else if (cs instanceof PDFArray && cs.get(0) === N("ICCBased")) {
      const icc = ctx.lookup(cs.get(1));
      const n = icc?.dict?.get(N("N"));
      comps = n?.asNumber ? n.asNumber() : 0;
      if (comps !== 1 && comps !== 3) comps = 0;
    }
    if (!comps) continue;
    list.push({ ref, obj });
  }
  let changed = 0;
  for (let i = 0; i < list.length; i++) {
    const { ref, obj } = list[i];
    onProgress?.(i / list.length);
    const d = obj.dict;
    const w = d.get(N("Width"))?.asNumber?.() || 0, h = d.get(N("Height"))?.asNumber?.() || 0;
    let r;
    try { r = await recode(obj.contents, w, h); } catch { r = null; }
    if (!r || r.bytes.length >= obj.contents.length * 0.92) continue;
    const dict = { Type: "XObject", Subtype: "Image", Width: r.w, Height: r.h, ColorSpace: "DeviceRGB", BitsPerComponent: 8, Filter: "DCTDecode" };
    const smask = d.get(N("SMask"));
    const stream = ctx.stream(r.bytes, dict);
    if (smask) stream.dict.set(N("SMask"), smask);
    for (const k of ["Interpolate", "Intent"]) { const v = d.get(N(k)); if (v) stream.dict.set(N(k), v); }
    ctx.assign(ref, stream);
    changed++;
  }
  onProgress?.(1);
  return changed;
}

/** Zakresy stron „1-3, 5, 8-” → listy indeksów (od 0). Zwraca null przy błędzie. */
export function parseRanges(text, count) {
  const groups = [];
  for (const part of text.split(/[,;]+/)) {
    const s = part.trim();
    if (!s) continue;
    const m = s.match(/^(\d*)\s*[-–]\s*(\d*)$/);
    let a, b;
    if (m) { a = m[1] ? +m[1] : 1; b = m[2] ? +m[2] : count; }
    else if (/^\d+$/.test(s)) a = b = +s;
    else return null;
    if (a < 1 || b > count || a > b) return null;
    const g = [];
    for (let i = a; i <= b; i++) g.push(i - 1);
    groups.push(g);
  }
  return groups.length ? groups : null;
}

/** Krótki zapis numerów stron: [0,1,2,5] → "1-3, 6". */
export function rangeLabel(idxs) {
  const s = [...idxs].sort((a, b) => a - b);
  const out = [];
  for (let i = 0; i < s.length; i++) {
    let j = i;
    while (j + 1 < s.length && s[j + 1] === s[j] + 1) j++;
    out.push(j > i ? `${s[i] + 1}-${s[j] + 1}` : `${s[i] + 1}`);
    i = j;
  }
  return out.join(", ");
}


// Tylko nowe, pełne, osiowe czarne prostokąty są obszarami redakcji.
// Zwykłe zapisanie PDF nie jest redakcją – pozostawia źródłową treść.
export function redactionRects(overlays = []) {
  return overlays.filter(o => o.t === "rect" && (!o.kind || o.kind === "rect") &&
    o.fill !== false && (o.alpha ?? 1) === 1 && String(o.color).toLowerCase() === "#000000" &&
    !(o.rot % 360)).map(o => {
      const r = [Math.min(o.x0, o.x1), Math.min(o.y0, o.y1), Math.max(o.x0, o.x1), Math.max(o.y0, o.y1)];
      if (!r.every(Number.isFinite) || r[2] <= r[0] || r[3] <= r[1]) throw new Error("Invalid redaction rectangle");
      return r;
    });
}

/** Pokrywa całe piksele, także na krawędzi i na obróconych stronach. */
export function maskPixels(ctx, viewport, rects) {
  ctx.save();
  try {
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = "#000";
    for (const rect of rects) {
      const r = viewport.convertToViewportRectangle(rect);
      const x = Math.floor(Math.min(r[0], r[2])) - 1, y = Math.floor(Math.min(r[1], r[3])) - 1;
      const right = Math.ceil(Math.max(r[0], r[2])) + 1, bottom = Math.ceil(Math.max(r[1], r[3])) + 1;
      if (![x, y, right, bottom].every(Number.isFinite)) throw new Error("Invalid pixel bounds");
      ctx.fillRect(x, y, right - x, bottom - y);
    }
  } finally { ctx.restore(); }
}

/** Nowy PDF WYŁĄCZNIE z pikseli po redakcji. Nigdy nie kopiuje obiektów źródłowego PDF. */
export async function rasterCopy(count, render, password) {
  if (!Number.isInteger(count) || count < 1) throw new Error("No pages");
  const dest = await PDFDocument.create();
  for (let i = 0; i < count; i++) {
    const { bytes, width, height } = await render(i);
    if (!(width > 0 && height > 0 && Number.isFinite(width) && Number.isFinite(height))) throw new Error("Invalid page size");
    const img = await dest.embedPng(bytes);
    const page = dest.addPage([width, height]);
    page.drawImage(img, { x: 0, y: 0, width, height });
  }
  return finish(dest, { password });
}
