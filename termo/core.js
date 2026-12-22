/* Termo S0-40 – odczyt zapisanych pomiarów. GPL-3.0, (C) 2026 PakerSoft (pakersoft.com)
   Port ThermalMath.kt (wzory: ht301_hacklib, stawel, GPL-3). Bez dostępu do sieci i do kamery. */
(function (root) {
  'use strict';
  var ZEROC = 273.15;
  var SIZES = { 240: 180, 256: 192, 384: 288, 640: 512 };
  var PARAMS = {
    640: { off: 6867, div: 33.8, mul: 3, c0: 390, cm: 7.05 }, 384: { off: 7800, div: 36, mul: 3, c0: 390, cm: 7.05 },
    256: { off: 8617, div: 37.682, mul: 1, c0: 170, cm: 0 }, 240: { off: 7800, div: 36, mul: 1, c0: 390, cm: 7.05 }
  };
  var RANGE = { normal: [1, 0], high: [1.17, -40.9] };

  function atmt(h, t, d) {
    var sqw = Math.sqrt(h * Math.exp(1.5587 + 0.06939 * t - 2.7816e-4 * t * t + 6.8455e-7 * t * t * t)), n = -Math.sqrt(d);
    return 1.9 * Math.exp(n * (0.006569 - 0.002276 * sqw)) - 0.9 * Math.exp(n * (0.01262 - 0.00667 * sqw));
  }
  /** Rodzaj pliku po długości: {kind:'raw'|'f32', w, h} albo null. */
  function kind(bytes) {
    for (var k in SIZES) {
      var w = +k, h = SIZES[k];
      if (bytes === w * (h + 4) * 2) return { kind: 'raw', w: w, h: h };
      if (bytes === w * h * 4) return { kind: 'f32', w: w, h: h };
    }
    return null;
  }
  var MAGIC = '\nTERMO1\n';
  /** Plik .termo z aplikacji na Androida: surowa klatka + znacznik + opis. Zwraca {raw, info} albo null. */
  function unpack(buffer) {
    for (var k in SIZES) {
      var n = +k * (SIZES[k] + 4) * 2;
      if (buffer.byteLength <= n + MAGIC.length || buffer.byteLength > n + 4096) continue;
      var tail = new TextDecoder().decode(new Uint8Array(buffer, n));
      if (tail.indexOf(MAGIC) === 0) return { raw: buffer.slice(0, n), info: parseInfo(tail.slice(MAGIC.length)) };
    }
    return null;
  }
  function finish(w, h, t, extra) {
    var lo = Infinity, hi = -Infinity, iLo = 0, iHi = 0, sum = 0;
    for (var i = 0; i < t.length; i++) {
      var v = t[i];
      if (!isFinite(v)) throw new Error('Invalid temperature at measured pixel');
      if (v < lo) { lo = v; iLo = i; }
      if (v > hi) { hi = v; iHi = i; }
      sum += v;
    }
    var f = { w: w, h: h, t: t, min: lo, max: hi, iMin: iLo, iMax: iHi, mean: sum / t.length };
    for (var k in extra) f[k] = extra[k];
    return f;
  }
  function check(ok, msg) { if (!ok) throw new Error(msg); }
  /** opt.emissivity – inna emisyjność niż w pliku, opt.range – [m, b]. */
  function decode(buffer, opt) {
    opt = opt || {};
    var g = kind(buffer.byteLength); check(g && g.kind === 'raw', 'Incomplete or oversized frame');
    var w = g.w, h = g.h, n = w * h, p = PARAMS[w], dv = new DataView(buffer), base = n + w * p.mul, user = base + 127;
    var u = function (i) { return dv.getUint16(i * 2, true); }, f = function (i) { return dv.getFloat32(i * 2, true); };
    var shut = u(base + 1) / 10 - ZEROC, core = u(base + 2) / 10 - ZEROC, cal00 = u(base);
    var c1 = f(base + 3), c2 = f(base + 5), c3 = f(base + 7), c4 = f(base + 9), c5 = f(base + 11);
    var corr = f(user), refl = f(user + 2), air = f(user + 4), humi = f(user + 6), fileEmiss = f(user + 8), dist = u(user + 10);
    var tfpa = 20 - (u(n + 1) - p.off) / p.div;
    check([c1, c2, c3, c4, c5, tfpa].every(isFinite) && Math.abs(c1) > 1e-12 && shut > -ZEROC && core > -ZEROC, 'Invalid sensor calibration');
    check([corr, refl, air, humi, fileEmiss].every(isFinite) && fileEmiss > 0 && fileEmiss <= 1 && humi >= 0 && humi <= 1 && refl > -ZEROC && air > -ZEROC, 'Invalid environmental metadata');
    var e = opt.emissivity || fileEmiss, m = opt.range || RANGE.normal, d = Math.min(dist, 20), atm = atmt(humi, air, d);
    var sub = (1 - e) * atm * Math.pow(refl + ZEROC, 4) + (1 - atm) * Math.pow(air + ZEROC, 4), den = e * atm;
    check(isFinite(den) && den > 0 && isFinite(sub), 'Invalid atmospheric model');
    var a = c2 / (c1 + c1), b = c2 * c2 / (c1 * c1 * 4), c = c1 * shut * shut + shut * c2, dd = c3 * tfpa * tfpa + c4 * tfpa + c5;
    var off = cal00 - Math.max(Math.trunc(p.c0 - tfpa * p.cm), 0), lut = new Float32Array(16384);
    for (var i = 0; i < 16384; i++) {
      var tot = Math.pow((Math.pow(Math.sqrt(Math.abs(((i - off) * dd + c) / c1 + b)) - a + ZEROC, 4) - sub) / den, 0.25) - ZEROC;
      lut[i] = m[0] * (tot + (d * 0.85 - 1.125) * (tot - air) / 100 + corr) + m[1];
    }
    var t = new Float32Array(n);
    for (i = 0; i < n; i++) t[i] = lut[u(i) & 0x3FFF];
    return finish(w, h, t, { emissivity: e, fileEmissivity: fileEmiss, core: core, range: m });
  }
  function fromFloats(buffer) {
    var g = kind(buffer.byteLength); check(g && g.kind === 'f32', 'Unknown file');
    var dv = new DataView(buffer), t = new Float32Array(g.w * g.h);
    for (var i = 0; i < t.length; i++) t[i] = dv.getFloat32(i * 4, true);
    return finish(g.w, g.h, t, {});
  }
  /** Opis .txt zapisywany obok klatki: "klucz=wartość" (kamera może mieć spacje w nazwie). */
  function parseInfo(text) {
    var r = {}, x = /(\w+)=(.*?)(?=\s+\w+=|\s*$)/g, m;
    while ((m = x.exec(text))) r[m[1]] = m[2].trim();
    var num = function (k) { var v = parseFloat(r[k]); return isFinite(v) ? v : null; };
    return { camera: r.kamera || '', rotation: num('obrot'), range: num('zakresM') !== null && num('zakresB') !== null ? [num('zakresM'), num('zakresB')] : null };
  }
  /** Zakres kamery: z opisu, a gdy go tam nie ma (Windows) – z porównania z zapisanymi temperaturami. */
  function detectRange(raw, info, floats) {
    if (info && info.range) return info.range;
    if (!floats) return null;
    var best = null, bestErr = Infinity;
    ['normal', 'high'].forEach(function (k) {
      var t = decode(raw, { range: RANGE[k] }).t, err = 0;
      for (var i = 0; i < t.length; i += 7) err = Math.max(err, Math.abs(t[i] - floats.t[i]));
      if (err < bestErr) { bestErr = err; best = RANGE[k]; }
    });
    return best;
  }
  function demo() {
    var w = 256, h = 192, t = new Float32Array(w * h), spots = [[70, 60, 26, 14], [150, 110, 40, 9], [205, 50, 12, 22], [110, 150, 18, 6]];
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
      var v = 21 + 2.5 * x / w + 1.5 * Math.sin(y / 30);
      spots.forEach(function (s) { v += s[3] * Math.exp(-((x - s[0]) * (x - s[0]) + (y - s[1]) * (y - s[1])) / (2 * s[2] * s[2])); });
      t[y * w + x] = v;
    }
    return finish(w, h, t, {});
  }
  var api = { SIZES: SIZES, unpack: unpack, RANGE: RANGE, kind: kind, decode: decode, fromFloats: fromFloats, parseInfo: parseInfo, detectRange: detectRange, demo: demo };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.TermoCore = api;
})(this);
