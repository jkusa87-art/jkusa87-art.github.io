/* Termo S0-40 – widok zapisanych pomiarów w przeglądarce. GPL-3.0, (C) 2026 PakerSoft (pakersoft.com) */
(function () {
  'use strict';
  var C = window.TermoCore, T = window.TERMO_TEXT, PAL = window.TERMO_PALETTES, root = document.documentElement;
  var CODES = Object.keys(T.open), $ = function (id) { return document.getElementById(id); };
  function readStore(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function store(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* tylko wygoda */ } }
  var saved = readStore('paker-lang'), sys = (navigator.language || 'en').slice(0, 2).toLowerCase();
  var lang = CODES.indexOf(saved) >= 0 ? saved : CODES.indexOf(sys) >= 0 ? sys : 'en';
  root.lang = lang;
  var t = function (k) { return (T[k] && (T[k][lang] || T[k].en)) || k; };
  var num = function (v) { return v.toLocaleString(lang, { minimumFractionDigits: 1, maximumFractionDigits: 1, useGrouping: false }); };

  var canvas = $('view'), stage = $('stage');
  var s = { frame: null, raw: null, name: '', camera: '', demo: false, range: null, emis: 0, rot: 0, pal: +readStore('termo-palette') || 0,
    areaMode: false, area: null, drag: null, point: null, full: false, dst: null };
  if (!PAL[s.pal]) s.pal = 0;

  document.querySelectorAll('[data-t]').forEach(function (e) { e.textContent = t(e.dataset.t); });
  $('exit').title = $('exit').ariaLabel = t('fullscreen_exit');
  PAL.forEach(function (p, i) { $('palette').add(new Option(p.name, i)); });
  $('palette').title = $('palette').ariaLabel = t('palette'); $('emis').ariaLabel = t('emissivity');
  $('palette').value = s.pal;

  /* ---- obrót: "sensor" = piksel z pliku, "display" = po obrocie (jak w aplikacji) */
  function dims(f) { return s.rot % 2 ? [f.h, f.w] : [f.w, f.h]; }
  function toDisplay(f, x, y) { return s.rot === 1 ? [f.h - 1 - y, x] : s.rot === 2 ? [f.w - 1 - x, f.h - 1 - y] : s.rot === 3 ? [y, f.w - 1 - x] : [x, y]; }
  function toSensor(f, x, y) { return s.rot === 1 ? [y, f.h - 1 - x] : s.rot === 2 ? [f.w - 1 - x, f.h - 1 - y] : s.rot === 3 ? [f.w - 1 - y, x] : [x, y]; }

  var bmp = document.createElement('canvas');
  function renderBitmap() {
    var f = s.frame, d = dims(f), g, img, pal = PAL[s.pal].rgb, span = f.max - f.min;
    bmp.width = d[0]; bmp.height = d[1]; g = bmp.getContext('2d'); img = g.createImageData(d[0], d[1]);
    for (var y = 0; y < f.h; y++) for (var x = 0; x < f.w; x++) {
      var i = span > 0 ? Math.min(255, Math.floor((f.t[y * f.w + x] - f.min) * 255 / span)) * 3 : 0, p = toDisplay(f, x, y), o = (p[1] * d[0] + p[0]) * 4;
      img.data[o] = pal[i]; img.data[o + 1] = pal[i + 1]; img.data[o + 2] = pal[i + 2]; img.data[o + 3] = 255;
    }
    g.putImageData(img, 0, 0);
  }

  function areaStats(f, a) {
    var lo = Infinity, hi = -Infinity, sum = 0, n = 0;
    for (var y = a[1]; y <= a[3]; y++) for (var x = a[0]; x <= a[2]; x++) { var v = f.t[y * f.w + x]; lo = Math.min(lo, v); hi = Math.max(hi, v); sum += v; n++; }
    return t('max') + ' ' + num(hi) + '  ' + t('min') + ' ' + num(lo) + '  ' + t('avg') + ' ' + num(sum / n) + '°C';
  }

  /** Rysuje obraz ze znacznikami; k = skala napisów, stretch = na całą powierzchnię. Zwraca prostokąt obrazu. */
  function draw(g, W, H, k, stretch, withStatus) {
    var f = s.frame, d = dims(f), barW = 58 * k, sh = withStatus ? 26 * k : 0, aw = W - barW, ah = H - sh;
    var sc = Math.min(aw / d[0], ah / d[1]), r = stretch ? [0, 0, W, ah] : [(aw - d[0] * sc) / 2, (ah - d[1] * sc) / 2, d[0] * sc, d[1] * sc];
    var right = stretch ? W - barW - 6 * k : r[0] + r[2];
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(bmp, r[0], r[1], r[2], r[3]);
    g.lineJoin = 'round'; g.textBaseline = 'alphabetic';
    function pos(x, y, c) { var p = toDisplay(f, x, y); return [r[0] + (p[0] + c) * r[2] / d[0], r[1] + (p[1] + c) * r[3] / d[1]]; }
    function text(str, x, y, color, size) {
      g.font = '700 ' + size * k + 'px system-ui, sans-serif'; g.lineWidth = 4 * k; g.strokeStyle = '#000'; g.fillStyle = color;
      g.strokeText(str, x, y); g.fillText(str, x, y);
    }
    function marker(x, y, color, v) {
      var p = pos(x, y, 0.5), q = 10 * k;
      [['#000', 5], [color, 2.5]].forEach(function (z) {
        g.strokeStyle = z[0]; g.lineWidth = z[1] * k; g.beginPath(); g.moveTo(p[0] - q, p[1]); g.lineTo(p[0] + q, p[1]); g.moveTo(p[0], p[1] - q); g.lineTo(p[0], p[1] + q); g.stroke();
      });
      var str = num(v) + '°C'; g.font = '700 ' + 15 * k + 'px system-ui, sans-serif';
      var tw = g.measureText(str).width, tx = p[0] + q, ty = p[1] - q;
      if (tx + tw > right) tx = Math.min(p[0] - q, right) - tw;
      if (ty - 15 * k < r[1]) ty = p[1] + q + 15 * k;
      text(str, tx, ty, color, 15);
    }
    if (s.area) {
      var a = toDisplay(f, s.area[0], s.area[1]), b = toDisplay(f, s.area[2], s.area[3]);
      var x0 = r[0] + Math.min(a[0], b[0]) * r[2] / d[0], x1 = r[0] + (Math.max(a[0], b[0]) + 1) * r[2] / d[0];
      var y0 = r[1] + Math.min(a[1], b[1]) * r[3] / d[1], y1 = r[1] + (Math.max(a[1], b[1]) + 1) * r[3] / d[1];
      [['#000', 4], ['#0f0', 2]].forEach(function (z) { g.strokeStyle = z[0]; g.lineWidth = z[1] * k; g.strokeRect(x0, y0, x1 - x0, y1 - y0); });
      var st = areaStats(f, s.area); g.font = '700 ' + 14 * k + 'px system-ui, sans-serif';
      text(st, Math.max(r[0], Math.min(x0, right - g.measureText(st).width)), y0 - 20 * k > r[1] ? y0 - 6 * k : y1 + 18 * k, '#0f0', 14);
    }
    marker(f.iMax % f.w, Math.floor(f.iMax / f.w), '#ff3030', f.max);
    marker(f.iMin % f.w, Math.floor(f.iMin / f.w), '#00a0ff', f.min);
    marker(f.w >> 1, f.h >> 1, '#fff', f.t[(f.h >> 1) * f.w + (f.w >> 1)]);
    if (s.point && !s.areaMode) marker(s.point[0], s.point[1], '#0f0', f.t[s.point[1] * f.w + s.point[0]]);
    var pad = stretch ? 20 * k : 0, top = r[1] + pad, hgt = r[3] - 2 * pad, bx = W - barW + 4 * k, pal = PAL[s.pal].rgb;
    var gr = g.createLinearGradient(0, top, 0, top + hgt);
    for (var i = 0; i <= 32; i++) { var c = Math.round(255 - i * 255 / 32) * 3; gr.addColorStop(i / 32, 'rgb(' + pal[c] + ',' + pal[c + 1] + ',' + pal[c + 2] + ')'); }
    g.fillStyle = gr; g.fillRect(bx, top, 14 * k, hgt);
    for (i = 0; i < 5; i++) text(num(f.max - i / 4 * (f.max - f.min)), bx + 17 * k, Math.min(Math.max(top + hgt * i / 4, top + 11 * k), top + hgt), '#fff', 11);
    if (withStatus) text(statusText(), 8 * k, H - 8 * k, '#fff', 12);
    return r;
  }

  function statusText() {
    var f = s.frame, parts = [];
    if (s.demo) parts.push(t('demo_note')); else parts.push(s.camera || s.name);
    parts.push(t('min') + ' ' + num(f.min), t('max') + ' ' + num(f.max), t('avg') + ' ' + num(f.mean), t('center') + ' ' + num(f.t[(f.h >> 1) * f.w + (f.w >> 1)]) + ' °C');
    if (f.emissivity) parts.push('ε ' + f.emissivity.toFixed(2), t(f.range[0] === 1 ? 'range_normal' : 'range_high'));
    return parts.join('   ');
  }

  function paint() {
    if (!s.frame) return;
    var ratio = window.devicePixelRatio || 1, w = Math.max(1, Math.round(canvas.clientWidth * ratio)), h = Math.max(1, Math.round(canvas.clientHeight * ratio));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    s.dst = draw(canvas.getContext('2d'), w, h, ratio * (canvas.clientWidth < 480 ? 0.8 : 1), s.full, false).map(function (v) { return v / ratio; });
  }

  function update() {
    var f = s.frame, on = !!f;
    $('empty').hidden = on; canvas.hidden = !on;
    document.querySelectorAll('[data-need]').forEach(function (e) { e.disabled = !on || (e.dataset.need === 'raw' && !s.raw); });
    $('area').classList.toggle('on', s.areaMode); $('area').setAttribute('aria-pressed', s.areaMode);
    var high = !!(f && f.range && f.range[0] !== 1);
    $('range').classList.toggle('on', high); $('range').textContent = t(high ? 'range_high' : 'range');
    $('rotate').textContent = t('rotate') + ' ' + s.rot * 90 + '°';
    canvas.style.touchAction = s.areaMode || s.full ? 'none' : 'manipulation';
    var e = $('emis'), list = [[0, t('emissivity') + ': ' + (f && f.fileEmissivity ? f.fileEmissivity.toFixed(2) + ' (' + t('emis_file') + ')' : '–')]]
      .concat(window.TERMO_MATERIALS.map(function (m) { return [m[1], t(m[0]) + ' ' + m[1].toFixed(2)]; }));
    e.innerHTML = ''; list.forEach(function (o) { e.add(new Option(o[1], o[0])); }); e.value = s.emis;
    if (on) { $('status').textContent = statusText(); renderBitmap(); paint(); }
  }

  function recompute() {
    try { s.frame = C.decode(s.raw, { emissivity: s.emis || undefined, range: s.range || C.RANGE.normal }); }
    catch (err) { fail('invalid_frame'); return; }
    update();
  }
  function fail(key) { $('status').textContent = t(key); $('status').classList.add('bad'); }

  function openFiles(files) {
    files = Array.prototype.slice.call(files); if (!files.length) return;
    $('status').classList.remove('bad');
    Promise.all(files.slice(0, 12).map(function (f) {
      if (/\.txt$/i.test(f.name) && f.size < 20000) return f.text().then(function (x) { return { kind: 'txt', info: C.parseInfo(x), name: f.name }; });
      var g = C.kind(f.size);
      if (!g) return f.size > 700000 ? null : f.arrayBuffer().then(function (b) { var u = C.unpack(b); return u && { kind: 'raw', data: u.raw, info: u.info, name: f.name }; });
      return f.arrayBuffer().then(function (b) { return { kind: g.kind, data: b, name: f.name }; });
    })).then(function (all) {
      var stem = function (n) { return n.replace(/(_C)?\.[^.]+$/, ''); };
      var main = all.find(function (x) { return x && x.kind === 'raw'; }) || all.find(function (x) { return x && x.kind === 'f32'; });
      if (!main) { fail('bad_file'); return; }
      var mate = function (k) { return all.find(function (x) { return x && x.kind === k && stem(x.name) === stem(main.name); }); };
      var info = main.info || (mate('txt') || {}).info, f32 = mate('f32'), frame, range = null;
      try {
        var floats = f32 ? C.fromFloats(f32.data) : null;
        if (main.kind === 'raw') { range = C.detectRange(main.data, info, floats); frame = C.decode(main.data, { range: range || C.RANGE.normal }); }
        else frame = floats;
      } catch (err) { fail('invalid_frame'); return; }
      s.raw = main.kind === 'raw' ? main.data : null; s.frame = frame; s.range = range; s.emis = 0; s.demo = false;
      s.name = stem(main.name); s.camera = info ? info.camera : ''; s.area = s.point = s.drag = null;
      s.rot = info && info.rotation !== null ? ((Math.round(info.rotation / 90) % 4) + 4) % 4 : 0;
      update();
    }).catch(function () { fail('bad_file'); });
  }

  /* ---- wskazywanie punktu i obszaru */
  function hit(e, clamp) {
    var f = s.frame, r = s.dst; if (!f || !r) return null;
    var b = canvas.getBoundingClientRect(), d = dims(f), x = Math.floor((e.clientX - b.left - r[0]) / r[2] * d[0]), y = Math.floor((e.clientY - b.top - r[1]) / r[3] * d[1]);
    if (clamp) { x = Math.max(0, Math.min(d[0] - 1, x)); y = Math.max(0, Math.min(d[1] - 1, y)); }
    else if (x < 0 || y < 0 || x >= d[0] || y >= d[1]) return null;
    return toSensor(f, x, y);
  }
  canvas.addEventListener('pointerdown', function (e) {
    if (s.areaMode) { s.drag = hit(e, true); s.area = null; canvas.setPointerCapture(e.pointerId); } else s.point = hit(e, false);
    paint();
  });
  canvas.addEventListener('pointermove', function (e) {
    if (s.areaMode && s.drag) { var p = hit(e, true), q = s.drag; s.area = [Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[0], q[0]), Math.max(p[1], q[1])]; }
    else if (!s.areaMode && e.pointerType === 'mouse') s.point = hit(e, false); else return;
    paint();
  });
  canvas.addEventListener('pointerup', function () { s.drag = null; var a = s.area; if (a && a[2] - a[0] < 2 && a[3] - a[1] < 2) { s.area = null; paint(); } });
  canvas.addEventListener('pointercancel', function () { s.drag = null; });
  canvas.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse' && !s.areaMode) { s.point = null; paint(); } });

  /* ---- pełny ekran (iPhone nie ma requestFullscreen: zostaje samo okno strony) */
  function full(on) {
    if (on === s.full || (on && !s.frame)) return;
    s.full = on; root.classList.toggle('full', on); $('exit').hidden = !on; update();
    if (on && stage.requestFullscreen) stage.requestFullscreen({ navigationUI: 'hide' }).catch(function () {});
    if (!on && document.fullscreenElement) document.exitFullscreen().catch(function () {});
  }
  document.addEventListener('fullscreenchange', function () { if (!document.fullscreenElement) full(false); else paint(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') full(false); });
  new ResizeObserver(paint).observe(stage);

  /* ---- przyciski */
  var pick = function () { $('file').click(); };
  $('open').onclick = $('open2').onclick = pick;
  $('file').onchange = function () { openFiles(this.files); this.value = ''; };
  $('demo').onclick = function () {
    s.frame = C.demo(); s.raw = null; s.range = null; s.emis = 0; s.demo = true; s.name = 'termo_demo'; s.camera = ''; s.rot = 0; s.area = s.point = null;
    $('status').classList.remove('bad'); update();
  };
  $('rotate').onclick = function () { s.rot = (s.rot + 1) % 4; update(); };
  $('palette').onchange = function () { s.pal = +this.value; store('termo-palette', s.pal); if (s.frame) { renderBitmap(); paint(); } };
  $('emis').onchange = function () { s.emis = +this.value; recompute(); };
  $('range').onclick = function () { s.range = s.frame.range[0] === 1 ? C.RANGE.high : C.RANGE.normal; recompute(); };
  $('area').onclick = function () { s.areaMode = !s.areaMode; if (!s.areaMode) s.area = null; s.point = null; update(); if (s.areaMode) $('status').textContent = t('area_hint'); };
  $('fullscreen').onclick = function () { full(true); };
  $('exit').onclick = function () { full(false); };
  $('snapshot').onclick = function () {
    var c = document.createElement('canvas'); c.width = 1600; c.height = 900; draw(c.getContext('2d'), 1600, 900, 2.2, false, true);
    c.toBlob(function (b) { var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = s.name + '.png'; a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000); }, 'image/png');
  };
  ['dragover', 'drop'].forEach(function (n) {
    document.addEventListener(n, function (e) { e.preventDefault(); document.body.classList.toggle('over', n === 'dragover'); if (n === 'drop') openFiles(e.dataTransfer.files); });
  });
  document.addEventListener('dragleave', function (e) { if (!e.relatedTarget) document.body.classList.remove('over'); });
  update();
})();
