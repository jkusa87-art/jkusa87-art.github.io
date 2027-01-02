/* Całe Twoje Wideo i Muzyka – „Dla Ciebie”. Wszystko liczy się na urządzeniu: z subskrypcji, polubionych i filmów oglądanych w tym programie.
   YouTube nie udostępnia programom swoich poleceń ani historii konta, dlatego układamy własne. Bez dostępu do sieci i do strony (testy w Node). */
(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(); else root.PakerForYou = factory(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const DAY = 864e5, seedOf = (s) => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296; };
  /* Jak bardzo ktoś lubi dany kanał: niedawno oglądane liczą się najmocniej, potem polubione i subskrypcje. */
  function tastes({ subs, history, liked, no }) {
    const m = new Map(), add = (id, w) => { if (id && !(no && no.has(id))) m.set(id, (m.get(id) || 0) + w); };
    (history || []).slice(0, 300).forEach((x, i) => add(x.chId, Math.exp(-i / 40))); (liked || []).slice(0, 50).forEach((x, i) => add(x.chId, 0.8 * Math.exp(-i / 25))); (subs || []).forEach((x) => add(x.id, 0.5));
    return m;
  }
  /* Kanały do odświeżenia: ulubione i kilka pozostałych na zmianę, żeby lista nie stała w miejscu, a dzienny limit YouTube starczył dla wszystkich. */
  function channels(taste, slot, top = 16, more = 6) {
    const l = [...taste].sort((a, b) => b[1] - a[1]).map((x) => x[0]); return l.slice(0, top).concat(l.slice(top).sort((a, b) => seedOf(a + slot) - seedOf(b + slot)).slice(0, more));
  }
  function rank({ taste, pool, popular, history, no, now, slot, cat }) {
    const seen = new Set((history || []).map((x) => x.id)), max = Math.max(1, ...taste.values()), cats = new Map(); let sum = 0;
    for (const x of pool) { const w = taste.get(x.chId) || 0; if (x.cat && w) { cats.set(x.cat, (cats.get(x.cat) || 0) + w); sum += w; } }
    const ids = new Set(), cand = [];
    const take = (x, own) => {
      if (!x || x.kind !== 'video' || !x.id || ids.has(x.id) || seen.has(x.id) || (no && no.has(x.chId)) || (cat && x.cat !== cat)) return; ids.add(x.id);
      const days = Math.max(0, (now - Date.parse(x.date || 0)) / DAY) || 0, like = (taste.get(x.chId) || 0) / max, kind = sum ? (cats.get(x.cat) || 0) / sum : 0;
      cand.push({ x, own, s: (own ? 1.2 * Math.sqrt(like) + 0.9 * Math.exp(-days / 9) : 0.35 + 0.9 * Math.sqrt(kind) + 0.3 * Math.sqrt(like)) + 0.05 * Math.log10(1 + (+x.views || 0)) + 0.25 * seedOf(x.id + slot) });
    };
    for (const x of pool) take(x, true); for (const x of popular || []) take(x, false);
    /* różnorodność: każdy następny film z tego samego kanału ma trudniej, a dwa pod rząd to najwyżej wyjątek */
    const out = [], used = new Map(); let prev = '';
    while (cand.length) {
      let bi = 0, bs = -1; for (let i = 0; i < cand.length; i++) { const c = cand[i], s = c.s * Math.pow(0.72, used.get(c.x.chId) || 0) * (c.x.chId === prev ? 0.35 : 1); if (s > bs) { bs = s; bi = i; } }
      const c = cand.splice(bi, 1)[0]; used.set(c.x.chId, (used.get(c.x.chId) || 0) + 1); prev = c.x.chId; out.push(c.x); if (out.length >= 160) break;
    }
    return out;
  }
  const topCats = (taste, pool, n = 2) => { const m = new Map(); for (const x of pool) { const w = taste.get(x.chId) || 0; if (x.cat && w) m.set(x.cat, (m.get(x.cat) || 0) + w); } return [...m].sort((a, b) => b[1] - a[1]).slice(0, n).map((x) => x[0]); };
  return { tastes, channels, rank, topCats };
});
