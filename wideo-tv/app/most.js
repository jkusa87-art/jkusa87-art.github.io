/* Programy Paker na telewizorach Hisense, Toshiba i innych z systemem VIDAA: przycisk Wstecz i wyjście z programu.
   Ten sam plik leży w IPTV-by-Paker (tv/src), Radio-by-Paker (tv/src) i na stronie (scripts/wideo-tv/src). GPL-3.0, (C) 2026 PakerSoft (pakersoft.com) */
(function () {
  'use strict';
  var menu = /[?&]menu=1/.test(location.search), last = 0, back = null, MENU = location.hostname === 'pakersoft.com' ? '/vidaa/' : 'https://pakersoft.com/vidaa/'; // z komputera w domu też wraca do wyboru programów
  function exit() {
    if (menu) { location.replace(MENU); return; } // otwarty z naszej strony: wraca do wyboru programów
    try { if (window.Hisense_Exit) window.Hisense_Exit(); } catch (e) { /* starszy telewizor */ }
    window.close(); // zainstalowany: tak telewizor zamyka program
    setTimeout(function () { location.replace(MENU); }, 600); // zwykła karta przeglądarki nie daje się zamknąć
  }
  function guard() { try { history.pushState({ vidaa: 1 }, ''); } catch (e) { /* bez historii */ } }
  function step() { var t = Date.now(); if (t - last < 250) return; last = t; if (back) back(); } // telewizor potrafi wysłać i klawisz, i krok w historii
  window.PakerVidaa = {
    exit: exit,
    /* f() zamyka jedno okno albo wychodzi z programu */
    onBack: function (f) { back = f; guard(); window.addEventListener('popstate', function () { guard(); step(); }); }
  };
  window.addEventListener('keydown', function (e) {
    if (!back || !e.isTrusted || [8, 27, 461, 10009].indexOf(e.keyCode) < 0) return;
    e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) step();
  }, true);
})();
/* Całe Twoje Wideo i Muzyka by Paker na telewizorach Samsung (Tizen) i LG (webOS): pilot, stały układ 960 × 540 powiększony do ekranu i rozmowa z programem w telewizorze.
   Strona działa w ramce programu z telewizora (src/program.js). GPL-3.0, (C) 2026 PakerSoft (pakersoft.com) */
(function () {
  'use strict';
  var H = document.documentElement, top = window.parent === window, from = '', real = {};
  try { from = top ? '' : (location.ancestorOrigins || [])[0] || ''; } catch (e) { /* stara przeglądarka */ }
  if (/^https?:/.test(from) && from !== location.origin && !/^http:\/\/(localhost|127\.0\.0\.1)(:|$)/.test(from)) { window.stop(); H.innerHTML = ''; throw new Error('obca strona'); } // cudza strona nie może nas osadzić i podglądać logowania
  var shell = !top && /^(file|app|wgt|widget):/.test(from); // tylko prawdziwy program z telewizora dostaje dane logowania do przekazania
  var vidaa = top && /[?&]vidaa=1/.test(location.search) && window.PakerVidaa;
  window.PakerTv = true; window.PakerTvApp = { shell: shell, name: vidaa ? 'vidaa' : '' };
  function tell(m) { if (!top) window.parent.postMessage(m, '*'); }

  /* ---------- układ jak na Androidzie: 960 × 540 punktów, a przeglądarka powiększa je do prawdziwego ekranu ---------- */
  ['innerWidth', 'innerHeight', 'devicePixelRatio'].forEach(function (n) { var d = Object.getOwnPropertyDescriptor(window, n); real[n] = d && d.get ? function () { return d.get.call(window); } : function () { return d ? d.value : 1; }; });
  function zoom() { return Math.max(.5, Math.min(real.innerWidth() / 960, real.innerHeight() / 540)); }
  Object.defineProperty(window, 'innerWidth', { configurable: true, get: function () { return Math.round(real.innerWidth() / zoom()); } });
  Object.defineProperty(window, 'innerHeight', { configurable: true, get: function () { return Math.round(real.innerHeight() / zoom()); } });
  Object.defineProperty(window, 'devicePixelRatio', { configurable: true, get: function () { return real.devicePixelRatio() * zoom(); } });
  function fit() { H.style.zoom = zoom(); } fit(); window.addEventListener('resize', fit);
  function flexGap() { var a = document.createElement('div'); a.style.cssText = 'display:flex;flex-direction:column;row-gap:1px;position:absolute;visibility:hidden;zoom:1'; a.appendChild(document.createElement('div')); a.appendChild(document.createElement('div')); H.appendChild(a); var ok = a.scrollHeight >= 1; a.parentNode.removeChild(a); return ok; }
  if (!flexGap()) H.classList.add('nogap');

  /* ---------- logowanie kodem: Google nie wpuszcza tych zapytań ze strony, więc wysyła je program w telewizorze ---------- */
  var wait = {}, n = 0, ask = window.fetch;
  window.fetch = function (u, o) {
    var url = String(u && u.url || u);
    if (!shell || !/^https:\/\/oauth2\.googleapis\.com\/(token|device\/code)$/.test(url)) return ask.apply(this, arguments);
    return new Promise(function (ok, no) {
      var id = ++n, t = setTimeout(function () { delete wait[id]; no(new Error('czas')); }, 30000);
      wait[id] = function (m) { clearTimeout(t); if (!m.status) { no(new Error('siec')); return; } ok({ status: m.status, ok: m.status < 300, json: function () { return new Promise(function (r) { r(JSON.parse(m.text)); }); } }); };
      tell({ paker: 'post', id: id, url: url, body: String(o && o.body || '') });
    });
  };
  window.addEventListener('message', function (e) { var m = e.data; if (top || e.source !== window.parent || !m || m.paker !== 'post' || !wait[m.id]) return; var f = wait[m.id]; delete wait[m.id]; f(m); });

  /* film, którego autor nie pozwala osadzać: spróbuj w aplikacji YouTube telewizora */
  window.open = function (u) { var v = /[?&]v=([\w-]{11})/.exec(String(u)); if (v && vidaa) location.href = 'https://www.youtube.com/watch?v=' + v[1]; else if (v) tell({ paker: 'yt', id: v[1] }); return null; };

  /* ---------- pilot ---------- */
  function leave() { if (vidaa) { vidaa.exit(); return; } if (top) { window.close(); return; } tell({ paker: 'exit' }); }
  function el(q) { return document.querySelector(q); }
  function key(k) { document.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true })); }
  function press(e) {
    var c = e.keyCode, bar = el('#tvBar');
    if (c === 10009 || c === 461 || vidaa && c === 8) { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat && (!window.tvBack || window.tvBack() === false)) leave(); return; }
    if (c === 10252 || c === 463 || c === 415 || c === 19 || c === 413) { e.preventDefault(); e.stopImmediatePropagation(); if (bar && !e.repeat) { el('#tvPlay').click(); if (!el('#watch').classList.contains('on')) key('ArrowDown'); } return; }
    if (c === 417 || c === 412) { e.preventDefault(); e.stopImmediatePropagation(); if (bar) { if (el('#watch').classList.contains('on')) bar.focus(); key(c === 417 ? 'ArrowRight' : 'ArrowLeft'); } }
  }
  window.addEventListener('keydown', press, true);
  document.addEventListener('visibilitychange', function () { var b = el('#tvPlay'); if (document.hidden && b && b.getAttribute('data-p') === 'true') b.click(); });
  window.addEventListener('load', function () { window.focus(); tell({ paker: 'ready' }); });
})();
