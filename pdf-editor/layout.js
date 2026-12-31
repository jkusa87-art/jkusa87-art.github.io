// PDF Editor by Paker – układ strony na potrzeby Worda: akapity, listy, kolumny, tabele, obrazy, nagłówki i stopki stron.
// Dostaje strony z pageread.js, oddaje prosty opis dokumentu, który docx.js zapisuje do pliku.
import { toWords } from "./pageread.js";

const BULLET = /^[•▪◦●○■□➢✓❖◻‣⁃·–—-]$/u;
const NUMBER = /^(\d{1,3}|[a-z])([.)])$/;
const med = a => { const s = [...a].sort((x, y) => x - y); return s.length ? s[s.length >> 1] : 0; };
const inside = (b, x, y, d = 0) => x >= b[0] - d && x <= b[2] + d && y >= b[1] - d && y <= b[3] + d;
const joinBox = (a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])];
const area = b => Math.max(0, b[2] - b[0]) * Math.max(0, b[3] - b[1]);
const touch = (a, b, d) => a[0] <= b[2] + d && b[0] <= a[2] + d && a[1] <= b[3] + d && b[1] <= a[3] + d;
const wordBox = w => [w.x0, w.y - 0.8 * w.size, w.x1, w.y + 0.22 * w.size];

const SCALE = new Map(); // czcionka z pliku → szerokość liter w % względem zastępczej

/** Nazwa czcionki do Worda i jej naturalna wysokość wiersza. */
const FONTS = [
  [/^(arial|helvetica|liberationsans|arimo|nimbussans)(?!narrow)/, "Arial", 1.15, "swiss"], [/^(timesnewroman|times|liberationserif|tinos|nimbusroman|nimbusromno)/, "Times New Roman", 1.15, "roman"],
  [/^(couriernew|courier|liberationmono|cousine|nimbusmon)/, "Courier New", 1.133, "modern"], [/^(calibri|carlito)/, "Calibri", 1.22, "swiss"], [/^(cambria|caladea)/, "Cambria", 1.172, "roman"],
  [/^segoeui/, "Segoe UI", 1.33, "swiss"], [/^verdana/, "Verdana", 1.215, "swiss"], [/^tahoma/, "Tahoma", 1.207, "swiss"], [/^georgia/, "Georgia", 1.136, "roman"], [/^trebuchet/, "Trebuchet MS", 1.16, "swiss"],
  [/^(palatino|bookantiqua|texgyrepagella|urwpallad)/, "Palatino Linotype", 1.35, "roman"], [/^centurygothic/, "Century Gothic", 1.23, "swiss"], [/^(candara|corbel|constantia|aptos)/, "", 1.22, "swiss"], [/^segoeprint/, "Segoe Print", 1.7, "script"],
  [/^consolas/, "Consolas", 1.17, "modern"], [/^garamond/, "Garamond", 1.125, "roman"], [/^comicsans/, "Comic Sans MS", 1.39, "script"], [/^arialnarrow/, "Arial Narrow", 1.15, "swiss"],
];
export function wordFont(font) {
  const name = font.name;
  const base = String(name || "").replace(/,.*$/, "").replace(/-(?=(bold|italic|oblique|regular|roman|medium|light|semi|black|book|thin|it\b|bd)).*$/i, "").replace(/(PSMT|PS|MT)$/, "");
  const k = base.toLowerCase().replace(/[^a-z0-9]/g, "");
  for (const [re, n, lh, kind] of FONTS) if (re.test(k)) return { name: n || k[0].toUpperCase() + k.slice(1), lh, kind };
  // czcionki, której zwykle nie ma na komputerze, nie da się wpisać do Worda: bierzemy podobną, a szerokość liter wyrównuje `scale`
  if (font.mono || /mono|code|typewriter|^cmtt/i.test(name)) return { name: "Courier New", lh: 1.133, kind: "modern", like: true };
  if (font.serif || (/serif|roman|garamond|minion|book|^cm(r|b|ti|sl|mi)|lmroman|century|melior|caslon|baskerville/i.test(name) && !/sans/i.test(name))) return { name: "Times New Roman", lh: 1.15, kind: "roman", like: true };
  return { name: "Arial", lh: 1.15, kind: "swiss", like: true };
}

// ───────── tabele z narysowanych linii ─────────
function cluster(vals, d) {
  const s = [...vals].sort((a, b) => a - b), out = [];
  for (const v of s) { const g = out[out.length - 1]; if (g && v - g.last <= d) { g.last = v; g.sum += v; g.n++; } else out.push({ last: v, sum: v, n: 1 }); }
  return out.map(g => g.sum / g.n);
}
function ruledTables(p, words) {
  const rules = [...p.rules.h.map(r => ({ h: true, r, b: [r.x0, r.y, r.x1, r.y] })), ...p.rules.v.map(r => ({ h: false, r, b: [r.x, r.y0, r.x, r.y1] }))].filter(x => x.r.c !== "#ffffff");
  if (rules.length > 6000) return [];
  // grupy linii, które się stykają
  const groups = [], left = new Set(rules);
  for (const a of rules) {
    if (!left.delete(a)) continue;
    const list = [a]; let i = 0;
    while (i < list.length) { const c = list[i++]; for (const b of left) if (touch(c.b, b.b, 2)) { left.delete(b); list.push(b); } }
    if (list.length > 2) groups.push(list);
  }
  const out = [];
  for (const g of groups) {
    const H = g.filter(x => x.h).map(x => x.r), V = g.filter(x => !x.h).map(x => x.r);
    if (H.length < 2) continue;
    const b = g.reduce((s, x) => joinBox(s, x.b), [1e9, 1e9, -1e9, -1e9]);
    let xs = cluster(V.map(r => r.x), 2), ys = cluster(H.map(r => r.y), 2);
    if (!xs.length) continue;
    if (xs[0] - b[0] > 4) xs.unshift(b[0]); if (b[2] - xs[xs.length - 1] > 4) xs.push(b[2]);
    if (ys[0] - b[1] > 4) ys.unshift(b[1]); if (b[3] - ys[ys.length - 1] > 4) ys.push(b[3]);
    if (xs.length < 2 || ys.length < 2 || xs.length > 60 || ys.length > 400) continue;
    const mine = words.filter(w => inside(b, (w.x0 + w.x1) / 2, w.y - 0.3 * w.size));
    if (!mine.length) continue;
    if (xs.length === 2 && ys.length === 2 && area(b) > 0.6 * p.w * p.h) continue; // ramka dookoła całej strony
    // wiersze tabeli bez linii między nimi: dzielimy tam, gdzie tekst w kolumnach stoi na tych samych wysokościach
    const soft = new Set();
    if (xs.length > 2) for (let r = 0; r + 1 < ys.length; r++) {
      const rows = textRows(mine.filter(w => w.y > ys[r] && w.y < ys[r + 1] + 1));
      const full = rows.filter(q => new Set(q.words.map(w => xs.findIndex((x, i) => i && (w.x0 + w.x1) / 2 < x))).size > 1);
      if (rows.length > 1 && full.length >= 0.7 * rows.length) for (let k = 1; k < rows.length; k++) soft.add((rows[k - 1].y + 0.22 * rows[k - 1].size + rows[k].y - 0.8 * rows[k].size) / 2);
    }
    ys = [...ys, ...soft].sort((a, c) => a - c);
    const nx = xs.length - 1, ny = ys.length - 1;
    const cover = (list, lo, hi) => { const s = list.map(r => [Math.max(lo, r[0]), Math.min(hi, r[1])]).filter(r => r[1] > r[0]).sort((a, c) => a[0] - c[0]); let n = 0, e = lo; for (const [a, c] of s) { if (c > e) { n += c - Math.max(a, e); e = c; } } return n / Math.max(0.1, hi - lo); };
    const hAt = (y, x0, x1) => { const l = H.filter(r => Math.abs(r.y - y) <= 2.2); return cover(l.map(r => [r.x0, r.x1]), x0, x1) >= 0.6 ? l[0] : null; };
    const vAt = (x, y0, y1) => { const l = V.filter(r => Math.abs(r.x - x) <= 2.2); return cover(l.map(r => [r.y0, r.y1]), y0, y1) >= 0.6 ? l[0] : null; };
    const wallV = (c, r) => !!vAt(xs[c], ys[r], ys[r + 1]), wallH = (r, c) => soft.has(ys[r]) || !!hAt(ys[r], xs[c], xs[c + 1]);
    const used = Array.from({ length: ny }, () => Array(nx).fill(false)), cells = [];
    for (let r = 0; r < ny; r++) for (let c = 0; c < nx; c++) {
      if (used[r][c]) continue;
      let cs = 1, rs = 1;
      while (c + cs < nx && !used[r][c + cs] && !wallV(c + cs, r)) cs++;
      grow: while (r + rs < ny) { for (let k = c; k < c + cs; k++) if (used[r + rs][k] || wallH(r + rs, k) || (k > c && wallV(k, r + rs))) break grow; rs++; }
      for (let i = r; i < r + rs; i++) for (let k = c; k < c + cs; k++) used[i][k] = true;
      const cb = [xs[c], ys[r], xs[c + cs], ys[r + rs]];
      cells.push({ r, c, rs, cs, b: cb, words: [], borders: { top: hAt(cb[1], cb[0], cb[2]), bottom: hAt(cb[3], cb[0], cb[2]), left: vAt(cb[0], cb[1], cb[3]), right: vAt(cb[2], cb[1], cb[3]) } });
    }
    for (const w of mine) cells.find(c => inside(c.b, (w.x0 + w.x1) / 2, w.y - 0.3 * w.size, 0.5))?.words.push(w);
    const filled = cells.filter(c => c.words.length).length;
    if (cells.length > 1 && filled < Math.max(2, 0.12 * cells.length)) continue; // siatka wykresu, nie tabela
    out.push({ kind: "table", b, xs, ys, cells, taken: new Set(cells.flatMap(c => c.words)), ruled: true });
  }
  // mniejsza tabela w środku większej zostaje częścią większej
  return out.sort((a, c) => area(c.b) - area(a.b)).filter((t, i, all) => !all.slice(0, i).some(o => area(joinBox(o.b, t.b)) <= area(o.b) * 1.01));
}

/** Kolorowe ramki z tekstem → tabela z jedną komórką. */
function boxes(p, words) {
  const out = [];
  const list = p.fills.filter(f => f.c && f.c !== "#ffffff" && area(f.b) < 0.7 * p.w * p.h && f.b[2] - f.b[0] > 60).sort((a, b) => area(b.b) - area(a.b));
  for (const f of list) {
    if (out.some(o => touch(o.b, f.b, -1))) continue;
    const mine = words.filter(w => inside(f.b, (w.x0 + w.x1) / 2, w.y - 0.3 * w.size));
    if (!mine.length) continue;
    const t = mine.reduce((s, w) => joinBox(s, wordBox(w)), [1e9, 1e9, -1e9, -1e9]);
    if (f.b[3] - f.b[1] < t[3] - t[1] + 5 || t[2] > f.b[2] + 2 || t[0] < f.b[0] - 2) continue;
    out.push({ kind: "table", b: f.b, xs: [f.b[0], f.b[2]], ys: [f.b[1], f.b[3]], taken: new Set(mine), cells: [{ r: 0, c: 0, rs: 1, cs: 1, b: f.b, words: mine, borders: {} }] });
  }
  return out;
}

/** Słowa na wspólnej linii pisma. */
function textRows(words) {
  const rows = [];
  for (const w of [...words].sort((a, b) => a.y - b.y || a.x0 - b.x0)) {
    const r = rows[rows.length - 1];
    if (r && Math.abs(w.y - r.y) <= 0.3 * Math.min(w.size, r.size)) { r.words.push(w); if (w.size > r.size) r.size = w.size; } else rows.push({ y: w.y, size: w.size, words: [w] });
  }
  for (const r of rows) r.words.sort((a, b) => a.x0 - b.x0);
  return rows;
}

// ───────── wiersze ─────────
/** Słowa → kawałki wierszy rozdzielone dużym odstępem. Indeksy górne i dolne trafiają do swojego wiersza. */
function segments(words, rulesV) {
  const small = [], rows = [];
  for (const r of textRows(words)) rows.push(r);
  // indeks: mniejsze pismo tuż przy końcu słowa, trochę wyżej lub niżej
  for (const r of rows) for (const w of [...r.words]) {
    for (const o of rows) {
      if (o === r || w.size > 0.88 * o.size || Math.abs(o.y - w.y) > 0.6 * o.size) continue;
      const near = o.words.find(q => q.size === o.size && w.x0 - q.x1 > -0.3 * o.size && w.x0 - q.x1 < 0.35 * o.size);
      const lead = !near && w.y < o.y && o.words[0].x0 - w.x1 > -0.2 * o.size && o.words[0].x0 - w.x1 < 0.8 * o.size && w.size < 0.8 * o.size; // odnośnik przypisu na początku wiersza
      if (!near && !lead) continue;
      w.vert = w.y < o.y ? "superscript" : "subscript"; w.glue = !!near && w.x0 - near.x1 < 0.12 * o.size; r.words.splice(r.words.indexOf(w), 1); small.push([w, o]); break;
    }
  }
  for (const [w, o] of small) { o.words.push(w); o.words.sort((a, b) => a.x0 - b.x0); }
  const segs = [];
  for (const r of rows) {
    let s = null;
    for (const w of r.words) {
      const gap = s ? w.x0 - s.x1 : 0, size = w.vert ? r.size : Math.max(w.size, s?.size || 0);
      const wall = s && gap > 0.3 * size && rulesV.some(v => v.x > s.x1 - 1 && v.x < w.x0 + 1 && w.y - 0.3 * w.size > v.y0 && w.y - 0.3 * w.size < v.y1);
      if (s && s.words.length === 1 && (BULLET.test(s.words[0].str) || NUMBER.test(s.words[0].str)) && gap < 4.5 * size && !wall) { s.marker = true; }
      else if (!s || gap > 1.6 * size || wall) { segs.push(s = { words: [], x0: w.x0, x1: w.x1, y: r.y, size: 0 }); }
      s.words.push(w); s.x1 = Math.max(s.x1, w.x1); if (!w.vert) s.size = Math.max(s.size, w.size);
    }
  }
  for (const s of segs) { s.size ||= s.words[0].size; s.top = s.y - 0.8 * s.size; s.bot = s.y + 0.22 * s.size; if (!s.marker && s.words.length > 1 && (BULLET.test(s.words[0].str) || NUMBER.test(s.words[0].str))) s.marker = true; }
  return segs;
}

/** Wąskie prześwity między kolumnami tekstu: pionowe pasy bez liter przez co najmniej 6 kolejnych wierszy. */
function gutters(words) {
  const rows = textRows(words), out = []; if (rows.length < 6) return out;
  const L = Math.min(...words.map(w => w.x0)), R = Math.max(...words.map(w => w.x1)), open = [];
  for (let x = Math.ceil(L + 60); x < R - 60; x++) {
    let from = 0; const runs = [];
    for (let i = 0; i <= rows.length; i++) if (i === rows.length || rows[i].words.some(w => w.x0 < x + 0.5 && w.x1 > x - 0.5)) {
      if (i - from >= 6) {
        const part = rows.slice(from, i), l = part.map(r => r.words.filter(w => w.x1 <= x)).filter(a => a.length), r = part.map(q => q.words.filter(w => w.x0 >= x)).filter(a => a.length);
        const wide = a => med(a.map(q => q[q.length - 1].x1 - q[0].x0)) > 60;
        if (l.length >= 5 && r.length >= 5 && wide(l) && wide(r)) runs.push([part[0].y - part[0].size, part[part.length - 1].y + 1]);
      }
      from = i + 1;
    }
    for (const [y0, y1] of runs) { const g = open.find(q => q.x1 === x - 1 && Math.min(q.y1, y1) - Math.max(q.y0, y0) > 0.8 * Math.max(q.y1 - q.y0, y1 - y0)); if (g) { g.x1 = x; g.y0 = Math.min(g.y0, y0); g.y1 = Math.max(g.y1, y1); } else open.push({ x0: x, x1: x, y0, y1 }); }
  }
  // obok siebie bywa kilka takich pasów (nierówne końce wierszy): zostaje najwyższy
  for (const g of open.filter(q => q.x1 - q.x0 >= 3).sort((a, b) => b.y1 - b.y0 - (a.y1 - a.y0))) {
    const x = (g.x0 + g.x1) / 2;
    if (!out.some(o => Math.abs(o.x - x) < 40 && Math.min(o.y1, g.y1) - Math.max(o.y0, g.y0) > 0)) out.push({ x, y0: g.y0, y1: g.y1 });
  }
  return out;
}

// ───────── kolumny i tabele bez linii ─────────
const elRows = els => { const rows = []; for (const e of [...els].sort((a, b) => a.top - b.top || a.x0 - b.x0)) { const r = rows[rows.length - 1]; if (r && (e.top + e.bot) / 2 < r.bot && (!e.words || !r.y || Math.abs(e.y - r.y) < 0.45 * e.size || r.obj)) { r.els.push(e); r.bot = Math.max(r.bot, e.bot); if (!e.words) r.obj = true; } else rows.push({ els: [e], top: e.top, bot: e.bot, y: e.words ? e.y : 0, obj: !e.words }); } return rows; };
function freeGaps(rows, min) {
  const s = rows.flatMap(r => r.els.map(e => [e.x0, e.x1])).sort((a, b) => a[0] - b[0]), out = [];
  let e = s[0]?.[1] ?? 0;
  for (const [a, b] of s) { if (a - e >= min) out.push([e, a]); if (b > e) e = b; }
  return out;
}
/** Pierwszy odcinek strony z pionowym prześwitem: {from, to, gaps} (numery wierszy) albo null. */
function gutterRun(rows, size) {
  const min = Math.max(2.5, 0.3 * size); // kawałki wierszy są już rozdzielone, więc każdy prześwit się liczy
  for (let i = 0; i < rows.length; i++) {
    if (rows[i].els.length < 2) continue;
    let j = i + 1, gaps = freeGaps(rows.slice(i, j), min);
    if (!gaps.length) continue;
    while (j < rows.length) {
      const more = freeGaps(rows.slice(i, j + 1), min);
      if (!more.length) break;
      // dalsza część tylko wtedy, gdy stoi blisko: osobny wiersz pod tabelą albo kolejna tabela to już co innego
      const d = rows[j].top - rows[j - 1].bot, before = j - i > 1 ? rows[j - 1].top - rows[j - 2].bot : d;
      if (d > (rows[j].els.length < 2 ? 1.1 : 2.5) * size && (rows[j].els.length < 2 || d > 2 * before + size)) break;
      if (more.length < gaps.length && j - i >= 8) break; // wiersz w poprzek kolumn (np. stopka) kończy odcinek
      gaps = more; j++;
    }
    if (j - i > 1) {
      // zaczyna się wyżej, gdy jedna kolumna jest dłuższa u góry
      let from = i;
      while (from > 0 && rows[from].top - rows[from - 1].bot < 0.7 * size && freeGaps(rows.slice(from - 1, j), min).length >= gaps.length) from--;
      return { from, to: j, gaps: freeGaps(rows.slice(from, j), min) };
    }
    if (rows[i].obj) return { from: i, to: j, gaps };
  }
  return null;
}

/** Kolumny ciągłego tekstu (gazeta), a nie tabela. */
const textColumns = cols => cols.every(c => {
  const t = c.filter(e => e.words); if (t.length < 4 && !c.some(e => !e.words && e.bot - e.top > 60)) return false;
  const w = Math.max(...c.map(e => e.x1)) - Math.min(...c.map(e => e.x0));
  return w >= 90 && (t.length < 4 || (med(t.map(e => e.x1 - e.x0)) >= 0.6 * w && med(t.map(e => segText(e).length)) >= 16));
});
/** Słowa strony w kolejności czytania: kolumna po kolumnie, komórka po komórce. Do porównywania plików. */
export function readingOrder(p) {
  const { words, other } = toWords(p.chars), tables = ruledTables(p, words);
  const taken = new Set(tables.flatMap(t => [...t.taken]));
  for (const t of tables) Object.assign(t, { x0: t.b[0], x1: t.b[2], top: t.b[1], bot: t.b[3] });
  const out = [], line = list => { for (const r of textRows(list)) out.push(...r.words); };
  const put = e => { if (e.words) out.push(...e.words); else for (const c of e.cells) line(c.words); };
  const walk = (els, depth) => {
    let rows = elRows(els); const size = med(els.filter(e => e.words).map(e => e.size)) || 10;
    const plain = l => { for (const r of l) for (const e of r.els.sort((a, b) => a.x0 - b.x0)) put(e); };
    for (;;) {
      const run = depth > 2 ? null : gutterRun(rows, size); if (!run) return plain(rows);
      plain(rows.slice(0, run.from));
      const part = rows.slice(run.from, run.to), cuts = run.gaps.map(g => (g[0] + g[1]) / 2), cols = Array.from({ length: cuts.length + 1 }, () => []);
      for (const r of part) for (const e of r.els) { const m = (e.x0 + e.x1) / 2, k = cuts.findIndex(c => m < c); cols[k < 0 ? cuts.length : k].push(e); }
      if (textColumns(cols)) cols.forEach(c => walk(c, depth + 1)); else plain(part);
      rows = rows.slice(run.to);
    }
  };
  const free = words.filter(w => !taken.has(w));
  walk([...segments(free, [...p.rules.v, ...gutters(free)]), ...tables], 0);
  for (const s of turned(other)) out.push(...s.text.split(" ").filter(Boolean).map(str => ({ str, x0: Math.min(s.b[0], s.b[2]), x1: Math.max(s.b[0], s.b[2]), y: s.b[3], size: s.size, box: s.b })));
  return out;
}

// ───────── akapity ─────────
const segText = s => s.words.map(w => w.str).join(" ");
const allBold = s => s.words.every(w => w.chars[0].font.bold || w.chars[0].dbl);
/** Pogrubiony wiersz nad zwykłym to śródtytuł, nie początek akapitu. */
const sameLook = (p, s) => !(p.lines.every(allBold) && !allBold(s) && !s.words[0].chars[0].font.bold);
function paragraphs(lines, box) {
  const out = []; let p = null;
  // rozciągnięty wiersz wyjustowanego akapitu: równe, szerokie odstępy między słowami, brzegi jak w sąsiednim wierszu
  lines.forEach((l, i) => {
    if (l.els.length < 2) return;
    const ws = l.els.flatMap(e => e.words), g = ws.slice(1).map((w, k) => w.x0 - ws[k].x1), z = l.els[0].size;
    const like = [lines[i - 1], lines[i + 1]].some(q => q && Math.abs(q.y - l.y) < 2 * z && Math.abs(q.els[q.els.length - 1].x1 - ws[ws.length - 1].x1) < 2 && Math.abs(q.els[0].x0 - ws[0].x0) < 4 * z);
    if (like && Math.max(...g) < 1.35 * Math.min(...g) + 0.5 && Math.max(...g) < 9 * z) { const e = l.els[0]; l.els = [{ ...e, words: ws, x1: ws[ws.length - 1].x1 }]; }
  });
  for (const l of lines) {
    const s = l.els[0], single = l.els.length === 1;
    let join = false;
    if (p && !p.tabs && single && !s.marker) {
      const a = p.lines[p.lines.length - 1], dy = s.y - a.y, n = p.lines.length, size = Math.max(s.size, a.size);
      const lead = n > 1 ? p.lines[1].x0 : null, textX = p.lines[0].marker ? p.lines[0].words[1].x0 : null;
      const right = Math.max(p.right, box[2] - 0.02 * (box[2] - box[0])), first = s.words[0].x1 - s.words[0].x0;
      const mid = q => (q.x0 + q.x1) / 2, centered = Math.abs(mid(a) - mid(s)) < 2 && Math.abs(a.x0 - s.x0) > 2, toRight = Math.abs(a.x1 - s.x1) < 1.2 && Math.abs(a.x0 - s.x0) > 0.8 * size;
      const leftOk = lead !== null ? Math.abs(s.x0 - lead) < 0.6 * size : textX !== null ? Math.abs(s.x0 - textX) < size || Math.abs(s.x0 - a.x0) < size : Math.abs(s.x0 - a.x0) < 0.5 * size || (a.x0 - s.x0 > 0 && a.x0 - s.x0 < 5 * size);
      const full = a.x1 + 0.25 * size + first > right - 0.02 * (box[2] - box[0]) || (centered && a.x1 - a.x0 + first > 0.88 * (box[2] - box[0]));
      const pitch = n > 1 ? Math.abs(dy - p.pitch) < 0.14 * p.pitch + 0.4 : dy < 1.95 * size;
      join = Math.abs(s.size - a.size) <= 0.08 * size && dy > 0.7 * size && dy < 2.4 * size && pitch && full && (leftOk || centered || toRight) && sameLook(p, s);
    }
    if (join) { p.lines.push(s); p.pitch = (s.y - p.lines[0].y) / (p.lines.length - 1); p.right = Math.max(p.right, s.x1); }
    else out.push(p = { kind: "p", lines: single ? [s] : [], tabs: single ? null : l.els, y: s.y, size: Math.max(...l.els.map(e => e.size)), right: Math.max(...l.els.map(e => e.x1)), pitch: 0 });
  }
  return out;
}
function finishParagraph(p, box, ctx) {
  const L = p.lines, W = box[2] - box[0];
  const segs = p.tabs || L;
  p.first = segs[0].y; p.last = (p.tabs ? segs[0] : L[L.length - 1]).y;
  p.b = segs.reduce((b, s) => joinBox(b, [s.x0, s.top, s.x1, s.bot]), [1e9, 1e9, -1e9, -1e9]);
  p.align = "left"; p.indent = 0; p.hang = 0; p.stops = [];
  const parts = [];
  if (p.tabs) {
    p.indent = segs[0].x0 - box[0];
    segs.forEach((s, i) => { if (i) { const r = box[2] - s.x1 < 0.03 * W + 2; p.stops.push({ x: (r ? s.x1 : s.x0) - box[0], right: r }); parts.push({ tab: true }); } parts.push(...s.words); });
  } else {
    const xs = L.map(l => l.x0), rs = L.map(l => l.x1), n = L.length, spread = a => (a.length ? Math.max(...a) - Math.min(...a) : 0);
    const c = L.map(l => (l.x0 + l.x1) / 2), tol = 0.35 * p.size;
    if (L[0].marker) {
      const m = L[0].words[0], t = L[0].words[1], k = NUMBER.exec(m.str);
      p.list = k ? { fmt: /\d/.test(k[1]) ? "decimal" : "lowerLetter", n: /\d/.test(k[1]) ? +k[1] : k[1].charCodeAt(0) - 96, suf: k[2], str: m.str } : { fmt: "bullet", str: m.str };
      p.indent = t.x0 - box[0]; p.hang = t.x0 - m.x0; p.marker = m;
      if (n > 2 && spread(rs.slice(0, -1)) < 1.5) p.align = "both";
    } else if (n === 1) {
      const l = xs[0] - box[0], r = box[2] - rs[0];
      if (l > 2 * p.size && Math.abs(l - r) < 0.02 * W + 3) p.align = "center"; else if (r < 0.012 * W + 1.5 && l > 0.35 * W) p.align = "right"; else p.indent = l;
    } else if (spread(xs.slice(1)) < tol && (n > 2 || Math.abs(xs[0] - xs[1]) < tol || spread(c) > 2)) {
      p.indent = xs[1] - box[0]; p.hang = xs[1] - xs[0]; if (Math.abs(p.hang) < tol) p.hang = 0;
      if (spread(rs.slice(0, -1)) < 1.5 && (n > 2 || box[2] - rs[0] < 0.02 * W + 1)) p.align = "both";
    } else if (spread(c) < 3) p.align = "center"; else if (spread(rs) < tol) p.align = "right"; else p.indent = Math.min(...xs) - box[0];
    if (p.align !== "center" && p.align !== "right") p.rightIndent = Math.max(0, n > 1 ? box[2] - Math.max(...rs) : 0);
    if (p.rightIndent < 0.04 * W) p.rightIndent = 0;
    L.forEach((l, i) => {
      l.words.forEach((w, k) => {
        if (i === 0 && k === 0 && p.list) return;
        const prev = parts[parts.length - 1];
        if (k === 0 && i && prev?.str && /[\p{L}]-$/u.test(prev.str) && /^\p{Ll}/u.test(w.str)) prev.cut = true; // wyraz przeniesiony do nowego wiersza
        if (k === 0 && i && prev?.str?.endsWith("\u00ad")) prev.cut = true;
        parts.push(w);
      });
    });
  }
  // słowa → przebiegi o jednym wyglądzie
  const runs = []; let last = null;
  const add = (text, st) => { const key = JSON.stringify(st); if (last && last.key === key) last.text += text; else runs.push(last = { text, key, ...st }); };
  parts.forEach((w, i) => {
    if (w.tab) { runs.push(last = { tab: true }); return; }
    const prev = parts[i - 1], under = ctx.underline(w), link = ctx.link(w);
    const st0 = c => { const f = wordFont(c.font); return { font: f.name, scale: SCALE.get(c.font) || 0, size: Math.round((w.vert ? p.size : c.size) * 2) / 2, bold: c.font.bold || !!c.dbl, ital: c.font.ital, color: c.color || "#000000", under: under === "u", strike: under === "s", vert: w.vert || "", link: link || "" }; };
    if (prev && !prev.tab && !prev.cut && !w.glue) { if (last && !last.tab && !last.under && !last.strike && !last.link) last.text += " "; else if (last?.key === JSON.stringify(st0(w.chars[0]))) last.text += " "; else add(" ", { ...st0(w.chars[0]), under: false, strike: false, link: "" }); }
    let str = [...w.chars]; if (w.cut) str = str.slice(0, -1);
    const lead = /^(.*?)([.·…_]{5,})(.*)$/u.exec(w.str); // kropki prowadzące w spisie treści
    if (lead && /[.·…]/.test(lead[2])) {
      if (lead[1]) add(lead[1], st0(w.chars[0]));
      if (!p.stops.length || p.stops[p.stops.length - 1].x < w.x1 - box[0]) p.stops.push({ x: p.right - box[0], right: true, dots: true }); else p.stops[p.stops.length - 1].dots = true;
      if (last?.text) last.text = last.text.replace(/ $/, "");
      if (parts[i + 1]?.tab) parts[i + 1].skip = true; else runs.push(last = { tab: true });
      if (lead[3]) add(lead[3], st0(w.chars[w.chars.length - 1]));
      w.dots = true; return;
    }
    if (prev?.dots && last?.tab) { /* bez spacji po kropkach */ }
    for (const c of str) add(c.c, st0(c));
  });
  p.runs = runs.filter(r => r.tab || r.text);
  for (const r of p.runs) if (r.text) r.text = r.text.normalize("NFC");
  p.runs.forEach((r, i) => { if (r.text && p.runs[i - 1]?.tab) r.text = r.text.replace(/^ /, ""); });
  const f = wordFont((L[0] || segs[0]).words[0].chars[0].font);
  p.lh = f.lh * p.size; p.line = L.length > 1 && p.pitch ? Math.min(3, Math.max(0.75, p.pitch / p.lh)) : 1;
  const back = l => ctx.shade([l.x0, l.top, l.x1, l.bot]); // tło bywa rysowane osobno pod każdym wierszem
  p.shade = ctx.shade(p.b) || (L.length > 1 && back(L[0]) === back(L[L.length - 1]) ? back(L[0]) : null);
  p.chars = p.runs.reduce((n, r) => n + (r.text?.length || 0), 0);
  return p;
}

/** Elementy (kawałki wierszy, tabele, obrazy) w prostokącie → kolejne bloki. */
function flow(els, box, ctx, depth = 0) {
  const out = [];
  let rows = elRows(els);
  const size = med(els.filter(e => e.words).map(e => e.size)) || 10;
  const plain = list => {
    let buf = [];
    const flush = () => { if (buf.length) out.push(...paragraphs(buf, box).map(p => finishParagraph(p, box, ctx))); buf = []; };
    for (const r of list) {
      if (r.els.every(e => e.words)) { r.els.sort((a, b) => a.x0 - b.x0); buf.push(r); continue; }
      flush();
      const text = r.els.filter(e => e.words), objs = r.els.filter(e => !e.words);
      for (const o of objs) out.push(finishObject(o, box, ctx, depth));
      if (text.length) out.push(...flow(text, box, ctx, depth + 1));
    }
    flush();
  };
  for (;;) {
    const run = depth > 3 ? null : gutterRun(rows, size);
    if (!run) { plain(rows); return out; }
    plain(rows.slice(0, run.from));
    const part = rows.slice(run.from, run.to), cuts = run.gaps.map(g => (g[0] + g[1]) / 2);
    const cols = Array.from({ length: cuts.length + 1 }, () => []);
    for (const r of part) for (const e of r.els) { const m = (e.x0 + e.x1) / 2, k = cuts.findIndex(c => m < c); cols[k < 0 ? cuts.length : k].push(e); }
    const isText = textColumns(cols);
    const top = Math.min(...part.map(r => r.top)), bot = Math.max(...part.map(r => r.bot));
    if (isText && depth === 0) {
      const edges = [box[0], ...cols.slice(1).map(c => Math.min(...c.map(e => e.x0)))];
      const band = { kind: "columns", b: [box[0], top, box[2], bot], cols: cols.map((c, i) => {
        const x0 = edges[i], x1 = i + 1 < cols.length ? Math.min(edges[i + 1] - 4, Math.max(...c.map(e => e.x1), run.gaps[i][0])) : box[2];
        return { x0, x1, blocks: flow(c, [x0, top, x1, bot], ctx, 1) };
      }) };
      // te same kolumny zaraz pod spodem to ciąg dalszy, a nie nowy układ
      const p = out[out.length - 1];
      if (p?.kind === "columns" && p.cols.length === band.cols.length && p.cols.every((c, i) => Math.abs(c.x0 - band.cols[i].x0) < 8)) { p.cols.forEach((c, i) => { c.blocks.push(...band.cols[i].blocks); c.x1 = Math.max(c.x1, band.cols[i].x1); }); p.b[3] = bot; } else out.push(band);
    } else out.push(looseTable(part, cols, cuts, box, ctx, depth));
    rows = rows.slice(run.to);
  }
}
function looseTable(rows, cols, cuts, box, ctx, depth) {
  const lefts = cols.map(c => Math.min(...c.map(e => e.x0)));
  // kolumna dosunięta do prawej (kwoty): równe prawe brzegi
  const toRight = cols.map((c, i) => { const r = c.map(e => e.x1), l = c.map(e => e.x0), d = a => Math.max(...a) - Math.min(...a); return i > 0 && c.length > 1 && c.every(e => e.words) && d(r) < 1.5 && (d(l) > 3 || (i === cols.length - 1 && box[2] - r[0] < 4)); });
  const xs = [Math.min(box[0], lefts[0]), ...cuts.map((c, i) => (toRight[i + 1] ? Math.min(c, lefts[i + 1]) : Math.max(c, lefts[i + 1]))), Math.max(box[2], ...cols[cols.length - 1].map(e => e.x1))];
  const colOf = e => { const m = (e.x0 + e.x1) / 2, k = cuts.findIndex(c => m < c); return k < 0 ? cuts.length : k; };
  const multi = rows.filter(r => r.els.length > 1 && !r.obj).length;
  let bands;
  if (rows.every(r => !r.obj) && multi >= 0.6 * rows.length) {
    bands = [];
    for (const r of rows) {
      const p = bands[bands.length - 1], prev = p?.[p.length - 1];
      const rule = prev && ctx.ruleBetween(prev.bot - 2, r.top + 3, xs[0], xs[xs.length - 1]);
      // ciąg dalszy komórki z poprzedniego wiersza
      if (p && !rule && !r.els.some(e => colOf(e) === 0) && r.top - prev.bot < 0.45 * r.els[0].size && r.els.length < p[0].els.length) p.push(r); else bands.push([r]);
    }
  } else bands = [rows];
  const ys = [bands[0][0].top - 1];
  for (let i = 1; i < bands.length; i++) ys.push((Math.max(...bands[i - 1].map(r => r.bot)) + bands[i][0].top) / 2);
  ys.push(Math.max(...bands[bands.length - 1].map(r => r.bot)) + 1);
  const cells = [];
  bands.forEach((band, r) => cols.forEach((_, c) => {
    const els = band.flatMap(q => q.els).filter(e => colOf(e) === c), b = [xs[c], ys[r], xs[c + 1], ys[r + 1]];
    const X = [xs[0], xs[xs.length - 1]], top = ctx.ruleBetween(ys[r] - 4, ys[r] + 4, ...X), bottom = ctx.ruleBetween(ys[r + 1] - 4, ys[r + 1] + 4, ...X);
    cells.push({ r, c, rs: 1, cs: 1, b, els, right: toRight[c], borders: { top, bottom } });
  }));
  return finishObject({ kind: "table", b: [xs[0], ys[0], xs[xs.length - 1], ys[ys.length - 1]], xs, ys, cells }, box, ctx, depth);
}
function finishObject(o, box, ctx, depth) {
  if (o.kind !== "table") return { ...o, indent: o.b[0] - box[0], align: Math.abs((o.b[0] + o.b[2]) / 2 - (box[0] + box[2]) / 2) < 6 ? "center" : "left" };
  if (o.done) return o;
  o.done = true;
  let pad = 6; o.padR = 6;
  for (const c of o.cells) { c.els ||= segments(c.words, []); for (const e of c.els) { pad = Math.min(pad, Math.max(0, e.x0 - c.b[0])); o.padR = Math.min(o.padR, Math.max(0, c.b[2] - e.x1 - 1.5)); } }
  o.pad = pad;
  for (const c of o.cells) {
    const inner = [c.b[0] + pad, c.b[1], Math.max(c.b[0] + pad + 4, c.b[2] - o.padR), c.b[3]];
    c.blocks = c.els.length ? flow(c.els, inner, ctx, depth + 1) : [];
    c.shade = ctx.shade([c.b[0] + 1, c.b[1] + 1, c.b[2] - 1, c.b[3] - 1]);
    if (c.shade) for (const p of c.blocks) if (p.shade === c.shade) p.shade = null;
    const f = c.blocks[0], l = c.blocks[c.blocks.length - 1];
    if (f?.kind === "p" && l.kind === "p") {
      const up = f.first - 0.93 * f.size - c.b[1], down = c.b[3] - l.last - 0.22 * l.size;
      c.valign = up > 3 && down > 3 && Math.abs(up - down) < 5 ? "center" : up > 8 && down < up / 2 ? "bottom" : "top";
      // tekst na styk z komórką: minimalnie węższe litery, żeby Word nie złamał go w połowie słowa
      for (const q of c.blocks) if (q.kind === "p" && !q.tabs && q.lines.length === 1) { const w = q.b[2] - q.b[0], free = inner[2] - inner[0] - 1.2 - (q.align === "center" ? 0 : Math.max(0, q.indent)) - (q.rightIndent || 0); if (w > free && free > 0) for (const r of q.runs) if (r.text) r.scale = Math.max(80, Math.floor((r.scale || 100) * free / w)); }
      // wiersz niższy niż naturalna wysokość pisma: ciaśniejsze wiersze zamiast rosnącej tabeli
      const need = c.blocks.reduce((n, q) => n + (q.kind === "p" ? (q.lines?.length || 1) * q.line * q.lh : 1e3), 0), room = c.b[3] - c.b[1] - 0.9;
      if (need < 900 && need > room) { c.valign = "top"; c.tight = true; for (const q of c.blocks) q.line = Math.max(0.7, q.line * room / need); }
      if (c.right) for (const p of c.blocks) if (p.kind === "p" && !p.tabs) { p.align = "right"; p.indent = 0; p.rightIndent = Math.max(0, inner[2] - p.b[2] - 1.5); }
      // liczby i krótkie teksty dosunięte do prawej krawędzi komórki
      if (c.blocks.every(p => p.kind === "p" && !p.tabs && !p.list && p.lines.length === 1)) {
        const col = o.cells.filter(q => q.c === c.c && q.cs === c.cs && q.els.length), rs = col.map(q => Math.max(...q.els.map(e => e.x1))), ls = col.map(q => Math.min(...q.els.map(e => e.x0))), sp = a => Math.max(...a) - Math.min(...a);
        if (col.length > 1 && sp(ls) > 3 && f.align !== "center" && Math.abs(Math.max(...rs) - f.lines[0].x1) < 1.5 && rs.filter(x => Math.abs(x - f.lines[0].x1) < 1.5).length > col.length / 2) for (const p of c.blocks) { p.align = "right"; p.indent = 0; p.rightIndent = Math.max(0, inner[2] - p.lines[0].x1 - 1.5); }
      }
    }
  }
  return o;
}

// ───────── obrazy ─────────
function pictures(p, words) {
  const pics = [], back = [], page = p.w * p.h;
  const textIn = b => words.filter(w => inside(b, (w.x0 + w.x1) / 2, w.y - 0.3 * w.size));
  const hidden = p.chars.length > 20 && p.chars.filter(c => c.hidden).length > 0.7 * p.chars.length;
  let imgs = p.images.map(i => ({ ...i, b: [Math.max(0, i.b[0]), Math.max(0, i.b[1]), Math.min(p.w, i.b[2]), Math.min(p.h, i.b[3])] })).filter(i => i.b[2] - i.b[0] > 5 && i.b[3] - i.b[1] > 5);
  if (hidden || p.ocr) imgs = imgs.filter(i => area(i.b) < 0.5 * page); // skan: zostaje tekst, nie zdjęcie kartki
  // wielkie tło za tekstem
  imgs = imgs.filter(i => { if (area(i.b) > 0.25 * page && textIn(i.b).length > 5 && i.kind !== "mask") { back.push(i); return false; } return true; });
  // rysunki z krzywych i kawałki pociętego obrazu łączymy w całość
  let parts = [...imgs.map(i => ({ b: i.b, img: i, n: 1 })), ...p.shapes.filter(b => area(b) < 0.7 * page).map(b => ({ b, n: 1, art: true }))];
  // wypełnione pola i etykiety schematu dołączają do rysunku, ale same rysunkiem nie są
  if (p.shapes.length) { const grids = ruledTables(p, words); parts.push(...p.fills.filter(f => f.b[2] - f.b[0] < 0.4 * p.w && f.b[3] - f.b[1] < 0.3 * p.h && !grids.some(t => touch(t.b, f.b, -1))).map(f => ({ b: f.b, n: 1, art: true, weak: true }))); }
  if (parts.length > 1500) parts = parts.filter(x => x.img);
  for (let again = true; again;) {
    again = false;
    for (let i = 0; i < parts.length; i++) for (let k = parts.length - 1; k > i; k--) {
      const a = parts[i], b = parts[k];
      if (!touch(a.b, b.b, a.art || b.art ? 4 : 0.7)) continue;
      a.b = joinBox(a.b, b.b); a.n += b.n; a.img = null; a.art = a.art || b.art; a.weak = a.weak && b.weak; parts.splice(k, 1); again = true;
    }
  }
  const drop = new Set();
  for (const x of parts) {
    const w = x.b[2] - x.b[0], h = x.b[3] - x.b[1];
    if (x.weak || w < 7 || h < 7) continue;
    const t = textIn(x.b);
    if (x.art || !x.img) {
      if (t.reduce((s, q) => s + area(wordBox(q)), 0) > 0.22 * area(x.b) || t.some(q => q.chars.length && textIn(x.b).length > 60)) continue; // ozdobna ramka wokół tekstu
      // podpisy osi i opisy leżące na rysunku należą do niego
      for (const q of t) { drop.add(q); x.b = joinBox(x.b, wordBox(q)); }
    }
    const b = [Math.max(0, x.b[0] - (x.art ? 1 : 0)), Math.max(0, x.b[1] - (x.art ? 1 : 0)), Math.min(p.w, x.b[2] + (x.art ? 1 : 0)), Math.min(p.h, x.b[3] + (x.art ? 1 : 0))];
    pics.push({ kind: "pic", b, x0: b[0], x1: b[2], top: b[1], bot: b[3], obj: x.img || null, over: x.img && t.length > 0, art: !!x.art });
  }
  return { pics, back, drop };
}

/** Jedna strona → bloki. box: [lewy, górny, prawy, dolny] obszar tekstu. */
function pageBlocks(p, box) {
  const flats = p.fills.filter(f => f.c && f.c !== "#ffffff" && area(f.b) < 0.85 * p.w * p.h);
  const usedRules = new Set();
  const ctx = {
    underline(w) {
      for (const r of p.rules.h) {
        const d = r.y - w.y, mid = (w.x0 + w.x1) / 2;
        if (r.w > 0.2 * w.size || r.x0 > mid || r.x1 < mid || d < -0.45 * w.size || d > 0.28 * w.size || usedRules.has(r)) continue;
        if (r.x1 - r.x0 > (w.lineW || 1e9) + 12) continue;
        if (d > 0.02 * w.size) return "u"; if (d < -0.15 * w.size) return "s";
      }
      return null;
    },
    link: w => p.links.find(l => inside(l.b, (w.x0 + w.x1) / 2, w.y - 0.3 * w.size))?.url,
    shade(b) { const x = (b[0] + b[2]) / 2, y = (b[1] + b[3]) / 2; for (let i = p.fills.length - 1; i >= 0; i--) { const f = p.fills[i]; if (f.c && inside(f.b, x, y) && f.b[3] - f.b[1] >= 0.7 * (b[3] - b[1]) && f.b[2] - f.b[0] >= 0.5 * (b[2] - b[0])) return f.c === "#ffffff" || !flats.includes(f) ? null : f.c; } return null; },
    /** Linia pozioma (także z kawałków) przez większość szerokości. */
    ruleBetween(y0, y1, x0, x1) {
      const l = p.rules.h.filter(r => r.y >= y0 && r.y <= y1 && r.c !== "#ffffff" && r.x1 > x0 && r.x0 < x1).sort((a, b) => a.x0 - b.x0);
      let n = 0, e = x0; for (const r of l) if (r.x1 > e) { n += r.x1 - Math.max(e, r.x0); e = r.x1; }
      return n > 0.7 * (x1 - x0) ? l[0] : null;
    },
  };
  const blocks = flow(p.els, box, ctx);
  // pismo pionowe stoi luzem w swoim miejscu, żeby nie rozpychać strony
  const k = blocks.findIndex(q => q.kind === "p") + 1 || blocks.length;
  for (const s of p.rest) {
    const need = 0.62 * s.size * s.text.length + 6, room = s.b[0] >= box[2] - 1 ? p.w - s.b[0] - 4 : s.b[2] <= box[0] + 1 ? box[0] - s.b[0] - 3 : 0;
    const q = { kind: "p", runs: [{ text: s.text, font: "Arial", size: Math.round(s.size * 2) / 2, color: s.color || "#000000" }], align: "left", indent: 0, hang: 0, stops: [], size: s.size, lh: 1.15 * s.size, line: 1, chars: s.text.length };
    if (room >= 12) blocks.splice(k, 0, { ...q, frame: { x: s.b[0], y: s.b[1], w: Math.min(need, room) } });
    else { const y = s.b[3], at = blocks.findIndex(z => (z.first ?? z.b?.[1] ?? 0) > y); blocks.splice(at < 0 ? blocks.length : at, 0, { ...q, first: y, last: y }); }
  }
  return blocks;
}

/** Kropki list narysowane jako kształty (tak zapisuje je np. Chrome) → znak kropki na początku wiersza. */
function drawnBullets(p) {
  const rows = textRows(p.words);
  const tryOne = (b, c) => {
    const w = b[2] - b[0], h = b[3] - b[1];
    if (w < 1.5 || w > 9 || Math.abs(w - h) > 0.25 * w + 0.3) return false;
    const y = (b[1] + b[3]) / 2, r = rows.find(q => q.y - 0.75 * q.size < y && y < q.y + 0.05 * q.size && w < 0.75 * q.size);
    const f = r?.words.find(q => q.x0 > b[2]);
    if (!f || f.x0 - b[2] > 3 * r.size || f.x0 - b[2] < 0.15 * r.size || r.words.some(q => q.x1 <= b[0] && b[0] - q.x1 < 4 * r.size)) return false;
    const k = { ...f.chars[0], c, x0: b[0], x1: b[2], y: r.y, sp: true };
    p.words.push({ str: c, chars: [k], x0: b[0], x1: b[2], y: r.y, size: k.size, lineW: 0 });
    return true;
  };
  p.shapes = p.shapes.filter(b => !tryOne(b, "•"));
  p.fills = p.fills.filter(f => !tryOne(f.b, "▪"));
}

/** Pismo pionowe i odwrócone jako zwykły tekst; ukośne (znak wodny) tylko na życzenie. */
function turned(chars, straight = false) {
  const out = []; let cur = null;
  const bx = c => [Math.min(c.x0, c.x1) - 0.3 * c.size, Math.min(c.y, c.y1) - 0.3 * c.size, Math.max(c.x0, c.x1) + 0.3 * c.size, Math.max(c.y, c.y1) + 0.3 * c.size];
  for (const c of chars) {
    if (straight && Math.min(Math.abs(Math.abs(c.rot) - 90), 180 - Math.abs(c.rot)) > 3) continue;
    const p = cur?.last, d = p ? Math.hypot(c.x0 - p.x1, c.y - p.y1) : 0;
    if (cur && c.rot === p.rot && d < 1.2 * c.size) { cur.text += (p.sp || d > 0.25 * c.size ? " " : "") + c.c; cur.last = c; cur.b = joinBox(cur.b, bx(c)); } else out.push(cur = { text: c.c, size: c.size, color: c.color, last: c, b: bx(c) });
  }
  return out;
}

// ───────── nagłówki i stopki powtarzane na stronach ─────────
function runningHeads(pages) {
  const res = { header: null, footer: null, start: null, skipFirst: false };
  if (pages.length < 2) return res;
  for (const where of ["header", "footer"]) {
    const found = new Map();
    pages.forEach((p, i) => {
      for (const r of textRows(p.words)) {
        if (where === "header" ? r.y > 0.12 * p.h : r.y < 0.88 * p.h) continue;
        const text = r.words.map(w => w.str).join(" "), key = text.replace(/\d+/g, "#") + "|" + Math.round((where === "header" ? r.y : p.h - r.y) / 4);
        if (!found.has(key)) found.set(key, []);
        const l = found.get(key); if (l[l.length - 1]?.i !== i) l.push({ i, r, text });
      }
    });
    const keep = [...found.values()].filter(l => l.length >= Math.max(2, Math.ceil(0.6 * pages.length)));
    if (!keep.length) continue;
    for (const l of keep) for (const x of l) for (const w of x.r.words) w.head = true;
    for (const p of pages) p.words = p.words.filter(w => !w.head);
    // liczba, która rośnie razem ze stroną, to numer strony
    for (const l of keep) {
      const nums = l.map(x => (x.text.match(/\d+/g) || []).map(Number));
      for (let k = 0; k < nums[0].length; k++) {
        const off = nums.map((n, j) => n[k] - l[j].i);
        if (off.every(o => o === off[0]) && off[0] >= 0) { res.start = off[0]; l[0].num = k; break; }
      }
    }
    if (keep.every(l => l[0].i > 0)) res.skipFirst = true;
    const rows = keep.map(l => l[0]).sort((a, b) => a.r.y - b.r.y);
    res[where] = { rows, page: pages[rows[0].i] };
  }
  return res;
}
function headBlocks(h, box) {
  const ctx = { underline: () => null, link: w => h.page.links.find(l => inside(l.b, (w.x0 + w.x1) / 2, w.y - 0.3 * w.size))?.url, shade: () => null, ruleBetween: () => null };
  return h.rows.map(({ r, num }) => {
    let k = -1;
    const els = segments(r.words, []);
    const p = finishParagraph({ kind: "p", lines: els.length === 1 ? els : [], tabs: els.length === 1 ? null : els, size: r.size, right: Math.max(...els.map(e => e.x1)), pitch: 0 }, box, ctx);
    if (p.list) { p.runs.unshift({ ...p.runs[0], text: p.list.str + " " }); p.list = null; p.indent -= p.hang; p.hang = 0; }
    if (num !== undefined) p.runs = p.runs.flatMap(q => {
      if (!q.text) return [q];
      const out = []; let at = 0;
      for (const m of q.text.matchAll(/\d+/g)) if (++k === num) { out.push({ ...q, text: q.text.slice(at, m.index) }, { ...q, text: m[0], field: "PAGE" }); at = m.index + m[0].length; }
      out.push({ ...q, text: q.text.slice(at) });
      return out.filter(x => x.text);
    });
    return p;
  });
}

/**
 * Cały dokument. pages – wyniki readPage(). o = { keepPages }.
 * Zwraca { pages: [{w, h, box, blocks, back}], header, footer, start, skipFirst, font, size, kinds }.
 */
export function buildDocument(pages, o = {}) {
  for (const p of pages) {
    const { words, other } = toWords(p.chars); p.words = words; p.rest = turned(other, true);
    for (const r of textRows(words)) { const w = r.words[r.words.length - 1].x1 - r.words[0].x0; for (const x of r.words) x.lineW = w; }
  }
  for (const p of pages) drawnBullets(p);
  SCALE.clear();
  if (o.measure) {
    const use = new Map();
    for (const p of pages) for (const w of p.words) { const f = w.chars[0].font; if (w.vert || !wordFont(f).like) continue; const u = use.get(f) || { own: 0, sub: 0, n: 0 }; if (u.n > 400) continue; u.n++; u.own += (w.x1 - w.x0) / w.chars[0].size; u.sub += o.measure(w.str, wordFont(f).name, f.bold, f.ital); use.set(f, u); }
    for (const [f, u] of use) { const r = Math.floor(100 * u.own / u.sub); if (u.sub && Math.abs(r - 100) > 1) SCALE.set(f, Math.min(130, Math.max(70, r))); }
  }
  const heads = runningHeads(pages);
  for (const p of pages) {
    const { pics, back, drop } = pictures(p, p.words);
    let words = p.words.filter(w => !drop.has(w));
    const tables = ruledTables(p, words);
    const free = words.filter(w => !tables.some(t => t.taken.has(w)));
    tables.push(...boxes(p, free).filter(q => !tables.some(t => touch(t.b, q.b, -1))));
    for (const t of tables) { words = words.filter(w => !t.taken.has(w)); Object.assign(t, { x0: t.b[0], x1: t.b[2], top: t.b[1], bot: t.b[3] }); }
    // obrazek w komórce tabeli albo malutki przy tekście stoi luzem w swoim miejscu
    p.float = pics.filter(q => tables.some(t => inside(t.b, (q.x0 + q.x1) / 2, (q.top + q.bot) / 2)) || (q.bot - q.top < 26 && words.some(w => w.y > q.top && w.y - w.size < q.bot)));
    p.back = back;
    p.els = [...segments(words, [...p.rules.v, ...gutters(words)]), ...tables, ...pics.filter(q => !p.float.includes(q))];
  }
  // marginesy wspólne dla stron o tym samym rozmiarze
  const sizes = new Map();
  for (const p of pages) {
    const k = Math.round(p.w) + "x" + Math.round(p.h);
    if (!sizes.has(k)) sizes.set(k, { l: [], r: [], t: [], b: [] });
    const s = sizes.get(k), e = p.els.filter(x => x.words || x.kind === "table" || x.x1 - x.x0 < 0.9 * p.w);
    if (e.length) { s.l.push(Math.min(...e.map(x => x.x0))); s.r.push(Math.max(...e.map(x => x.x1))); s.t.push(Math.min(...e.map(x => x.top))); s.b.push(Math.max(...e.map(x => x.bot))); }
    p.sizeKey = k;
  }
  const out = [];
  for (const p of pages) {
    const s = sizes.get(p.sizeKey), pick = (a, f, d) => (a.length ? f(...a) : d);
    const l = Math.max(0, Math.min(pick(s.l, Math.min, 56), 0.4 * p.w)), r = Math.min(p.w, Math.max(pick(s.r, Math.max, p.w - 56), 0.6 * p.w));
    // gdy prawy brzeg tekstu jest dalej od krawędzi niż lewy, margines i tak jest zwykle równy
    const box = [l, Math.max(0, Math.min(pick(s.t, Math.min, 56), 0.5 * p.h)), p.w - r > l && r > 0.75 * p.w && l > 20 ? Math.max(r, p.w - l) : r, pick(s.b, Math.max, p.h - 56)];
    out.push({ w: p.w, h: p.h, box, blocks: pageBlocks(p, box), back: p.back, float: p.float, src: p });
  }
  // najczęstsza czcionka i wielkość to tekst główny
  const looks = new Map(), all = [];
  const visit = (blocks, inTable) => { for (const b of blocks) { if (b.kind === "p") { all.push({ p: b, inTable }); for (const r of b.runs) if (r.text) { const k = r.font + "|" + r.size; looks.set(k, (looks.get(k) || 0) + r.text.length); } } else if (b.kind === "columns") b.cols.forEach(c => visit(c.blocks, inTable)); else if (b.kind === "table") b.cells.forEach(c => visit(c.blocks, true)); } };
  out.forEach(p => visit(p.blocks, false));
  const [font, size] = ([...looks].sort((a, b) => b[1] - a[1])[0]?.[0] || "Arial|11").split("|");
  const big = [...new Set(all.filter(x => !x.inTable && x.p.size >= 1.14 * size && x.p.chars < 200 && x.p.chars > 1 && !x.p.tabs && x.p.lines?.length <= 3).map(x => Math.round(x.p.size)))].sort((a, b) => b - a);
  for (const x of all) if (!x.inTable && !x.p.tabs && !x.p.list && x.p.chars < 200 && x.p.chars > 1 && x.p.lines?.length <= 3) { const k = big.indexOf(Math.round(x.p.size)); if (k >= 0 && x.p.size >= 1.14 * size) x.p.heading = Math.min(3, k + 1); }
  lists(all.map(x => x.p));
  const kinds = {}; for (const x of all) for (const r of x.p.runs) if (r.font) kinds[r.font] ||= FONTS.find(f => f[1] === r.font)?.[3] || "swiss";
  const box0 = out[0]?.box || [56, 56, 539, 786];
  if (!o.keepPages) glue(out);
  return { pages: out, header: heads.header && headBlocks(heads.header, box0), footer: heads.footer && headBlocks(heads.footer, box0),
    headY: heads.header?.rows[0].r.y, footY: heads.footer && heads.footer.page.h - heads.footer.rows[heads.footer.rows.length - 1].r.y, start: heads.start, skipFirst: heads.skipFirst, font, size: +size, kinds };
}
/** Punkty i numery → listy Worda. Pojedynczy numer zostaje zwykłym tekstem. */
function lists(paras) {
  let id = 0; const open = new Map();
  const seq = [];
  for (const p of paras) {
    if (!p.list) continue;
    const l = p.list, key = l.fmt + (l.suf || l.str) + "|" + Math.round(p.indent / 6);
    const s = open.get(key);
    if (l.fmt === "bullet") { if (s) s.items.push(p); else { const n = { fmt: l.fmt, str: l.str, items: [p] }; open.set(key, n); seq.push(n); } continue; }
    if (s && l.n === s.next) { s.items.push(p); s.next++; } else { const n = { fmt: l.fmt, suf: l.suf, start: l.n, next: l.n + 1, items: [p] }; open.set(key, n); seq.push(n); }
  }
  for (const s of seq) {
    if (s.fmt !== "bullet" && s.items.length < 2) { for (const p of s.items) { p.literal = p.list.str; p.list = null; } continue; }
    id++; for (const p of s.items) p.list = { ...p.list, id, start: s.start };
  }
}
/** Bez podziału na strony: akapit przerwany końcem strony łączy się z dalszym ciągiem. */
function glue(pages) {
  for (let i = 1; i < pages.length; i++) {
    const a = pages[i - 1].blocks, b = pages[i].blocks, p = a[a.length - 1], q = b[0];
    if (p?.kind !== "p" || q?.kind !== "p" || p.tabs || q.tabs || q.list || p.heading || q.heading || Math.abs(p.size - q.size) > 0.5) continue;
    const end = p.lines?.[p.lines.length - 1], text = p.runs[p.runs.length - 1]?.text || "", next = q.runs[0]?.text || "";
    if (!end || end.x1 < 0.85 * pages[i - 1].box[2] || /[.!?:;]\s*$/.test(text) || !/^\p{Ll}/u.test(next)) continue;
    if (/\p{L}-$/u.test(text)) p.runs[p.runs.length - 1].text = text.slice(0, -1); else p.runs[p.runs.length - 1].text = text + " ";
    p.runs.push(...q.runs); b.shift();
  }
}
