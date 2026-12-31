// PDF Editor by Paker – edycja zawartości strony w widoku dużej strony:
// dopisywanie i zmiana tekstu, prostokąty, wstawianie obrazów oraz przesuwanie / zmiana rozmiaru / usuwanie obrazów z pliku.
// Zmiany trzymane są w p.ov (lista obiektów strony, w układzie współrzędnych PDF) i nanoszone na plik przy zapisie (editops.js).
import { prepareSrcFont } from "./fontfix.js";
import { lineH, baseTop, wrapLines, FONT_FILES, FM, fontKey, fontFile, isSrc, pageFonts, scanImages, scanRules, arrowSegs, frameOf } from "./editops.js";
import { imageKind, loadLib } from "./pdfops.js";

const $ = id => document.getElementById(id);
export const FAMILY = { sans: "PakerSans", serif: "PakerSerif", mono: "PakerMono", calibri: "PakerCalibri", cambria: "PakerCambria" };
const DEFAULTS = { font: "sans", size: 14, color: "#000000", b: 0, i: 0 };

// ───────── czcionki (do podglądu w oknie i do pliku PDF – te same pliki) ─────────
// czcionki wyjęte z otwartych PDF-ów (edycja tekstu zachowuje ich wygląd): id „src:N” → { css, bytes, name, mono }
const srcFonts = new Map();
let srcSeq = 0;
// zamiennik dla znaków, których brakuje w czcionce z pliku: krój o podobnym charakterze
const srcFb = id => { const f = srcFonts.get(id); if (!f) return "sans"; if (f.mono) return "mono"; return (/serif/i.test(f.name) && !/sans/i.test(f.name)) || /times|georgia|garamond|palatino|tinos|roman/i.test(f.name) ? "serif" : "sans"; };
const famCss = f => FAMILY[f] || srcFonts.get(f)?.css || FAMILY.sans;
const fontBytes = new Map();
const fontLoading = new Map();
export function loadFontBytes(file) {
  if (srcFonts.has(file)) return Promise.resolve(srcFonts.get(file).bytes);
  if (!fontLoading.has(file)) {
    fontLoading.set(file, fetch(new URL("./lib/fonts/" + file, import.meta.url)).then(async r => {
      if (!r.ok) throw new Error("font " + file);
      const u = new Uint8Array(await r.arrayBuffer());
      fontBytes.set(file, u);
      return u;
    }));
  }
  return fontLoading.get(file);
}
const faceDone = new Set();
export async function ensureFace(family, b, i) {
  const key = fontKey(family, !!b, !!i);
  if (faceDone.has(key)) return;
  faceDone.add(key);
  if (isSrc(family)) await ensureFace(srcFb(family), b, i); // zamiennik dla znaków, których nie ma w czcionce z pliku
  try {
    const buf = (await loadFontBytes(fontFile(key))).slice().buffer;
    const ff = new FontFace(famCss(family), buf, { weight: b ? "700" : "400", style: i ? "italic" : "normal" });
    await ff.load();
    document.fonts.add(ff);
  } catch (e) { console.error(e); faceDone.delete(key); }
}
export const ensureFacesFor = ov => Promise.all((ov || []).filter(o => o.t === "text" && o.text).map(o => ensureFace(o.font, o.b, o.i)));

let kitP = null;
export const getFontkit = () => (kitP ||= import("./lib/fontkit.esm.js").then(m => m.default));

// ───────── obrazy wstawione przez użytkownika ─────────
const imgStore = new Map(); // id → { bytes, url, el }
let idSeq = 0;
const newId = () => "o" + Date.now().toString(36) + (++idSeq);
export const imageBytes = id => imgStore.get(id)?.bytes;
let mctx = null;
/** Przy zapisie przepisujemy tylko zmienione kawałki akapitu; wiersze, których nie ruszono, zostają w pliku nietknięte (z oryginalnym kerningiem i odstępami).
 *  Zwraca kopię nakładki – podczas pracy nakładka obejmuje cały blok, więc ponowna edycja działa jak zawsze. */
export function splitOv(src) {
  if (src.t !== "text" || !src.pieces || !src.cover || src.text === src.orig) return src;
  const o = { ...src }; delete o.pieces; delete o.orig;
  const old = src.pieces, nw = String(src.text).split("\n");
  let p = 0;
  while (p < old.length && p < nw.length && nw[p] === old[p].str) p++;
  let s = 0;
  while (s < old.length - p && s < nw.length - p && nw[nw.length - 1 - s] === old[old.length - 1 - s].str) s++;
  let midOld = old.slice(p, old.length - s), midNew = nw.slice(p, nw.length - s);
  if (!midOld.length) return o;
  if (s) { // kawałki pod zmianą zostają tylko wtedy, gdy zmiana nie przesunęła ich w pionie
    mctx ||= document.createElement("canvas").getContext("2d");
    mctx.font = `${o.i ? "italic " : ""}${o.b ? "700 " : "400 "}${o.size}px ${famCss(o.font)}${isSrc(o.font) ? ", " + FAMILY[srcFb(o.font)] : ""}, sans-serif`;
    const m = tx => mctx.measureText(tx).width;
    const newLines = midNew.reduce((a, t) => a + wrapLines(t, o.w || 0, m).length, 0);
    if (newLines !== midOld.reduce((a, q) => a + q.n, 0)) { s = 0; midOld = old.slice(p); midNew = nw.slice(p); }
  }
  if (p === 0 && s === 0) return o;
  const bb = midOld.reduce((a, q) => [Math.min(a[0], q.bbox[0]), Math.min(a[1], q.bbox[1]), Math.max(a[2], q.bbox[2]), Math.max(a[3], q.bbox[3])], [1e9, 1e9, -1e9, -1e9]);
  o.text = midNew.join("\n");
  o.y = midOld[0].y;
  o.cover = { x0: bb[0], y0: bb[1], x1: bb[2], y1: bb[3], color: src.cover.color };
  return o;
}
export const editIO = async () => ({ fontkit: await getFontkit(), loadFont: loadFontBytes, imageBytes, srcFallback: srcFb });

// ───────── malowanie zmian na płótnie (eksport do JPG/PNG, podgląd, miniatury) ─────────
export async function paintOverlays(ctx, p, vp) {
  const ov = p.ov;
  if (!ov?.length) return;
  await ensureFacesFor(ov);
  for (const o of ov) if (o.t === "img") await imgEl(o.data);
  const cv = ctx.canvas;
  const px = (x, y) => vp.convertToViewportPoint(x, y);
  const aabb = (x0, y0, x1, y1) => {
    const q = [px(x0, y0), px(x1, y0), px(x0, y1), px(x1, y1)];
    const xs = q.map(a => a[0]), ys = q.map(a => a[1]);
    return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  };
  const rotBox = (l, t, r, b, rot, draw) => { // rysuje w ramce (widok) obróconej o rot° (przeciwnie do ruchu wskazówek)
    ctx.save();
    ctx.translate((l + r) / 2, (t + b) / 2);
    if (rot) ctx.rotate((-rot * Math.PI) / 180);
    draw(-(r - l) / 2, -(b - t) / 2, r - l, b - t);
    ctx.restore();
  };
  // wycinki przesuwanych obrazów – zanim cokolwiek zostanie zakryte
  const cuts = new Map();
  for (const o of ov) {
    if (o.t !== "imgedit" || o.del) continue;
    const [l, t, r, b] = aabb(...o.bbox0);
    const w = Math.max(1, Math.round(r - l)), h = Math.max(1, Math.round(b - t));
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    c.getContext("2d").drawImage(cv, Math.round(l), Math.round(t), w, h, 0, 0, w, h);
    cuts.set(o, c);
  }
  for (const o of ov) {
    if (o.t === "imgedit") {
      const [l, t, r, b] = aabb(...o.bbox0);
      ctx.fillStyle = "#fff";
      ctx.fillRect(Math.floor(l) - 1, Math.floor(t) - 1, Math.ceil(r - l) + 3, Math.ceil(b - t) + 3);
    } else if (o.cover) {
      const [l, t, r, b] = aabb(o.cover.x0, o.cover.y0, o.cover.x1, o.cover.y1);
      ctx.fillStyle = o.cover.color;
      ctx.fillRect(Math.floor(l) - 1, Math.floor(t) - 1, Math.ceil(r - l) + 3, Math.ceil(b - t) + 3);
    }
  }
  const scale = vp.scale;
  for (const o of ov) {
    if (o.t === "imgedit" && !o.del) {
      const [l, t, r, b] = aabb(...o.bbox);
      rotBox(l, t, r, b, o.rot, (x, y, w, h) => ctx.drawImage(cuts.get(o), x, y, w, h));
    } else if (o.t === "rect") {
      const [l, t, r, b] = aabb(o.x0, o.y0, o.x1, o.y1);
      const fill = o.fill !== false, sw = (o.sw || 2) * scale;
      rotBox(l, t, r, b, o.rot, (x, y, w, h) => {
        ctx.globalAlpha = o.alpha ?? 1;
        ctx.fillStyle = o.color; ctx.strokeStyle = o.color; ctx.lineWidth = sw;
        if (o.kind === "ellipse") { ctx.beginPath(); ctx.ellipse(0, 0, Math.max(1, w / 2 - (fill ? 0 : sw / 2)), Math.max(1, h / 2 - (fill ? 0 : sw / 2)), 0, 0, 7); fill ? ctx.fill() : ctx.stroke(); }
        else if (fill) ctx.fillRect(x, y, w, h); else ctx.strokeRect(x + sw / 2, y + sw / 2, w - sw, h - sw);
        ctx.globalAlpha = 1;
      });
    } else if (o.t === "ink") {
      ctx.strokeStyle = o.color; ctx.fillStyle = o.color; ctx.lineWidth = o.w * scale; ctx.lineCap = "round"; ctx.lineJoin = "round";
      ctx.beginPath();
      o.pts.forEach(([x, y], k) => { const [qx, qy] = px(x, y); if (k) ctx.lineTo(qx, qy); else ctx.moveTo(qx, qy); });
      if (o.pts.length === 1) { const [qx, qy] = px(o.pts[0][0], o.pts[0][1]); ctx.arc(qx, qy, o.w * scale / 2, 0, 7); ctx.fill(); } else ctx.stroke();
      if (o.arrow) for (const sg of arrowSegs(o.pts, o.w)) { ctx.beginPath(); sg.forEach(([x, y], k) => { const [qx, qy] = px(x, y); if (k) ctx.lineTo(qx, qy); else ctx.moveTo(qx, qy); }); ctx.stroke(); }
    } else if (o.t === "img") {
      const [l, t, r, b] = aabb(o.x0, o.y0, o.x1, o.y1);
      const el = await imgEl(o.data);
      if (el) rotBox(l, t, r, b, o.rot, (x, y, w, h) => ctx.drawImage(el, x, y, w, h));
    } else if (o.t === "text" && o.text) {
      const [ax, ay] = px(o.x, o.y);
      ctx.save();
      ctx.translate(ax, ay);
      ctx.rotate(((vp.rotation - (o.rot || 0)) * Math.PI) / 180);
      ctx.fillStyle = o.color;
      ctx.textBaseline = "alphabetic";
      ctx.font = `${o.i ? "italic " : ""}${o.b ? "700 " : "400 "}${o.size * scale}px ${famCss(o.font)}${isSrc(o.font) ? ", " + FAMILY[srcFb(o.font)] : ""}, sans-serif`;
      ctx.fontKerning = "none";
      wrapLines(o.text, o.w ? o.w * scale : 0, tx => ctx.measureText(tx).width).forEach((ln, k) => ctx.fillText(ln, 0, k * lineH(o) * scale));
      ctx.restore();
    }
  }
}
async function imgEl(id) {
  const s = imgStore.get(id);
  if (!s) return null;
  if (!s.el) {
    s.el = new Image();
    s.el.src = s.url;
    try { await s.el.decode(); } catch { /* ignoruj */ }
  }
  return s.el;
}

// ───────── interfejs ─────────
export function initEdit(api) {
  const { t, toast } = api;
  let P = null, C = null, mode = "select", selId = null, scale = 1, stageW = 0, stageH = 0;
  let last = { ...DEFAULTS };
  let drag = null, editing = null;
  let markKind = "hl", markColor = "#ffeb3b", penColor = "#1d4ed8", penW = 2;
  let shapeKind = "rect", shapeFill = true, shapeColor = "#ffeb3b", shapeW = 2;
  let clip = null;
  const layer = $("ovLayer"), stage = $("bigStage"), img = $("bigImg");
  const srcLibs = new Map(); // src → Promise<PDFDocument> (do wykrywania obrazów i czcionek w pliku)
  const srcKeys = new Map(); // plik|czcionka → id „src:N” albo null (nie do użycia)
  const ctxCache = new Map();

  // ── kontekst strony: widok, teksty i obrazy ──
  async function pageCtx(p) {
    const key = [p.src, p.idx, p.rot].join("|");
    if (ctxCache.has(key)) return ctxCache.get(key);
    const pr = (async () => {
      const s = api.sources.get(p.src);
      const page = await s.pdf.getPage(p.idx + 1);
      const vp = page.getViewport({ scale: 1, rotation: (page.rotate + p.rot) % 360 });
      const c = { page, vp, items: null, imgs: null, key, p };
      return c;
    })();
    ctxCache.set(key, pr);
    if (ctxCache.size > 40) ctxCache.delete(ctxCache.keys().next().value);
    return pr;
  }
  /** Czcionki osadzone w pliku, które nadają się do edycji: nazwa (bez przedrostka podzbioru) → id „src:N”. */
  async function loadSrcFonts(c) {
    if (c.srcMap) return c.srcMap;
    c.srcMap = new Map();
    try {
      const p = c.p, s = api.sources.get(p.src);
      if (!srcLibs.has(p.src)) srcLibs.set(p.src, loadLib(s.bytes, s.password));
      const lib = await srcLibs.get(p.src);
      const fk = await getFontkit();
      for (const f of pageFonts(lib, lib.getPages()[p.idx].node)) {
        const norm = f.base.replace(/^[A-Z]{6}\+/, "").toLowerCase();
        const key = p.src + "|" + f.base + "|" + f.bytes.length;
        if (!srcKeys.has(key)) {
          let id = null;
          try {
            const ready = prepareSrcFont(f, fk);
            if (ready) {
              const { bytes, font } = ready;
              id = "src:" + (++srcSeq);
              srcFonts.set(id, { css: "PakerSrc" + srcSeq, bytes, name: f.base.replace(/^[A-Z]{6}\+/, ""), mono: f.fixed });
              FM[id] = { a: Math.abs(font.ascent) / font.unitsPerEm, d: Math.abs(font.descent) / font.unitsPerEm, gap: Math.abs(font.lineGap || 0) / font.unitsPerEm };
            }
          } catch (e) { console.warn("czcionka z pliku:", e); }
          srcKeys.set(key, id);
        }
        const id = srcKeys.get(key);
        if (id && !c.srcMap.has(norm)) c.srcMap.set(norm, id);
      }
    } catch (e) { console.warn(e); }
    return c.srcMap;
  }
  /** Linie narysowane na stronie (ramki tabel) – komórki tabeli to osobne teksty. */
  async function loadRules(c) {
    if (c.rules) return c.rules;
    c.rules = { h: [], v: [] };
    try {
      const p = c.p, s = api.sources.get(p.src);
      if (!srcLibs.has(p.src)) srcLibs.set(p.src, loadLib(s.bytes, s.password));
      const lib = await srcLibs.get(p.src);
      c.rules = scanRules(lib, lib.getPages()[p.idx].node);
    } catch (e) { console.error(e); }
    return c.rules;
  }
  async function loadItems(c) {
    if (c.items) return c.items;
    const tc = await c.page.getTextContent();
    await loadRules(c);
    const srcMap = await loadSrcFonts(c);
    c.items = [];
    for (const it of tc.items) {
      if (!it.str || !it.str.trim()) continue;
      const [a, b, , , e, f] = it.transform;
      const size = Math.hypot(a, b) || it.height || 12;
      const th = Math.atan2(b, a);
      const ux = Math.cos(th), uy = Math.sin(th), vx = -Math.sin(th), vy = Math.cos(th);
      const w = it.width;
      const corners = [[0, -0.24], [w, -0.24], [0, 0.95], [w, 0.95]].map(([du, dv]) => [e + ux * du + vx * dv * size, f + uy * du + vy * dv * size]);
      const xs = corners.map(q => q[0]), ys = corners.map(q => q[1]);
      let fam = "sans", bold = 0, ital = 0;
      try {
        const fo = c.page.commonObjs.has(it.fontName) ? c.page.commonObjs.get(it.fontName) : null;
        const nm = (fo?.name || tc.styles[it.fontName]?.fontFamily || "") + "";
        if (/bold|black|heavy|semibold/i.test(nm)) bold = 1;
        if (/italic|oblique/i.test(nm)) ital = 1;
        if (/calibri|carlito/i.test(nm)) fam = "calibri";
        else if (/cambria|caladea/i.test(nm)) fam = "cambria";
        else if (/times|serif(?!.*sans)|georgia|garamond|palatino|minion|book/i.test(nm) && !/sans/i.test(nm)) fam = "serif";
        if (fam !== "calibri" && fam !== "cambria" && /courier|mono|consolas|typewriter/i.test(nm)) fam = "mono";
        const own = srcMap.get(nm.replace(/^[A-Z]{6}\+/, "").toLowerCase());
        if (own) { fam = own; bold = 0; ital = 0; } // prawdziwa czcionka z pliku ma już swój krój
      } catch { /* domyślna czcionka */ }
      c.items.push({ str: it.str, wd: it.width, x: e, y: f, size, rot: (th * 180) / Math.PI, bbox: [Math.min(...xs) - 0.5, Math.min(...ys) - 0.5, Math.max(...xs) + 0.5, Math.max(...ys) + 0.5], fam, bold, ital });
    }
    c.blocks = buildBlocks(c.items, c.rules);
    return c.items;
  }
  /** Łączy fragmenty tekstu w wiersze, a wiersze w akapity (bloki), żeby poprawiać cały akapit naraz. */
  function buildBlocks(items, rules = { h: [], v: [] }) {
    const flat = items.filter(i => Math.abs(i.rot) < 1).sort((a, b) => (b.y - a.y) || (a.x - b.x));
    const lines = [];
    for (const it of flat) {
      let ln = null;
      for (let k = lines.length - 1; k >= 0 && k >= lines.length - 40; k--) {
        const L = lines[k];
        if (Math.abs(L.y - it.y) < 0.3 * it.size && Math.abs(L.size - it.size) <= 0.15 * it.size && it.x - L.x1 > -0.6 * it.size && it.x - L.x1 < 1.2 * it.size) {
          // inna komórka tabeli (pionowa linia między nimi) albo inny krój przy większym odstępie (np. numer i nazwa w osobnych kolumnach) – osobny tekst
          if (rules.v.some(r => r.x > L.x1 - 0.5 && r.x < it.x + 0.5 && it.y >= r.y0 - 1 && it.y <= r.y1 + 1)) continue;
          if ((L.fam !== it.fam || L.bold !== it.bold || L.ital !== it.ital) && it.x - L.x1 > 0.5 * it.size) continue;
          ln = L; break;
        }
      }
      if (ln) {
        const gap = it.x - ln.x1, sp = gap > 0.15 * it.size && !/ $/.test(ln.str) && !/^ /.test(it.str);
        ln.str += (sp ? " " : "") + it.str; ln.x1 = it.x + it.wd;
        ln.bbox = [Math.min(ln.bbox[0], it.bbox[0]), Math.min(ln.bbox[1], it.bbox[1]), Math.max(ln.bbox[2], it.bbox[2]), Math.max(ln.bbox[3], it.bbox[3])];
      } else lines.push({ str: it.str, x: it.x, x1: it.x + it.wd, y: it.y, size: it.size, bbox: [...it.bbox], fam: it.fam, bold: it.bold, ital: it.ital });
    }
    const blocks = [];
    const mk = L => ({ lines: [L], left: L.x, right: L.x1, fam: L.fam, bold: L.bold, ital: L.ital });
    for (const L of lines) {
      let best = null, bd = 1e9;
      for (let k = blocks.length - 1; k >= 0 && k >= blocks.length - 30; k--) {
        const b = blocks[k], P1 = b.lines[b.lines.length - 1], dy = P1.y - L.y;
        if (dy < 0.8 * L.size || dy > 1.8 * L.size || Math.abs(P1.size - L.size) > 0.08 * P1.size) continue;
        if (b.fam !== L.fam || b.bold !== L.bold) continue;
        if (rules.h.some(r => r.y < P1.y - 0.1 * L.size && r.y > L.y + 0.3 * L.size && r.x0 <= L.x1 && r.x1 >= L.x)) continue; // linia tabeli między wierszami – to inne komórki
        const okLeft = Math.abs(L.x - b.left) <= 0.4 * L.size || (b.lines.length === 1 && Math.abs(L.x - b.left) <= 3 * L.size);
        if (!okLeft || !(L.x < b.right && L.x1 > b.left) || P1.x1 < b.right - Math.max(6 * L.size, 0.15 * (b.right - b.left))) continue;
        if (dy < bd) { bd = dy; best = b; }
      }
      if (best) { best.lines.push(L); best.left = Math.min(best.left, L.x); best.right = Math.max(best.right, L.x1); } else blocks.push(mk(L));
    }
    const out = blocks.map(b => {
      const f = b.lines[0], n = b.lines.length;
      const bb = b.lines.reduce((a, l) => [Math.min(a[0], l.bbox[0]), Math.min(a[1], l.bbox[1]), Math.max(a[2], l.bbox[2]), Math.max(a[3], l.bbox[3])], [1e9, 1e9, -1e9, -1e9]);
      let lh;
      if (n > 1) { const ds = b.lines.slice(1).map((l, i) => (b.lines[i].y - l.y) / f.size).sort((x, y) => x - y); lh = ds[Math.floor(ds.length / 2)]; }
      const pieces = []; // kawałki oddzielone twardym podziałem – do przepisywania tylko zmienionych wierszy
      let str = "";
      b.lines.forEach((l, i) => {
        const t = l.str.replace(/\s+$/, "");
        const nx = b.lines[i + 1];
        const cur = pieces[pieces.length - 1] && !pieces[pieces.length - 1].done ? pieces[pieces.length - 1] : (pieces.push({ str: "", n: 0, y: l.y, bbox: [1e9, 1e9, -1e9, -1e9] }), pieces[pieces.length - 1]);
        cur.str += (cur.n ? " " : "") + t; cur.n++;
        cur.bbox = [Math.min(cur.bbox[0], l.bbox[0]), Math.min(cur.bbox[1], l.bbox[1]), Math.max(cur.bbox[2], l.bbox[2]), Math.max(cur.bbox[3], l.bbox[3])];
        if (!nx) { str += t; return; }
        const hard = true; // każdy oryginalny wiersz zostaje osobnym wierszem – pisanie nie przeskakuje do następnego, układ strony się nie zmienia
        if (hard) cur.done = true;
        str += t + (hard ? "\n" : " ");
      });
      return { str, pieces: n > 1 ? pieces : undefined, x: b.left, y: f.y, size: f.size, rot: 0, bbox: bb, fam: b.fam, bold: b.bold, ital: b.ital, w: (b.right - b.left) * 1.03, lh, n };
    });
    for (const it of items) if (Math.abs(it.rot) >= 1) out.push({ str: it.str, x: it.x, y: it.y, size: it.size, rot: it.rot, bbox: it.bbox, fam: it.fam, bold: it.bold, ital: it.ital, n: 1 });
    return out;
  }
  async function loadFields(c) {
    if (c.fields) return c.fields;
    c.fields = [];
    try {
      const an = await c.page.getAnnotations({ intent: "display" });
      for (const a of an) {
        if (a.subtype !== "Widget" || a.readOnly || !a.rect) continue;
        const ft = a.fieldType;
        if (ft !== "Tx" && ft !== "Ch" && ft !== "Btn") continue;
        if (ft === "Btn" && a.pushButton) continue;
        if (!a.fieldName) continue;
        const r = a.rect;
        c.fields.push({ id: "f:" + (a.id || c.fields.length), ft, fieldName: a.fieldName, check: ft === "Btn", radio: !!a.radioButton, option: a.buttonValue ?? a.exportValue, multi: !!a.multiLine,
          bbox: [Math.min(r[0], r[2]), Math.min(r[1], r[3]), Math.max(r[0], r[2]), Math.max(r[1], r[3])],
          value: Array.isArray(a.fieldValue) ? a.fieldValue[0] : a.fieldValue, values: Array.isArray(a.fieldValue) ? a.fieldValue : (a.fieldValue == null ? [] : [a.fieldValue]), options: a.options || [], multiSelect: !!a.multiSelect, comb: a.comb });
      }
    } catch (e) { console.error(e); }
    return c.fields;
  }
  async function loadImgs(c, p) {
    if (c.imgs) return c.imgs;
    try {
      const s = api.sources.get(p.src);
      if (!srcLibs.has(p.src)) srcLibs.set(p.src, loadLib(s.bytes, s.password));
      const lib = await srcLibs.get(p.src);
      const leaf = lib.getPages()[p.idx].node;
      c.imgs = scanImages(lib, leaf).images.map(i => ({ k: i.k, bbox: i.bbox, kind: i.kind }));
    } catch (e) { console.error(e); c.imgs = []; }
    return c.imgs;
  }

  // ── układ ──
  function fit() {
    const box = $("bigBox");
    const bw = box.offsetWidth - 22, bh = box.offsetHeight - 1;
    if (!C || bw < 10 || bh < 10) return false;
    const r = C.vp.width / C.vp.height;
    // domyślnie strona na całą szerokość okna (jak w PDF Reader); niskie, szerokie strony mieszczą się w całości
    stageW = Math.min(bw, Math.max(bh * r, bw * 0)) ; stageW = r >= 1 ? Math.min(bw, bh * r) : bw;
    stageW *= api.zoom?.() || 1; stageH = stageW / r;
    stage.style.width = stageW + "px"; stage.style.height = stageH + "px";
    img.style.width = stageW + "px"; img.style.height = stageH + "px";
    scale = stageW / C.vp.width;
    return true;
  }
  const toPx = (x, y) => { const q = C.vp.convertToViewportPoint(x, y); return [q[0] * scale, q[1] * scale]; };
  const toPdf = (px, py) => C.vp.convertToPdfPoint(px / scale, py / scale);
  function boxPx(x0, y0, x1, y1) {
    const q = [toPx(x0, y0), toPx(x1, y0), toPx(x0, y1), toPx(x1, y1)];
    const xs = q.map(a => a[0]), ys = q.map(a => a[1]);
    const l = Math.min(...xs), t = Math.min(...ys);
    return { l, t, w: Math.max(...xs) - l, h: Math.max(...ys) - t };
  }
  const setBox = (el, b) => { el.style.left = b.l + "px"; el.style.top = b.t + "px"; el.style.width = b.w + "px"; el.style.height = b.h + "px"; };
  const find = id => P?.ov?.find(o => o.id === id);

  // ── odświeżanie ──
  async function refresh() {
    if (editing) return;
    const p = api.curPage();
    if (!p) { P = null; C = null; layer.textContent = ""; $("propBar").hidden = true; return; }
    const same = P && P.key === p.key;
    P = p;
    const c = await pageCtx(p);
    if (api.curPage() !== p) return;
    C = c;
    if (!same) { selId = null; if (editing) finishEdit(); }
    if (!fit()) return;
    if (mode === "select") await loadImgs(c, p);
    if (mode === "text" || mode === "mark" || mode === "select") await loadItems(c);
    if (mode === "form") await loadFields(c);
    if (api.curPage() !== p) return;
    await ensureFacesFor(p.ov);
    build();
    api.fitted?.();
  }

  function build() {
    if (!P || !C || editing) return;
    layer.textContent = "";
    layer.className = "m-" + mode;
    const ov = P.ov || [];
    const add = (cls, id) => { const d = document.createElement("div"); d.className = "ov " + cls; if (id != null) d.dataset.id = id; layer.append(d); return d; };
    const fillRect = (o, r) => { const d = add("cover"); const b = boxPx(...r); setBox(d, { l: b.l - 1, t: b.t - 1, w: b.w + 2, h: b.h + 2 }); d.style.background = o; };
    // zakrycia
    for (const o of ov) {
      if (o.t === "imgedit") fillRect("#fff", o.bbox0);
      else if (o.cover) fillRect(o.cover.color, [o.cover.x0, o.cover.y0, o.cover.x1, o.cover.y1]);
    }
    // obrazy z pliku, których jeszcze nie ruszono (do zaznaczania)
    if (mode === "select" && C.imgs) {
      for (const im of C.imgs) {
        if (ov.some(o => o.t === "imgedit" && o.k === im.k)) continue;
        const d = add("hit imgsrc", "s:" + im.k);
        setBox(d, boxPx(...im.bbox));
        if (selId === "s:" + im.k) { d.classList.add("sel"); addHandle(d, "s:" + im.k, true); }
      }
    }
    for (const o of ov) {
      let d = null;
      if (o.t === "imgedit" && !o.del) {
        d = add("hit imgcut", o.id);
        const nb = boxPx(...o.bbox), ob = boxPx(...o.bbox0);
        setBox(d, nb);
        const kx = nb.w / Math.max(1, ob.w), ky = nb.h / Math.max(1, ob.h);
        d.style.backgroundImage = `url(${img.src})`;
        d.style.backgroundSize = `${stageW * kx}px ${stageH * ky}px`;
        d.style.backgroundPosition = `${-ob.l * kx}px ${-ob.t * ky}px`;
        d.style.backgroundRepeat = "no-repeat";
        rotStyle(d, o);
      } else if (o.t === "rect") {
        d = add("hit", o.id);
        setBox(d, boxPx(o.x0, o.y0, o.x1, o.y1));
        d.style.opacity = o.alpha ?? 1;
        if (o.fill !== false) d.style.background = o.color;
        else { d.style.border = `${Math.max(1, (o.sw || 2) * scale)}px solid ${o.color}`; d.style.boxSizing = "border-box"; }
        if (o.kind === "ellipse") d.style.borderRadius = "50%";
        rotStyle(d, o);
      } else if (o.t === "ink") {
        const NS = "http://www.w3.org/2000/svg";
        d = document.createElementNS(NS, "svg");
        d.setAttribute("class", "ov hit ink"); d.dataset.id = o.id;
        d.setAttribute("viewBox", `0 0 ${stageW} ${stageH}`);
        const hp = document.createElementNS(NS, "path"); hp.setAttribute("class", "hitp"); hp.setAttribute("fill", "none"); hp.setAttribute("stroke-linecap", "round"); hp.setAttribute("stroke-linejoin", "round");
        const vp = document.createElementNS(NS, "path"); vp.setAttribute("class", "vis"); vp.setAttribute("fill", "none"); vp.setAttribute("stroke-linecap", "round"); vp.setAttribute("stroke-linejoin", "round"); vp.style.pointerEvents = "none";
        d.append(hp, vp);
        layer.append(d);
        inkPath(d, o);
      } else if (o.t === "img") {
        d = document.createElement("img");
        d.className = "ov hit"; d.dataset.id = o.id; d.src = imgStore.get(o.data)?.url || ""; d.draggable = false;
        layer.append(d);
        setBox(d, boxPx(o.x0, o.y0, o.x1, o.y1));
        rotStyle(d, o);
      } else if (o.t === "text" && (o.text || o.field || o._fresh || editing?.id === o.id)) {
        d = add("hit ovtext", o.id);
        styleText(d, o);
        d.textContent = o.text;
      }
      if (d && selId === o.id) { d.classList.add("sel"); if (o.t !== "ink") addHandle(d, o.id, o.t !== "text"); }
    }
    // pola formularza
    if (mode === "form" && C.fields) {
      if (!C.fields.length) toast(t("formNone"), 5000);
      for (const f of C.fields) {
        const d = add("fld", f.id); setBox(d, boxPx(...f.bbox));
        const done = ov.find(o => o.field === f.id);
        if (done && !f.check && f.ft !== "Ch" && done.text) d.style.display = "none";
      }
    }
    // teksty z pliku – tylko w trybie „Tekst”
    if ((mode === "text" || mode === "select") && C.blocks) {
      C.blocks.forEach((it, n) => {
        const cx = (it.bbox[0] + it.bbox[2]) / 2, cy = (it.bbox[1] + it.bbox[3]) / 2;
        if (ov.some(o => o.t === "text" && o.cover && cx >= o.cover.x0 && cx <= o.cover.x1 && cy >= o.cover.y0 && cy <= o.cover.y1)) return;
        const d = add("txhit", "t:" + n);
        setBox(d, boxPx(...it.bbox));
      });
    }
    buildProps();
  }

  function styleText(d, o) {
    d.style.fontFamily = famCss(o.font) + (isSrc(o.font) ? ", " + FAMILY[srcFb(o.font)] : "") + ", sans-serif";
    d.style.fontWeight = o.b ? "700" : "400";
    d.style.fontStyle = o.i ? "italic" : "normal";
    d.style.fontSize = o.size * scale + "px";
    d.style.lineHeight = lineH(o) * scale + "px";
    d.style.whiteSpace = o.w ? "pre-wrap" : "pre";
    d.style.width = o.w ? o.w * scale + "px" : "";
    d.style.fontKerning = "none"; d.style.fontVariantLigatures = "none";
    d.style.color = o.color;
    const [ax, ay] = toPx(o.x, o.y);
    d.style.left = ax + "px"; d.style.top = ay + "px";
    d.style.transform = `rotate(${C.vp.rotation - (o.rot || 0)}deg) translateY(${-baseTop(o) * scale}px)`;
  }
  function inkPath(d, o) {
    const pts = o.pts.map(([x, y]) => toPx(x, y));
    let dd = pts.map((q, k) => (k ? "L" : "M") + q[0].toFixed(1) + " " + q[1].toFixed(1)).join(" ");
    if (pts.length === 1) dd += " l0.1 0";
    const [hp, vp] = d.querySelectorAll("path");
    hp.setAttribute("d", dd); hp.setAttribute("stroke-width", Math.max(12, o.w * scale));
    vp.setAttribute("d", dd); vp.setAttribute("stroke", o.color); vp.setAttribute("stroke-width", Math.max(1, o.w * scale));
  }
  function addHandle(d, id, resizable = true) {
    if (resizable) {
      const h = document.createElement("i");
      h.className = "rh"; h.dataset.h = id;
      h.style.right = "-8px"; h.style.bottom = "-8px";
      d.append(h);
    }
    const r = document.createElement("i");
    r.className = "rot"; r.dataset.r = id; r.title = t("pRotate");
    d.append(r);
  }
  const rotStyle = (d, o) => { d.style.transform = o.rot ? `rotate(${-o.rot}deg)` : ""; };
  /** Ramka (środek, wymiary, kąt) obiektu z prostokątem: rect, img, imgedit. */
  const frameFor = o => (o.t === "imgedit" ? frameOf({ x0: o.bbox[0], y0: o.bbox[1], x1: o.bbox[2], y1: o.bbox[3], rot: o.rot }) : frameOf(o));
  function setFrame(o, f) {
    const x0 = f.cx - f.w / 2, x1 = f.cx + f.w / 2, y0 = f.cy - f.h / 2, y1 = f.cy + f.h / 2;
    if (o.t === "imgedit") o.bbox = [x0, y0, x1, y1]; else { o.x0 = x0; o.x1 = x1; o.y0 = y0; o.y1 = y1; }
  }
  const rotXY = (x, y, th) => [x * Math.cos(th) - y * Math.sin(th), x * Math.sin(th) + y * Math.cos(th)];
  const norm = a => { a = ((a + 180) % 360 + 360) % 360 - 180; return Math.round(a * 10) / 10; };
  /** Środek napisu w układzie PDF (napis obraca się wokół środka, nie wokół punktu zakotwiczenia). */
  function textLocal(o) {
    const el = layer.querySelector(`[data-id="${o.id}"]`);
    const w = el ? el.offsetWidth / scale : 40, h = el ? el.offsetHeight / scale : lineH(o);
    return [w / 2, baseTop(o) - h / 2];
  }
  function setRot(o, deg) {
    deg = norm(deg);
    if (o.t === "text") {
      const [lx, ly] = textLocal(o);
      const a0 = rotXY(lx, ly, ((o.rot || 0) * Math.PI) / 180), a1 = rotXY(lx, ly, (deg * Math.PI) / 180);
      o.x += a0[0] - a1[0]; o.y += a0[1] - a1[1];
    }
    o.rot = deg;
  }

  // ── pasek właściwości ──
  function buildProps() {
    const bar = $("propBar");
    bar.textContent = "";
    const o = find(selId);
    const isSrcImg = selId && selId.startsWith("s:");
    const mk = (tag, props = {}, kids = []) => { const e = document.createElement(tag); Object.assign(e, props); e.append(...kids); return e; };
    if (!o && !isSrcImg) {
      if (mode === "mark") {
        bar.hidden = false;
        const kinds = [["hl", "pMarkHl"], ["ul", "pMarkUl"], ["st", "pMarkSt"]];
        for (const [k, key] of kinds) { const b = mk("button", { textContent: t(key), className: markKind === k ? "on" : "" }); b.onclick = () => { markKind = k; if (k === "hl" && markColor === "#d32f2f") markColor = "#ffeb3b"; buildProps(); }; bar.append(b); }
        for (const c of ["#ffeb3b", "#a5f3a0", "#ffb3d1", "#d32f2f"]) { const sw = mk("button", { className: "sw" + (markColor === c ? " on" : "") }); sw.style.background = c; sw.onclick = () => { markColor = c; buildProps(); }; bar.append(sw); }
      } else if (mode === "pen") {
        bar.hidden = false;
        for (const c of ["#000000", "#1d4ed8", "#d32f2f", "#16a34a"]) { const sw = mk("button", { className: "sw" + (penColor === c ? " on" : "") }); sw.style.background = c; sw.onclick = () => { penColor = c; buildProps(); }; bar.append(sw); }
        const w = mk("input", { type: "number", min: 0.5, max: 30, step: 0.5, value: penW, title: t("pWidth") });
        w.onchange = () => { penW = Math.max(0.5, Math.min(30, +w.value || 2)); };
        bar.append(w);
      } else if (mode === "rect") {
        bar.hidden = false;
        for (const [k, g] of [["rect", "▭"], ["ellipse", "◯"], ["line", "╱"], ["arrow", "➚"]]) { const b = mk("button", { textContent: g, className: shapeKind === k ? "on" : "", style: "font-size:17px" }); b.onclick = () => { shapeKind = k; buildProps(); }; bar.append(b); }
        const fb = mk("button", { textContent: shapeFill ? "■" : "□", title: t(shapeFill ? "pFill" : "pOutline"), style: "font-size:17px" });
        fb.onclick = () => { shapeFill = !shapeFill; if (!shapeFill && shapeColor === "#ffeb3b") shapeColor = "#d32f2f"; buildProps(); };
        bar.append(fb);
        for (const c of ["#ffeb3b", "#ffffff", "#000000", "#d32f2f", "#1d4ed8", "#16a34a"]) { const sw = mk("button", { className: "sw" + (shapeColor === c ? " on" : "") }); sw.style.background = c; sw.onclick = () => { shapeColor = c; if (shapeFill && (c === "#ffffff" || c === "#000000")) toast(t(c === "#ffffff" ? "pWhite" : "pBlack"), 6000); buildProps(); }; bar.append(sw); }
        const w = mk("input", { type: "number", min: 0.5, max: 40, step: 0.5, value: shapeW, title: t("pWidth") });
        w.onchange = () => { shapeW = Math.max(0.5, Math.min(40, +w.value || 2)); };
        bar.append(w);
      } else bar.hidden = true;
      return;
    }
    bar.hidden = false;
    const angle = ob => {
      const a = mk("input", { type: "number", min: -180, max: 180, step: 1, value: Math.round((ob.rot || 0) * 10) / 10, title: t("pAngle"), style: "width:64px" });
      a.onchange = () => { api.pushUndo(); setRot(ob, +a.value || 0); api.changed(); build(); };
      const r = mk("button", { textContent: "⟳", title: t("pRotate"), style: "font-size:16px" });
      r.onclick = () => { api.pushUndo(); setRot(ob, (ob.rot || 0) + 90); api.changed(); build(); };
      return [a, r];
    };
    const del = mk("button", { title: t("pDelete"), innerHTML: '<svg><use href="#i-trash"/></svg>' });
    del.onclick = () => deleteSel();
    if (o?.t === "text") {
      const fs = mk("select", { title: t("pFont") }, [["sans", "pSans"], ["serif", "pSerif"], ["mono", "pMono"], ["calibri", "pCalibri"], ["cambria", "pCambria"]].map(([v, k]) => mk("option", { value: v, textContent: t(k) })));
      if (isSrc(o.font)) fs.prepend(mk("option", { value: o.font, textContent: srcFonts.get(o.font)?.name || "PDF" }));
      fs.value = o.font;
      fs.onchange = async () => { await ensureFace(fs.value, o.b, o.i); upd(o, { font: fs.value }); };
      const sz = mk("input", { type: "number", min: 4, max: 400, step: 1, value: Math.round(o.size * 10) / 10, title: t("pSize") });
      sz.onchange = () => upd(o, { size: Math.max(4, Math.min(400, +sz.value || o.size)) });
      const b = mk("button", { textContent: "B", title: t("pBold"), className: o.b ? "on" : "" }); b.style.fontWeight = "700";
      b.onclick = async () => { await ensureFace(o.font, !o.b, o.i); upd(o, { b: o.b ? 0 : 1 }); };
      const i = mk("button", { textContent: "I", title: t("pItalic"), className: o.i ? "on" : "" }); i.style.fontStyle = "italic";
      i.onclick = async () => { await ensureFace(o.font, o.b, !o.i); upd(o, { i: o.i ? 0 : 1 }); };
      const col = mk("input", { type: "color", value: o.color, title: t("pColor") });
      col.oninput = () => { o.color = col.value; const d = layer.querySelector(`[data-id="${o.id}"]`); if (d) d.style.color = o.color; };
      col.onchange = () => upd(o, { color: col.value });
      bar.append(fs, sz, b, i, col, ...angle(o), del);
    } else if (o?.t === "rect") {
      const sw = (c, a, title) => { const bt = mk("button", { className: "sw" + (o.color === c && (o.alpha ?? 1) === a ? " on" : ""), title }); bt.style.background = c; bt.onclick = () => { if (o.fill !== false && (c === "#ffffff" || c === "#000000")) toast(title, 6000); upd(o, { color: c, alpha: a }); }; return bt; };
      const col = mk("input", { type: "color", value: o.color, title: t("pColor") });
      col.onchange = () => upd(o, { color: col.value });
      const fb = mk("button", { textContent: o.fill !== false ? "■" : "□", title: t(o.fill !== false ? "pFill" : "pOutline"), style: "font-size:17px" });
      fb.onclick = () => upd(o, o.fill !== false ? { fill: false, alpha: 1 } : { fill: true });
      const parts = [sw("#ffeb3b", 0.4, t("pHighlight")), sw("#ffffff", 1, t("pWhite")), sw("#000000", 1, t("pBlack")), col, fb];
      if (o.fill === false) { const w = mk("input", { type: "number", min: 0.5, max: 40, step: 0.5, value: o.sw || 2, title: t("pWidth") }); w.onchange = () => upd(o, { sw: Math.max(0.5, +w.value || 2) }); parts.push(w); }
      bar.append(...parts, ...angle(o), del);
    } else if (o?.t === "ink") {
      for (const c of ["#000000", "#1d4ed8", "#d32f2f", "#16a34a"]) { const sw = mk("button", { className: "sw" + (o.color === c ? " on" : "") }); sw.style.background = c; sw.onclick = () => upd(o, { color: c }); bar.append(sw); }
      const w = mk("input", { type: "number", min: 0.5, max: 30, step: 0.5, value: o.w, title: t("pWidth") });
      w.onchange = () => upd(o, { w: Math.max(0.5, Math.min(30, +w.value || o.w)) });
      const extra = [];
      if (o.pts.length === 2) { const ab = mk("button", { textContent: "➚", className: o.arrow ? "on" : "", style: "font-size:17px" }); ab.onclick = () => upd(o, { arrow: !o.arrow }); extra.push(ab); }
      bar.append(w, ...extra, del);
    } else if (o && (o.t === "img" || o.t === "imgedit")) {
      bar.append(...angle(o), del);
    } else {
      bar.append(del);
    }
  }
  function upd(o, patch) { api.pushUndo(); Object.assign(o, patch); api.changed(); build(); }

  // ── zaznaczanie, usuwanie ──
  function select(id) { selId = id; build(); }
  function ensureImgEdit(id) {
    if (id.startsWith("ie:") || !id.startsWith("s:")) return find(id);
    const k = +id.slice(2);
    let o = P.ov?.find(x => x.t === "imgedit" && x.k === k);
    if (!o) {
      const im = C.imgs.find(x => x.k === k);
      o = { id: "ie:" + k, t: "imgedit", k, bbox0: [...im.bbox], bbox: [...im.bbox] };
      (P.ov ||= []).push(o);
    }
    return o;
  }
  function deleteSel() {
    if (!selId || !P) return false;
    api.pushUndo();
    if (selId.startsWith("s:")) { const o = ensureImgEdit(selId); o.del = true; }
    else {
      const o = find(selId);
      if (!o) return false;
      if (o.t === "imgedit") o.del = true;
      else if (o.t === "text" && o.cover) o.text = "";
      else P.ov = P.ov.filter(x => x !== o);
    }
    selId = null;
    api.changed(); build();
    return true;
  }

  // ── OCR: rozpoznawanie tekstu na stronach, które są obrazem (np. wydruk „Microsoft Print to PDF”) ──
  let ocrWorker = null, ocrBusy = false;
  const loadScript = src => new Promise((res, rej) => { const el = document.createElement("script"); el.src = src; el.onload = res; el.onerror = () => rej(new Error("script " + src)); document.head.appendChild(el); });
  async function getOcr() {
    if (ocrWorker) return ocrWorker;
    if (!window.Tesseract) await loadScript(new URL("lib/ocr/tesseract.min.js", location.href).href);
    const base = new URL("lib/ocr/", location.href).href;
    ocrWorker = await window.Tesseract.createWorker("pol+eng", 1, {
      workerPath: base + "worker.min.js", corePath: base + "core", langPath: base + "lang", workerBlobURL: false, gzip: true,
      logger: m => { if (m.status === "recognizing text" && ocrBusy) toast(ocrLabel + t("ocrBusy") + " " + Math.round((m.progress || 0) * 100) + "%", 60000); },
    });
    return ocrWorker;
  }
  /** Rozpoznaje tekst jednej strony i zapisuje bloki w jej kontekście; zwraca liczbę bloków (0 – nic nie znaleziono). */
  async function ocrCtx(c, label) {
    if (c.vp.rotation % 360 !== 0) return -1;
    const k = Math.min(4, Math.max(1.5, 2600 / c.vp.width));
    const vp = c.page.getViewport({ scale: k, rotation: c.vp.rotation });
    const cv = document.createElement("canvas"); cv.width = Math.ceil(vp.width); cv.height = Math.ceil(vp.height);
    const cx = cv.getContext("2d", { willReadFrequently: true });
    cx.fillStyle = "#fff"; cx.fillRect(0, 0, cv.width, cv.height);
    await c.page.render({ canvasContext: cx, viewport: vp, canvas: cv }).promise;
    ocrLabel = label || "";
    const w = await getOcr();
    const res = await w.recognize(cv, {}, { blocks: true });
    await ensureFace("sans", 0, 0);
    const mc = document.createElement("canvas").getContext("2d");
    mc.font = "400 100px " + FAMILY.sans;
    const items = [];
    const segs = [];
    for (const bl of res.data.blocks || []) for (const pa of bl.paragraphs || []) for (const ln of pa.lines || []) {
      const ws = (ln.words || []).filter(w => (w.text || "").trim() && w.bbox);
      if (!ws.length) { if (ln.text && ln.bbox) segs.push({ text: ln.text, bbox: ln.bbox, baseline: ln.baseline, conf: ln.confidence ?? 100 }); continue; }
      const hpx = Math.max(1, ln.bbox.y1 - ln.bbox.y0);
      let cur = null;
      for (const w of ws) {
        if (cur && w.bbox.x0 - cur.bbox.x1 <= 1.6 * hpx) { cur.text += " " + w.text.trim(); cur.bbox.x1 = Math.max(cur.bbox.x1, w.bbox.x1); cur.bbox.y0 = Math.min(cur.bbox.y0, w.bbox.y0); cur.bbox.y1 = Math.max(cur.bbox.y1, w.bbox.y1); cur.n++; cur.cs += w.confidence ?? 100; }
        else { if (cur) segs.push(cur); cur = { text: w.text.trim(), bbox: { ...w.bbox }, baseline: ln.baseline, n: 1, cs: w.confidence ?? 100 }; }
      }
      if (cur) segs.push(cur);
      for (const sg of segs) if (sg.conf === undefined) sg.conf = sg.cs / sg.n;
    }
    for (const sg of segs) {
      const str = (sg.text || "").replace(/\s+/g, " ").trim();
      if (!str || (sg.conf ?? 100) < 35 || !/[\p{L}\p{N}]/u.test(str)) continue;
      const b = sg.bbox;
      const a0 = c.vp.convertToPdfPoint(b.x0 / k, b.y1 / k), a1 = c.vp.convertToPdfPoint(b.x1 / k, b.y0 / k);
      const wPt = Math.abs(a1[0] - a0[0]);
      const m100 = mc.measureText(str).width;
      if (!m100 || wPt < 2) continue;
      const size = Math.min(200, Math.max(4, (wPt / m100) * 100));
      const bl0 = sg.baseline;
      let by = b.y1 - (b.y1 - b.y0) * 0.2;
      if (bl0 && Number.isFinite(bl0.y0) && bl0.y0 >= b.y0 && bl0.y0 <= b.y1) by = bl0.y0;
      const bp = c.vp.convertToPdfPoint(b.x0 / k, by / k);
      const pad = 0.1 * size;
      items.push({ str, wd: wPt, x: Math.min(a0[0], a1[0]), y: bp[1], size, rot: 0, fam: "sans", bold: 0, ital: 0,
        bbox: [Math.min(a0[0], a1[0]) - pad, Math.min(a0[1], a1[1]) - pad, Math.max(a0[0], a1[0]) + pad, Math.max(a0[1], a1[1]) + pad] });
    }
    if (!items.length) return 0;
    c.items = items; c.blocks = buildBlocks(items); c.ocr = true;
    return c.blocks.length;
  }
  let ocrLabel = "";
  async function runOcr(all) {
    if (ocrBusy) return;
    if (!P || !C) return;
    ocrBusy = true;
    try {
      const list = all ? (api.allPages?.() || [P]) : [P];
      let total = 0, done = 0, skipped = 0;
      for (let i = 0; i < list.length; i++) {
        const p = list[i];
        const c = p === P ? C : await pageCtx(p);
        const lab = all ? t("ocrPage").replace("{i}", i + 1).replace("{n}", list.length) + " " : "";
        toast(lab + t("ocrBusy") + " 0%", 60000);
        if (all) { await loadItems(c); if (c.items.length && !c.ocr) { continue; } }
        const n = await ocrCtx(c, lab);
        if (n < 0) { if (!all) { toast(t("ocrRot"), 5000); return; } skipped++; continue; }
        if (n > 0) { total += n; done++; }
      }
      if (!total) { toast(t("ocrNone"), 6000); return; }
      if (mode !== "text") setMode("text"); else build();
      toast(all ? t("ocrDoneAll").replace("{p}", done).replace("{n}", total) : t("ocrDone").replace("{n}", total), 9000);
    } catch (err) { console.error(err); toast(t("ocrFail"), 7000); }
    finally { ocrBusy = false; }
  }

  // ── tryby ──
  function setMode(m) {
    if (editing) finishEdit();
    mode = m;
    for (const b of document.querySelectorAll("#modeBar .mode")) b.classList.toggle("on", b.dataset.mode === m);
    if (m === "sign") { mode = "select"; for (const b of document.querySelectorAll("#modeBar .mode")) b.classList.toggle("on", b.dataset.mode === "select"); openSign(); refresh(); return; }
    if (m === "ocr") { mode = "select"; for (const b of document.querySelectorAll("#modeBar .mode")) b.classList.toggle("on", b.dataset.mode === "select"); runOcr(false); refresh(); return; }
    if (m === "ocrall") { mode = "select"; for (const b of document.querySelectorAll("#modeBar .mode")) b.classList.toggle("on", b.dataset.mode === "select"); runOcr(true); refresh(); return; }
    if (m === "image") { $("imgFile").value = ""; $("imgFile").click(); mode = "select"; for (const b of document.querySelectorAll("#modeBar .mode")) b.classList.toggle("on", b.dataset.mode === "select"); }
    else if (m !== "select") selId = null;
    refresh();
  }
  for (const b of document.querySelectorAll("#modeBar .mode")) b.onclick = () => setMode(b.dataset.mode);

  // ── wstawianie obrazu ──
  async function placeImage(bytes, widthFrac = 0.33) {
    {
      if (!imageKind(bytes)) { // inny format → PNG przez płótno
        const bmp = await createImageBitmap(new Blob([bytes]));
        const c = document.createElement("canvas"); c.width = bmp.width; c.height = bmp.height;
        c.getContext("2d").drawImage(bmp, 0, 0);
        bytes = new Uint8Array(await (await new Promise(r => c.toBlob(r, "image/png"))).arrayBuffer());
      }
      const url = URL.createObjectURL(new Blob([bytes], { type: imageKind(bytes) === "jpg" ? "image/jpeg" : "image/png" }));
      const probe = new Image(); probe.src = url; await probe.decode();
      const id = newId();
      imgStore.set(id, { bytes, url, el: probe });
      // środek widocznej strony, szerokość ≈ 1/3 strony
      const w = stageW * widthFrac, h = w * probe.naturalHeight / probe.naturalWidth;
      const l = (stageW - w) / 2, tp = (stageH - h) / 2;
      const a = toPdf(l, tp + h), b2 = toPdf(l + w, tp);
      const o = { id: newId(), t: "img", data: id, x0: Math.min(a[0], b2[0]), y0: Math.min(a[1], b2[1]), x1: Math.max(a[0], b2[0]), y1: Math.max(a[1], b2[1]) };
      api.pushUndo();
      (P.ov ||= []).push(o);
      selId = o.id;
      api.changed(); build();
    }
  }
  $("imgFile").onchange = async e => {
    const f = e.target.files?.[0];
    if (!f || !P || !C) return;
    try { await placeImage(new Uint8Array(await f.arrayBuffer())); }
    catch (err) { console.error(err); toast(t("imgPickFail"), 4000); }
  };

  // ── podpis ──
  const pad = $("signPad"), pctx = pad.getContext("2d");
  let signing = false, drawn = false, lastP = null;
  function clearPad() { pctx.clearRect(0, 0, pad.width, pad.height); drawn = false; }
  function openSign() {
    if (!P) return;
    clearPad();
    $("dlgSign").showModal();
  }
  const padPt = e => { const r = pad.getBoundingClientRect(); return [(e.clientX - r.left) * pad.width / r.width, (e.clientY - r.top) * pad.height / r.height]; };
  pad.addEventListener("pointerdown", e => { signing = true; lastP = padPt(e); pad.setPointerCapture(e.pointerId); pctx.strokeStyle = "#0b1f6b"; pctx.fillStyle = "#0b1f6b"; pctx.lineWidth = 3.2; pctx.lineCap = "round"; pctx.lineJoin = "round"; pctx.beginPath(); pctx.arc(lastP[0], lastP[1], 1.6, 0, 7); pctx.fill(); drawn = true; });
  pad.addEventListener("pointermove", e => { if (!signing) return; const q = padPt(e); pctx.beginPath(); pctx.moveTo(lastP[0], lastP[1]); pctx.lineTo(q[0], q[1]); pctx.stroke(); lastP = q; });
  pad.addEventListener("pointerup", () => { signing = false; });
  $("signClear").onclick = clearPad;
  $("dlgSign").addEventListener("close", async () => {
    if ($("dlgSign").returnValue !== "ok" || !drawn || !P) return;
    // przytnij do narysowanego obszaru
    const d = pctx.getImageData(0, 0, pad.width, pad.height).data;
    let x0 = pad.width, y0 = pad.height, x1 = 0, y1 = 0;
    for (let y = 0; y < pad.height; y++) for (let x = 0; x < pad.width; x++) if (d[(y * pad.width + x) * 4 + 3] > 8) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 <= x0) return;
    const m = 6; x0 = Math.max(0, x0 - m); y0 = Math.max(0, y0 - m); x1 = Math.min(pad.width - 1, x1 + m); y1 = Math.min(pad.height - 1, y1 + m);
    const c = document.createElement("canvas"); c.width = x1 - x0 + 1; c.height = y1 - y0 + 1;
    c.getContext("2d").drawImage(pad, x0, y0, c.width, c.height, 0, 0, c.width, c.height);
    const bytes = new Uint8Array(await (await new Promise(r => c.toBlob(r, "image/png"))).arrayBuffer());
    await placeImage(bytes, 0.28);
  });

  // ── tekst: edycja w miejscu ──
  function startEdit(o) {
    const d = layer.querySelector(`[data-id="${o.id}"]`);
    if (!d) return;
    editing = { id: o.id, o, fresh: !!o._fresh, before: o.text, pushed: !!o._fresh };
    delete o._fresh;
    d.classList.add("editing");
    try { d.contentEditable = "plaintext-only"; } catch { d.contentEditable = "true"; }
    if (d.contentEditable !== "plaintext-only") d.contentEditable = "true";
    d.focus();
    const r = document.createRange(); r.selectNodeContents(d);
    const s = getSelection(); s.removeAllRanges(); s.addRange(r);
    d.oninput = () => {
      if (!editing.pushed) { editing.pushed = true; api.pushUndo(); }
      o.text = d.innerText.replace(/\n$/, "");
    };
    d.onblur = () => finishEdit();
    d.onkeydown = ev => { if (ev.key === "Escape") { ev.preventDefault(); d.blur(); } ev.stopPropagation(); };
  }
  function finishEdit() {
    if (!editing) return;
    const { o, fresh } = editing;
    editing = null;
    const d = layer.querySelector(`[data-id="${o.id}"]`);
    if (d) { d.onblur = null; d.classList.remove("editing"); d.contentEditable = "false"; }
    const text = (d ? d.innerText : o.text).replace(/\n$/, "");
    o.text = text;
    if ((!text && !o.cover && !o.field) || (fresh && !o.field && o.orig !== undefined && text === o.orig)) {
      P.ov = P.ov.filter(x => x !== o); if (selId === o.id) selId = null;
    }
    api.changed();
    build();
  }

  // ── obsługa wskaźnika ──
  const pt = e => { const r = layer.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  // Palec w trybie „Wskaźnik”: przesunięcie przewija kartkę, a zaznacza lub otwiera tekst dopiero krótkie dotknięcie.
  let tap = null;
  layer.addEventListener("pointerdown", e => {
    if (e.pointerType === "touch" && mode === "select" && !editing && !e.target.closest(".rh, .rot, .ov.sel")) { tap = { pid: e.pointerId, x: e.clientX, y: e.clientY }; return; }
    down(e, false);
  });
  layer.addEventListener("pointercancel", () => { tap = null; });
  layer.addEventListener("pointerup", e => {
    const a = tap; tap = null;
    if (a && a.pid === e.pointerId && Math.hypot(e.clientX - a.x, e.clientY - a.y) < 10) down(e, true);
  });
  const down = async (e, tapped) => {
    if (!P || !C || e.button > 0) return;
    if (editing && !e.target.closest(".editing")) finishEdit();
    else if (editing) return; // klik w edytowanym tekście
    const [px, py] = pt(e);
    const handle = e.target.closest(".rh");
    const rh = e.target.closest(".rot");
    const el = e.target.closest(".ov[data-id]");
    const id = handle ? handle.dataset.h : rh ? rh.dataset.r : el?.dataset.id;
    if (rh) { e.preventDefault(); beginDrag(e, "rotate", id, px, py); return; }

    // uchwyt zmiany rozmiaru
    if (handle) {
      e.preventDefault();
      beginDrag(e, "resize", id, px, py);
      return;
    }
    // istniejący obiekt
    if (el && el.classList.contains("hit") && (mode === "select" || mode === "text" || mode === "rect" || (mode === "form" && find(id)?.t === "text"))) {
      e.preventDefault();
      const o = find(id);
      if ((mode === "text" || mode === "form") && o?.t === "text" && !o.fieldValues) { select(id); startEdit(o); return; }
      select(id);
      if (!tapped) beginDrag(e, "move", id, px, py);
      return;
    }
    // tekst z pliku (w trybie „Tekst”, a we „Wskaźniku” – po kliknięciu w napis)
    const onTx = el?.dataset.id?.startsWith("t:");
    if (mode === "text" || (mode === "select" && onTx)) {
      const tx = el?.dataset.id?.startsWith("t:") ? C.blocks[+el.dataset.id.slice(2)] : null;
      e.preventDefault();
      api.pushUndo();
      let o;
      if (tx) {
        const bb = boxPx(...tx.bbox);
        const col = sample(bb);
        o = { id: newId(), t: "text", x: tx.x, y: tx.y, size: Math.round(tx.size * 10) / 10, font: tx.fam, b: tx.bold, i: tx.ital, color: col.fg, text: tx.str, orig: tx.str, pieces: tx.pieces, rot: tx.rot, _fresh: true,
          w: tx.n > 1 ? (tx.pieces?.length > 1 && !C.vp.rotation ? Math.max(tx.w, C.vp.width - tx.x - 36) : tx.w) : undefined, // wiersze rozdzielone twardym podziałem: pisanie do marginesu strony, nie tylko do końca najdłuższego wiersza
          lh: tx.n > 1 ? Math.round(tx.lh * 1000) / 1000 : undefined,
          cover: { x0: tx.bbox[0], y0: tx.bbox[1], x1: tx.bbox[2], y1: tx.bbox[3], color: col.bg } };
        await ensureFace(o.font, o.b, o.i);
        toast(t("editHintCover"), 7000);
      } else {
        // nowy tekst: lewy górny róg pola w klikniętym miejscu
        if (!C.blocks?.length && !C.ocr && mode !== "form") toast(t("ocrHint"), 7000);
        const size = last.size;
        const a = toPdf(px, py + baseTop({ font: last.font, size }) * scale);
        o = { id: newId(), t: "text", x: a[0], y: a[1], size, font: last.font, b: last.b, i: last.i, color: last.color, text: "", rot: C.vp.rotation, _fresh: true };
        await ensureFace(o.font, o.b, o.i);
      }
      (P.ov ||= []).push(o);
      selId = o.id;
      api.changed();
      build();
      startEdit(o);
      return;
    }
    // pisak
    if (mode === "pen") {
      e.preventDefault();
      const a = toPdf(px, py);
      const o = { id: newId(), t: "ink", pts: [a], color: penColor, w: penW };
      api.pushUndo();
      (P.ov ||= []).push(o);
      build();
      beginDrag(e, "pen", o.id, px, py);
      drag.moved = true; // rysowanie od razu
      return;
    }
    // zakreślanie
    if (mode === "mark") {
      e.preventDefault();
      const rb = document.createElement("div"); rb.className = "ov rubber"; layer.append(rb);
      beginDrag(e, "mark", "", px, py);
      drag.rb = rb; drag.moved = true;
      return;
    }
    // pola formularza
    if (mode === "form") {
      const fd = el?.dataset.id?.startsWith("f:") ? C.fields.find(f => f.id === el.dataset.id) : null;
      if (!fd) { if (selId) select(null); return; }
      e.preventDefault();
      const [x0, y0, x1, y1] = fd.bbox;
      const size = Math.max(6, Math.min(14, (y1 - y0) * 0.68));
      let o;
      if (fd.ft === "Ch") {
        if (fd.options.some(opt => opt.displayValue !== opt.exportValue)) return toast(t("formChoiceComplex"), 7000);
        const page = P;
        const ex = P.ov?.find(x => x.field === fd.id);
        const current = ex?.fieldValues ?? fd.values;
        const dlg = $("dlgChoice"), values = $("choiceValues");
        $("choiceField").textContent = fd.fieldName;
        values.replaceChildren();
        values.multiple = fd.multiSelect;
        values.size = fd.multiSelect ? Math.min(7, Math.max(2, fd.options.length)) : 1;
        if (!fd.multiSelect) values.add(new Option(t("formChoiceEmpty"), ""));
        for (const opt of fd.options) values.add(new Option(opt.displayValue, opt.exportValue));
        for (const opt of values.options) opt.selected = current.includes(opt.value);
        dlg.returnValue = "cancel";
        const pending = new Promise(resolve => dlg.addEventListener("close", () => resolve(dlg.returnValue), { once: true }));
        dlg.showModal();
        if (await pending !== "ok" || P !== page) return;
        const choices = [...values.selectedOptions].map(x => x.value).filter(x => x !== "");
        if (JSON.stringify(choices) === JSON.stringify(current)) return;
        api.pushUndo();
        P.ov = (P.ov || []).filter(x => x.field !== fd.id);
        o = { id: newId(), t: "text", field: fd.id, fieldName: fd.fieldName, fieldValues: choices, fieldRect: [...fd.bbox],
          x: x0 + 2, y: y0 + (y1 - y0 - size * 0.93) / 2 + size * 0.2, size, font: "sans", b: 0, i: 0,
          color: "#000000", text: choices.join(", "), rot: C.vp.rotation, cover: { x0, y0, x1, y1, color: "#ffffff" } };
        (P.ov ||= []).push(o);
        selId = null; api.changed(); build(); return;
      }
      api.pushUndo();
      if (fd.check) {
        const ex = P.ov?.find(o => o.field === fd.id);
        const current = ex ? ex.fieldChecked : fd.radio ? fd.value === fd.option : fd.value != null && fd.value !== "Off" && fd.value !== "";
        const checked = fd.radio || !current;
        if (ex) P.ov = P.ov.filter(x => x !== ex);
        if (fd.radio) {
          for (const page of api.allPages()) {
            if (page.src === P.src && (page === P || page.idx !== P.idx)) {
              page.ov = (page.ov || []).filter(x => x.fieldName !== fd.fieldName);
            }
          }
        }
        // W podglądzie wyłącz pozostałe przyciski grupy na tej stronie; przy zapisie
        // pole radio samo wyłączy wszystkie inne widżety, również na innych stronach.
        if (fd.radio) for (const other of C.fields.filter(f => f.radio && f.fieldName === fd.fieldName && f.id !== fd.id)) {
          const [a, b, c, d] = other.bbox;
          (P.ov ||= []).push({ id: newId(), t: "ink", field: other.id, fieldName: other.fieldName,
            fieldChecked: false, fieldOption: other.option, fieldRect: [...other.bbox], pts: [], color: "#000000", w: 1,
            cover: { x0: a + 1, y0: b + 1, x1: c - 1, y1: d - 1, color: "#ffffff" } });
        }
        const w = x1 - x0, h = y1 - y0, m = Math.min(w, h);
        o = { id: newId(), t: "ink", field: fd.id, fieldName: fd.fieldName, fieldChecked: checked, fieldOption: fd.option,
          fieldRect: [...fd.bbox], cover: { x0: x0 + 1, y0: y0 + 1, x1: x1 - 1, y1: y1 - 1, color: "#ffffff" }, color: "#000000", w: Math.max(1, m * 0.1),
          pts: checked ? [[x0 + w * 0.2, y0 + h * 0.5], [x0 + w * 0.42, y0 + h * 0.22], [x0 + w * 0.8, y0 + h * 0.78]] : [] };
        (P.ov ||= []).push(o);
        selId = o.id; api.changed(); build();
        return;
      }
      const previous = P.ov?.find(x => x.field === fd.id);
      if (previous) { selId = previous.id; build(); startEdit(previous); return; }
      const hasVal = fd.value != null && String(fd.value) !== "";
      o = { id: newId(), t: "text", field: fd.id, fieldName: fd.fieldName, fieldRect: [...fd.bbox], x: x0 + 2, y: y0 + (y1 - y0 - size * 0.93) / 2 + size * 0.2, size, font: "sans", b: 0, i: 0, color: "#000000", text: hasVal ? String(fd.value) : "", rot: C.vp.rotation, _fresh: true,
        cover: hasVal ? { x0, y0, x1, y1, color: "#ffffff" } : null };
      await ensureFace("sans", 0, 0);
      (P.ov ||= []).push(o);
      selId = o.id; api.changed(); build();
      startEdit(o);
      return;
    }
    // kształty: prostokąt, elipsa, linia, strzałka
    if (mode === "rect") {
      e.preventDefault();
      const a = toPdf(px, py);
      api.pushUndo();
      if (shapeKind === "line" || shapeKind === "arrow") {
        const o = { id: newId(), t: "ink", pts: [a, [...a]], color: shapeColor === "#ffeb3b" ? "#d32f2f" : shapeColor, w: shapeW, arrow: shapeKind === "arrow" };
        (P.ov ||= []).push(o);
        selId = o.id;
        build();
        beginDrag(e, "line", o.id, px, py);
        drag.moved = true;
        return;
      }
      const fill = shapeFill;
      const o = { id: newId(), t: "rect", kind: shapeKind, fill, sw: shapeW, x0: a[0], x1: a[0], y0: a[1], y1: a[1], color: shapeColor, alpha: fill && shapeColor === "#ffeb3b" ? 0.4 : 1 };
      (P.ov ||= []).push(o);
      selId = o.id;
      build();
      beginDrag(e, "draw", o.id, px, py, a);
      return;
    }
    // puste miejsce
    if (selId) select(null);
  };

  function sample(bb) {
    const out = { bg: "#ffffff", fg: last.color };
    try {
      if (!img.naturalWidth) return out;
      const k = img.naturalWidth / stageW;
      const c = document.createElement("canvas");
      const x = Math.max(0, Math.floor((bb.l - 2) * k)), y = Math.max(0, Math.floor((bb.t - 2) * k));
      const w = Math.min(img.naturalWidth - x, Math.ceil((bb.w + 4) * k)), h = Math.min(img.naturalHeight - y, Math.ceil((bb.h + 4) * k));
      if (w < 2 || h < 2) return out;
      c.width = w; c.height = h;
      const cx = c.getContext("2d", { willReadFrequently: true });
      cx.drawImage(img, x, y, w, h, 0, 0, w, h);
      const d = cx.getImageData(0, 0, w, h).data;
      const rgb = (i) => [d[i], d[i + 1], d[i + 2]];
      // tło: najczęstszy kolor na obwodzie pola; tekst: najciemniejszy punkt w środku
      const cnt = new Map();
      const edge = (xx, yy) => { const i = (yy * w + xx) * 4; const key = (d[i] >> 3) + "," + (d[i + 1] >> 3) + "," + (d[i + 2] >> 3); const v = cnt.get(key) || { n: 0, c: rgb(i) }; v.n++; cnt.set(key, v); };
      for (let xx = 0; xx < w; xx++) { edge(xx, 0); edge(xx, h - 1); }
      for (let yy = 0; yy < h; yy++) { edge(0, yy); edge(w - 1, yy); }
      let best = null; for (const v of cnt.values()) if (!best || v.n > best.n) best = v;
      const hex = a => "#" + a.map(v => v.toString(16).padStart(2, "0")).join("");
      if (best) out.bg = hex(best.c);
      let dark = 999, dc = null;
      for (let i = 0; i < d.length; i += 4) { const l = d[i] + d[i + 1] + d[i + 2]; if (l < dark) { dark = l; dc = rgb(i); } }
      if (dc) out.fg = hex(dc);
    } catch { /* domyślne kolory */ }
    return out;
  }

  function beginDrag(e, kind, id, px, py, anchor) {
    drag = { kind, id, px, py, pid: e.pointerId, moved: false, anchor, start: null, pushed: kind === "draw" };
    layer.setPointerCapture?.(e.pointerId);
  }
  layer.addEventListener("pointermove", e => {
    if (!drag || e.pointerId !== drag.pid) return;
    const [px, py] = pt(e);
    const dx = px - drag.px, dy = py - drag.py;
    if (!drag.moved && Math.hypot(dx, dy) < 3 && drag.kind !== "draw") return;
    if (!drag.moved) {
      drag.moved = true;
      if (!drag.pushed) { api.pushUndo(); drag.pushed = true; }
      // obraz z pliku: dopiero teraz powstaje wpis o zmianie
      if (drag.id.startsWith("s:")) { const o = ensureImgEdit(drag.id); drag.id = o.id; selId = o.id; build(); }
      const o = find(drag.id);
      drag.start = o ? JSON.parse(JSON.stringify(o)) : null;
      if (o && drag.kind === "rotate") {
        const el = layer.querySelector(`[data-id="${o.id}"]`), r = el.getBoundingClientRect(), lr = layer.getBoundingClientRect();
        drag.center = [r.left + r.width / 2 - lr.left, r.top + r.height / 2 - lr.top];
        if (o.t === "text") { const [lx, ly] = textLocal(o); const a = rotXY(lx, ly, ((o.rot || 0) * Math.PI) / 180); drag.cpdf = [o.x + a[0], o.y + a[1]]; }
      }
      if (o && drag.kind === "resize" && o.t !== "text" && o.t !== "ink") drag.f0 = frameFor(o);
    }
    if (drag.kind === "pen") {
      const o = find(drag.id); if (!o) return;
      const q = toPdf(px, py), l = o.pts[o.pts.length - 1];
      if (Math.hypot(q[0] - l[0], q[1] - l[1]) * scale < 1.5) return;
      o.pts.push(q);
      const dv = layer.querySelector(`[data-id="${o.id}"]`); if (dv) inkPath(dv, o);
      return;
    }
    if (drag.kind === "line") {
      const o = find(drag.id); if (!o) return;
      let q = toPdf(px, py);
      if (e.shiftKey) { const a = o.pts[0], ang = Math.round(Math.atan2(q[1] - a[1], q[0] - a[0]) / (Math.PI / 12)) * (Math.PI / 12), L = Math.hypot(q[0] - a[0], q[1] - a[1]); q = [a[0] + L * Math.cos(ang), a[1] + L * Math.sin(ang)]; }
      o.pts[1] = q;
      const dv = layer.querySelector(`[data-id="${o.id}"]`); if (dv) inkPath(dv, o);
      return;
    }
    if (drag.kind === "mark") {
      const l = Math.min(drag.px, px), t2 = Math.min(drag.py, py);
      Object.assign(drag.rb.style, { left: l + "px", top: t2 + "px", width: Math.abs(px - drag.px) + "px", height: Math.abs(py - drag.py) + "px" });
      drag.cur = [px, py];
      return;
    }
    const o = find(drag.id);
    if (!o || !drag.start) return;
    const s = drag.start;
    if (drag.kind === "rotate") {
      const [cx, cy] = drag.center;
      let rot = (Math.atan2(-(py - cy), px - cx) * 180) / Math.PI - 90 + C.vp.rotation;
      rot = norm(rot);
      if (e.shiftKey) rot = Math.round(rot / 15) * 15;
      else for (const k of [-180, -90, 0, 90, 180]) if (Math.abs(rot - k) < 3) rot = k;
      if (o.t === "text") {
        const [lx, ly] = textLocal(o), a = rotXY(lx, ly, (rot * Math.PI) / 180);
        o.rot = rot; o.x = drag.cpdf[0] - a[0]; o.y = drag.cpdf[1] - a[1];
      } else o.rot = rot;
      liveUpdate(o);
      return;
    }
    const p0 = toPdf(drag.px, drag.py), p1 = toPdf(px, py);
    const ddx = p1[0] - p0[0], ddy = p1[1] - p0[1];
    if (drag.kind === "move") {
      if (o.t === "text") { o.x = s.x + ddx; o.y = s.y + ddy; }
      else if (o.t === "ink") o.pts = s.pts.map(([x, y]) => [x + ddx, y + ddy]);
      else if (o.t === "imgedit") o.bbox = [s.bbox[0] + ddx, s.bbox[1] + ddy, s.bbox[2] + ddx, s.bbox[3] + ddy];
      else { o.x0 = s.x0 + ddx; o.x1 = s.x1 + ddx; o.y0 = s.y0 + ddy; o.y1 = s.y1 + ddy; }
    } else if (drag.kind === "draw") {
      o.x1 = drag.anchor[0] + ddx; o.y1 = drag.anchor[1] + ddy;
    } else if (drag.kind === "resize" && drag.f0) {
      const f0 = drag.f0, c = Math.cos(f0.th), sn = Math.sin(f0.th);
      const dxl = ddx * c + ddy * sn, dyl = -ddx * sn + ddy * c;
      const w1 = Math.max(6, f0.w + dxl), h1 = (o.t === "img" || o.t === "imgedit") ? f0.h * (w1 / f0.w) : Math.max(6, f0.h - dyl);
      const tl = rotXY(-f0.w / 2, f0.h / 2, f0.th), br = rotXY(w1 / 2, -h1 / 2, f0.th);
      setFrame(o, { cx: f0.cx + tl[0] + br[0], cy: f0.cy + tl[1] + br[1], w: w1, h: h1 });
    }
    liveUpdate(o);
  });
  function applyMark(ax, ay, bx, by) {
    if (!C?.items) return;
    const A = toPdf(Math.min(ax, bx), Math.max(ay, by)), B = toPdf(Math.max(ax, bx), Math.min(ay, by));
    const rx0 = Math.min(A[0], B[0]), rx1 = Math.max(A[0], B[0]), ry0 = Math.min(A[1], B[1]), ry1 = Math.max(A[1], B[1]);
    const hit = C.items.filter(it => it.bbox[0] < rx1 && it.bbox[2] > rx0 && it.bbox[1] < ry1 && it.bbox[3] > ry0);
    const col = markKind === "hl" ? markColor : (markColor === "#ffeb3b" ? "#d32f2f" : markColor);
    const add = [];
    for (const it of hit) {
      const [x0, y0, x1, y1] = it.bbox, h = y1 - y0, th = Math.max(0.8, it.size * 0.07);
      if (markKind === "hl") add.push({ x0, y0, x1, y1, alpha: 0.4 });
      else if (markKind === "ul") add.push({ x0, y0: y0 + h * 0.2 - th / 2, x1, y1: y0 + h * 0.2 + th / 2, alpha: 1 });
      else add.push({ x0, y0: y0 + h * 0.42 - th / 2, x1, y1: y0 + h * 0.42 + th / 2, alpha: 1 });
    }
    if (!add.length) { if (markKind === "hl" && (rx1 - rx0 > 4 && ry1 - ry0 > 4)) add.push({ x0: rx0, y0: ry0, x1: rx1, y1: ry1, alpha: 0.4 }); else return; }
    api.pushUndo();
    (P.ov ||= []);
    for (const r of add) P.ov.push({ id: newId(), t: "rect", ...r, color: col });
    api.changed(); build();
  }
  function liveUpdate(o) {
    const d = layer.querySelector(`[data-id="${o.id}"]`);
    if (!d) return;
    if (o.t === "text") styleText(d, o);
    else if (o.t === "ink") inkPath(d, o);
    else if (o.t === "rect" || o.t === "img") { setBox(d, boxPx(o.x0, o.y0, o.x1, o.y1)); rotStyle(d, o); }
    else if (o.t === "imgedit") {
      const nb = boxPx(...o.bbox), ob = boxPx(...o.bbox0);
      setBox(d, nb);
      const kx = nb.w / Math.max(1, ob.w), ky = nb.h / Math.max(1, ob.h);
      d.style.backgroundSize = `${stageW * kx}px ${stageH * ky}px`;
      d.style.backgroundPosition = `${-ob.l * kx}px ${-ob.t * ky}px`;
      rotStyle(d, o);
    }
    if (o.t === "text") d.style.transform = `rotate(${C.vp.rotation - (o.rot || 0)}deg) translateY(${-baseTop(o) * scale}px)`;
  }
  const endDrag = e => {
    if (!drag || (e && e.pointerId !== drag.pid)) return;
    const d = drag; drag = null;
    if (d.kind === "mark") { d.rb.remove(); if (d.cur) applyMark(d.px, d.py, d.cur[0], d.cur[1]); return; }
    if (d.kind === "pen") { api.changed(); build(); return; }
    if (d.kind === "line") {
      const o = find(d.id);
      if (o && Math.hypot(o.pts[1][0] - o.pts[0][0], o.pts[1][1] - o.pts[0][1]) * scale < 4) { P.ov = P.ov.filter(x => x !== o); selId = null; }
      api.changed(); build(); return;
    }
    if (d.kind === "draw") {
      const o = find(d.id);
      if (o && Math.abs(o.x1 - o.x0) < 3 && Math.abs(o.y1 - o.y0) < 3) { P.ov = P.ov.filter(x => x !== o); selId = null; }
    }
    if (d.moved || d.kind === "draw") { api.changed(); build(); }
  };
  layer.addEventListener("pointerup", endDrag);
  layer.addEventListener("pointercancel", endDrag);
  layer.addEventListener("dblclick", e => {
    const el = e.target.closest(".ov[data-id]");
    const o = el && find(el.dataset.id);
    if (o?.t === "text" && !editing) { select(o.id); startEdit(o); }
  });

  addEventListener("resize", () => { if (fit()) { build(); api.fitted?.(); } });

  // ── klawiatura: strzałki przesuwają, Ctrl+C/V/D kopiują ──
  function shiftObj(o, dx, dy) {
    if (o.t === "text") { o.x += dx; o.y += dy; }
    else if (o.t === "ink") o.pts = o.pts.map(([x, y]) => [x + dx, y + dy]);
    else if (o.t === "imgedit") o.bbox = [o.bbox[0] + dx, o.bbox[1] + dy, o.bbox[2] + dx, o.bbox[3] + dy];
    else { o.x0 += dx; o.x1 += dx; o.y0 += dy; o.y1 += dy; }
  }
  function pasteClip(off) {
    if (!clip || !P) return false;
    const o = JSON.parse(JSON.stringify(clip));
    o.id = newId(); delete o.field; delete o.fieldRect; delete o.fieldName; delete o.fieldChecked; delete o.fieldOption; o.cover = null;
    shiftObj(o, off, -off);
    api.pushUndo();
    (P.ov ||= []).push(o);
    clip = JSON.parse(JSON.stringify(o));
    selId = o.id;
    api.changed(); build();
    return true;
  }
  function key(e) {
    if (editing || !selId || !P) return false;
    const mod = e.ctrlKey || e.metaKey;
    if (mod && ["c", "d", "v", "x"].includes(e.key.toLowerCase())) {
      const o = find(selId);
      const k = e.key.toLowerCase();
      if (k === "v") return pasteClip(12);
      if (!o || o.t === "imgedit") return false;
      clip = JSON.parse(JSON.stringify(o));
      if (k === "d") return pasteClip(12);
      if (k === "x") return deleteSel() || true;
      return true;
    }
    const dirs = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    const dv = dirs[e.key];
    if (!dv || mod) return false;
    const step = (e.shiftKey ? 10 : 1) * scale;
    const o = ensureImgEdit(selId);
    if (!o) return false;
    const p0 = toPdf(0, 0), p1 = toPdf(dv[0] * step, dv[1] * step);
    api.pushUndo();
    shiftObj(o, p1[0] - p0[0], p1[1] - p0[1]);
    if (selId.startsWith("s:")) selId = o.id;
    api.changed(); build();
    return true;
  }
  return {
    key, paste: () => pasteClip(12), refresh, hasSel: () => !!selId && !editing, deleteSel,
    editing: () => !!editing,
    /** Samo rozpoznanie pisma na obrazie (zamiana na Worda, porównanie). */
    recognize: async cv => (await (await getOcr()).recognize(cv, {}, { blocks: true })).data.blocks,
    resetPage: () => { selId = null; },
    fit,
    /** Po zmianie obrazu w tle (np. obrót) trzeba przebudować pola. */
    rebuild: () => { if (C && fit()) build(); },
    /** Skala wyświetlania w % (1 pt PDF = 1 px przy 100%). */
    percent: () => (C ? Math.round((stageW / C.vp.width) * 100) : 100),
  };
}
