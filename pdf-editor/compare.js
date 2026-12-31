// PDF Editor by Paker – porównywanie dwóch dokumentów: różnice w słowach i w wyglądzie stron. Bez interfejsu.
import { readingOrder } from "./layout.js";

/** Strony (readPage) → lista słów {k (do porównania), str, page, boxes: [[x0,y0,x1,y1]]}. */
export function docWords(pages, o = {}) {
  const out = [];
  pages.forEach((p, page) => {
    const list = readingOrder(p);
    for (let i = 0; i < list.length; i++) {
      const w = list[i], bx = w.box || [w.x0, w.y - 0.82 * w.size, w.x1, w.y + 0.24 * w.size];
      const prev = out[out.length - 1], before = list[i - 1];
      // wyraz przeniesiony do nowego wiersza to nadal jeden wyraz
      if (prev && prev.page === page && before && w.y - before.y > 0.5 * w.size && w.y - before.y < 3 * w.size && /\p{Ll}[-\u00ad]$/u.test(prev.str) && /^\p{Ll}/u.test(w.str)) { prev.str = prev.str.slice(0, -1) + w.str; prev.boxes.push(bx); continue; }
      out.push({ str: w.str, page, boxes: [bx] });
    }
  });
  for (const w of out) { w.k = w.str.normalize("NFKC").replace(/\u00ad/g, ""); if (o.ignoreCase) w.k = w.k.toLocaleLowerCase(); }
  return out;
}

/** Zgodne pary [i, j] dwóch ciągów. Najpierw słowa niepowtarzalne w obu, w lukach dokładne dopasowanie. */
export function matchWords(A, B) {
  const ids = new Map(), id = k => { if (!ids.has(k)) ids.set(k, ids.size); return ids.get(k); };
  const a = A.map(id), b = B.map(id), pairs = [], work = [[0, a.length, 0, b.length]];
  while (work.length) {
    let [i0, i1, j0, j1] = work.pop();
    while (i0 < i1 && j0 < j1 && a[i0] === b[j0]) pairs.push([i0++, j0++]);
    while (i0 < i1 && j0 < j1 && a[i1 - 1] === b[j1 - 1]) pairs.push([--i1, --j1]);
    const n = i1 - i0, m = j1 - j0;
    if (!n || !m) continue;
    if (n * m <= 250000) { lcs(a, b, i0, i1, j0, j1, pairs); continue; }
    const anchors = unique(a, b, i0, i1, j0, j1, 1) || unique(a, b, i0, i1, j0, j1, 3);
    if (!anchors) { if (few(a, b, i0, i1, j0, j1, pairs)) continue; if (n * m <= 16e6) lcs(a, b, i0, i1, j0, j1, pairs); continue; }
    let pi = i0, pj = j0;
    for (const [i, j] of anchors) { work.push([pi, i, pj, j]); pairs.push([i, j]); pi = i + 1; pj = j + 1; }
    work.push([pi, i1, pj, j1]);
  }
  return pairs.sort((x, y) => x[0] - y[0]);
}
/** Długie, bardzo podobne ciągi z samymi powtórzeniami: najkrótsza droga przy najwyżej 1500 różnicach. */
function few(a, b, i0, i1, j0, j1, pairs) {
  const n = i1 - i0, m = j1 - j0, max = Math.min(1500, n + m), off = max + 1, v = new Int32Array(2 * max + 3), steps = [];
  for (let d = 0; d <= max; d++) {
    for (let k = -d; k <= d; k += 2) {
      let x = k === -d || (k !== d && v[off + k - 1] < v[off + k + 1]) ? v[off + k + 1] : v[off + k - 1] + 1, y = x - k;
      while (x < n && y < m && a[i0 + x] === b[j0 + y]) { x++; y++; }
      v[off + k] = x;
      if (x < n || y < m) continue;
      steps.push(v.slice(off - d, off + d + 1));
      for (let e = d, X = n, Y = m; e >= 0; e--) {
        const w = e ? steps[e - 1] : null, q = X - Y, get = z => (w && Math.abs(z) <= e - 1 ? w[z + e - 1] : -1);
        const down = e && (q === -e || (q !== e && get(q - 1) < get(q + 1))), px = e ? (down ? get(q + 1) : get(q - 1)) : 0, py = e ? px - (down ? q + 1 : q - 1) : 0, sx = e ? (down ? px : px + 1) : 0;
        while (X > sx) { X--; Y--; pairs.push([i0 + X, j0 + Y]); }
        X = px; Y = py;
      }
      return true;
    }
    steps.push(v.slice(off - d, off + d + 1));
  }
  return false;
}
function unique(a, b, i0, i1, j0, j1, len) {
  const count = (s, x0, x1) => { const m = new Map(); for (let i = x0; i + len <= x1; i++) { const k = len === 1 ? s[i] : s[i] + "," + s[i + 1] + "," + s[i + 2]; m.set(k, m.has(k) ? -1 : i); } return m; };
  const ca = count(a, i0, i1), cb = count(b, j0, j1), list = [];
  for (const [k, i] of ca) { const j = cb.get(k); if (i >= 0 && j >= 0 && j !== undefined) list.push([i, j]); }
  if (!list.length) return null;
  list.sort((x, y) => x[0] - y[0]);
  // najdłuższy rosnący podciąg
  const tail = [], back = Array(list.length).fill(-1);
  list.forEach(([, j], n) => { let lo = 0, hi = tail.length; while (lo < hi) { const mid = (lo + hi) >> 1; if (list[tail[mid]][1] < j) lo = mid + 1; else hi = mid; } back[n] = lo ? tail[lo - 1] : -1; tail[lo] = n; });
  const out = []; for (let n = tail[tail.length - 1]; n >= 0; n = back[n]) out.push(list[n]);
  return out.reverse();
}
function lcs(a, b, i0, i1, j0, j1, pairs) {
  const n = i1 - i0, m = j1 - j0, W = m + 1, t = new Uint16Array((n + 1) * W);
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) t[i * W + j] = a[i0 + i] === b[j0 + j] ? t[(i + 1) * W + j + 1] + 1 : Math.max(t[(i + 1) * W + j], t[i * W + j + 1]);
  for (let i = 0, j = 0; i < n && j < m;) if (a[i0 + i] === b[j0 + j]) pairs.push([i0 + i++, j0 + j++]); else if (t[(i + 1) * W + j] >= t[i * W + j + 1]) i++; else j++;
}

/** Różnice w tekście: [{a: [od, do), b: [od, do)}] oraz zgodne pary. */
export function diffWords(A, B) {
  const pairs = matchWords(A.map(w => w.k), B.map(w => w.k)), raw = [];
  let i = 0, j = 0;
  for (const [x, y] of [...pairs, [A.length, B.length]]) { if (x > i || y > j) raw.push({ a: [i, x], b: [j, y] }); i = x + 1; j = y + 1; }
  // jedno krótkie wspólne słówko między dużymi zmianami nie dzieli zmiany na dwie
  const out = [], size = c => c.a[1] - c.a[0] + c.b[1] - c.b[0];
  for (const c of raw) {
    const p = out[out.length - 1], both = q => q.a[1] > q.a[0] && q.b[1] > q.b[0];
    if (p && c.a[0] - p.a[1] === 1 && A[p.a[1]].k.length <= 3 && both(p) && both(c) && size(p) + size(c) >= 6 && A[p.a[1]].page === A[Math.max(p.a[0], p.a[1] - 1)].page) { p.a[1] = c.a[1]; p.b[1] = c.b[1]; } else out.push(c);
  }
  // „A B [A B] C” – przy powtórzeniach zaznaczamy od początku wiersza, nie od środka
  const slide = (W, c, k, o) => {
    const n = c[k][1] - c[k][0], row = i => i === 0 || W[i].page !== W[i - 1].page || Math.abs(W[i].boxes[0][3] - W[i - 1].boxes[0][3]) > 3;
    for (let d = 0, i = c[k][0]; d <= n && i >= 0; d++, i--) { if (row(i)) { c[k] = [i, i + n]; c[o] = [c[o][0] - d, c[o][1] - d]; return; } if (i === 0 || W[i - 1].k !== W[i - 1 + n].k) return; }
  };
  for (const c of out) { if (c.a[0] === c.a[1]) slide(B, c, "b", "a"); else if (c.b[0] === c.b[1]) slide(A, c, "a", "b"); }
  return { changes: out, pairs };
}

/** Która strona odpowiada której: [[a, b]], −1 = nie ma odpowiednika. */
export function pairPages(na, nb, A, B, pairs) {
  const votes = Array.from({ length: na }, () => new Map());
  for (const [i, j] of pairs) { const m = votes[A[i].page], k = B[j].page; m.set(k, (m.get(k) || 0) + 1); }
  const sure = []; let last = -1;
  for (let a = 0; a < na; a++) { const v = [...votes[a]].filter(([b]) => b > last).sort((x, y) => y[1] - x[1])[0]; if (v && v[1] >= 3) { sure.push([a, v[0]]); last = v[0]; } }
  const out = []; let a = 0, b = 0;
  for (const [x, y] of [...sure, [na, nb]]) {
    while (a < x && b < y) out.push([a++, b++]);
    while (a < x) out.push([a++, -1]);
    while (b < y) out.push([-1, b++]);
    if (x < na) { out.push([x, y]); a = x + 1; b = y + 1; }
  }
  return out;
}

/** Prostokąty słów sklejone w wiersze: [{page, b}]. */
export function lineBoxes(words) {
  const out = [];
  for (const w of words) for (const b of w.boxes) {
    const p = out[out.length - 1];
    if (p && p.page === w.page && Math.abs(p.b[3] - b[3]) < 3 && b[0] >= p.b[0] && b[0] - p.b[2] < 2.2 * (b[3] - b[1])) p.b = [p.b[0], Math.min(p.b[1], b[1]), Math.max(p.b[2], b[2]), Math.max(p.b[3], b[3])];
    else out.push({ page: w.page, b: [...b] });
  }
  return out;
}

/** Czy tekst obu stron stoi w tym samym miejscu (wtedy obrazy da się uczciwie porównać punkt po punkcie). */
export function samePlace(A, B, pairs, pa, pb) {
  let n = 0, ok = 0;
  for (const [i, j] of pairs) { if (A[i].page !== pa || B[j].page !== pb) continue; n++; const x = A[i].boxes[0], y = B[j].boxes[0]; if (Math.abs(x[0] - y[0]) < 1.5 && Math.abs(x[1] - y[1]) < 1.5) ok++; }
  return n === 0 || ok >= 0.97 * n;
}

/** Różnice między dwoma obrazami strony (RGBA, te same wymiary). skip – prostokąty już opisane w tekście. Zwraca prostokąty w pikselach. */
export function imageDiff(p, q, w, h, skip = []) {
  const C = 6, cw = Math.ceil(w / C), ch = Math.ceil(h / C), hits = new Uint8Array(cw * ch);
  const near = (s, i, t, x, y) => { // drobne przesunięcie wygładzania krawędzi to nie zmiana
    let best = 255;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= w || Y >= h) continue;
      const k = (Y * w + X) * 4, d = Math.max(Math.abs(s[i] - t[k]), Math.abs(s[i + 1] - t[k + 1]), Math.abs(s[i + 2] - t[k + 2])); if (d < best) best = d;
    }
    return best;
  };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4;
    if (Math.abs(p[i] - q[i]) + Math.abs(p[i + 1] - q[i + 1]) + Math.abs(p[i + 2] - q[i + 2]) < 60) continue;
    if (near(p, i, q, x, y) > 40 || near(q, i, p, x, y) > 40) { const k = Math.floor(y / C) * cw + Math.floor(x / C); if (hits[k] < 255) hits[k]++; }
  }
  for (const b of skip) for (let y = Math.max(0, Math.floor(b[1] / C)); y <= Math.min(ch - 1, Math.floor(b[3] / C)); y++) for (let x = Math.max(0, Math.floor(b[0] / C)); x <= Math.min(cw - 1, Math.floor(b[2] / C)); x++) hits[y * cw + x] = 0;
  const out = [], seen = new Uint8Array(cw * ch);
  for (let s = 0; s < hits.length; s++) {
    if (hits[s] < 2 || seen[s]) continue;
    const todo = [s]; seen[s] = 1; let x0 = cw, y0 = ch, x1 = 0, y1 = 0, n = 0;
    while (todo.length) {
      const k = todo.pop(), x = k % cw, y = (k - x) / cw; n += hits[k];
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const X = x + dx, Y = y + dy, m = Y * cw + X; if (X >= 0 && Y >= 0 && X < cw && Y < ch && !seen[m] && hits[m] >= 2) { seen[m] = 1; todo.push(m); } }
    }
    if (n >= 6) out.push([x0 * C, y0 * C, Math.min(w, (x1 + 1) * C), Math.min(h, (y1 + 1) * C)]);
  }
  return out;
}
