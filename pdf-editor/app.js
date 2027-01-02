// PDF Editor by Paker – główna logika (wspólna dla Windows, Linuxa, Androida i wersji w przeglądarce)
import * as pdfjsLib from "./lib/pdfjs/pdf.min.mjs";
import { t, setLang, detectLang, getLang, translatePage, NAMES } from "./i18n.js";
import { host } from "./bridge.js";
import * as ops from "./pdfops.js";
import * as eops from "./editops.js";
import * as edit from "./edit.js";
import { initTools } from "./tools.js";
import { createRecoveryStore, createNativeRecoveryStore, newRecoveryId, recoveryName, recoveryUI } from "./recovery.js";

pdfjsLib.GlobalWorkerOptions.workerSrc = new URL("./lib/pdfjs/pdf.worker.min.mjs", import.meta.url).href;
const BASE = new URL("./lib/pdfjs/", import.meta.url).href;

const $ = id => document.getElementById(id);
const body = document.body;
const coarse = matchMedia("(pointer: coarse)").matches;

// ───────── ustawienia ─────────
const settings = Object.assign(
  { lang: "auto", theme: "auto", autoUpdate: true, barPos: "top", thumb: 170, imagePage: "a4", view: "page", recovery: false },
  (() => { try { return JSON.parse(localStorage.getItem("paker.editor.settings")) || {}; } catch { return {}; } })()
);
function saveSettings() {
  try { localStorage.setItem("paker.editor.settings", JSON.stringify(settings)); } catch {}
}
function applyTheme() {
  const dark = settings.theme === "dark" || (settings.theme === "auto" && matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.dataset.theme = dark ? "dark" : "light";
}
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", applyTheme);
applyTheme();
setLang(detectLang(settings.lang));
for (const [code, name] of Object.entries(NAMES)) $("setLang").add(new Option(name, code));
translatePage();
if (host.kind === "android") body.classList.add("android");
if (host.connected) body.classList.add("has-host");
if (coarse) body.classList.add("touch");
$("gridHint").textContent = t(coarse ? "gridHintTouch" : "gridHint");

let hostInfo = { platform: host.kind, version: "", reader: false, recent: [], repo: "jkusa87-art/PDF-Editor-by-Paker" };

function openLink(url) {
  if (host.connected) host.send({ cmd: "link", url });
  else window.open(url, "_blank", "noopener");
}
const repoUrl = () => "https://github.com/" + hostInfo.repo;
// Uwagi trafiają na skrzynkę pakersoft@gmail.com przez Centrum zgłoszeń PakerSoft (nigdy publicznie na GitHuba).
function feedbackUrl() {
  const p = new URLSearchParams({ app: "pdf-editor", lang: getLang() });
  if (hostInfo.version) p.set("version", hostInfo.version);
  const platform = !host.connected ? "Web" : host.kind === "android" ? "Android" : "";
  if (platform) p.set("platform", platform);
  return "https://pakersoft.com/feedback/index.html#" + p;
}
function go(what) {
  if (what === "github") openLink("https://jkusa87-art.github.io/pdf-editor/");
  else if (what === "feedback") openLink(feedbackUrl());
  else if (what === "guide") howTo();
  else if (what === "checkUpdate") checkUpdate();
}
/** Instrukcja „Jak to działa”: wspólna dla strony i programu (pakersoft.com/pomoc). */
function howTo() {
  if (!navigator.onLine) return toast(t("howToNet"), 5000);
  const g = !pages.length ? 0 : body.classList.contains("pageview") ? 0 : 1;
  const url = `https://pakersoft.com/pomoc/?app=pdf-editor&embed=1&g=${g}&lang=${getLang()}&theme=${document.documentElement.dataset.theme}`;
  const dlg = document.createElement("dialog"), head = document.createElement("div"), h = document.createElement("h3"), x = document.createElement("button"), f = document.createElement("iframe");
  dlg.className = "dlg guide"; head.className = "guide-head"; h.textContent = f.title = t("howTo"); f.src = url;
  x.className = "icon"; x.title = t("close"); x.setAttribute("aria-label", t("close")); x.innerHTML = '<svg><use href="#i-close"/></svg>'; x.onclick = () => dlg.close();
  head.append(h, x); dlg.append(head, f); dlg.addEventListener("close", () => dlg.remove()); body.append(dlg); dlg.showModal();
}
window.PakerGuide = howTo; // pozycja w menu ustawień
document.addEventListener("click", e => {
  const b = e.target.closest("[data-go]");
  if (b) { e.preventDefault(); go(b.dataset.go); }
});

function toast(msg, ms = 3200) {
  const el = $("toast");
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => { el.hidden = true; }, ms);
}

function confirmBox(title, text, buttons) {
  return new Promise(resolve => {
    const dlg = $("dlgConfirm");
    $("confirmTitle").textContent = title;
    $("confirmText").textContent = text;
    const box = $("confirmButtons");
    box.textContent = "";
    for (const b of buttons) {
      const el = document.createElement("button");
      el.value = b.value;
      el.textContent = b.label;
      if (b.primary) el.className = "primary";
      box.append(el);
    }
    dlg.returnValue = "cancel";
    dlg.addEventListener("close", () => resolve(dlg.returnValue || "cancel"), { once: true });
    dlg.showModal();
  });
}

/** Okno dialogowe → Promise z wartością przycisku. */
function dialog(id) {
  return new Promise(resolve => {
    const dlg = $(id);
    dlg.returnValue = "cancel";
    dlg.addEventListener("close", () => resolve(dlg.returnValue || "cancel"), { once: true });
    dlg.showModal();
  });
}

let busyDepth = 0;
function busy(on, text) {
  busyDepth = Math.max(0, busyDepth + (on ? 1 : -1));
  $("loading").hidden = busyDepth === 0;
  $("loading").querySelector("span").textContent = text || t("loading");
}
function progress(p) {
  $("loading").querySelector("span").textContent = t("working", { p: Math.round(p * 100) });
}
const fmtSize = n => n > 1048576 ? (n / 1048576).toLocaleString(getLang(), { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + " MB" : Math.max(1, Math.round(n / 1024)) + " KB";

// ───────── stan dokumentu ─────────
/** Źródła stron: id → {id, name, bytes, password, pdf (pdf.js), sizes:[{w,h}], color, image} */
const sources = new Map();
/** Strony w kolejności: {key, src, idx, rot} */
let pages = [];
const selected = new Set();
let anchorKey = null;
let doc = { name: "", path: "", mainSrc: null };
let meta = null;          // zmieniony opis dokumentu albo null
let outPassword = null;   // hasło, z którym plik będzie zapisany
let dirty = false;
const desktopRecovery = host.connected && host.kind !== "android";
const recoveryStore = desktopRecovery ? createNativeRecoveryStore(host) : createRecoveryStore("editor");
if (desktopRecovery) {
  settings.recovery = false;
  void recoveryStore.enabled().then(v => { settings.recovery = v; }).catch(e => console.warn(e));
}
let recoveryRunning = false, recoveryLastInput = Date.now();
for (const type of ["pointerdown", "keydown", "input"]) window.addEventListener(type, () => { recoveryLastInput = Date.now(); }, true);
function recoveryProtected() {
  return !!outPassword || pages.some(p => sources.get(p.src)?.recoveryProtected !== false);
}
async function removeRecovery(id) {
  try { if (id) await recoveryStore.remove(id); }
  catch (e) { console.warn(e); toast(t("recoveryUnavailable"), 6000); }
}
async function backupRecovery(manual = false) {
  if (!settings.recovery || !dirty || !pages.length || recoveryProtected()) {
    if (manual) toast(t("recoveryIgnored")); return false;
  }
  if (saving || redacting || busyDepth || editor.editing() || recoveryRunning || document.querySelector("dialog[open]")) {
    if (manual) toast(t("recoveryBusy")); return false;
  }
  if (!manual && (Date.now() - recoveryLastInput < 5000 || Date.now() - (doc.lastRecovery || 0) < 30000)) return false;
  const owner = doc;
  owner.lastRecovery = Date.now();
  recoveryRunning = true; saving = true; busy(true);
  try {
    const bytes = await finalBytes();
    if (owner !== doc || !dirty || !settings.recovery || recoveryProtected()) return false;
    await recoveryStore.put(owner.recoveryId ||= newRecoveryId(), owner.name, bytes);
    owner.recoveryStored = true;
    if (manual) toast(t("recoverySaved"));
    return true;
  } catch (e) { console.warn(e); toast(t(e.code || "recoveryUnavailable"), 6000); return false; }
  finally { recoveryRunning = false; saving = false; busy(false); }
}
const recoveryPanel = recoveryUI({
  store: recoveryStore, t, toast, enabled: () => !!settings.recovery,
  toggle: async v => { settings.recovery = desktopRecovery ? await recoveryStore.setEnabled(v) : v; saveSettings(); },
  backup: () => backupRecovery(true),
  restore: async rec => {
    await openFiles([{ name: recoveryName(rec.name, t("recoverySuffix")), data: rec.bytes, recovered: true }]);
    if (doc.recovered) toast(t("recoveryLoaded"), 6000);
  },
  confirmDelete: async n => await confirmBox(t("recoveryTitle"), t("recoveryDeleteConfirm", { n }), [
    { value: "cancel", label: t("cancel") }, { value: "ok", label: t("recoveryDelete"), primary: true },
  ]) === "ok",
});
setInterval(() => { if (settings.recovery) void backupRecovery(); }, 15000);

let undoStack = [], redoStack = [];
let keySeq = 0, srcSeq = 0;
const COLORS = ["#d4140a", "#1e88e5", "#43a047", "#fb8c00", "#8e24aa", "#00897b", "#6d4c41", "#3949ab"];

const newKey = () => "p" + (++keySeq);

const cloneP = p => (p.ov ? { ...p, ov: p.ov.map(o => JSON.parse(JSON.stringify(o))) } : { ...p });
function snapshot() {
  return { pages: pages.map(cloneP), meta: meta && { ...meta }, outPassword, mainSrc: doc.mainSrc };
}
function restore(s) {
  pages = s.pages.map(cloneP);
  meta = s.meta && { ...s.meta };
  outPassword = s.outPassword;
  doc.mainSrc = s.mainSrc;
  for (const k of [...selected]) if (!pages.some(p => p.key === k)) selected.delete(k);
}
/** Zapamiętuje stan przed zmianą (do cofania). */
function pushUndo() {
  undoStack.push(snapshot());
  if (undoStack.length > 60) undoStack.shift();
  redoStack = [];
  setDirty(true);
}
function undo() {
  if (!undoStack.length) return;
  redoStack.push(snapshot());
  restore(undoStack.pop());
  setDirty(true);
  render();
}
function redo() {
  if (!redoStack.length) return;
  undoStack.push(snapshot());
  restore(redoStack.pop());
  setDirty(true);
  render();
}

function setDirty(v) {
  dirty = v;
  if (v && doc.recoveryStored && recoveryProtected()) {
    doc.recoveryStored = false;
    void removeRecovery(doc.recoveryId);
  }
  $("dirtyDot").hidden = !v;
  host.send({ cmd: "dirty", value: v });
  updateTitle();
}
function updateTitle() {
  const name = doc.name || "";
  $("docTitle").textContent = name;
  const title = (dirty ? "• " : "") + (name ? name + " – " : "") + t("appName");
  document.title = title;
  host.send({ cmd: "title", title });
}

/** Pyta o niezapisane zmiany. Zwraca true, jeśli można kontynuować. */
async function confirmDiscard() {
  if (!pages.length || !dirty) return true;
  const r = await confirmBox(t("unsavedTitle"), t("unsavedText", { n: doc.name }), [
    { value: "cancel", label: t("cancel") },
    { value: "discard", label: t("discard") },
    { value: "save", label: t("saveBtn"), primary: true },
  ]);
  if (r === "discard") { if (doc.recoveryStored) await removeRecovery(doc.recoveryId); return true; }
  if (r === "save") return await save(false);
  return false;
}

// ───────── wczytywanie plików ─────────
function askPassword(name, wrong) {
  return new Promise(resolve => {
    const dlg = $("dlgPassword");
    $("pwdMsg").textContent = wrong ? t("pwdWrong") : t("pwdAsk", { n: name });
    $("pwdInput").value = "";
    dlg.returnValue = "";
    dlg.addEventListener("close", () => resolve(dlg.returnValue === "ok" ? $("pwdInput").value : null), { once: true });
    dlg.showModal();
  });
}

/** Otwiera PDF w pdf.js (z pytaniem o hasło). Zwraca {pdf, password} albo null. */
async function openPdfjs(bytes, name) {
  let password = null;
  const task = pdfjsLib.getDocument({
    data: bytes.slice(),
    cMapUrl: BASE + "cmaps/", cMapPacked: true,
    standardFontDataUrl: BASE + "standard_fonts/", wasmUrl: BASE + "wasm/", iccUrl: BASE + "iccs/",
    isEvalSupported: false,
  });
  let cancelled = false;
  task.onPassword = async (update, reason) => {
    busy(false);
    const pw = await askPassword(name, reason === pdfjsLib.PasswordResponses.INCORRECT_PASSWORD);
    busy(true);
    if (pw === null) { cancelled = true; task.destroy(); return; }
    password = pw;
    update(pw);
  };
  try {
    const pdf = await task.promise;
    return { pdf, password };
  } catch (e) {
    if (cancelled) return null;
    throw e;
  }
}

/** Zamienia obraz innego typu (WebP, GIF, BMP…) na PNG przez canvas. */
async function toPng(bytes) {
  const bmp = await createImageBitmap(new Blob([bytes]));
  const c = document.createElement("canvas");
  c.width = bmp.width; c.height = bmp.height;
  c.getContext("2d").drawImage(bmp, 0, 0);
  bmp.close?.();
  const blob = await new Promise(r => c.toBlob(r, "image/png"));
  return new Uint8Array(await blob.arrayBuffer());
}

/** Dodaje plik (PDF albo zdjęcie) jako źródło stron. Zwraca id źródła albo null. */
async function addSource(file) {
  let bytes = file.data;
  let image = false;
  if (!ops.isPdf(bytes)) {
    let kind = ops.imageKind(bytes);
    try {
      if (!kind) { bytes = await toPng(bytes); kind = "png"; }
      bytes = await ops.imageToPdf(bytes, kind, settings.imagePage);
      image = true;
    } catch (e) {
      console.error(e);
      toast(t("openFailed", { n: file.name }), 5000);
      return null;
    }
  }
  let res;
  try { res = await openPdfjs(bytes, file.name); }
  catch (e) { console.error(e); toast(t("openFailed", { n: file.name }), 5000); return null; }
  if (!res) return null;
  const { pdf, password } = res;
  // pdf-lib musi umieć wczytać plik – inaczej nie da się go zmieniać
  try { await ops.loadLib(bytes, password); }
  catch (e) { console.error(e); pdf.destroy(); toast(t("openFailed", { n: file.name }), 5000); return null; }
  const sizes = [];
  for (let i = 1; i <= pdf.numPages; i++) {
    const p = await pdf.getPage(i);
    const vp = p.getViewport({ scale: 1 });
    sizes.push({ w: vp.width, h: vp.height });
  }
  const id = "s" + (++srcSeq);
  const recoveryProtected = !!password || (await pdf.getPermissions().catch(() => [])) !== null;
  sources.set(id, { id, name: file.name, path: file.path || "", bytes, password, pdf, sizes, image, recoveryProtected, color: COLORS[(srcSeq - 1) % COLORS.length] });
  return id;
}

/** Otwiera pliki: add=false – nowy dokument, add=true – dołącza strony (w miejscu at albo za zaznaczeniem). */
async function openFiles(files, { add = false, at = null } = {}) {
  while (recoveryRunning || restoring) await new Promise(r => setTimeout(r, 50));
  try { return await openFilesInner(files, { add, at }); }
  finally { body.classList.remove("starting"); }
}
// gdy program uruchomiono z plikiem, a plik jednak nie dotarł – po chwili pokaż ekran startowy
if (body.classList.contains("starting")) setTimeout(() => { if (!pages.length && $("loading").hidden) body.classList.remove("starting"); }, 8000);

async function openFilesInner(files, { add = false, at = null } = {}) {
  if (!files.length) return;
  if (!add || !pages.length) {
    if (!(await confirmDiscard())) return;
    closeDocument(true);
    add = false;
  }
  busy(true);
  try {
    const before = snapshot();
    const newPages = [];
    let firstPdf = null;
    for (const f of files) {
      const id = await addSource(f);
      if (!id) continue;
      const s = sources.get(id);
      if (!firstPdf) firstPdf = { id, f, s };
      for (let i = 0; i < s.sizes.length; i++) newPages.push({ key: newKey(), src: id, idx: i, rot: 0 });
    }
    if (!newPages.length) return;
    if (!add) {
      const { id, f, s } = firstPdf;
      doc = {
        name: s.image ? f.name.replace(/\.[^.]+$/, "") + ".pdf" : f.name,
        path: s.image ? "" : (f.path || ""),
        mainSrc: id, recoveryId: newRecoveryId(), recovered: !!f.recovered,
      };
      outPassword = s.password || null;
      meta = null;
      pages = newPages;
      undoStack = []; redoStack = [];
      body.classList.remove("no-doc");
      // kilka plików albo zdjęcie – to już nowy dokument do zapisania
      setDirty(files.length > 1 || s.image || !!f.recovered);
    } else {
      undoStack.push(before);
      redoStack = [];
      let pos = at ?? insertPos();
      pages.splice(pos, 0, ...newPages);
      setDirty(true);
      toast(t("added", { n: newPages.length }));
    }
    selected.clear();
    if (add) for (const p of newPages) selected.add(p.key);
    render();
    if (add) document.querySelector(`.pg[data-key="${newPages[0].key}"]`)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  } finally {
    busy(false);
  }
}

/** Miejsce wstawiania: za ostatnią zaznaczoną stroną albo na końcu. */
function insertPos() {
  let pos = -1;
  pages.forEach((p, i) => { if (selected.has(p.key)) pos = i; });
  return pos >= 0 ? pos + 1 : pages.length;
}

function closeDocument(silent = false) {
  for (const s of sources.values()) { try { s.pdf.destroy(); } catch {} }
  sources.clear();
  thumbCache.clear();
  pages = [];
  selected.clear();
  doc = { name: "", path: "", mainSrc: null };
  meta = null; outPassword = null;
  undoStack = []; redoStack = [];
  body.classList.add("no-doc");
  cards.clear();
  $("grid").textContent = "";
  setDirty(false);
  updateSel();
  if (!silent) updateTitle();
}

let pickWait = null, pickEnd = 0; // plik wybierany dla narzędzia (porównanie), a nie do dołączenia
function pickFile() {
  return new Promise(resolve => {
    pickWait = resolve;
    if (host.connected) return host.send({ cmd: "open", add: true });
    const i = document.createElement("input"); i.type = "file"; i.accept = "application/pdf,.pdf,image/*";
    i.onchange = async () => { const [f] = await filesFromInput([...i.files]); if (f) resolve(f); };
    i.click();
  });
}
function openFileDialog(add = false) {
  pickWait = null;
  if (host.connected) host.send({ cmd: "open", add });
  else (add ? $("addInput") : $("fileInput")).click();
}
async function filesFromInput(list) {
  const out = [];
  for (const f of list) out.push({ name: f.name, path: f.path || "", data: new Uint8Array(await f.arrayBuffer()) });
  return out;
}
$("fileInput").addEventListener("change", async e => {
  const files = await filesFromInput([...e.target.files]);
  e.target.value = "";
  openFiles(files);
});
$("addInput").addEventListener("change", async e => {
  const files = await filesFromInput([...e.target.files]);
  e.target.value = "";
  openFiles(files, { add: true });
});

// przeciąganie plików do okna
let dragDepth = 0;
const hasFiles = e => [...(e.dataTransfer?.types || [])].includes("Files");
window.addEventListener("dragenter", e => {
  if (!hasFiles(e)) return;
  e.preventDefault();
  dragDepth++;
  $("dropOverlay").hidden = false;
});
window.addEventListener("dragover", e => { if (hasFiles(e)) e.preventDefault(); });
window.addEventListener("dragleave", () => { if (--dragDepth <= 0) { dragDepth = 0; $("dropOverlay").hidden = true; } });
window.addEventListener("drop", async e => {
  dragDepth = 0;
  $("dropOverlay").hidden = true;
  if (!hasFiles(e)) return;
  e.preventDefault();
  const list = [...e.dataTransfer.files].filter(f => /\.(pdf|jpe?g|png|gif|webp|bmp|tiff?)$/i.test(f.name) || /^(application\/pdf|image\/)/.test(f.type));
  if (!list.length) return;
  // upuszczone na miniaturę – wstaw w tym miejscu
  let at = null;
  const card = document.elementFromPoint(e.clientX, e.clientY)?.closest?.(".pg");
  if (card && pages.length) {
    const i = pages.findIndex(p => p.key === card.dataset.key);
    const r = card.getBoundingClientRect();
    at = e.clientX > r.left + r.width / 2 ? i + 1 : i;
  }
  openFiles(await filesFromInput(list), { add: pages.length > 0, at });
});

// ───────── miniatury ─────────
const thumbCache = new Map(); // "src:idx" → Promise<url>
const queue = [];
let rendering = 0;
const THUMB_PX = 420;

function thumbUrl(src, idx) {
  const k = src + ":" + idx;
  let pr = thumbCache.get(k);
  if (!pr) {
    pr = new Promise((resolve, reject) => { queue.push({ src, idx, resolve, reject }); pump(); });
    thumbCache.set(k, pr);
  }
  return pr;
}
function pump() {
  while (rendering < 2 && queue.length) {
    const job = queue.shift();
    rendering++;
    renderThumb(job).then(job.resolve, job.reject).finally(() => { rendering--; pump(); });
  }
}
async function renderThumb({ src, idx }) {
  const s = sources.get(src);
  if (!s) throw new Error("gone");
  const page = await s.pdf.getPage(idx + 1);
  const vp0 = page.getViewport({ scale: 1 });
  const scale = THUMB_PX / Math.max(vp0.width, vp0.height) * Math.min(2, window.devicePixelRatio || 1);
  const vp = page.getViewport({ scale });
  const c = document.createElement("canvas");
  c.width = Math.ceil(vp.width); c.height = Math.ceil(vp.height);
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, c.width, c.height);
  await page.render({ canvas: c, canvasContext: ctx, viewport: vp }).promise;
  const blob = await new Promise(r => c.toBlob(r, "image/jpeg", 0.85));
  return URL.createObjectURL(blob);
}

// ───────── siatka stron ─────────
const grid = $("grid");
const wrap = $("gridWrap");
const cards = new Map(); // key → element
const io = new IntersectionObserver(entries => {
  for (const en of entries) {
    if (!en.isIntersecting) continue;
    const el = en.target;
    io.unobserve(el);
    const p = pages.find(x => x.key === el.dataset.key);
    if (!p) continue;
    if (el.osig) { refreshThumb(el, p); continue; }
    thumbUrl(p.src, p.idx).then(url => {
      const img = el.querySelector("img");
      img.src = url;
      img.classList.add("ready");
    }).catch(() => {});
  }
}, { root: wrap, rootMargin: "400px" });

/** Miniatura strony ze zmianami (tekst, obrazy) – albo zwykła, gdy zmian już nie ma. */
async function refreshThumb(el, p) {
  const sig = el.osig;
  const imgEl = el.querySelector("img");
  try {
    let url;
    if (sig) {
      const page = await sources.get(p.src).pdf.getPage(p.idx + 1);
      const vp0 = page.getViewport({ scale: 1 });
      const k = THUMB_PX / Math.max(vp0.width, vp0.height) * Math.min(2, window.devicePixelRatio || 1);
      const c = await renderPageCanvas({ ...p, rot: 0 }, k);
      url = URL.createObjectURL(await new Promise(r => c.toBlob(r, "image/jpeg", 0.85)));
    } else url = await thumbUrl(p.src, p.idx);
    if (el.osig === sig) { imgEl.src = url; imgEl.classList.add("ready"); }
  } catch (e) { console.error(e); }
}
function makeCard(p) {
  const el = document.createElement("div");
  el.className = "pg";
  el.dataset.key = p.key;
  el.innerHTML = `<div class="th"><img alt="" draggable="false"></div>
    <div class="cap"><i class="dot"></i><span class="num"></span></div>
    <div class="hov">
      <button data-a="rotL" tabindex="-1"><svg><use href="#i-rot-l"/></svg></button>
      <button data-a="rotR" tabindex="-1"><svg><use href="#i-rot-r"/></svg></button>
      <button data-a="del" tabindex="-1"><svg><use href="#i-trash"/></svg></button>
    </div>
    <span class="chk"><svg><use href="#i-check"/></svg></span>`;
  el.querySelector('[data-a="rotL"]').title = t("rotLTip");
  el.querySelector('[data-a="rotR"]').title = t("rotRTip");
  el.querySelector('[data-a="del"]').title = t("deleteTip");
  el.vis = 0;
  io.observe(el);
  return el;
}

/** Ustawia rozmiar i obrót obrazka tak, by mieścił się w kwadracie miniatury. */
function layoutCard(el, p) {
  const s = sources.get(p.src);
  const { w, h } = s.sizes[p.idx];
  const S = thumbSize;
  const r = p.rot;
  const [dw, dh] = r % 180 ? [h, w] : [w, h];
  const k = Math.min(S / dw, S / dh);
  const img = el.querySelector("img");
  img.style.width = w * k + "px";
  img.style.height = h * k + "px";
  img.style.left = (S - w * k) / 2 + "px";
  img.style.top = (S - h * k) / 2 + "px";
  // obrót najkrótszą drogą (animacja)
  const cur = el.vis;
  const delta = ((((r - cur) % 360) + 540) % 360) - 180;
  el.vis = cur + delta;
  img.style.transform = el.vis ? `rotate(${el.vis}deg)` : "";
}

let curKey = null, lastIdx = 0;
const isPageView = () => body.classList.contains("pageview");
function render() {
  if (!pages.some(p => p.key === curKey)) curKey = pages[Math.min(lastIdx, pages.length - 1)]?.key ?? null;
  lastIdx = Math.max(0, pages.findIndex(p => p.key === curKey));
  if (isPageView() && !selected.size && curKey) selected.add(curKey);
  const multi = new Set(pages.map(p => p.src)).size > 1;
  grid.classList.toggle("multi", multi);
  const keep = new Set(pages.map(p => p.key));
  for (const [k, el] of cards) if (!keep.has(k)) { io.unobserve(el); el.remove(); cards.delete(k); }
  let prev = null;
  pages.forEach((p, i) => {
    let el = cards.get(p.key);
    if (!el) { el = makeCard(p); cards.set(p.key, el); }
    el.querySelector(".num").textContent = i + 1;
    const s = sources.get(p.src);
    const dot = el.querySelector(".dot");
    dot.style.background = s.color;
    dot.title = s.name;
    el.classList.toggle("sel", selected.has(p.key));
    layoutCard(el, p);
    const osig = p.ov?.length ? JSON.stringify(p.ov) : "";
    el.classList.toggle("edited", !!osig);
    if (osig !== (el.osig || "")) { el.osig = osig; refreshThumb(el, p); }
    // kolejność w DOM
    const want = prev ? prev.nextSibling : grid.firstChild;
    if (want !== el) grid.insertBefore(el, want);
    prev = el;
  });
  updateSel();
  updateCur();
  scheduleBig();
  $("btnUndo").disabled = !undoStack.length;
  $("btnRedo").disabled = !redoStack.length;
  $("lockDot").hidden = !outPassword;
}

function updateSel() {
  const n = selected.size;
  body.classList.toggle("has-sel", n > 0);
  $("selBar").hidden = n === 0 || (isPageView() && n === 1);
  $("selInfo").textContent = t("selInfo", { n });
  for (const [k, el] of cards) el.classList.toggle("sel", selected.has(k));
}

/** Rozmiar miniatury: na wąskim ekranie (telefon) dopasowany do 2–3 kolumn. */
let thumbSize = settings.thumb;
function effThumb() {
  const w = document.documentElement.clientWidth;
  if (isPageView()) return w > 860 ? 104 : 52;
  if (w >= 860) return settings.thumb;
  const cols = w < 520 ? 2 : 3;
  return Math.floor((w - 16 - (cols - 1) * 6) / cols) - 16;
}
function setThumb(v) {
  settings.thumb = Math.max(90, Math.min(320, v));
  saveSettings();
  thumbSize = effThumb();
  document.documentElement.style.setProperty("--th", thumbSize + "px");
  $("zoomRange").value = settings.thumb;
  for (const p of pages) { const el = cards.get(p.key); if (el) layoutCard(el, p); }
}
setThumb(settings.thumb);
addEventListener("resize", () => { if (effThumb() !== thumbSize) setThumb(settings.thumb); });
$("zoomRange").addEventListener("input", e => setThumb(+e.target.value));
$("btnZoomIn").onclick = () => setThumb(settings.thumb + 30);
$("btnZoomOut").onclick = () => setThumb(settings.thumb - 30);


// ───────── widok dużej strony ─────────
function updateCur() {
  for (const [k, el] of cards) el.classList.toggle("cur", k === curKey);
}
let bigTok = 0, bigSig = "", bigTimer = null;
function scheduleBig(force) {
  if (force) bigSig = "";
  clearTimeout(bigTimer);
  bigTimer = setTimeout(updateBig, 30);
}
async function updateBig() {
  if (!isPageView()) return;
  const p = pages.find(x => x.key === curKey);
  const img = $("bigImg");
  if (!p) { img.removeAttribute("src"); $("bigInfo").textContent = ""; bigSig = ""; editor.refresh(); return; }
  const i = pages.indexOf(p);
  $("bigInfo").textContent = t("pageOf", { n: i + 1, t: pages.length });
  $("bigPrev").disabled = i === 0;
  $("bigNext").disabled = i === pages.length - 1;
  const bb = $("bigBox");
  const need = Math.min(4200, Math.max(1200, bb.offsetWidth * 1.45 * bigZoom * (window.devicePixelRatio || 1)));
  const bucket = Math.ceil(need / 400) * 400;
  const sig = [p.key, p.rot, p.src, p.idx, bucket].join("|");
  if (sig === bigSig) { editor.refresh(); return; }
  bigSig = sig;
  const tok = ++bigTok;
  const s = sources.get(p.src).sizes[p.idx];
  const longest = Math.max(s.w, s.h);
  const target = bucket;
  try {
    editor.refresh(); // pola edycji mają od razu właściwy rozmiar i układ
    const c = await renderPageCanvas({ ...p, pure: true }, target / longest);
    if (tok !== bigTok) return;
    const blob = await new Promise(r => c.toBlob(r, "image/jpeg", 0.92));
    if (tok !== bigTok) return;
    if (img.src.startsWith("blob:")) URL.revokeObjectURL(img.src);
    img.src = URL.createObjectURL(blob);
    img.onload = () => { editor.rebuild(); zoomLabel(); };
  } catch (e) { console.error(e); bigSig = ""; }
}
function setCur(key, sel = true) {
  if (!pendingBottom && key !== curKey) { const bx = document.getElementById("bigBox"); if (bx) bx.scrollTop = 0; }
  curKey = key; lastIdx = Math.max(0, pages.findIndex(p => p.key === key));
  if (sel) { selectOnly(key); }
  updateCur(); updateSel(); scheduleBig();
  cards.get(key)?.scrollIntoView({ block: "nearest", inline: "nearest" });
}
function goPage(d) {
  const i = pages.findIndex(p => p.key === curKey) + d;
  if (i >= 0 && i < pages.length) setCur(pages[i].key);
}
$("bigPrev").onclick = () => goPage(-1);
$("bigNext").onclick = () => goPage(1);
let bigZoom = 1, flipAt = 0, pendingBottom = false;
const curIndex = () => pages.findIndex(p => p.key === curKey);
const ZMIN = 0.5, ZMAX = 8;
function setZoom(z, keepCenter = true) {
  z = Math.min(ZMAX, Math.max(ZMIN, z));
  if (Math.abs(z - bigZoom) < 0.001) return;
  const box = $("bigBox");
  const cx = (box.scrollLeft + box.clientWidth / 2) / Math.max(1, box.scrollWidth), cy = (box.scrollTop + box.clientHeight / 2) / Math.max(1, box.scrollHeight);
  bigZoom = z;
  editor.rebuild();
  if (keepCenter) { box.scrollLeft = cx * box.scrollWidth - box.clientWidth / 2; box.scrollTop = cy * box.scrollHeight - box.clientHeight / 2; }
  zoomLabel();
  scheduleBig();
}
function zoomLabel() { $("zoomLabel").textContent = editor.percent() + "%"; }
const editor = edit.initEdit({
  zoom: () => bigZoom,
  fitted: () => { zoomLabel(); afterFit(); },
  t, toast, sources,
  curPage: () => pages.find(p => p.key === curKey) || null,
  allPages: () => pages.slice(),
  pushUndo,
  changed: () => render(),
});
function applyView() {
  body.classList.toggle("pageview", settings.view !== "grid"); $("gridWrap").toggleAttribute("data-strona", settings.view !== "grid");
  const pv = isPageView();
  $("btnView").querySelector("use").setAttribute("href", pv ? "#i-select" : "#i-view-page");
  $("btnView").dataset.t = pv ? "viewGridTip" : "viewPageTip";
  $("btnView").title = t(pv ? "viewGridTip" : "viewPageTip");
  setThumb(settings.thumb);
  if (pv && !selected.size && curKey) { selected.add(curKey); updateSel(); }
  updateCur();
  scheduleBig(true);
}
$("btnView").onclick = () => { settings.view = isPageView() ? "grid" : "page"; saveSettings(); applyView(); };
applyView();
addEventListener("resize", () => scheduleBig(true));

// ───────── zaznaczanie ─────────
function selectOnly(key) { selected.clear(); selected.add(key); anchorKey = key; updateSel(); }
function clickCard(key, e) {
  if (e.shiftKey && anchorKey) {
    const a = pages.findIndex(p => p.key === anchorKey), b = pages.findIndex(p => p.key === key);
    if (!(e.ctrlKey || e.metaKey)) selected.clear();
    for (let i = Math.min(a, b); i <= Math.max(a, b); i++) selected.add(pages[i].key);
  } else if (e.ctrlKey || e.metaKey || coarse || e.pointerType === "touch") {
    if (selected.has(key)) selected.delete(key); else selected.add(key);
    anchorKey = key;
  } else {
    if (selected.size === 1 && selected.has(key)) { /* zostaw */ } else selectOnly(key);
    anchorKey = key;
  }
  curKey = key; lastIdx = Math.max(0, pages.findIndex(p => p.key === key));
  updateSel();
  updateCur();
  scheduleBig();
}
function selectAll() {
  if (selected.size === pages.length) selected.clear();
  else for (const p of pages) selected.add(p.key);
  updateSel();
}
$("selClear").onclick = () => { selected.clear(); updateSel(); };

/** Zaznaczone strony (w kolejności dokumentu). */
const selPages = () => pages.filter(p => selected.has(p.key));

// ───────── przeciąganie stron ─────────
let drag = null;
grid.addEventListener("pointerdown", e => {
  const card = e.target.closest(".pg");
  if (!card || e.button !== 0) return;
  if (e.target.closest(".hov button")) return;
  const key = card.dataset.key;
  drag = { key, x: e.clientX, y: e.clientY, id: e.pointerId, started: false, touch: e.pointerType !== "mouse", card };
  if (drag.touch) {
    drag.timer = setTimeout(() => { if (drag && !drag.started) startDrag(e); }, 380);
  }
});
window.addEventListener("pointermove", e => {
  if (!drag || e.pointerId !== drag.id) return;
  const dist = Math.hypot(e.clientX - drag.x, e.clientY - drag.y);
  if (!drag.started) {
    if (drag.touch) { if (dist > 10) { clearTimeout(drag.timer); drag = null; } return; }
    if (dist < 6) return;
    startDrag(e);
  }
  moveDrag(e);
});
window.addEventListener("pointerup", e => {
  if (!drag || e.pointerId !== drag.id) return;
  clearTimeout(drag.timer);
  const d = drag;
  drag = null;
  if (d.started) endDrag(d, e);
  else if (!e.target.closest(".hov button")) clickCard(d.key, e);
});
window.addEventListener("pointercancel", () => {
  if (!drag) return;
  clearTimeout(drag.timer);
  if (drag.started) cancelDrag();
  drag = null;
});
// na ekranie dotykowym: po przytrzymaniu przeciąganie zamiast przewijania
grid.addEventListener("touchmove", e => { if (drag?.started) e.preventDefault(); }, { passive: false });
grid.addEventListener("contextmenu", e => { if (drag?.started || coarse) e.preventDefault(); });

let ghost = null, dropAt = null, scrollTimer = null;
function startDrag(e) {
  drag.started = true;
  if (!selected.has(drag.key)) selectOnly(drag.key);
  drag.keys = pages.filter(p => selected.has(p.key)).map(p => p.key);
  for (const k of drag.keys) cards.get(k)?.classList.add("dragging");
  ghost = document.createElement("div");
  ghost.className = "ghost";
  const img = drag.card.querySelector("img").cloneNode();
  img.removeAttribute("style");
  ghost.append(img);
  if (drag.keys.length > 1) {
    const b = document.createElement("b");
    b.textContent = drag.keys.length;
    ghost.append(b);
  }
  document.body.append(ghost);
  body.classList.add("dragging-pages");
  navigator.vibrate?.(20);
  moveDrag(e);
}
function moveDrag(e) {
  ghost.style.left = e.clientX + "px";
  ghost.style.top = e.clientY + "px";
  // miejsce upuszczenia
  ghost.hidden = true;
  const card = document.elementFromPoint(e.clientX, e.clientY)?.closest?.(".pg");
  ghost.hidden = false;
  document.querySelector(".drop-before, .drop-after")?.classList.remove("drop-before", "drop-after");
  dropAt = null;
  if (card) {
    const r = card.getBoundingClientRect();
    const col = isPageView() && innerWidth > 860;
    grid.classList.toggle("col", col);
    const after = col ? e.clientY > r.top + r.height / 2 : e.clientX > r.left + r.width / 2;
    card.classList.add(after ? "drop-after" : "drop-before");
    const i = pages.findIndex(p => p.key === card.dataset.key);
    dropAt = after ? i + 1 : i;
  }
  // przewijanie przy krawędzi
  const wr = wrap.getBoundingClientRect();
  const edge = 50;
  const dy = e.clientY < wr.top + edge ? -1 : e.clientY > wr.bottom - edge ? 1 : 0;
  clearInterval(scrollTimer);
  if (dy) scrollTimer = setInterval(() => { wrap.scrollTop += dy * 14; }, 16);
}
function cleanupDrag() {
  clearInterval(scrollTimer);
  ghost?.remove(); ghost = null;
  body.classList.remove("dragging-pages");
  document.querySelector(".drop-before, .drop-after")?.classList.remove("drop-before", "drop-after");
  for (const el of grid.querySelectorAll(".dragging")) el.classList.remove("dragging");
}
function cancelDrag() { cleanupDrag(); dropAt = null; }
function endDrag(d) {
  const at = dropAt;
  cleanupDrag();
  if (at === null) return;
  const moving = new Set(d.keys);
  const before = pages.slice(0, at).filter(p => !moving.has(p.key)).length;
  const rest = pages.filter(p => !moving.has(p.key));
  const moved = pages.filter(p => moving.has(p.key));
  const next = [...rest.slice(0, before), ...moved, ...rest.slice(before)];
  if (next.every((p, i) => p === pages[i])) return;
  pushUndo();
  pages = next;
  render();
}

// przyciski na miniaturze
grid.addEventListener("click", e => {
  const b = e.target.closest(".hov button");
  if (!b) return;
  const key = b.closest(".pg").dataset.key;
  const p = pages.find(x => x.key === key);
  if (b.dataset.a === "rotL") { pushUndo(); p.rot = (p.rot + 270) % 360; render(); }
  if (b.dataset.a === "rotR") { pushUndo(); p.rot = (p.rot + 90) % 360; render(); }
  if (b.dataset.a === "del") deletePages([key]);
});
grid.addEventListener("dblclick", e => {
  const card = e.target.closest(".pg");
  if (card) preview(card.dataset.key);
});
wrap.addEventListener("pointerdown", e => {
  if (!isPageView() && !e.target.closest(".pg") && e.target.closest("#gridWrap") && e.button === 0) { selected.clear(); updateSel(); }
});

// menu strony (prawy przycisk)
grid.addEventListener("contextmenu", e => {
  const card = e.target.closest(".pg");
  if (!card || coarse) return;
  e.preventDefault();
  if (!selected.has(card.dataset.key)) selectOnly(card.dataset.key);
  const m = $("ctxMenu");
  m.hidden = false;
  m.dataset.key = card.dataset.key;
  const r = m.getBoundingClientRect();
  m.style.left = Math.min(e.clientX, innerWidth - r.width - 8) + "px";
  m.style.top = Math.min(e.clientY, innerHeight - r.height - 8) + "px";
});
$("ctxMenu").addEventListener("click", e => {
  const act = e.target.closest("button")?.dataset.act;
  if (!act) return;
  $("ctxMenu").hidden = true;
  if (act === "preview") preview($("ctxMenu").dataset.key);
  else if (act === "images") exportImages(true);
  else doAction(act);
});

// ───────── operacje na stronach ─────────
function needSel() {
  if (selected.size) return true;
  toast(t("nothingSelected"));
  return false;
}
function rotateSel(deg) {
  if (!needSel()) return;
  pushUndo();
  for (const p of selPages()) p.rot = (p.rot + deg + 360) % 360;
  render();
}
function deletePages(keys) {
  const set = new Set(keys);
  if (pages.every(p => set.has(p.key))) return toast(t("cantDeleteAll"), 4000);
  pushUndo();
  pages = pages.filter(p => !set.has(p.key));
  for (const k of keys) selected.delete(k);
  render();
  toast(t("deleted", { n: keys.length }));
}
function duplicateSel() {
  if (!needSel()) return;
  pushUndo();
  const out = [];
  const added = [];
  for (const p of pages) {
    out.push(p);
    if (selected.has(p.key)) { const c = { ...cloneP(p), key: newKey() }; out.push(c); added.push(c.key); }
  }
  pages = out;
  selected.clear();
  for (const k of added) selected.add(k);
  render();
}
const blankCache = new Map();
async function insertBlank() {
  // rozmiar jak sąsiednia strona (z uwzględnieniem obrotu)
  const pos = insertPos();
  const ref = pages[Math.max(0, pos - 1)];
  let w = 595, h = 842;
  if (ref) {
    const sz = sources.get(ref.src).sizes[ref.idx];
    [w, h] = ref.rot % 180 ? [sz.h, sz.w] : [sz.w, sz.h];
  }
  const k = Math.round(w) + "x" + Math.round(h);
  let id = blankCache.get(k);
  if (!id || !sources.has(id)) {
    busy(true);
    try {
      const bytes = await ops.blankPdf(w, h);
      id = await addSource({ name: "—", data: bytes });
      sources.get(id).color = "#9aa3b2";
      blankCache.set(k, id);
    } finally { busy(false); }
  }
  pushUndo();
  const p = { key: newKey(), src: id, idx: 0, rot: 0 };
  pages.splice(pos, 0, p);
  selectOnly(p.key);
  render();
}

function doAction(act) {
  switch (act) {
    case "selectAll": selectAll(); break;
    case "rotL": rotateSel(-90); break;
    case "rotR": rotateSel(90); break;
    case "delete": if (needSel()) deletePages([...selected]); break;
    case "duplicate": duplicateSel(); break;
    case "blank": insertBlank(); break;
    case "extract": extractSel(); break;
    case "split": splitDialog(); break;
    case "images": exportImages(false); break;
    case "numbers": numbersDialog(); break;
    case "watermark": watermarkDialog(); break;
    case "compress": compressDialog(); break;
    case "redact": redactDialog(); break;
    case "password": passwordDialog(); break;
    case "tools": toolsDialog(); break;
  }
}
for (const b of document.querySelectorAll("#tools .tool")) b.addEventListener("click", () => doAction(b.dataset.act));

// ───────── składanie i zapis ─────────
async function getSource(id) {
  const s = sources.get(id);
  return { bytes: s.bytes, password: s.password };
}
/** Składa PDF z podanych stron (domyślnie – cały dokument). */
async function buildDoc(list = pages) {
  const d = await ops.assemble(list.map(p => ({ src: p.src, idx: p.idx, rot: p.rot })), getSource, doc.mainSrc);
  if (list.some(p => p.ov?.length)) await eops.applyEdits(d, list.map(p => ({ ov: p.ov?.map(edit.splitOv) })), await edit.editIO());
  return d;
}
async function finalBytes(list = pages, opts = {}) {
  const d = await buildDoc(list);
  return ops.finish(d, { meta: opts.meta === undefined ? meta : opts.meta, password: opts.password === undefined ? outPassword : opts.password });
}

let saveResolve = null, saving = false;
async function save(saveAs) {
  if (!pages.length || saving || redacting || saveResolve) return false;
  saving = true;
  busy(true);
  try {
    const bytes = await finalBytes();
    if (!host.connected) { download(bytes, doc.name, "application/pdf"); setDirty(false); return true; }
    const result = new Promise(r => { saveResolve = r; });
    await host.sendWithBlob({ cmd: "save", name: doc.name, path: doc.path, saveAs: !!saveAs || !doc.path }, bytes);
    const ok = await result;
    if (ok) { if (doc.recoveryStored) { await removeRecovery(doc.recoveryId); doc.recoveryStored = false; } setDirty(false); }
    return ok;
  } catch (e) { console.error(e); toast(t("saveFailed", { e: e.message || e }), 6000); return false; }
  finally { saveResolve = null; saving = false; busy(false); }
}
/** Zapisuje dodatkowy plik PDF (np. wycięte strony) – nie zmienia otwartego dokumentu. */
async function saveCopy(bytes, name) {
  if (!host.connected) { download(bytes, name, "application/pdf"); return true; }
  const result = new Promise(r => { saveResolve = r; });
  await host.sendWithBlob({ cmd: "save", name, path: doc.path, saveAs: true, copy: true }, bytes);
  return result;
}
/** Zapisuje kilka plików naraz (podział, obrazy) – program pyta o folder. */
async function saveFiles(files) {
  if (!host.connected) {
    for (const f of files) { download(f.bytes, f.name, f.mime); await new Promise(r => setTimeout(r, 350)); }
    return true;
  }
  const list = [];
  for (const f of files) list.push({ name: f.name, blob: await host.sendBlob(f.bytes) });
  const result = new Promise(r => { saveResolve = r; });
  host.send({ cmd: "saveFiles", files: list });
  return result;
}
function download(bytes, name, mime) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([bytes], { type: mime }));
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
host.on("saved", m => {
  if (!m.copy) {
    if (m.name) doc.name = m.name;
    if (m.path) doc.path = m.path;
    updateTitle();
  }
  toast(t("saved", { n: m.name || doc.name }));
  saveResolve?.(true); saveResolve = null;
});
host.on("savedFiles", m => {
  toast(t("savedFiles", { n: m.count }), 4000);
  saveResolve?.(true); saveResolve = null;
});
host.on("saveCancelled", () => { saveResolve?.(false); saveResolve = null; });
host.on("error", m => {
  toast(t("saveFailed", { e: m.message || "?" }), 6000);
  saveResolve?.(false); saveResolve = null;
});

const baseName = () => (doc.name || "dokument.pdf").replace(/\.pdf$/i, "");

async function extractSel() {
  if (!needSel()) return;
  const list = selPages();
  busy(true);
  let bytes;
  try { bytes = await finalBytes(list, { password: null }); }
  catch (e) { console.error(e); return toast(t("saveFailed", { e: e.message }), 6000); }
  finally { busy(false); }
  const idx = list.map(p => pages.indexOf(p));
  await saveCopy(bytes, t("newName", { n: baseName(), p: ops.rangeLabel(idx) }) + ".pdf");
}

// ── podział ──
function splitGroups() {
  const mode = document.querySelector('input[name="splitMode"]:checked').value;
  const n = pages.length;
  if (mode === "each") return pages.map((_, i) => [i]);
  if (mode === "every") {
    const k = Math.max(1, parseInt($("splitN").value, 10) || 1);
    const g = [];
    for (let i = 0; i < n; i += k) g.push([...Array(Math.min(k, n - i)).keys()].map(j => i + j));
    return g;
  }
  return ops.parseRanges($("splitRanges").value, n);
}
function splitPreview() {
  const g = splitGroups();
  $("splitPreview").textContent = g ? t("splitWillMake", { n: g.length }) : t("splitBad", { n: pages.length });
  $("dlgSplit").querySelector("button[value=ok]").disabled = !g;
}
$("dlgSplit").addEventListener("input", e => {
  if (e.target.id === "splitRanges") document.querySelector('input[name="splitMode"][value="ranges"]').checked = true;
  if (e.target.id === "splitN") document.querySelector('input[name="splitMode"][value="every"]').checked = true;
  splitPreview();
});
async function splitDialog() {
  if (selected.size > 1 && !$("splitRanges").value) {
    // podpowiedź: zaznaczone strony jako zakres
    $("splitRanges").value = ops.rangeLabel(selPages().map(p => pages.indexOf(p)));
  }
  splitPreview();
  if (await dialog("dlgSplit") !== "ok") return;
  const groups = splitGroups();
  if (!groups) return;
  busy(true);
  const files = [];
  try {
    for (let i = 0; i < groups.length; i++) {
      progress(i / groups.length);
      const bytes = await finalBytes(groups[i].map(j => pages[j]), { password: null });
      const label = groups[i].length === 1 ? String(groups[i][0] + 1) : ops.rangeLabel(groups[i]);
      files.push({ name: t("newName", { n: baseName(), p: label }) + ".pdf", bytes, mime: "application/pdf" });
    }
  } catch (e) { console.error(e); toast(t("saveFailed", { e: e.message }), 6000); return; }
  finally { busy(false); }
  await saveFiles(files);
}

// Trwałe zamazanie eksportuje nowy dokument, bez źródłowych obiektów i metadanych.
let redacting = false;
async function redactDialog() {
  if (redacting || saving || !pages.length) return;
  let masks;
  try { masks = pages.map(p => ops.redactionRects(p.ov)); }
  catch (e) { return toast(t("saveFailed", { e: e.message }), 6000); }
  if (!masks.some(r => r.length)) return toast(t("redactHelp"), 9000);
  redacting = true;
  let task, started = false;
  try {
    const go = await confirmBox(t("redactShort"), t("redactWarning"), [
      { value: "cancel", label: t("cancel") }, { value: "ok", label: t("redactSave"), primary: true },
    ]);
    if (go !== "ok") return;
    busy(true); started = true;
    // Brak obchodzenia ograniczeń źródła, również gdy hasło użytkownika jest puste.
    for (const id of new Set(pages.map(p => p.src))) {
      const source = sources.get(id);
      if (source.password || await source.pdf.getPermissions() !== null) throw new Error(t("redactProtected"));
    }
    const d = await buildDoc();
    const bytes = await d.save({ useObjectStreams: true });
    task = pdfjsLib.getDocument({ data: bytes, cMapUrl: BASE + "cmaps/", cMapPacked: true,
      standardFontDataUrl: BASE + "standard_fonts/", wasmUrl: BASE + "wasm/", iccUrl: BASE + "iccs/", isEvalSupported: false });
    const pdf = await task.promise;
    // Render złożonego dokumentu, a maski nanieś na samym końcu, tuż przed kodowaniem PNG.
    const result = await ops.rasterCopy(pdf.numPages, async i => {
      progress(i / pdf.numPages);
      const page = await pdf.getPage(i + 1);
      const size = page.getViewport({ scale: 1 });
      const vp = page.getViewport({ scale: 200 / 72 });
      const c = document.createElement("canvas");
      c.width = Math.ceil(vp.width); c.height = Math.ceil(vp.height);
      if (c.width > 8192 || c.height > 8192 || c.width * c.height > 16000000) throw new Error(t("redactLarge"));
      try {
        const ctx = c.getContext("2d", { alpha: false });
        await page.render({ canvas: c, canvasContext: ctx, viewport: vp, background: "#ffffff" }).promise;
        ops.maskPixels(ctx, vp, masks[i]);
        const png = await new Promise(resolve => c.toBlob(resolve, "image/png"));
        if (!png) throw new Error("PNG encoding failed");
        return { bytes: new Uint8Array(await png.arrayBuffer()), width: size.width, height: size.height };
      } finally { c.width = c.height = 0; page.cleanup(); }
    }, outPassword);
    await saveCopy(result, baseName() + t("redactSuffix") + ".pdf");
  } catch (e) { console.error(e); toast(t("saveFailed", { e: e.message || e }), 8000); }
  finally { if (task) await task.destroy().catch(() => {}); if (started) busy(false); redacting = false; }
}

// ── obrazy ──
async function renderPageCanvas(p, scale) {
  const s = sources.get(p.src);
  const page = await s.pdf.getPage(p.idx + 1);
  const vp = page.getViewport({ scale, rotation: (page.rotate + p.rot) % 360 });
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(vp.width)); c.height = Math.max(1, Math.round(vp.height));
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, c.width, c.height);
  await page.render({ canvas: c, canvasContext: ctx, viewport: vp, intent: "print" }).promise;
  if (p.ov?.length && !p.pure) await edit.paintOverlays(ctx, p, vp);
  return c;
}
async function exportImages(onlySel) {
  if (onlySel && !needSel()) return;
  $("imgPages").value = onlySel || selected.size ? "sel" : "all";
  $("imgPages").querySelector('[value="sel"]').disabled = !selected.size;
  if (await dialog("dlgImages") !== "ok") return;
  const list = $("imgPages").value === "sel" ? selPages() : pages;
  const fmt = $("imgFormat").value;
  const dpi = +$("imgDpi").value;
  busy(true);
  const files = [];
  try {
    for (let i = 0; i < list.length; i++) {
      progress(i / list.length);
      const c = await renderPageCanvas(list[i], dpi / 72);
      const blob = await new Promise(r => c.toBlob(r, fmt === "png" ? "image/png" : "image/jpeg", 0.9));
      c.width = c.height = 0;
      const n = pages.indexOf(list[i]) + 1;
      files.push({ name: `${baseName()} – ${t("page").toLowerCase()} ${n}.${fmt}`, bytes: new Uint8Array(await blob.arrayBuffer()), mime: blob.type });
    }
  } catch (e) { console.error(e); toast(t("saveFailed", { e: e.message }), 6000); return; }
  finally { busy(false); }
  await saveFiles(files);
}

/** Zastępuje cały dokument nowym plikiem (po numeracji, znaku wodnym, zmniejszeniu). */
async function replaceWith(bytes) {
  const id = await addSource({ name: doc.name, data: bytes });
  if (!id) return false;
  const s = sources.get(id);
  s.color = sources.get(pages[0].src)?.color || COLORS[0];
  pushUndo();
  pages = s.sizes.map((_, i) => ({ key: newKey(), src: id, idx: i, rot: 0 }));
  doc.mainSrc = id;
  meta = null; // opis jest już w nowym pliku
  selected.clear();
  render();
  return true;
}
/** Wersja „robocza”: składa dokument, zmienia go funkcją fn i zastępuje nim bieżący. */
async function bake(fn) {
  busy(true);
  try {
    const d = await buildDoc();
    if (meta) ops.applyMeta(d, meta); // przenieś opis
    const res = await fn(d);
    if (res === false) return null;
    const bytes = await d.save({ useObjectStreams: true });
    if (!(await replaceWith(bytes))) return null;
    return bytes;
  } catch (e) {
    console.error(e);
    toast(t("saveFailed", { e: e.message || e }), 6000);
    return null;
  } finally { busy(false); }
}

// ── więcej narzędzi ──
const toolsDialog = initTools({
  pages: () => pages, lang: getLang, toast, busy, progress, bake, deletePages, baseName, OPS: pdfjsLib.OPS,
  selected: () => new Set(selPages().map(p => pages.indexOf(p))),
  hasOverlays: () => pages.some(p => p.ov?.length),
  renderPage: renderPageCanvas, editIO: () => edit.editIO(), textPng: watermarkPng,
  setPages(list) { pushUndo(); pages = list; render(); },
  pickFile, dropPick() { pickWait = null; }, buildDoc: () => buildDoc(), loadLib: ops.loadLib, saveCopy, pdfName: ops.pdfName, fileName: () => doc.name || baseName(),
  /** Drugi plik do porównania: zdjęcie zamienia na PDF, o hasło pyta. */
  async asPdf(f) {
    let data = f.data;
    if (!ops.isPdf(data)) { let kind = ops.imageKind(data); if (!kind) { data = await toPng(data); kind = "png"; } data = await ops.imageToPdf(data, kind, settings.imagePage); }
    const r = await openPdfjs(data, f.name); if (!r) return null;
    await r.pdf.loadingTask.destroy();
    return { name: f.name, data, password: r.password };
  },
  openBytes: bytes => pdfjsLib.getDocument({ data: bytes.slice(), cMapUrl: BASE + "cmaps/", cMapPacked: true, standardFontDataUrl: BASE + "standard_fonts/", wasmUrl: BASE + "wasm/", iccUrl: BASE + "iccs/", isEvalSupported: false }).promise,
  /** Szerokość tekstu (w wielkościach pisma) w czcionkach o wymiarach Ariala, Timesa i Couriera. */
  async measure() {
    const fam = { "Arial": "sans", "Times New Roman": "serif", "Courier New": "mono" }, c = document.createElement("canvas").getContext("2d");
    for (const f of Object.values(fam)) for (const b of [0, 1]) for (const i of [0, 1]) await edit.ensureFace(f, b, i);
    return (text, name, bold, ital) => { c.font = `${ital ? "italic " : ""}${bold ? 700 : 400} 100px ${edit.FAMILY[fam[name] || "sans"]}`; return c.measureText(text).width / 100; };
  },
  /** Tekst ze skanu: bloki Tesseracta. */
  ocr: (canvas, i, n) => { $("loading").querySelector("span").textContent = t("ocrPage").replace("{i}", i).replace("{n}", n) + " " + t("ocrBusy"); return editor.recognize(canvas); },
  /** Zastępuje dokument nowym, złożonym przez fn (np. kilka stron na kartce). */
  async replaceBuilt(fn) {
    const d = await buildDoc();
    if (meta) ops.applyMeta(d, meta);
    const out = await fn(d);
    return replaceWith(await out.save({ useObjectStreams: true }));
  },
  /** Otwiera złożony dokument do odczytu; fn zwraca pliki do zapisania. */
  async openBuilt(fn, prepare) {
    const d = await buildDoc();
    prepare?.(d);
    const task = pdfjsLib.getDocument({ data: await d.save({ useObjectStreams: true }), cMapUrl: BASE + "cmaps/", cMapPacked: true,
      standardFontDataUrl: BASE + "standard_fonts/", wasmUrl: BASE + "wasm/", iccUrl: BASE + "iccs/", isEvalSupported: false, isOffscreenCanvasSupported: false });
    let files;
    try { files = await fn(await task.promise); } finally { await task.destroy().catch(() => {}); }
    if (Array.isArray(files)) await saveFiles(files);
  },
});

// ── numery stron ──
function drawNumPreview() {
  const c = $("numPreview"), ctx = c.getContext("2d");
  const W = c.width, H = c.height;
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "#dfe4ec";
  for (let y = 40; y < H - 50; y += 14) ctx.fillRect(24, y, W - 48 - (y % 42 === 12 ? 40 : 0), 6);
  const pos = $("numPos").value;
  const label = ops.numberLabel($("numFormat").value, +$("numStart").value || 1, (+$("numStart").value || 1) + Math.max(0, pages.length - 1), t("pageWord"));
  const size = (+$("numSize").value || 11) * W / 595 * 1.6;
  ctx.font = `${size}px Helvetica, Arial, sans-serif`;
  ctx.fillStyle = "#d4140a";
  const tw = ctx.measureText(label).width, m = 14;
  const x = pos[1] === "l" ? m : pos[1] === "r" ? W - m - tw : (W - tw) / 2;
  const y = pos[0] === "t" ? m + size : H - m;
  ctx.fillText(label, x, y);
}
$("dlgNumbers").addEventListener("input", drawNumPreview);
async function numbersDialog() {
  const st = JSON.parse(localStorage.getItem("paker.editor.numbers") || "{}");
  if (st.pos) { $("numPos").value = st.pos; $("numFormat").value = st.format; $("numSize").value = st.size; }
  drawNumPreview();
  if (await dialog("dlgNumbers") !== "ok") return;
  const o = {
    pos: $("numPos").value, format: $("numFormat").value, start: Math.max(0, parseInt($("numStart").value, 10) || 1),
    size: Math.min(48, Math.max(6, +$("numSize").value || 11)), skipFirst: $("numSkipFirst").checked, pageWord: t("pageWord"),
  };
  localStorage.setItem("paker.editor.numbers", JSON.stringify({ pos: o.pos, format: o.format, size: o.size }));
  o.io = await edit.editIO();
  await bake(d => ops.addPageNumbers(d, o));
}

// ── znak wodny ──
const WM_COLORS = ["#9e9e9e", "#d4140a", "#1e3a8a", "#000000"];
let wmColor = WM_COLORS[0];
(function initWm() {
  const box = $("wmColors");
  for (const c of WM_COLORS) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "swatch" + (c === wmColor ? " sel" : "");
    b.style.background = c;
    b.onclick = () => { wmColor = c; for (const x of box.children) x.classList.toggle("sel", x === b); drawWmPreview(); };
    box.append(b);
  }
})();
/** Tekst znaku wodnego jako obraz PNG (dowolne litery, także polskie). */
async function watermarkPng(text, color) {
  const fs = 160;
  const font = `700 ${fs}px "Segoe UI", Roboto, "Noto Sans", Arial, sans-serif`;
  const c = document.createElement("canvas");
  const ctx = c.getContext("2d");
  ctx.font = font;
  const w = Math.ceil(ctx.measureText(text).width) + fs * 0.4;
  c.width = Math.max(1, w); c.height = Math.ceil(fs * 1.4);
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textBaseline = "middle";
  ctx.fillText(text, fs * 0.2, c.height / 2);
  const blob = await new Promise(r => c.toBlob(r, "image/png"));
  return { png: new Uint8Array(await blob.arrayBuffer()), ratio: c.width / c.height };
}
function drawWmPreview() {
  const c = $("wmPreview"), ctx = c.getContext("2d");
  const W = c.width, H = c.height;
  ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "#dfe4ec";
  for (let y = 30; y < H - 30; y += 14) ctx.fillRect(24, y, W - 48, 6);
  const text = $("wmText").value || t("wmDefault");
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.rotate(-(+$("wmAngle").value) * Math.PI / 180);
  ctx.globalAlpha = (+$("wmOpacity").value) / 100;
  ctx.fillStyle = wmColor;
  let size = (+$("wmSize").value) * W / 595;
  ctx.font = `700 ${size}px "Segoe UI", Roboto, Arial, sans-serif`;
  const tw = ctx.measureText(text).width, maxW = Math.hypot(W, H) * 0.92;
  if (tw > maxW) { size *= maxW / tw; ctx.font = `700 ${size}px "Segoe UI", Roboto, Arial, sans-serif`; }
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(text, 0, 0);
  ctx.restore();
}
$("dlgWatermark").addEventListener("input", drawWmPreview);
async function watermarkDialog() {
  if (!$("wmText").value) $("wmText").value = t("wmDefault");
  $("wmPages").value = "all";
  $("wmPages").querySelector('[value="sel"]').disabled = !selected.size;
  drawWmPreview();
  if (await dialog("dlgWatermark") !== "ok") return;
  const text = $("wmText").value.trim();
  if (!text) return;
  const onlySel = $("wmPages").value === "sel";
  const selIdx = onlySel ? new Set(selPages().map(p => pages.indexOf(p))) : null;
  const { png, ratio } = await watermarkPng(text, wmColor);
  await bake(d => ops.addWatermark(d, {
    png, ratio, size: +$("wmSize").value, opacity: (+$("wmOpacity").value) / 100, angle: +$("wmAngle").value, pages: selIdx,
  }));
}

// ── zmniejszanie ──
const LEVELS = { light: { max: 2400, q: 0.85 }, medium: { max: 1700, q: 0.72 }, strong: { max: 1150, q: 0.55 } };
async function recodeJpeg(bytes, w, h, lv) {
  const bmp = await createImageBitmap(new Blob([bytes], { type: "image/jpeg" }));
  const s = Math.min(1, lv.max / Math.max(bmp.width, bmp.height));
  const nw = Math.max(1, Math.round(bmp.width * s)), nh = Math.max(1, Math.round(bmp.height * s));
  const c = document.createElement("canvas");
  c.width = nw; c.height = nh;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, nw, nh);
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(bmp, 0, 0, nw, nh);
  bmp.close?.();
  const blob = await new Promise(r => c.toBlob(r, "image/jpeg", lv.q));
  c.width = c.height = 0;
  return { bytes: new Uint8Array(await blob.arrayBuffer()), w: nw, h: nh };
}
async function compressDialog() {
  if (await dialog("dlgCompress") !== "ok") return;
  const lv = LEVELS[document.querySelector('input[name="cmpLevel"]:checked').value];
  busy(true);
  try {
    const before = (await finalBytes(pages, { password: null })).length;
    const d = await buildDoc();
    if (meta) ops.applyMeta(d, meta);
    const n = await ops.compressImages(d, (b, w, h) => recodeJpeg(b, w, h, lv), progress);
    const bytes = await d.save({ useObjectStreams: true });
    if (!n && bytes.length >= before * 0.97) { toast(t("compressNone"), 5000); return; }
    await replaceWith(bytes);
    toast(t("compressDone", { a: fmtSize(before), b: fmtSize(bytes.length) }), 6000);
  } catch (e) {
    console.error(e);
    toast(t("saveFailed", { e: e.message || e }), 6000);
  } finally { busy(false); }
}

// ── hasło ──
$("pwdShow").addEventListener("change", e => { $("newPwd1").type = $("newPwd2").type = e.target.checked ? "text" : "password"; });
async function passwordDialog() {
  $("newPwd1").value = $("newPwd2").value = "";
  $("setPwdState").textContent = outPassword ? t("pwdStateSet") : t("pwdStateNone");
  $("pwdRemove").hidden = !outPassword;
  const dlg = $("dlgSetPassword");
  const okBtn = dlg.querySelector("button[value=ok]");
  const check = e => {
    const a = $("newPwd1").value, b = $("newPwd2").value;
    if (!a) { e.preventDefault(); toast(t("pwdEmpty")); return; }
    if (a !== b) { e.preventDefault(); toast(t("pwdMismatch")); }
  };
  okBtn.addEventListener("click", check);
  const r = await dialog("dlgSetPassword");
  okBtn.removeEventListener("click", check);
  if (r === "ok") {
    pushUndo();
    outPassword = $("newPwd1").value;
    setDirty(true); // usuń ewentualną wcześniejszą, niezaszyfrowaną kopię
    toast(t("pwdWillSet"), 4000);
  } else if (r === "remove") {
    pushUndo();
    outPassword = null;
    toast(t("pwdWillRemove"), 4000);
  }
  render();
}

// ── właściwości ──
async function showProperties() {
  let m = meta;
  if (!m) {
    try { m = ops.readMeta(await ops.loadLib(sources.get(doc.mainSrc).bytes, sources.get(doc.mainSrc).password)); }
    catch { m = { title: "", author: "", subject: "", keywords: "" }; }
  }
  $("propTitle").value = m.title; $("propAuthor").value = m.author;
  $("propSubject").value = m.subject; $("propKeywords").value = m.keywords;
  const names = [...new Set(pages.map(p => sources.get(p.src)).filter(s => s.name !== "—").map(s => s.name))];
  const rows = [["propFile", doc.name], ["propPath", doc.path], ["propPages", pages.length]];
  if (names.length > 1) rows.push(["propFiles", names.join(", ")]);
  const tb = $("propsTable");
  tb.textContent = "";
  for (const [k, v] of rows) {
    if (v === "" || v == null) continue;
    const tr = tb.insertRow();
    tr.insertCell().textContent = t(k);
    tr.insertCell().textContent = String(v);
  }
  if (await dialog("dlgProps") !== "ok") return;
  const nm = { title: $("propTitle").value.trim(), author: $("propAuthor").value.trim(), subject: $("propSubject").value.trim(), keywords: $("propKeywords").value.trim() };
  if (JSON.stringify(nm) === JSON.stringify(m)) return;
  pushUndo();
  meta = nm;
  render();
}

// ── podgląd strony ──
let pvKey = null;
async function preview(key) {
  pvKey = key;
  const dlg = $("dlgPreview");
  if (!dlg.open) dlg.showModal();
  await showPreview();
}
async function showPreview() {
  const i = pages.findIndex(p => p.key === pvKey);
  if (i < 0) return;
  $("pvInfo").textContent = t("pageOf", { n: i + 1, t: pages.length });
  $("pvPrev").disabled = i === 0;
  $("pvNext").disabled = i === pages.length - 1;
  const p = pages[i];
  const s = sources.get(p.src).sizes[p.idx];
  const longest = Math.max(s.w, s.h);
  const target = Math.min(2200, Math.max(innerWidth, innerHeight) * (window.devicePixelRatio || 1));
  const c = await renderPageCanvas(p, target / longest);
  if (pvKey !== p.key) return;
  const img = $("pvImg");
  if (img.src.startsWith("blob:")) URL.revokeObjectURL(img.src);
  const blob = await new Promise(r => c.toBlob(r, "image/jpeg", 0.9));
  img.src = URL.createObjectURL(blob);
}
function pvStep(d) {
  const i = pages.findIndex(p => p.key === pvKey) + d;
  if (i < 0 || i >= pages.length) return;
  pvKey = pages[i].key;
  showPreview();
}
$("pvPrev").onclick = () => pvStep(-1);
$("pvNext").onclick = () => pvStep(1);
$("dlgPreview").addEventListener("keydown", e => {
  if (e.key === "ArrowLeft") { e.preventDefault(); pvStep(-1); }
  if (e.key === "ArrowRight") { e.preventDefault(); pvStep(1); }
});
$("pvBox").addEventListener("click", () => $("dlgPreview").close());

// ───────── menu i ustawienia ─────────
function toggleMenu(show) {
  const m = $("moreMenu");
  const open = show ?? m.hidden;
  if (!open) return void (m.hidden = true);
  m.hidden = false;
  const r = $("btnMore").getBoundingClientRect();
  m.style.top = r.bottom + 6 + "px";
  m.style.right = Math.max(8, innerWidth - r.right) + "px";
}
$("btnMore").onclick = e => { e.stopPropagation(); toggleMenu(); };
document.addEventListener("click", e => {
  if (!e.target.closest("#moreMenu")) toggleMenu(false);
  if (!e.target.closest("#ctxMenu")) $("ctxMenu").hidden = true;
});
$("moreMenu").addEventListener("click", async e => {
  const act = e.target.closest("button")?.dataset.act;
  if (!act) return;
  toggleMenu(false);
  switch (act) {
    case "saveAs": save(true); break;
    case "add": openFileDialog(true); break;
    case "share": $("btnShare").click(); break;
    case "props": showProperties(); break;
    case "reader": openInReader(); break;
    case "close": if (await confirmDiscard()) closeDocument(); break;
    case "recovery": await recoveryPanel.show(); break;
    case "settings": showSettings(); break;
    case "github": case "feedback": case "checkUpdate": go(act); break;
    case "guide": howTo(); break;
    case "about":
      $("aboutVersion").textContent = hostInfo.version ? t("version", { v: hostInfo.version }) : "";
      $("dlgAbout").showModal();
      break;
  }
});

async function openInReader() {
  if (!hostInfo.reader) {
    const r = await confirmBox(t("openInReader"), t("readerMissing"), [{ value: "no", label: t("no") }, { value: "yes", label: t("yes"), primary: true }]);
    if (r === "yes") openLink("https://github.com/jkusa87-art/PDF-Reader-by-Paker/releases/latest");
    return;
  }
  if (!dirty && doc.path) return host.send({ cmd: "reader", name: doc.name, path: doc.path });
  busy(true);
  try { await host.sendWithBlob({ cmd: "reader", name: doc.name }, await finalBytes(pages, { password: null })); }
  finally { busy(false); }
}

function showSettings() {
  $("setLang").value = settings.lang;
  $("setTheme").value = settings.theme;
  $("setImagePage").value = settings.imagePage;
  $("setAutoUpdate").checked = settings.autoUpdate;
  $("setBarPos").value = settings.barPos === "right" ? "right" : "top";
  $("dlgSettings").showModal();
}
window.PakerMoreSettings = showSettings; // „Ustawienia programu” w menu pod kołem zębatym
$("setTheme").onchange = e => { settings.theme = e.target.value; saveSettings(); applyTheme(); };
$("setImagePage").onchange = e => { settings.imagePage = e.target.value; saveSettings(); };
$("setAutoUpdate").onchange = e => { settings.autoUpdate = e.target.checked; saveSettings(); };
$("setLang").onchange = e => {
  settings.lang = e.target.value; saveSettings();
  setLang(detectLang(settings.lang));
  translatePage();
  $("gridHint").textContent = t(coarse ? "gridHintTouch" : "gridHint");
  for (const el of cards.values()) {
    el.querySelector('[data-a="rotL"]').title = t("rotLTip");
    el.querySelector('[data-a="rotR"]').title = t("rotRTip");
    el.querySelector('[data-a="del"]').title = t("deleteTip");
  }
  updateSel();
  renderRecent();
  host.send({ cmd: "settings", lang: getLang() });
};

// ───────── przyciski paska ─────────
$("btnOpen").onclick = $("btnOpenBig").onclick = () => openFileDialog(false);
$("btnAdd").onclick = () => openFileDialog(true);
$("btnSave").onclick = () => save(false);
$("btnUndo").onclick = undo;
$("btnRedo").onclick = redo;
$("btnShare").onclick = async () => {
  busy(true);
  try { host.sendWithBlob({ cmd: "share", name: doc.name }, await finalBytes()); } finally { busy(false); }
};

// skróty klawiaturowe
window.addEventListener("keydown", e => {
  if (busyDepth || saving || redacting) return;
  const mod = e.ctrlKey || e.metaKey;
  const k = e.key.toLowerCase();
  if (e.target.closest?.("input, textarea, select, dialog, [contenteditable=true], [contenteditable=plaintext-only]")) return;
  if (mod && k === "o") { e.preventDefault(); openFileDialog(false); return; }
  if (!pages.length) return;
  if (mod && k === "s") { e.preventDefault(); save(e.shiftKey); return; }
  if (mod && k === "z" && !e.shiftKey) { e.preventDefault(); undo(); return; }
  if (mod && (k === "y" || (k === "z" && e.shiftKey))) { e.preventDefault(); redo(); return; }
  if (mod && k === "a") { e.preventDefault(); for (const p of pages) selected.add(p.key); updateSel(); return; }
  if (mod && k === "d") { e.preventDefault(); duplicateSel(); return; }
  if (mod && k === "w") { e.preventDefault(); confirmDiscard().then(ok => ok && closeDocument()); return; }
  if (mod && (k === "+" || k === "=")) { e.preventDefault(); setThumb(settings.thumb + 30); return; }
  if (mod && k === "-") { e.preventDefault(); setThumb(settings.thumb - 30); return; }
  if (isPageView() && editor.hasSel() && editor.key(e)) { e.preventDefault(); return; }
  if ((e.key === "Delete" || e.key === "Backspace") && isPageView() && editor.hasSel()) { e.preventDefault(); editor.deleteSel(); return; }
  if (e.key === "Delete" || e.key === "Backspace") { if (selected.size) { e.preventDefault(); deletePages([...selected]); } return; }
  if (k === "r" && !mod) { e.preventDefault(); rotateSel(e.shiftKey ? -90 : 90); return; }
  if (e.key === "Escape") { selected.clear(); updateSel(); return; }
  if (e.key === " " && selected.size === 1 && !isPageView()) { e.preventDefault(); preview([...selected][0]); return; }
  if (isPageView() && ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End"].includes(e.key)) {
    e.preventDefault();
    const n = pages.length, i = Math.max(0, pages.findIndex(p => p.key === curKey));
    const j = e.key === "Home" ? 0 : e.key === "End" ? n - 1 : Math.min(n - 1, Math.max(0, i + (["ArrowLeft", "ArrowUp", "PageUp"].includes(e.key) ? -1 : 1)));
    if (e.shiftKey) { clickCard(pages[j].key, { shiftKey: true }); cards.get(pages[j].key)?.scrollIntoView({ block: "nearest" }); }
    else setCur(pages[j].key);
    return;
  }
  if (["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) {
    e.preventDefault();
    let i = anchorKey ? pages.findIndex(p => p.key === anchorKey) : -1;
    i = e.key === "Home" ? 0 : e.key === "End" ? pages.length - 1 : Math.min(pages.length - 1, Math.max(0, i + (e.key === "ArrowLeft" ? -1 : 1)));
    if (e.shiftKey) clickCard(pages[i].key, { shiftKey: true });
    else selectOnly(pages[i].key);
    anchorKey = pages[i].key;
    cards.get(pages[i].key)?.scrollIntoView({ block: "nearest" });
  }
});

// ───────── program-gospodarz ─────────
host.on("info", m => {
  hostInfo = { ...hostInfo, ...m };
  body.classList.toggle("store", !!m.store);
  body.classList.toggle("reader", !!m.reader || m.platform === "windows");
  if (m.recent) { hostInfo.recent = m.recent; renderRecent(); }
});
let updState = null;
function checkUpdate() {
  toast(t("updChecking"), 2000);
  host.send({ cmd: "checkUpdate" });
}
host.on("upToDate", m => toast(m.store ? t("upToDateStore") : t("upToDate", { v: m.version }), 4000));
host.on("updateFailed", () => toast(t("updFailed"), 5000));
host.on("update", m => {
  if (!m.manual && localStorage.getItem("paker.skipVersion") === m.version) return;
  updState = m;
  const dlg = $("dlgUpdate");
  $("updTitle").textContent = t("updateTitle", { v: m.version });
  $("updText").textContent = t("updateText", { c: m.current || hostInfo.version });
  $("updNotes").textContent = m.notes || "";
  $("updProgress").hidden = true;
  $("updSkip").hidden = !!m.manual;
  $("updLater").hidden = false;
  $("updLater").textContent = t("later");
  $("updGo").hidden = false;
  $("updGo").textContent = m.canInstall ? t("updateNow") : t("download");
  dlg.returnValue = "";
  if (!dlg.open) dlg.showModal();
});
$("dlgUpdate").addEventListener("cancel", e => { if (!$("updProgress").hidden) e.preventDefault(); });
$("updGo").addEventListener("click", async e => {
  e.preventDefault();
  const m = updState;
  if (!m) return;
  if (!m.canInstall) { openLink(m.url); $("dlgUpdate").close(); return; }
  if (host.kind !== "android" && !(await confirmDiscard())) return;
  $("updProgress").hidden = false;
  setUpdProgress(0);
  $("updGo").hidden = true;
  $("updSkip").hidden = true;
  $("updLater").textContent = t("updCancel");
  host.send({ cmd: "updateInstall" });
});
$("updLater").addEventListener("click", () => { if (!$("updProgress").hidden) host.send({ cmd: "updateCancel" }); });
$("updSkip").addEventListener("click", () => { if (updState) localStorage.setItem("paker.skipVersion", updState.version); });
function setUpdProgress(p) {
  $("updProgress").querySelector("i").style.width = p + "%";
  $("updProgress").querySelector("span").textContent = p >= 100 ? t("updInstalling") : t("updDownloading", { p });
}
host.on("updateProgress", m => setUpdProgress(m.percent));
host.on("updateError", m => { $("dlgUpdate").close(); toast(t("updError", { e: m.message }), 6000); });
host.on("updateCancelled", () => { $("dlgUpdate").close(); });
host.on("updateHandedOff", () => { $("dlgUpdate").close(); toast(t("updHanded"), 6000); });
host.on("updateNeedsPermission", () => { $("dlgUpdate").close(); toast(t("updPermission"), 8000); });
host.on("recent", m => { hostInfo.recent = m.recent || []; renderRecent(); });

// pliki od programu przychodzą pojedynczo – zbieramy je w jedną paczkę
let incoming = null, restoring = false;
/* Aktualizacja otwartego programu (Wznowienie.cs): oddaj dokument ze zmianami (null = teraz nie można zamknąć) i otwórz go ponownie po uruchomieniu. */
async function keepWork() {
  if (document.activeElement?.isContentEditable) document.activeElement.blur(); // kończy pisanie w polu tekstowym
  if (saving || redacting || busyDepth || restoring || editor.editing() || recoveryRunning || document.querySelector("dialog[open]")) return null;
  if (!pages.length) return { docs: [] };
  const d = { name: doc.name, path: doc.path, dirty, page: Math.max(0, curIndex()), recoveryId: doc.recoveryId, recoveryStored: !!doc.recoveryStored, recovered: !!doc.recovered };
  if (dirty || !doc.path) {
    saving = true; busy(true);
    try { d.blob = await host.sendBlob(await finalBytes()); } finally { saving = false; busy(false); }
  }
  return { docs: [d], active: 0 };
}
host.on("wznowZapisz", async () => {
  let state = null;
  try { state = await keepWork(); } catch (e) { console.error(e); }
  host.send({ cmd: "wznowStan", state });
});
host.on("wznow", async m => {
  const d = m.docs[0];
  restoring = true;
  try {
    if (d.url) {
      const res = await fetch(d.url);
      if (!res.ok) throw new Error(res.status);
      await openFilesInner([{ name: d.name, path: d.path, data: new Uint8Array(await res.arrayBuffer()) }]);
      if (!pages.length) return; // np. bez hasła: kopia czeka na następne uruchomienie
      Object.assign(doc, { recoveryId: d.recoveryId || doc.recoveryId, recoveryStored: d.recoveryStored, recovered: d.recovered });
      if (d.dirty) setDirty(true);
      if (pages[d.page]) { selectOnly(pages[d.page].key); setCur(pages[d.page].key); }
    } else toast(t("openFailed", { n: d.name }), 5000);
    host.send({ cmd: "wznowGotowe", n: m.n, doc: 0 });
  } catch (e) { console.error(e); toast(t("openFailed", { n: d.name }), 5000); }
  finally { restoring = false; body.classList.remove("starting"); }
});
host.on("load", async m => {
  let data = m.data;
  if (!data && m.url) {
    try {
      const res = await fetch(m.url);
      if (!res.ok) throw new Error(res.status);
      data = new Uint8Array(await res.arrayBuffer());
    } catch (e) { console.error(e); toast(t("openFailed", { n: m.name }), 5000); return; }
  }
  const f = { name: m.name, path: m.path || "", data };
  const add = !!m.add;
  if (add && pickWait) { pickWait(f); pickWait = null; pickEnd = Date.now() + 3000; return; }
  if (add && Date.now() < pickEnd) return; // zaznaczono kilka plików, a potrzebny jest jeden
  if (!incoming || incoming.add !== add) {
    incoming = { add, files: [] };
    setTimeout(() => { const b = incoming; incoming = null; openFiles(b.files, { add: b.add }); }, 150);
  }
  incoming.files.push(f);
});
host.on("requestClose", async () => {
  if (await confirmDiscard()) host.send({ cmd: "closeConfirmed" });
});

const RECENT_SHOWN = 3;   // standard Paker: domyślnie 3 pozycje, reszta po rozwinięciu
let recentExpanded = false;
function renderRecent() {
  const list = (hostInfo.recent || []).slice(0, 6);
  $("recentWrap").hidden = !list.length;
  const ul = $("recentList");
  ul.textContent = "";
  const more = $("recentMore");
  more.hidden = list.length <= RECENT_SHOWN;
  if (list.length <= RECENT_SHOWN) recentExpanded = false;
  more.dataset.l = recentExpanded ? "showLess" : "showMore";
  more.textContent = t(more.dataset.l);
  more.onclick = () => { recentExpanded = !recentExpanded; renderRecent(); };
  for (const r of (recentExpanded ? list : list.slice(0, RECENT_SHOWN))) {
    const li = document.createElement("li");
    li.innerHTML = `<button class="open"><span class="pdfbadge">PDF</span><span style="min-width:0"><span class="nm"></span><span class="pt"></span></span></button><button class="rm"><svg><use href="#i-close"/></svg></button>`;
    li.querySelector(".nm").textContent = r.name;
    li.querySelector(".pt").textContent = /^content:/.test(r.path) ? "" : r.path; // adres techniczny Androida nic nie mówi
    li.querySelector(".open").onclick = () => host.send({ cmd: "openRecent", path: r.path });
    li.querySelector(".rm").onclick = () => host.send({ cmd: "removeRecent", path: r.path });
    ul.append(li);
  }
}

// przeglądarka bez programu (podgląd/testy): ?file=adres.pdf
if (!host.connected) {
  const f = new URLSearchParams(location.search).get("file");
  if (f) fetch(f).then(r => r.arrayBuffer()).then(b => openFiles([{ name: decodeURIComponent(f.split("/").pop()), data: new Uint8Array(b) }]));
}
window.addEventListener("beforeunload", e => { if (dirty && !host.connected) { e.preventDefault(); e.returnValue = ""; } });

updateTitle();
render();
host.send({ cmd: "settings", lang: getLang() });
host.send({ cmd: "ready", autoUpdate: settings.autoUpdate });

// do testów automatycznych
window.__editor = {
  openFiles, save, finalBytes, doAction, selectAll, undo, redo, deletePages, preview, exportImages,
  get pages() { return pages; }, get selected() { return selected; }, get dirty() { return dirty; },
  get outPassword() { return outPassword; }, sources, ops,
};

// ── powiększanie widoku strony ──
$("zoomIn").onclick = () => setZoom(bigZoom * 1.25);
$("zoomOut").onclick = () => setZoom(bigZoom / 1.25);
$("zoomFit").onclick = () => setZoom(1);
$("bigBox").addEventListener("wheel", e => {
  if (e.ctrlKey || e.metaKey) { e.preventDefault(); setZoom(bigZoom * (e.deltaY < 0 ? 1.12 : 1 / 1.12)); return; }
  // przewijanie za koniec strony przechodzi na następną (i za początek – na poprzednią)
  const box = $("bigBox"), now = Date.now();
  if (now - flipAt < 450 || Math.abs(e.deltaY) < 2) return;
  const atBottom = box.scrollTop + box.clientHeight >= box.scrollHeight - 2, atTop = box.scrollTop <= 1;
  if (e.deltaY > 0 && atBottom && curIndex() < pages.length - 1) { flipAt = now; e.preventDefault(); goPage(1); box.scrollTop = 0; }
  else if (e.deltaY < 0 && atTop && curIndex() > 0) { flipAt = now; e.preventDefault(); pendingBottom = true; goPage(-1); }
}, { passive: false });
function afterFit() { if (pendingBottom) { pendingBottom = false; const box = $("bigBox"); box.scrollTop = box.scrollHeight; } }
addEventListener("keydown", e => {
  if (!isPageView() || !(e.ctrlKey || e.metaKey) || e.target.closest?.("input, textarea, select, [contenteditable=true], [contenteditable=plaintext-only]")) return;
  if (e.key === "+" || e.key === "=") { e.preventDefault(); setZoom(bigZoom * 1.25); }
  else if (e.key === "-") { e.preventDefault(); setZoom(bigZoom / 1.25); }
  else if (e.key === "0") { e.preventDefault(); setZoom(1); }
});

// ───────── położenie paska narzędzi (u góry / z prawej) ─────────
function applyBarPos() {
  const right = settings.barPos === "right";
  body.classList.toggle("vbar", right);
  const b = $("btnBarPos");
  b.dataset.t = right ? "barToTop" : "barToRight";
  b.title = t(b.dataset.t);
  b.setAttribute("aria-label", b.title);
  b.querySelector("use").setAttribute("href", right ? "#i-dock-top" : "#i-dock-right");
  dispatchEvent(new Event("resize"));
}
function setBarPos(pos) {
  settings.barPos = pos === "right" ? "right" : "top";
  saveSettings();
  applyBarPos();
}
$("btnBarPos").onclick = () => setBarPos(settings.barPos === "right" ? "top" : "right");
$("setBarPos").onchange = e => setBarPos(e.target.value);
applyBarPos();
/* Okno programu: menu pod prawym przyciskiem (Wklej) tylko w polach tekstowych. */
if (window.external && window.external.sendMessage) window.addEventListener('contextmenu', (e) => { const t = e.target; if (!(t && t.closest && t.closest('input,textarea,[contenteditable="true"]'))) e.preventDefault(); });
