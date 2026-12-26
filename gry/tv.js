'use strict';
/* Pilot telewizora i klawiatura w grach, które normalnie obsługuje palec: wyszukiwanie słów, pętla, nonogram i karty.
   Plansza jest jednym miejscem na drodze pilota; w środku strzałki przesuwają zaznaczenie po polach, a OK działa jak dotknięcie.
   W grach z przeciąganiem pierwsze OK zaczyna, strzałki prowadzą, drugie OK kończy. */
(function () {
  const grab = Element.prototype.setPointerCapture; // zdarzenia z pilota nie mają prawdziwego palca do przechwycenia
  Element.prototype.setPointerCapture = function (id) { try { grab.call(this, id); } catch { /* palec z pilota */ } };
  const css = document.createElement('style');
  css.textContent = '.tvcur{outline:4px solid #fff!important;outline-offset:-2px;box-shadow:0 0 0 3px #17171a,0 0 18px 6px #ff9a3c!important;position:relative;z-index:3}.tvhold .tvcur{outline-color:#5fd07a!important}[data-tvboard]:focus{outline:none!important}.tvtip{display:none}html.paker-pilot .tvtip{display:block}html.paker-pilot .cpad{display:none!important}html.paker-pilot .cbox.pads{display:flex}';
  document.head.append(css);
  const DRAG = new Set(['wyszukiwanie', 'flow']), TAP = new Set(['nonogram']), game = () => location.hash.slice(1), tvGame = () => DRAG.has(game()) || TAP.has(game());
  const DIR = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
  let at = null, hold = false, live = false, last = '';
  const cells = () => [...main.querySelectorAll('[data-r],[data-i]')].filter(e => e.offsetWidth);
  const id = e => (e.dataset.r != null ? e.dataset.r + ',' + e.dataset.c : e.dataset.i + ',' + (e.dataset.j ?? ''));
  const board = () => { const c = main.querySelector('[data-r],[data-i]'); return c && c.parentElement; };
  const mid = e => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
  function send(type, e) { const [x, y] = mid(e); e.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: 99, pointerType: 'mouse', button: type === 'pointermove' ? -1 : 0 })); }
  function paint() {
    const b = board(); main.querySelectorAll('.tvcur').forEach(e => e.classList.remove('tvcur')); if (!b || !tvGame()) return;
    if (!b.hasAttribute('data-tvboard')) { b.setAttribute('data-tvboard', ''); b.tabIndex = 0; b.setAttribute('aria-label', document.title); }
    if (!live) return; if (document.activeElement !== b) b.focus({ preventScroll: true });
    const c = cells(), e = c.find(x => id(x) === at) || c[Math.floor(c.length / 2 + Math.sqrt(c.length) / 2)]; if (e) { at = id(e); e.classList.add('tvcur'); } b.classList.toggle('tvhold', hold);
  }
  function tip() {
    if (!DRAG.has(game()) || main.querySelector('.tvtip')) return; const w = main.querySelector('.gwrap'); if (!w) return;
    const t = el('div', 'gtext sm tvtip', game() === 'flow' ? tr('Pilot: OK na kropce, strzałkami prowadź linię, OK kończy.', 'Remote: OK on a dot, guide the line with the arrows, OK to finish.') : tr('Pilot: OK na pierwszej literze, strzałkami do ostatniej, OK zaznacza słowo.', 'Remote: OK on the first letter, arrows to the last one, OK marks the word.'));
    (w.children[1] && getComputedStyle(w).flexDirection === 'row' ? w.children[1] : w).append(t);
  }
  const fresh = () => { if (game() !== last) { last = game(); live = hold = false; at = null; } if (tvGame()) { paint(); tip(); } };
  new MutationObserver(fresh).observe(main, { childList: true, subtree: true }); fresh();
  document.addEventListener('focusin', e => { const b = board(), on = !!b && tvGame() && e.target === b; if (on !== live) { live = on; if (!on && hold) { hold = false; const c = cells().find(x => id(x) === at); if (c) send('pointerup', c); } paint(); } });
  addEventListener('pointerdown', e => { if (e.pointerId !== 99 && live) { live = hold = false; paint(); if (document.activeElement) document.activeElement.blur(); } }, true);
  addEventListener('keydown', e => {
    if (!$('#modal').hidden || e.ctrlKey || e.metaKey || e.altKey) return; const a = document.activeElement, d = DIR[e.key];
    if (e.key === 'Enter' && a && a.closest && a.closest('.card') && main.contains(a)) { // karta: OK = stuknięcie
      e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) { const c = a.closest('.card'); send('pointerdown', c); send('pointerup', c); } return;
    }
    if (!live || a !== board()) return; const c = cells(), cur = c.find(x => id(x) === at); if (!cur) return;
    if (d) {
      const [x, y] = mid(cur); let best = null, low = Infinity;
      for (const o of c) { if (o === cur) continue; const [ox, oy] = mid(o), dx = ox - x, dy = oy - y, go = d[0] ? dx * d[0] : dy * d[1], side = Math.abs(d[0] ? dy : dx); if (go < 4 || side > cur.offsetWidth * .6) continue; if (go + side < low) { low = go + side; best = o; } }
      if (!best) { if (hold) { e.preventDefault(); e.stopImmediatePropagation(); } return; } // z brzegu planszy pilot idzie dalej, do przycisków
      e.preventDefault(); e.stopImmediatePropagation(); at = id(best); if (hold) send('pointermove', best); paint(); return;
    }
    if (e.key !== 'Enter' && e.key !== ' ') return; e.preventDefault(); e.stopImmediatePropagation(); if (e.repeat) return;
    if (TAP.has(game())) { send('pointerdown', cur); const n = cells().find(x => id(x) === at); if (n) send('pointerup', n); }
    else if (!hold) { hold = true; send('pointerdown', cur); } else { hold = false; send('pointerup', cur); }
    paint();
  }, true);
})();
