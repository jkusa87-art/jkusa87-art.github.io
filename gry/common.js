'use strict';
const PL = (navigator.language || 'pl').toLowerCase().startsWith('pl');
const tr = (pl, en) => PL ? pl : en;
const $ = s => document.querySelector(s);
const main = $('#main');
const store = {
  get(k, d) { try { const v = localStorage.getItem('gry.' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('gry.' + k, JSON.stringify(v)); } catch { } },
  del(k) { try { localStorage.removeItem('gry.' + k); } catch { } }
};
function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
function button(text, fn, cls) { const b = el('button', 'btn' + (cls ? ' ' + cls : ''), text); b.onclick = fn; return b; }
function select(options, value, fn) {
  const s = el('select', 'btn');
  for (const [v, t] of options) { const o = el('option', null, t); o.value = v; s.append(o); }
  s.value = value; s.onchange = () => fn(s.value); return s;
}
function modal(title, text, buttons) {
  const m = $('#modal'); m.querySelector('h2').textContent = title; m.querySelector('p').textContent = text;
  const row = m.querySelector('.row'); row.textContent = '';
  buttons.forEach(([t, fn], i) => row.append(button(t, () => { m.hidden = true; fn && fn(); }, i === 0 ? 'primary' : '')));
  m.hidden = false;
}
const fmtTime = s => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

// ── karty: s = kolor (0 ♠, 1 ♥, 2 ♣, 3 ♦), r = 1 (as) … 13 (król) ──
const SUITS = ['♠', '♥', '♣', '♦'].map(x => x + '︎');
const RANKS = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', PL ? 'W' : 'J', PL ? 'D' : 'Q', 'K'];
const isRed = c => c.s === 1 || c.s === 3;
function cardEl(c) {
  const e = el('div', 'card' + (isRed(c) ? ' red' : ''));
  const corner = el('div', 'c'); corner.append(el('span', null, RANKS[c.r]), el('span', null, SUITS[c.s]));
  e.append(corner, el('div', 'm', SUITS[c.s]));
  return e;
}
const place = (e, x, y) => e.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px)`;
// rozmiar karty tak, by „cols” kolumn zmieściło się w oknie
function cardSize(cols, rowsHigh) {
  const gap = main.clientWidth < 600 ? 3 : 10;
  const sb = Math.max(main.offsetWidth - main.clientWidth, 15);
  let cw = Math.floor((main.clientWidth - sb - gap * (cols + 1)) / cols);
  cw = Math.min(cw, 260, Math.max(30, Math.floor((main.clientHeight - 20) / rowsHigh / 1.4)));
  const ch = Math.round(cw * 1.4);
  document.documentElement.style.setProperty('--cw', cw + 'px');
  document.documentElement.style.setProperty('--ch', ch + 'px');
  return { cw, ch, gap };
}

// ── wspólne dla nowych gier ──
function loop(fn) {
  let id, last = performance.now(), stopped = false;
  const f = t => { if (stopped) return; const dt = Math.min(.05, (t - last) / 1000); last = t; if (!document.hidden) fn(dt); id = requestAnimationFrame(f); };
  id = requestAnimationFrame(f);
  return () => { stopped = true; cancelAnimationFrame(id); };
}
function onKeys(fn) {
  const h = e => { if (!$('#modal').hidden || e.ctrlKey || e.metaKey || e.altKey) return; 
    /* pilot telewizora: OK działa jak spacja (strzał, start), gdy nie jest zaznaczony żaden przycisk */
    const ok = e.key === 'Enter' && window.PakerPilot && (!document.activeElement || document.activeElement === document.body); if (ok) { if (fn({ key: ' ', repeat: e.repeat, preventDefault() {} }) !== false) e.preventDefault(); return; }
    const r = fn(e); if (r !== false && (e.key.startsWith('Arrow') || e.key === ' ')) { e.preventDefault(); const a = document.activeElement; if (window.PakerPilot && $('.cbox') && a && a !== document.body) a.blur(); } }; // strzałki sterują grą, więc OK też ma trafiać do gry
  addEventListener('keydown', h); return () => removeEventListener('keydown', h);
}
// płótno dopasowane do okna; przyciski dotykowe jak na padzie: kierunki (krzyżak) po lewej, akcje po prawej –
// pod planszą, a gdy ekran jest szeroki (np. telefon poziomo), po bokach planszy – tak, by grać dwoma kciukami
const PAD_DIRS = { '▲': [2, 1], '◀': [1, 2], '▶': [3, 2], '▼': [2, 3] };
function canvasBox(W, H, padButtons) {
  const box = el('div', 'cbox'), c = el('canvas'); c.width = W; c.height = H;
  const left = el('div', 'cpad l'), right = el('div', 'cpad r');
  if (padButtons && padButtons.length) {
    // ten sam układ w każdej grze: pełny krzyżak + 2 przyciski akcji; nieużywane są wyszarzone
    const off = label => { const b = el('button', 'btn pad off', label); b.disabled = true; b.tabIndex = -1; return b; };
    const byDir = {}; padButtons.forEach(b => { if (PAD_DIRS[b.textContent]) byDir[b.textContent] = b; });
    const acts = padButtons.filter(b => !PAD_DIRS[b.textContent]);
    left.classList.add('cross');
    Object.entries(PAD_DIRS).forEach(([d, [x, y]]) => { const b = byDir[d] || off(d); b.style.gridColumn = x; b.style.gridRow = y; left.append(b); });
    while (acts.length < 2) acts.push(off(''));
    right.classList.add('acts');
    acts.forEach((b, i) => { b.classList.add('act'); if (i < 2) { b.style.gridColumn = i ? 1 : 2; b.style.gridRow = i ? 1 : 2; } right.append(b); });
    box.classList.add('pads');
    box.append(left, c, right);
  } else box.append(c);
  main.textContent = ''; main.append(box);
  const fit = () => {
    const cw = main.clientWidth - 16, ch = main.clientHeight - 24;
    let k;
    if (box.classList.contains('pads')) {
      const ph = Math.max(left.offsetHeight, right.offsetHeight), pw = left.offsetWidth + right.offsetWidth;
      const kBelow = Math.min(cw / W, (ch - ph - 12) / H), kSide = Math.min((cw - pw - 32) / W, ch / H);
      box.classList.toggle('side', kSide > kBelow);
      k = Math.max(kBelow, kSide);
    } else k = Math.min(cw / W, ch / H);
    c.style.width = Math.floor(W * k) + 'px'; c.style.height = Math.floor(H * k) + 'px';
  };
  fit(); // nagłówek i pasek przycisków powstają później i potrafią zabrać miejsce, więc plansza pilnuje rozmiaru sama
  if (window.ResizeObserver) { const ro = new ResizeObserver(() => { if (!box.isConnected) { ro.disconnect(); return; } fit(); }); ro.observe(main); ro.observe(left); }
  const pos = e => { const r = c.getBoundingClientRect(); return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height }; };
  return { box, c, ctx: c.getContext('2d'), fit, pos, W, H };
}
// przycisk, który powtarza akcję przy przytrzymaniu
function holdButton(label, fn, rep = 110) {
  const b = el('button', 'btn pad', label); let t;
  const stop = () => { clearInterval(t); t = null; };
  b.onpointerdown = e => { e.preventDefault(); fn(); stop(); if (rep) t = setInterval(fn, rep); };
  b.onpointerup = b.onpointerleave = b.onpointercancel = stop;
  b.oncontextmenu = e => e.preventDefault();
  return b;
}
function best(key, val) { const b = store.get('best.' + key, 0); if (val > b) { store.set('best.' + key, val); return val; } return b; }
function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h); }

/* ── przełącznik postaci (Paker / Wróżka) – pasek u góry, zapamiętany; gry z postacią rysują ją na bieżąco ── */
const AV_LIST = [['paker', 'Paker', 'idle'], ['wiedzma', tr('Wróżka', 'Fairy'), 'joy']];
const avName = id => (AV_LIST.find(a => a[0] === id) || AV_LIST[1])[1];
function avRefresh() {
  const w = store.get('avatar', 'wiedzma') === 'paker' ? 'paker' : 'wiedzma', sw = $('#avBtn'); if (!sw) return;
  sw.querySelectorAll('button').forEach(b => { const on = b.dataset.av === w; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
  sw.title = tr('Postać: ', 'Character: ') + avName(w) + tr(' – kliknij, by zmienić', ' – click to switch');
}
function avSet(id) {
  if (store.get('avatar', 'wiedzma') === id) return;
  store.set('avatar', id); avRefresh();
  const t = $('#avToast') || document.body.appendChild(el('div', 'avtoast')); t.id = 'avToast';
  t.textContent = tr('Grasz jako: ', 'Playing as: ') + avName(id); t.classList.add('show');
  clearTimeout(avSet.t); avSet.t = setTimeout(() => t.classList.remove('show'), 1400);
}
(function avSwitch() {
  const sw = $('#avBtn'); if (!sw) return; sw.textContent = '';
  for (const [id, name, pose] of AV_LIST) {
    const b = el('button', 'avopt'); b.type = 'button'; b.dataset.av = id;
    b.innerHTML = '<img src="img/av-' + id + '-' + pose + '.png" alt=""><span>' + name + '</span>';
    b.onclick = () => { const cur = store.get('avatar', 'wiedzma') === 'paker' ? 'paker' : 'wiedzma'; avSet(cur === id ? (id === 'paker' ? 'wiedzma' : 'paker') : id); };
    sw.append(b);
  }
  avRefresh();
})();
