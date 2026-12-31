// PDF Editor by Paker – okno porównania dwóch PDF: obok siebie, z zaznaczonymi różnicami, listą zmian i raportem PDF.
import { t } from "./i18n.js";
import { readPage } from "./pageread.js";
import { docWords, diffWords, pairPages, lineBoxes, samePlace, imageDiff } from "./compare.js";
import { isScan, ocrPage } from "./toword.js";
import { flatten, frame } from "./pdfextra.js";
import { PDFDocument, rgb, degrees } from "./lib/pdf-lib.esm.min.js";

const $ = id => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const short = s => (s.length > 90 ? s.slice(0, 60) + " … " + s.slice(-20) : s);

/** Liczy różnice. older, newer: {name, pdf}. Zwraca {changes, pairs, sizes, moved}. */
export async function compareDocs(older, newer, o) {
  const read = async (d, from) => {
    const out = [], n = d.pdf.numPages;
    for (let i = 1; i <= n; i++) {
      o.progress(from + (i - 1) / n * 0.35);
      const page = await d.pdf.getPage(i), p = await readPage(page, o.OPS);
      if (o.ocr && isScan(p)) { const chars = await ocrPage(page, 0, c => o.ocr(c, i, n)); if (chars.length) { p.chars = chars; p.ocr = true; } }
      out.push(p);
    }
    return out;
  };
  const PA = await read(older, 0), PB = await read(newer, 0.35);
  const A = docWords(PA, o), B = docWords(PB, o), { changes: raw, pairs } = diffWords(A, B), pagePairs = pairPages(PA.length, PB.length, A, B, pairs);
  const text = (W, [x, y]) => W.slice(x, y).map(w => w.str).join(" ");
  const changes = raw.map(c => {
    const a = lineBoxes(A.slice(...c.a)), b = lineBoxes(B.slice(...c.b)), kind = !a.length ? "add" : !b.length ? "del" : "chg";
    // miejsce w drugim pliku, gdy czegoś w nim nie ma: sąsiednie słowo
    const at = (W, i) => { const w = W[Math.max(0, i - 1)] || W[0]; return w ? { page: w.page, b: w.boxes[w.boxes.length - 1] } : null; };
    return { kind, a, b, ta: text(A, c.a), tb: text(B, c.b), pa: a[0] || at(A, c.a[0]), pb: b[0] || at(B, c.b[0]) };
  });
  let moved = 0;
  const words = [new Set(A.map(w => w.page)), new Set(B.map(w => w.page))];
  for (let k = 0; k < pagePairs.length; k++) {
    const [x, y] = pagePairs[k];
    o.progress(0.7 + k / pagePairs.length * 0.28);
    if (x < 0 || y < 0) { // strona tylko w jednym pliku; gdy ma tekst, zmianę widać już w słowach
      const one = x < 0 ? { page: y, b: [0, 0, PB[y].w, PB[y].h] } : { page: x, b: [0, 0, PA[x].w, PA[x].h] };
      if (!words[x < 0 ? 1 : 0].has(one.page)) changes.push(x < 0 ? { kind: "add", a: [], b: [one], ta: "", tb: t("page") + " " + (y + 1), pa: null, pb: one } : { kind: "del", a: [one], b: [], ta: t("page") + " " + (x + 1), tb: "", pa: one, pb: null });
      continue;
    }
    if (!o.look) continue;
    const p = PA[x], q = PB[y];
    if (Math.abs(p.w - q.w) > 1.5 || Math.abs(p.h - q.h) > 1.5 || p.ocr || q.ocr || !samePlace(A, B, pairs, x, y)) { if ([p, q].some(z => z.images.length || z.shapes.length)) moved++; continue; }
    const S = Math.min(1.5, Math.sqrt(4e6 / (p.w * p.h))), w = Math.round(p.w * S), h = Math.round(p.h * S);
    const shot = async (d, n) => { const c = el("canvas", { width: w, height: h }), g = c.getContext("2d", { willReadFrequently: true }), pg = await d.pdf.getPage(n + 1); g.fillStyle = "#fff"; g.fillRect(0, 0, w, h); await pg.render({ canvas: c, canvasContext: g, viewport: pg.getViewport({ scale: S }) }).promise; const px = g.getImageData(0, 0, w, h).data; c.width = c.height = 0; return px; };
    const skip = changes.flatMap(c => [...c.a.filter(z => z.page === x), ...c.b.filter(z => z.page === y)]).map(z => [z.b[0] * S - 6, z.b[1] * S - 6, z.b[2] * S + 6, z.b[3] * S + 6]);
    for (const b of imageDiff(await shot(older, x), await shot(newer, y), w, h, skip)) { const r = b.map(v => v / S); changes.push({ kind: "pic", a: [{ page: x, b: r }], b: [{ page: y, b: r }], ta: "", tb: "", pa: { page: x, b: r }, pb: { page: y, b: r } }); }
  }
  // kolejność jak przy czytaniu nowszego pliku
  const rank = c => { const k = pagePairs.findIndex(([x, y]) => (c.pb ? y === c.pb.page : x === c.pa?.page)); return k * 1e5 + ((c.pb || c.pa)?.b[1] || 0); };
  changes.sort((c, d) => rank(c) - rank(d));
  return { changes, pairs: pagePairs, sizes: [PA.map(p => [p.w, p.h]), PB.map(p => [p.w, p.h])], moved };
}

/** Raport: strony obok siebie z zaznaczonymi zmianami. */
export async function reportPdf(older, newer, res, io) {
  const libs = [await io.loadLib(older.bytes), await io.loadLib(newer.bytes)], out = await PDFDocument.create();
  out.registerFontkit(io.edit.fontkit);
  const font = await out.embedFont(await io.edit.loadFont("Arimo_400Regular.ttf"), { subset: true }), known = new Set(font.getCharacterSet());
  const label = async (page, text, x, y, room, color) => {
    let size = 9;
    if ([...text].every(c => known.has(c.codePointAt(0)))) { const w = font.widthOfTextAtSize(text, size); if (w > room) size *= room / w; page.drawText(text, { x, y, size, font, color }); }
    else { const p = await io.textPng(text), img = await out.embedPng(p.png), w = Math.min(room, 12 * p.ratio); page.drawImage(img, { x, y: y - 3, width: w, height: w / p.ratio }); }
  };
  const W = 841.89, H = 595.28, M = 24, cw = (W - 3 * M) / 2, ch = H - 2 * M - 22, red = rgb(0.85, 0.1, 0.1), green = rgb(0.05, 0.55, 0.2), orange = rgb(0.95, 0.55, 0);
  const has = (k, page) => page >= 0 && res.changes.some(c => c[k].some(z => z.page === page));
  const sides = [["a", older, libs[0], red], ["b", newer, libs[1], green]];
  for (const pair of res.pairs) {
    if (!has("a", pair[0]) && !has("b", pair[1])) continue;
    const sheet = out.addPage([W, H]);
    for (const [k, [key, doc, lib, color]] of sides.entries()) {
      const X = M + k * (cw + M), idx = pair[k];
      await label(sheet, (idx >= 0 ? `${t("page")} ${idx + 1} · ` : "– ") + doc.name, X, H - M - 6, cw, color);
      if (idx < 0) continue;
      const src = lib.getPages()[idx], f = frame(src);
      src.node.normalize(); if (!src.node.Contents()) src.node.set(io.name("Contents"), lib.context.obj([lib.context.register(lib.context.stream(" "))]));
      const [emb] = await out.embedPages([src], [{ left: f.x, bottom: f.y, right: f.x + f.w, top: f.y + f.h }]);
      const s = Math.min(cw / f.vw, ch / f.vh), w = f.vw * s, h = f.vh * s, x = X + (cw - w) / 2, y = H - M - 18 - h;
      const [ox, oy] = { 0: [x, y], 90: [x, y + h], 180: [x + w, y + h], 270: [x + w, y] }[f.rot];
      sheet.drawPage(emb, { x: ox, y: oy, xScale: s, yScale: s, rotate: degrees(-f.rot) });
      sheet.drawRectangle({ x, y, width: w, height: h, borderWidth: 0.5, borderColor: rgb(0.6, 0.6, 0.6) });
      for (const c of res.changes) for (const z of c[key]) if (z.page === idx) sheet.drawRectangle({ x: x + z.b[0] * s, y: y + h - z.b[3] * s, width: Math.max(1, (z.b[2] - z.b[0]) * s), height: Math.max(1, (z.b[3] - z.b[1]) * s), ...(c.kind === "pic" ? { borderWidth: 1.2, borderColor: orange } : { color, opacity: 0.28 }) });
    }
  }
  return out.save({ useObjectStreams: true });
}

/** Otwiera okno z wynikiem. onReport – zapis raportu; onClose – sprzątanie. */
export function showCompare(older, newer, res, { onReport, onClose }) {
  const dlg = $("dlgCompare"), list = $("cmpList"), panes = [$("cmpA"), $("cmpB")], docs = [older, newer], N = res.changes.length;
  let cur = -1, zoom = 1, lead = null, closed = false;
  const over = [$("toast"), $("loading")], home = over.map(x => x.parentNode); dlg.append(...over); // komunikaty muszą być nad otwartym oknem
  $("cmpNote").textContent = res.moved ? t("xCmpMoved", { n: res.moved }) : ""; $("cmpNote").hidden = !res.moved;
  const name = { add: t("xCmpAdd"), del: t("xCmpDel"), chg: t("xCmpChg"), pic: t("xCmpPic") };
  const pageOf = c => (c.pb || c.pa) ? t("page") + " " + ((c.pb && c.kind !== "del" ? c.pb : c.pa || c.pb).page + 1) : "";
  const body = c => [c.ta && c.kind !== "add" ? el("del", { textContent: short(c.ta) }) : "", c.tb && c.kind !== "del" ? el("ins", { textContent: short(c.tb) }) : ""];
  const items = res.changes.map((c, i) => { const b = el("button", { type: "button", className: "cmp-item " + c.kind }, el("small", { textContent: name[c.kind] + " · " + pageOf(c) }), ...body(c)); b.onclick = () => go(i); return b; });
  list.replaceChildren(...items);
  // strony; rysujemy tylko te, które widać
  const tasks = new Map();
  const draw = async box => {
    if (closed || box.done === zoom) return; box.done = zoom;
    const pg = await docs[box.side].pdf.getPage(box.n + 1), [w] = res.sizes[box.side][box.n], scale = Math.min(3, box.clientWidth * Math.min(2, devicePixelRatio || 1) / w), vp = pg.getViewport({ scale });
    const c = el("canvas", { width: Math.round(vp.width), height: Math.round(vp.height) });
    tasks.get(box)?.cancel();
    const task = pg.render({ canvas: c, canvasContext: c.getContext("2d"), viewport: vp, background: "#ffffff" }); tasks.set(box, task);
    try { await task.promise; } catch { if (box.done === zoom) box.done = 0; return; }
    if (closed) return;
    box.querySelector("canvas")?.remove(); box.prepend(c);
  };
  const seen = new IntersectionObserver(es => { for (const e of es) { if (e.isIntersecting) draw(e.target).catch(x => console.warn(x)); else { const c = e.target.querySelector("canvas"); if (c) { c.width = c.height = 0; c.remove(); } e.target.done = 0; } } }, { root: dlg, rootMargin: "900px 0px" });
  const boxes = panes.map((pane, side) => {
    pane.scrollTop = 0;
    const l = res.sizes[side].map(([w, h], n) => {
      const d = el("div", { className: "cmp-page" }); d.side = side; d.n = n; d.style.aspectRatio = w + " / " + h;
      d.append(el("span", { className: "cmp-no", textContent: n + 1 }));
      res.changes.forEach((c, i) => { for (const z of c[side ? "b" : "a"]) if (z.page === n) { const m = el("button", { type: "button", className: "cmp-mark " + (c.kind === "pic" ? "pic" : side ? "add" : "del"), title: name[c.kind] }); m.tabIndex = -1; m.dataset.i = i; Object.assign(m.style, { left: z.b[0] / w * 100 + "%", top: z.b[1] / h * 100 + "%", width: (z.b[2] - z.b[0]) / w * 100 + "%", height: (z.b[3] - z.b[1]) / h * 100 + "%" }); m.onclick = () => go(i, false); d.append(m); } });
      return d;
    });
    pane.replaceChildren(el("div", { className: "cmp-name", textContent: docs[side].name, title: docs[side].name }), el("div", { className: "cmp-pages" }, ...l));
    return l;
  });
  const setZoom = z => { zoom = Math.min(4, Math.max(1, z)); for (const p of panes) p.style.setProperty("--z", zoom); requestAnimationFrame(() => boxes.flat().forEach(b => { if (b.querySelector("canvas")) draw(b); })); };
  const head = 30;
  const show = (side, z) => { const b = boxes[side][z.page], p = panes[side]; p.scrollTo({ top: b.offsetTop + z.b[1] / res.sizes[side][z.page][1] * b.offsetHeight - p.clientHeight * 0.35, left: zoom > 1 ? z.b[0] / res.sizes[side][z.page][0] * b.offsetWidth - p.clientWidth * 0.3 : 0 }); };
  function go(i, move = true) {
    if (!N) return;
    cur = (i + N) % N; const c = res.changes[cur];
    $("cmpCount").textContent = cur + 1 + " / " + N;
    items.forEach((b, k) => b.classList.toggle("on", k === cur)); items[cur].scrollIntoView({ block: "nearest" });
    dlg.querySelectorAll(".cmp-mark").forEach(m => m.classList.toggle("on", +m.dataset.i === cur));
    $("cmpNow").replaceChildren(el("b", { textContent: name[c.kind] + " " }), ...body(c).flatMap(x => [x, " "]));
    if (move) { lead = null; if (c.pa) show(0, c.pa); if (c.pb) show(1, c.pb); }
  }
  // przewijanie jednej strony przesuwa drugą na odpowiadającą jej stronę
  const follow = side => {
    if (lead !== side) return;
    const p = panes[side], q = panes[1 - side], y = p.scrollTop + head, k = boxes[side].findLastIndex ? boxes[side].findLastIndex(b => b.offsetTop <= y) : boxes[side].filter(b => b.offsetTop <= y).length - 1, b = boxes[side][Math.max(0, k)];
    const pair = res.pairs.find(r => r[side] === b.n), o = pair && boxes[1 - side][pair[1 - side]];
    if (o) q.scrollTop = o.offsetTop + (y - b.offsetTop) / b.offsetHeight * o.offsetHeight - head;
  };
  panes.forEach((p, side) => { p.onpointerdown = p.onwheel = p.ontouchstart = p.onfocus = () => { lead = side; }; p.onscroll = () => follow(side); p.addEventListener("wheel", e => { if (e.ctrlKey) { e.preventDefault(); e.stopPropagation(); setZoom(zoom * (e.deltaY < 0 ? 1.15 : 1 / 1.15)); } }, { passive: false }); });
  $("cmpPrev").onclick = () => go(cur - 1); $("cmpNext").onclick = () => go(cur + 1); $("cmpIn").onclick = () => setZoom(zoom * 1.25); $("cmpOut").onclick = () => setZoom(zoom / 1.25);
  $("cmpPrev").disabled = $("cmpNext").disabled = $("cmpSave").disabled = !N;
  $("cmpSave").onclick = onReport;
  $("cmpClose").onclick = () => dlg.close();
  dlg.onkeydown = e => { if (e.key === "F3" || e.key === "n" || e.key === "p") { e.preventDefault(); go(cur + (e.key === "p" || e.shiftKey ? -1 : 1)); } e.stopPropagation(); };
  dlg.addEventListener("close", () => { closed = true; over.forEach((x, i) => home[i].append(x)); seen.disconnect(); for (const x of tasks.values()) x.cancel(); for (const p of panes) p.replaceChildren(); list.replaceChildren(); onClose(); }, { once: true });
  $("cmpCount").textContent = N ? "1 / " + N : "0"; $("cmpNow").textContent = N ? "" : t("xCmpNone"); list.hidden = !N;
  dlg.showModal(); setZoom(1);
  boxes.flat().forEach(b => seen.observe(b));
  if (N) requestAnimationFrame(() => go(0));
}

/** Cała operacja z okna „Więcej narzędzi”. */
export async function runCompare(a, v) {
  const file = await a.asPdf(v.file); if (!file) return;
  const fresh = async lib => { try { flatten(lib); } catch (e) { console.warn(e); } const bytes = await lib.save({ useObjectStreams: true }); return { bytes, pdf: await a.openBytes(bytes) }; };
  const mine = { name: a.fileName(), ...await fresh(await a.buildDoc()) };
  let other;
  try { other = { name: file.name, ...await fresh(await a.loadLib(file.data, file.password)) }; } catch (e) { mine.pdf.loadingTask.destroy(); throw e; }
  const [older, newer] = v.role === "new" ? [other, mine] : [mine, other], end = () => { for (const d of [older, newer]) d.pdf.loadingTask.destroy().catch(() => {}); };
  let res;
  try { res = await compareDocs(older, newer, { OPS: a.OPS, progress: a.progress, ignoreCase: v.nocase, look: v.look, ocr: v.scan ? a.ocr : null }); } catch (e) { end(); throw e; }
  showCompare(older, newer, res, { onClose: end, async onReport() {
    a.busy(true);
    try { await a.saveCopy(await reportPdf(older, newer, res, { edit: await a.editIO(), loadLib: a.loadLib, textPng: x => a.textPng(x, "#262626"), name: a.pdfName }), `${a.baseName()} – ${t("xCmpSuffix")}.pdf`); }
    catch (e) { console.error(e); a.toast(t("saveFailed", { e: e.message || e }), 6000); } finally { a.busy(false); }
  } });
}
