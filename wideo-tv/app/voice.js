(function(root) {
  const TAG = { en: "en-US", pt: "pt-PT", cs: "cs-CZ", uk: "uk-UA", zh: "zh-CN" };
  const W = {
    pl: { n: "następny|następna|następne|następny film|następna piosenka|kolejny|kolejna|dalej", p: "poprzedni|poprzednia|poprzedni film|poprzednia piosenka", s: "pauza|stop|zatrzymaj|wstrzymaj", g: "graj|graj dalej|wznów|odtwarzaj", b: "wróć|wstecz", h: "strona główna|główna", v: "włącz|puść|zagraj|odtwórz|wybierz|otwórz", f: "szukaj|wyszukaj|znajdź|poszukaj", num: "numer|film|utwór" },
    en: { n: "next|next video|next song|skip", p: "previous|previous video|previous song", s: "pause|stop", g: "play|resume|continue", b: "back|go back", h: "home", v: "play|open|select|choose", f: "search for|search|find|look for", num: "number|video|song" },
    de: { n: "nächstes|nächster|weiter|nächstes video", p: "vorheriges|zurückspringen|voriges|vorheriges video", s: "pause|stopp|anhalten", g: "weiterspielen|abspielen|fortsetzen", b: "zurück", h: "startseite", v: "spiele|spiel|öffne|wähle", f: "suche nach|suche|finde", num: "nummer|video" },
    fr: { n: "suivant|suivante|vidéo suivante", p: "précédent|précédente|vidéo précédente", s: "pause|stop|arrête", g: "lecture|reprendre|continue", b: "retour", h: "accueil", v: "joue|mets|lance|ouvre|choisis", f: "cherche|recherche|trouve", num: "numéro|le numéro|vidéo" },
    es: { n: "siguiente|siguiente vídeo", p: "anterior|vídeo anterior", s: "pausa|para|detener", g: "reproducir|continuar|reanudar", b: "atrás|volver", h: "inicio", v: "pon|reproduce|abre|elige", f: "busca|buscar", num: "número|vídeo|el número" },
    it: { n: "successivo|prossimo|avanti", p: "precedente", s: "pausa|stop|ferma", g: "riproduci|riprendi|continua", b: "indietro|torna indietro", h: "home|pagina iniziale", v: "metti|riproduci|apri|scegli", f: "cerca|trova", num: "numero|il numero|video" },
    pt: { n: "seguinte|próximo|próxima", p: "anterior", s: "pausa|parar|pare", g: "reproduzir|continuar", b: "voltar|atrás", h: "início", v: "toca|põe|reproduz|abre|escolhe", f: "procura|pesquisa|procurar", num: "número|vídeo" },
    nl: { n: "volgende|volgende video", p: "vorige|vorige video", s: "pauze|stop", g: "afspelen|doorgaan|verder", b: "terug", h: "startpagina|home", v: "speel|open|kies", f: "zoek naar|zoek|vind", num: "nummer|video" },
    cs: { n: "další|další video|následující", p: "předchozí|předchozí video", s: "pauza|stop|zastav", g: "pokračuj|přehrát|hraj", b: "zpět", h: "domů|hlavní stránka", v: "pusť|přehraj|zapni|otevři|vyber", f: "hledej|vyhledej|najdi", num: "číslo|video" },
    sk: { n: "ďalší|ďalšie|ďalšie video|nasledujúce", p: "predchádzajúci|predchádzajúce|predchádzajúce video", s: "pauza|stop|zastav", g: "pokračuj|prehrať|hraj", b: "späť", h: "domov|hlavná stránka", v: "pusti|prehraj|zapni|otvor|vyber", f: "hľadaj|vyhľadaj|nájdi", num: "číslo|video" },
    uk: { n: "наступний|наступна|наступне|далі", p: "попередній|попередня|попереднє", s: "пауза|стоп|зупини", g: "грай|продовжуй|відтворити", b: "назад", h: "головна", v: "увімкни|ввімкни|включи|відкрий|вибери", f: "шукай|знайди|пошук", num: "номер|відео" },
    ru: { n: "следующий|следующая|следующее|дальше", p: "предыдущий|предыдущая|предыдущее", s: "пауза|стоп|останови", g: "играй|продолжай|воспроизвести", b: "назад", h: "главная", v: "включи|открой|выбери|поставь", f: "ищи|найди|поиск", num: "номер|видео" },
    tr: { n: "sonraki|sonraki video|ileri", p: "önceki|önceki video", s: "duraklat|durdur|dur", g: "oynat|devam et|devam", b: "geri", h: "ana sayfa", v: "aç|çal|oynat|seç", f: "ara|bul", num: "numara|video" },
    zh: { n: "下一个|下一首", p: "上一个|上一首", s: "暂停|停止", g: "播放|继续", b: "返回", h: "主页|首页", v: "播放|打开|选择", f: "搜索|查找", num: "第|号码" }
  };
  const ORD = { pl: ["pierwsz|jeden", "drug|dwa", "trzec|trzy", "czwart|cztery", "piąt|pięć", "szóst|sześć", "siódm|siedem", "ósm|osiem", "dziewiąt|dziewięć", "dziesiąt|dziesięć"], en: ["first|one", "second|two", "third|three", "fourth|four", "fifth|five", "sixth|six", "seventh|seven", "eighth|eight", "ninth|nine", "tenth|ten"] };
  const clean = (t) => String(t || "").toLowerCase().replace(/[.,!?;:„”"“…。，！？]/g, " ").replace(/\s+/g, " ").trim();
  const head = (t, l) => {
    for (const w of l.split("|").sort((a, b) => b.length - a.length)) {
      if (t === w) return "";
      if (t.startsWith(w + " ")) return t.slice(w.length + 1);
      if (/^[\u4e00-\u9fff]+$/.test(w) && t.startsWith(w)) return t.slice(w.length).trim();
    }
    return null;
  };
  function number(t, lang) {
    const w = W[lang] || W.en;
    let s = head(t, w.num);
    if (s === null || s === "") s = t;
    const m = s.match(/^(\d{1,2})(?:\s?(?:\.|st|nd|rd|th|个|首))?$/);
    if (m) return +m[1];
    const o = ORD[lang];
    if (!o) return 0;
    s = s.replace(/ (film|utwór|piosenka|piosenkę|wynik|video|song|one)$/, "");
    if (s.includes(" ")) return 0;
    return o.findIndex((x) => {
      const [a, b] = x.split("|");
      return s === b || (lang === "pl" ? s.startsWith(a) && s.length - a.length <= 3 : s === a);
    }) + 1;
  }
  function parse(said, lang, where) {
    const t = clean(said), w = W[lang] || W.en, whole = (x) => w[x].split("|").includes(t);
    if (!t) return null;
    const raw = String(said).replace(/[.!?。！？]+$/, "").trim(), tail = (rest) => raw.slice(raw.length - rest.length).trim() || rest;
    if (where.watch) {
      if (whole("n")) return { do: "next" };
      if (whole("p")) return { do: "prev" };
      if (whole("s")) return { do: "pause" };
      if (whole("g")) return { do: "play" };
    }
    if (whole("b")) return { do: "back" };
    if (whole("h")) return { do: "home" };
    const v = head(t, w.v);
    if (where.list) {
      const n = number(v || t, lang);
      if (n) return { do: "pick", n };
    }
    if (v) {
      if (where.watch && w.n.split("|").includes(v)) return { do: "next" };
      if (where.watch && w.p.split("|").includes(v)) return { do: "prev" };
      return { do: "first", q: tail(v) };
    }
    const f = head(t, w.f);
    return { do: "search", q: f ? tail(f) : raw };
  }
  function init(o) {
    const T = o.T, Web = root.SpeechRecognition || root.webkitSpeechRecognition, native = o.android && typeof root.PakerAndroid.voice === "function";
    const ok = native || !o.android && !o.desktop && !o.tv && !!Web;
    if (!ok) return null;
    let box = null, rec = null, resume = false, heard = "", timer = 0;
    const say = (t, c) => {
      if (!box) return;
      const p = box.querySelector("p");
      p.textContent = t;
      p.className = c || "";
    };
    function close(cancel) {
      clearTimeout(timer);
      if (!box) return;
      box.remove();
      box = null;
      document.removeEventListener("keydown", esc, true);
      if (native) {
        if (cancel) root.PakerAndroid.voice("stop", "");
      } else if (rec) {
        const r = rec;
        rec = null;
        r.onend = r.onerror = r.onresult = null;
        try {
          r.abort();
        } catch (e) {
        }
      }
      if (resume) {
        resume = false;
        o.key("play");
      }
    }
    const esc = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        close(true);
      }
    };
    function fail(kind) {
      say(T(kind === "permission" ? "Zezwól na mikrofon w ustawieniach aplikacji." : kind === "none" ? "To urządzenie nie ma rozpoznawania mowy." : kind === "network" ? "Rozpoznawanie mowy wymaga internetu." : "Nie udało się rozpoznać mowy. Spróbuj ponownie."), "err");
      if (box) {
        box.classList.remove("on");
        clearTimeout(timer);
        timer = setTimeout(() => close(), 5e3);
      }
    }
    function done(text) {
      const a = parse(text, o.lang, o.where());
      if (!a) {
        fail();
        return;
      }
      resume = false;
      close();
      if (a.do === "play") o.key("play");
      else if (a.do !== "pause") o.run(a);
    }
    function listen() {
      heard = "";
      box.classList.add("on");
      say(T("Słucham…"));
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (heard) done(heard);
        else fail();
      }, 2e4);
      if (native) {
        root.PakerAndroid.voice("start", TAG[o.lang] || o.lang + "-" + o.lang.toUpperCase());
        return;
      }
      const r = rec = new Web();
      r.lang = TAG[o.lang] || o.lang + "-" + o.lang.toUpperCase();
      r.interimResults = true;
      r.maxAlternatives = 1;
      r.onresult = (e) => {
        let t = "";
        for (const x of e.results) t += x[0].transcript;
        got(t, e.results[e.results.length - 1].isFinal);
      };
      r.onerror = (e) => {
        rec = null;
        fail({ "not-allowed": "permission", "service-not-allowed": "permission", network: "network", "audio-capture": "permission" }[e.error] || "");
      };
      r.onend = () => {
        if (rec !== r) return;
        rec = null;
        if (heard) done(heard);
        else fail();
      };
      try {
        r.start();
      } catch (e) {
        fail();
      }
    }
    function got(t, final) {
      if (!box) return;
      heard = t;
      if (final) {
        rec = null;
        done(t);
      } else say(t, "txt");
    }
    function open() {
      if (box) {
        close(true);
        return;
      }
      if (o.playing()) {
        resume = true;
        o.key("pause");
      }
      box = document.createElement("div");
      box.className = "vbox";
      box.setAttribute("role", "dialog");
      box.setAttribute("aria-modal", "true");
      box.setAttribute("aria-label", T("Szukaj głosem"));
      box.innerHTML = '<div><button type="button" class="vm">' + o.mic + '</button><p aria-live="polite"></p><small></small><button type="button" class="btn vx"></button></div>';
      box.querySelector("small").textContent = T("Powiedz tytuł, „włącz” i tytuł albo numer filmu z listy.");
      box.querySelector(".vx").textContent = T("Anuluj");
      box.querySelector(".vx").onclick = () => close(true);
      box.onclick = (e) => {
        if (e.target === box) close(true);
      };
      box.querySelector(".vm").onclick = () => {
        if (!box.classList.contains("on")) listen();
      };
      document.body.appendChild(box);
      document.addEventListener("keydown", esc, true);
      listen();
    }
    root.pakerSpeech = (m) => {
      if (!box || !m) return;
      if (m.partial) got(String(m.partial), false);
      else if (m.final) got(String(m.final), true);
      else if (m.err) {
        if (heard && m.err !== "permission") done(heard);
        else fail(m.err);
      }
    };
    return { open, close: () => {
      if (!box) return false;
      close(true);
      return true;
    } };
  }
  const api = { parse, init };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.PakerVoice = api;
})(typeof self !== "undefined" ? self : this);
