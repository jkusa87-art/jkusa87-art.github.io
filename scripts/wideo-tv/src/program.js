/* Program na telewizor: otwiera ekran telewizora ze strony pakersoft.com, zamyka go przyciskiem Wstecz i wysyła do Google zapytania logowania.
   GPL-3.0, (C) 2026 PakerSoft (pakersoft.com) */
(function () {
  'use strict';
  var SITE = '__SITE__', PAGE = SITE + '/wideo-tv/app/index.html?tv=1', tizen = window.tizen, lg = window.webOSSystem || window.PalmSystem, f = null, ready = false, late = 0, bad = false;
  var pl = /^pl/i.test(navigator.language || ''), TXT = pl ? { load: 'Wczytuję…', fail: 'Nie udało się połączyć. Sprawdź internet w telewizorze i naciśnij OK, aby spróbować ponownie.' } : { load: 'Loading…', fail: 'Could not connect. Check the TV’s internet connection and press OK to try again.' };
  function say(t) { document.getElementById('t').textContent = t; document.getElementById('s').style.display = t ? '' : 'none'; }
  function exit() { if (tizen) { try { tizen.application.getCurrentApplication().exit(); return; } catch (e) { /* podgląd w przeglądarce */ } } if (lg && lg.platformBack) lg.platformBack(); else window.close(); }
  function start() {
    if (f) f.parentNode.removeChild(f); ready = bad = false; say(TXT.load); clearTimeout(late);
    f = document.createElement('iframe'); f.setAttribute('allow', 'autoplay *; encrypted-media *; fullscreen *'); f.setAttribute('allowfullscreen', ''); f.src = PAGE; f.style.visibility = 'hidden'; document.body.appendChild(f);
    late = setTimeout(function () { if (ready) return; bad = true; if (f) f.parentNode.removeChild(f); f = null; say(TXT.fail); window.focus(); }, 40000);
  }
  function post(m) {
    if (!/^https:\/\/oauth2\.googleapis\.com\/(token|device\/code)$/.test(m.url)) return;
    var x = new XMLHttpRequest(), w = f && f.contentWindow; function back() { if (w) w.postMessage({ paker: 'post', id: m.id, status: x.status || 0, text: x.responseText || '{}' }, SITE); }
    x.open('POST', m.url); x.setRequestHeader('Content-Type', 'application/x-www-form-urlencoded'); x.timeout = 28000; x.onload = x.onerror = x.ontimeout = back; x.send(m.body);
  }
  function youtube(id) { // aplikacja YouTube telewizora; gdy się nie da, zostaje komunikat w programie
    if (!/^[\w-]{11}$/.test(id)) return;
    if (tizen) try { tizen.application.launch('111299001912'); return; } catch (e) { /* brak aplikacji */ }
    if (window.PalmServiceBridge) try { new window.PalmServiceBridge().call('luna://com.webos.applicationManager/launch', JSON.stringify({ id: 'youtube.leanback.v4', params: { contentTarget: 'https://www.youtube.com/tv?v=' + id } })); } catch (e) { /* brak aplikacji */ }
  }
  window.addEventListener('message', function (e) {
    var m = e.data; if (!f || e.source !== f.contentWindow || e.origin !== SITE || !m) return;
    if (m.paker === 'ready') { ready = true; clearTimeout(late); say(''); f.style.visibility = ''; f.contentWindow.focus(); } else if (m.paker === 'exit') exit(); else if (m.paker === 'post') post(m); else if (m.paker === 'yt') youtube(String(m.id));
  });
  window.addEventListener('keydown', function (e) { if (e.keyCode === 10009 || e.keyCode === 461 || e.keyCode === 27) { e.preventDefault(); exit(); } else if (e.keyCode === 13 && bad) start(); else if (ready && f) f.contentWindow.focus(); });
  if (tizen && tizen.tvinputdevice) ['MediaPlay', 'MediaPause', 'MediaPlayPause', 'MediaStop', 'MediaRewind', 'MediaFastForward'].forEach(function (k) { try { tizen.tvinputdevice.registerKey(k); } catch (e) { /* pilot bez tego klawisza */ } });
  start();
})();
