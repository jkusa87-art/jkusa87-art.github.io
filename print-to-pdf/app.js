// Print to PDF by Paker – wersja w przeglądarce.
// Zamienia zdjęcia, dokumenty Word (DOCX), pliki tekstowe, HTML i PDF w jeden plik PDF.
// Wszystko liczone na urządzeniu użytkownika (pdf-lib, fontkit, mammoth) – pliki nigdzie nie są wysyłane.
export const VERSION = '1.0.0';

const { PDFDocument, rgb } = window.PDFLib;
const $ = id => document.getElementById(id);

// ───────────────────────── teksty ─────────────────────────
const T = {
  pl: {
    tagline: 'zamienia pliki w PDF – w przeglądarce', dropTitle: 'Upuść tutaj pliki',
    dropText: 'Zdjęcia, dokumenty i pliki PDF – zrobię z nich jeden PDF', pick: 'Wybierz pliki',
    filesTitle: 'Pliki do PDF', addMore: '+ Dodaj pliki', orderHint: 'Strony powstaną w tej kolejności. Strzałkami zmienisz kolejność.',
    pageSize: 'Rozmiar strony', sizeA4: 'A4', sizeLetter: 'Letter (USA)', sizeFit: 'Jak zdjęcie (bez marginesów)',
    orient: 'Orientacja', orientAuto: 'Automatycznie', orientPortrait: 'Pionowo', orientLandscape: 'Poziomo',
    margins: 'Marginesy', marginNormal: 'Normalne', marginSmall: 'Małe', marginNone: 'Brak', fileName: 'Nazwa pliku',
    make: 'Utwórz PDF', clear: 'Wyczyść listę',
    privacy: 'Wszystko dzieje się na Twoim urządzeniu – pliki nie są nigdzie wysyłane. Po pierwszym otwarciu działa też bez internetu.',
    fullVersion: 'Pełna wersja – wirtualna drukarka PDF dla każdego programu w Windows:',
    free: 'Darmowy dla wszystkich – także firm, szkół i urzędów.', dropOverlay: 'Upuść pliki, aby dodać je do PDF',
    up: 'W górę', down: 'W dół', remove: 'Usuń',
    kPdf: 'PDF', kImage: 'Zdjęcie / obraz', kDocx: 'Dokument Word', kText: 'Plik tekstowy', kHtml: 'Strona HTML',
    unsupported: 'Tego formatu nie da się zamienić w przeglądarce – pominięty',
    unsupportedOffice: 'Excel, PowerPoint, starsze .doc i ODT – użyj programu Print to PDF by Paker (drukuj do PDF z Office) – pominięty',
    working: 'Tworzę PDF… {i} z {n}: {f}', done: 'Gotowe: {f} ({p} str.) – plik został pobrany.',
    nothing: 'Żaden plik nie nadaje się do PDF.', failedFile: 'Nie udało się dodać pliku {f}: {e}',
    encrypted: 'PDF chroniony hasłem – pominięty', combined: 'Polaczone',
  },
  en: {
    tagline: 'turns files into PDF – in your browser', dropTitle: 'Drop files here',
    dropText: 'Photos, documents and PDF files – I will make one PDF out of them', pick: 'Choose files',
    filesTitle: 'Files for the PDF', addMore: '+ Add files', orderHint: 'Pages are created in this order. Use the arrows to reorder.',
    pageSize: 'Page size', sizeA4: 'A4', sizeLetter: 'Letter (US)', sizeFit: 'Same as image (no margins)',
    orient: 'Orientation', orientAuto: 'Automatic', orientPortrait: 'Portrait', orientLandscape: 'Landscape',
    margins: 'Margins', marginNormal: 'Normal', marginSmall: 'Small', marginNone: 'None', fileName: 'File name',
    make: 'Create PDF', clear: 'Clear list',
    privacy: 'Everything happens on your device – files are never uploaded. Works offline after the first visit.',
    fullVersion: 'Full version – a virtual PDF printer for every Windows program:',
    free: 'Free for everyone – including companies, schools and public offices.', dropOverlay: 'Drop files to add them to the PDF',
    up: 'Up', down: 'Down', remove: 'Remove',
    kPdf: 'PDF', kImage: 'Photo / image', kDocx: 'Word document', kText: 'Text file', kHtml: 'HTML page',
    unsupported: 'This format cannot be converted in the browser – skipped',
    unsupportedOffice: 'Excel, PowerPoint, old .doc and ODT – use the Print to PDF by Paker program (print to PDF from Office) – skipped',
    working: 'Creating PDF… {i} of {n}: {f}', done: 'Done: {f} ({p} pages) – the file has been downloaded.',
    nothing: 'None of the files can be turned into a PDF.', failedFile: 'Could not add {f}: {e}',
    encrypted: 'Password-protected PDF – skipped', combined: 'Combined',
  },
};
let lang = (() => { try { return localStorage.getItem('lang'); } catch { return null; } })()
  || ((navigator.language || '').toLowerCase().startsWith('pl') ? 'pl' : 'en');
const t = (k, v = {}) => (T[lang][k] || T.pl[k] || k).replace(/\{(\w+)\}/g, (_, n) => v[n] ?? '');
function applyLang() {
  document.documentElement.lang = lang;
  document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
  $('langBtn').textContent = lang === 'pl' ? 'EN' : 'PL';
  render();
}
$('langBtn').onclick = () => { lang = lang === 'pl' ? 'en' : 'pl'; try { localStorage.setItem('lang', lang); } catch {} applyLang(); };
$('ver').textContent = VERSION;

// ───────────────────────── rozpoznanie plików ─────────────────────────
const IMG = /\.(jpe?g|png|webp|gif|bmp|avif|svg|ico|jfif)$/i;
const TEXT = /\.(txt|text|md|markdown|csv|tsv|log|json|xml|ini|cfg|conf|ya?ml|js|ts|css|py|java|c|cpp|h|cs|sql|sh|bat|ps1)$/i;
const OFFICE = /\.(xlsx?|pptx?|doc|odt|ods|odp|rtf|pages|numbers|key)$/i;
function kindOf(f) {
  const n = f.name, ty = f.type || '';
  if (/\.pdf$/i.test(n) || ty === 'application/pdf') return 'pdf';
  if (/\.docx$/i.test(n)) return 'docx';
  if (/\.html?$/i.test(n) || ty === 'text/html') return 'html';
  if (IMG.test(n) || ty.startsWith('image/')) return 'image';
  if (TEXT.test(n) || ty.startsWith('text/')) return 'text';
  if (OFFICE.test(n)) return 'office';
  return 'other';
}
const KIND_LABEL = { pdf: 'kPdf', image: 'kImage', docx: 'kDocx', text: 'kText', html: 'kHtml' };

// ───────────────────────── lista plików ─────────────────────────
let items = []; // {file, kind, url?}
const fmtSize = b => b < 1024 ? b + ' B' : b < 1048576 ? (b / 1024).toFixed(0) + ' KB' : (b / 1048576).toFixed(1) + ' MB';

function addFiles(files) {
  for (const f of files) {
    const kind = kindOf(f);
    items.push({ file: f, kind, url: kind === 'image' ? URL.createObjectURL(f) : null });
  }
  if (!$('optName').value && items.length) {
    const base = items.length === 1 ? items[0].file.name.replace(/\.[^.]+$/, '') : t('combined');
    $('optName').value = base + '.pdf';
  }
  $('status').textContent = '';
  render();
}
function render() {
  $('work').hidden = items.length === 0;
  $('drop').hidden = items.length > 0;
  const ol = $('list');
  ol.textContent = '';
  items.forEach((it, i) => {
    const li = document.createElement('li');
    const ok = KIND_LABEL[it.kind];
    if (!ok) li.className = 'err';
    const th = it.url ? Object.assign(document.createElement('img'), { src: it.url, alt: '' })
                      : Object.assign(document.createElement('div'), { textContent: (it.file.name.split('.').pop() || '?').slice(0, 4).toUpperCase() });
    th.className = 'thumb';
    const info = ok ? `${t(ok)} · ${fmtSize(it.file.size)}` : t(it.kind === 'office' ? 'unsupportedOffice' : 'unsupported');
    li.innerHTML = `<span class="num">${i + 1}.</span>`;
    li.append(th);
    const meta = document.createElement('div'); meta.className = 'meta';
    meta.innerHTML = '<div class="name"></div><div class="info"></div>';
    meta.querySelector('.name').textContent = it.file.name;
    meta.querySelector('.info').textContent = info;
    li.append(meta);
    const btns = document.createElement('div'); btns.className = 'btns';
    const mk = (txt, title, fn, dis) => { const b = document.createElement('button'); b.textContent = txt; b.title = title; b.setAttribute('aria-label', title); b.disabled = !!dis; b.onclick = fn; btns.append(b); };
    mk('↑', t('up'), () => { [items[i - 1], items[i]] = [items[i], items[i - 1]]; render(); }, i === 0);
    mk('↓', t('down'), () => { [items[i + 1], items[i]] = [items[i], items[i + 1]]; render(); }, i === items.length - 1);
    mk('✕', t('remove'), () => { if (it.url) URL.revokeObjectURL(it.url); items.splice(i, 1); if (!items.length) $('optName').value = ''; render(); });
    li.append(btns);
    ol.append(li);
  });
}

$('pickBtn').onclick = () => $('fileInput').click();
$('addBtn').onclick = () => $('fileInput').click();
$('fileInput').onchange = e => { addFiles([...e.target.files]); e.target.value = ''; };
$('clearBtn').onclick = () => { items.forEach(it => it.url && URL.revokeObjectURL(it.url)); items = []; $('optName').value = ''; $('status').textContent = ''; render(); };
$('drop').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('fileInput').click(); } });

let dragDepth = 0;
const hasFiles = e => [...(e.dataTransfer?.types || [])].includes('Files');
window.addEventListener('dragenter', e => { if (!hasFiles(e)) return; e.preventDefault(); dragDepth++; $('dropOverlay').hidden = false; });
window.addEventListener('dragover', e => { if (hasFiles(e)) e.preventDefault(); });
window.addEventListener('dragleave', () => { if (--dragDepth <= 0) { dragDepth = 0; $('dropOverlay').hidden = true; } });
window.addEventListener('drop', e => {
  dragDepth = 0; $('dropOverlay').hidden = true;
  if (!hasFiles(e)) return;
  e.preventDefault();
  addFiles([...e.dataTransfer.files]);
});
// wklejanie zdjęć ze schowka (Ctrl+V)
window.addEventListener('paste', e => {
  const fs = [...(e.clipboardData?.files || [])];
  if (fs.length) addFiles(fs);
});

// ───────────────────────── składanie PDF ─────────────────────────
const SIZES = { a4: [595.28, 841.89], letter: [612, 792] };
const MARGINS = { normal: 50, small: 24, none: 0 };
let fontCache = null;
async function fonts(doc) {
  if (!fontCache) {
    const get = f => fetch('lib/' + f).then(r => r.arrayBuffer());
    fontCache = await Promise.all(['DejaVuSans.ttf', 'DejaVuSans-Bold.ttf', 'DejaVuSansMono.ttf'].map(get));
  }
  doc.registerFontkit(window.fontkit);
  const [reg, bold, mono] = await Promise.all(fontCache.map(b => doc.embedFont(b, { subset: true })));
  return { reg, bold, mono };
}

function pageDims(opts, wide) {
  let [w, h] = SIZES[opts.size] || SIZES.a4;
  const land = opts.orient === 'landscape' || (opts.orient === 'auto' && wide);
  return land ? [h, w] : [w, h];
}

// Obraz → bajty PNG/JPEG do pdf-lib (z obrotem wg EXIF, każdy format, który zna przeglądarka)
async function imageBytes(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => rej(new Error('image')); im.src = url; });
    let w = img.naturalWidth || 1200, h = img.naturalHeight || 900;
    if (/\.svg$/i.test(file.name) || file.type === 'image/svg+xml') { const k = 2000 / Math.max(w, h); w *= k; h *= k; }
    const MAX = 4096, k = Math.min(1, MAX / Math.max(w, h));
    w = Math.max(1, Math.round(w * k)); h = Math.max(1, Math.round(h * k));
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d');
    const photo = /\.(jpe?g|jfif|avif|heic)$/i.test(file.name) || /jpeg|avif|heic/.test(file.type);
    if (photo) { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); }
    g.drawImage(img, 0, 0, w, h);
    const type = photo ? 'image/jpeg' : 'image/png';
    const blob = await new Promise(r => c.toBlob(r, type, 0.92));
    return { bytes: new Uint8Array(await blob.arrayBuffer()), jpeg: photo, w, h };
  } finally { URL.revokeObjectURL(url); }
}

async function addImage(doc, file, opts) {
  const im = await imageBytes(file);
  const emb = im.jpeg ? await doc.embedJpg(im.bytes) : await doc.embedPng(im.bytes);
  if (opts.size === 'fit') {
    const k = 0.75; // 96 dpi → punkty
    const p = doc.addPage([im.w * k, im.h * k]);
    p.drawImage(emb, { x: 0, y: 0, width: im.w * k, height: im.h * k });
    return;
  }
  const [W, H] = pageDims(opts, im.w > im.h);
  const m = MARGINS[opts.margin];
  const s = Math.min((W - 2 * m) / im.w, (H - 2 * m) / im.h, 2);
  const p = doc.addPage([W, H]);
  p.drawImage(emb, { x: (W - im.w * s) / 2, y: (H - im.h * s) / 2, width: im.w * s, height: im.h * s });
}

async function addPdf(doc, file) {
  let src;
  try { src = await PDFDocument.load(await file.arrayBuffer()); }
  catch (e) { if (/encrypt/i.test(String(e))) throw new Error(t('encrypted')); throw e; }
  const pages = await doc.copyPages(src, src.getPageIndices());
  pages.forEach(p => doc.addPage(p));
}

// Prosty skład tekstu: akapity, nagłówki, listy, obrazy – z zawijaniem wierszy
class Writer {
  constructor(doc, f, opts) {
    this.doc = doc; this.f = f;
    const [W, H] = pageDims({ ...opts, size: opts.size === 'fit' ? 'a4' : opts.size }, false);
    this.W = W; this.H = H; this.m = Math.max(MARGINS[opts.margin], 36);
    this.page = null;
  }
  newPage() { this.page = this.doc.addPage([this.W, this.H]); this.y = this.H - this.m; }
  ensure(h) { if (!this.page || this.y - h < this.m) this.newPage(); }
  space(h) { if (this.page) this.y -= h; }
  text(str, { font = this.f.reg, size = 11, indent = 0, gap = 4, color = rgb(0.1, 0.1, 0.12), lead = 1.35 } = {}) {
    str = String(str).replace(/\t/g, '    ').replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, '');
    const maxW = this.W - 2 * this.m - indent, lh = size * lead;
    const lines = [];
    for (const raw of str.split(/\r?\n/)) {
      if (raw === '') { lines.push(''); continue; }
      let line = '';
      for (const word of raw.split(/(\s+)/)) {
        const tryLine = line + word;
        if (font.widthOfTextAtSize(tryLine, size) <= maxW) { line = tryLine; continue; }
        if (line.trim()) lines.push(line.trimEnd());
        line = word.trimStart();
        while (font.widthOfTextAtSize(line, size) > maxW) {   // bardzo długie słowo
          let n = line.length;
          while (n > 1 && font.widthOfTextAtSize(line.slice(0, n), size) > maxW) n--;
          lines.push(line.slice(0, n)); line = line.slice(n);
        }
      }
      lines.push(line);
    }
    for (const l of lines) {
      this.ensure(lh);
      if (l) this.page.drawText(l, { x: this.m + indent, y: this.y - size, size, font, color });
      this.y -= lh;
    }
    this.y -= gap;
  }
  async image(bytes, jpeg, w, h) {
    const emb = jpeg ? await this.doc.embedJpg(bytes) : await this.doc.embedPng(bytes);
    const maxW = this.W - 2 * this.m, maxH = this.H - 2 * this.m;
    const s = Math.min(1, maxW / w, maxH / h) * 0.75 > 0 ? Math.min(0.75, maxW / w, maxH / h) : 0.75;
    this.ensure(h * s + 6);
    this.page.drawImage(emb, { x: this.m, y: this.y - h * s, width: w * s, height: h * s });
    this.y -= h * s + 8;
  }
}

async function addText(doc, file, opts, f) {
  const w = new Writer(doc, f, opts);
  w.newPage();
  const txt = await file.text();
  const mono = !/\.(md|markdown|txt|text)$/i.test(file.name) || /\.(csv|tsv|log)$/i.test(file.name);
  w.text(txt, { font: mono ? f.mono : f.reg, size: mono ? 9.5 : 11, gap: 0 });
}

const HEAD = { H1: 20, H2: 17, H3: 15, H4: 13, H5: 12, H6: 12 };
async function writeDom(w, root, f) {
  const inlineText = el => el.textContent.replace(/\s+/g, ' ').trim();
  async function block(el, depth) {
    for (const n of el.childNodes) {
      if (n.nodeType === 3) { const s = n.textContent.replace(/\s+/g, ' ').trim(); if (s) w.text(s); continue; }
      if (n.nodeType !== 1) continue;
      const tag = n.tagName;
      if (/^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE|HEAD|META|LINK)$/.test(tag)) continue;
      if (HEAD[tag]) { const s = inlineText(n); if (s) { w.space(6); w.text(s, { font: f.bold, size: HEAD[tag], gap: 6 }); } continue; }
      if (tag === 'IMG') { await img(n); continue; }
      if (tag === 'UL' || tag === 'OL') {
        let k = 1;
        for (const li of n.children) {
          if (li.tagName !== 'LI') continue;
          const own = [...li.childNodes].filter(c => !(c.nodeType === 1 && /^(UL|OL)$/.test(c.tagName))).map(c => c.textContent).join(' ').replace(/\s+/g, ' ').trim();
          w.text((tag === 'OL' ? k++ + '. ' : '• ') + own, { indent: 14 + depth * 16, gap: 2 });
          for (const sub of li.children) if (/^(UL|OL)$/.test(sub.tagName)) await block({ childNodes: [sub] }, depth + 1);
        }
        w.space(4); continue;
      }
      if (tag === 'TABLE') {
        for (const tr of n.querySelectorAll('tr')) {
          const cells = [...tr.children].map(c => c.textContent.replace(/\s+/g, ' ').trim());
          w.text(cells.join('   |   '), { size: 10, gap: 2 });
        }
        w.space(6); continue;
      }
      if (tag === 'BR') { w.space(6); continue; }
      if (tag === 'HR') { w.space(8); continue; }
      if (/^(P|LI|PRE|BLOCKQUOTE|DT|DD|FIGCAPTION|CAPTION|ADDRESS)$/.test(tag)) {
        for (const im of n.querySelectorAll('img')) await img(im);
        const s = tag === 'PRE' ? n.textContent : inlineText(n);
        const allBold = n.children.length && [...n.children].every(c => /^(STRONG|B)$/.test(c.tagName)) && inlineText(n) === [...n.children].map(c => c.textContent).join('').replace(/\s+/g, ' ').trim();
        if (s) w.text(s, { font: tag === 'PRE' ? f.mono : allBold ? f.bold : f.reg, size: tag === 'PRE' ? 9.5 : 11, indent: tag === 'BLOCKQUOTE' ? 18 : 0, gap: 6 });
        else w.space(6);
        continue;
      }
      await block(n, depth); // DIV, SECTION, SPAN, A itd.
    }
  }
  async function img(el) {
    const src = el.getAttribute('src') || '';
    if (!src.startsWith('data:image/')) return;
    try {
      const blob = await (await fetch(src)).blob();
      const file = new File([blob], /jpeg|jpg/.test(blob.type) ? 'a.jpg' : 'a.png', { type: blob.type });
      const im = await imageBytes(file);
      await w.image(im.bytes, im.jpeg, im.w, im.h);
    } catch {}
  }
  await block(root, 0);
}

let mammothP = null;
function loadMammoth() {
  return mammothP ||= new Promise((res, rej) => {
    const s = document.createElement('script'); s.src = 'lib/mammoth.browser.min.js';
    s.onload = () => res(window.mammoth); s.onerror = () => rej(new Error('mammoth')); document.head.append(s);
  });
}
async function addDocx(doc, file, opts, f) {
  const mammoth = await loadMammoth();
  const { value } = await mammoth.convertToHtml({ arrayBuffer: await file.arrayBuffer() });
  const dom = new DOMParser().parseFromString(`<body>${value}</body>`, 'text/html');
  const w = new Writer(doc, f, opts); w.newPage();
  await writeDom(w, dom.body, f);
}
async function addHtml(doc, file, opts, f) {
  const dom = new DOMParser().parseFromString(await file.text(), 'text/html');
  const w = new Writer(doc, f, opts); w.newPage();
  const title = dom.querySelector('title')?.textContent.trim();
  if (title && !dom.querySelector('h1')) w.text(title, { font: f.bold, size: 18, gap: 8 });
  await writeDom(w, dom.body, f);
}

async function make() {
  const usable = items.filter(it => KIND_LABEL[it.kind]);
  const st = $('status');
  st.className = 'status';
  if (!usable.length) { st.textContent = t('nothing'); st.className = 'status err'; return; }
  const opts = { size: $('optSize').value, orient: $('optOrient').value, margin: $('optMargin').value };
  $('makeBtn').disabled = true;
  const doc = await PDFDocument.create();
  doc.setProducer('Print to PDF by Paker (web)'); doc.setCreator('Print to PDF by Paker');
  let f = null; const errors = [];
  try {
    for (let i = 0; i < usable.length; i++) {
      const it = usable[i];
      st.textContent = t('working', { i: i + 1, n: usable.length, f: it.file.name });
      await new Promise(r => setTimeout(r, 0));
      try {
        if (it.kind === 'pdf') await addPdf(doc, it.file);
        else if (it.kind === 'image') await addImage(doc, it.file, opts);
        else {
          f ||= await fonts(doc);
          if (it.kind === 'docx') await addDocx(doc, it.file, opts, f);
          else if (it.kind === 'html') await addHtml(doc, it.file, opts, f);
          else await addText(doc, it.file, opts, f);
        }
      } catch (e) { console.error(e); errors.push(t('failedFile', { f: it.file.name, e: e.message || e })); }
    }
    if (!doc.getPageCount()) throw new Error(errors.join(' ') || t('nothing'));
    const bytes = await doc.save();
    let name = ($('optName').value || t('combined') + '.pdf').trim().replace(/[\\/:*?"<>|]+/g, '_');
    if (!/\.pdf$/i.test(name)) name += '.pdf';
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
    a.download = name; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    st.textContent = t('done', { f: name, p: doc.getPageCount() }) + (errors.length ? ' ' + errors.join(' ') : '');
    if (errors.length) st.className = 'status err';
  } catch (e) {
    st.textContent = String(e.message || e); st.className = 'status err';
  } finally { $('makeBtn').disabled = false; }
}
$('makeBtn').onclick = make;

// ───────────────────────── aplikacja ─────────────────────────
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
if ('launchQueue' in window) {
  window.launchQueue.setConsumer(async p => {
    if (!p.files?.length) return;
    addFiles(await Promise.all(p.files.map(h => h.getFile())));
  });
}
// animacja logo po najechaniu
{
  const logo = document.querySelector('img.logo[data-anim]');
  const still = logo.getAttribute('src'), anim = logo.dataset.anim;
  new Image().src = anim;
  const host = logo.closest('.top');
  host.addEventListener('mouseenter', () => { logo.src = anim + '?t=' + Date.now(); });
  host.addEventListener('mouseleave', () => { logo.src = still; });
  logo.addEventListener('touchstart', () => { logo.src = anim + '?t=' + Date.now(); }, { passive: true });
}
applyLang();
window.__print = { addFiles, make, get items() { return items; } };
