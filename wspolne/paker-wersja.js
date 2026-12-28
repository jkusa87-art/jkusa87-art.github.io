/* Paker – pytanie o nową wersję: „Aktualizuj” albo „Pomiń”. Wspólne dla programów na Androida, Windows, Linuksa i Maca; strona w przeglądarce aktualizuje się sama.
   Zainstalowaną wersję podaje program: data-wersja przy paker-ads.js, window.PakerVersion, PakerAndroid.version(), a na komputerze przedstawia się nią Electron. Bez niej nic się nie dzieje.
   Najnowsze numery są w versions.json na stronie (bez limitów GitHuba). Własne pytanie programu: data-wersja="nie". */
(function () {
  'use strict';
  var opt = (document.currentScript && document.currentScript.dataset) || {}, me = opt.app || '', A = [window.PakerAndroid, window.PakerUi, window.PakerNative].filter(function (x) { return x && typeof x.version === 'function'; })[0] || window.PakerAndroid, SITE = 'https://pakersoft.com/', KEY = 'paker-wersja-pomin', ua = navigator.userAgent;
  var TX = {
    pl: ['Znaleziono nową wersję', 'Dostępna jest wersja {v}, a masz {m}.', 'Aktualizuj', 'Pomiń'], en: ['New version found', 'Version {v} is available, and you have {m}.', 'Update', 'Skip'],
    de: ['Neue Version gefunden', 'Version {v} ist verfügbar, Sie haben {m}.', 'Aktualisieren', 'Überspringen'], fr: ['Nouvelle version trouvée', 'La version {v} est disponible, vous avez la {m}.', 'Mettre à jour', 'Ignorer'],
    es: ['Hay una versión nueva', 'Está disponible la versión {v} y tienes la {m}.', 'Actualizar', 'Omitir'], it: ['Trovata una nuova versione', 'È disponibile la versione {v}, tu hai la {m}.', 'Aggiorna', 'Salta'],
    pt: ['Nova versão encontrada', 'A versão {v} está disponível e você tem a {m}.', 'Atualizar', 'Ignorar'], nl: ['Nieuwe versie gevonden', 'Versie {v} is beschikbaar, u hebt {m}.', 'Bijwerken', 'Overslaan'],
    cs: ['Nalezena nová verze', 'Je dostupná verze {v}, máte {m}.', 'Aktualizovat', 'Přeskočit'], sk: ['Našla sa nová verzia', 'Dostupná je verzia {v}, máte {m}.', 'Aktualizovať', 'Preskočiť'],
    uk: ['Знайдено нову версію', 'Доступна версія {v}, а у вас {m}.', 'Оновити', 'Пропустити'], ru: ['Найдена новая версия', 'Доступна версия {v}, а у вас {m}.', 'Обновить', 'Пропустить'],
    tr: ['Yeni sürüm bulundu', '{v} sürümü hazır, sizdeki sürüm {m}.', 'Güncelle', 'Atla'], zh: ['发现新版本', '最新版本为 {v}，您当前的版本为 {m}。', '更新', '跳过']
  };
  window.PakerWersja = { ask: function (v, m, run, hand) { if (!hand && skipped() === v) return; if (document.getElementById('paker-wersja')) return; ask(v, m, '', run); } }; /* program z własnym pobieraniem: to samo okno, a „Aktualizuj” robi run() */
  if (!me || opt.wersja === 'nie' || /PakerPlay|PakerStore/.test(ua) || window.top !== window) return; /* w Sklepie aktualizuje Sklep */
  var parts = function (s) { return (/^v?(\d+)\.(\d+)\.(\d+)/.exec(s || '') || []).slice(1).map(Number); };
  function newer(a, b) { a = parts(a); b = parts(b); if (a.length < 3 || b.length < 3) return false; for (var i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] > b[i]; return false; }
  function mine() { var v = opt.wersja || window.PakerVersion || ''; try { if (!v && A && typeof A.version === 'function') v = A.version(); } catch (e) { /* starszy program */ } if (!v) { var e = /Gecko\)(?: \S+)*? \S+\/(\d+\.\d+\.\d+)\S* Chrome\/\S+ (?:\S+ )*?Electron\//.exec(ua); v = e ? e[1] : ''; } v = parts(String(v)); return v.length === 3 ? v.join('.') : ''; }
  var os = /; wv\)/.test(ua) || A ? 'android' : /Windows/.test(ua) ? (/ Electron\/22\./.test(ua) ? 'windows7' : 'windows') : /Mac OS X/.test(ua) ? 'mac' : 'linux';
  function go(url) {
    /* Android: Menedżer aplikacji Paker instaluje bez pobierania pliku ręcznie; gdy go nie ma – plik z wydania */
    try { if (os === 'android' && A && typeof A.openManager === 'function' && A.openManager()) return; } catch (e) { /* brak Menedżera */ }
    if (typeof window.PakerUpdate === 'function') { window.PakerUpdate(url); return; } /* program sam pobiera i uruchamia instalator */
    var H = window.PakerHost, t = window.__TAURI__;
    if (t && t.core) t.core.invoke('open_url', { url: url });
    else if (A && typeof A.openUrl === 'function') A.openUrl(url);
    else if (window.paker && typeof window.paker.openUrl === 'function') window.paker.openUrl(url);
    else if (H && H.postMessage) H.postMessage(JSON.stringify({ cmd: 'link', url: url }));
    else { var a = document.createElement('a'); a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer'; document.body.appendChild(a); a.click(); a.remove(); }
  }
  function modal() { var l = document.querySelectorAll('dialog[open],[aria-modal=true]'); for (var i = 0; i < l.length; i++) if (l[i].getClientRects().length) return true; return false; } /* ukryte okno, które program trzyma w stronie, nie przeszkadza */
  function skipped() { try { return localStorage.getItem(KEY) || ''; } catch (e) { return ''; } }
  function busy() { var v = document.querySelectorAll('video,audio'); for (var i = 0; i < v.length; i++) if (v[i].tagName === 'VIDEO' && !v[i].paused) return true; return !!document.fullscreenElement || modal() || document.hidden; }
  function ask(v, m, url, run) {
    var l = (document.documentElement.lang || 'en').toLowerCase().split(/[-_]/)[0], t = TX[l] || TX.en, was = document.activeElement;
    var d = document.createElement('dialog'); d.id = 'paker-wersja'; d.setAttribute('aria-labelledby', 'paker-wersja-t');
    d.style.cssText = 'box-sizing:border-box;width:min(25rem,calc(100vw - 32px));margin:auto;padding:20px;border:1px solid rgba(128,128,128,.5);border-radius:16px;background:#1b1f27;color:#f4f5f7;font:16px/1.45 Roboto,"Segoe UI",system-ui,sans-serif;box-shadow:0 18px 60px rgba(0,0,0,.55);text-align:left';
    var h = document.createElement('h2'), p = document.createElement('p'), row = document.createElement('div'); h.id = 'paker-wersja-t'; h.textContent = t[0]; h.style.cssText = 'margin:0 0 8px;font:700 20px/1.25 inherit;font-size:20px;font-weight:700;color:inherit'; p.textContent = t[1].replace('{v}', v).replace('{m}', m); p.style.cssText = 'margin:0 0 18px;color:#c9ced8';
    row.style.cssText = 'display:flex;flex-wrap:wrap;gap:10px;justify-content:flex-end';
    function b(text, main, run) { var x = document.createElement('button'); x.type = 'button'; x.textContent = text; x.style.cssText = 'min-height:46px;padding:0 20px;border-radius:12px;font:600 16px/1.2 inherit;font-size:16px;font-weight:600;cursor:pointer;border:1px solid ' + (main ? '#f97316;background:#f97316;color:#110b04' : 'rgba(160,160,160,.6);background:transparent;color:#f4f5f7'); x.onclick = function () { shut(); run(); }; row.appendChild(x); return x; }
    function shut() { if (d.open) d.close(); d.remove(); if (was && was.isConnected && was.focus) was.focus(); }
    b(t[3], false, function () { try { localStorage.setItem(KEY, v); } catch (e) { /* tryb prywatny */ } }); var yes = b(t[2], true, run || function () { go(url); });
    d.addEventListener('cancel', function (e) { e.preventDefault(); shut(); }); /* Wstecz: zapytamy przy następnym uruchomieniu */
    d.appendChild(h); d.appendChild(p); d.appendChild(row); document.body.appendChild(d); if (d.showModal) d.showModal(); else d.setAttribute('open', ''); yes.focus();
  }
  setTimeout(function () {
    var m = mine(); if (!m) return;
    fetch(SITE + 'versions.json', { cache: 'no-cache', credentials: 'omit' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
      var a = j && j.apps && j.apps[me], url = a && a.files && a.files[os]; if (!a || !url || url.indexOf('https://github.com/jkusa87-art/') !== 0 || !newer(a.version, m)) return;
      if (skipped() === a.version) return;
      var w = setInterval(function () { if (busy()) return; clearInterval(w); ask(a.version, m, url); }, 1500);
    }).catch(function () { /* bez internetu pytamy następnym razem */ });
  }, 6000);
})();
