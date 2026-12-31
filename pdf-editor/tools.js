// PDF Editor by Paker – okno „Więcej narzędzi”: lista i opcje. Operacje na pliku są w pdfextra.js.
import { t } from "./i18n.js";
import * as extra from "./pdfextra.js";
import { pdfToWord } from "./toword.js";
import { runCompare } from "./compareview.js";

const $ = id => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };

const ICON = {
  cmp: "M4 3h6v18H4zM14 3h6v18h-6zM6 8h2M6 12h2M16 8h2M16 16h2", word: "M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM14 3v5h5M8.5 12l1.5 6 2-5 2 5 1.5-6",
  crop: "M7 2v15h15M2 7h15v15", size: "M4 9V4h5M20 15v5h-5M4 4l6 6M20 20l-6-6", nup: "M3 4h18v16H3zM12 4v16M3 12h18",
  book: "M12 6c-3-2-6-2-9-1v13c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1zM12 6v13", head: "M5 3h14v18H5zM8 7h8M8 17h8",
  gray: "M12 3a9 9 0 1 0 0 18zM12 3a9 9 0 0 1 0 18", flat: "M4 14l8 4 8-4M4 10l8 4 8-4-8-4z", empty: "M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM9 12l6 6M15 12l-6 6",
  order: "M7 4v16M4 17l3 3 3-3M17 20V4M14 7l3-3 3 3", txt: "M5 4h14M5 9h14M5 14h9M5 19h6", pics: "M3 4h18v13H3zM3 14l5-5 4 4 3-3 6 6M12 17v5M9 20l3 2 3-2",
};
const SHEET = [["a4", "A4"], ["a3", "A3"], ["a5", "A5"], ["letter", "Letter"], ["legal", "Legal"]];
const KEY = "paker.editor.tools";
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };

/** a – funkcje programu: pages(), selected(), bake, replaceBuilt, setPages, renderPage, saveFiles, toast, busy, progress, openBuilt, baseName, editIO, textPng, addNew */
export function initTools(a) {
  const TOOLS = [
    { id: "cmp", name: "xCmp", desc: "xCmpD", fields: () => [
      { id: "file", type: "file", label: "xCmpPick" },
      { id: "role", type: "select", label: "xCmpRole", options: [["old", t("xCmpOld")], ["new", t("xCmpNew")]] },
      { id: "look", type: "check", label: "xCmpLook", value: true }, { id: "nocase", type: "check", label: "xCmpCase", value: false }, { id: "scan", type: "check", label: "xScan", value: true }],
      run: v => runCompare(a, v) },
    { id: "word", name: "xWord", desc: "xWordD", fields: () => [{ id: "keep", type: "check", label: "xKeep", value: true }, { id: "scan", type: "check", label: "xScan", value: true }],
      run: v => a.openBuilt(async pdf => {
        const bytes = await pdfToWord(pdf, { OPS: a.OPS, ocr: v.scan ? a.ocr : null, keepPages: v.keep, title: a.baseName(), lang: a.lang(), progress: a.progress, toCanvas, measure: a.measure });
        return bytes ? [{ name: a.baseName() + ".docx", bytes, mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" }] : a.toast(t("xNoText"), 6000);
      }, extra.flatten) },
    { id: "crop", name: "xCrop", desc: "xCropD", scope: true, fields: () => [
      { id: "auto", type: "check", label: "xAuto", value: true },
      ...["top", "bottom", "left", "right"].map(id => ({ id, type: "number", label: "x" + id[0].toUpperCase() + id.slice(1), value: 10, min: 0, max: 500, half: true, off: v => v.auto })) ],
      async run(v, set) {
        const pages = a.pages(), cuts = [];
        for (let i = 0; i < pages.length; i++) {
          if (set && !set.has(i)) { cuts.push(null); continue; }
          if (!v.auto) { cuts.push({ t: extra.mm(v.top), b: extra.mm(v.bottom), l: extra.mm(v.left), r: extra.mm(v.right) }); continue; }
          a.progress(i / pages.length);
          const box = await scan(pages[i]);
          const { w, h } = box, five = extra.mm(5), cut = k => Math.max(0, k - five);
          cuts.push(box.c && { t: cut(box.c.t * h), b: cut(box.c.b * h), l: cut(box.c.l * w), r: cut(box.c.r * w) });
        }
        return a.bake(d => extra.cropPages(d, i => cuts[i], set) || nothing());
      } },
    { id: "size", name: "xSize", desc: "xSizeD", scope: true, fields: () => [{ id: "sheet", type: "select", label: "xSheet", options: SHEET }],
      run: (v, set) => a.bake(d => { extra.resizePages(d, v.sheet, set); }) },
    { id: "nup", name: "xNup", desc: "xNupD", fields: () => [
      { id: "per", type: "select", label: "xPer", options: [2, 4, 6, 9, 16].map(n => [String(n), String(n)]) },
      { id: "sheet", type: "select", label: "xSheet", options: SHEET }, { id: "border", type: "check", label: "xBorder", value: true }],
      run: v => a.replaceBuilt(d => extra.nUp(d, { per: +v.per, sheet: v.sheet, border: v.border })) },
    { id: "book", name: "xBook", desc: "xBookD", fields: () => [{ id: "sheet", type: "select", label: "xSheet", options: SHEET }],
      run: v => a.replaceBuilt(d => extra.nUp(d, { sheet: v.sheet, booklet: true })) },
    { id: "head", name: "xHead", desc: "xHeadD", scope: true, fields: () => [
      { id: "top", type: "text", label: "xHeader", value: "" }, { id: "bottom", type: "text", label: "xFooter", value: "{n} / {t}" },
      { id: "align", type: "select", label: "xAlign", half: true, options: [["c", t("xAC")], ["l", t("xAL")], ["r", t("xAR")]] },
      { id: "size", type: "number", label: "numSize", value: 10, min: 6, max: 48, half: true }],
      async run(v, set) {
        if (!v.top.trim() && !v.bottom.trim()) return nothing();
        const io = await a.editIO();
        return a.bake(d => extra.headerFooter(d, { ...v, set, io, date: new Date().toLocaleDateString(a.lang()), file: a.baseName(), png: text => a.textPng(text, "#262626") }));
      } },
    { id: "gray", name: "xGray", desc: "xGrayD", scope: true, fields: () => [], run: (v, set) => a.bake(d => { extra.flatten(d); extra.grayPages(d, set); }) },
    { id: "flat", name: "xFlat", desc: "xFlatD", fields: () => [], run: () => a.bake(d => extra.flatten(d) > 0 || a.hasOverlays() || nothing()) },
    { id: "empty", name: "xEmpty", desc: "xEmptyD", fields: () => [], async run() {
      const pages = a.pages(), gone = [];
      for (let i = 0; i < pages.length; i++) { a.progress(i / pages.length); if (!(await scan(pages[i])).c) gone.push(pages[i].key); }
      if (!gone.length) return a.toast(t("xNoEmpty"));
      return a.deletePages(gone);
    } },
    { id: "order", name: "xOrder", desc: "xOrderD", fields: () => [{ id: "mode", type: "radio", options: [["reverse", t("xORev")], ["interleave", t("xOInt")], ["interleaveRev", t("xOIntR")], ["oddEven", t("xOOdd")]] }],
      run(v) { const p = a.pages(); a.setPages(extra.reorder(p.length, v.mode).map(i => p[i])); } },
    { id: "txt", name: "xTxt", desc: "xTxtD", fields: () => [], run: () => a.openBuilt(async pdf => {
      const out = [];
      for (let i = 1; i <= pdf.numPages; i++) {
        a.progress((i - 1) / pdf.numPages);
        const c = await (await pdf.getPage(i)).getTextContent();
        let text = "", y = null;
        for (const x of c.items) {
          if (x.str && y !== null && Math.abs(x.transform[5] - y) > x.height && !text.endsWith("\n")) text += "\r\n"; // dalszy tekst w innym miejscu strony
          text += (x.str ?? "") + (x.hasEOL ? "\r\n" : "");
          if (x.str) y = x.transform[5];
        }
        out.push(text.trim());
      }
      if (!out.some(Boolean)) return a.toast(t("xNoText"), 6000);
      return [{ name: a.baseName() + ".txt", bytes: new TextEncoder().encode("\ufeff" + out.join("\r\n\r\n") + "\r\n"), mime: "text/plain" }];
    }, extra.flatten) }, // tekst wpisany w pola też trafia do pliku
    { id: "pics", name: "xPics", desc: "xPicsD", fields: () => [], run: () => a.openBuilt(async pdf => {
      const files = await pictures(pdf);
      return files.length ? files : a.toast(t("xNoPics"));
    }) },
  ];
  const nothing = () => { a.toast(t("xNothing")); return false; };

  async function scan(p) {
    const c = await a.renderPage(p, 0.6), w = c.width, h = c.height;
    const box = extra.contentBox(c.getContext("2d").getImageData(0, 0, w, h).data, w, h);
    c.width = c.height = 0;
    return { w: w / 0.6, h: h / 0.6, c: box };
  }

  async function pictures(pdf) {
    const O = a.OPS, files = [], seen = new Set();
    for (let n = 1; n <= pdf.numPages; n++) {
      a.progress((n - 1) / pdf.numPages);
      const page = await pdf.getPage(n), ol = await page.getOperatorList();
      for (let i = 0; i < ol.fnArray.length; i++) {
        if (ol.fnArray[i] !== O.paintImageXObject) continue;
        const id = ol.argsArray[i][0];
        if (seen.has(id)) continue;
        seen.add(id);
        const store = String(id).startsWith("g_") ? page.commonObjs : page.objs;
        const img = await new Promise(r => { const k = setTimeout(() => r(null), 15000); store.get(id, x => { clearTimeout(k); r(x); }); });
        const blob = img && await toPng(img);
        if (blob) files.push({ name: `${a.baseName()} – ${n}-${files.length + 1}.png`, bytes: new Uint8Array(await blob.arrayBuffer()), mime: "image/png" });
      }
      page.cleanup();
    }
    return files;
  }
  async function toCanvas(img) {
    const { width: w, height: h } = img || {};
    if (!w || !h || w < 8 || h < 8) return null;
    const c = el("canvas", { width: w, height: h }), g = c.getContext("2d");
    if (img.bitmap) g.drawImage(img.bitmap, 0, 0);
    else if (img.data) {
      const out = g.createImageData(w, h), s = img.data, d = out.data;
      if (s.length === w * h * 4) d.set(s);
      else if (s.length === w * h * 3) for (let i = 0, j = 0; i < s.length; i += 3, j += 4) { d[j] = s[i]; d[j + 1] = s[i + 1]; d[j + 2] = s[i + 2]; d[j + 3] = 255; }
      else { const row = (w + 7) >> 3; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = s[y * row + (x >> 3)] & (128 >> (x & 7)) ? 255 : 0, j = (y * w + x) * 4; d[j] = d[j + 1] = d[j + 2] = v; d[j + 3] = 255; } }
      g.putImageData(out, 0, 0);
    } else return null;
    return c;
  }
  async function toPng(img) {
    const c = await toCanvas(img); if (!c) return null;
    const blob = await new Promise(r => c.toBlob(r, "image/png"));
    c.width = c.height = 0;
    return blob;
  }

  // ── okno ──
  const dlg = $("dlgTools"), body = $("toolsBody"), ok = $("toolsOk"), back = $("toolsBack");
  let current = null, values = {};
  const svg = d => { const b = el("span", { className: "xicon" }); b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`; return b; };
  function list() {
    current = null; ok.hidden = back.hidden = true;
    $("toolsTitle").textContent = t("xMoreTip"); $("toolsText").textContent = "";
    body.className = "xgrid";
    body.replaceChildren(...TOOLS.map(x => { const b = el("button", { type: "button", className: "xtool" }, svg(ICON[x.id]), el("span", { textContent: t(x.name) })); b.dataset.tool = x.id; b.onclick = () => options(x); return b; }));
  }
  function options(x) {
    current = x; ok.hidden = back.hidden = false;
    $("toolsTitle").textContent = t(x.name); $("toolsText").textContent = t(x.desc);
    body.className = "xform";
    const saved = load()[x.id] || {}, fields = [...x.fields()], sel = a.selected();
    if (x.scope) fields.push({ id: "scope", type: "select", label: "pagesWhich", options: [["all", t("pagesAll")], ...(sel.size ? [["sel", t("pagesSel")]] : [])], fixed: sel.size > 1 ? "sel" : "all" });
    values = {};
    const refresh = () => { for (const f of fields) if (f.off) f.input.disabled = f.off(values); };
    body.replaceChildren(...fields.map(f => {
      const allowed = f.options?.map(o => o[0]);
      let v = f.type === "file" ? null : f.fixed ?? saved[f.id] ?? f.value ?? allowed?.[0];
      if (allowed && !allowed.includes(v)) v = allowed[0];
      values[f.id] = v;
      if (f.type === "file") {
        const name = el("span", { className: "xfile", textContent: values[f.id]?.name || t("xCmpNoFile") }), b = el("button", { type: "button", textContent: t("xCmpChoose") });
        b.onclick = f.pick = async () => { const r = await a.pickFile(); if (current === x) { values[f.id] = r; name.textContent = r.name; } };
        f.input = b; x.need = f;
        return el("div", { className: "field" }, el("span", { textContent: t(f.label) }), el("div", { className: "xpick" }, b, name));
      }
      if (f.type === "radio") return el("div", {}, ...f.options.map(([k, label]) => {
        const i = el("input", { type: "radio", name: "x_" + f.id, value: k, checked: k === v }); i.onchange = () => { values[f.id] = k; };
        return el("label", { className: "radio" }, i, el("span", { textContent: label }));
      }));
      if (f.type === "check") {
        const i = f.input = el("input", { type: "checkbox", checked: !!v }); i.onchange = () => { values[f.id] = i.checked; refresh(); };
        return el("label", { className: "chk" }, i, el("span", { textContent: t(f.label) }));
      }
      const i = f.input = f.type === "select" ? el("select") : el("input", { type: f.type, autocomplete: "off" });
      if (f.type === "select") for (const [k, label] of f.options) i.add(new Option(label, k));
      if (f.type === "number") { i.min = f.min; i.max = f.max; i.step = "any"; }
      i.value = v; i.id = "x_" + f.id;
      i.oninput = () => { values[f.id] = f.type === "number" ? Math.min(f.max, Math.max(f.min, parseFloat(i.value) || 0)) : i.value; };
      return el("label", { className: "field" + (f.half ? " half" : "") }, el("span", { textContent: t(f.label) }), i);
    }));
    refresh();
  }
  back.onclick = list;
  // Enter na liście narzędzi nie zatwierdza okna
  dlg.addEventListener("submit", e => { if (e.submitter?.value !== "ok") return;
    if (!current) e.preventDefault(); else if (current.need && !values[current.need.id]) { e.preventDefault(); current.need.pick(); }
  });
  return async function open() {
    if (!a.pages().length || dlg.open) return;
    list();
    dlg.returnValue = "cancel";
    const answer = await new Promise(r => { dlg.addEventListener("close", () => r(dlg.returnValue), { once: true }); dlg.showModal(); });
    a.dropPick();
    if (answer !== "ok" || !current) return;
    const x = current, { scope, file, ...keep } = values;
    try { localStorage.setItem(KEY, JSON.stringify({ ...load(), [x.id]: keep })); } catch { /* bez pamięci */ }
    const set = scope === "sel" ? a.selected() : null;
    a.busy(true);
    try { await x.run(values, set); }
    catch (e) { console.error(e); a.toast(t("saveFailed", { e: e.message || e }), 6000); }
    finally { a.busy(false); }
  };
}
