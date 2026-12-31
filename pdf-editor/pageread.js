// PDF Editor by Paker – odczyt strony: każda litera z miejscem, kolorem i krojem, linie, tła i obrazy.
// Wspólna podstawa porównywania dwóch PDF (compare.js) i zamiany na Worda (layout.js). Współrzędne jak na ekranie: od lewego górnego rogu, w punktach.

const mul = (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
const at = (m, x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
const box = pts => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [x, y] of pts) { if (x < a) a = x; if (y < b) b = y; if (x > c) c = x; if (y > d) d = y; } return [a, b, c, d]; };
const BULLETS = { "\uf0b7": "•", "\uf0a7": "▪", "\uf0d8": "➢", "\uf0fc": "✓", "\uf076": "❖", "\uf0a8": "◻", "\uf02d": "-", "\uf0e0": "→" };

/** Tekst litery bez znaków sterujących; ligatury rozbite na litery. */
export function cleanChar(s) {
  if (!s) return "";
  s = s.replace(/[\ufb00-\ufb06]/g, c => c.normalize("NFKC")).replace(/[\u00a0\u2000-\u200a\u202f\u205f\u3000]/g, " ").replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060\ufeff\ufffe\uffff]/g, "");
  return s.replace(/[\ue000-\uf8ff]/g, c => BULLETS[c] || (c >= "\uf020" && c <= "\uf07e" ? String.fromCharCode(c.charCodeAt(0) - 0xf000) : "•"));
}

const getObj = (store, id) => new Promise(r => { const k = setTimeout(() => r(null), 15000); try { store.get(id, x => { clearTimeout(k); r(x); }); } catch { clearTimeout(k); r(null); } });

/** Krój litery z nazwy czcionki w pliku. */
export function fontInfo(raw, generic) {
  const name = String(raw || "").replace(/^[A-Z]{6}\+/, "");
  return { name, bold: /bold|black|heavy|semibd|demi|medi$|medi(?=ital)|^cmbx/i.test(name), ital: /ital|obli|slanted|^cm(ti|sl|mi)/i.test(name) , serif: generic === "serif", mono: generic === "monospace" };
}

/**
 * Czyta stronę pdf.js. Zwraca { w, h, chars, rules: {h, v}, fills, images, shapes, links }.
 * chars: {c, x0, x1, y (linia pisma), size, rot, font, color, hidden, sp (za tą literą jest spacja)}
 */
export async function readPage(page, OPS, turn = 0) {
  const vp = page.getViewport({ scale: 1, rotation: (page.rotate + turn + 360) % 360 }), ol = await page.getOperatorList();
  const out = { w: vp.width, h: vp.height, chars: [], rules: { h: [], v: [] }, fills: [], images: [], shapes: [], links: [], bad: 0 };
  const fonts = new Map();
  for (let i = 0; i < ol.fnArray.length; i++) if (ol.fnArray[i] === OPS.setFont) {
    const id = ol.argsArray[i][0];
    if (!fonts.has(id)) { const f = await getObj(page.commonObjs, id); fonts.set(id, { ...fontInfo(f?.name || f?.loadedName, f?.fallbackName), k: Math.abs(f?.fontMatrix?.[0] || 0.001), vertical: !!f?.vertical }); }
  }
  const start = () => ({ m: vp.transform.slice(), fill: "#000000", stroke: "#000000", alpha: 1, lw: 1, font: null, fs: 0, dir: 1, cs: 0, ws: 0, hs: 1, lead: 0, rise: 0, mode: 0 });
  let last = null, g = start(), stack = [], tm = [1, 0, 0, 1, 0, 0], x = 0, y = 0, lx = 0, ly = 0;
  const color = c => (typeof c === "string" && c[0] === "#" ? c.slice(0, 7).toLowerCase() : null);
  const show = glyphs => {
    const f = g.font; if (!f) return;
    for (const gl of glyphs) {
      if (typeof gl === "number") { const d = -gl * g.fs / 1000; if (f.vertical) y -= d * g.dir; else x += d * g.dir * g.hs; continue; }
      if (!gl) continue;
      const m = mul(g.m, tm), gapAfter = ((gl.isSpace ? g.ws : 0) + g.cs) * g.hs;
      const w = gl.width * f.k * g.fs * g.hs * g.dir;
      const c = cleanChar(gl.unicode), p = at(m, x, y + g.rise), q = f.vertical ? at(m, x, y + g.rise - g.fs) : at(m, x + w, y + g.rise);
      const size = Math.hypot(m[2], m[3]) * g.fs || Math.hypot(m[0], m[1]) * g.fs;
      if (c === "" && w || /[\ue000-\uf8ff]/.test(gl.unicode) && !BULLETS[gl.unicode]) out.bad++; // litera bez podanego znaczenia
      if (c === "" || c === " ") { if (last && c) last.sp = true; }
      else {
        let rot = Math.round(Math.atan2(q[1] - p[1], q[0] - p[0]) * 180 / Math.PI);
        if (!w) rot = Math.round(Math.atan2(m[1], m[0]) * 180 / Math.PI);
        last = { c, x0: p[0], x1: q[0], y: p[1], y1: q[1], size, rot, font: f, color: g.mode === 1 ? g.stroke : g.fill, hidden: g.mode === 3 || g.mode === 7 };
        out.chars.push(last);
      }
      if (f.vertical) y -= Math.abs(gl.width * f.k * g.fs) + gapAfter; else x += w + gapAfter;
    }
  };
  const next = (dx, dy) => { lx += dx; ly += dy; x = lx; y = ly; };
  const path = (paint, data) => {
    const fill = [OPS.fill, OPS.eoFill, OPS.fillStroke, OPS.eoFillStroke, OPS.closeFillStroke, OPS.closeEOFillStroke].includes(paint);
    const line = [OPS.stroke, OPS.closeStroke, OPS.fillStroke, OPS.eoFillStroke, OPS.closeFillStroke, OPS.closeEOFillStroke].includes(paint);
    if (!fill && !line || !data) return;
    const lw = g.lw * Math.hypot(g.m[0], g.m[1]);
    const subs = []; let cur = null;
    for (let i = 0; i < data.length;) {
      const op = data[i++];
      if (op === 0) { cur = { p: [at(g.m, data[i], data[i + 1])], curve: false }; subs.push(cur); i += 2; }
      else if (op === 1) { cur?.p.push(at(g.m, data[i], data[i + 1])); i += 2; }
      else if (op === 2 || op === 3) { const n = op === 2 ? 6 : 4; if (cur) { cur.curve = true; for (let k = 0; k < n; k += 2) cur.p.push(at(g.m, data[i + k], data[i + k + 1])); } i += n; }
      else if (op === 4) { if (cur) cur.p.push(cur.p[0]); }
      else return;
    }
    let art = false;
    for (const s of subs) {
      if (s.p.length < 2) continue;
      const b = box(s.p), w = b[2] - b[0], h = b[3] - b[1];
      const straight = !s.curve && s.p.every((p, i) => !i || Math.abs(p[0] - s.p[i - 1][0]) < 0.3 || Math.abs(p[1] - s.p[i - 1][1]) < 0.3);
      if (!straight) { art = true; continue; }
      const c = color(line ? g.stroke : g.fill);
      if (fill && w > 3 && h > 3) out.fills.push({ b, c: color(g.fill), n: out.chars.length });
      else if (fill && !line) { if (w >= h && w > 3) out.rules.h.push({ x0: b[0], x1: b[2], y: (b[1] + b[3]) / 2, w: h, c }); else if (h > 3) out.rules.v.push({ y0: b[1], y1: b[3], x: (b[0] + b[2]) / 2, w, c }); }
      if (line) for (let i = 1; i < s.p.length; i++) {
        const [p, q] = [s.p[i - 1], s.p[i]], dx = Math.abs(p[0] - q[0]), dy = Math.abs(p[1] - q[1]);
        if (dx > 3 && dy < 0.3) out.rules.h.push({ x0: Math.min(p[0], q[0]), x1: Math.max(p[0], q[0]), y: p[1], w: lw, c });
        else if (dy > 3 && dx < 0.3) out.rules.v.push({ y0: Math.min(p[1], q[1]), y1: Math.max(p[1], q[1]), x: p[0], w: lw, c });
      }
    }
    if (art) out.shapes.push(box(subs.flatMap(s => s.p)));
  };
  const image = (kind, obj, m = g.m) => {
    const b = box([at(m, 0, 0), at(m, 1, 0), at(m, 0, 1), at(m, 1, 1)]);
    out.images.push({ kind, obj, m: m.slice(), b, alpha: g.alpha, n: out.chars.length });
  };
  for (let i = 0; i < ol.fnArray.length; i++) {
    const a = ol.argsArray[i];
    switch (ol.fnArray[i]) {
      case OPS.save: stack.push({ ...g }); break;
      case OPS.restore: if (stack.length) g = stack.pop(); break;
      case OPS.transform: g.m = mul(g.m, a); break;
      case OPS.paintFormXObjectBegin: stack.push({ ...g }); if (a[0]) g.m = mul(g.m, a[0]); break;
      case OPS.paintFormXObjectEnd: if (stack.length) g = stack.pop(); break;
      case OPS.beginAnnotation: stack.push({ ...g }); g = start(); if (a[2]) g.m = mul(mul(g.m, a[2]), a[3] || [1, 0, 0, 1, 0, 0]); break;
      case OPS.endAnnotation: if (stack.length) g = stack.pop(); break;
      case OPS.setLineWidth: g.lw = a[0]; break;
      case OPS.setGState: for (const [k, v] of a[0] || []) { if (k === "LW") g.lw = v; if (k === "ca") g.alpha = v; if (k === "Font") { g.font = fonts.get(v[0]) || g.font; g.fs = Math.abs(v[1]); g.dir = v[1] < 0 ? -1 : 1; } } break;
      case OPS.setFillRGBColor: g.fill = color(a[0]) || "#000000"; break;
      case OPS.setStrokeRGBColor: g.stroke = color(a[0]) || "#000000"; break;
      case OPS.setFillColorN: case OPS.setFillTransparent: g.fill = null; break;
      case OPS.beginText: tm = [1, 0, 0, 1, 0, 0]; x = y = lx = ly = 0; break;
      case OPS.setCharSpacing: g.cs = a[0]; break;
      case OPS.setWordSpacing: g.ws = a[0]; break;
      case OPS.setHScale: g.hs = a[0] / 100; break;
      case OPS.setLeading: g.lead = -a[0]; break;
      case OPS.setTextRise: g.rise = a[0]; break;
      case OPS.setTextRenderingMode: g.mode = a[0] & 7; break;
      case OPS.setFont: g.font = fonts.get(a[0]) || null; g.fs = Math.abs(a[1]); g.dir = a[1] < 0 ? -1 : 1; break;
      case OPS.setTextMatrix: tm = Array.from(a[0]?.length === 6 ? a[0] : a); x = y = lx = ly = 0; break;
      case OPS.moveText: next(a[0], a[1]); break;
      case OPS.setLeadingMoveText: g.lead = a[1]; next(a[0], a[1]); break;
      case OPS.nextLine: next(0, g.lead); break;
      case OPS.showText: case OPS.showSpacedText: show(a[0]); break;
      case OPS.nextLineShowText: next(0, g.lead); show(a[0]); break;
      case OPS.nextLineSetSpacingShowText: g.ws = a[0]; g.cs = a[1]; next(0, g.lead); show(a[2]); break;
      case OPS.constructPath: path(a[0], a[1]?.[0]); break;
      case OPS.paintImageXObject: image("obj", a[0]); break;
      case OPS.paintInlineImageXObject: image("inline", a[0]); break;
      case OPS.paintImageXObjectRepeat: for (let k = 0; k < a[3].length; k += 2) image("obj", a[0], mul(g.m, [a[1], 0, 0, a[2], a[3][k], a[3][k + 1]])); break;
      case OPS.paintImageMaskXObject: image("mask", null); break;
      case OPS.shadingFill: out.shapes.push(null); break;
    }
  }
  out.shapes = out.shapes.filter(Boolean);
  // ta sama litera narysowana dwa razy w tym samym miejscu (udawane pogrubienie, cień)
  const seen = new Map();
  out.chars = out.chars.filter(c => {
    if (c.x1 < -2 || c.x0 > out.w + 2 || c.y < -2 || c.y > out.h + c.size) return false; // poza kartką
    const k = c.c + Math.round(c.x0 / 2) + "|" + Math.round(c.y / 2), p = seen.get(k);
    if (p && Math.abs(p.x0 - c.x0) < 0.12 * c.size && Math.abs(p.y - c.y) < 0.12 * c.size) { p.dbl = true; if (p.hidden && !c.hidden) Object.assign(p, { hidden: false, color: c.color }); return false; }
    seen.set(k, c); return true;
  });
  try {
    for (const a of await page.getAnnotations({ intent: "display" })) if (a.subtype === "Link" && /^(https?:|mailto:)/i.test(a.url || a.unsafeUrl || "")) {
      const p = vp.convertToViewportRectangle(a.rect);
      out.links.push({ url: a.url || a.unsafeUrl, b: [Math.min(p[0], p[2]), Math.min(p[1], p[3]), Math.max(p[0], p[2]), Math.max(p[1], p[3])] });
    }
  } catch { /* strona bez odnośników */ }
  return out;
}

/** Słowa rozpoznane na skanie (Tesseract) jako litery strony; k – skala obrazu względem punktów. */
export function charsFromOcr(blocks, k) {
  const out = [], font = { name: "Arial", bold: false, ital: false };
  for (const bl of blocks || []) for (const pa of bl.paragraphs || []) for (const ln of pa.lines || []) {
    const ws = (ln.words || []).filter(w => (w.text || "").trim() && w.bbox && (w.confidence ?? 100) >= 35);
    if (!ws.length) continue;
    // wielkość pisma z wysokości wiersza, taka sama dla całego wiersza
    const hs = ws.map(w => w.bbox.y1 - w.bbox.y0).sort((a, b) => a - b), size = Math.min(200, Math.max(5, hs[hs.length >> 1] / k * 1.25));
    const bl0 = ln.baseline, ok = bl0 && Number.isFinite(bl0.y0) && bl0.y0 >= ln.bbox.y0 && bl0.y0 <= ln.bbox.y1 + 4;
    const y = (ok ? (bl0.y0 + bl0.y1) / 2 : ln.bbox.y1 - (ln.bbox.y1 - ln.bbox.y0) * 0.2) / k;
    for (const w of ws) {
      const cs = [...cleanChar(w.text.trim())], x0 = w.bbox.x0 / k, d = (w.bbox.x1 - w.bbox.x0) / k / cs.length;
      cs.forEach((c, i) => { if (c !== " ") out.push({ c, x0: x0 + i * d, x1: x0 + (i + 1) * d, y, y1: y, size, rot: 0, font, color: "#000000", hidden: false, sp: i === cs.length - 1, ocr: true }); });
    }
  }
  return out;
}

/** Litery → słowa {str, x0, x1, y, size, chars}. Tylko pismo poziome; reszta w `other`. */
export function toWords(chars) {
  const flat = [], other = [];
  for (const c of chars) (Math.abs(c.rot) <= 2 ? flat : other).push(c);
  // wiersze o wspólnej linii pisma; litery w kolejności rysowania sklejamy tylko obok siebie
  const words = [];
  const groups = [];
  const all = [...flat].sort((a, b) => a.y - b.y);
  for (const c of all) {
    const g = groups[groups.length - 1];
    if (g && c.y - g.y <= Math.min(0.12 * Math.min(c.size, g.size) + 0.1, 2.5)) { g.list.push(c); g.y = (g.y * (g.list.length - 1) + c.y) / g.list.length; } else groups.push({ y: c.y, size: c.size, list: [c] });
  }
  for (const g of groups) {
    g.list.sort((a, b) => a.x0 - b.x0);
    // pliki bez znaków spacji (np. z TeX-a): próg odstępu z samego wiersza
    let thr = 0.2;
    if (!g.list.some(c => c.sp)) { const gs = g.list.slice(1).map((c, i) => (c.x0 - g.list[i].x1) / Math.min(c.size, g.list[i].size)).sort((a, b) => a - b), m = gs[gs.length >> 1] || 0; thr = m > 0.05 ? m + 0.2 : 0.12; }
    let w = null;
    for (const c of g.list) {
      const p = w && w.chars[w.chars.length - 1], gap = p ? c.x0 - p.x1 : 0, s = p ? Math.min(p.size, c.size) : 0;
      const cjk = p && /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/.test(p.c + c.c);
      if (!p || (p.sp && gap > 0.05 * s) || gap > (cjk ? 0.8 : thr) * s || gap < -0.7 * s || Math.max(c.size, p.size) > 1.35 * s) words.push(w = { chars: [c], y: g.y });
      else w.chars.push(c);
    }
  }
  for (const w of words) {
    w.str = w.chars.map(c => c.c).join("").normalize("NFC"); w.x0 = w.chars[0].x0; w.x1 = Math.max(...w.chars.map(c => c.x1));
    w.size = Math.max(...w.chars.map(c => c.size));
  }
  return { words, other };
}
