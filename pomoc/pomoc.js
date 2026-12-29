/* Instrukcje programów Paker: jeden odtwarzacz dla wszystkich. Treść programu: pomoc/<id>.json (buduje ją pomoc/zrodla/<id>.py).
   Adres: pomoc/?app=remote&lang=pl[&g=1][&embed=1&theme=dark]. embed = okno w środku programu (bez belki). */
(function () {
  'use strict';
  const q = new URLSearchParams(location.search), $ = (s) => document.querySelector(s), app = /^[a-z0-9-]{1,40}$/.test(q.get('app') || '') ? q.get('app') : 'remote';
  const ls = (k) => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } };
  const mk = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let D, li, g = 0, n = 0, play = !still, timers = [];
  const T = (k) => { const v = D.t[k]; return v ? v[li] : k; };
  const txt = (k) => T(k).replace(/\{([^}]+)\}/g, (m, x) => '„' + T(x) + '”').replace(/„([^”]*)”/g, li === 0 ? '„$1”' : '“$1”');
  const I = { play: '<svg viewBox="0 0 24 24"><path d="M7 4l13 8-13 8z"/></svg>', stop: '<svg viewBox="0 0 24 24"><path d="M6 4h4v16H6zM14 4h4v16h-4z"/></svg>' };

  /* prawdziwy ekran programu: pomoc/ekrany/<id>/<język>/; m = { s: plik, w: szerokość w px, r: proporcje, f: [x, y, skala] kadr, t: [[x, y, w, h]] kliknięcia } */
  let E = {}, base = '';
  const src = (m) => base + m.s + '.webp';
  function screen(dev, name) {
    const m = E[name], w = mk('div', 'scr ' + dev); w.style.setProperty('--r', m.r);
    const lay = mk('div', 'lay'), img = mk('img'); img.src = src(m); img.alt = ''; lay.append(img, mk('div', 'ring')); w.append(lay, $('#cur').cloneNode(true)); w.lastChild.removeAttribute('id'); w.lastChild.setAttribute('class', 'ptr');
    w.m = m; look(w, [0, 0, 1]); return w;
  }
  function look(w, v) { w.v = v; w.firstChild.style.transform = 'scale(' + 1 / v[2] + ') translate(' + -v[0] * 100 + '%,' + -v[1] * 100 + '%)'; w.style.setProperty('--z', 1 / v[2]); }
  /* na małym ekranie kadr jest ciaśniejszy, żeby napisy dało się przeczytać; telefon i cały ekran bez zbliżenia zostają w całości */
  const scale = (w) => (w.m.r < 1 || w.m.f[2] > 0.999 ? 1 : Math.min(w.m.f[2], Math.max(0.3, w.clientWidth / (w.m.w * 0.75))));
  /* początek kadru na jednej osi: całe okno, a gdy się nie mieści – od jego początku, przesunięte tylko tyle, żeby było widać cel */
  function edge(lo, hi, t0, t1, s) {
    const e = 0.05 * s; let v = hi - lo <= s ? (lo + hi - s) / 2 : lo - e;
    if (t1 != null) { if (t1 + e > v + s) v = t1 + e - s; if (t0 - e < v) v = t0 - e; }
    return Math.min(1 - s, Math.max(0, v));
  }
  function center(w, t) { const [a, b, c, d] = w.m.b; if (t === undefined) t = w.m.t[0]; const s = Math.min(1, Math.max(scale(w), t ? t[2] + 0.06 : 0, t ? t[3] + 0.06 : 0)); look(w, [edge(a, c, t && t[0], t && t[0] + t[2], s), edge(b, d, t && t[1], t && t[1] + t[3], s), s]); }
  function ptr(w, x, y) { const p = w.lastChild; p.style.left = (x - w.v[0]) / w.v[2] * 100 + '%'; p.style.top = (y - w.v[1]) / w.v[2] * 100 + '%'; }
  const later = (ms, f) => timers.push(setTimeout(f, ms));
  function swap(w, name) { const m = E[name]; if (w.m === m) return; const same = w.m.s === m.s, old = w.m.f + '' === m.f + ''; w.m = m; w.querySelector('.ring').classList.remove('on'); if (!m.t.length) w.lastChild.style.opacity = 0; if (!same) { const i = mk('img', 'in'); i.src = src(m); i.alt = ''; const pic = w.querySelector('img:last-of-type'); pic.after(i); later(500, () => pic.remove()); } if (!old) center(w); }
  /* przebieg kroku: ujęcia po kolei, w każdym zbliżenie i kliknięcia; zwraca czas trwania */
  const plan = (s) => s.play || ['L', 'R'].filter((k) => s[k] && s[k].shot).map((k) => [k, s[k].shot]);
  const need = (s) => plan(s).reduce((a, x) => a + 1500 + E[x[1]].t.length * 1700, 900);
  function film(s) {
    let at = 700; const P = plan(s);
    for (const k of ['L', 'R']) if (s[k] && s[k].shot && !P.some((x) => x[0] === k)) later(at, () => center($('#' + k + ' .scr'), null));
    for (const [k, name] of P) {
      const box = () => $('#' + k + ' .scr');
      later(at, () => { const w = box(); if (w.m === E[name]) center(w); else swap(w, name); }); at += 900;
      for (const t of E[name].t) {
        later(at, () => {
          const w = box(), x = t[0] + t[2] / 2, y = t[1] + t[3] / 2;
          center(w, t);
          const r = w.querySelector('.ring'); r.classList.remove('on'); r.style.cssText = `left:${t[0] * 100}%;top:${t[1] * 100}%;width:${t[2] * 100}%;height:${t[3] * 100}%`;
          w.lastChild.style.opacity = 1; ptr(w, x, y); later(750, () => { r.classList.add('on'); w.lastChild.classList.add('click'); }); later(1050, () => w.lastChild.classList.remove('click'));
        }); at += 1700;
      }
      at += 600;
    }
  }

  /* rysunki tam, gdzie nie ma ekranu programu (napęd, drugi komputer, oszust). Elementy okienka: ['h',tekst] ['f',etykieta,wartość] ['b',tekst,'p'|'d'] ['c',kod] ['w',ostrzeżenie] ['k',pole wyboru,zaznaczone] ['r',urządzenie,usunięte] ['x',znak]
     ['p',pasek postępu,opis] ['o',gotowe] ['e',uszkodzone] ['m',mapa płyty: 0 dobre, 1 słabe, 2 nieczytelne] */
  function side(el, s) {
    el.replaceChildren(); if (!s) return;
    if (s.shot) { el.append(screen(s.dev, s.shot), mk('div', 'who', s.who ? T(s.who) : '')); return; }
    const dev = mk('div', 'dev ' + s.dev), box = mk('div', 'app' + (s.mirror ? ' mir' : ''));
    (s.ui || []).forEach((u, i) => {
      let e;
      if (u[0] === 'f') { e = mk('div', 'f'); e.append(mk('small', '', T(u[1])), mk('b', '', u[2])); }
      else if (u[0] === 'p') { e = mk('div', 'p'); const h = mk('span', '', T(u[1])); if (u[2]) h.append(mk('b', '', u[2])); e.append(h, mk('i', u[2] ? 'part' : '')); }
      else if (u[0] === 'm') { e = mk('div', 'm'); [...u[1]].forEach((c, k) => { const q = mk('i', 'c' + c); q.style.animationDelay = 1.6 + k * 0.05 + 's'; e.append(q); }); }
      else if (u[0] === 'o' || u[0] === 'e') e = mk('div', u[0], T(u[1]) + (u[2] ? ' ' + u[2] : ''));
      else e = mk('div', u[0], u[0] === 'c' || u[0] === 'x' ? u[1] : T(u[1]));
      if (u[0] === 'b' && u[2]) e.classList.add(u[2]);
      if (u[0] === 'k' && u[2]) e.classList.add('done');
      if (u[0] === 'r' && u[2]) e.classList.add('gone');
      e.style.setProperty('--i', i); box.append(e);
    });
    if (s.ui) dev.append(box);
    el.append(dev, mk('div', 'who', s.who ? T(s.who) : ''));
  }
  function tap(ref) {
    const el = $('#' + ref[0] + ' .app').children[Number(ref.slice(1))], st = $('#stage').getBoundingClientRect(), r = el.getBoundingClientRect(), c = $('#cur');
    c.style.opacity = 1; c.style.left = (r.left - st.left + r.width * 0.6) / st.width * 100 + '%'; c.style.top = (r.top - st.top + r.height * 0.55) / st.height * 100 + '%';
    timers.push(setTimeout(() => el.classList.add('hit'), 800), setTimeout(() => { if (!el.classList.contains('k')) el.classList.remove('hit'); }, 1500));
  }
  const dur = (s) => Math.max(3500 + txt(s.t).length * 50, need(s) + 900);
  function show() {
    timers.forEach(clearTimeout); timers = [];
    const G = D.guides[g], s = G.steps[n], c = $('#cur'); c.style.opacity = 0; c.style.left = '50%'; c.style.top = '92%';
    side($('#L'), s.L); side($('#R'), s.R); const shots = ['L', 'R'].filter((k) => s[k] && s[k].shot).length;
    $('#row').className = shots === 2 ? 'two' : shots ? (s.L && s.R ? 'mix' : 'one') : ''; film(s);
    $('#wire').className = 'wire' + (s.wire ? ' on' : '') + (s.wire === 2 ? ' flow' : ''); $('#wire').style.transform = s.back ? 'scaleX(-1)' : '';
    (s.tap || []).forEach((r, i) => timers.push(setTimeout(() => tap(r), 1700 + i * 1900)));
    $('#num').textContent = n + 1; $('#cap').textContent = txt(s.t);
    $('#prev').disabled = !n; $('#next').disabled = n === G.steps.length - 1;
    $('#dots').replaceChildren(...G.steps.map((x, i) => mk('i', i < n ? 'done' : i === n ? 'now' : ''))); $('#dots').style.setProperty('--d', dur(s) + 'ms');
    run();
  }
  function run() {
    clearTimeout(run.t); $('#dots').style.setProperty('--ps', play ? 'running' : 'paused');
    const last = n === D.guides[g].steps.length - 1, b = $('#play'); b.innerHTML = play ? I.stop : I.play; b.title = b.ariaLabel = T(play ? 'Wstrzymaj' : 'Odtwórz');
    if (play) run.t = setTimeout(() => { if (last) { play = false; run(); $('#dots').lastChild.className = 'done'; } else { n++; show(); } }, dur(D.guides[g].steps[n]));
  }
  function pick(i) { g = i; D.guides[g].steps.forEach((s) => plan(s).forEach((x) => { new Image().src = src(E[x[1]]); })); n = 0; play = !still; [...$('#tabs').children].forEach((b, k) => b.setAttribute('aria-current', k === g)); { const n = $('#tabs'), b = n.children[g]; n.scrollLeft = b.offsetLeft - n.offsetLeft - (n.clientWidth - b.offsetWidth) / 2; } /* bez scrollIntoView: w ramce przewijało całą stronę programu */ if ($('#read').hidden) show(); else read(); }
  function read() {
    clearTimeout(run.t); const G = D.guides[g], ol = mk('ol'); G.steps.forEach((s) => { const l = mk('li', '', txt(s.t)), pics = mk('div', 'pics'); [...new Set(plan(s).map((x) => E[x[1]].s))].forEach((k) => { const i = mk('img'); i.loading = 'lazy'; i.alt = ''; i.src = base + k + '.webp'; pics.append(i); }); if (pics.firstChild) l.append(pics); ol.append(l); });
    const b = mk('button', '', '▶ ' + T('Obejrzyj')); b.onclick = () => { $('#read').hidden = true; $('#watch').hidden = false; play = !still; show(); };
    $('#read').replaceChildren(mk('h2', '', T(G.t)), ol, b); $('#read').hidden = false; $('#watch').hidden = true;
  }
  $('#prev').onclick = () => { if (n) { n--; show(); } };
  $('#next').onclick = () => { if (n < D.guides[g].steps.length - 1) { n++; show(); } };
  $('#play').onclick = () => { const end = n === D.guides[g].steps.length - 1 && !play; play = !play; if (end) n = 0; if (play) show(); else run(); };
  $('#mode').onclick = read;
  document.addEventListener('keydown', (e) => { if ($('#watch').hidden || e.target.closest('dialog,[role=dialog]')) return; if (e.key === 'ArrowLeft') $('#prev').click(); if (e.key === 'ArrowRight') $('#next').click(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && play) { play = false; run(); } });

  /* ekrany w języku użytkownika */
  function pre(d) {
    lang(d); if (!d.ekrany) return d;
    base = 'ekrany/' + app + '/' + d.langs[li] + '/';
    return fetch(base + 'ekrany.json?v=' + d.ekrany).then((r) => r.json()).then((e) => { E = e; return d; });
  }
  function lang(d) { const l = [q.get('lang'), ls('paker-lang'), ls('lang'), ...(navigator.languages || [navigator.language])].filter(Boolean).map((x) => x.slice(0, 2).toLowerCase()); li = d.langs.indexOf(l.find((x) => d.langs.includes(x)) || 'en'); }
  fetch(app + '.json', { cache: 'no-cache' }).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).then((d) => {
    D = d; return pre(d);
  }).then((d) => {
    document.documentElement.lang = D.langs[li];
    const nm = D.names[li].replace(/ by Paker$/, ''); $('#name').append(nm + ' ', mk('span', '', 'by Paker')); $('#sub').textContent = T('Jak to działa'); document.title = T('Jak to działa') + ' – ' + D.names[li];
    $('#logo').src = '../img/' + app + '.png';
    $('#prev').title = $('#prev').ariaLabel = T('Poprzedni krok'); $('#next').title = $('#next').ariaLabel = T('Następny krok');
    $('#mode').innerHTML = '<svg viewBox="0 0 24 24"><path d="M5 6h14M5 12h14M5 18h9"/></svg>'; $('#mode').append(mk('span', '', T('Czytaj'))); $('#mode').title = $('#mode').ariaLabel = T('Czytaj');
    D.guides.forEach((x, i) => { const b = mk('button', '', T(x.t)); b.onclick = () => pick(i); $('#tabs').append(b); });
    /* ostrzeżenia Google i Windows przy instalacji: osobna strona, widać ją też w okienku programu */
    { const b = mk('button', '', ["Masz problem z programem?", "Having trouble with a program?", "Probleme mit einem Programm?", "Un problème avec un logiciel ?", "¿Problemas con un programa?", "Problemi con un programma?", "Problemas com um programa?", "Problemen met een programma?", "Máte problém s programem?", "Máte problém s programom?", "Проблема з програмою?", "Проблема с программой?", "Bir programla sorun mu yaşıyorsunuz?", "程序遇到问题？"][li]); b.onclick = () => { location.href = '../ostrzezenie/' + (q.get('embed') ? '?embed=1&back=' + app + '&lang=' + D.langs[li] + '&theme=' + (q.get('theme') === 'dark' ? 'dark' : 'light') : ''); }; $('#tabs').append(b); }
    pick(Math.min(D.guides.length - 1, Math.max(0, Number(q.get('g')) | 0)));
    if (!q.get('embed')) { const s = document.createElement('script'); s.src = '../wspolne/paker-ads.js'; s.dataset.app = app; document.body.append(s); }
  }).catch(() => { location.replace('../'); });
})();
