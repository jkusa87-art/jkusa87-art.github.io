var __defProp = Object.defineProperty;
var __defProps = Object.defineProperties;
var __getOwnPropDescs = Object.getOwnPropertyDescriptors;
var __getOwnPropSymbols = Object.getOwnPropertySymbols;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __propIsEnum = Object.prototype.propertyIsEnumerable;
var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
var __spreadValues = (a, b) => {
  for (var prop in b || (b = {}))
    if (__hasOwnProp.call(b, prop))
      __defNormalProp(a, prop, b[prop]);
  if (__getOwnPropSymbols)
    for (var prop of __getOwnPropSymbols(b)) {
      if (__propIsEnum.call(b, prop))
        __defNormalProp(a, prop, b[prop]);
    }
  return a;
};
var __spreadProps = (a, b) => __defProps(a, __getOwnPropDescs(b));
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
(function() {
  "use strict";
  const CFG = window.PAKER_VIDEO_CONFIG || {};
  const API = window.PakerVideoApi;
  const desktop = !!window.paker, android = !!window.PakerAndroid;
  const localPlayer = desktop && typeof window.paker.openLocal === "function";
  const deviceVideos = android && typeof window.PakerAndroid.openLocal === "function";
  let tv = false;
  try {
    tv = android && !!window.PakerAndroid.isTv && window.PakerAndroid.isTv();
  } catch (e) {
  }
  if (!tv && !desktop) tv = /[?&]tv=1/.test(location.search) || /Android/.test(navigator.userAgent) && !navigator.maxTouchPoints && !matchMedia("(any-pointer:coarse)").matches;
  const ROOT = document.documentElement;
  ROOT.classList.add(tv ? "tv" : "feed");
  const music = tv && /[?&]muzyka=1/.test(location.search), OWN = music ? { history: "mhistory", pool: "mpool", sh: "msh", sht: "msht", shelf: "mshelf" } : {};
  if (music) ROOT.classList.add("mz");
  const phoneMq = matchMedia("(max-width:720px),(max-height:480px) and (pointer:coarse)");
  const coarse = matchMedia("(pointer:coarse)");
  let mob = false, landOn = false;
  const setMob = () => {
    mob = !tv && phoneMq.matches;
    ROOT.classList.toggle("m", mob);
  };
  setMob();
  function setCols() {
    if (tv) return;
    let n = 0;
    try {
      n = +JSON.parse(localStorage.getItem("paker-video-cols") || "0") || 0;
    } catch (e) {
    }
    if (!n && coarse.matches && innerWidth > innerHeight && innerWidth >= 800 && innerHeight <= 640) n = Math.min(screen.width, screen.height) <= 480 ? 2 : innerWidth >= 1400 ? 5 : 4;
    n = Math.min(n, Math.max(1, Math.floor(innerWidth / 110)));
    ROOT.classList.toggle("cols", n > 0);
    ROOT.style.setProperty("--cols", n || 1);
    ROOT.classList.toggle("dense", n > 0 && innerWidth / n < 330);
    ROOT.classList.toggle("tiny", n > 0 && innerWidth / n < 190);
  }
  setCols();
  const consentApi = desktop && typeof window.paker.setConsent === "function" ? window.paker : android && typeof window.PakerAndroid.setConsent === "function" ? window.PakerAndroid : null;
  const nativeCall = (m, ...a) => {
    if (android && typeof window.PakerAndroid[m] === "function") {
      try {
        window.PakerAndroid[m](...a);
        return true;
      } catch (e) {
      }
    }
    return false;
  };
  const $ = (s, r) => (r || document).querySelector(s);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const store = {
    get(k, d) {
      try {
        const v = localStorage.getItem("paker-video-" + (OWN[k] || k));
        return v == null ? d : JSON.parse(v);
      } catch (e) {
        return d;
      }
    },
    set(k, v) {
      try {
        localStorage.setItem("paker-video-" + (OWN[k] || k), JSON.stringify(v));
      } catch (e) {
      }
    },
    del(k) {
      try {
        localStorage.removeItem("paker-video-" + (OWN[k] || k));
      } catch (e) {
      }
    }
  };
  const I = window.PakerI18n;
  let saved = "";
  try {
    saved = localStorage.getItem("paker-lang") || "";
  } catch (e) {
  }
  const LANG = I.pick(saved, navigator.languages && navigator.languages.length ? navigator.languages : navigator.language);
  const T = I.translator(LANG);
  const joint = android && typeof window.PakerAndroid.openMusic === "function" || desktop && typeof window.paker.openMusic === "function", webMusic = !android && !desktop && !tv && window === window.top;
  const joined = joint || webMusic;
  const NAMES = joined || tv && !android ? I.JOINT_NAMES : music ? I.MUSIC_NAMES : I.APP_NAMES, NAME = NAMES[LANG] || NAMES.en;
  document.documentElement.lang = LANG;
  document.title = NAME;
  if (android && window.PakerAndroid.setLang) try {
    window.PakerAndroid.setLang(LANG);
  } catch (e) {
  }
  const REGION = (() => {
    const tags = [].concat(navigator.languages || navigator.language || []);
    for (const t of tags) {
      const m = /^[a-z]{2,3}[-_]([A-Z]{2})$/i.exec(t);
      if (m) return m[1].toUpperCase();
    }
    return { pl: "PL", en: "US", de: "DE", fr: "FR", es: "ES", it: "IT", pt: "BR", nl: "NL", cs: "CZ", sk: "SK", uk: "UA", ru: "RU", tr: "TR", zh: "TW" }[LANG] || "US";
  })();
  const NUM = new Intl.NumberFormat(LANG, { notation: "compact", maximumFractionDigits: 1 });
  const DATE = new Intl.DateTimeFormat(LANG, { dateStyle: "medium" });
  const REL = new Intl.RelativeTimeFormat(LANG, { style: "short" });
  const ago = (d) => {
    const s = Math.max(1, (Date.now() - new Date(d)) / 1e3);
    if (!isFinite(s)) return "";
    for (const [u, n] of [["year", 31536e3], ["month", 2592e3], ["week", 604800], ["day", 86400], ["hour", 3600], ["minute", 60]]) if (s >= n) return REL.format(-Math.floor(s / n), u);
    return REL.format(-Math.floor(s), "second");
  };
  const ic = (d, f) => `<svg viewBox="0 0 24 24" width="20" height="20" fill="${f ? "currentColor" : "none"}" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const ICO = {
    speed: ic('<path d="M12 3a9 9 0 0 1 0 18"/><path d="M12 3a9 9 0 0 0 0 18" stroke-dasharray="3 3"/><path d="M10 8.500v7l5.500-3.500z" fill="currentColor"/>'),
    cc: ic('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M10.500 10.500a2 2 0 1 0 0 3M17 10.500a2 2 0 1 0 0 3"/>'),
    loop: ic('<path d="M17 3l3 3-3 3M4 11V9a3 3 0 0 1 3-3h13M7 21l-3-3 3-3M20 13v2a3 3 0 0 1-3 3H4"/><path d="M11 10.500l1.300-.8v4.600"/>'),
    amb: ic('<rect x="5" y="8" width="14" height="8" rx="1"/><path d="M8 5L7 3M12 5V3M16 5l1-2M8 19l-1 2M12 19v2M16 19l1 2"/>'),
    chev: ic('<path d="M9 5l7 7-7 7"/>'),
    home: ic('<path d="M3 11l9-7 9 7"/><path d="M5 10v10h5v-6h4v6h5V10"/>'),
    subs: ic('<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M7 3h10"/><path d="M10.5 9.8v5.4l4.5-2.7z" fill="currentColor"/>'),
    pl: ic('<path d="M4 6h11M4 11h11M4 16h7"/><path d="M16 14.5v6l5-3z" fill="currentColor"/>'),
    like: ic('<path d="M7 11v9H4v-9z"/><path d="M7 11l4-7a2 2 0 0 1 3 2l-1 4h6a2 2 0 0 1 2 2.3l-1.2 6A2 2 0 0 1 17.8 20H7"/>'),
    hist: ic('<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l3 2"/>'),
    mic: ic('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/>'),
    search: ic('<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>'),
    prev: ic('<path d="M15 5l-7 7 7 7"/>'),
    next: ic('<path d="M9 5l7 7-7 7"/>'),
    skipn: ic('<path d="M6 5.5v13L15.5 12z" fill="currentColor"/><path d="M18.5 5.5v13"/>'),
    skipp: ic('<path d="M18 5.5v13L8.5 12z" fill="currentColor"/><path d="M5.5 5.5v13"/>'),
    vol: ic('<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11"/>'),
    mute: ic('<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="M16 9.5l5 5m0-5l-5 5"/>'),
    full: ic('<path d="M4 9V5a1 1 0 0 1 1-1h4M15 4h4a1 1 0 0 1 1 1v4M20 15v4a1 1 0 0 1-1 1h-4M9 20H5a1 1 0 0 1-1-1v-4"/>'),
    ext: ic('<path d="M14 4h6v6"/><path d="M20 4l-9 9"/><path d="M19 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5"/>'),
    link: ic('<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>'),
    plus: ic('<path d="M12 5v14M5 12h14"/>'),
    check: ic('<path d="M5 12l5 5 9-10"/>'),
    trash: ic('<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>'),
    folder: ic('<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>'),
    pip: ic('<rect x="3" y="5" width="18" height="14" rx="2"/><rect x="12" y="11" width="7" height="6" rx="1" fill="currentColor"/>'),
    cast: ic('<path d="M3 8V6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-6"/><path d="M3 12a8 8 0 0 1 8 8M3 16a4 4 0 0 1 4 4"/><circle cx="3.5" cy="20" r=".8" fill="currentColor"/>'),
    gear: ic('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'),
    menu: ic('<path d="M4 6h16M4 12h16M4 18h16"/>'),
    dots: ic('<circle cx="12" cy="5" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="12" cy="19" r="1.6"/>', 1),
    back: ic('<path d="M20 12H5M11 5l-7 7 7 7"/>'),
    close: ic('<path d="M6 6l12 12M18 6L6 18"/>'),
    note: ic('<path d="M9 18V5l11-2v13"/><circle cx="6.500" cy="18" r="2.500"/><circle cx="17.500" cy="16" r="2.500"/>'),
    sleep: ic('<path d="M20 14.500A8 8 0 0 1 9.500 4a8 8 0 1 0 10.500 10.500z"/>'),
    down: ic('<path d="M5 9l7 7 7-7"/>'),
    share: ic('<path d="M14 5l7 6-7 6v-4c-5 0-8 1.5-11 5 .8-5 4-9 11-9.500z"/>'),
    chat: ic('<path d="M4 4h16a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H9l-5 4v-4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z"/><path d="M7 9h10M7 12.500h6"/>'),
    grid: ic('<rect x="4" y="4" width="6.500" height="6.500" rx="1.500"/><rect x="13.500" y="4" width="6.500" height="6.500" rx="1.500"/><rect x="4" y="13.500" width="6.500" height="6.500" rx="1.500"/><rect x="13.500" y="13.500" width="6.500" height="6.500" rx="1.500"/>'),
    help: ic('<circle cx="12" cy="12" r="9"/><path d="M9.4 9.4a2.7 2.7 0 1 1 3.9 2.4c-.9.5-1.3 1-1.3 2M12 16.9v.1"/>'),
    user: ic('<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>')
  };
  const SCOPE = "https://www.googleapis.com/auth/youtube.readonly";
  const REDIRECT = "https://jkusa87-art.github.io/wideo/auth.html";
  let auth = store.get("auth", null);
  if (auth && auth.exp < Date.now() + 6e4) {
    auth = null;
    store.del("auth");
  }
  const fresh = () => !!(auth && auth.exp > Date.now() + 5e3);
  const signedIn = () => fresh() || !!(store.get("tvr", "") && CFG.TV_CLIENT_ID);
  let expTimer = 0;
  function watchExpiry() {
    clearTimeout(expTimer);
    if (auth && !store.get("tvr", "")) expTimer = setTimeout(() => {
      if (!fresh()) {
        auth = null;
        store.del("auth");
        renderAccount();
      }
    }, Math.max(0, auth.exp - Date.now()) + 1e3);
  }
  const AUTH = window.PakerVideoAuthPolicy;
  const AUTH_MODE = desktop ? "desktop" : android ? "android" : "web";
  let popup = null, authGeneration = 0;
  function takeAuth(q) {
    const pending = store.get("authAttempt", null);
    const accepted = AUTH.verify(q, pending, AUTH_MODE, Date.now());
    if (!accepted) return;
    store.del("authAttempt");
    store.del("nonce");
    authGeneration++;
    store.del("shelf");
    store.del("pool");
    store.del("mliked");
    store.del("mlists");
    subsCache = null;
    auth = accepted;
    store.set("auth", auth);
    watchExpiry();
    profile = null;
    loadProfile().then(() => {
      renderAccount();
      go(view.name === "home" ? "subs" : view.name, view.arg, true);
    });
  }
  window.PakerVideoAuth = takeAuth;
  window.addEventListener("message", (e) => {
    if (AUTH_MODE === "web" && popup && e.source === popup && e.origin === location.origin && e.data && typeof e.data.pakerVideoAuth === "string") takeAuth(e.data.pakerVideoAuth);
  });
  try {
    const q = sessionStorage.getItem("paker-video-auth-in");
    sessionStorage.removeItem("paker-video-auth-in");
    localStorage.removeItem("paker-video-auth-in");
    if (q && AUTH_MODE === "web") setTimeout(() => takeAuth(q), 0);
  } catch (e) {
  }
  const posts = /* @__PURE__ */ Object.create(null);
  window.onNativePost = (id, code, text) => {
    const f = posts[id];
    delete posts[id];
    if (f) f(code, text);
  };
  function postForm(url, params) {
    const body = new URLSearchParams(params).toString();
    if (android && window.PakerAndroid.postForm) {
      return new Promise((ok) => {
        const id = Array.from(crypto.getRandomValues(new Uint8Array(16)), (x) => x.toString(16).padStart(2, "0")).join("");
        const timer = setTimeout(() => {
          delete posts[id];
          ok({ status: 0, json: {} });
        }, 35e3);
        posts[id] = (c, t) => {
          clearTimeout(timer);
          let j = {};
          try {
            j = JSON.parse(t);
          } catch (e) {
          }
          ok({ status: c, json: j });
        };
        window.PakerAndroid.postForm(id, url, body);
      });
    }
    if (desktop && window.paker.postForm) return window.paker.postForm(url, body).then((r) => {
      let j = {};
      try {
        j = JSON.parse(r.text);
      } catch (e) {
      }
      return { status: r.status, json: j };
    });
    return fetch(url, { method: "POST", redirect: "error", credentials: "omit", signal: typeof AbortSignal.timeout === "function" ? AbortSignal.timeout(3e4) : void 0, headers: { "Content-Type": "application/x-www-form-urlencoded" }, body }).then((r) => __async(null, null, function* () {
      return { status: r.status, json: yield r.json().catch(() => ({})) };
    }));
  }
  function takeTv(j) {
    auth = { token: j.access_token, exp: Date.now() + (parseInt(j.expires_in, 10) || 3600) * 1e3 };
    store.set("auth", auth);
    if (j.refresh_token) store.set("tvr", j.refresh_token);
    store.del("shelf");
    store.del("pool");
    store.del("mliked");
    store.del("mlists");
    subsCache = null;
    profile = null;
    return loadProfile().then(() => {
      renderAccount();
      go(view.name === "home" ? "subs" : view.name, view.arg, true);
    });
  }
  let refreshing = null;
  const refreshTv = () => refreshing || (refreshing = refreshNow().finally(() => {
    refreshing = null;
  }));
  function refreshNow() {
    return __async(this, null, function* () {
      const gen = authGeneration;
      const rt = store.get("tvr", "");
      if (!rt || !CFG.TV_CLIENT_ID || fresh()) return;
      const r = yield postForm("https://oauth2.googleapis.com/token", { client_id: CFG.TV_CLIENT_ID, client_secret: CFG.TV_CLIENT_SECRET, refresh_token: rt, grant_type: "refresh_token" }).catch(() => null);
      if (gen !== authGeneration) return;
      if (r && r.json.access_token) {
        auth = { token: r.json.access_token, exp: Date.now() + (parseInt(r.json.expires_in, 10) || 3600) * 1e3 };
        store.set("auth", auth);
        if (r.json.refresh_token) store.set("tvr", r.json.refresh_token);
        if (!profile) loadProfile().then(renderAccount);
      } else if (r && r.json.error === "invalid_grant") {
        store.del("tvr");
        auth = null;
        store.del("auth");
        renderAccount();
      }
    });
  }
  function signInDevice() {
    return __async(this, null, function* () {
      const gen = ++authGeneration;
      store.del("authAttempt");
      const ov = modal(`<h3>${T("Zaloguj się kodem")}</h3><p class="mut" id="dMsg">${T("Łączenie z Google…")}</p><div id="dCode" class="dcode"></div><button class="btn sm mx" id="dX">${T("Anuluj")}</button>`);
      let stop = false;
      ov.onclick = null;
      $("#dX").onclick = () => {
        stop = true;
        ov.remove();
      };
      $("#dX").focus();
      const fail = (m) => {
        const e = $("#dMsg");
        if (e && !stop) e.textContent = m;
      };
      const r = yield postForm("https://oauth2.googleapis.com/device/code", { client_id: CFG.TV_CLIENT_ID, scope: SCOPE }).catch(() => null);
      if (stop || gen !== authGeneration) return;
      if (!r || !r.json.user_code) {
        fail(T("Nie udało się połączyć z Google. Spróbuj ponownie."));
        return;
      }
      const d = r.json;
      $("#dMsg").innerHTML = T("Na telefonie lub komputerze otwórz {url} i wpisz kod:", { url: "<b>" + esc(String(d.verification_url || "google.com/device").replace(/^https?:\/\//, "")) + "</b>" });
      $("#dCode").textContent = d.user_code;
      if (!tv) {
        const link = "https://www.google.com/device?user_code=" + encodeURIComponent(d.user_code), b = document.createElement("button");
        b.className = "btn pri";
        b.innerHTML = `${ICO.ext}<span>${T("Otwórz w przeglądarce")}</span>`;
        b.onclick = () => openExt(link);
        $("#dCode").after(b);
        openExt(link);
      }
      let wait = Math.max(3, d.interval || 5);
      const end = Date.now() + (d.expires_in || 1800) * 1e3;
      while (!stop && gen === authGeneration && Date.now() < end) {
        yield new Promise((ok) => setTimeout(ok, wait * 1e3));
        if (stop || gen !== authGeneration) return;
        const t = yield postForm("https://oauth2.googleapis.com/token", { client_id: CFG.TV_CLIENT_ID, client_secret: CFG.TV_CLIENT_SECRET, device_code: d.device_code, grant_type: "urn:ietf:params:oauth:grant-type:device_code" }).catch(() => null);
        if (stop || gen !== authGeneration) return;
        if (!t) continue;
        if (t.json.access_token) {
          stop = true;
          ov.remove();
          toast(T("Zalogowano."));
          takeTv(t.json);
          return;
        }
        if (t.json.error === "slow_down") wait += 5;
        else if (t.json.error === "access_denied") {
          fail(T("Logowanie odrzucone."));
          return;
        } else if (t.json.error && t.json.error !== "authorization_pending") {
          fail(T("Kod wygasł. Spróbuj ponownie."));
          return;
        }
      }
      fail(T("Kod wygasł. Spróbuj ponownie."));
    });
  }
  setTimeout(() => {
    refreshTv();
    watchExpiry();
  }, 0);
  const devicePost = !!(desktop && window.paker.postForm || android && window.PakerAndroid.postForm);
  const tvSubs = () => window.PakerTvApp && window.PakerTvApp.name === "vidaa" ? store.get("tvsubs", []) : [];
  function signInPhone() {
    const open = () => window.PakerSubsZTelefonu({ modal, lang: LANG, done: (l) => {
      store.set("tvsubs", l);
      store.del("shelf");
      subsCache = null;
      toast(T("Gotowe"));
      go("subs", null, true);
    } });
    if (window.PakerSubsZTelefonu) {
      open();
      return;
    }
    const s = document.createElement("script");
    s.src = "telefon.js?v=d7c2219e";
    s.onload = open;
    s.onerror = () => toast(T("Nie udało się połączyć z Google. Spróbuj ponownie."));
    document.head.appendChild(s);
  }
  function signIn() {
    if (window.PakerTvApp && window.PakerTvApp.name === "vidaa") {
      signInPhone();
      return;
    }
    if (CFG.TV_CLIENT_ID && (tv || devicePost)) {
      signInDevice();
      return;
    }
    if (!CFG.CLIENT_ID) {
      toast(T("Logowanie nie jest jeszcze włączone w tej wersji."));
      return;
    }
    authGeneration++;
    const attempt = AUTH.start(AUTH_MODE, Date.now(), crypto);
    store.set("authAttempt", attempt);
    store.del("nonce");
    const u = "https://accounts.google.com/o/oauth2/v2/auth?" + new URLSearchParams({
      client_id: CFG.CLIENT_ID,
      redirect_uri: REDIRECT,
      response_type: "token",
      scope: SCOPE,
      include_granted_scopes: "true",
      prompt: "select_account",
      state: attempt.state
    });
    if (desktop) {
      window.paker.openExternal(u);
      toast(T("Dokończ logowanie w przeglądarce."));
      return;
    }
    if (android) {
      window.PakerAndroid.openUrl(u);
      return;
    }
    popup = window.open(u, "paker-video-auth", "width=500,height=640");
    if (!popup) location.href = u;
  }
  function signOut() {
    authGeneration++;
    store.del("authAttempt");
    store.del("nonce");
    if (popup) {
      try {
        popup.close();
      } catch (e) {
      }
      popup = null;
    }
    clearTimeout(expTimer);
    const token = store.get("tvr", "") || auth && auth.token;
    if (token) fetch("https://oauth2.googleapis.com/revoke", { method: "POST", redirect: "error", credentials: "omit", body: new URLSearchParams({ token }) }).catch(() => {
    });
    auth = null;
    profile = null;
    subsCache = null;
    store.del("tvsubs");
    store.del("auth");
    store.del("tvr");
    store.del("shelf");
    store.del("pool");
    store.del("mliked");
    store.del("mlists");
    renderAccount();
    go("home");
  }
  const canApi = () => signedIn() || !!CFG.API_KEY;
  function api(path, params) {
    return __async(this, null, function* () {
      const q = new URLSearchParams(params);
      const h = {};
      if (!fresh() && store.get("tvr", "")) yield refreshTv();
      if (fresh()) h.Authorization = "Bearer " + auth.token;
      else if (CFG.API_KEY) q.set("key", CFG.API_KEY);
      else throw new Error("nokey");
      let r;
      try {
        r = yield fetch("https://www.googleapis.com/youtube/v3/" + path + "?" + q, { headers: h, redirect: "error", credentials: "omit", signal: typeof AbortSignal.timeout === "function" ? AbortSignal.timeout(2e4) : void 0 });
      } catch (e) {
        throw new Error("network");
      }
      const j = yield r.json().catch(() => ({}));
      if (r.status === 401 && auth) {
        auth = null;
        store.del("auth");
        if (store.get("tvr", "") && !params.__again) {
          yield refreshTv();
          if (fresh()) {
            const again = Object.assign({}, params);
            Object.defineProperty(again, "__again", { value: true });
            return api(path, again);
          }
        }
        renderAccount();
        throw new Error("expired");
      }
      if (!r.ok) throw new Error(API.errorCode(r.status, j));
      return j;
    });
  }
  const best = (th) => th && (th.standard || th.high || th.medium || th.default || {}).url || "";
  function dur(iso) {
    const m = /PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/.exec(iso || "");
    if (!m) return "";
    const h = +m[1] || 0, mi = +m[2] || 0, s = +m[3] || 0;
    if (!h && !mi && !s) return T("NA ŻYWO");
    return (h ? h + ":" + String(mi).padStart(2, "0") : mi) + ":" + String(s).padStart(2, "0");
  }
  function vItem(v) {
    const s = v.snippet || {};
    return {
      kind: "video",
      id: v.id,
      title: s.title,
      ch: s.channelTitle,
      chId: s.channelId,
      thumb: best(s.thumbnails),
      date: s.publishedAt,
      cat: s.categoryId || "",
      views: v.statistics && v.statistics.viewCount,
      dur: v.contentDetails ? dur(v.contentDetails.duration) : "",
      live: s.liveBroadcastContent === "live",
      tall: !!(v.player && +v.player.embedHeight > +v.player.embedWidth)
    };
  }
  const SHAPE = { maxHeight: 720 }, noShorts = () => store.get("noShorts", true);
  const isShort = (x) => {
    if (x.kind !== "video" || x.live || !x.dur) return x.kind === "video" && /#shorts?\b/i.test(x.title || "");
    const t = secs(x.dur);
    return t > 0 && (t <= 60 || t <= 181 && (x.tall || /#shorts?\b/i.test(x.title || "")));
  };
  const full = (l) => noShorts() ? l.filter((x) => !isShort(x)) : l;
  function uploads(id, p) {
    return __async(this, null, function* () {
      if (noShorts() && !/^UU:/.test(p.pageToken || "")) try {
        const j2 = yield api("playlistItems", __spreadProps(__spreadValues({}, p), { playlistId: "UULF" + id.slice(2) }));
        if ((j2.items || []).length) {
          j2.films = true;
          return j2;
        }
      } catch (e) {
        if (e.message === "quota" || e.message === "expired" || e.message === "network") throw e;
      }
      const j = yield api("playlistItems", __spreadProps(__spreadValues({}, p), { pageToken: (p.pageToken || "").replace(/^UU:/, ""), playlistId: "UU" + id.slice(2) }));
      if (j.nextPageToken) j.nextPageToken = "UU:" + j.nextPageToken;
      return j;
    });
  }
  function enrich(items2) {
    return __async(this, null, function* () {
      const ids = items2.filter((x) => x.kind === "video").map((x) => x.id);
      if (!ids.length) return items2;
      try {
        const m = {}, parts = [];
        for (let i = 0; i < ids.length; i += 50) parts.push(ids.slice(i, i + 50));
        (yield Promise.all(parts.map((l) => api("videos", __spreadProps(__spreadValues({ part: "snippet,contentDetails,statistics,player" }, SHAPE), { id: l.join(","), hl: LANG }))))).forEach((j) => (j.items || []).forEach((v) => {
          m[v.id] = vItem(v);
        }));
        return items2.map((x) => x.kind === "video" && m[x.id] ? Object.assign({}, x, m[x.id], { thumb: x.thumb || m[x.id].thumb }) : x);
      } catch (e) {
        return items2;
      }
    });
  }
  const CATS = [["", "Wszystkie"], ["10", "Muzyka"], ["20", "Gry"], ["25", "Wiadomości"], ["28", "Nauka i technika"], ["17", "Sport"], ["24", "Rozrywka"]];
  const folders = () => store.get("folders", {});
  let subFolder = store.get("subFolder", "");
  const inFolder = (id) => !subFolder || (folders()[subFolder] || []).includes(id);
  const folderChips = () => [["", "Wszystkie"]].concat(Object.keys(folders()).map((n) => [n, n]), [["+", "＋"]]);
  const onFolderChip = (v) => {
    if (v === "+") {
      openFolders();
      return;
    }
    subFolder = v;
    store.set("subFolder", v);
    go(view.name, null, true);
  };
  const secs = (d) => String(d).split(":").reduce((a, v) => a * 60 + (+v || 0), 0);
  let flt = { type: "", dur: "", when: "" };
  const suggest = window.PakerSuggest.init({ lang: store.get("slang", "") || LANG, region: REGION }), fixes = /* @__PURE__ */ new Map();
  const channelNames = () => (subsCache || []).map((x) => x.title).concat(store.get("history", []).map((x) => x.ch)).filter(Boolean);
  const exact = (q) => {
    fixes.set(q, "");
    addSearch(q);
    go("search", q, true);
  };
  const WHEN = { day: 1, week: 7, month: 30, year: 365 };
  const SRC = {
    home: (cat) => music && cat == null ? SRC.music() : cat === "fy" || cat == null && canFy() ? {
      title: T("Dla Ciebie"),
      needs: "api",
      chips: homeChips(),
      chip: "fy",
      fy: true,
      note: T("Propozycje powstają na tym urządzeniu z Twoich subskrypcji, polubionych i filmów oglądanych w tym programie."),
      page(tok) {
        return __async(this, null, function* () {
          const p = yield fyPool(), all = FY.rank({ taste: p.taste, pool: p.pool, popular: p.popular, history: store.get("history", []), no: fyNo(), now: Date.now(), slot: fySlot() }), at = +tok || 0;
          if (!all.length) return SRC.home("").page(tok);
          return { items: all.slice(at, at + 40), next: at + 40 < all.length ? String(at + 40) : null };
        });
      }
    } : { title: T("Na czasie"), needs: "api", chips: homeChips(), chip: cat || "", page(tok) {
      return __async(this, null, function* () {
        const p = __spreadProps(__spreadValues({ part: "snippet,contentDetails,statistics,player" }, SHAPE), { chart: "mostPopular", regionCode: REGION, maxResults: 50, hl: LANG, pageToken: tok || "" });
        if (cat) p.videoCategoryId = cat;
        const own = cat && !tok && canFy() ? yield fyPool().then((x) => FY.rank({ taste: x.taste, pool: x.pool, popular: [], history: store.get("history", []), no: fyNo(), now: Date.now(), slot: fySlot(), cat })).catch(() => []) : [];
        const j = yield api("videos", p), mine = own.slice(0, 24), ids = new Set(mine.map((x) => x.id));
        return { items: mine.concat((j.items || []).map(vItem).filter((x) => !ids.has(x.id))), next: j.nextPageToken };
      });
    } },
    search: (q) => ({ title: T("Wyniki: „{q}”", { q: fixes.get(q) || q }), fixed: fixes.get(q) ? q : "", needs: "api", filters: true, page(tok) {
      return __async(this, null, function* () {
        if (!tok && !fixes.has(q)) {
          const c = yield Promise.race([suggest.fix(q, channelNames()), new Promise((ok) => setTimeout(() => ok(""), 5e3))]).catch(() => "");
          fixes.set(q, c);
          if (c && src === this) {
            this.title = T("Wyniki: „{q}”", { q: c });
            this.fixed = q;
            store.set("sh", store.get("sh", []).filter((x) => x !== q));
            addSearch(c);
            renderHead();
          }
        }
        const sp = { part: "snippet", q: fixes.get(q) || q, type: flt.dur ? "video" : flt.type || "video,channel,playlist", maxResults: 25, safeSearch: "moderate", relevanceLanguage: store.get("slang", "") || LANG, regionCode: REGION, pageToken: tok || "" };
        if (music) sp.topicId = "/m/04rlf";
        if (flt.dur) sp.videoDuration = flt.dur;
        if (flt.when) sp.publishedAfter = new Date(Date.now() - WHEN[flt.when] * 864e5).toISOString();
        const j = yield api("search", sp);
        if (!tok) keepThumb(fixes.get(q) || q, j.items);
        const items2 = (j.items || []).map((x) => {
          const s = x.snippet || {}, k = x.id.kind.split("#")[1];
          if (k === "channel") return { kind: "channel", id: x.id.channelId, title: s.title, thumb: best(s.thumbnails), desc: s.description };
          if (k === "playlist") return { kind: "playlist", id: x.id.playlistId, title: s.title, ch: s.channelTitle, chId: s.channelId, thumb: best(s.thumbnails) };
          return { kind: "video", id: x.id.videoId, title: s.title, ch: s.channelTitle, chId: s.channelId, thumb: best(s.thumbnails), date: s.publishedAt, live: s.liveBroadcastContent === "live" };
        });
        return { items: yield enrich(items2), next: j.nextPageToken };
      });
    } }),
    subs: () => ({ title: T("Subskrypcje"), needs: "login", chips: folderChips(), chip: subFolder, onChip: onFolderChip, tabs: [["subs", T("Najnowsze filmy")], ["channels", T("Kanały")]], page(tok) {
      return __async(this, null, function* () {
        if (tok) return { items: [] };
        const subs = yield allSubs();
        const top = subs.filter((c) => inFolder(c.id)).slice(0, 25);
        const lists = yield Promise.all(top.map((c) => uploads(c.id, { part: "snippet,contentDetails", maxResults: 6 }).then((j) => j.items || []).catch(() => [])));
        let items2 = [].concat(...lists).filter((x) => x.contentDetails && x.snippet.title !== "Private video" && x.snippet.title !== "Deleted video").map((x) => ({ kind: "video", id: x.contentDetails.videoId, title: x.snippet.title, ch: x.snippet.channelTitle, chId: x.snippet.channelId, thumb: best(x.snippet.thumbnails), date: x.contentDetails.videoPublishedAt || x.snippet.publishedAt }));
        items2.sort((a, b) => String(b.date).localeCompare(String(a.date)));
        items2 = items2.slice(0, 100);
        items2 = yield enrich(items2);
        if (store.get("hideSeen", false)) {
          const seen = new Set(store.get("history", []).map((x) => x.id));
          items2 = items2.filter((x) => !seen.has(x.id));
        }
        return { items: items2 };
      });
    } }),
    channels: () => ({ title: T("Subskrypcje"), needs: "login", tabs: [["subs", T("Najnowsze filmy")], ["channels", T("Kanały")]], page(tok) {
      return __async(this, null, function* () {
        if (tok) return { items: [] };
        return { items: yield allSubs() };
      });
    } }),
    playlists: () => ({ title: T("Playlisty"), needs: "login", page(tok) {
      return __async(this, null, function* () {
        const j = yield api("playlists", { part: "snippet,contentDetails", mine: "true", maxResults: 50, pageToken: tok || "", hl: LANG });
        return { items: (j.items || []).map((p) => ({ kind: "playlist", id: p.id, title: p.snippet.title, ch: p.snippet.channelTitle, thumb: best(p.snippet.thumbnails), count: p.contentDetails && p.contentDetails.itemCount })), next: j.nextPageToken };
      });
    } }),
    playlist: (id) => ({ title: T("Playlista"), needs: "api", playAll: id, page(tok) {
      return __async(this, null, function* () {
        const j = yield api("playlistItems", { part: "snippet,contentDetails", playlistId: id, maxResults: 50, pageToken: tok || "" });
        const items2 = (j.items || []).filter((x) => x.contentDetails && x.snippet.title !== "Private video" && x.snippet.title !== "Deleted video").map((x) => ({ kind: "video", id: x.contentDetails.videoId, list: id, title: x.snippet.title, ch: x.snippet.videoOwnerChannelTitle || "", chId: x.snippet.videoOwnerChannelId, thumb: best(x.snippet.thumbnails), date: x.contentDetails.videoPublishedAt }));
        return { items: yield enrich(items2), next: j.nextPageToken };
      });
    } }),
    liked: () => ({ title: T("Polubione"), needs: "login", page(tok) {
      return __async(this, null, function* () {
        const j = yield api("videos", { part: "snippet,contentDetails,statistics", myRating: "like", maxResults: 50, pageToken: tok || "", hl: LANG });
        return { items: (j.items || []).map(vItem), next: j.nextPageToken };
      });
    } }),
    channel: (id) => ({ title: T("Kanał"), needs: "api", page(tok) {
      return __async(this, null, function* () {
        if (!tok) {
          const c = yield api("channels", { part: "snippet,statistics,contentDetails", id, hl: LANG });
          const ch = c.items && c.items[0];
          if (ch) {
            chInfo = { id, title: ch.snippet.title, thumb: best(ch.snippet.thumbnails), subs: ch.statistics && !ch.statistics.hiddenSubscriberCount ? ch.statistics.subscriberCount : null, videos: ch.statistics && ch.statistics.videoCount };
            renderHead();
          }
        }
        const j = yield uploads(id, { part: "snippet,contentDetails", maxResults: 50, pageToken: tok || "" });
        const items2 = (j.items || []).filter((x) => x.contentDetails).map((x) => ({ kind: "video", id: x.contentDetails.videoId, title: x.snippet.title, ch: x.snippet.channelTitle, chId: id, thumb: best(x.snippet.thumbnails), date: x.contentDetails.videoPublishedAt })).sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
        return { items: yield enrich(items2), next: j.nextPageToken, films: j.films };
      });
    } }),
    /* Główna w trybie muzyki: rzędy. Historia jest z tego urządzenia, więc pokazuje się także wtedy, gdy YouTube nie odpowiada. */
    music: () => ({ title: T("Muzyka"), needs: "api", rows: true, page() {
      return __async(this, null, function* () {
        const h = store.get("history", []), out = [], row = (t, l) => {
          const seen = /* @__PURE__ */ new Set();
          full(l).filter((x) => x.id && !seen.has(x.id) && seen.add(x.id)).slice(0, 24).forEach((x) => out.push(Object.assign({}, x, { row: T(t) })));
        };
        row("Ostatnio uruchamiane", h);
        row("Posłuchaj jeszcze raz", h.filter((x) => x.n > 1).sort((a, b) => b.n - a.n));
        const on = signedIn(), ask = (k, hrs, fn) => kept(k, hrs, fn).then((l) => [l], (e) => [[], e]);
        const [[hits, bad], [own], [liked], [lists]] = yield Promise.all([
          ask("mhits", 3, () => __async(null, null, function* () {
            return (yield SRC.home("10").page("")).items;
          })),
          canFy() ? fyPool().then((x) => [FY.rank({ taste: x.taste, pool: x.pool, popular: x.popular, history: h, no: fyNo(), now: Date.now(), slot: fySlot(), cat: "10" })], () => [[]]) : [[]],
          on ? ask("mliked", 1, () => __async(null, null, function* () {
            return (yield SRC.liked().page("")).items.filter((x) => x.cat === "10");
          })) : [[]],
          on ? ask("mlists", 1, () => __async(null, null, function* () {
            return (yield SRC.playlists().page("")).items;
          })) : [[]]
        ]);
        if (bad && !out.length) throw bad;
        row("Dla Ciebie", own);
        row("Popularna muzyka", hits);
        row("Polubione", liked);
        row("Twoje playlisty", lists);
        MOODS.forEach(([n, c]) => {
          if (n !== "Disco polo" || LANG === "pl") out.push({ kind: "mood", id: "mood-" + n, title: T(n), c, row: T("Gatunki i nastroje") });
        });
        return { items: out, films: true };
      });
    } }),
    history: () => ({ title: T("Historia"), local: "history", note: T("Historia oglądania jest zapisana tylko na tym urządzeniu."), page() {
      return __async(this, null, function* () {
        return { items: store.get("history", []) };
      });
    } })
  };
  const MOODS = [["Pop", "#e0457b"], ["Rock", "#b3392f"], ["Hip-hop", "#7a4bd1"], ["Disco polo", "#d9822b"], ["Do tańca", "#1f8f6a"], ["Spokojna muzyka", "#2f6db3"], ["Do auta", "#59616e"], ["Do ćwiczeń", "#c2521b"], ["Muzyka klasyczna", "#8a6d3b"], ["Jazz", "#30507a"], ["Dla dzieci", "#3d9140"]];
  function kept(k, hrs, fn) {
    return __async(this, null, function* () {
      const a = store.get(k, null), ok = a && a.lang === LANG && Array.isArray(a.items) && a.at <= Date.now();
      if (ok && Date.now() - a.at < hrs * 36e5) return a.items;
      try {
        const l = yield fn();
        store.set(k, { at: Date.now(), lang: LANG, items: l.slice(0, 50).map((x) => Object.assign({}, x, { desc: "" })) });
        return l;
      } catch (e) {
        if (ok && a.items.length) return a.items;
        throw e;
      }
    });
  }
  SRC.channelVideos = (id) => __async(null, null, function* () {
    const j = yield uploads(id, { part: "snippet,contentDetails", maxResults: 15 });
    return enrich((j.items || []).filter((x) => x.contentDetails).map((x) => ({ kind: "video", id: x.contentDetails.videoId, title: x.snippet.title, ch: x.snippet.channelTitle, chId: id, thumb: best(x.snippet.thumbnails), date: x.contentDetails.videoPublishedAt })));
  });
  const FY = window.PakerForYou, fyNo = () => new Set(store.get("fyno", [])), fySlot = () => Math.floor(Date.now() / 216e5);
  const canFy = () => canApi() && (signedIn() || new Set(store.get("history", []).map((x) => x.chId).filter(Boolean)).size >= 3);
  const homeChips = () => (canFy() ? [["fy", "Dla Ciebie"]] : []).concat(CATS);
  let fyBusy = null;
  function fyPool() {
    return fyBusy || (fyBusy = fyLoad().finally(() => {
      fyBusy = null;
    }));
  }
  function fyLoad() {
    return __async(this, null, function* () {
      const history2 = store.get("history", []), no = fyNo(), old = store.get("pool", null), fresh6 = old && Date.now() - old.at < 216e5 && old.at <= Date.now() && old.lang === LANG;
      if (fresh6) return { taste: FY.tastes({ subs: old.subs.map((id) => ({ id })), history: history2, liked: old.liked, no }), pool: old.pool, popular: old.popular };
      let subs = [], liked = [];
      if (signedIn()) {
        try {
          subs = yield allSubs();
        } catch (e) {
          if (/quota|expired|network/.test(e.message)) {
            if (old) return { taste: FY.tastes({ subs: old.subs.map((id) => ({ id })), history: history2, liked: old.liked, no }), pool: old.pool, popular: old.popular };
            throw e;
          }
        }
        try {
          liked = (yield SRC.liked().page("")).items;
        } catch (e) {
        }
      }
      const taste = FY.tastes({ subs, history: history2, liked, no }), ids = FY.channels(taste, fySlot());
      const lists = yield Promise.all(ids.map((id) => uploads(id, { part: "snippet,contentDetails", maxResults: 10 }).then((j) => (j.items || []).filter((x) => x.contentDetails && x.snippet.title !== "Private video" && x.snippet.title !== "Deleted video").map((x) => ({ kind: "video", id: x.contentDetails.videoId, title: x.snippet.title, ch: x.snippet.channelTitle, chId: id, thumb: best(x.snippet.thumbnails), date: x.contentDetails.videoPublishedAt || x.snippet.publishedAt }))).catch(() => [])));
      const pool = full(yield enrich([].concat(...lists))), popular2 = [];
      for (const cat of FY.topCats(taste, pool)) try {
        popular2.push(...full((yield api("videos", __spreadProps(__spreadValues({ part: "snippet,contentDetails,statistics,player" }, SHAPE), { chart: "mostPopular", regionCode: REGION, videoCategoryId: cat, maxResults: 30, hl: LANG }))).items.map(vItem)));
      } catch (e) {
      }
      if (!popular2.length) try {
        popular2.push(...full((yield SRC.home("").page("")).items));
      } catch (e) {
      }
      if (pool.length) store.set("pool", { at: Date.now(), lang: LANG, subs: subs.map((x) => x.id), liked: liked.slice(0, 50).map((x) => ({ chId: x.chId })), pool, popular: popular2 });
      return { taste, pool, popular: popular2 };
    });
  }
  let subsCache = null;
  function allSubs() {
    return __async(this, null, function* () {
      if (subsCache) return subsCache;
      if (tvSubs().length) return subsCache = tvSubs();
      let out = [], tok = "";
      for (let i = 0; i < 10; i++) {
        const j = yield api("subscriptions", { part: "snippet", mine: "true", maxResults: 50, order: "alphabetical", pageToken: tok });
        out = out.concat((j.items || []).map((s) => ({ kind: "channel", id: s.snippet.resourceId.channelId, title: s.snippet.title, thumb: best(s.snippet.thumbnails), desc: s.snippet.description })));
        tok = j.nextPageToken;
        if (!tok) break;
      }
      subsCache = out;
      return out;
    });
  }
  const MUSIC_SITES = [
    { id: "ytmusic", n: "YouTube Music", u: "https://music.youtube.com/", c: "#ff0033" },
    { id: "spotify", n: "Spotify", u: "https://open.spotify.com/", c: "#1db954", drm: 1 },
    { id: "tidal", n: "TIDAL", u: "https://tidal.com/", c: "#4b5563", drm: 1 },
    { id: "deezer", n: "Deezer", u: "https://www.deezer.com/", c: "#a238ff", drm: 1 },
    { id: "soundcloud", n: "SoundCloud", u: "https://soundcloud.com/", c: "#ff5500" },
    { id: "apple", n: "Apple Music", u: "https://music.apple.com/", c: "#fa2d48", drm: 1 },
    { id: "amazon", n: "Amazon Music", u: "https://music.amazon.com/", c: "#25d1da", drm: 1 },
    { id: "bandcamp", n: "Bandcamp", u: "https://bandcamp.com/", c: "#1da0c3" }
  ];
  const SITES = music ? MUSIC_SITES : [
    { id: "twitch", n: "Twitch", u: "https://www.twitch.tv/", c: "#9146ff" },
    { id: "vimeo", n: "Vimeo", u: "https://vimeo.com/", c: "#1ab7ea" },
    { id: "dailymotion", n: "Dailymotion", u: "https://www.dailymotion.com/", c: "#0066dc" },
    { id: "peertube", n: "PeerTube", u: "https://sepiasearch.org/", c: "#f1680d" },
    { id: "archive", n: "Archive.org", u: "https://archive.org/details/movies", c: "#6b7280" },
    { id: "tvp", n: "TVP VOD", u: "https://vod.tvp.pl/", c: "#0b5cad" },
    { id: "cda", n: "CDA", u: "https://www.cda.pl/", c: "#1b6bd1" },
    { id: "player", n: "Player.pl", u: "https://www.player.pl/", c: "#e4002b", drm: 1 },
    { id: "netflix", n: "Netflix", u: "https://www.netflix.com/", c: "#e50914", drm: 1 },
    { id: "hbomax", n: "HBO Max", u: "https://www.hbomax.com/", c: "#5b2bd6", drm: 1 },
    { id: "disney", n: "Disney+", u: "https://www.disneyplus.com/", c: "#113ccf", drm: 1 },
    { id: "prime", n: "Prime Video", u: "https://www.primevideo.com/", c: "#1a98ff", drm: 1 }
  ];
  const SERVICE_ICONS = Object.freeze({
    youtube: ic('<rect x="3" y="5" width="18" height="14" rx="4"/><path d="M10 9l5 3-5 3z" fill="currentColor"/>'),
    twitch: ic('<path d="M3 4h18v13h-5l-4 4v-4H3z"/><path d="M9 8v5m6-5v5"/>'),
    vimeo: ic('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M6 5v14m12-14v14M3 9h3m12 0h3M3 15h3m12 0h3"/>'),
    dailymotion: ic('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 10v4l4-2z" fill="currentColor"/><path d="M14 9h4m-4 6h4"/>'),
    peertube: ic('<circle cx="5" cy="12" r="3"/><circle cx="18" cy="5" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8 11l7-5m-7 7 7 5"/>'),
    archive: ic('<path d="M3 8l9-5 9 5H3zm2 12h14M7 9v8m5-8v8m5-8v8M3 18h18"/>'),
    tvp: ic('<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M8 2l4 4 4-4M7 10h10m-5 0v5"/>'),
    cda: ic('<rect x="3" y="5" width="18" height="13" rx="2"/><path d="M9 21h6m-3-3v3M10 8v7l5-3.5z" fill="currentColor"/>'),
    player: ic('<path d="M4 20V4h10a4 4 0 0 1 0 8H8"/><path d="M11 16h9m-4-4 4 4-4 4"/>'),
    netflix: ic('<path d="M5 19V5l14 14V5M2 21h20"/>'),
    hbomax: ic('<path d="M3 7l2 12h14l2-12H3zm3 0L4 3m7 4 2-4m4 4 3-4"/><path d="M10 11v4l4-2z" fill="currentColor"/>'),
    disney: ic('<path d="M12 3l2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5z"/><path d="M19 3v4m-2-2h4"/>'),
    prime: ic('<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M9 7v7l6-3.5z" fill="currentColor"/><path d="M5 20q7 4 14 0m-4-1 4 1-1 3"/>')
  });
  const serviceUrl = (id) => id === "youtube" ? "https://www.youtube.com/" : SITES.concat(MUSIC_SITES).find((x) => x.id === id).u;
  const iconUrls = (u) => [new URL("/favicon.ico", u).href, "https://www.google.com/s2/favicons?sz=64&domain=" + new URL(u).hostname];
  function realIcon(box, u) {
    if (!box || box.dataset.real) return;
    box.dataset.real = "1";
    const urls = iconUrls(u), im = new Image();
    im.alt = "";
    im.referrerPolicy = "no-referrer";
    let n = 0;
    const next = () => {
      if (n < urls.length) im.src = urls[n++];
    };
    im.onload = () => {
      if (im.naturalWidth < 16) next();
      else {
        box.replaceChildren(im);
        box.classList.add("hasimg");
      }
    };
    im.onerror = next;
    next();
  }
  const both = joined && !tv, musicRow = (x) => '<button type="button" role="menuitem" tabindex="-1" data-service="' + x.id + '"><span class="service-icon">' + ICO.note + '</span><span class="service-name">' + esc(x.n) + "</span></button>";
  const serviceRows = () => '<button type="button" role="menuitem" tabindex="-1" data-service="youtube" aria-current="true"><span class="service-icon">' + SERVICE_ICONS.youtube + '</span><span class="service-name">YouTube</span>' + ICO.check + "</button>" + (both ? musicRow(MUSIC_SITES[0]) + '<h4 role="presentation">' + T("Wideo") + "</h4>" : "") + SITES.map((x) => '<button type="button" role="menuitem" tabindex="-1" data-service="' + x.id + '"><span class="service-icon">' + SERVICE_ICONS[x.id] + '</span><span class="service-name">' + esc(x.n) + "</span>" + (x.drm ? '<small class="service-drm">DRM</small>' : "") + ICO.ext + "</button>").join("") + (both ? '<h4 role="presentation">' + T("Muzyka") + "</h4>" + MUSIC_SITES.slice(1).map(musicRow).join("") : "");
  let TV = null;
  const NAV = [["home", "home", "Na czasie"], ["subs", "subs", "Subskrypcje"], ["playlists", "pl", "Playlisty"], ["liked", "like", "Polubione"], ["history", "hist", "Historia"], ["sites", "grid", "Serwisy"]];
  $("#app").innerHTML = `
  <header>
    <div class="video-brand"><button class="ham" id="ham" title="${T("Menu")}" aria-label="${T("Menu")}">${ICO.menu}</button><img class="logo" id="logo" src="icon.png" alt="">
    <div class="ttl"><h1>${esc(NAME.replace(/ by Paker$/, ""))}<span> by Paker</span></h1><small>${T("YouTube i inne serwisy w jednym miejscu")}</small></div></div>
    <div id="serviceSwitch">
      <button id="serviceTrigger" type="button" aria-haspopup="menu" aria-expanded="false" aria-controls="serviceMenu" aria-label="${esc(T("Wybierz serwis"))}: YouTube" title="${esc(T("Wybierz serwis"))}"><i class="service-icon">${SERVICE_ICONS.youtube}</i><span>YouTube</span><svg class="service-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button>
      <div id="servicePanel" hidden><div id="serviceMenu" role="menu" aria-labelledby="serviceTrigger">${serviceRows()}</div><p>${esc(T("Pozostałe serwisy otwierają się osobno."))}</p></div>
    </div>
    <button class="hib vopen" type="button" title="${T("Szukaj głosem")}" aria-label="${T("Szukaj głosem")}">${ICO.mic}</button>
    <button class="hib" id="sOpen" title="${T("Szukaj")}" aria-label="${T("Szukaj")}">${ICO.search}</button>
    <form id="sf" class="sf" role="search"><button type="button" class="hib" id="sBack" title="${T("Wróć")}" aria-label="${T("Wróć")}">${ICO.back}</button><input id="q" type="search" autocomplete="off" enterkeyhint="search" placeholder="${esc(T("Szukaj w YouTube lub wklej link do filmu"))}" aria-label="${esc(T("Szukaj w YouTube"))}"><button type="button" class="ib vopen" title="${T("Szukaj głosem")}" aria-label="${T("Szukaj głosem")}">${ICO.mic}</button><button class="ib" title="${T("Szukaj")}" aria-label="${T("Szukaj")}">${ICO.search}</button></form>
    <span class="gw"><button class="ib gear" id="gear" title="${T("Ustawienia")}" aria-label="${T("Ustawienia")}">${ICO.gear}</button></span>
    <div id="acct" class="acct"></div>
    <select id="lang" hidden aria-label="${T("Język")}">${Object.keys(I.NAMES).map((c) => `<option value="${c}"${c === LANG ? " selected" : ""}>${I.NAMES[c]}</option>`).join("")}</select>
  </header>
  <div class="body">
    <nav id="nav" class="nav">${NAV.map(([id, ico, lbl]) => `${id === "playlists" || id === "sites" ? "<hr>" : ""}<button data-v="${id}" title="${T(lbl)}">${ICO[ico]}<span>${T(!tv && id === "home" ? "Główna" : lbl)}</span></button>`).join("")}${both ? `<button data-music class="nmz" title="${T("Muzyka")}">${ICO.note}<span>${T("Muzyka")}</span></button>` : ""}${tv ? "" : `<button data-v="me" class="nme" title="${T("Ty")}"><i id="meIco">${ICO.user}</i><span>${T("Ty")}</span></button>`}${localPlayer ? `<hr><button id="openLocal" title="${esc(T("Filmy i muzyka z dysku"))}">${ICO.folder}<span>${T("Filmy i muzyka z dysku")}</span></button>` : ""}${deviceVideos ? `<hr><button data-local title="${esc(T("Filmy z urządzenia"))}">${ICO.folder}<span>${T("Filmy z urządzenia")}</span></button>` : ""}${tv ? "" : `<button id="howTo" type="button" title="${T("Jak to działa")}">${ICO.help}<span>${T("Jak to działa")}</span></button>`}</nav>
    <main id="main"></main>
  </div>
  <div class="foot">${T("Filmy odtwarza oficjalny odtwarzacz YouTube.")} <a href="https://jkusa87-art.github.io/" target="_blank" rel="noopener">${T("Program z rodziny Paker")}</a> · ${T("YouTube jest znakiem towarowym Google LLC.")} <a href="https://www.youtube.com/t/terms" target="_blank" rel="noopener">${T("Warunki YouTube")}</a> · <a href="https://policies.google.com/privacy" target="_blank" rel="noopener">${T("Prywatność Google")}</a></div>`;
  $("#lang").onchange = (e) => {
    try {
      localStorage.setItem("paker-lang", e.target.value);
    } catch (er) {
    }
    location.reload();
  };
  function openExt(u) {
    if (desktop) window.paker.openExternal(u);
    else if (android) window.PakerAndroid.openUrl(u);
    else window.open(u, "_blank", "noopener");
  }
  const openMusic = (id) => {
    try {
      if (player && player.pauseVideo) player.pauseVideo();
    } catch (e) {
    }
    if (webMusic) musicPage(id || "");
    else if (desktop) window.paker.openMusic(id || "");
    else nativeCall("openMusic", id || "");
  };
  let mz = null;
  function musicPage(id) {
    const s = MUSIC_SITES.find((x) => x.id === id);
    if (s) {
      window.open(s.u, "_blank", "noopener");
      return;
    }
    if (layer) {
      closeLayer(() => musicPage(id));
      return;
    }
    if (!mz) {
      mz = document.createElement("iframe");
      mz.id = "mz";
      mz.title = T("Muzyka");
      mz.allow = "autoplay; fullscreen";
      mz.src = "../muzyka/" + (id ? "#" + id : "");
      document.body.appendChild(mz);
    } else if (id) mz.contentWindow.postMessage({ paker: "open", id }, location.origin);
    mz.hidden = false;
    document.documentElement.classList.add("mzon");
    openLayer(musicHide);
    setTimeout(() => mz.focus(), 50);
  }
  function musicHide() {
    if (!mz || mz.hidden) return;
    mz.hidden = true;
    document.documentElement.classList.remove("mzon");
    document.title = NAME;
    const b = $(".nmz");
    if (b) b.focus();
  }
  if (webMusic) window.addEventListener("message", (e) => {
    if (e.origin === location.origin && mz && e.source === mz.contentWindow && e.data && e.data.paker === "wideo") closeLayer();
  });
  document.addEventListener("click", (e) => {
    const b = both && e.target.closest("[data-music]");
    if (b) openMusic(b.dataset.music);
  });
  document.addEventListener("click", (e) => {
    if (deviceVideos && e.target.closest("[data-local]")) nativeCall("openLocal");
  });
  document.addEventListener("click", (e) => {
    const a = e.target.closest && e.target.closest("a[target=_blank]");
    if (a && (desktop || android)) {
      e.preventDefault();
      openExt(a.href);
    }
  });
  let toastT;
  function toast(msg) {
    const old = $(".toast");
    if (old) old.remove();
    const t = document.createElement("div");
    t.className = "toast";
    t.textContent = msg;
    t.setAttribute("role", "status");
    document.body.appendChild(t);
    clearTimeout(toastT);
    toastT = setTimeout(() => t.remove(), 3200);
  }
  let profile = null;
  function loadProfile() {
    return __async(this, null, function* () {
      if (!signedIn()) return;
      try {
        const j = yield api("channels", { part: "snippet", mine: "true" });
        const c = j.items && j.items[0];
        profile = c ? { name: c.snippet.title, thumb: best(c.snippet.thumbnails) } : { name: T("Konto Google") };
      } catch (e) {
        profile = { name: T("Konto Google") };
      }
    });
  }
  function renderAccount() {
    if (TV) TV.account();
    const a = $("#acct");
    if ($("#meIco")) $("#meIco").innerHTML = signedIn() && profile && profile.thumb ? `<img src="${esc(profile.thumb)}" alt="" referrerpolicy="no-referrer">` : ICO.user;
    if (view.name === "me") renderMe();
    if (signedIn()) {
      a.innerHTML = `<button class="who" id="who" title="${esc(profile ? profile.name : "")}">${profile && profile.thumb ? `<img src="${esc(profile.thumb)}" alt="" referrerpolicy="no-referrer">` : ICO.user}<span>${esc(profile ? profile.name : T("Konto Google"))}</span></button>`;
      $("#who").onclick = () => {
        if ($(".menu")) {
          $(".menu").remove();
          return;
        }
        const m = document.createElement("div");
        m.className = "menu";
        m.innerHTML = `<button id="mYt">${ICO.ext} ${T("Moje konto na YouTube")}</button><button id="mOut">${T("Wyloguj się")}</button>`;
        a.appendChild(m);
        $("#mYt").onclick = () => {
          m.remove();
          openExt("https://www.youtube.com/account");
        };
        $("#mOut").onclick = () => {
          m.remove();
          signOut();
        };
        setTimeout(() => document.addEventListener("click", function off(e) {
          if (!m.contains(e.target)) {
            m.remove();
            document.removeEventListener("click", off);
          }
        }), 0);
      };
    } else {
      a.innerHTML = `<button class="btn pri" id="signin">${ICO.user}<span>${T("Zaloguj się")}</span></button>`;
      $("#signin").onclick = signIn;
    }
  }
  function openFolders() {
    const ov = modal(`<h3>${T("Foldery")}</h3><div class="flist">${Object.keys(folders()).map((n) => `<div class="frow"><span>${esc(n)}</span><button class="btn sm danger" data-d="${esc(n)}" title="${T("Usuń folder")}">${ICO.trash}</button></div>`).join("")}</div>
      <div class="mrow"><input id="fN" maxlength="30" placeholder="${T("Nazwa folderu")}" aria-label="${T("Nazwa folderu")}"><button class="btn pri" id="fAdd">${T("Dodaj")}</button></div><button class="btn sm mx" id="fX">${T("Gotowe")}</button>`);
    const done = () => {
      ov.remove();
      if (view.name === "subs" || view.name === "channels") go(view.name, null, true);
    };
    $("#fX").onclick = done;
    $("#fAdd").onclick = () => {
      const n = $("#fN").value.trim();
      if (!n) return;
      const f = folders();
      if (!f[n]) f[n] = [];
      store.set("folders", f);
      subFolder = n;
      store.set("subFolder", n);
      done();
    };
    $("#fN").onkeydown = (e) => {
      if (e.key === "Enter") $("#fAdd").click();
    };
    ov.querySelectorAll("[data-d]").forEach((b) => {
      b.onclick = () => {
        const f = folders();
        delete f[b.dataset.d];
        store.set("folders", f);
        if (subFolder === b.dataset.d) {
          subFolder = "";
          store.set("subFolder", "");
        }
        ov.remove();
        openFolders();
      };
    });
  }
  function openAssign(c) {
    const f = folders(), names = Object.keys(f);
    const ov = modal(`<h3>${T("Foldery kanału")}</h3><p>${esc(c.title)}</p>${names.length ? names.map((n) => `<label class="srow chk"><input type="checkbox" data-n="${esc(n)}"${f[n].includes(c.id) ? " checked" : ""}><span>${esc(n)}</span></label>`).join("") : ""}
      <div class="mrow"><input id="fN" maxlength="30" placeholder="${T("Nowy folder")}" aria-label="${T("Nowy folder")}"><button class="btn" id="fAdd">${T("Dodaj")}</button></div><button class="btn pri sm mx" id="fX">${T("Gotowe")}</button>`);
    const save = () => {
      const g = folders();
      ov.querySelectorAll("[data-n]").forEach((i) => {
        const a = g[i.dataset.n] || [];
        g[i.dataset.n] = i.checked ? Array.from(new Set(a.concat(c.id))) : a.filter((x) => x !== c.id);
      });
      const nn = $("#fN").value.trim();
      if (nn) g[nn] = Array.from(new Set((g[nn] || []).concat(c.id)));
      store.set("folders", g);
    };
    $("#fX").onclick = () => {
      save();
      ov.remove();
      go(view.name, null, true);
    };
    $("#fAdd").onclick = () => $("#fX").click();
    $("#fN").onkeydown = (e) => {
      if (e.key === "Enter") $("#fX").click();
    };
  }
  let sleepT = null, sleepEnd = 0;
  function setSleep(min) {
    clearTimeout(sleepT);
    sleepT = null;
    sleepEnd = 0;
    if (min) {
      sleepEnd = Date.now() + min * 6e4;
      sleepT = setTimeout(() => {
        sleepEnd = 0;
        try {
          if (player && player.pauseVideo) player.pauseVideo();
        } catch (e) {
        }
        toast(T("Film zatrzymany przez timer snu."));
        const b2 = $("#wSleep");
        if (b2) b2.querySelector("span").textContent = T("Timer snu");
      }, min * 6e4);
    }
    const b = $("#wSleep");
    if (b) b.querySelector("span").textContent = T("Timer snu") + (min ? " · " + T("{n} min", { n: min }) : "");
  }
  function modal(html) {
    const ov = document.createElement("div");
    ov.className = "mod";
    ov.innerHTML = `<div class="mbox" role="dialog" aria-modal="true">${html}</div>`;
    document.body.appendChild(ov);
    ov.onclick = (e) => {
      if (e.target === ov) ov.remove();
    };
    return ov;
  }
  function openSleep() {
    const ov = modal(`<h3>${T("Timer snu")}</h3>${[15, 30, 60].map((n) => `<button class="btn" data-m="${n}">${T("{n} min", { n })}</button>`).join("")}${sleepEnd ? `<button class="btn" data-m="0">${T("Wyłącz timer")}</button>` : ""}<button class="btn sm mx" id="mX">${T("Gotowe")}</button>`);
    ov.querySelectorAll("[data-m]").forEach((b) => {
      b.onclick = () => {
        setSleep(+b.dataset.m);
        ov.remove();
      };
    });
    $("#mX").onclick = () => ov.remove();
  }
  function openBackup() {
    const data = { app: "paker-video", history: store.get("history", []), later: store.get("later", []), pos: store.get("pos", {}), sh: store.get("sh", []) };
    const ov = modal(`<h3>${T("Kopia zapasowa list")}</h3><p>${T("Skopiuj ten tekst, aby przenieść listy na inne urządzenie. Aby wczytać listy, wklej tutaj tekst z innego urządzenia i naciśnij „Wczytaj”.")}</p>
      <textarea id="bk" rows="6" spellcheck="false"></textarea><div class="mrow"><button class="btn pri" id="bCopy">${ICO.link}<span>${T("Kopiuj")}</span></button><button class="btn" id="bLoad">${T("Wczytaj")}</button><span class="sp"></span><button class="btn sm" id="bX">${T("Gotowe")}</button></div>`);
    $("#bk").value = JSON.stringify(data);
    $("#bCopy").onclick = () => copy($("#bk").value);
    $("#bX").onclick = () => ov.remove();
    $("#bLoad").onclick = () => {
      try {
        const d = JSON.parse($("#bk").value);
        if (!d || d.app !== "paker-video") throw new Error("x");
        const merge = (k, arr) => {
          const cur = store.get(k, []), ids = new Set(cur.map((x) => x.id));
          store.set(k, cur.concat((arr || []).filter((x) => x && x.id && !ids.has(x.id))).slice(0, k === "later" ? 500 : 300));
        };
        merge("history", d.history);
        merge("later", d.later);
        store.set("pos", Object.assign({}, d.pos || {}, store.get("pos", {})));
        store.set("sh", Array.from(new Set(store.get("sh", []).concat(d.sh || []))).slice(0, 15));
        toast(T("Wczytano listy."));
        ov.remove();
      } catch (e) {
        toast(T("To nie wygląda na kopię list."));
      }
    };
  }
  function openCast() {
    const id = curVideo.id;
    try {
      if (player && player.pauseVideo) player.pauseVideo();
    } catch (e) {
    }
    const ov = document.createElement("div");
    ov.className = "mod";
    const yt = "https://www.youtube.com/watch?v=" + id + (curVideo.list ? "&list=" + curVideo.list : "");
    let body;
    if (android && window.PakerAndroid.openYouTubeApp) {
      body = `<p>${T("Przycisk Cast jest w aplikacji YouTube. Przesyła obraz i dźwięk na telewizor z Chromecastem lub Android TV.")}</p>
        <button class="btn pri" id="cApp">${ICO.cast}<span>${T("Otwórz w aplikacji YouTube")}</span></button>
        <button class="btn" id="cMir">${ICO.cast}<span>${T("Odbicie ekranu na telewizor")}</span></button>
        <small>${T("Telefon i telewizor muszą być w tej samej sieci Wi‑Fi.")}</small>`;
    } else {
      body = `<p>${T("Ten odtwarzacz nie ma własnego Cast – YouTube pozwala przesyłać filmy tylko ze swoich aplikacji i z przeglądarki Chrome/Brave (menu → Prześlij).")}</p>
        ${desktop && window.paker.openInBrave ? `<button class="btn pri" id="cBr">${ICO.ext}<span>${T("Otwórz w Brave")}</span></button>` : ""}
        <button class="btn" id="cYt">${ICO.ext}<span>${T("Otwórz na YouTube")}</span></button>`;
    }
    ov.innerHTML = `<div class="mbox" role="dialog" aria-modal="true"><h3>${T("Prześlij na telewizor")}</h3>${body}<button class="btn sm mx" id="cX">${T("Gotowe")}</button></div>`;
    document.body.appendChild(ov);
    const close = () => ov.remove();
    ov.onclick = (e) => {
      if (e.target === ov) close();
    };
    $("#cX").onclick = close;
    if ($("#cApp")) $("#cApp").onclick = () => {
      window.PakerAndroid.openYouTubeApp(id);
      close();
    };
    if ($("#cMir")) $("#cMir").onclick = () => {
      window.PakerAndroid.openCastSettings();
      close();
    };
    if ($("#cBr")) $("#cBr").onclick = () => {
      window.paker.openInBrave("https://jkusa87-art.github.io/wideo/?v=" + id + (curVideo.list ? "&list=" + encodeURIComponent(curVideo.list) : ""));
      close();
    };
    if ($("#cYt")) $("#cYt").onclick = () => {
      openExt(yt);
      close();
    };
  }
  function openSettings(into, shut) {
    if (!(into && into.nodeType) && $(".setm")) {
      $(".setm").remove();
      return;
    }
    const m = document.createElement("div");
    m.className = "menu setm";
    m.innerHTML = `<label class="srow">${T("Język")}<select id="sLang">${Object.keys(I.NAMES).map((c) => `<option value="${c}"${c === LANG ? " selected" : ""}>${I.NAMES[c]}</option>`).join("")}</select></label>
      <label class="srow">${T("Język wyników wyszukiwania")}<select id="sSl"><option value="">${T("Jak język programu")}</option>${Object.keys(I.NAMES).map((c) => `<option value="${c}"${store.get("slang", "") === c ? " selected" : ""}>${I.NAMES[c]}</option>`).join("")}</select></label>
      ${tv ? `<label class="srow">${T("Jakość filmu")}<select id="sTvq"><option value="0">${T("Automatycznie")}</option>${[1080, 720, 480].map((n) => `<option value="${n}"${+store.get("tvq", 0) === n ? " selected" : ""}>${n}p</option>`).join("")}</select></label>` : ""}
      ${tv ? "" : `<label class="srow">${T("Filmy w rzędzie")}<select id="sCols"><option value="0">${T("Automatycznie")}</option>${[1, 2, 3, 4, 5, 6, 7, 8].map((n) => `<option value="${n}"${store.get("cols", 0) === n ? " selected" : ""}>${n}</option>`).join("")}</select></label>`}
      <label class="srow chk"><input type="checkbox" id="sAp"><span>${T("Autoodtwarzanie następnego z listy")}</span></label>
      <label class="srow chk"><input type="checkbox" id="sCc"><span>${T("Napisy domyślnie włączone")}</span></label>
      <label class="srow chk"><input type="checkbox" id="sSeen"><span>${T("Ukrywaj obejrzane w subskrypcjach")}</span></label>
      <label class="srow chk"><input type="checkbox" id="sSh"><span>${T("Ukrywaj Shorts")}</span></label>
      ${consentApi ? `<label class="srow">${T("Okna o plikach cookie")}<select id="sCo">${[["reject", "Odrzucaj zbędne"], ["accept", "Akceptuj wszystkie"], ["ask", "Pytaj za każdym razem"]].map(([v, l]) => `<option value="${v}"${store.get("consent", "reject") === v ? " selected" : ""}>${T(l)}</option>`).join("")}</select></label>` : ""}
      ${desktop && window.paker.getAdblock ? `<label class="srow chk"><input type="checkbox" id="sAd"><span>${T("Blokada reklam")}</span></label><small id="sAdN" hidden>${T("Zmiana zadziała po ponownym uruchomieniu programu.")}</small>` : ""}
      <hr><button id="sBk">${ICO.link} ${T("Kopia zapasowa list")}</button><button id="sHist">${ICO.trash} ${T("Wyczyść historię")}</button><button id="sPos">${ICO.trash} ${T("Zapomnij miejsca oglądania")}</button>`;
    if (into && into.nodeType) {
      m.className = "setm own";
      into.appendChild(m);
      m.remove = shut;
      m.querySelector("#sLang").closest("label").hidden = true;
    } else if (mob) {
      openSheet("").appendChild(m);
      m.remove = () => closeLayer();
    } else $(".gw").appendChild(m);
    $("#sLang").onchange = (e) => {
      try {
        localStorage.setItem("paker-lang", e.target.value);
      } catch (er) {
      }
      location.reload();
    };
    $("#sAp").checked = store.get("ap", true);
    $("#sAp").onchange = (e) => store.set("ap", e.target.checked);
    [["sCc", "cc"], ["sSeen", "hideSeen"], ["sSh", "noShorts"]].forEach(([el, k]) => {
      $("#" + el).checked = store.get(k, k === "noShorts");
      $("#" + el).onchange = (e) => store.set(k, e.target.checked);
    });
    if ($("#sCo")) $("#sCo").onchange = (e) => {
      store.set("consent", e.target.value);
      consentApi.setConsent(e.target.value);
    };
    if ($("#sTvq")) $("#sTvq").onchange = (e) => store.set("tvq", +e.target.value);
    if ($("#sCols")) $("#sCols").onchange = (e) => {
      store.set("cols", +e.target.value);
      setCols();
    };
    $("#sSl").onchange = (e) => store.set("slang", e.target.value);
    $("#sBk").onclick = () => {
      m.remove();
      openBackup();
    };
    if ($("#sAd")) window.paker.getAdblock().then((on) => {
      $("#sAd").checked = on !== false;
      $("#sAd").onchange = (e) => {
        window.paker.setAdblock(e.target.checked);
        $("#sAdN").hidden = false;
      };
    }).catch(() => {
    });
    const done = (k, v) => {
      store.set(k, v);
      toast(T("Gotowe"));
      if (view.name === "history") go(view.name, null, true);
      m.remove();
    };
    $("#sHist").onclick = () => {
      store.set("sh", []);
      store.set("sht", {});
      done("history", []);
    };
    $("#sPos").onclick = () => done("pos", {});
    if (!mob && !(into && into.nodeType)) setTimeout(() => document.addEventListener("click", function off(e) {
      if (!m.contains(e.target) && !e.target.closest("#gear")) {
        m.remove();
        document.removeEventListener("click", off);
      }
    }), 0);
  }
  $("#gear").onclick = () => openSettings();
  window.PakerProgramSettings = { mount: (el, shut) => {
    openSettings(el, shut);
  } };
  let listGeneration = 0;
  let view = { name: "home", arg: null }, src = null, items = [], nextTok = null, loading = false, chInfo = null, player = null, curVideo = null;
  const main = $("#main");
  let layer = null, pushed = 0, curKey = "", keyN = 0, films = 0, leaving = 0;
  const snaps = /* @__PURE__ */ new Map();
  function openLayer(close) {
    layer = { close };
    try {
      history.pushState(Object.assign({}, history.state, { layer: 1 }), "");
    } catch (e) {
    }
  }
  function closeLayer(after) {
    if (!layer) {
      if (after) after();
      return;
    }
    layer.after = after;
    history.back();
  }
  function openSheet(html) {
    const ov = document.createElement("div");
    ov.className = "shv";
    ov.innerHTML = `<div class="sht" role="dialog" aria-modal="true">${html}</div>`;
    document.body.appendChild(ov);
    openLayer(() => ov.remove());
    ov.onclick = (e) => {
      if (e.target === ov) closeLayer();
    };
    return ov.firstChild;
  }
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && layer) {
      e.preventDefault();
      closeLayer();
    }
  });
  function openMore(x, list) {
    const inList = src && src.local && list === items;
    const rows = [["share", ICO.share, T("Udostępnij")]];
    if (x.chId) rows.push(["ch", ICO.user, T("Przejdź do kanału")]);
    rows.push(["yt", ICO.ext, T("Otwórz na YouTube")]);
    if (inList) rows.push(["rm", ICO.trash, T("Usuń z listy")]);
    if (src && src.fy && x.chId && list === items) rows.push(["no", ICO.close, T("Nie proponuj tego kanału")]);
    const s = openSheet(`<p class="sttl">${esc(x.title)}</p>${rows.map(([a, i, l]) => `<button data-a="${a}">${i}<span>${l}</span></button>`).join("")}`);
    s.querySelectorAll("[data-a]").forEach((b) => {
      b.onclick = () => closeLayer(() => {
        const a = b.dataset.a;
        if (a === "share") share(x);
        else if (a === "ch") go("channel", x.chId);
        else if (a === "yt") openExt("https://www.youtube.com/watch?v=" + x.id);
        else if (a === "no") {
          store.set("fyno", [...fyNo(), x.chId].slice(-300));
          store.del("shelf");
          go("home", "fy", true);
        } else if (a === "rm") {
          store.set(src.local, store.get(src.local, []).filter((y) => y.id !== x.id));
          go(view.name, null, true);
        }
      });
    });
    const f = s.querySelector("button");
    if (f) f.focus();
  }
  function share(x) {
    const url = "https://youtu.be/" + x.id;
    if (nativeCall("share", url, x.title || "")) return;
    if (mob && navigator.share) {
      navigator.share({ title: x.title, url }).catch(() => {
      });
      return;
    }
    const u = encodeURIComponent(url), t = encodeURIComponent(x.title || ""), list = [
      ["WhatsApp", "https://web.whatsapp.com/", "https://wa.me/?text=" + t + "%20" + u],
      ["Messenger", "https://www.messenger.com/", "https://www.messenger.com/new"],
      ["Facebook", "https://www.facebook.com/", "https://www.facebook.com/sharer/sharer.php?u=" + u],
      ["X", "https://x.com/", "https://x.com/intent/tweet?text=" + t + "&url=" + u],
      ["Telegram", "https://web.telegram.org/", "https://t.me/share/url?url=" + u + "&text=" + t],
      ["Reddit", "https://www.reddit.com/", "https://www.reddit.com/submit?url=" + u + "&title=" + t],
      ["Gmail", "https://mail.google.com/", "https://mail.google.com/mail/?view=cm&su=" + t + "&body=" + u]
    ];
    const ov = modal(`<div class="shh"><h3>${T("Udostępnij")}</h3><button class="ib shx" type="button" id="shX" title="${T("Zamknij")}" aria-label="${T("Zamknij")}">${ICO.close}</button></div>
      <div class="shg"><button type="button" class="shb" id="shC"><i class="shi">${ICO.link}</i><span>${T("Kopiuj link")}</span></button>${list.map((s, i) => `<button type="button" class="shb" data-i="${i}" title="${s[0]}"><i class="shi">${s[0][0]}</i><span>${s[0]}</span></button>`).join("")}</div>`);
    const shut = () => {
      ov.remove();
      document.removeEventListener("keydown", esc1, true);
    }, esc1 = (e) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        shut();
      }
    };
    document.addEventListener("keydown", esc1, true);
    ov.onclick = (e) => {
      if (e.target === ov) shut();
    };
    $("#shX").onclick = shut;
    $("#shC").onclick = () => {
      copy(url);
      shut();
    };
    $("#shC").focus();
    ov.querySelectorAll("[data-i]").forEach((b) => {
      const s = list[+b.dataset.i];
      realIcon(b.querySelector(".shi"), s[1]);
      b.onclick = () => {
        if (s[0] === "Messenger") copy(url);
        openExt(s[2]);
        shut();
      };
    });
  }
  function wrapIcon(b) {
    const s = b.querySelector("svg"), i = document.createElement("i");
    i.className = "bic";
    s.replaceWith(i);
    i.appendChild(s);
    return i;
  }
  function saveSnap() {
    const g = $("#main > #grid");
    if (tv || !g || !src || src.local || !items.length || !curKey) return;
    snaps.set(curKey, { items, nextTok, chInfo, top: g.scrollTop });
    if (snaps.size > 20) snaps.delete(snaps.keys().next().value);
  }
  function leaveWatch() {
    clearTimeout(leaving);
    if (!films || pushed < films) {
      go("home", null, true);
      return;
    }
    history.go(-films);
    leaving = setTimeout(() => {
      if (view.name === "watch") go("home", null, true);
    }, 700);
  }
  function goBack() {
    if (pushed > 0) history.back();
    else go("home", null, true);
  }
  function go(name, arg, replace, key) {
    if (name === "later" || name === "queue") name = "playlists";
    if (layer) {
      const l = layer;
      layer = null;
      l.close();
    }
    if (saver) {
      if (name === "watch") replace = true;
      else saverOff();
    }
    saveSnap();
    document.body.classList.remove("land");
    if (landOn && name !== "watch") {
      landOn = false;
      setMob();
    }
    if (name !== "watch") nativeCall("immersive", false);
    document.body.classList.toggle("watching", name === "watch");
    closeServices(false);
    listGeneration++;
    loading = false;
    if (car && name !== "watch") {
      if (player && !$("#car .pover")) carMini(true);
      else carClose();
    }
    if (!car && name !== "watch" && android && window.PakerAndroid.setWatching) window.PakerAndroid.setWatching(false);
    if (player && !car && name !== "watch") {
      savePos();
      clearInterval(posTimer);
      try {
        player.destroy();
      } catch (e) {
      }
      player = null;
    }
    const was = curKey ? { v: view.name, a: view.arg, k: curKey } : null;
    view = { name, arg: arg == null ? null : arg };
    curKey = key || Date.now() + "-" + ++keyN;
    if (!replace) pushed++;
    if (tv && !replace && was && was.v !== "watch") lastList = was;
    clearTimeout(leaving);
    films = name !== "watch" ? 0 : replace ? Math.max(1, films) : films + 1;
    const st2 = { v: name, a: view.arg, k: curKey, w: films, p: pushed };
    try {
      if (replace) history.replaceState(st2, "");
      else history.pushState(st2, "");
    } catch (e) {
    }
    document.querySelectorAll("#nav button").forEach((b) => b.classList.toggle("on", b.dataset.v === ({ channels: "subs", playlist: "playlists" }[name] || name) || b.dataset.v === "me" && ["history", "liked"].concat(mob ? [] : ["playlists"]).includes(name)));
    if (name === "watch") {
      openWatch(arg);
      return;
    }
    chInfo = null;
    if (tv && (name === "tvs" || name === "tvset")) {
      src = null;
      TV.open(name, arg);
      return;
    }
    if (name === "sites") {
      src = null;
      renderSites();
      if (tv) TV.sites();
      return;
    }
    if (name === "me") {
      src = null;
      renderMe();
      return;
    }
    src = SRC[name](arg);
    items = [];
    nextTok = null;
    const snap = key && !src.local && snaps.get(key);
    if (snap) {
      items = snap.items;
      nextTok = snap.nextTok;
      chInfo = snap.chInfo;
    }
    renderList(snap);
  }
  function openSite(x) {
    if (car) carClose();
    if (desktop && window.paker.openSite) window.paker.openSite(x.u, x.id);
    else if (android && window.PakerAndroid.openSite) window.PakerAndroid.openSite(x.u, x.id);
    else if (desktop || android) openExt(x.u);
    else window.open(x.u, "_blank", "noopener");
  }
  const serviceSwitch = $("#serviceSwitch"), serviceTrigger = $("#serviceTrigger"), servicePanel = $("#servicePanel");
  const serviceItems = Array.from(servicePanel.querySelectorAll("[role=menuitem]"));
  function positionServices() {
    if (servicePanel.hidden) return;
    const anchor = serviceTrigger.getBoundingClientRect();
    const header = serviceSwitch.closest("header").getBoundingClientRect();
    const width = Math.min(290, document.documentElement.clientWidth - 16);
    const top = Math.ceil(header.bottom + 5);
    servicePanel.style.width = width + "px";
    servicePanel.style.left = Math.max(8, Math.min(anchor.left, document.documentElement.clientWidth - width - 8)) + "px";
    servicePanel.style.top = top + "px";
    servicePanel.style.setProperty("--service-panel-top", top + "px");
  }
  function closeServices(refocus) {
    if (servicePanel.hidden) return;
    servicePanel.hidden = true;
    serviceTrigger.setAttribute("aria-expanded", "false");
    if (refocus) serviceTrigger.focus();
  }
  function openServices(focusIndex = 0) {
    servicePanel.hidden = false;
    serviceItems.forEach((b) => realIcon(b.querySelector(".service-icon"), serviceUrl(b.dataset.service)));
    realIcon(serviceTrigger.querySelector(".service-icon"), serviceUrl("youtube"));
    serviceTrigger.setAttribute("aria-expanded", "true");
    positionServices();
    serviceItems[focusIndex].focus();
  }
  serviceTrigger.addEventListener("click", () => servicePanel.hidden ? openServices() : closeServices(true));
  serviceTrigger.addEventListener("keydown", (event) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      openServices(event.key === "ArrowUp" ? serviceItems.length - 1 : 0);
    } else if (event.key === "Escape") closeServices(true);
  });
  servicePanel.addEventListener("keydown", (event) => {
    const index = serviceItems.indexOf(document.activeElement);
    const key = event.key;
    if (key === "Escape") {
      event.preventDefault();
      closeServices(true);
    } else if (key === "Tab") {
      closeServices(true);
    } else if (["ArrowDown", "ArrowUp", "Home", "End"].includes(key)) {
      event.preventDefault();
      const next = key === "Home" ? 0 : key === "End" ? serviceItems.length - 1 : (index + (key === "ArrowDown" ? 1 : -1) + serviceItems.length) % serviceItems.length;
      serviceItems[next].focus();
    }
  });
  serviceItems.forEach((button) => {
    button.addEventListener("click", () => {
      const id = button.dataset.service;
      closeServices(true);
      if (id === "youtube") {
        if (view.name === "sites") go("home");
        else $("#q").focus();
        return;
      }
      if (both && MUSIC_SITES.some((x) => x.id === id)) {
        openMusic(id);
        return;
      }
      const site = SITES.find((x) => x.id === id);
      if (site) openSite(site);
    });
  });
  document.addEventListener("pointerdown", (event) => {
    if (!serviceSwitch.contains(event.target)) closeServices(false);
  });
  serviceSwitch.addEventListener("focusout", (event) => {
    if (event.relatedTarget && !serviceSwitch.contains(event.relatedTarget)) closeServices(false);
  });
  window.addEventListener("resize", positionServices);
  if (typeof ResizeObserver === "function") new ResizeObserver(positionServices).observe(serviceSwitch.closest("header"));
  function renderSites() {
    main.innerHTML = `<div class="lh"><h2>${T("Serwisy")}</h2>${deviceVideos ? `<button class="btn" data-local>${ICO.folder}<span>${T("Filmy z urządzenia")}</span></button>` : ""}</div>
      ${both ? '<div class="sall">' : ""}<div class="sites">${SITES.map((x, i) => `<div class="site" data-i="${i}" style="--sc:${x.c}"><button class="sgo" data-i="${i}"><b>${esc(x.n.slice(0, 1))}<img alt="" referrerpolicy="no-referrer" src="${esc(new URL("/favicon.ico", x.u).href)}"></b><span>${esc(x.n)}</span>${x.drm ? "<em>DRM</em>" : ""}</button><button class="sext" data-i="${i}" title="${T("Otwórz w przeglądarce")}">${ICO.ext}</button></div>`).join("")}</div>
      ${both ? `<div class="lh"><h2>${T("Muzyka")}</h2><button class="btn" data-music="mine">${ICO.folder}<span>${T("Muzyka z urządzenia")}</span></button></div><div class="sites">${MUSIC_SITES.map((x) => `<div class="site" style="--sc:${x.c}"><button class="sgo" data-music="${x.id}"><b>${esc(x.n.slice(0, 1))}<img alt="" data-u="${x.u}" referrerpolicy="no-referrer" src="${esc(new URL("/favicon.ico", x.u).href)}"></b><span>${esc(x.n)}</span></button></div>`).join("")}</div></div>` : ""}
      <p class="snote">${T("Serwisy otwierają się w osobnym oknie programu z własnym logowaniem. Serwisy z DRM mogą się nie odtwarzać w oknie programu – wtedy użyj przycisku ↗ albo oficjalnej aplikacji.")}</p>`;
    main.querySelectorAll(".sgo b img").forEach((im) => {
      im.onload = () => {
        if (im.naturalWidth < 16) im.remove();
        else im.parentNode.classList.add("hasimg");
      };
      im.onerror = () => {
        const a = iconUrls(im.dataset.u || SITES[+im.closest(".site").dataset.i].u)[1];
        if (im.src !== a) im.src = a;
        else im.remove();
      };
    });
    main.querySelectorAll(".sgo[data-i]").forEach((b) => {
      b.onclick = () => openSite(SITES[+b.dataset.i]);
    });
    main.querySelectorAll(".sext").forEach((b) => {
      b.onclick = () => openExt(SITES[+b.dataset.i].u);
    });
  }
  window.onPip = (on) => {
    if (on) saverOff();
    document.body.classList.toggle("pip", !!on);
    setTimeout(() => {
      if (watching()) layoutWatch();
    }, 150);
  };
  let lastList = null, leavingTv = false;
  window.tvBack = () => {
    if (!tv) return "";
    if (TV.back()) return true;
    if (view.name !== "watch") return TV.toRail();
    const to = lastList;
    lastList = null;
    if (to) go(to.v, to.a, true, to.k);
    else go("home", null, true);
    return true;
  };
  window.siteBack = (how) => {
    if (view.name === "watch" && (how === "next" || how === "prev")) {
      if (how === "next") playNext();
      else playPrev();
      return;
    }
    if (!tv || view.name !== "watch") return;
    if (how === "ended" && store.get("ap", true) && nextOf(curVideo.id)) playNext();
    else window.tvBack();
  };
  window.addEventListener("popstate", (e) => {
    if (layer) {
      const l = layer;
      layer = null;
      l.close();
      if (l.after) l.after();
      return;
    }
    if (saver) {
      saverOff();
      try {
        history.replaceState({ v: view.name, a: view.arg, k: curKey, w: films, p: pushed }, "");
      } catch (er) {
      }
      return;
    }
    if (tv) {
      if (leavingTv) return;
      if (window.tvBack() !== false) {
        try {
          history.pushState({ v: view.name, a: view.arg, k: curKey, w: films, p: pushed }, "");
        } catch (er) {
        }
        return;
      }
      leavingTv = true;
      if (history.length > 1) history.go(1 - history.length);
      setTimeout(() => {
        leavingTv = false;
      }, 1e3);
      return;
    }
    const s = e.state;
    if (s && s.v) {
      pushed = s.p == null ? Math.max(0, pushed - 1) : s.p;
      films = s.w || 0;
      go(s.v, s.a, true, s.k);
    }
  });
  function renderMe() {
    const row = (v, i, l, n) => `<button class="merow" data-v="${v}">${i}<span>${l}</span>${n ? `<em>${n}</em>` : ""}</button>`;
    const h = store.get("history", []).slice(0, 12), on = signedIn();
    main.innerHTML = `<div class="me">
      <div class="meacc"><span class="meav">${on && profile && profile.thumb ? `<img src="${esc(profile.thumb)}" alt="" referrerpolicy="no-referrer">` : ICO.user}</span>
        <div><b>${esc(on ? profile ? profile.name : T("Konto Google") : T("Konto Google"))}</b>${on ? "" : `<small>${T("Zaloguj się na konto Google, aby zobaczyć swoje subskrypcje, playlisty i polubione filmy.")}</small>`}</div></div>
      <div class="mebtn">${on ? `<button class="btn" id="mYt2">${ICO.ext}<span>${T("Moje konto na YouTube")}</span></button><button class="btn" id="mOut2">${T("Wyloguj się")}</button>` : `<button class="btn pri" id="mIn2">${ICO.user}<span>${T("Zaloguj się")}</span></button>`}</div>
      ${h.length ? `<h3>${T("Historia")}</h3><div class="hstrip" id="hstrip">${h.map((x, i) => feedCard(x, i)).join("")}</div>` : ""}
      ${deviceVideos ? `<button class="merow" data-local>${ICO.folder}<span>${T("Filmy z urządzenia")}</span></button>` : ""}${row("history", ICO.hist, T("Historia"))}${row("playlists", ICO.pl, T("Playlisty"))}${row("liked", ICO.like, T("Polubione"))}${row("sites", ICO.grid, T("Serwisy"))}
      <button class="merow" id="meHow">${ICO.help}<span>${T("Jak to działa")}</span></button>
      <button class="merow" id="meSet">${ICO.gear}<span>${T("Ustawienia")}</span></button></div>`;
    main.querySelectorAll(".merow[data-v]").forEach((b) => {
      b.onclick = () => go(b.dataset.v);
    });
    $("#meSet").onclick = () => openSettings();
    $("#meHow").onclick = openGuide;
    if ($("#mIn2")) $("#mIn2").onclick = signIn;
    if ($("#mOut2")) $("#mOut2").onclick = signOut;
    if ($("#mYt2")) $("#mYt2").onclick = () => openExt("https://www.youtube.com/account");
    if ($("#hstrip")) bindCards($("#hstrip"), () => h);
  }
  let keepFlt = false;
  const openSearch = (keep) => {
    keepFlt = keep === true;
    ROOT.classList.add("searching");
    $("#q").placeholder = T("Szukaj w YouTube");
    openLayer(() => {
      ROOT.classList.remove("searching");
      sugHide();
    });
    $("#q").focus();
    $("#q").select();
    sugShow();
  };
  $("#sOpen").onclick = () => openSearch();
  $("#sBack").onclick = () => closeLayer();
  if (store.get("navmin", true)) ROOT.classList.add("navmin");
  $("#ham").onclick = () => store.set("navmin", ROOT.classList.toggle("navmin"));
  const syncTheme = () => {
    const dark = ROOT.dataset.theme !== "light";
    const mt = $("meta[name=theme-color]");
    if (mt && !tv) mt.content = dark ? "#0f0f0f" : "#ffffff";
    if (!tv) nativeCall("setTheme", dark);
  };
  new MutationObserver(syncTheme).observe(ROOT, { attributes: true, attributeFilter: ["data-theme"] });
  syncTheme();
  document.querySelectorAll("#nav button[data-v]").forEach((b) => {
    b.onclick = () => go(b.dataset.v);
  });
  if ($("#openLocal")) $("#openLocal").onclick = () => __async(null, null, function* () {
    try {
      if (!(yield window.paker.openLocal())) toast(T("Nie można uruchomić odtwarzacza lokalnego."));
    } catch (e) {
      toast(T("Nie można uruchomić odtwarzacza lokalnego."));
    }
  });
  $("#logo").onclick = () => go("home");
  function openGuide() {
    if (!navigator.onLine) {
      toast(T("Do obejrzenia instrukcji potrzebny jest internet."));
      return;
    }
    const title = T("Jak to działa"), g = { sites: 1, subs: 2, channels: 2, playlists: 2, liked: 2 }[view.name] || 0, back = document.activeElement;
    const d = document.createElement("div");
    d.className = "guide";
    d.setAttribute("role", "dialog");
    d.setAttribute("aria-modal", "true");
    d.setAttribute("aria-label", title);
    d.innerHTML = `<div class="gbox"><div class="ghead"><h2>${title}</h2><button class="hib" type="button" title="${T("Zamknij")}" aria-label="${T("Zamknij")}">${ICO.close}</button></div><iframe title="${title}" src="https://pakersoft.com/pomoc/?app=video&amp;embed=1&amp;g=${g}&amp;lang=${LANG}&amp;theme=${ROOT.dataset.theme === "light" ? "light" : "dark"}"></iframe></div>`;
    document.body.appendChild(d);
    openLayer(() => {
      d.remove();
      if (back && back.isConnected) back.focus();
    });
    d.onclick = (e) => {
      if (e.target === d || e.target.closest(".ghead button")) closeLayer();
    };
    $(".ghead button", d).focus();
  }
  if ($("#howTo")) $("#howTo").onclick = openGuide;
  function renderHead() {
    const h = $("#lh");
    if (!h) return;
    if (tv) {
      TV.head();
      return;
    }
    h.className = "lh v-" + view.name;
    let t = `<h2>${esc(chInfo ? chInfo.title : src.title)}</h2>`;
    if (view.name === "search") {
      t += `<form id="rf" class="sf" role="search"><input id="rq" type="search" enterkeyhint="search" autocomplete="off" value="${esc(src.fixed ? fixes.get(view.arg) : view.arg || "")}" placeholder="${esc(T("Szukaj w YouTube lub wklej link do filmu"))}" aria-label="${esc(T("Szukaj w YouTube"))}"><button type="button" class="ib" id="rx" title="${T("Wyczyść")}" aria-label="${T("Wyczyść")}">${ICO.close}</button><button type="button" class="ib vopen" title="${T("Szukaj głosem")}" aria-label="${T("Szukaj głosem")}">${ICO.mic}</button><button class="ib" title="${T("Szukaj")}" aria-label="${T("Szukaj")}">${ICO.search}</button></form>`;
      $("#q").value = view.arg || "";
    }
    if (chInfo) t = `${chInfo.thumb ? `<img class="cav" src="${esc(chInfo.thumb)}" alt="">` : ""}<div><h2>${esc(chInfo.title)}</h2><small>${[chInfo.subs != null ? T("{n} subskrybentów", { n: NUM.format(chInfo.subs) }) : "", chInfo.videos ? T("{n} filmów", { n: NUM.format(chInfo.videos) }) : ""].filter(Boolean).join(" · ")}</small></div>`;
    if (src.tabs) t += `<div class="seg">${src.tabs.map(([id, l]) => `<button data-t="${id}" class="${view.name === id ? "on" : ""}">${esc(l)}</button>`).join("")}</div>`;
    if (src.chips) t += `<div class="chips">${src.chips.map(([c, l]) => `<button data-c="${c}" class="${(src.chip || "") === c ? "on" : ""}">${esc(T(l))}</button>`).join("")}</div>`;
    else t += '<span class="sp"></span>';
    if (src.fixed) t += `<button class="btn sm" id="exact">${esc(T("Szukaj dokładnie: „{q}”", { q: src.fixed }))}</button>`;
    if (src.playAll) t += `<button class="btn pri sm" id="playAll">${T("Odtwórz wszystko")}</button>`;
    if (chInfo) t += `<button class="btn sm" id="chYt">${ICO.ext}<span>${T("Otwórz na YouTube")}</span></button>`;
    if (src.local) t += `<button class="btn sm danger" id="clr">${ICO.trash}<span>${T("Wyczyść")}</span></button>`;
    h.innerHTML = t;
    if ($("#exact")) $("#exact").onclick = () => exact(src.fixed);
    if ($("#rf")) {
      const i = $("#rq"), x = $("#rx"), show = () => {
        x.hidden = !i.value;
      };
      show();
      i.oninput = show;
      if (mob) i.onfocus = () => {
        if (layer) return;
        $("#q").value = i.value;
        openSearch(true);
      };
      x.onclick = () => {
        i.value = "";
        show();
        i.focus();
      };
      $("#rf").onsubmit = (e) => {
        e.preventDefault();
        const q = i.value.trim();
        if (!q) return;
        i.blur();
        runSearch(q, true);
      };
    }
    h.querySelectorAll(".seg button").forEach((b) => {
      b.onclick = () => go(b.dataset.t, null, true);
    });
    if (src.filters) {
      const opt = (v, l, cur) => `<option value="${v}"${cur === v ? " selected" : ""}>${esc(T(l))}</option>`;
      const f = document.createElement("div");
      f.className = "flt";
      f.innerHTML = `<select data-f="type" ${flt.dur ? "disabled" : ""} aria-label="${T("Filmy")}">${opt("", "Wszystko", flt.type)}${opt("video", "Filmy", flt.dur ? "video" : flt.type)}${opt("playlist", "Playlisty", flt.type)}${opt("channel", "Kanały", flt.type)}</select>
        <select data-f="dur">${opt("", "Każdy czas", flt.dur)}${opt("short", "Poniżej 4 min", flt.dur)}${opt("medium", "4–20 min", flt.dur)}${opt("long", "Powyżej 20 min", flt.dur)}</select>
        <select data-f="when">${opt("", "Każda data", flt.when)}${opt("day", "Dzisiaj", flt.when)}${opt("week", "Ten tydzień", flt.when)}${opt("month", "Ten miesiąc", flt.when)}${opt("year", "Ten rok", flt.when)}</select>`;
      h.appendChild(f);
      f.querySelectorAll("select").forEach((el) => {
        el.onchange = () => {
          flt[el.dataset.f] = el.value;
          if (el.dataset.f === "dur" && el.value) flt.type = "video";
          go("search", view.arg, true);
        };
      });
    }
    h.querySelectorAll(".chips button").forEach((b) => {
      b.onclick = () => src.onChip ? src.onChip(b.dataset.c) : go("home", b.dataset.c, true);
    });
    if ($("#playAll")) $("#playAll").onclick = () => {
      const f = items.find((x) => x.kind === "video");
      if (f) go("watch", { id: f.id, list: src.playAll });
    };
    if ($("#chYt")) $("#chYt").onclick = () => openExt("https://www.youtube.com/channel/" + chInfo.id);
    if ($("#clr")) $("#clr").onclick = () => {
      store.set(src.local, []);
      go(view.name, null, true);
    };
  }
  function renderList(snap) {
    return __async(this, null, function* () {
      main.innerHTML = `<div class="lh" id="lh"></div><div class="grid" id="grid"></div><div class="pager" id="pager"></div>`;
      renderHead();
      if (src.needs === "login" && !signedIn() && !tvSubs().length) {
        empty(T("Zaloguj się na konto Google, aby zobaczyć swoje subskrypcje, playlisty i polubione filmy."), true);
        return;
      }
      if (src.needs === "api" && !canApi()) {
        empty(T("Wyszukiwanie i strona główna działają po zalogowaniu się na konto Google.") + " " + T("Bez logowania możesz wkleić w pole wyszukiwania link do filmu."), !!CFG.CLIENT_ID, false, view.name === "search");
        return;
      }
      if (snap) {
        draw();
        $("#grid").scrollTop = snap.top;
        return;
      }
      const old = shelf.get();
      if (old) {
        items = old.items;
        if (Date.now() - old.at < 6e5) {
          nextTok = old.next || null;
          draw();
          return;
        }
        draw();
        feedWait();
        yield freshen();
        return;
      }
      if (yield fetchMore()) {
        draw();
        shelf.put();
      }
    });
  }
  const shelf = {
    key: () => ["home", "subs", "channels"].includes(view.name) && !src.rows ? [view.name, view.name === "home" ? view.arg == null && canFy() ? "fy" : view.arg || "" : view.name === "subs" ? subFolder : "", LANG, REGION, noShorts() ? 1 : 0, store.get("hideSeen", false) ? 1 : 0].join("|") : "",
    get() {
      const k = this.key(), x = k && store.get("shelf", {})[k];
      return x && Array.isArray(x.items) && x.items.length && Date.now() - x.at < 2592e5 && x.at <= Date.now() ? x : null;
    },
    put() {
      const k = this.key();
      if (!k || !items.length) return;
      const all = store.get("shelf", {});
      delete all[k];
      const ks = Object.keys(all);
      if (ks.length > 7) delete all[ks[0]];
      all[k] = { at: Date.now(), items: items.slice(0, 100).map((x) => x.desc ? Object.assign({}, x, { desc: "" }) : x), next: items.length <= 100 ? nextTok : null };
      store.set("shelf", all);
    }
  };
  const feedWait = () => {
    const f = $("#main > #grid > .fend");
    if (f) f.innerHTML = '<div class="spin"></div>';
  };
  function untouched() {
    const g = $("#main > #grid"), a = document.activeElement, c = a && a.closest && a.closest("#grid .card");
    return !!g && !layer && g.scrollTop < 60 && (!c || c.dataset.i === "0");
  }
  function freshen() {
    return __async(this, null, function* () {
      const shown = items, gen = listGeneration;
      if (!(yield fetchMore(true))) {
        if (gen === listGeneration && src && !tv) feedEnd();
        return;
      }
      const now = items, ids = (l) => l.map((x) => x.id).join();
      shelf.put();
      if (!now.length || ids(now) === ids(shown.slice(0, now.length)) && now.length >= shown.length) {
        items = now.length ? now : shown;
        if (!tv) feedEnd();
        return;
      }
      if (untouched()) {
        draw();
        return;
      }
      const have = new Set(shown.map((x) => x.id)), n = shown.length;
      items = shown.concat(now.filter((x) => !have.has(x.id)));
      if (tv) TV.grid(n);
      else drawFeed(n);
    });
  }
  function empty(msg, withLogin, browse, searchFallback = false, retry = false) {
    $("#grid").innerHTML = `<div class="empty"><img src="icon.png" alt="" class="eico"><p>${esc(msg)}</p>${withLogin && !signedIn() ? `<button class="btn pri" id="eLogin">${ICO.user}<span>${T("Zaloguj się")}</span></button>` : ""}${browse ? `<button class="btn pri" id="eBrowse">${ICO.home}<span>${T("Przeglądaj filmy")}</span></button>` : ""}</div>`;
    const toolbar = $("#grid .empty");
    if (searchFallback && view.name === "search") {
      const query = view.arg;
      const b = document.createElement("button");
      b.className = "btn pri";
      b.id = "eYouTube";
      b.textContent = T("Szukaj bezpośrednio w YouTube");
      b.onclick = () => openExt(API.officialSearch(query));
      toolbar.appendChild(b);
    }
    if (retry) {
      const b = document.createElement("button");
      b.className = "btn sm";
      b.textContent = T("Spróbuj ponownie");
      b.id = "eRetry";
      b.onclick = () => go(view.name, view.arg, true);
      toolbar.appendChild(b);
    }
    $("#pager").innerHTML = "";
    if ($("#eLogin")) $("#eLogin").onclick = signIn;
    if ($("#eBrowse")) $("#eBrowse").onclick = () => go("home");
  }
  function fetchMore(anew) {
    return __async(this, null, function* () {
      if (loading) return false;
      loading = true;
      let list = anew ? [] : items, tok = anew ? null : nextTok;
      const generation = listGeneration, source = src;
      const g = $("#grid");
      if (g && !items.length) g.innerHTML = tv ? `<div class="empty"><div class="spin"></div></div>` : `<div class="sk"><i></i><u></u><u></u></div>`.repeat(8);
      try {
        const mine = source.local || ["playlist", "liked", "playlists"].includes(view.name);
        for (let n = 0; n < 4; n++) {
          const r = yield source.page(tok);
          if (generation !== listGeneration) return false;
          const got = mine || r.films ? r.items || [] : full(r.items || []);
          list = list.concat(got);
          tok = (r.items || []).length ? r.next || null : null;
          if (!anew) {
            items = list;
            nextTok = tok;
          }
          if (!tok || got.length >= 9 || view.name === "search") break;
        }
      } catch (e) {
        if (generation !== listGeneration) return false;
        const m = e.message === "quota" ? T("Dzienny limit zapytań do YouTube został wyczerpany. Spróbuj jutro.") + " " + T("Możesz nadal wkleić link do filmu w polu wyszukiwania.") : e.message === "expired" ? T("Sesja wygasła – zaloguj się ponownie.") : e.message === "nokey" ? T("Ta funkcja wymaga zalogowania.") : e.message === "permission" ? T("YouTube odrzucił dostęp do API. Wymagana jest konfiguracja dostępu przez administratora.") : e.message === "network" ? T("Nie udało się pobrać listy. Sprawdź połączenie z internetem.") : T("Usługa YouTube jest chwilowo niedostępna. Spróbuj ponownie.");
        loading = false;
        if (anew && e.message !== "expired") {
          toast(m);
          return false;
        }
        if (anew) items = [];
        if (!tv && items.length) {
          toast(m);
          feedEnd(true);
          return false;
        }
        empty(m, e.message === "expired" || e.message === "nokey", false, view.name === "search", true);
        return false;
      }
      if (anew) {
        items = list;
        nextTok = tok;
      }
      loading = false;
      return true;
    });
  }
  function feedCard(x, i) {
    const video = x.kind === "video";
    const badge = video ? x.live ? `<i class="dur live">${T("NA ŻYWO")}</i>` : x.dur ? `<i class="dur">${esc(x.dur)}</i>` : "" : x.kind === "playlist" ? `<i class="dur">${ICO.pl}${x.count != null ? " " + x.count : ""}</i>` : "";
    const pp = video ? posOf(x.id) : null;
    const bar = pp ? `<i class="pg"><u style="width:${Math.min(100, Math.round(pp[0] / pp[1] * 100))}%"></u></i>` : "";
    const quick = x.kind === "channel" && view.name === "channels" ? `<button class="lt" data-f="${i}" title="${T("Przypisz do folderu")}">${ICO.folder}</button>` : "";
    const meta = [
      x.ch ? `<a class="chl" data-ch="${esc(x.chId || "")}">${esc(x.ch)}</a>` : "",
      x.views ? `<span title="${esc(T("{n} wyświetleń", { n: NUM.format(x.views) }))}">▷ ${NUM.format(x.views)}</span>` : "",
      video && x.date ? `<span title="${esc(DATE.format(new Date(x.date)))}">${esc(ago(x.date))}</span>` : "",
      x.kind === "channel" ? `<span>${T("Kanał")}</span>` : x.kind === "playlist" ? `<span>${T("Playlista")}</span>` : ""
    ].join("");
    return `<div class="card ${x.kind}" data-i="${i}" tabindex="0">
      <div class="th">${x.thumb ? `<img loading="lazy" src="${esc(x.thumb)}" alt="">` : ""}${badge}${bar}${quick}</div>
      <div class="ci">${video ? avatar(x.chId, x.ch) : ""}<div class="ct"><b title="${esc(x.title)}">${esc(x.title)}</b><div class="cm">${meta}</div></div>${video ? `<button class="kb" data-k="${i}" title="${T("Więcej")}" aria-label="${T("Więcej")}">${ICO.dots}</button>` : ""}</div></div>`;
  }
  const avs = store.get("av", {});
  const avatar = (id, name) => `<a class="av chl" data-ch="${esc(id || "")}" data-av="${esc(id || "")}" aria-hidden="true">${avs[id] ? `<img src="${esc(avs[id])}" alt="" referrerpolicy="no-referrer" loading="lazy">` : esc(String(name || "?").trim().slice(0, 1).toUpperCase())}</a>`;
  function loadAvatars() {
    return __async(this, null, function* () {
      if (tv || !canApi()) return;
      const ids = Array.from(new Set(Array.from(document.querySelectorAll("[data-av]")).map((e) => e.dataset.av))).filter((id) => id && !(id in avs)).slice(0, 50);
      if (!ids.length) return;
      ids.forEach((id) => {
        avs[id] = "";
      });
      try {
        const j = yield api("channels", { part: "snippet", id: ids.join(","), maxResults: 50 });
        (j.items || []).forEach((c) => {
          const th = c.snippet && c.snippet.thumbnails || {};
          avs[c.id] = (th.default || th.medium || {}).url || "";
        });
        const good = Object.keys(avs).filter((k) => avs[k]);
        store.set("av", Object.fromEntries(good.slice(-800).map((k) => [k, avs[k]])));
        document.querySelectorAll("[data-av]").forEach((e) => {
          const u = avs[e.dataset.av];
          if (u && !e.querySelector("img")) e.innerHTML = `<img src="${esc(u)}" alt="" referrerpolicy="no-referrer">`;
        });
      } catch (e) {
        ids.forEach((id) => delete avs[id]);
      }
    });
  }
  function bindCards(el, list) {
    el.onclick = (e) => {
      const q = (s) => e.target.closest(s);
      let b;
      if (b = q(".kb")) openMore(list()[+b.dataset.k], list());
      else if (b = q(".lt[data-f]")) openAssign(list()[+b.dataset.f]);
      else if (b = q(".chl")) {
        if (b.dataset.ch) go("channel", b.dataset.ch);
      } else if (b = q(".card")) openItem(list()[+b.dataset.i], list());
    };
    el.onkeydown = (e) => {
      if (e.key === "Enter" && e.target.classList.contains("card")) openItem(list()[+e.target.dataset.i], list());
    };
  }
  let endIo = null;
  function feedEnd(failed) {
    const g = $("#main > #grid");
    if (!g) return;
    if (endIo) {
      endIo.disconnect();
      endIo = null;
    }
    const old = g.querySelector(".fend");
    if (old) old.remove();
    const f = document.createElement("div");
    f.className = "fend";
    g.appendChild(f);
    if (!nextTok) {
      f.textContent = src.note || "";
      return;
    }
    const more = () => __async(null, null, function* () {
      const n = items.length;
      f.innerHTML = '<div class="spin"></div>';
      if (yield fetchMore()) drawFeed(n);
    });
    if (failed || view.name === "search" || typeof IntersectionObserver !== "function") {
      f.innerHTML = `<button class="btn">${T(failed ? "Spróbuj ponownie" : "Pokaż więcej")}</button>`;
      f.firstChild.onclick = more;
      return;
    }
    f.innerHTML = '<div class="spin"></div>';
    endIo = new IntersectionObserver((es) => {
      if (es.some((x) => x.isIntersecting)) {
        endIo.disconnect();
        more();
      }
    }, { root: g, rootMargin: "800px" });
    endIo.observe(f);
  }
  function drawFeed(from) {
    const g = $("#main > #grid");
    if (!g) return;
    if (!from) {
      g.innerHTML = "";
      bindCards(g, () => items);
    }
    const end = g.querySelector(".fend");
    if (end) end.remove();
    g.insertAdjacentHTML("beforeend", items.slice(from || 0).map((x, k) => feedCard(x, (from || 0) + k)).join(""));
    feedEnd();
    loadAvatars();
  }
  function draw() {
    const g = $("#grid");
    if (!g) return;
    if (!items.length) {
      empty(src.local ? T("Nie obejrzano jeszcze żadnego filmu.") : T("Brak wyników."), false, !!src.local);
      if (src.note) $("#pager").innerHTML = `<span class="note">${esc(src.note)}</span>`;
      return;
    }
    if (tv) TV.grid(0);
    else drawFeed(0);
  }
  let rT;
  window.addEventListener("resize", () => {
    clearTimeout(rT);
    rT = setTimeout(() => {
      setCols();
      if (!tv) {
        const was = mob;
        if (!landOn || innerWidth <= innerHeight) setMob();
        if (watching()) layoutWatch();
        if (view.name !== "watch" && was !== mob && layer) closeLayer();
      }
    }, 120);
  });
  let ctx = null;
  function nextOf(id) {
    if (!ctx) return null;
    const i = ctx.findIndex((x) => x.id === id);
    return i >= 0 && ctx[i + 1] ? ctx[i + 1] : null;
  }
  let past = [], seq = [];
  const toWatch = (n) => {
    const a = { id: n.id, title: n.title, ch: n.ch, chId: n.chId, thumb: n.thumb };
    if (car && car.mini) openWatch(a, true);
    else go("watch", a);
  };
  const before = () => past[past.length - 1] || ctx && ctx[ctx.findIndex((x) => x.id === curVideo.id) - 1] || null;
  const coming = () => {
    const seen = /* @__PURE__ */ new Set([curVideo.id]), i = ctx ? ctx.findIndex((x) => x.id === curVideo.id) : -1;
    return (i >= 0 ? ctx.slice(i + 1) : []).filter((x) => /^[\w-]{11}$/.test(x.id) && !seen.has(x.id) && seen.add(x.id));
  };
  function playNext() {
    if (!curVideo) return;
    const now = slim(curVideo), n = coming()[0];
    if (curVideo.list) {
      try {
        player.nextVideo();
      } catch (e) {
      }
      return;
    }
    if (!n) return;
    if (document.fullscreenElement && seq.length && player && player.nextVideo) {
      try {
        const was = curVideo.id;
        player.nextVideo();
        setTimeout(() => {
          if (view.name === "watch" && curVideo.id === was) {
            past.push(now);
            toWatch(n);
          }
        }, 4e3);
        return;
      } catch (e) {
      }
    }
    past.push(now);
    toWatch(n);
  }
  function playPrev() {
    if (!curVideo) return;
    let at = 0;
    try {
      at = player.getCurrentTime() || 0;
    } catch (e) {
    }
    if (curVideo.list) {
      try {
        if (at > 5) player.seekTo(0, true);
        else player.previousVideo();
      } catch (e) {
      }
      return;
    }
    const p = before();
    if (at > 5 || !p) {
      try {
        player.seekTo(0, true);
      } catch (e) {
      }
      return;
    }
    if (past.length) past.pop();
    if (!ctx || !ctx.some((x) => x.id === p.id)) ctx = [p, slim(curVideo)].concat(coming());
    toWatch(p);
  }
  function openItem(x, list) {
    if (!x) return;
    if (x.kind === "video") past = curVideo && watching() ? past.concat(slim(curVideo)).slice(-50) : [];
    if (x.kind === "video") ctx = (list || items).filter((y) => y.kind === "video");
    if (x.kind === "video") go("watch", { id: x.id, list: x.list || null, title: x.title, ch: x.ch, chId: x.chId, thumb: x.thumb });
    else if (x.kind === "channel") go("channel", x.id);
    else if (x.kind === "playlist") go("playlist", x.id);
    else if (x.kind === "mood") go("search", x.title + " " + T("Muzyka").toLowerCase());
  }
  const slim = (x) => ({ kind: "video", id: x.id, title: x.title || "", ch: x.ch || "", chId: x.chId || "", thumb: x.thumb || `https://i.ytimg.com/vi/${x.id}/mqdefault.jpg`, dur: x.dur || "" });
  const posOf = (id) => {
    const p = store.get("pos", {})[id];
    return p && p[0] > 15 && p[1] && p[0] < p[1] - 20 ? p : null;
  };
  const clock = (t) => {
    t = Math.floor(t);
    const h = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60), s = t % 60;
    return (h ? h + ":" + String(m).padStart(2, "0") : m) + ":" + String(s).padStart(2, "0");
  };
  let posTimer = null;
  function savePos() {
    try {
      if (!player || !player.getCurrentTime || !curVideo) return;
      const d = player.getVideoData && player.getVideoData();
      const id = d && d.video_id || curVideo.id;
      const cur = player.getCurrentTime(), len = player.getDuration();
      if (!id || !len || !(cur >= 0)) return;
      const all = store.get("pos", {});
      if (cur < 15 || cur > len - 20) delete all[id];
      else all[id] = [Math.floor(cur), Math.floor(len), Date.now()];
      const ks = Object.keys(all);
      if (ks.length > 300) {
        ks.sort((a, b) => all[a][2] - all[b][2]).slice(0, ks.length - 300).forEach((k) => delete all[k]);
      }
      store.set("pos", all);
    } catch (e) {
    }
  }
  let tally = "";
  function addHistory(x) {
    const old = store.get("history", []), l = old.filter((y) => y.id !== x.id), was = old.find((y) => y.id === x.id);
    l.unshift(Object.assign(slim(x), { n: Math.max(1, (was && (was.n || 1) || 0) + (tally === curKey + x.id ? 0 : 1)) }));
    store.set("history", l.slice(0, 300));
    tally = curKey + x.id;
  }
  let ytReady = null;
  function loadYT() {
    if (ytReady) return ytReady;
    ytReady = new Promise((res, rej) => {
      if (window.YT && window.YT.Player) {
        res();
        return;
      }
      window.onYouTubeIframeAPIReady = () => res();
      const s = document.createElement("script");
      s.src = "https://www.youtube.com/iframe_api";
      const fail = () => {
        ytReady = null;
        s.remove();
        rej(new Error("net"));
      };
      s.onerror = fail;
      setTimeout(() => {
        if (!(window.YT && window.YT.Player)) fail();
      }, 2e4);
      document.head.appendChild(s);
    });
    return ytReady;
  }
  function layoutWatch() {
    const w = $("#watch");
    if (!w) return;
    if (car) {
      carLayout();
      return;
    }
    if (saver) {
      const b = $("#pbox"), h = Math.max(200, Math.min(innerWidth, 356) * 9 / 16);
      b.style.width = Math.min(innerWidth, 356) + "px";
      b.style.height = Math.round(h) + "px";
      return;
    }
    if (cinema) {
      const b = $("#pbox");
      b.style.width = b.style.height = "";
      return;
    }
    if (!tv) {
      const b = $("#pbox"), pip = document.body.classList.contains("pip");
      const land = !pip && innerWidth > innerHeight && (mob || coarse.matches && innerWidth >= 800 && innerHeight <= (landOn ? 760 : 640));
      landOn = land;
      document.body.classList.toggle("land", land);
      nativeCall("immersive", land);
      w.classList.toggle("wide", !mob && !land && !pip && main.clientWidth > 900);
      let aw = land ? innerWidth - 104 : pip ? main.clientWidth : $(".pcol").clientWidth, ah = land ? innerHeight : pip ? main.clientHeight : mob ? main.clientHeight * 0.6 : main.clientHeight - 120;
      const pw = Math.min(aw, Math.max(ah, 120) * 16 / 9);
      b.style.width = Math.floor(pw) + "px";
      b.style.height = Math.floor(pw * 9 / 16) + "px";
      w.style.setProperty("--pw", Math.floor(pw) + "px");
      return;
    }
  }
  let saver = null;
  const canSaver = () => android && !tv && !car && typeof window.PakerAndroid.saver === "function";
  function saverOn() {
    if (saver || !canSaver() || view.name !== "watch") return;
    saver = document.createElement("div");
    saver.id = "saver";
    saver.innerHTML = `<p>${T("Ekran zostaje włączony, ale przyciemniony: YouTube zatrzymuje film po jego zgaszeniu.")}</p><button type="button">${T("Przytrzymaj, aby wyjść")}</button>`;
    document.body.appendChild(saver);
    document.body.classList.remove("land");
    document.body.classList.add("saver");
    try {
      history.pushState(Object.assign({}, history.state), "");
    } catch (e) {
    }
    const b = saver.lastChild;
    let t = 0;
    const stop = () => {
      clearTimeout(t);
      b.classList.remove("on");
    };
    b.onpointerdown = () => {
      stop();
      b.classList.add("on");
      t = setTimeout(() => history.back(), 800);
    };
    b.onpointerup = b.onpointerleave = b.onpointercancel = stop;
    b.oncontextmenu = (e) => e.preventDefault();
    b.onclick = (e) => {
      if (e.detail === 0) history.back();
    };
    nativeCall("saver", true);
    layoutWatch();
  }
  function saverOff() {
    if (!saver) return;
    saver.remove();
    saver = null;
    document.body.classList.remove("saver");
    nativeCall("saver", false);
    setTimeout(() => {
      if (watching()) layoutWatch();
    }, 0);
  }
  const ytmNote = () => android || coarse.matches ? `<small>${T("Może grać przy zgaszonym ekranie")}</small>` : "";
  function openYtm() {
    const run = () => {
      store.set("ytm", true);
      try {
        if (player && player.pauseVideo) player.pauseVideo();
      } catch (e) {
      }
      if (!nativeCall("openYouTubeMusic", curVideo.id)) openExt("https://music.youtube.com/watch?v=" + curVideo.id);
    };
    if (store.get("ytm", false)) {
      run();
      return;
    }
    const s = filmSheet(sheetHead("YouTube Music") + `<div class="fb"><p>${T("Przy zgaszonym ekranie większość podcastów i własne wgrane utwory grają za darmo. Zwykła muzyka wymaga YouTube Premium albo Music Premium.")}</p><button type="button" class="btn pri" data-go>${T("Otwórz YouTube Music")}</button></div>`, "ytm");
    s.querySelector("[data-x]").onclick = () => closeLayer();
    s.querySelector("[data-go]").onclick = () => closeLayer(run);
  }
  let car = null;
  const watching = () => view.name === "watch" || !!car;
  const isCar = () => !tv && coarse.matches && innerWidth >= 800 && innerWidth > innerHeight && innerHeight <= 640 && !document.body.classList.contains("pip") && (innerWidth - innerHeight * 16 / 9 >= 230 || Math.min(screen.width, screen.height) > 480);
  const CPLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.2v13.6L19 12z" fill="currentColor"/></svg>', CPAUSE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h3.600v14H7zM13.400 5H17v14h-3.600z" fill="currentColor"/></svg>';
  function carHtml() {
    const b = (id, i, l, c) => `<button type="button" id="${id}"${c ? ` class="${c}"` : ""} title="${T(l)}" aria-label="${T(l)}">${i}</button>`;
    return `<div id="cTap"></div><div id="cOv"><div class="cv-ct">${b("cBack", ICO.down, "Wróć")}<div class="cv-ctt"><b id="cT"></b><span id="cCh"></span></div>${b("cMic", ICO.mic, "Szukaj głosem", "vopen")}${b("cCast", ICO.cast, "Prześlij na telewizor")}${b("cCc", ICO.cc, "Napisy")}${b("cSet", ICO.gear, "Ustawienia")}</div>
      <div class="cv-cc">${b("cPrev", ICO.skipp, "Poprzednie")}${b("cPlay", CPAUSE, "Odtwórz")}${b("cNext", ICO.skipn, "Następny film")}</div>
      <div class="cv-cb"><div class="cv-ctime"><time id="cA">0:00</time><input type="range" id="cSeek" min="0" max="1000" value="0" aria-label="${T("Przewijanie")}"><time id="cZ"></time></div>
        <div class="cv-crow"><span>${b("cShare", ICO.share, "Udostępnij")}</span><button type="button" id="cList">${ICO.pl}<span>${T("Więcej filmów")}</span></button></div></div></div>
      <button type="button" id="cX" title="${T("Zamknij")}" aria-label="${T("Zamknij")}">${ICO.close}</button><div id="cM">${b("cMP", CPAUSE, "Odtwórz")}${b("cMX", ICO.close, "Zamknij")}</div>`;
  }
  const carState = () => {
    try {
      return player.getPlayerState();
    } catch (e) {
      return -1;
    }
  };
  const carPoke = () => {
    if (car) car.until = Date.now() + 4e3;
  };
  const carShow = (on) => {
    if (!car) return;
    car.el.classList.toggle("on", on);
    if (on) {
      carPoke();
      carTick();
    }
  };
  const carList = (on) => {
    if (!car) return;
    car.el.classList.toggle("list", on);
    store.set("clist", on);
    carPoke();
  };
  function carToggle() {
    try {
      if ([1, 3].includes(carState())) player.pauseVideo();
      else player.playVideo();
    } catch (e) {
    }
    carPoke();
    setTimeout(carTick, 200);
  }
  function carTick() {
    if (!car || !$("#cPlay")) return;
    const st2 = carState(), p = st2 === 1 || st2 === 3, i = p ? CPAUSE : CPLAY;
    if (car.p !== p) {
      car.p = p;
      $("#cPlay").innerHTML = $("#cMP").innerHTML = i;
    }
    let len = 0, now = 0;
    try {
      len = player.getDuration() || 0;
      now = player.getCurrentTime() || 0;
    } catch (e) {
    }
    const s = $("#cSeek");
    if (!car.drag) {
      $("#cA").textContent = clock(now);
      s.value = len ? Math.round(now / len * 1e3) : 0;
    }
    $("#cZ").textContent = len ? clock(len) : "";
    s.style.setProperty("--v", s.value / 10 + "%");
    const stop = st2 === 2 || st2 === 0 || !!$("#car .pover");
    if (car.mini) return;
    if (stop && !car.stop) carShow(true);
    car.stop = stop;
    if (!stop && !car.drag && car.el.classList.contains("on") && Date.now() > car.until) carShow(false);
  }
  function carPaint() {
    if (!car || !$("#cT")) return;
    const c = curVideo;
    $("#cT").textContent = c.title || "";
    $("#cCh").textContent = c.ch || "";
    $("#cCc").classList.toggle("sel", store.get("cc", false));
  }
  function carBind() {
    $("#cTap").onclick = () => {
      if (car.mini) go("watch", curVideo);
      else carShow(true);
    };
    $("#cOv").onclick = (e) => {
      if (e.target.closest("button,input")) carPoke();
      else if (!car.stop) carShow(false);
    };
    $("#cBack").onclick = leaveWatch;
    $("#cPlay").onclick = $("#cMP").onclick = carToggle;
    $("#cPrev").onclick = playPrev;
    $("#cNext").onclick = playNext;
    $("#cMX").onclick = carClose;
    $("#cCast").onclick = openCast;
    $("#cSet").onclick = () => openFilmSet(false);
    $("#cCc").onclick = () => {
      setCc(!store.get("cc", false));
      carPaint();
    };
    $("#cShare").onclick = () => share(curVideo);
    $("#cList").onclick = () => carList(!car.el.classList.contains("list"));
    $("#cX").onclick = () => carList(false);
    const s = $("#cSeek"), at = () => {
      try {
        return player.getDuration() * s.value / 1e3;
      } catch (e) {
        return 0;
      }
    };
    s.oninput = () => {
      car.drag = true;
      carPoke();
      s.style.setProperty("--v", s.value / 10 + "%");
      $("#cA").textContent = clock(at());
    };
    s.onchange = () => {
      try {
        player.seekTo(at(), true);
      } catch (e) {
      }
      carPoke();
      setTimeout(() => {
        if (car) car.drag = false;
      }, 600);
    };
    $("#car .side").addEventListener("pointerdown", carPoke);
    $("#car .side").addEventListener("scroll", carPoke);
    car.p = null;
    car.stop = false;
    car.drag = false;
    car.el.classList.toggle("list", !!store.get("clist", false));
    carPaint();
    if (!car.mini) carShow(true);
  }
  function carOpen() {
    const el = document.createElement("div");
    el.id = "car";
    document.body.appendChild(el);
    car = { el, mini: false, until: 0, t: setInterval(carTick, 400) };
  }
  function carMini(on) {
    car.mini = on;
    car.el.classList.toggle("mini", on);
    car.el.classList.remove("on");
    document.body.classList.toggle("carfull", !on);
    if (!on) {
      car.stop = false;
      carShow(true);
    }
    carLayout();
    setTimeout(carLayout, 400);
  }
  function carLayout() {
    if (!car) return;
    const pip = document.body.classList.contains("pip"), full2 = !car.mini && !pip;
    document.body.classList.toggle("carfull", !car.mini);
    nativeCall("immersive", full2);
    car.el.style.setProperty("--lw", Math.round(Math.min(420, Math.max(250, innerWidth * 0.27))) + "px");
    car.el.style.setProperty("--mb", Math.max(8, Math.round(innerHeight - main.getBoundingClientRect().bottom) + 8) + "px");
  }
  function carClose() {
    if (!car) return;
    guardN++;
    clearTimeout(guardT);
    savePos();
    clearInterval(posTimer);
    clearInterval(car.t);
    try {
      player.destroy();
    } catch (e) {
    }
    player = null;
    loop = false;
    car.el.remove();
    car = null;
    document.body.classList.remove("carfull");
    if (android && window.PakerAndroid.setWatching) window.PakerAndroid.setWatching(false);
  }
  let cinema = false;
  const vol = () => {
    const v = +store.get("vol", 100);
    return v >= 0 && v <= 100 ? v : 100;
  };
  function paintVol() {
    const r = $("#wVol"), b = $("#wMute");
    if (!r) return;
    const off = store.get("muted", false) || !vol();
    r.value = off ? 0 : vol();
    r.style.setProperty("--v", r.value + "%");
    b.innerHTML = off ? ICO.mute : ICO.vol;
    b.title = b.ariaLabel = T("Głośność") + ": " + r.value + "%";
  }
  function applyVol() {
    try {
      player.setVolume(vol());
      if (store.get("muted", false) || !vol()) player.mute();
      else player.unMute();
    } catch (e) {
    }
    paintVol();
  }
  function setVol(v) {
    store.set("vol", Math.max(0, Math.min(100, Math.round(v))));
    store.set("muted", false);
    applyVol();
  }
  function toggleMute() {
    if (!vol()) store.set("vol", 50);
    else store.set("muted", !store.get("muted", false));
    applyVol();
  }
  function bindSound() {
    if (!$("#wVol")) return;
    paintVol();
    $("#wVol").oninput = (e) => setVol(+e.target.value);
    $("#wMute").onclick = toggleMute;
    $("#wVol").parentNode.onwheel = (e) => {
      e.preventDefault();
      setVol(vol() + (e.deltaY < 0 ? 5 : -5));
    };
  }
  function setCinema(on) {
    cinema = on;
    document.body.classList.toggle("cinema", on);
    if (view.name === "watch") setTimeout(layoutWatch, 0);
  }
  function toggleFull() {
    if (document.fullscreenElement) {
      document.exitFullscreen();
      return;
    }
    if (cinema) {
      setCinema(false);
      return;
    }
    const f = $("#pbox");
    if (!f) return;
    const p = f.requestFullscreen ? f.requestFullscreen() : Promise.reject(new Error("fullscreen"));
    if (p && p.catch) p.catch(() => setCinema(true));
  }
  let guardN = 0, guardT = 0, tries = 0;
  const netOk = () => {
    const c = window.AbortController ? new AbortController() : null, t = setTimeout(() => c && c.abort(), 6e3);
    return fetch("https://www.youtube.com/generate_204", { mode: "no-cors", cache: "no-store", signal: c ? c.signal : void 0 }).then(() => true, () => false).then((ok) => {
      clearTimeout(t);
      return ok;
    });
  };
  const guardOff = () => {
    guardN++;
    clearTimeout(guardT);
    const b = $("#pbox");
    if (b) {
      b.classList.remove("wait");
      const n = b.querySelector(".nonet");
      if (n) n.remove();
    }
  };
  function guard() {
    const me = ++guardN, live = () => me === guardN && watching() && !!$("#pbox");
    clearTimeout(guardT);
    $("#pbox").classList.add("wait");
    const again = () => {
      if (!live()) return;
      guardOff();
      try {
        player.destroy();
      } catch (e) {
      }
      player = null;
      openWatch(curVideo, true);
    };
    const wait = () => __async(null, null, function* () {
      if (!live()) return;
      if (yield netOk()) again();
      else if (live()) guardT = setTimeout(wait, 3e3);
    });
    const lost = () => {
      if (!live() || $("#pbox .nonet")) return;
      clearTimeout(guardT);
      const o = document.createElement("div");
      o.className = "pover nonet";
      o.innerHTML = `<p>${T("Nie udało się wczytać odtwarzacza YouTube. Sprawdź połączenie z internetem.")}</p><button type="button" class="btn pri">${T("Spróbuj ponownie")}</button>`;
      o.querySelector("button").onclick = again;
      $("#pbox").appendChild(o);
      guardT = setTimeout(wait, 3e3);
    };
    const check = (last) => __async(null, null, function* () {
      if (!live()) return;
      const ok = yield netOk();
      if (!live()) return;
      if (!ok) lost();
      else if (!last) guardT = setTimeout(() => check(true), 8e3);
      else if (tries++ < 2) again();
      else guardOff();
    });
    guardT = setTimeout(() => check(false), 12e3);
    return { lost, frame() {
      const f = $("#pbox iframe");
      if (f) f.addEventListener("load", () => {
        if (!live() || $("#pbox .nonet")) return;
        clearTimeout(guardT);
        guardT = setTimeout(() => check(false), 1500);
      });
    } };
  }
  function openWatch(a, stay) {
    return __async(this, null, function* () {
      if (car && view.name === "watch") main.innerHTML = "";
      if (car && car.mini && !stay) {
        carMini(false);
        if (player && curVideo && curVideo.id === a.id) return;
      }
      if (!car && !tv && isCar()) {
        main.innerHTML = "";
        carOpen();
        carMini(false);
      }
      if (car && player) {
        savePos();
        try {
          player.destroy();
        } catch (e) {
        }
        player = null;
      }
      curVideo = Object.assign({}, a);
      const box = car ? car.el : main;
      if (tv) main.innerHTML = TV.watchHtml(a);
      else box.innerHTML = (car ? carHtml() : "") + `<div id="watch" class="watch">
      <div class="wl"><div class="pcol"><div class="rail"><button class="hib" id="rBack" title="${T("Wróć")}" aria-label="${T("Wróć")}">${ICO.back}<span>${T("Wróć")}</span></button></div><div id="pbox" class="pbox"><div id="player"></div></div>
        <div class="rail">${[["rPrev", "skipp", "Poprzednie"], ["rNext", "skipn", "Następny film"], ["rShare", "share", "Udostępnij"], ["rCast", "cast", "Prześlij na telewizor"]].map(([id, i, l]) => `<button class="hib" id="${id}" title="${T(l)}" aria-label="${T(l)}">${ICO[i]}</button>`).join("")}</div></div>
      ${tv ? "" : `<div class="mw" id="mw"><i class="mtint" id="mTint"></i>
        <div class="mt"><h2 id="mT"></h2><button type="button" class="hib" id="mBack" title="${T("Wróć")}" aria-label="${T("Wróć")}">${ICO.down}</button></div>
        <button type="button" class="mmeta" id="mMeta"><b id="mCh"></b><span id="mVs"></span><b>${T("więcej")}</b></button>
        <div class="mrowb"><button type="button" class="mav" id="mAv" title="${T("Przejdź do kanału")}" aria-label="${T("Przejdź do kanału")}"></button>
          <span class="mp two"><button type="button" id="mPrev" title="${T("Poprzednie")}" aria-label="${T("Poprzednie")}">${ICO.skipp}</button><button type="button" id="mNext" title="${T("Następny film")}" aria-label="${T("Następny film")}">${ICO.skipn}</button></span>
          ${[["mSet", "gear", "Ustawienia"], ["mShare", "share", "Udostępnij"], ["mCast", "cast", "Prześlij na telewizor"]].map(([id, i, l]) => `<button type="button" class="mp" id="${id}" title="${T(l)}" aria-label="${T(l)}">${ICO[i]}</button>`).join("")}</div>
        <div class="mcom" id="mCom" role="button" tabindex="0" hidden></div></div>`}
      <div class="info">
        <div class="row">
          ${android ? "" : `<span class="volbox"><button type="button" class="volb" id="wMute"></button><input type="range" id="wVol" min="0" max="100" step="1" aria-label="${T("Głośność")}" title="${T("Głośność")}"></span>`}
          <button class="btn sm" id="wPrev">${ICO.skipp}<span>${T("Poprzednie")}</span></button>
          ${`<button class="btn sm" id="wNext">${ICO.skipn}<span>${T("Następny film")}</span></button>`}
          <button class="btn sm" id="wCom">${ICO.chat}<span>${T("Komentarze")}</span></button>
          <select class="rate" id="wRate" title="${T("Prędkość")}" aria-label="${T("Prędkość")}">${[0.5, 0.75, 1, 1.25, 1.5, 1.75, 2].map((r) => `<option value="${r}"${store.get("rate", 1) === r ? " selected" : ""}>${r}×</option>`).join("")}</select>
          <button class="btn sm" id="wSleep">${ICO.sleep}<span>${T("Timer snu")}${sleepEnd ? " · " + T("{n} min", { n: Math.max(1, Math.ceil((sleepEnd - Date.now()) / 6e4)) }) : ""}</span></button>
          ${android && window.PakerAndroid.enterPip ? `<button class="btn sm" id="wPip">${ICO.pip}<span>${T("Obraz w obrazie")}</span></button>` : ""}
          <button class="btn sm" id="wCast">${ICO.cast}<span>${T("Prześlij na telewizor")}</span></button>
          <span class="morew"><button class="btn sm" id="wMore" aria-haspopup="true" aria-expanded="false">${ICO.dots}<span>${T("Więcej")}</span></button><span class="morep" id="wMoreP">
          <button class="btn sm" id="wCopy">${ICO.share}<span>${T("Udostępnij")}</span></button>
          ${tv ? "" : `<button class="btn sm" id="wYtm">${ICO.note}<span>${T("Słuchaj w YouTube Music")}</span></button>`}
          ${canSaver() ? `<button class="btn sm" id="wSaver">${ICO.sleep}<span>${T("Tryb oszczędny")}</span></button>` : ""}
          <button class="btn sm" id="wYt">${ICO.ext}<span>${T("Otwórz na YouTube")}</span></button>
          ${desktop || android ? `<button class="btn sm" id="wBr">${ICO.ext}<span>${T("Otwórz w Brave")}</span></button>` : ""}
          </span></span>
        </div>
        <h2 id="vt">${esc(a.title || "")}</h2><div class="vm"><span id="vs"></span></div>
        <div class="chrow"><span id="vav">${avatar(a.chId, a.ch)}</span><div><a class="chl" id="vch">${esc(a.ch || "")}</a><small id="vsub"></small></div></div>
        <div class="desc" id="vd"></div><button type="button" class="dmore" id="vdm" hidden></button><div class="coms" id="coms" hidden></div></div></div>
      <div class="side"><h3>${T("Więcej filmów")}</h3><div id="next" class="nx"></div></div></div>`;
      layoutWatch();
      if (cinema) setCinema(false);
      bindSound();
      if (!tv) {
        box.querySelectorAll(".info .row .btn").forEach((b) => {
          if (!b.title) b.title = b.textContent.trim();
          b.setAttribute("aria-label", b.title);
        });
        if (!android) {
          realIcon($("#wYt").querySelector("svg") && wrapIcon($("#wYt")), "https://www.youtube.com/");
          if ($("#wBr")) realIcon(wrapIcon($("#wBr")), "https://brave.com/");
        }
      }
      if (tv) TV.watchBind();
      $("#vch").onclick = () => {
        if (curVideo.chId) go("channel", curVideo.chId);
      };
      if ($("#wNext")) $("#wNext").onclick = playNext;
      $("#wCast").onclick = openCast;
      if ($("#wPip")) $("#wPip").onclick = () => window.PakerAndroid.enterPip();
      $("#wSleep").onclick = openSleep;
      if ($("#wYtm")) $("#wYtm").onclick = openYtm;
      if ($("#wSaver")) $("#wSaver").onclick = saverOn;
      $("#wRate").onchange = (e) => {
        store.set("rate", +e.target.value);
        try {
          player.setPlaybackRate(+e.target.value);
        } catch (er) {
        }
      };
      if ($("#wMore")) {
        const w = $(".morew"), open = (on) => {
          w.classList.toggle("open", on);
          $("#wMore").setAttribute("aria-expanded", String(on));
        };
        $("#wMore").onclick = (e) => {
          e.stopPropagation();
          open(!w.classList.contains("open"));
        };
        $("#wMoreP").addEventListener("click", () => open(false));
        w.addEventListener("keydown", (e) => {
          if (e.key === "Escape") {
            open(false);
            $("#wMore").focus();
          }
        });
        $("#watch").addEventListener("pointerdown", (e) => {
          if (!w.contains(e.target)) open(false);
        });
      }
      $("#wCopy").onclick = () => tv ? copy("https://youtu.be/" + curVideo.id) : share(curVideo);
      if (!tv) {
        $("#rBack").onclick = leaveWatch;
        $("#rNext").onclick = playNext;
        $("#rPrev").onclick = $("#wPrev").onclick = playPrev;
        $("#rShare").onclick = () => share(curVideo);
        $("#rCast").onclick = openCast;
        $("#vav").onclick = () => $("#vch").click();
        $("#vd").onclick = (e) => {
          if (!e.target.closest("a")) toggleDesc();
        };
        $("#vdm").onclick = toggleDesc;
        $("#wCom").onclick = () => {
          const c = $("#coms");
          c.hidden = !c.hidden;
          if (!c.hidden && !c.dataset.id) loadComments("");
        };
        bindMob();
        if (car) carBind();
        renderNext();
      }
      if ($("#wBr")) $("#wBr").onclick = () => {
        try {
          if (player && player.pauseVideo) player.pauseVideo();
        } catch (e) {
        }
        const u = "https://jkusa87-art.github.io/wideo/?v=" + curVideo.id + (curVideo.list ? "&list=" + encodeURIComponent(curVideo.list) : "");
        if (desktop && window.paker.openInBrave) window.paker.openInBrave(u);
        else if (android && window.PakerAndroid.openInBrave) window.PakerAndroid.openInBrave(u);
        else openExt(u);
      };
      $("#wYt").onclick = () => {
        try {
          if (player && player.pauseVideo) player.pauseVideo();
        } catch (e) {
        }
        openExt("https://www.youtube.com/watch?v=" + curVideo.id + (curVideo.list ? "&list=" + curVideo.list : ""));
      };
      const g = guard(), spot = $("#player");
      try {
        yield loadYT();
      } catch (e) {
        g.lost();
        return;
      }
      if (!watching() || !spot.isConnected) return;
      const pv = { autoplay: 1, rel: 0, playsinline: 1, hl: LANG, origin: location.origin };
      if (tv || car) Object.assign(pv, { controls: 0, disablekb: 1, fs: 0, iv_load_policy: 3 });
      const cc = store.get("cc", false);
      if (cc) {
        pv.cc_load_policy = 1;
        pv.cc_lang_pref = LANG;
      }
      let ccFor = "", ccUntil = 0;
      const noCc = () => {
        if (!store.get("cc", false)) try {
          player.setOption("captions", "track", {});
        } catch (er) {
        }
      };
      if (a.list) {
        pv.list = a.list;
        pv.listType = "playlist";
      } else {
        const p = posOf(a.id);
        if (p) {
          pv.start = p[0];
          toast(T("Wznowiono od {t}", { t: clock(p[0]) }));
        }
      }
      seq = !tv && !a.list && store.get("ap", true) ? coming().slice(0, 30) : [];
      if (seq.length) pv.playlist = [a.id].concat(seq.map((x) => x.id)).join(",");
      let sure = !!a.list;
      loop = false;
      clearInterval(posTimer);
      posTimer = setInterval(() => {
        if (watching() && player && player.getPlayerState && player.getPlayerState() === 1) savePos();
      }, 5e3);
      player = new YT.Player("player", {
        width: "100%",
        height: "100%",
        videoId: a.id,
        playerVars: pv,
        events: {
          onReady: (e) => {
            tries = 0;
            guardOff();
            if (!android && !tv) applyVol();
            try {
              e.target.setPlaybackRate(store.get("rate", 1));
            } catch (er) {
            }
          },
          onApiChange: () => {
            if (!ccFor || Date.now() < ccUntil) noCc();
          },
          onStateChange: (e) => {
            if (e.data === 1) guardOff();
            if (e.data === 1 && !store.get("cc", false)) {
              const v = (player.getVideoData && player.getVideoData() || {}).video_id || a.id;
              if (v !== ccFor) {
                ccFor = v;
                ccUntil = Date.now() + 2500;
                noCc();
                setTimeout(noCc, 1200);
              }
            }
            if (android && window.PakerAndroid.setWatching) window.PakerAndroid.setWatching(e.data === 1);
            if (e.data === 2 || e.data === 0) savePos();
            if (e.data === 0 && loop) {
              player.seekTo(0, true);
              player.playVideo();
              return;
            }
            if (e.data === 1) {
              try {
                const r = store.get("rate", 1);
                if (player.getPlaybackRate() !== r) player.setPlaybackRate(r);
              } catch (er) {
              }
            }
            if (e.data === 0 && !curVideo.list && store.get("ap", true) && nextOf(curVideo.id)) playNext();
            if (e.data === 1) {
              const d = player.getVideoData && player.getVideoData();
              if (!sure) {
                sure = true;
                if (d && d.video_id && d.video_id !== a.id) {
                  seq = [];
                  player.loadVideoById(a.id, pv.start || 0);
                  return;
                }
              }
              if (d && d.video_id && d.video_id !== curVideo.id) {
                const s = seq.findIndex((x) => x.id === d.video_id);
                if (s >= 0) {
                  if (seq[s - 1] && seq[s - 1].id === curVideo.id || s === 0 && a.id === curVideo.id) past.push(slim(curVideo));
                  const rest = seq.slice(s + 1);
                  if (!ctx || !ctx.some((x) => x.id === d.video_id)) ctx = [seq[s]].concat(rest);
                }
                curVideo = s >= 0 ? Object.assign({}, seq[s], { list: null }) : { id: d.video_id, list: curVideo.list, title: d.title, ch: d.author };
                if (s >= 0) renderNext();
                if ($("#coms")) {
                  $("#coms").hidden = true;
                  $("#coms").innerHTML = "";
                  delete $("#coms").dataset.id;
                }
                if (layer && layer.film) closeLayer();
                loop = false;
                details();
              } else if (d && !curVideo.title) {
                curVideo.title = d.title;
                curVideo.ch = d.author;
                $("#vt").textContent = d.title;
                $("#vch").textContent = d.author;
              }
              addHistory(curVideo);
              if (android && window.PakerAndroid.setNow) window.PakerAndroid.setNow(curVideo.title || "", curVideo.ch || "", curVideo.id || "");
            }
          },
          onError: (e) => {
            guardOff();
            try {
              const i = seq.length ? player.getPlaylistIndex() : -1, x = i > 0 ? seq[i - 1] : null;
              if (x && x.id !== curVideo.id) {
                past.push(slim(curVideo));
                toWatch(x);
                return;
              }
            } catch (er) {
            }
            if (e.data === 101 || e.data >= 150 && e.data <= 159) {
              if (desktop && window.paker.showYouTube) {
                ytPage(curVideo.id);
                return;
              }
              const here = android && window.PakerAndroid.openYouTubePage;
              if (here && tv && window.PakerAndroid.tvPage) {
                if (!document.hidden) window.PakerAndroid.openYouTubePage(curVideo.id);
                return;
              }
              const ov = document.createElement("div");
              ov.className = "pover";
              ov.innerHTML = `<p>${T("Autor nie pozwala odtwarzać tego filmu poza YouTube.")}</p>${here ? `<button class="btn pri" data-here>${ICO.play || ""}<span>${T("Odtwórz w programie")}</span></button>` : `<button class="btn pri">${ICO.ext}<span>${T("Otwórz na YouTube")}</span></button>`}`;
              ov.querySelector("button").onclick = () => here ? window.PakerAndroid.openYouTubePage(curVideo.id) : openExt("https://www.youtube.com/watch?v=" + curVideo.id);
              $("#pbox").appendChild(ov);
            }
          }
        }
      });
      g.frame();
      details();
    });
  }
  if (desktop) document.addEventListener("pointerdown", (e) => {
    const f = $("#pbox iframe");
    if (!f || e.target.closest("#pbox")) return;
    try {
      f.contentWindow.postMessage("paker:schowaj-pasek", new URL(f.src).origin);
    } catch (er) {
    }
  }, true);
  function ytPage(id) {
    const box = $(".wl");
    if (!box) return;
    guardOff();
    try {
      player.destroy();
    } catch (e) {
    }
    let last = "";
    const place = () => {
      if (!box.isConnected || view.name !== "watch" || curVideo.id !== id) {
        clearInterval(t);
        window.paker.hideYouTube();
        return;
      }
      const r = box.getBoundingClientRect(), m = main.getBoundingClientRect();
      const x = Math.max(r.left, m.left, 0), y = Math.max(r.top, m.top, 0), x2 = Math.min(r.right, m.right, innerWidth), y2 = Math.min(r.bottom, m.bottom, innerHeight);
      const free = (px, py) => {
        const e = document.elementFromPoint(px, py);
        return !!e && box.contains(e) || e === box || e === box.parentElement || e === main;
      };
      const on = x2 - x > 200 && y2 - y > 150 && free((x + x2) / 2, (y + y2) / 2) && free(x + 20, y + 20);
      const b = on ? { x, y, width: x2 - x, height: y2 - y } : null, k = JSON.stringify(b);
      if (k !== last) {
        last = k;
        window.paker.showYouTube(id, b);
      }
    };
    const t = setInterval(place, 150);
    place();
  }
  let loop = false, loopT = 0, mStat = {};
  function setLoop(on) {
    loop = on;
    clearInterval(loopT);
    if (on) loopT = setInterval(() => {
      if (!loop || !watching()) {
        clearInterval(loopT);
        return;
      }
      try {
        const d = player.getDuration();
        if (d > 3 && d - player.getCurrentTime() < 0.7) player.seekTo(0, true);
      } catch (e) {
      }
    }, 300);
  }
  function setCc(on) {
    store.set("cc", on);
    try {
      if (on) {
        player.loadModule("captions");
        player.setOption("captions", "track", { languageCode: LANG });
      } else player.setOption("captions", "track", {});
    } catch (e) {
    }
  }
  function paintMob() {
    carPaint();
    if (!$("#mw")) return;
    const c = curVideo;
    $("#mT").textContent = c.title || "";
    $("#mCh").textContent = c.ch || "";
    $("#mVs").textContent = [mStat.views, mStat.date].filter(Boolean).join("  ");
    const av = avatar(c.chId, c.ch);
    $("#mAv").innerHTML = av.replace(/^<a /, "<span ").replace(/<\/a>$/, "</span>");
    const t = $("#mTint"), th = store.get("amb", true) && c.thumb;
    t.style.backgroundImage = th ? `url("${encodeURI(c.thumb)}")` : "";
  }
  function filmSheet(html, cls) {
    const s = openSheet('<i class="grab"></i>' + html);
    s.classList.add("film");
    if (cls) s.classList.add(cls);
    layer.film = true;
    return s;
  }
  const mRow = (id, i, l, v, sw) => `<button type="button" data-r="${id}"${sw ? ` role="switch" aria-checked="${!!v}"` : ""}>${ICO[i] || ""}<span>${l}</span>${sw ? '<i class="sw"></i>' : `<em>${v || ""}</em>${v != null ? ICO.chev : ""}`}</button>`;
  function pickSheet(rows, cur, fn) {
    const s = filmSheet(rows.map(([v, l]) => `<button type="button" data-v="${v}">${v === cur ? ICO.check : "<svg></svg>"}<span>${l}</span></button>`).join(""));
    s.querySelectorAll("[data-v]").forEach((b) => {
      b.onclick = () => closeLayer(() => fn(+b.dataset.v));
    });
  }
  const rateTxt = (r) => new Intl.NumberFormat(LANG, { minimumFractionDigits: 1 }).format(r);
  function openFilmSet(more) {
    const pip = android && window.PakerAndroid.enterPip, left = sleepEnd ? T("{n} min", { n: Math.max(1, Math.ceil((sleepEnd - Date.now()) / 6e4)) }) : T("Wyłączony");
    const s = filmSheet(more ? mRow("loop", "loop", T("Odtwarzanie w pętli"), loop, 1) + mRow("amb", "amb", T("Oświetlenie kinowe"), store.get("amb", true), 1) + mRow("ap", "skipn", T("Autoodtwarzanie następnego z listy"), store.get("ap", true), 1) + mRow("sleep", "sleep", T("Timer snu"), left) + mRow("yt", "ext", T("Otwórz na YouTube")) + (android || desktop ? mRow("br", "ext", T("Otwórz w Brave")) : "") : mRow("rate", "speed", T("Szybkość odtwarzania"), rateTxt(store.get("rate", 1))) + mRow("cc", "cc", T("Napisy"), store.get("cc", false), 1) + (pip ? mRow("pip", "pip", T("Obraz w obrazie")) : "") + (tv ? "" : mRow("ytm", "note", T("Słuchaj w YouTube Music") + ytmNote())) + (canSaver() ? mRow("saver", "sleep", T("Tryb oszczędny") + `<small>${T("Ciemny ekran i mały obraz")}</small>`) : "") + mRow("cast", "cast", T("Prześlij na telewizor")) + mRow("more", "gear", T("Więcej"), ""));
    const act = {
      rate: () => closeLayer(() => pickSheet([0.5, 0.75, 1, 1.25, 1.5, 1.75, 2].map((r) => [r, rateTxt(r)]), store.get("rate", 1), (r) => {
        const e = $("#wRate");
        e.value = String(r);
        e.onchange({ target: e });
      })),
      sleep: () => closeLayer(() => pickSheet([[0, T("Wyłączony")]].concat([15, 30, 60].map((n) => [n, T("{n} min", { n })])), sleepEnd ? -1 : 0, setSleep)),
      more: () => closeLayer(() => openFilmSet(true)),
      pip: () => closeLayer(() => window.PakerAndroid.enterPip()),
      ytm: () => closeLayer(openYtm),
      saver: () => closeLayer(saverOn),
      cast: () => closeLayer(openCast),
      yt: () => closeLayer(() => $("#wYt").click()),
      br: () => closeLayer(() => $("#wBr").click())
    };
    const flip = { cc: setCc, loop: setLoop, amb: (on) => {
      store.set("amb", on);
      paintMob();
    }, ap: (on) => store.set("ap", on) };
    s.querySelectorAll("[data-r]").forEach((b) => {
      const r = b.dataset.r;
      b.onclick = flip[r] ? () => {
        const on = b.getAttribute("aria-checked") !== "true";
        b.setAttribute("aria-checked", String(on));
        flip[r](on);
      } : act[r];
    });
  }
  function underFilm(s) {
    const b = $("#pbox").getBoundingClientRect();
    s.parentNode.classList.add("under");
    s.style.height = Math.max(240, innerHeight - b.bottom) + "px";
  }
  const sheetHead = (t) => `<div class="fh"><h3>${t}</h3><button type="button" class="hib" data-x title="${T("Zamknij")}" aria-label="${T("Zamknij")}">${ICO.close}</button></div>`;
  function openAbout() {
    const c = curVideo, s = filmSheet(sheetHead(T("Opis")) + `<div class="fb"><h2>${esc(c.title || "")}</h2><button type="button" class="chrow" data-ch>${$("#vav").innerHTML.replace(/<a /, "<span ").replace(/<\/a>/, "</span>")}<span><b>${esc(c.ch || "")}</b><small>${esc($("#vsub").textContent)}</small></span></button><p class="mut">${esc($("#vs").textContent)}</p><div>${$("#vd").innerHTML}</div></div>`, "tall");
    underFilm(s);
    s.querySelector("[data-x]").onclick = () => closeLayer();
    s.querySelector("[data-ch]").onclick = () => {
      if (c.chId) closeLayer(() => go("channel", c.chId));
    };
  }
  function openComs() {
    const c = $("#coms"), home = c.parentNode, s = filmSheet(sheetHead(T("Komentarze") + (mStat.com ? ` <small>${mStat.com}</small>` : "")), "tall"), shut = layer.close;
    underFilm(s);
    c.hidden = false;
    s.appendChild(c);
    layer.close = () => {
      c.hidden = true;
      home.appendChild(c);
      shut();
    };
    s.querySelector("[data-x]").onclick = () => closeLayer();
    if (!c.dataset.id) loadComments("");
  }
  function peekComs() {
    return __async(this, null, function* () {
      const el = $("#mCom"), id = curVideo.id;
      if (!el) return;
      el.hidden = true;
      if (!mob || !mStat.com) return;
      let l = [];
      try {
        l = ((yield api("commentThreads", { part: "snippet", videoId: id, order: "relevance", maxResults: 3, textFormat: "plainText" })).items || []).map((x) => x.snippet.topLevelComment.snippet);
      } catch (e) {
        return;
      }
      if (!l.length || !el.isConnected || curVideo.id !== id) return;
      el.innerHTML = `<div class="mch"><b>${T("Komentarze")}</b><span>${mStat.com}</span>${l.length > 1 ? `<i class="dots">${l.map((x, i) => `<u${i ? "" : ' class="on"'}></u>`).join("")}</i>` : ""}</div><div class="mcs">${l.map((x) => `<div class="mc1"><span class="av">${x.authorProfileImageUrl ? `<img src="${esc(x.authorProfileImageUrl)}" alt="" referrerpolicy="no-referrer">` : ""}</span><p>${esc(x.textDisplay)}</p></div>`).join("")}</div>`;
      const b = el.querySelector(".mcs"), d = el.querySelectorAll(".dots u");
      b.onscroll = () => {
        const n = Math.round(b.scrollLeft / b.clientWidth);
        d.forEach((x, i) => x.classList.toggle("on", i === n));
      };
      el.hidden = false;
    });
  }
  function bindMob() {
    mStat = {};
    paintMob();
    $("#mBack").onclick = leaveWatch;
    $("#mMeta").onclick = $("#mT").onclick = openAbout;
    $("#mAv").onclick = () => $("#vch").click();
    $("#mPrev").onclick = playPrev;
    $("#mNext").onclick = playNext;
    $("#mSet").onclick = () => openFilmSet(false);
    $("#mShare").onclick = () => share(curVideo);
    $("#mCast").onclick = openCast;
    $("#mCom").onclick = openComs;
    $("#mCom").onkeydown = (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openComs();
      }
    };
  }
  let popular = null;
  function renderNext() {
    return __async(this, null, function* () {
      const el = $("#next"), id = curVideo.id;
      if (!el) return;
      const i = ctx ? ctx.findIndex((x) => x.id === id) : -1;
      let list = i >= 0 ? ctx.slice(i + 1) : [];
      const show = () => {
        const seen = /* @__PURE__ */ new Set([id]);
        list = full(list).filter((x) => x.kind === "video" && !seen.has(x.id) && seen.add(x.id)).slice(0, 40);
        el.innerHTML = list.map((x, k) => (tv ? TV.card : feedCard)(x, k)).join("");
        bindCards(el, () => list);
        loadAvatars();
        if (!nextOf(id) && list.length) ctx = [slim(curVideo)].concat(list);
      };
      show();
      if (list.length >= 8 || !canApi() || !curVideo.chId) return;
      try {
        const c = yield SRC.channelVideos(curVideo.chId);
        list = list.concat(c);
      } catch (e) {
      }
      try {
        if (list.length < 12) {
          popular = popular || (yield SRC.home(music ? "10" : "").page("")).items;
          list = list.concat(popular);
        }
      } catch (e) {
      }
      if (watching() && curVideo.id === id && $("#next") === el) show();
    });
  }
  function loadComments(tok) {
    return __async(this, null, function* () {
      const c = $("#coms"), id = curVideo.id;
      if (!c) return;
      c.dataset.id = id;
      const old = c.querySelector(".cmore");
      if (old) old.remove();
      c.insertAdjacentHTML("beforeend", '<div class="spin"></div>');
      let html = "", next = "";
      try {
        const j = yield api("commentThreads", { part: "snippet", videoId: id, order: "relevance", maxResults: 20, textFormat: "plainText", pageToken: tok });
        next = j.nextPageToken || "";
        html = (j.items || []).map((x) => {
          const s = x.snippet.topLevelComment.snippet;
          return `<div class="com"><span class="av">${s.authorProfileImageUrl ? `<img src="${esc(s.authorProfileImageUrl)}" alt="" referrerpolicy="no-referrer" loading="lazy">` : ""}</span><div><small>${esc(s.authorDisplayName)} · ${esc(ago(s.publishedAt))}</small><p>${linkify(s.textDisplay)}</p>${s.likeCount ? `<small class="clk">${ICO.like} ${NUM.format(s.likeCount)}</small>` : ""}</div></div>`;
        }).join("");
        if (!html && !tok) html = `<p class="mut">${T("Komentarze są niedostępne.")}</p>`;
      } catch (e) {
        html = `<p class="mut">${T("Komentarze są niedostępne.")}</p>`;
      }
      if ($("#coms") !== c || curVideo.id !== id) return;
      const sp = c.querySelector(".spin");
      if (sp) sp.remove();
      c.insertAdjacentHTML("beforeend", html + (next ? `<button class="btn cmore">${T("Pokaż więcej")}</button>` : ""));
      if (next) c.querySelector(".cmore").onclick = () => loadComments(next);
    });
  }
  function channelInfo() {
    return __async(this, null, function* () {
      if (tv || !$("#vsub") || !curVideo.chId) return;
      const id = curVideo.chId;
      $("#vav").innerHTML = avatar(id, curVideo.ch);
      $("#vsub").textContent = "";
      try {
        const j = yield api("channels", { part: "snippet,statistics", id });
        const c = j.items && j.items[0];
        if (!c || curVideo.chId !== id || !$("#vsub")) return;
        const th = c.snippet.thumbnails || {};
        avs[id] = (th.default || th.medium || {}).url || "";
        $("#vav").innerHTML = avatar(id, curVideo.ch);
        paintMob();
        if (c.statistics && !c.statistics.hiddenSubscriberCount && c.statistics.subscriberCount) $("#vsub").textContent = T("{n} subskrybentów", { n: NUM.format(c.statistics.subscriberCount) });
      } catch (e) {
      }
    });
  }
  function details() {
    return __async(this, null, function* () {
      const id = curVideo.id, knownCh = curVideo.chId;
      $("#vt").textContent = curVideo.title || "";
      $("#vch").textContent = curVideo.ch || "";
      $("#vs").textContent = "";
      $("#vd").textContent = "";
      $("#vd").classList.remove("open");
      paintDesc();
      mStat = {};
      paintMob();
      if ($("#mCom")) $("#mCom").hidden = true;
      if (!canApi()) return;
      try {
        const j = yield api("videos", { part: "snippet,statistics,contentDetails", id, hl: LANG });
        const v = j.items && j.items[0];
        if (!v || curVideo.id !== id) return;
        const s = v.snippet;
        Object.assign(curVideo, { title: s.localized && s.localized.title || s.title, ch: s.channelTitle, chId: s.channelId, thumb: best(s.thumbnails), dur: v.contentDetails ? dur(v.contentDetails.duration) : "" });
        $("#vt").textContent = curVideo.title;
        $("#vch").textContent = s.channelTitle;
        mStat = { views: v.statistics.viewCount ? T("{n} wyświetleń", { n: NUM.format(v.statistics.viewCount) }) : "", date: ago(s.publishedAt), com: +v.statistics.commentCount ? NUM.format(v.statistics.commentCount) : "" };
        if (!tv) {
          paintMob();
          peekComs();
        }
        channelInfo();
        if (!knownCh || !$("#next").children.length) renderNext();
        $("#vs").textContent = (tv ? " · " : "") + [v.statistics.viewCount ? T("{n} wyświetleń", { n: NUM.format(v.statistics.viewCount) }) : "", v.statistics.likeCount ? T("{n} polubień", { n: NUM.format(v.statistics.likeCount) }) : "", DATE.format(new Date(s.publishedAt))].filter(Boolean).join(" · ");
        $("#vd").innerHTML = linkify(s.localized && s.localized.description || s.description || "");
        paintDesc();
        addHistory(curVideo);
      } catch (e) {
      }
    });
  }
  function paintDesc() {
    const d = $("#vd"), b = $("#vdm");
    if (!d || !b) return;
    const open = d.classList.contains("open");
    b.hidden = !d.textContent || !open && d.scrollHeight <= d.clientHeight + 2;
    d.classList.toggle("cut", !b.hidden && !open);
    b.innerHTML = ICO.down + `<span>${T(open ? "Zwiń opis" : "Rozwiń opis")}</span>`;
    b.classList.toggle("up", open);
    b.setAttribute("aria-expanded", String(open));
  }
  function toggleDesc() {
    $("#vd").classList.toggle("open");
    paintDesc();
  }
  function linkify(t) {
    return esc(t).replace(/https?:\/\/[^\s<]+/g, (u) => `<a href="${u}" target="_blank" rel="noopener">${u}</a>`).replace(/\n/g, "<br>");
  }
  function copy(t) {
    return __async(this, null, function* () {
      try {
        yield navigator.clipboard.writeText(t);
        toast(T("Skopiowano"));
        return;
      } catch (e) {
      }
      if (android && window.PakerAndroid.copyText) {
        window.PakerAndroid.copyText(t);
        toast(T("Skopiowano"));
        return;
      }
      toast(t);
    });
  }
  window.tvKey = (k) => {
    if (!watching()) return;
    if (k === "next") {
      playNext();
      return;
    }
    if (k === "prev") {
      playPrev();
      return;
    }
    if (!player || !player.getPlayerState) return;
    if (TV) TV.poke();
    try {
      if (k === "playpause") player.getPlayerState() === 1 ? player.pauseVideo() : player.playVideo();
      else if (k === "play") player.playVideo();
      else if (k === "pause") player.pauseVideo();
      else if (k === "ff") player.seekTo(player.getCurrentTime() + 10, true);
      else if (k === "rew") player.seekTo(Math.max(0, player.getCurrentTime() - 10), true);
    } catch (e) {
    }
  };
  const voice = window.PakerVoice && window.PakerVoice.init({
    T,
    lang: LANG,
    android,
    desktop,
    tv,
    mic: ICO.mic,
    key: (k) => window.tvKey(k),
    playing: () => {
      try {
        return watching() && player.getPlayerState() === 1;
      } catch (e) {
        return false;
      }
    },
    where: () => ({ watch: view.name === "watch", list: view.name !== "watch" && !!main.querySelector(".card") }),
    run(a) {
      if (a.do === "next") playNext();
      else if (a.do === "prev") playPrev();
      else if (a.do === "back") history.back();
      else if (a.do === "home") go("home");
      else if (a.do === "pick") {
        const c = main.querySelectorAll(".card")[a.n - 1];
        if (c) c.click();
        else toast(T("Nic nie znaleziono."));
      } else if (a.do === "search") {
        ROOT.classList.add("vnums");
        runSearch(a.q);
      } else {
        flt = { type: "video", dur: "", when: "" };
        ROOT.classList.add("vnums");
        runSearch(a.q, true);
        let n = 0;
        const w = setInterval(() => {
          if (view.name !== "search" || view.arg !== a.q || ++n > 80) {
            clearInterval(w);
            return;
          }
          const x = !loading && items.find((y) => y.kind === "video");
          if (x) {
            clearInterval(w);
            openItem(x, items);
          }
        }, 250);
      }
    }
  });
  if (voice) {
    ROOT.classList.add("voice");
    document.addEventListener("click", (e) => {
      if (e.target.closest && e.target.closest(".vopen")) {
        e.preventDefault();
        if (layer && ROOT.classList.contains("searching")) closeLayer(voice.open);
        else voice.open();
      }
    });
  }
  document.addEventListener("keydown", (e) => {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || serviceSwitch.contains(e.target)) return;
    const t = e.target, typing = t && /^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName);
    if (e.key === "/" && !typing) {
      e.preventDefault();
      $("#q").focus();
      return;
    }
    if (typing || view.name !== "watch" || !player || !player.getPlayerState) return;
    const k = e.key.toLowerCase();
    try {
      if (k === " " || k === "k") {
        e.preventDefault();
        player.getPlayerState() === 1 ? player.pauseVideo() : player.playVideo();
      } else if (k === "arrowright" || k === "l") {
        e.preventDefault();
        player.seekTo(player.getCurrentTime() + 5, true);
      } else if (k === "arrowleft" || k === "j") {
        e.preventDefault();
        player.seekTo(Math.max(0, player.getCurrentTime() - 5), true);
      } else if (k === "m") {
        if (android || tv) player.isMuted() ? player.unMute() : player.mute();
        else toggleMute();
      } else if ((k === "arrowup" || k === "arrowdown") && !android && !tv) {
        e.preventDefault();
        setVol(vol() + (k === "arrowup" ? 5 : -5));
      } else if (k === "escape" && cinema) setCinema(false);
      else if (k === "f") toggleFull();
      else if (k === "n") playNext();
      else if (k === "p") playPrev();
    } catch (er) {
    }
  });
  function parseLink(s) {
    s = s.trim();
    if (/^[\w-]{11}$/.test(s) && /[A-Z0-9_-]/.test(s) && /[a-z]/.test(s) && !/\s/.test(s)) return null;
    let u;
    try {
      u = new URL(/^https?:/i.test(s) ? s : "https://" + s);
    } catch (e) {
      return null;
    }
    if (!/(^|\.)(youtube\.com|youtu\.be|youtube-nocookie\.com)$/i.test(u.hostname)) return null;
    const list = u.searchParams.get("list");
    let id = u.searchParams.get("v");
    if (!id && /youtu\.be$/i.test(u.hostname)) id = u.pathname.slice(1).split("/")[0];
    if (!id) {
      const m = /^\/(?:shorts|embed|live|v)\/([\w-]{11})/.exec(u.pathname);
      if (m) id = m[1];
    }
    if (!id) {
      const c = /^\/channel\/(UC[\w-]{22})/.exec(u.pathname);
      if (c) return { channel: c[1] };
    }
    if (id && /^[\w-]{11}$/.test(id)) return { id, list };
    if (list) return { playlist: list };
    return null;
  }
  function keepThumb(q, l) {
    const v = (l || []).find((x) => x.id && x.id.videoId && best(x.snippet.thumbnails)) || (l || [])[0];
    if (!v) return;
    const m = store.get("sht", {}), k = window.PakerSuggest.norm(q);
    delete m[k];
    m[k] = best(v.snippet.thumbnails);
    const ks = Object.keys(m);
    for (const x of ks.slice(0, Math.max(0, ks.length - 40))) delete m[x];
    store.set("sht", m);
  }
  function sugItems(text, more, max) {
    const G = window.PakerSuggest, t = String(text || "").trim(), hist = store.get("history", []), th = store.get("sht", {}), all = [], was = /* @__PURE__ */ new Set(), out = [], seen = hist.slice(0, 300).map((x) => [G.norm(x.title + " " + x.ch), x.thumb]);
    const pic = (q) => {
      const k = G.norm(q);
      return th[k] || (seen.find((x) => k && x[1] && x[0].includes(k)) || [])[1] || "";
    };
    store.get("sh", []).forEach((x) => all.push({ x, q: x, ico: ICO.hist }));
    (subsCache || []).concat(hist.map((x) => ({ id: x.chId, title: x.ch, vid: x.thumb }))).forEach((c) => {
      if (c.id && c.title) all.push({ x: c.title, ch: c.id, ico: ICO.user, thumb: c.thumb || "", round: !!c.thumb });
    });
    const near = t.length > 3 ? all.filter((o) => !G.starts(t, o.x) && G.fits(t, o.x)) : [], own = all.filter((o) => G.starts(t, o.x)), typo = (o) => o.q && G.norm(o.q) === G.norm(t);
    const add = (l, n) => l.forEach((o) => {
      const k = (o.ch ? "@" : "") + G.norm(o.x);
      if (out.length < n && !was.has(k) && !(t && typo(o))) {
        was.add(k);
        out.push(o.q ? Object.assign(o, { thumb: pic(o.q) }) : o);
      }
    });
    const yt = (more || []).map((x) => ({ x, q: x, ico: ICO.search }));
    if (t) {
      add(near.filter((o) => o.ch), 2);
      add(own, yt.length ? Math.ceil(max / 2) : max);
      add(yt, max);
      add(near, max);
    } else add(own.filter((o) => o.q), max), add(own, max);
    return out;
  }
  let sugBox = null, sugT = 0;
  function sugHide() {
    clearTimeout(sugT);
    if (sugBox) {
      sugBox.remove();
      sugBox = null;
    }
  }
  function sugShow() {
    if (tv) return;
    if (!sugBox) {
      sugBox = document.createElement("div");
      sugBox.id = "sug";
      sugBox.setAttribute("role", "listbox");
      $("#sf").after(sugBox);
      sugBox.onpointerdown = (e) => {
        if (!mob) e.preventDefault();
      };
      sugBox.onclick = (e) => {
        const b = e.target.closest("button");
        if (!b) return;
        const q = $("#q");
        if (b.dataset.fill) {
          q.value = b.dataset.fill + " ";
          q.focus();
          q.setSelectionRange(q.value.length, q.value.length);
          sugShow();
          return;
        }
        const run = () => {
          sugHide();
          if (b.dataset.ch) go("channel", b.dataset.ch);
          else {
            q.value = b.dataset.q;
            runSearch(b.dataset.q, !!layer0 && keepFlt);
          }
        }, layer0 = layer;
        if (layer) closeLayer(run);
        else run();
      };
    }
    const t = $("#q").value.trim(), paint = (l) => {
      if (!sugBox) return;
      const it = sugItems(t, l, 14);
      sugBox.hidden = !it.length && !mob;
      sugBox.innerHTML = it.map((o) => `<div class="sgr"><button type="button" role="option" ${o.ch ? `data-ch="${esc(o.ch)}"` : `data-q="${esc(o.q)}"`}>${o.ico}<span>${esc(o.x)}</span>${o.thumb ? `<img src="${esc(o.thumb)}" alt="" loading="lazy" referrerpolicy="no-referrer"${o.round ? ' class="ro"' : ""}>` : ""}</button>${o.q ? `<button type="button" class="sgf" tabindex="-1" data-fill="${esc(o.q)}" title="${esc(T("Wstaw do pola"))}" aria-label="${esc(T("Wstaw do pola"))}: ${esc(o.q)}"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 18 7 7M7 16V7h9"/></svg></button>` : ""}</div>`).join("");
    };
    paint([]);
    clearTimeout(sugT);
    if (t.length > 1 && !/^https?:/i.test(t)) sugT = setTimeout(() => __async(null, null, function* () {
      const l = yield suggest.list(t, () => !!sugBox && $("#q").value.trim() === t);
      if (sugBox && $("#q").value.trim() === t && l.length) paint(l);
    }), 250);
  }
  $("#q").addEventListener("input", sugShow);
  $("#q").addEventListener("focus", sugShow);
  $("#q").addEventListener("blur", () => {
    if (!mob) setTimeout(() => {
      if (sugBox && !sugBox.contains(document.activeElement) && document.activeElement !== $("#q")) sugHide();
    }, 120);
  });
  $("#sf").parentElement.addEventListener("keydown", (e) => {
    if (!sugBox || !/^(ArrowDown|ArrowUp|Escape)$/.test(e.key)) return;
    if (e.key === "Escape") {
      if (!layer) {
        sugHide();
        e.preventDefault();
      }
      return;
    }
    const l = [$("#q"), ...sugBox.querySelectorAll(".sgr>button:first-child")], i = l.indexOf(document.activeElement);
    if (i < 0) return;
    e.preventDefault();
    l[Math.max(0, Math.min(l.length - 1, i + (e.key === "ArrowDown" ? 1 : -1)))].focus();
  });
  function addSearch(q) {
    const l = store.get("sh", []).filter((x) => x !== q);
    l.unshift(q);
    store.set("sh", l.slice(0, 15));
  }
  $("#sf").onsubmit = (e) => {
    e.preventDefault();
    const q = $("#q").value.trim();
    if (!q) return;
    if (layer) {
      const keep = keepFlt;
      closeLayer(() => runSearch(q, keep));
      return;
    }
    runSearch(q);
  };
  function runSearch(q, keep) {
    sugHide();
    $("#q").blur();
    const l = parseLink(q);
    if (l && l.id) {
      go("watch", { id: l.id, list: l.list });
      $("#q").value = "";
      return;
    }
    if (l && l.playlist) {
      go("playlist", l.playlist);
      return;
    }
    if (l && l.channel) {
      go("channel", l.channel);
      return;
    }
    if (!keep) flt = { type: "", dur: "", when: "" };
    addSearch(q);
    go("search", q);
  }
  function firstRun() {
    if (!(desktop || android) || store.get("welcomed", false)) return;
    const ov = document.createElement("div");
    ov.className = "first";
    ov.innerHTML = `<div class="fbox"><img src="anim.webp" alt="" class="fanim"><h2>${esc(NAME)}</h2><small>${T("YouTube i inne serwisy w jednym miejscu")}</small>
      <div class="flang" hidden>${Object.keys(I.NAMES).map((c) => `<button data-l="${c}" class="${c === LANG ? "on" : ""}">${I.NAMES[c]}</button>`).join("")}</div>
      <button class="btn pri" id="fGo" hidden>${T("Dalej")}</button></div>`;
    document.body.appendChild(ov);
    let pick = LANG;
    setTimeout(() => {
      ov.querySelector(".flang").hidden = false;
      $("#fGo").hidden = false;
    }, 1600);
    ov.querySelectorAll(".flang button").forEach((b) => {
      b.onclick = () => {
        pick = b.dataset.l;
        ov.querySelectorAll(".flang button").forEach((x) => x.classList.toggle("on", x === b));
      };
    });
    $("#fGo").onclick = () => {
      store.set("welcomed", true);
      try {
        localStorage.setItem("paker-lang", pick);
      } catch (e) {
      }
      if (pick !== LANG) location.reload();
      else ov.remove();
    };
  }
  if (tv) TV = window.PakerVideoTv({
    $,
    esc,
    T,
    ICO,
    store,
    clock,
    LANG,
    NAME,
    music,
    musicFiles: android && !!window.PakerAndroid.musicFiles,
    openMusicFiles: () => nativeCall("openMusicFiles"),
    toast,
    go,
    signedIn,
    signIn,
    signOut,
    openSettings,
    bindCards,
    fetchMore,
    playNext,
    posOf,
    renderNext,
    canFy,
    suggest,
    sugItems,
    exact,
    voice,
    ago,
    day: (d) => DATE.format(d),
    num: (n) => NUM.format(n),
    search: runSearch,
    localVideos: deviceVideos,
    openLocal: () => nativeCall("openLocal"),
    view: () => view,
    src: () => src || {},
    items: () => items,
    key: () => curKey,
    more: () => !!nextTok && !loading,
    busy: () => loading,
    chInfo: () => chInfo,
    profile: () => profile,
    player: () => player,
    video: () => curVideo,
    subs: () => subsCache || [],
    prev: () => {
      const i = ctx ? ctx.findIndex((x) => x.id === curVideo.id) : -1;
      return i > 0 ? ctx[i - 1] : null;
    },
    playItem: (x) => openItem(x, ctx)
  });
  firstRun();
  renderAccount();
  if (desktop && window.paker.onAuth) window.paker.onAuth((q) => setTimeout(() => takeAuth(q), 0));
  const st = history.state;
  if (signedIn()) loadProfile().then(renderAccount);
  const qv = new URLSearchParams(location.search), qid = qv.get("v");
  if (qid && /^[\w-]{11}$/.test(qid)) go("watch", { id: qid, list: qv.get("list") || null }, true);
  else if (st && st.v) go(st.v, st.a, true);
  else if (tv) {
    try {
      history.replaceState({ root: 1 }, "");
    } catch (e) {
    }
    go("home");
  } else go(signedIn() ? "subs" : "home", null, true);
  if (navigator.serviceWorker && (location.protocol === "https:" || window.PakerSwTest)) setTimeout(() => navigator.serviceWorker.register("sw.js").catch(() => {
  }), window.PakerSwTest ? 0 : 5e3);
})();
