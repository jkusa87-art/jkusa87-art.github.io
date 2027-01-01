/* Okno „Subskrypcje z telefonu” na telewizorze VIDAA. Google nie przyjmuje logowania kodem ze strony, więc loguje się telefon i przysyła samą listę kanałów. */
window.PakerSubsZTelefonu = function (o) {
  'use strict';
  var all = __TEKSTY__, t = all[o.lang] || all.en, got = false;
  var ov = o.modal('<h3></h3><div class="telq"></div><p class="mut" id="tqI"></p><p id="dMsg" role="status"></p><button class="btn sm mx" id="dX"></button>');
  function say(x) { var e = document.getElementById('dMsg'); if (e) e.textContent = x; }
  ov.querySelector('h3').textContent = t.h; document.getElementById('tqI').textContent = t.scan; say(t.wait); var x = document.getElementById('dX'); x.textContent = t.no;
  var link = window.PakerTelefon.tv(function (json) {
    var d; try { d = JSON.parse(json); } catch (e) { return; } if (!d || d.type !== 'subs' || !Array.isArray(d.l)) return;
    var l = d.l.slice(0, 1000).filter(function (c) { return Array.isArray(c) && /^UC[\w-]{22}$/.test(c[0]); }).map(function (c) { var th = String(c[2] || ''); return { kind: 'channel', id: c[0], title: String(c[1] || '').slice(0, 200), thumb: /^[\w\/=.-]{1,300}$/.test(th) ? 'https://yt3.ggpht.com/' + th : '', desc: '' }; });
    if (!l.length) return; got = true; end(); o.done(l);
  }, function () { say(t.ready); });
  var late = setTimeout(function () { if (document.getElementById('dMsg') && document.getElementById('dMsg').textContent === t.wait) say(t.off); }, 20000), tm = setInterval(function () { if (!document.body.contains(ov)) end(); }, 1000);
  function end() { clearTimeout(late); clearInterval(tm); link.stop(); if (ov.parentNode) ov.parentNode.removeChild(ov); }
  var q = window.qrcode(0, 'M'); q.addData('https://pakersoft.com/wideo-tv/telefon/#' + link.key + '.' + o.lang); q.make(); ov.querySelector('.telq').innerHTML = q.createSvgTag({ cellSize: 4, margin: 12, scalable: true });
  ov.onclick = null; x.onclick = end; x.focus();
};
