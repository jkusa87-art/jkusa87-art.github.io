/* Podpowiedzi i literówki w szukaniu: „karolkmodzelewski” to „karol modzelewski”, „litlembig” to „little big”.
   Najpierw porównujemy z historią i kanałami na urządzeniu, potem pytamy o podpowiedzi YouTube (ten sam spis, co na youtube.com). */
(function (root) {
  'use strict';
  const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ł/g, 'l').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const glue = (s) => norm(s).replace(/ /g, '');
  /* ile liter trzeba dopisać, skreślić, zmienić albo zamienić miejscami */
  function dist(a, b) {
    const n = a.length, m = b.length; let p2 = null, p = Array.from({ length: m + 1 }, (_, j) => j);
    for (let i = 1; i <= n; i++) { const c = [i]; for (let j = 1; j <= m; j++) { c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) c[j] = Math.min(c[j], p2[j - 2] + 1); } p2 = p; p = c; }
    return p[m];
  }
  const limit = (n) => (n < 4 ? 0 : n < 8 ? 1 : Math.min(4, Math.floor(n / 4)));
  /* najlepiej pasujący początek propozycji, całymi słowami: { text, d } */
  function near(q, cand) {
    const g = glue(q); let best = null, acc = '', text = '';
    for (const w of String(cand || '').trim().split(/\s+/)) { const k = glue(w); if (!k) { if (acc) break; continue; } acc += k; text += (text ? ' ' : '') + w; if (acc.length > g.length + 5) break; const d = dist(g, acc); if (!best || d < best.d) best = { text, d }; }
    return best;
  }
  const fits = (q, cand) => { const x = near(q, cand); return x && x.d <= limit(glue(q).length) ? x : null; };
  const starts = (q, s) => { const t = norm(q), k = norm(s); return !t || k.startsWith(t) || k.includes(' ' + t); };
  /* Co człowiek prawdopodobnie miał na myśli; '' = wpis jest w porządku. list = podpowiedzi, od najtrafniejszej */
  function correct(q, list) {
    const t = norm(q); if (t.length < 4) return ''; if (list.some((s) => norm(s).startsWith(t))) return '';
    let best = null; for (const s of list) { const x = fits(q, s); if (x && (!best || x.d < best.d)) best = x; }
    return best && norm(best.text) !== t ? best.text.toLowerCase() : '';
  }
  /* Miejsca, w których mogła wypaść spacja. YouTube nie podpowiada nic do sklejonych słów z literówką, a do rozdzielonych już tak. */
  function splits(q) { const t = String(q).trim(); if (/\s/.test(t) || t.length < 7 || t.length > 30) return []; const o = [], mid = t.length / 2; for (let i = 3; i <= t.length - 3; i++) o.push(i); return o.sort((a, b) => Math.abs(a - mid) - Math.abs(b - mid)).slice(0, 14).map((i) => t.slice(0, i) + ' ' + t.slice(i)); }

  function init(o) { // { lang, region, ask? }
    const cache = new Map(); let n = 0;
    const ask = o.ask || ((q) => new Promise((ok) => { // podpowiedzi nie mają nagłówków CORS, dlatego wczytujemy je jako skrypt Google (tak samo jak odtwarzacz)
      const cb = 'pakerPodp' + (++n), s = document.createElement('script'), end = (l) => { clearTimeout(t); root[cb] = () => {}; s.remove(); ok(l); }, t = setTimeout(() => end(null), 4000);
      root[cb] = (d) => end(Array.isArray(d) && Array.isArray(d[1]) ? d[1].map((x) => (Array.isArray(x) ? x[0] : x)).filter((x) => typeof x === 'string').map((x) => x.replace(/<[^>]*>/g, '').slice(0, 100)) : []);
      s.onerror = () => end(null); s.src = 'https://suggestqueries.google.com/complete/search?client=youtube&ds=yt&hl=' + encodeURIComponent(o.lang) + '&gl=' + encodeURIComponent(o.region || '') + '&callback=' + cb + '&q=' + encodeURIComponent(q); document.head.appendChild(s);
    }));
    async function get(q) { const k = norm(q); if (!k) return []; if (cache.has(k)) return cache.get(k); const p = ask(String(q).trim().slice(0, 100)).then((l) => { if (!l) cache.delete(k); return l || []; }); cache.set(k, p); if (cache.size > 200) cache.delete(cache.keys().next().value); return p; }
    /* podpowiedzi także dla tekstu z literówką; still() przerywa, gdy ktoś pisze dalej */
    async function list(q, still) {
      const l = await get(q); if (l.length) return l; const s = splits(q), out = new Map();
      for (let i = 0; i < s.length; i += 5) {
        if (still && !still()) return [];
        for (const a of await Promise.all(s.slice(i, i + 5).map(get))) for (const c of a) { const x = fits(q, c); if (x && !(out.get(c) <= x.d)) out.set(c, x.d); }
        if ([...out.values()].some((d) => d <= 1)) break;
      }
      return [...out].sort((a, b) => a[1] - b[1]).map((x) => x[0]);
    }
    return { list, async fix(q, local) { const l = await list(q); return correct(q, l) || (l.length ? '' : correct(q, local || [])); } };
  }
  const api = { norm, glue, dist, near, fits, starts, correct, splits, init };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.PakerSuggest = api;
})(typeof self !== 'undefined' ? self : this);
