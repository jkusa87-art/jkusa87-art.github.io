/* Całe Twoje Wideo i Muzyka na telewizory Samsung i LG: node scripts/wideo-tv/build.js (wcześniej npm ci w tym folderze)
   Z plików wideo/ powstaje wideo-tv/app/ (to samo w składni starszych telewizorów), a z src/program.* powstają Wideo-Samsung.wgt i Wideo-LG.ipk.
   Po każdej zmianie w wideo/ trzeba zbudować to jeszcze raz; pakietów nie trzeba wtedy instalować od nowa. SITE=http://localhost:8000 – pakiety do prób. */
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const root = path.join(__dirname, '../..'), out = path.join(__dirname, 'out'), shared = path.join(root, 'wideo'), app = path.join(root, 'wideo-tv/app');
const mod = path.join(__dirname, 'node_modules'), esbuild = require(path.join(mod, 'esbuild')), regexpu = require(path.join(mod, 'regexpu-core'));
const version = require('./package.json').version, SITE = process.env.SITE || 'https://pakersoft.com', read = (f) => fs.readFileSync(f, 'utf8'), src = (f) => read(path.join(__dirname, 'src', f));
/* \p{L} w wyrażeniach zna dopiero Chromium 64: każde takie wyrażenie zamieniamy na listę liter */
const acorn = require(path.join(mod, 'acorn'));
function letters(code) {
  let out = '', at = 0;
  for (const t of acorn.tokenizer(code, { ecmaVersion: 'latest' })) if (t.type.label === 'regexp' && /\\p\{/i.test(t.value.pattern)) {
    out += code.slice(at, t.start) + `/${regexpu(t.value.pattern, t.value.flags, { unicodePropertyEscapes: 'transform' })}/${t.value.flags}`; at = t.end;
  }
  return out + code.slice(at);
}
const js = (code) => { const c = esbuild.transformSync(letters(code), { loader: 'js', target: 'es2015', charset: 'utf8' }).code; if (/\\p\{[A-Z]/.test(c)) throw new Error('\\p{…} nie działa na starych telewizorach'); return c; };

/* Styl: esbuild nie rozpisuje :is() i min(), a stara przeglądarka wyrzuca wtedy całą regułę */
function split(s) { const a = []; let d = 0, w = ''; for (const c of s) { if (c === '(') d++; if (c === ')') d--; if (c === ',' && !d) { a.push(w); w = ''; } else w += c; } return a.concat(w).map((x) => x.trim()); }
function flat(sel) {
  const i = sel.indexOf(':is('); if (i < 0) return [sel];
  let d = 0, e = i + 3; for (; e < sel.length; e++) { if (sel[e] === '(') d++; if (sel[e] === ')' && !--d) break; }
  return [].concat(...split(sel.slice(i + 4, e)).map((x) => flat(sel.slice(0, i) + x + sel.slice(e + 1))));
}
/* min(), max() i clamp() bez wyboru: pierwsza wartość, a w clamp() środkowa */
function plain(v) {
  for (let m; (m = /\b(min|max|clamp)\(/.exec(v));) { let d = 0, e = m.index + m[1].length; for (; e < v.length; e++) { if (v[e] === '(') d++; if (v[e] === ')' && !--d) break; } v = v.slice(0, m.index) + split(v.slice(m.index + m[0].length, e)).filter((x) => m[1] !== 'min' || x !== '100%')[m[1] === 'clamp' ? 1 : 0] + v.slice(e + 1); }
  return v;
}
function css(text) {
  text = text.replace(/\/\*[^]*?\*\//g, '').replace(/([^{}]+)\{([^{}]*)\}/g, (all, sel, body) => {
    if (/^\s*(@|from|to|\d+%)/.test(sel)) return all;
    const list = [].concat(...split(sel.trim()).map(flat)), old = list.filter((s) => !/:has\(|:focus-visible/.test(s)); let fresh = list.filter((s) => !old.includes(s));
    body = body.split(';').map((x) => { const m = /^\s*([\w-]+)\s*:([^]*)$/.exec(x); if (!m || !/\b(min|max|clamp)\(/.test(m[2])) return x; const v = plain(m[2]); return m[1].startsWith('--') || /calc\(/.test(m[2]) ? `${m[1]}:${v}` : `${m[1]}:${v};${x}`; }).join(';');
    body = body.replace(/display:\s*grid;\s*place-items:\s*center/, 'display: flex; align-items: center; justify-content: center').replace(/hsl\(((?:[^,%])+?) ([\d.]+%) ([\d.]+%)\)/g, 'hsl($1, $2, $3)');
    const g = body.match(/(?:^|;)\s*gap:\s*(\d+px)/), flex = /display:\s*(inline-)?flex/.test(body), grid = /display:\s*grid/.test(body);
    let r = '';
    if (old.length) r += `${old.join(', ')} {${body}}\n`;
    /* :focus-visible zna dopiero Chromium 86 (Samsung od 2022 roku), a na telewizorze jest tylko pilot, więc wystarcza :focus */
    fresh = fresh.map((s) => s.replace(/:focus-visible/g, ':focus'));
    for (const s of fresh) r += `${s} {${body}}\n`; // osobno, bo nieznany selektor unieważnia całą listę
    if (g && !grid && old.length) { const col = /flex-direction:\s*column/.test(body); r += old.map((s) => `${/^html\b/.test(s) ? s.replace(/^html/, 'html.nogap') : 'html.nogap ' + s} > * + *`).join(', ') + ` { ${col ? 'margin-top' : 'margin-left'}: ${g[1]}; }\n`; }
    return r;
  });
  return esbuild.transformSync(text, { loader: 'css', target: ['chrome53'], charset: 'utf8' }).code;
}

/* powiększona strona ma stałe 960 × 540 punktów, a jednostki ekranu liczyłyby się drugi raz */
const units = (t) => t.replace(/(-?[\d.]+)d?v(h|w)\b/g, (m, n, d) => +(n * (d === 'h' ? 5.4 : 9.6)).toFixed(2) + 'px');

fs.rmSync(app, { recursive: true, force: true }); fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(app, { recursive: true }); fs.mkdirSync(out);
const JS = ['paker-theme.js', 'i18n.js', 'auth-policy.js', 'api-policy.js', 'tv.js', 'suggest.js', 'foryou.js', 'voice.js', 'app.js'];
/* VIDAA (Hisense) otwiera wideo-tv/app jako zwykłą stronę z ?vidaa=1, a Google nie przyjmuje logowania kodem ze strony: loguje się telefon (wideo-tv/telefon) i przysyła samą listę kanałów */
const ONLY = "window.PakerTvApp && window.PakerTvApp.name === 'vidaa'", PATCH = {
  'tv.js': [["const LIB = [['playlists', 'Playlisty'], ['history', 'Historia'], ['liked', 'Polubione']];", `const LIB = [['playlists', 'Playlisty'], ['history', 'Historia'], ['liked', 'Polubione']].filter((x) => x[0] === 'history' || !(${ONLY}));`],
    ["paintRail(); const on = C.signedIn(),", `paintRail(); const on = ${ONLY} ? !!C.store.get('tvsubs', []).length : C.signedIn(),`]],
  'app.js': [["  function signIn() {\n", `  const tvSubs = () => (${ONLY} ? store.get('tvsubs', []) : []);
  function signInPhone() {
    const open = () => window.PakerSubsZTelefonu({ modal, lang: LANG, done: (l) => { store.set('tvsubs', l); store.del('shelf'); subsCache = null; toast(T('Gotowe')); go('subs', null, true); } });
    if (window.PakerSubsZTelefonu) { open(); return; } const s = document.createElement('script'); s.src = '__TELEFON__'; s.onload = open; s.onerror = () => toast(T('Nie udało się połączyć z Google. Spróbuj ponownie.')); document.head.appendChild(s);
  }
  function signIn() {
    if (${ONLY}) { signInPhone(); return; }
`],
    ["auth = null; profile = null; subsCache = null; store.del('auth'); store.del('tvr');", "auth = null; profile = null; subsCache = null; store.del('tvsubs'); store.del('auth'); store.del('tvr');"],
    ["    if (subsCache) return subsCache;\n", "    if (subsCache) return subsCache;\n    if (tvSubs().length) return (subsCache = tvSubs());\n"],
    ["if (src.needs === 'login' && !signedIn())", "if (src.needs === 'login' && !signedIn() && !tvSubs().length)"]]
};
const patched = (f) => { let t = read(path.join(shared, f)); for (const [x, y] of PATCH[f] || []) { if (t.split(x).length !== 2) throw new Error(f + ': ' + x); t = t.replace(x, () => y); } return t; };
/* okno z kodem QR: wczytywane dopiero po wybraniu logowania */
const TEL = require('./strona.js'), tel = [fs.readFileSync(path.join(mod, 'tweetnacl/nacl-fast.min.js'), 'utf8'), src('telefon.js'), read(path.join(root, 'wspolne/paker-qr.js')), src('subskrypcje.js').replace('__TEKSTY__', () => JSON.stringify(Object.fromEntries(Object.entries(TEL).map(([l, t]) => [l, { h: t.h, scan: t.scan, wait: t.wait, ready: t.ready, off: t.off, no: t.no }]))))].join('\n;\n');
fs.writeFileSync(path.join(app, 'telefon.js'), tel); const telUrl = 'telefon.js?v=' + require('crypto').createHash('sha1').update(tel).digest('hex').slice(0, 8);
for (const f of JS) fs.writeFileSync(path.join(app, f), js(patched(f).replace('__TELEFON__', telUrl)));
fs.copyFileSync(path.join(shared, 'config.js'), path.join(app, 'config.js'));
const ads = read(path.join(shared, 'paker-ads.js')), a = ads.indexOf('/* Klawiatura telewizora'), b = ads.indexOf('/* Paker – pytanie o nową wersję'); if (a < 0 || b < a) throw new Error('paker-ads.js: brak pilota');
fs.writeFileSync(path.join(app, 'pilot.js'), js(ads.slice(a, b)));
fs.writeFileSync(path.join(app, 'stare.js'), [read(path.join(mod, 'core-js-bundle/minified.js')), read(path.join(mod, 'abortcontroller-polyfill/dist/abortcontroller-polyfill-only.js')), src('dom.js')].join('\n;\n').replace(/\/\/# sourceMappingURL.*$/gm, ''));
fs.writeFileSync(path.join(app, 'most.js'), src('vidaa.js') + src('most.js'));
/* „2 dni temu”: Intl.RelativeTimeFormat jest dopiero od Chromium 71, więc gotowe wzory bierzemy z Node */
const langs = Object.keys(require(path.join(shared, 'i18n.js')).NAMES), UNITS = ['year', 'month', 'week', 'day', 'hour', 'minute', 'second'], PL = [1, 2, 5, 11, 21, 22];
const rel = (o) => Object.fromEntries(langs.map((l) => { const r = new Intl.RelativeTimeFormat(l, o); return [l, UNITS.map((u) => PL.map((n) => r.format(-n, u).replace(String(n), '#')).join('|'))]; })), day = (o) => Object.fromEntries(langs.map((l) => { const r = new Intl.RelativeTimeFormat(l, { numeric: 'auto', ...o }); return [l, [r.format(0, 'day'), r.format(-1, 'day')]]; }));
fs.writeFileSync(path.join(app, 'czas.js'), `(function(){if(!window.Intl||Intl.RelativeTimeFormat)return;var L=${JSON.stringify(rel({}))},S=${JSON.stringify(rel({ style: 'short' }))},N=${JSON.stringify(rel({ style: 'narrow' }))},A=${JSON.stringify(day({}))},U=${JSON.stringify(UNITS)};
Intl.RelativeTimeFormat=function(l,o){l=String([].concat(l)[0]).slice(0,2);var D=o&&o.style==='short'?S:o&&o.style==='narrow'?N:L,d=D[l]||D.en,a=A[l]||A.en;this.format=function(v,u){u=u.replace(/s$/,'');var n=Math.abs(Math.round(v)),e=n%10,h=n%100,i=n===1?0:n===2?1:h>10&&h<15?3:e===1?4:e>1&&e<5?5:2;if(u==='day'&&o&&o.numeric==='auto'&&n<2)return a[n];return d[U.indexOf(u)].split('|')[i].replace('#',n);};};})();\n`);
fs.writeFileSync(path.join(app, 'style.css'), units(css(read(path.join(shared, 'style.css'))) + '\n' + css(read(path.join(shared, 'tv.css')))) + '\n' + src('tv.css'));
for (const f of ['icon.png', 'muzyka.png', 'anim.webp']) fs.copyFileSync(path.join(shared, f), path.join(app, f));
fs.copyFileSync(path.join(__dirname, 'THIRD-PARTY-NOTICES.txt'), path.join(app, 'THIRD-PARTY-NOTICES.txt'));
const v = (f) => f + '?v=' + require('crypto').createHash('sha1').update(fs.readFileSync(path.join(app, f))).digest('hex').slice(0, 8), tag = (f) => `<script src="${v(f)}"></script>`; // nowa zawartość = nowy adres, bo telewizory długo trzymają stare pliki
fs.writeFileSync(path.join(app, 'index.html'), `<!doctype html>
<html lang="pl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Całe Twoje Wideo i Muzyka by Paker</title><meta name="robots" content="noindex"><meta name="referrer" content="strict-origin-when-cross-origin"><link rel="icon" href="icon.png">
${tag('stare.js')}${tag('czas.js')}${tag('most.js')}<link rel="stylesheet" href="${v('style.css')}">${tag('paker-theme.js')}</head>
<body><div id="app"></div>${['config.js', ...JS.slice(1, -1)].map(tag).join('')}${tag('app.js')}${tag('pilot.js')}</body></html>
`);

for (const kind of ['samsung', 'lg']) {
  const d = path.join(out, kind); fs.mkdirSync(d); fs.writeFileSync(path.join(d, 'index.html'), src('program.html').replace('__WEBAPIS__', kind === 'samsung' ? '<script src="$WEBAPIS/webapis/webapis.js"></script>' : ''));
  fs.writeFileSync(path.join(d, 'program.js'), src('program.js').replace('__SITE__', SITE)); fs.copyFileSync(path.join(shared, 'icon.png'), path.join(d, 'icon.png')); fs.copyFileSync(path.join(__dirname, 'LICENSE.txt'), path.join(d, 'LICENSE.txt'));
}
fs.writeFileSync(path.join(out, 'samsung/config.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<widget xmlns="http://www.w3.org/ns/widgets" xmlns:tizen="http://tizen.org/ns/widgets" id="https://pakersoft.com/Video-by-Paker" version="${version}" viewmodes="maximized">
  <tizen:application id="PakerVideo.WideoByPaker" package="PakerVideo" required_version="4.0"/>
  <name>Całe Twoje Wideo i Muzyka by Paker</name>
  <author href="https://pakersoft.com" email="pakersoft@gmail.com">PakerSoft</author>
  <content src="index.html"/>
  <icon src="icon.png"/>
  <access origin="*" subdomains="true"/>
  <feature name="http://tizen.org/feature/screen.size.normal.1080.1920"/>
  <tizen:privilege name="http://tizen.org/privilege/internet"/>
  <tizen:privilege name="http://tizen.org/privilege/tv.inputdevice"/>
  <tizen:privilege name="http://tizen.org/privilege/application.launch"/>
  <tizen:profile name="tv-samsung"/>
  <tizen:setting screen-orientation="landscape" context-menu="disable" background-support="disable" encryption="disable" install-location="auto" hwkey-event="enable"/>
</widget>
`);
for (const n of [80, 130]) fs.copyFileSync(path.join(__dirname, `img/icon${n}.png`), path.join(out, `lg/icon${n}.png`));
fs.writeFileSync(path.join(out, 'lg/appinfo.json'), JSON.stringify({ id: 'com.pakersoft.video', version, vendor: 'PakerSoft', type: 'web', main: 'index.html', title: 'Całe Twoje Wideo i Muzyka by Paker', icon: 'icon80.png', largeIcon: 'icon130.png', bgColor: '#0f0f0f', resolution: '1920x1080', disableBackHistoryAPI: true, requiredACG: [] }, null, 2));
const dst = process.env.SITE ? out : path.join(root, 'wideo-tv'); fs.rmSync(path.join(dst, 'Wideo-Samsung.wgt'), { force: true });
execFileSync('zip', ['-qr9X', path.join(dst, 'Wideo-Samsung.wgt'), '.'], { cwd: path.join(out, 'samsung') });
execFileSync(process.execPath, [path.join(mod, '@webos-tools/cli/bin/ares-package.js'), path.join(out, 'lg'), '-o', out, '--no-minify'], { stdio: 'inherit' });
fs.renameSync(path.join(out, `com.pakersoft.video_${version}_all.ipk`), path.join(dst, 'Wideo-LG.ipk')); console.log('OK', version);
