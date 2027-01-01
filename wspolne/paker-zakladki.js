/* Paker – przesuwanie zakładek palcem. Wspólne dla wszystkich programów: ruch w lewo otwiera następną zakładkę, w prawo poprzednią.
   Działa samo dla paska [role=tablist] z przyciskami [role=tab] (zaznaczona ma aria-selected="true" albo klasę „on”).
   Nie rusza pól, suwaków, rysunków, okienek i list, które same przewijają się w bok. Własny obszar bez przesuwania: atrybut data-bez-przesuwania. */
(function () {
  'use strict';
  if (window.PakerZakladki || !('ontouchstart' in window)) return; window.PakerZakladki = true;
  var from = null, EDGE = 24, NO = 'input,select,canvas,video,audio,iframe,[contenteditable=""],[contenteditable=true],[draggable=true],[data-bez-przesuwania],[role=slider],[role=tablist]';
  function seen(e) { var r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; }
  function box(e) { return e.closest('dialog,[role=dialog],[aria-modal=true],#paker-set'); }
  /* palec zaczął na czymś, co ma własny ruch w bok */
  function own(e) {
    for (; e && e.nodeType === 1 && e !== document.body; e = e.parentElement) {
      if (e.matches(NO) || (e === document.activeElement && e.matches('textarea'))) return true; // w polu z tekstem palec zaznacza, dopiero nieaktywne przepuszcza ruch
      var s = getComputedStyle(e); if (/^(none|pan-y|pinch-zoom)$/.test(s.touchAction)) return true;
      if (e.scrollWidth > e.clientWidth + 2 && /auto|scroll/.test(s.overflowX)) return true;
    }
    return false;
  }
  function tabs(start) {
    var top = box(start), open = [].slice.call(document.querySelectorAll('dialog[open],[role=dialog],[aria-modal=true],#paker-set')).some(seen);
    if (open && !top) return null;
    var all = document.querySelectorAll('[role=tablist]');
    for (var i = 0; i < all.length; i++) {
      if (box(all[i]) !== top || !seen(all[i])) continue;
      var l = [].slice.call(all[i].querySelectorAll('[role=tab]')).filter(function (t) { return !t.disabled && seen(t); });
      if (l.length > 1) return { bar: all[i], list: l };
    }
    return null;
  }
  function active(l) { for (var i = 0; i < l.length; i++) if (l[i].getAttribute('aria-selected') === 'true') return i; for (i = 0; i < l.length; i++) if (l[i].classList.contains('on')) return i; return -1; }
  function move(start, step) {
    var t = tabs(start); if (!t) return; var i = active(t.list), id = t.list[i + step]; if (i < 0 || !id) return;
    var n = [].slice.call(document.querySelectorAll('[role=tab]')).indexOf(id); id.click();
    var now = id.isConnected ? id : document.querySelectorAll('[role=tab]')[n], bar = now && now.closest('[role=tablist]'); if (!bar) return; // program mógł narysować pasek od nowa
    if (now.scrollIntoView) now.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    for (var e = bar.nextElementSibling; e; e = e.nextElementSibling) if (e.animate && !e.matches('#paker-ads,script,style,footer') && getComputedStyle(e).position !== 'fixed') e.animate([{ transform: 'translateX(' + step * 36 + 'px)', opacity: .35 }, { transform: 'none', opacity: 1 }], { duration: 170, easing: 'ease-out' });
  }
  addEventListener('touchstart', function (v) {
    var p = v.touches[0]; from = null;
    if (v.touches.length > 1 || p.clientX < EDGE || p.clientX > innerWidth - EDGE || (window.visualViewport && visualViewport.scale > 1.05) || v.target.nodeType !== 1 || own(v.target)) return; // przy krawędzi Android ma swój gest Wstecz
    from = { x: p.clientX, y: p.clientY, t: Date.now(), e: v.target };
  }, { passive: true, capture: true });
  addEventListener('touchmove', function (v) { if (v.touches.length > 1) from = null; }, { passive: true, capture: true });
  addEventListener('touchcancel', function () { from = null; }, { passive: true, capture: true });
  addEventListener('touchend', function (v) {
    var f = from, p = v.changedTouches[0]; from = null; if (!f || !p) return;
    var x = p.clientX - f.x, y = p.clientY - f.y; if (Math.abs(x) < 60 || Math.abs(x) < 2 * Math.abs(y) || Date.now() - f.t > 800 || String(getSelection()) ) return;
    move(f.e.isConnected ? f.e : document.body, x < 0 ? 1 : -1);
  }, { passive: true, capture: true });
})();
