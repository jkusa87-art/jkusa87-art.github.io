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

  /* elementy okienka: ['h',tekst] ['f',etykieta,wartość] ['b',tekst,'p'|'d'] ['c',kod] ['w',ostrzeżenie] ['k',pole wyboru,zaznaczone] ['r',urządzenie,usunięte] ['x',znak]
     ['p',pasek postępu,opis] ['o',gotowe] ['e',uszkodzone] ['m',mapa płyty: 0 dobre, 1 słabe, 2 nieczytelne] */
  function side(el, s) {
    el.replaceChildren(); if (!s) return;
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
  const dur = (s) => 4500 + txt(s.t).length * 45;
  function show() {
    timers.forEach(clearTimeout); timers = [];
    const G = D.guides[g], s = G.steps[n], c = $('#cur'); c.style.opacity = 0; c.style.left = '50%'; c.style.top = '92%';
    side($('#L'), s.L); side($('#R'), s.R);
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
  function pick(i) { g = i; n = 0; play = !still; [...$('#tabs').children].forEach((b, k) => b.setAttribute('aria-current', k === g)); $('#tabs').children[g].scrollIntoView({ inline: 'center', block: 'nearest' }); if ($('#read').hidden) show(); else read(); }
  function read() {
    clearTimeout(run.t); const G = D.guides[g], ol = mk('ol'); G.steps.forEach((s) => ol.append(mk('li', '', txt(s.t))));
    const b = mk('button', '', '▶ ' + T('Obejrzyj')); b.onclick = () => { $('#read').hidden = true; $('#watch').hidden = false; play = !still; show(); };
    $('#read').replaceChildren(mk('h2', '', T(G.t)), ol, b); $('#read').hidden = false; $('#watch').hidden = true;
  }
  $('#prev').onclick = () => { if (n) { n--; show(); } };
  $('#next').onclick = () => { if (n < D.guides[g].steps.length - 1) { n++; show(); } };
  $('#play').onclick = () => { const end = n === D.guides[g].steps.length - 1 && !play; play = !play; if (end) n = 0; if (play) show(); else run(); };
  $('#mode').onclick = read;
  document.addEventListener('keydown', (e) => { if ($('#watch').hidden || e.target.closest('dialog,[role=dialog]')) return; if (e.key === 'ArrowLeft') $('#prev').click(); if (e.key === 'ArrowRight') $('#next').click(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && play) { play = false; run(); } });

  fetch(app + '.json?v=3').then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).then((d) => {
    D = d; const langs = [q.get('lang'), ls('paker-lang'), ls('lang'), ...(navigator.languages || [navigator.language])].filter(Boolean).map((x) => x.slice(0, 2).toLowerCase());
    li = D.langs.indexOf(langs.find((x) => D.langs.includes(x)) || 'en'); document.documentElement.lang = D.langs[li];
    const nm = D.names[li].replace(/ by Paker$/, ''); $('#name').append(nm + ' ', mk('span', '', 'by Paker')); $('#sub').textContent = T('Jak to działa'); document.title = T('Jak to działa') + ' – ' + D.names[li];
    $('#logo').src = '../img/' + app + '.png';
    $('#prev').title = $('#prev').ariaLabel = T('Poprzedni krok'); $('#next').title = $('#next').ariaLabel = T('Następny krok');
    $('#mode').innerHTML = '<svg viewBox="0 0 24 24"><path d="M5 6h14M5 12h14M5 18h9"/></svg>'; $('#mode').append(mk('span', '', T('Czytaj'))); $('#mode').title = $('#mode').ariaLabel = T('Czytaj');
    D.guides.forEach((x, i) => { const b = mk('button', '', T(x.t)); b.onclick = () => pick(i); $('#tabs').append(b); });
    pick(Math.min(D.guides.length - 1, Math.max(0, Number(q.get('g')) | 0)));
    if (!q.get('embed')) { const s = document.createElement('script'); s.src = '../wspolne/paker-ads.js'; s.dataset.app = app; document.body.append(s); }
  }).catch(() => { location.replace('../'); });
})();
