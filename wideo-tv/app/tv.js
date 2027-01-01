var __async = (__this, __arguments, generator) => {
  return new Promise((resolve, reject) => {
    var fulfilled = (value) => {
      try {
        step(generator.next(value));
      } catch (e) {
        reject(e);
      }
    };
    var rejected = (value) => {
      try {
        step(generator.throw(value));
      } catch (e) {
        reject(e);
      }
    };
    var step = (x) => x.done ? resolve(x.value) : Promise.resolve(x.value).then(fulfilled, rejected);
    step((generator = generator.apply(__this, __arguments)).next());
  });
};
window.PakerVideoTv = function(C) {
  "use strict";
  const { $, esc, T, ICO, store, clock, LANG } = C;
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const S = (d) => `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const I = {
    music: S('<path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>'),
    game: S('<rect x="2" y="7" width="20" height="11" rx="5.5"/><path d="M7 10.5v4M5 12.5h4M15.5 11.5h.01M18 14h.01"/>'),
    sport: S('<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 5H4c0 3 1.5 5 4 5M16 5h4c0 3-1.5 5-4 5M12 13v4M8 20h8M10 17h4"/>'),
    news: S('<path d="M4 5h13v14H6a2 2 0 0 1-2-2zM17 9h3v8a2 2 0 0 1-2 2M7 9h7M7 12.5h7M7 16h4"/>'),
    play: S('<path d="M7 4.5v15l12-7.5z" fill="currentColor"/>'),
    pause: S('<path d="M8 5v14M16 5v14" stroke-width="3.5"/>'),
    before: S('<path d="M19 5v14L8 12z" fill="currentColor"/><path d="M5 5v14" stroke-width="2.5"/>'),
    after: S('<path d="M5 5v14l11-7z" fill="currentColor"/><path d="M19 5v14" stroke-width="2.5"/>'),
    del: S('<path d="M9 5h12v14H9l-6-7zM12.5 9.5l5 5M17.5 9.5l-5 5"/>')
  };
  const main = $("#main");
  const other = (m) => {
    const q = new URLSearchParams(location.search);
    if (m) q.set("muzyka", "1");
    else q.delete("muzyka");
    location.replace("?" + q);
  };
  const RAIL = C.music ? [["tvs", ICO.search, "Szukaj"], ["home", ICO.home, "Główna"], ["home:10", I.music, "Popularna muzyka"], ["subs", ICO.subs, "Subskrypcje"], ["lib", ICO.folder, "Biblioteka"], ...C.musicFiles ? [["files", ICO.pl, "Muzyka z urządzenia"]] : [], ["sites", ICO.grid, "Serwisy"], ["film", I.play, "Wideo"], ["tvset", ICO.gear, "Ustawienia"]] : [
    ["tvs", ICO.search, "Szukaj"],
    ["home", ICO.home, "Główna"],
    ["subs", ICO.subs, "Subskrypcje"],
    ["lib", ICO.folder, "Biblioteka"],
    ["muz", I.music, "Muzyka"],
    ["home:20", I.game, "Gry"],
    ["home:17", I.sport, "Sport"],
    ["home:25", I.news, "Wiadomości"],
    ["sites", ICO.grid, "Serwisy"],
    ...C.localVideos ? [["local", ICO.pl, "Filmy z urządzenia"]] : [],
    ["tvset", ICO.gear, "Ustawienia"]
  ];
  if (window.PakerTvApp) RAIL.splice(RAIL.findIndex((x) => x[0] === "sites"), 1);
  const LIB = [["playlists", "Playlisty"], ["history", "Historia"], ["liked", "Polubione"]].filter((x) => x[0] === "history" || !(window.PakerTvApp && window.PakerTvApp.name === "vidaa"));
  const rail = document.createElement("nav");
  rail.id = "trail";
  rail.setAttribute("aria-label", T("Menu"));
  rail.innerHTML = `<div class="tvlogo"><img src="${C.music ? "muzyka.png" : "icon.png"}" alt=""><span>${esc(C.NAME)}</span></div>` + RAIL.map(([id, ico, l]) => `<button data-r="${id}">${ico}<span>${esc(T(l))}</span></button>`).join("");
  document.body.appendChild(rail);
  rail.onclick = (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    const id = b.dataset.r;
    if (id === "local") {
      C.openLocal();
      return;
    }
    if (id === "files") {
      C.openMusicFiles();
      return;
    }
    if (id === "film" || id === "muz") {
      other(id === "muz");
      return;
    }
    want = "main";
    const [v, a] = id.split(":");
    C.go(v === "lib" ? C.signedIn() ? "playlists" : "history" : v, a || null);
    if (document.activeElement === b) b.blur();
  };
  const railId = () => {
    const v = C.view();
    return v.name === "home" ? v.arg && v.arg !== "fy" ? "home:" + v.arg : "home" : LIB.some((x) => x[0] === v.name) ? "lib" : v.name === "channels" || v.name === "channel" ? "subs" : v.name === "search" ? "tvs" : v.name === "playlist" ? "lib" : v.name;
  };
  const paintRail = () => $$("button", rail).forEach((b) => b.classList.toggle("on", b.dataset.r === railId()));
  const SEL = 'button,a[href],input,select,textarea,[tabindex="0"]';
  let want = "main", lastIx = {}, lastEl = null;
  const seen = (e) => {
    if (e.disabled || !e.isConnected) return false;
    const r = e.getBoundingClientRect();
    return r.width > 5 && r.height > 5 && getComputedStyle(e).visibility !== "hidden";
  };
  const over = () => $$(".mod,.first,.tpick,.vbox").filter(seen).pop() || null;
  const area = () => over() || (C.view().name === "watch" ? $("#watch") : main);
  const list = (a) => $$(SEL, a).filter(seen);
  function focus(e) {
    if (!e) return false;
    e.focus({ preventScroll: true });
    lastEl = e;
    if (e.closest(".tvw")) {
      const n = e.closest("#next");
      if (n) n.scrollTo({ left: e.offsetLeft - n.offsetLeft - (n.clientWidth - e.offsetWidth) / 2, behavior: "smooth" });
      const t = $(".tvp");
      if (t) t.scrollTop = 0;
      return true;
    }
    e.scrollIntoView({ block: e.closest(".tvgrid") ? "center" : "nearest", inline: "center", behavior: "smooth" });
    const c = e.closest("#grid .card");
    if (c) {
      const i = +c.dataset.i;
      lastIx[C.key()] = c.dataset.x || i;
      if (!c.dataset.x && i >= C.items().length - 8) grow();
    }
    return true;
  }
  function start() {
    const o = over();
    if (o) return focus(o.querySelector(".on") || $$(".btn.pri", o).filter(seen)[0] || list(o)[0]);
    if (C.view().name === "watch") {
      const w = $("#watch");
      return w && focus($(".pover button", w) || (w.classList.contains("on") ? $("#tvPlay") : $("#tvq")));
    }
    if (want === "rail") return focus($("button.on", rail) || $("button", rail));
    if (C.view().name === "tvs") return focus($(".tvkb button"));
    const cards = $$("#grid .card"), was = lastIx[C.key()], i = typeof was === "string" ? cards.findIndex((x) => x.dataset.x === was) : was;
    return focus(i != null && cards[i] || cards[0] || $("#grid .btn.pri") || list(main).find((x) => !x.closest(".tvtabs")) || (C.busy() ? null : list(main)[0]));
  }
  function next(a, dx, dy, l) {
    const r = a.getBoundingClientRect();
    let best = null, bs = 1e9;
    l.forEach((e) => {
      if (e === a || a.contains(e) || e.contains(a)) return;
      const q = e.getBoundingClientRect();
      let d, o;
      if (dx) {
        d = dx > 0 ? q.left - r.right : r.left - q.right;
        if (d < -6) return;
        o = Math.max(0, Math.max(q.top, r.top) - Math.min(q.bottom, r.bottom) + 4);
        if (o > 0) return;
        o = Math.abs((q.top + q.bottom - r.top - r.bottom) / 2) * 0.5;
      } else {
        d = dy > 0 ? q.top - r.bottom : r.top - q.bottom;
        if (d < -6) return;
        o = Math.max(0, Math.max(q.left, r.left) - Math.min(q.right, r.right)) * 0.6 + Math.abs(q.left - r.left) * 0.15;
      }
      const s = Math.max(0, d) + o;
      if (s < bs) {
        bs = s;
        best = e;
      }
    });
    return best;
  }
  function move(dx, dy) {
    const a = document.activeElement, o = area();
    if (rail.contains(a) && !over()) {
      if (dx > 0) {
        want = "main";
        if (!start()) a.blur();
        return;
      }
      if (dy) focus(dy > 0 ? a.nextElementSibling : a.previousElementSibling && a.previousElementSibling.matches("button") ? a.previousElementSibling : null);
      return;
    }
    if (!a || a === document.body || !o.contains(a)) {
      start();
      return;
    }
    const n = next(a, dx, dy, list(o));
    if (n) {
      focus(n);
      return;
    }
    if (dx < 0 && !over() && C.view().name !== "watch") {
      want = "rail";
      paintRail();
      start();
    } else if (dy < 0) {
      const g = a.closest(".tvgrid,.tvset");
      if (g) g.scrollTo({ top: 0, behavior: "smooth" });
    }
  }
  document.addEventListener("keydown", (e) => {
    const D = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], a = document.activeElement;
    const watch = C.view().name === "watch" && !over();
    if (D) {
      e.preventDefault();
      e.stopPropagation();
      if (watch && watchKey(D[0], D[1], e.repeat)) return;
      move(D[0], D[1]);
      if (watch) poke();
      return;
    }
    if (e.key === "Enter") {
      if (watch) poke();
      e.stopPropagation();
      if (e.repeat) {
        e.preventDefault();
        return;
      }
      if (!a || a === document.body) {
        e.preventDefault();
        start();
        return;
      }
      if (a.tagName === "SELECT") {
        e.preventDefault();
        pick(a);
        return;
      }
      if (a.matches("input[type=checkbox]") || !/^(BUTTON|A|INPUT|TEXTAREA)$/.test(a.tagName)) {
        e.preventDefault();
        a.click();
      }
      return;
    }
    if (e.key === "Escape" || e.key === "BrowserBack" || e.key === "GoBack") {
      e.preventDefault();
      e.stopPropagation();
      history.back();
      return;
    }
    if (C.view().name === "tvs" && !over()) {
      if (e.key === "Backspace") {
        e.preventDefault();
        e.stopPropagation();
        type(-1);
      } else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        e.stopPropagation();
        type(e.key);
      }
    }
  }, true);
  document.addEventListener("keyup", (e) => {
    if (e.key === " " && C.view().name === "tvs" && !over()) {
      e.preventDefault();
      e.stopPropagation();
    }
  }, true);
  function pick(s) {
    const o = document.createElement("div");
    o.className = "tpick";
    o.innerHTML = "<div>" + Array.from(s.options).map((x, i) => `<button data-i="${i}" class="${i === s.selectedIndex ? "on" : ""}">${esc(x.textContent)}</button>`).join("") + "</div>";
    o.onclick = (e) => {
      const b = e.target.closest("button");
      o.remove();
      focus(s);
      if (b && +b.dataset.i !== s.selectedIndex) {
        s.selectedIndex = +b.dataset.i;
        s.dispatchEvent(new Event("change"));
      }
    };
    document.body.appendChild(o);
    start();
  }
  function back() {
    const o = over();
    if (o && o.matches(".vbox")) {
      C.voice.close();
      start();
      return true;
    }
    if (o && !o.matches(".first")) {
      const x = $("#dX", o);
      if (x) x.click();
      else o.remove();
      start();
      return true;
    }
    return false;
  }
  const toRail = () => {
    if (rail.contains(document.activeElement)) return false;
    want = "rail";
    paintRail();
    start();
    return true;
  };
  function head() {
    const h = $("#lh");
    if (!h) return;
    paintRail();
    const v = C.view(), src = C.src(), ch = C.chInfo(), lib = LIB.some((x) => x[0] === v.name);
    const cat = v.name === "home" && v.arg && RAIL.find((x) => x[0] === "home:" + v.arg);
    const tabs = lib ? LIB : v.name === "home" && !cat && C.canFy() ? [["home:fy", "Dla Ciebie"], ["home:", "Na czasie"]] : v.name === "subs" || v.name === "channels" ? [["subs", "Najnowsze filmy"], ["channels", "Kanały"]] : null;
    h.className = "lh";
    h.innerHTML = `${ch && ch.thumb ? `<img class="cav" src="${esc(ch.thumb)}" alt="">` : ""}<h2>${esc(ch ? ch.title : cat ? T(cat[2]) : v.name === "home" ? T(C.music ? "Muzyka" : "Główna") : lib ? T("Biblioteka") : src.title)}</h2>` + (tabs ? `<div class="tvtabs">${tabs.map(([id, l]) => `<button data-t="${id}" class="${v.name === id || v.name === "home" && id === (src.fy ? "home:fy" : "home:") ? "on" : ""}">${esc(T(l))}</button>`).join("")}</div>` : "") + (src.fixed ? `<div class="tvtabs"><button data-exact>${esc(T("Szukaj dokładnie: „{q}”", { q: src.fixed }))}</button></div>` : "") + (src.playAll ? `<div class="tvtabs"><button data-all>${esc(T("Odtwórz wszystko"))}</button></div>` : "");
    if (src.rows) h.insertAdjacentHTML("beforeend", `<div class="tvtabs tvtop"><button data-find>${ICO.search}<span>${esc(T("Szukaj"))}</span></button>${C.voice ? `<button data-mic aria-label="${esc(T("Szukaj głosem"))}">${ICO.mic}</button>` : ""}</div>`);
    h.onclick = (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      if (b.dataset.find != null) {
        C.go("tvs");
        return;
      }
      if (b.dataset.mic != null) {
        C.voice.open();
        return;
      }
      if (b.dataset.exact != null) {
        C.exact(src.fixed);
        return;
      }
      if (b.dataset.t) {
        const [w, x] = b.dataset.t.split(":");
        C.go(w, x == null ? null : x, true);
        const n = $(`#lh [data-t="${b.dataset.t}"]`);
        if (n) focus(n);
      } else {
        const f = C.items().find((x) => x.kind === "video");
        if (f) C.go("watch", { id: f.id, list: src.playAll, title: f.title, ch: f.ch, chId: f.chId, thumb: f.thumb });
      }
    };
  }
  function sub(x) {
    const d = x.kind === "video" && x.date && !x.live ? new Date(x.date) : null, when = d && !isNaN(d) ? C.ago(x.date) : "", own = C.view().name === "channel";
    const l = own ? [when, when && C.day(d), x.views ? "▷ " + C.num(x.views) : ""] : [when, x.ch];
    const t = l.filter(Boolean).join(" · ") || x.ch;
    return t ? `<small>${esc(t)}</small>` : "";
  }
  function card(x, i) {
    if (x.kind === "mood") return `<div class="card mood" data-i="${i}" tabindex="0" style="--mc:${x.c}"><div class="th"><b>${esc(x.title)}</b></div></div>`;
    const pp = x.kind === "video" ? C.posOf(x.id) : null;
    const badge = x.kind === "video" ? x.live ? `<i class="dur live">${esc(T("NA ŻYWO"))}</i>` : x.dur ? `<i class="dur">${esc(x.dur)}</i>` : "" : x.kind === "playlist" ? `<i class="dur">${ICO.pl}${x.count != null ? " " + x.count : ""}</i>` : "";
    return `<div class="card ${x.kind}" data-i="${i}" tabindex="0"><div class="th">${x.thumb ? `<img loading="lazy" src="${esc(sharp(x.thumb))}" alt="">` : ""}${badge}${pp ? `<i class="pg"><u style="width:${Math.min(100, Math.round(pp[0] / pp[1] * 100))}%"></u></i>` : ""}</div><b>${esc(x.title)}</b>${sub(x)}</div>`;
  }
  function rows(g) {
    const l = [];
    C.items().forEach((x) => {
      const r = l[l.length - 1];
      if (r && r[0].row === x.row) r.push(x);
      else l.push([x]);
    });
    g.innerHTML = "";
    l.forEach((r) => {
      const s = document.createElement("section");
      s.innerHTML = `<h3>${esc(r[0].row)}</h3><div class="tvstrip">${r.map(card).join("")}</div>`;
      $$(".card", s).forEach((c, i) => {
        c.dataset.x = r[0].row + "|" + r[i].id;
      });
      C.bindCards(s, () => r);
      g.appendChild(s);
    });
    if (!over() && !rail.contains(document.activeElement)) start();
  }
  let growing = false;
  function grow() {
    return __async(this, null, function* () {
      if (growing || !C.more()) return;
      growing = true;
      const n = C.items().length;
      try {
        if (yield C.fetchMore()) grid(n);
      } finally {
        growing = false;
      }
    });
  }
  function grid(from) {
    const g = $("#main > #grid");
    if (!g) return;
    paintRail();
    g.classList.add("tvgrid");
    g.classList.toggle("tvrows", !!C.src().rows);
    if (C.src().rows) {
      rows(g);
      return;
    }
    if (!from) {
      g.innerHTML = "";
      C.bindCards(g, C.items);
    }
    g.insertAdjacentHTML("beforeend", C.items().slice(from || 0).map((x, k) => card(x, (from || 0) + k)).join(""));
    if (!from && !over() && !rail.contains(document.activeElement) && !(document.activeElement && document.activeElement.closest(".tvtabs"))) {
      start();
      const a = document.activeElement;
      if (a && a.closest(".tvgrid")) a.scrollIntoView({ block: "center" });
    }
  }
  const CYR = { ru: "абвгдеёжзийклмнопрстуфхцчшщъыьэюя", uk: "абвгґдеєжзиіїйклмнопрстуфхцчшщьюя" }[LANG];
  const SETS = [...CYR ? [CYR] : [], "abcdefghijklmnopqrstuvwxyz-'", '1234567890&#@!?.,:/_+()"%'];
  let text = "", setIx = 0;
  function searchView(arg) {
    if (arg != null) text = String(arg);
    paintRail();
    main.innerHTML = `<div class="tvsr"><div class="tvq">${ICO.search}<span></span></div><div class="tvsp"><div class="tvkb"></div><div class="tvsg"></div></div></div>`;
    keys();
    paint();
    start();
    $(".tvsr").onclick = (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      if (b.dataset.c) type(b.dataset.c);
      else if (b.dataset.a === "del") type(-1);
      else if (b.dataset.a === "clr") {
        text = "";
        paint();
      } else if (b.dataset.a === "set") {
        setIx = (setIx + 1) % SETS.length;
        keys();
        focus($(".tvkb [data-a=set]"));
      } else if (b.dataset.a === "mic") C.voice.open();
      else if (b.dataset.a === "go") find(text);
      else if (b.dataset.ch) C.go("channel", b.dataset.ch);
      else if (b.dataset.q) {
        text = b.dataset.q;
        find(text);
      }
    };
  }
  function keys() {
    const l = Array.from(SETS[setIx]), nx = SETS[(setIx + 1) % SETS.length], lab = nx[0] === "1" ? "&amp;123" : nx[0] === "a" ? "ABC" : "АБВ";
    $(".tvkb").innerHTML = `<div class="tvl">${l.map((c) => `<button data-c="${esc(c)}">${esc(c)}</button>`).join("")}</div><div class="tve"><button data-a="del" aria-label="${esc(T("Usuń"))}">${I.del}</button><button data-a="set">${lab}</button>${C.voice ? `<button data-a="mic" aria-label="${esc(T("Szukaj głosem"))}">${ICO.mic}</button>` : ""}</div>
      <div class="tvb"><button data-c=" ">${esc(T("Spacja"))}</button><button data-a="clr">${esc(T("Wyczyść"))}</button><button data-a="go" class="go">${esc(T("Szukaj"))}</button></div>`;
  }
  function type(c) {
    text = c === -1 ? Array.from(text).slice(0, -1).join("") : (text + c).replace(/^ +/, "").slice(0, 100);
    paint();
  }
  function paint() {
    const q = $(".tvq span");
    if (!q) return;
    q.textContent = text || T("Szukaj w YouTube");
    q.className = text ? "v" : "";
    draw([]);
    clearTimeout(sugT);
    const t = text.trim();
    if (t.length > 1) sugT = setTimeout(() => __async(null, null, function* () {
      const l = yield C.suggest.list(t, () => text.trim() === t && C.view().name === "tvs");
      if (text.trim() === t) draw(l);
    }), 350);
  }
  let sugT = 0;
  function draw(more) {
    const box = $(".tvsg");
    if (!box || box.contains(document.activeElement)) return;
    box.innerHTML = C.sugItems(text, more, 8).map((o) => `<button ${o.ch ? `data-ch="${esc(o.ch)}"` : `data-q="${esc(o.q)}"`}>${o.ico}<span>${esc(o.x)}</span>${o.thumb ? `<img src="${esc(o.thumb)}" alt="" loading="lazy" referrerpolicy="no-referrer"${o.round ? ' class="ro"' : ""}>` : ""}</button>`).join("");
  }
  function find(q) {
    q = q.trim();
    if (!q) return;
    want = "main";
    const st = history.state;
    if (st && st.v === "tvs") {
      st.a = text;
      try {
        history.replaceState(st, "");
      } catch (e) {
      }
    }
    C.search(q);
  }
  function settings() {
    paintRail();
    const on = window.PakerTvApp && window.PakerTvApp.name === "vidaa" ? !!C.store.get("tvsubs", []).length : C.signedIn(), p = C.profile();
    main.innerHTML = `<div class="lh"><h2>${esc(T("Ustawienia"))}</h2></div><div class="tvset"><button id="tvAcc">${p && p.thumb ? `<img src="${esc(p.thumb)}" alt="" referrerpolicy="no-referrer">` : ICO.user}<span>${esc(on ? (p ? p.name + " – " : "") + T("Wyloguj się") : T("Zaloguj się"))}</span></button></div>`;
    C.openSettings($(".tvset"), () => {
    });
    const l = $("#sLang");
    if (l) l.closest("label").hidden = false;
    $("#tvAcc").onclick = () => {
      if (on) {
        C.signOut();
        setTimeout(() => {
          if (C.view().name === "tvset") settings();
        }, 100);
      } else C.signIn();
    };
    start();
  }
  let hideT, target = null, seekT, hideAt = 0;
  const P = () => C.player(), can = () => {
    const p = P();
    return !!(p && p.getPlayerState);
  };
  const playing = () => {
    try {
      return can() && [1, 3].includes(P().getPlayerState());
    } catch (e) {
      return false;
    }
  };
  function sharp(u) {
    return String(u).replace(/(ytimg\.com\/vi\/[\w-]{11}\/)mqdefault(\w*)\.jpg/, "$1hqdefault$2.jpg");
  }
  function watchHtml(a) {
    return `<div id="watch" class="tvw"><div id="pbox" class="pbox"><div id="player"></div></div><div id="tvq" tabindex="-1"></div>
      <div class="tvp"><div class="tvt"><h2 id="vt">${esc(a.title || "")}</h2><span id="vch">${esc(a.ch || "")}</span></div>
        <div class="tvtime"><time id="tvA">0:00</time><button id="tvBar" aria-label="${esc(T("Przewijanie"))}"><i><u></u></i></button><time id="tvZ">0:00</time></div>
        <div class="tvbt"><span><button id="tvCh" title="${esc(T("Kanał"))}" aria-label="${esc(T("Kanał"))}">${ICO.user}</button></span><span class="c"><button id="tvPrev" aria-label="${esc(T("Poprzednie"))}">${I.before}</button><button id="tvPlay" aria-label="${esc(T("Odtwórz"))}">${I.play}</button><button id="tvNext" aria-label="${esc(T("Następny film"))}">${I.after}</button></span><span class="r"><button id="tvRate" aria-label="${esc(T("Prędkość"))}">${store.get("rate", 1)}×</button></span></div>
        <div id="next" class="tvnx"></div></div>
      <div hidden><button id="wCast"></button><button id="wSleep"></button><button id="wCopy"></button><button id="wYt"></button><select id="wRate">${[0.5, 0.75, 1, 1.25, 1.5, 1.75, 2].map((r) => `<option value="${r}"${store.get("rate", 1) === r ? " selected" : ""}>${r}×</option>`).join("")}</select><span id="vs"></span><span id="vd"></span></div></div>`;
  }
  function watchBind() {
    target = null;
    const w = $("#watch");
    stalls = [];
    mark = null;
    lastSt = -1;
    calm = Date.now() + 8e3;
    new MutationObserver(fit).observe(w, { attributes: true, attributeFilter: ["class"] });
    fit();
    $("#tvPlay").onclick = toggle;
    $("#tvBar").onclick = toggle;
    $("#tvNext").onclick = () => C.playNext();
    $("#tvPrev").onclick = () => {
      try {
        if (P().getCurrentTime() > 5 || !C.prev()) P().seekTo(0, true);
        else C.playItem(C.prev());
      } catch (e) {
      }
    };
    $("#tvCh").onclick = () => {
      const v = C.video();
      if (v.chId) {
        want = "main";
        C.go("channel", v.chId);
      }
    };
    $("#tvRate").onclick = () => {
      const s = $("#wRate");
      pick(s);
      const o = over();
      if (o) {
        const f = o.onclick;
        o.onclick = (e) => {
          f(e);
          $("#tvRate").textContent = s.value + "×";
          focus($("#tvRate"));
        };
      }
    };
    w.classList.add("on");
    focus($("#tvPlay"));
    poke();
    C.renderNext();
  }
  const Q = [360, 480, 720, 1080], slow = store.get("tvlow", null);
  let low = slow && Q.includes(slow[0]) && Date.now() - slow[1] < 2592e5 ? slow[0] : 1080, stalls = [], lastSt = -1, calm = 0, mark = null;
  const quality = () => {
    const q = +store.get("tvq", 0);
    return Q.includes(q) ? q : low;
  };
  function fit() {
    const w = $("#watch.tvw");
    if (!w) return;
    const h = Math.min(innerHeight, quality() / (devicePixelRatio || 1)), pw = Math.round(h * 16 / 9), ph = Math.round(h), free = innerHeight - (w.classList.contains("on") ? w.classList.contains("more") ? 300 : 176 : 0), s = Math.min(innerWidth / pw, free / ph);
    const css = { "--pw": pw + "px", "--ph": ph + "px", "--fit": `translate(${(innerWidth - pw * s) / 2}px,${(free - ph * s) / 2}px) scale(${s})` };
    Object.keys(css).forEach((k) => {
      if (w.style.getPropertyValue(k) !== css[k]) w.style.setProperty(k, css[k]);
    });
  }
  addEventListener("resize", fit);
  function smooth(st) {
    const t = Date.now(), now = P().getCurrentTime() || 0, was = lastSt;
    lastSt = st;
    if (target != null || document.hidden || st !== 1 && st !== 3) {
      mark = null;
      calm = t + 4e3;
      return;
    }
    let bad = was === 1 && st === 3;
    if (st === 1) {
      if (!mark) mark = [t, now];
      else if (t - mark[0] >= 2e3) {
        if (now - mark[1] < (t - mark[0]) / 1e3 * 0.4 * store.get("rate", 1)) bad = true;
        mark = [t, now];
      }
    } else mark = null;
    if (!bad || t < calm) return;
    stalls = stalls.filter((x) => t - x < 9e4).concat(t);
    const i = Q.indexOf(low);
    if (stalls.length < 3 || +store.get("tvq", 0) || i < 1) return;
    low = Q[i - 1];
    store.set("tvlow", [low, Date.now()]);
    stalls = [];
    calm = t + 15e3;
    fit();
    C.toast(T("Niższa jakość, żeby film się nie zacinał."));
  }
  function toggle() {
    if (!can()) return;
    try {
      if (playing()) P().pauseVideo();
      else P().playVideo();
    } catch (e) {
    }
    setTimeout(tick, 150);
  }
  function poke() {
    hideAt = Date.now() + 5e3;
  }
  function show(el) {
    const w = $("#watch");
    if (!w) return;
    w.classList.add("on");
    poke();
    tick();
    focus(el || $("#tvPlay"));
  }
  function hide() {
    const w = $("#watch");
    if (!w) return;
    w.classList.remove("on", "more");
    focus($("#tvq"));
  }
  function seek(d, fast) {
    if (!can()) return;
    try {
      const len = P().getDuration() || 0;
      if (target == null) target = P().getCurrentTime();
      target = Math.max(0, Math.min(len ? len - 2 : 1e9, target + d * (fast ? 20 : 10)));
    } catch (e) {
      return;
    }
    clearTimeout(seekT);
    seekT = setTimeout(() => {
      try {
        P().seekTo(target, true);
      } catch (e) {
      }
      setTimeout(() => {
        target = null;
      }, 700);
    }, 350);
    tick();
  }
  function watchKey(dx, dy, rep) {
    const w = $("#watch"), a = document.activeElement;
    if (!w || a && a.closest(".pover")) return false;
    poke();
    if (!w.classList.contains("on")) {
      if (dx) {
        show($("#tvBar"));
        seek(dx, rep);
      } else show(dy > 0 ? $("#tvPlay") : $("#tvBar"));
      return true;
    }
    if (dx && a && a.id === "tvBar") {
      seek(dx, rep);
      return true;
    }
    if (dy < 0 && a && a.id === "tvBar") {
      hide();
      return true;
    }
    if (dy < 0 && a && a.closest("#next")) {
      w.classList.remove("more");
      focus($("#tvPlay"));
      return true;
    }
    if (dy < 0 && a && a.closest(".tvbt")) {
      focus($("#tvBar"));
      return true;
    }
    if (dy > 0 && a && a.id === "tvBar") {
      focus($("#tvPlay"));
      return true;
    }
    if (dy > 0 && a && a.closest(".tvbt")) {
      const f = $("#next .card");
      if (f) {
        w.classList.add("more");
        focus(f);
      }
      return true;
    }
    if (dy > 0 && a && a.closest("#next")) return true;
    return false;
  }
  $("body").addEventListener("click", (e) => {
    if (e.target.id === "tvq") {
      toggle();
      show();
    }
  });
  document.addEventListener("focusin", () => {
    const w = $("#watch.tvw");
    if (w) w.classList.toggle("more", !!document.activeElement.closest("#next"));
  });
  function tick() {
    if (!can() || !$("#tvBar")) return;
    try {
      const len = P().getDuration() || 0, now = target == null ? P().getCurrentTime() || 0 : target, st = P().getPlayerState();
      $("#tvA").textContent = clock(now);
      $("#tvZ").textContent = len ? clock(len) : "";
      $("#tvBar u").style.width = (len ? Math.min(100, now / len * 100) : 0) + "%";
      const b = $("#tvPlay"), p = playing();
      if (b.dataset.p !== String(p)) {
        b.dataset.p = String(p);
        b.innerHTML = p ? I.pause : I.play;
      }
      smooth(st);
      const w = $("#watch");
      if (st === 1 && w.classList.contains("on") && !w.classList.contains("more") && !over() && Date.now() > hideAt) hide();
      if (st === 0 && !w.classList.contains("on")) show($("#tvNext"));
    } catch (e) {
    }
  }
  setInterval(() => {
    if (C.view().name === "watch") {
      tick();
      const p = $(".pover button");
      if (p && !p.dataset.tv) {
        p.dataset.tv = 1;
        $("#watch").classList.add("on");
        focus(p);
      }
      if (document.activeElement && document.activeElement.tagName === "IFRAME") start();
    }
    const a = document.activeElement, o = over();
    if (!a || a === document.body || o && !o.contains(a)) start();
  }, 400);
  return {
    head,
    grid,
    card,
    back,
    toRail,
    watchHtml,
    watchBind,
    poke: () => {
      if (!$("#watch")) return;
      if (!$("#watch").classList.contains("on")) show();
      else {
        poke();
        tick();
      }
    },
    open: (name, arg) => {
      if (name === "tvs") searchView(arg);
      else settings();
    },
    sites: () => {
      paintRail();
      start();
    },
    account: () => {
      if (C.view().name === "tvset") settings();
    },
    leave: () => {
      if (!rail.contains(document.activeElement) || want === "main") want = "main";
    }
  };
};
