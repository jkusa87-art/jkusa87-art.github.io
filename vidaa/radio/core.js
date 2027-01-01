(function(root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.PakerRadio = factory();
})(typeof self !== "undefined" ? self : this, function() {
  "use strict";
  const SERVERS = ["all.api.radio-browser.info", "de1.api.radio-browser.info", "de2.api.radio-browser.info", "fi1.api.radio-browser.info"];
  const LANG_CC = { pl: "PL", en: "US", de: "DE", fr: "FR", es: "ES", it: "IT", pt: "PT", nl: "NL", cs: "CZ", sk: "SK", uk: "UA", ru: "RU", tr: "TR", zh: "CN" };
  function defaultCountry(langs, lang) {
    for (const t of [].concat(langs || [])) {
      const m = /^[a-z]{2,3}[-_]([A-Za-z]{2})$/.exec(String(t));
      if (m) return m[1].toUpperCase();
    }
    return LANG_CC[lang] || "US";
  }
  const httpEnabled = (desktop, android, saved) => (desktop || android) && saved !== false;
  const clean = (s) => String(s == null ? "" : s).replace(/\s+/g, " ").trim();
  function streamUrl(value, allowHttp = false) {
    if (typeof value !== "string" || value.length > 8192 || /[\s\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069\\]/u.test(value)) return null;
    if (!/^https?:\/\//i.test(value)) return null;
    try {
      const u = new URL(value);
      if (!u.hostname || u.username || u.password || u.hash || u.protocol !== "https:" && !(allowHttp && u.protocol === "http:")) return null;
      const h = u.hostname.toLowerCase().replace(/\.$/, "");
      if (h === "localhost" || h.endsWith(".localhost") || h === "0.0.0.0" || h.startsWith("127.") || h.startsWith("169.254.") || h === "[::]" || h === "[::1]" || h.startsWith("[::ffff:") || /^\[fe[89ab]/.test(h) || h.startsWith("[ff")) return null;
      return u.href;
    } catch (e) {
      return null;
    }
  }
  function station(s) {
    if (!s || !s.stationuuid) return null;
    const url = streamUrl(clean(s.url_resolved) || clean(s.url), true);
    if (!url) return null;
    const tags = clean(s.tags).split(",").map(clean).filter(Boolean);
    return {
      id: s.stationuuid,
      name: clean(s.name) || "—",
      url,
      logo: /^https?:\/\//i.test(clean(s.favicon)) ? clean(s.favicon) : "",
      home: /^https?:\/\//i.test(clean(s.homepage)) ? clean(s.homepage) : "",
      cc: clean(s.countrycode).toUpperCase(),
      country: clean(s.country),
      state: clean(s.state),
      tags: tags.slice(0, 6),
      codec: clean(s.codec).toUpperCase(),
      br: +s.bitrate || 0,
      clicks: +s.clickcount || 0,
      lat: +s.geo_lat || 0,
      lng: +s.geo_long || 0,
      hls: String(s.hls) === "1" || s.hls === true || /\.m3u8(\?|$)/i.test(url),
      ok: s.lastcheckok === void 0 ? true : String(s.lastcheckok) === "1" || s.lastcheckok === true
    };
  }
  function stations(list) {
    const seen = /* @__PURE__ */ new Set(), out = [];
    for (const raw of list || []) {
      const s = station(raw);
      if (!s) continue;
      const k = s.name.toLowerCase() + "|" + s.url.replace(/^https?:\/\//i, "").replace(/\/+$/, "").toLowerCase();
      if (seen.has(k)) continue;
      seen.add(k);
      out.push(s);
    }
    return out;
  }
  const isHttps = (s) => /^https:\/\//i.test(s.url);
  function query(o) {
    const p = new URLSearchParams();
    p.set("hidebroken", "true");
    p.set("order", o.order || "clickcount");
    p.set("reverse", "true");
    p.set("limit", String(o.limit || 300));
    if (o.offset) p.set("offset", String(o.offset));
    if (o.cc) p.set("countrycode", o.cc);
    if (o.tag) {
      p.set("tag", o.tag);
      if (!o.loose) p.set("tagExact", "true");
    }
    if (o.name) p.set("name", o.name);
    if (o.state) p.set("state", o.state);
    if (o.lang) {
      p.set("language", o.lang);
      p.set("languageExact", "true");
    }
    if (o.br) p.set("bitrateMin", String(o.br));
    if (o.https) p.set("is_https", "true");
    if (o.geo) {
      p.set("has_geo_info", "true");
      p.set("geo_lat", String(o.geo.lat));
      p.set("geo_long", String(o.geo.lng));
      p.set("geo_distance", String(Math.round(o.geo.m)));
    }
    return "/json/stations/search?" + p.toString();
  }
  function spellings(q) {
    const t = clean(q);
    return [.../* @__PURE__ */ new Set([t, t.replace(/ /g, ""), t.replace(/^radio(?=\S{3})/i, "radio ")])].filter(Boolean);
  }
  function spoken(t) {
    return clean(t).replace(/[.,!?。！？…]+$/, "").replace(/^(proszę |please )?(włącz|puść|zagraj|odtwórz|szukaj|wyszukaj|znajdź|otwórz|play|turn on|search for|search|find|open|spiele|spiel|suche|starte|mets|joue|cherche|pon|reproduce|busca|metti|riproduci|cerca|toca|procura|speel|zoek|zapni|pusť|přehraj|najdi|zahraj|увімкни|знайди|включи|найди|播放|搜索|打开)\s*(?=\S{2})/i, (m, a, b, i, s) => /\s$/.test(m) || /[\u4e00-\u9fff]$/.test(m) ? "" : m).trim();
  }
  const REGIONS = { PL: [
    "Dolnośląskie;Dolno,Lower Silesia;Wroc,Legnic,Wałbrzych;dolnoslask,wroclaw,legnic,walbrzych,jelenia gora,lubin",
    "Kujawsko-pomorskie;Kujawsk,Kuyavi;Bydgoszcz,Toru;kujaw,kuyavi,bydgoszcz,torun,wloclaw,grudziadz,inowroclaw",
    "Lubelskie;Lubelsk,Lublin;Lublin,Zamo;lublin,lubelsk,zamosc,biala podlaska,pulawy",
    "Lubuskie;Lubusk,Lubusz;Zielona G,Gorz;lubusk,lubusz,zielona gora,gorzow",
    "Łódzkie;dzkie,Lodz;dź,Piotrk;lodz,piotrkow,belchatow,skierniewic,kutno",
    "Małopolskie;opolskie,Lesser Poland;Krak,Tarnów,Małopolska;malopolsk,lesser poland,krakow,tarnow ,zakopan,podhal,nowy sacz",
    "Mazowieckie;Mazow,Masovi;Warszaw,Radom,Mazowsze;mazow,masovi,warszaw,warsaw,radom ,plock,siedlc,ciechanow,ostrolek",
    "Opolskie;Opolsk,Opole;Opole,Nysa;opole,opolsk,nysa,kedzierzyn",
    "Podkarpackie;Podkarp,Subcarpath;Rzesz,Przemy;podkarpac,subcarpath,rzeszow,przemysl ,krosno",
    "Podlaskie;Podlask,Podlachi;Białystok,Suwa;podlask,podlachi,bialystok,suwal,lomza",
    "Pomorskie;Pomorsk,Pomerani;Gda,Trójmiasto,Pomorze;pomorsk,pomorze,pomerani,gdansk,gdynia,sopot,trojmiast,slupsk",
    "Śląskie;ląskie,Silesi;Śląsk,Katowic,Częstochow;slask,silesi,katowic,gliwic,czestochow,bielsk,sosnow,rybnik,zabrz,piekary,tarnowskie",
    "Świętokrzyskie;krzyskie,Holy Cross;Kielc,Ostrowiec;swietokrzysk,holy cross,kielc,ostrowiec",
    "Warmińsko-mazurskie;Warmi,Masuri;Olsztyn,Elbl;warmi,masuri,mazursk,mazury,olsztyn,elblag",
    "Wielkopolskie;Wielkopol,Greater Poland;Pozna,Kalisz,Wielkopolska;wielkopolsk,greater poland,poznan,kalisz,konin,leszno,gniezno",
    "Zachodniopomorskie;Zachodnio,West Pomerani;Szczecin,Koszalin;zachodniopomorsk,szczecin,koszalin,kolobrzeg"
  ].map((l) => {
    const [key, st, nm, w] = l.split(";");
    return { key, states: st.split(","), names: nm.split(","), mine: w.split(",") };
  }) };
  for (const r of REGIONS.PL) r.others = [].concat(...REGIONS.PL.filter((x) => x !== r).map((x) => x.mine));
  const fold = (s) => " " + clean(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ł/gi, "l").toLowerCase().replace(/[^0-9A-Za-z\xAA\xB2\xB3\xB5\xB9\xBA\xBC-\xBE\xC0-\xD6\xD8-\xF6\xF8-\u02C1\u02C6-\u02D1\u02E0-\u02E4\u02EC\u02EE\u0370-\u0374\u0376\u0377\u037A-\u037D\u037F\u0386\u0388-\u038A\u038C\u038E-\u03A1\u03A3-\u03F5\u03F7-\u0481\u048A-\u052F\u0531-\u0556\u0558\u0559\u0560-\u0588\u058B\u058C\u05D0-\u05EA\u05EF-\u05F2\u0620-\u064A\u0660-\u0669\u066E\u066F\u0671-\u06D3\u06D5\u06E5\u06E6\u06EE-\u06FC\u06FF\u0710\u0712-\u072F\u074D-\u07A5\u07B1\u07C0-\u07EA\u07F4\u07F5\u07FA\u0800-\u0815\u081A\u0824\u0828\u0840-\u0858\u0860-\u086A\u0870-\u0887\u0889-\u088F\u08A0-\u08C9\u0904-\u0939\u093D\u0950\u0958-\u0961\u0966-\u096F\u0971-\u0980\u0985-\u098C\u098F\u0990\u0993-\u09A8\u09AA-\u09B0\u09B2\u09B6-\u09B9\u09BD\u09CE\u09DC\u09DD\u09DF-\u09E1\u09E6-\u09F1\u09F4-\u09F9\u09FC\u0A05-\u0A0A\u0A0F\u0A10\u0A13-\u0A28\u0A2A-\u0A30\u0A32\u0A33\u0A35\u0A36\u0A38\u0A39\u0A59-\u0A5C\u0A5E\u0A66-\u0A6F\u0A72-\u0A74\u0A85-\u0A8D\u0A8F-\u0A91\u0A93-\u0AA8\u0AAA-\u0AB0\u0AB2\u0AB3\u0AB5-\u0AB9\u0ABD\u0AD0\u0AE0\u0AE1\u0AE6-\u0AEF\u0AF9\u0B05-\u0B0C\u0B0F\u0B10\u0B13-\u0B28\u0B2A-\u0B30\u0B32\u0B33\u0B35-\u0B39\u0B3D\u0B5C\u0B5D\u0B5F-\u0B61\u0B66-\u0B6F\u0B71-\u0B77\u0B83\u0B85-\u0B8A\u0B8E-\u0B90\u0B92-\u0B95\u0B99\u0B9A\u0B9C\u0B9E\u0B9F\u0BA3\u0BA4\u0BA8-\u0BAA\u0BAE-\u0BB9\u0BD0\u0BE6-\u0BF2\u0C05-\u0C0C\u0C0E-\u0C10\u0C12-\u0C28\u0C2A-\u0C39\u0C3D\u0C58-\u0C5A\u0C5C\u0C5D\u0C60\u0C61\u0C66-\u0C6F\u0C78-\u0C7E\u0C80\u0C85-\u0C8C\u0C8E-\u0C90\u0C92-\u0CA8\u0CAA-\u0CB3\u0CB5-\u0CB9\u0CBD\u0CDC-\u0CDE\u0CE0\u0CE1\u0CE6-\u0CEF\u0CF1\u0CF2\u0D04-\u0D0C\u0D0E-\u0D10\u0D12-\u0D3A\u0D3D\u0D4E\u0D54-\u0D56\u0D58-\u0D61\u0D66-\u0D78\u0D7A-\u0D7F\u0D85-\u0D96\u0D9A-\u0DB1\u0DB3-\u0DBB\u0DBD\u0DC0-\u0DC6\u0DE6-\u0DEF\u0E01-\u0E30\u0E32\u0E33\u0E40-\u0E46\u0E50-\u0E59\u0E81\u0E82\u0E84\u0E86-\u0E8A\u0E8C-\u0EA3\u0EA5\u0EA7-\u0EB0\u0EB2\u0EB3\u0EBD\u0EC0-\u0EC4\u0EC6\u0ED0-\u0ED9\u0EDC-\u0EDF\u0F00\u0F20-\u0F33\u0F40-\u0F47\u0F49-\u0F6C\u0F88-\u0F8C\u1000-\u102A\u103F-\u1049\u1050-\u1055\u105A-\u105D\u1061\u1065\u1066\u106E-\u1070\u1075-\u1081\u108E\u1090-\u1099\u10A0-\u10C5\u10C7\u10CD\u10D0-\u10FA\u10FC-\u1248\u124A-\u124D\u1250-\u1256\u1258\u125A-\u125D\u1260-\u1288\u128A-\u128D\u1290-\u12B0\u12B2-\u12B5\u12B8-\u12BE\u12C0\u12C2-\u12C5\u12C8-\u12D6\u12D8-\u1310\u1312-\u1315\u1318-\u135A\u1369-\u137C\u1380-\u138F\u13A0-\u13F5\u13F8-\u13FD\u1401-\u166C\u166F-\u167F\u1681-\u169A\u16A0-\u16EA\u16EE-\u16F8\u1700-\u1711\u171F-\u1731\u1740-\u1751\u1760-\u176C\u176E-\u1770\u1780-\u17B3\u17D7\u17DC\u17E0-\u17E9\u17F0-\u17F9\u1810-\u1819\u1820-\u1878\u1880-\u1884\u1887-\u18A8\u18AA\u18B0-\u18F5\u1900-\u191E\u1946-\u196D\u1970-\u1974\u1980-\u19AB\u19B0-\u19C9\u19D0-\u19DA\u1A00-\u1A16\u1A20-\u1A54\u1A80-\u1A89\u1A90-\u1A99\u1AA7\u1B05-\u1B33\u1B45-\u1B4C\u1B50-\u1B59\u1B83-\u1BA0\u1BAE-\u1BE5\u1C00-\u1C23\u1C40-\u1C49\u1C4D-\u1C7D\u1C80-\u1C8A\u1C90-\u1CBA\u1CBD-\u1CBF\u1CE9-\u1CEC\u1CEE-\u1CF3\u1CF5\u1CF6\u1CFA\u1D00-\u1DBF\u1E00-\u1F15\u1F18-\u1F1D\u1F20-\u1F45\u1F48-\u1F4D\u1F50-\u1F57\u1F59\u1F5B\u1F5D\u1F5F-\u1F7D\u1F80-\u1FB4\u1FB6-\u1FBC\u1FBE\u1FC2-\u1FC4\u1FC6-\u1FCC\u1FD0-\u1FD3\u1FD6-\u1FDB\u1FE0-\u1FEC\u1FF2-\u1FF4\u1FF6-\u1FFC\u2070\u2071\u2074-\u2079\u207F-\u2089\u208F-\u209F\u2102\u2107\u210A-\u2113\u2115\u2119-\u211D\u2124\u2126\u2128\u212A-\u212D\u212F-\u2139\u213C-\u213F\u2145-\u2149\u214E\u2150-\u2189\u2460-\u249B\u24EA-\u24FF\u2776-\u2793\u2C00-\u2CE4\u2CEB-\u2CEE\u2CF2\u2CF3\u2CFD\u2D00-\u2D25\u2D27\u2D2D\u2D30-\u2D67\u2D6F\u2D80-\u2D96\u2DA0-\u2DA6\u2DA8-\u2DAE\u2DB0-\u2DB6\u2DB8-\u2DBE\u2DC0-\u2DC6\u2DC8-\u2DCE\u2DD0-\u2DD6\u2DD8-\u2DDE\u2E2F\u3005-\u3007\u3021-\u3029\u3031-\u3035\u3038-\u303C\u3041-\u3096\u309D-\u309F\u30A1-\u30FA\u30FC-\u30FF\u3105-\u312F\u3131-\u318E\u3192-\u3195\u31A0-\u31BF\u31F0-\u31FF\u3220-\u3229\u3248-\u324F\u3251-\u325F\u3280-\u3289\u32B1-\u32BF\u3400-\u4DBF\u4E00-\uA48C\uA4D0-\uA4FD\uA500-\uA60C\uA610-\uA62B\uA640-\uA66E\uA67F-\uA69D\uA6A0-\uA6EF\uA717-\uA71F\uA722-\uA788\uA78B-\uA7DD\uA7E2\uA7F1-\uA801\uA803-\uA805\uA807-\uA80A\uA80C-\uA822\uA830-\uA835\uA840-\uA873\uA882-\uA8B3\uA8D0-\uA8D9\uA8F2-\uA8F7\uA8FB\uA8FD\uA8FE\uA900-\uA925\uA930-\uA946\uA960-\uA97C\uA984-\uA9B2\uA9CF-\uA9D9\uA9E0-\uA9E4\uA9E6-\uA9FE\uAA00-\uAA28\uAA40-\uAA42\uAA44-\uAA4B\uAA50-\uAA59\uAA60-\uAA76\uAA7A\uAA7E-\uAAAF\uAAB1\uAAB5\uAAB6\uAAB9-\uAABD\uAAC0\uAAC2\uAADB-\uAADD\uAAE0-\uAAEA\uAAF2-\uAAF4\uAB01-\uAB06\uAB09-\uAB0E\uAB11-\uAB16\uAB20-\uAB26\uAB28-\uAB2E\uAB30-\uAB5A\uAB5C-\uAB69\uAB6C\uAB6D\uAB70-\uABE2\uABF0-\uABF9\uAC00-\uD7A3\uD7B0-\uD7C6\uD7CB-\uD7FB\uF900-\uFA6D\uFA70-\uFAD9\uFB00-\uFB06\uFB13-\uFB17\uFB1D\uFB1F-\uFB28\uFB2A-\uFB36\uFB38-\uFB3C\uFB3E\uFB40\uFB41\uFB43\uFB44\uFB46-\uFBB1\uFBD3-\uFD3D\uFD50-\uFD8F\uFD92-\uFDC7\uFDF0-\uFDFB\uFE70-\uFE74\uFE76-\uFEFC\uFF10-\uFF19\uFF21-\uFF3A\uFF41-\uFF5A\uFF66-\uFFBE\uFFC2-\uFFC7\uFFCA-\uFFCF\uFFD2-\uFFD7\uFFDA-\uFFDC\u{10000}-\u{1000B}\u{1000D}-\u{10026}\u{10028}-\u{1003A}\u{1003C}\u{1003D}\u{1003F}-\u{1004D}\u{10050}-\u{1005D}\u{10080}-\u{100FA}\u{10107}-\u{10133}\u{10140}-\u{10178}\u{1018A}\u{1018B}\u{10280}-\u{1029C}\u{102A0}-\u{102D0}\u{102E1}-\u{102FB}\u{10300}-\u{10323}\u{1032D}-\u{1034A}\u{10350}-\u{10375}\u{10380}-\u{1039D}\u{103A0}-\u{103C3}\u{103C8}-\u{103CF}\u{103D1}-\u{103D5}\u{10400}-\u{1049D}\u{104A0}-\u{104A9}\u{104B0}-\u{104D3}\u{104D8}-\u{104FB}\u{10500}-\u{10527}\u{10530}-\u{10563}\u{10570}-\u{1057A}\u{1057C}-\u{1058A}\u{1058C}-\u{10592}\u{10594}\u{10595}\u{10597}-\u{105A1}\u{105A3}-\u{105B1}\u{105B3}-\u{105B9}\u{105BB}\u{105BC}\u{105C0}-\u{105F3}\u{10600}-\u{10736}\u{10740}-\u{10755}\u{10760}-\u{10767}\u{10780}-\u{10785}\u{10787}-\u{107B0}\u{107B2}-\u{107BF}\u{10800}-\u{10805}\u{10808}\u{1080A}-\u{10835}\u{10837}\u{10838}\u{1083C}\u{1083F}-\u{10855}\u{10858}-\u{10876}\u{10879}-\u{1089E}\u{108A7}-\u{108AF}\u{108E0}-\u{108F2}\u{108F4}\u{108F5}\u{108FB}-\u{1091B}\u{10920}-\u{10939}\u{10940}-\u{10959}\u{10980}-\u{109B7}\u{109BC}-\u{109CF}\u{109D2}-\u{10A00}\u{10A10}-\u{10A13}\u{10A15}-\u{10A17}\u{10A19}-\u{10A35}\u{10A40}-\u{10A48}\u{10A60}-\u{10A7E}\u{10A80}-\u{10A9F}\u{10AC0}-\u{10AC7}\u{10AC9}-\u{10AE4}\u{10AEB}-\u{10AEF}\u{10B00}-\u{10B35}\u{10B40}-\u{10B55}\u{10B58}-\u{10B72}\u{10B78}-\u{10B91}\u{10BA9}-\u{10BAF}\u{10C00}-\u{10C48}\u{10C80}-\u{10CB2}\u{10CC0}-\u{10CF2}\u{10CFA}-\u{10D23}\u{10D30}-\u{10D39}\u{10D40}-\u{10D65}\u{10D6F}-\u{10D85}\u{10E60}-\u{10E7E}\u{10E80}-\u{10EA9}\u{10EB0}\u{10EB1}\u{10EC2}-\u{10EC7}\u{10ED9}-\u{10EEE}\u{10F00}-\u{10F27}\u{10F30}-\u{10F45}\u{10F51}-\u{10F54}\u{10F70}-\u{10F81}\u{10FB0}-\u{10FCB}\u{10FE0}-\u{10FF6}\u{11003}-\u{11037}\u{11052}-\u{1106F}\u{11071}\u{11072}\u{11075}\u{11083}-\u{110AF}\u{110D0}-\u{110E8}\u{110F0}-\u{110F9}\u{11103}-\u{11126}\u{11136}-\u{1113F}\u{11144}\u{11147}\u{11150}-\u{11172}\u{11176}\u{11183}-\u{111B2}\u{111C1}-\u{111C4}\u{111D0}-\u{111DA}\u{111DC}\u{111E1}-\u{111F4}\u{11200}-\u{11211}\u{11213}-\u{1122B}\u{1123F}\u{11240}\u{11280}-\u{11286}\u{11288}\u{1128A}-\u{1128D}\u{1128F}-\u{1129D}\u{1129F}-\u{112A8}\u{112B0}-\u{112DE}\u{112F0}-\u{112F9}\u{11305}-\u{1130C}\u{1130F}\u{11310}\u{11313}-\u{11328}\u{1132A}-\u{11330}\u{11332}\u{11333}\u{11335}-\u{11339}\u{1133D}\u{11350}\u{1135D}-\u{11361}\u{11380}-\u{11389}\u{1138B}\u{1138E}\u{11390}-\u{113B5}\u{113B7}\u{113D1}\u{113D3}\u{11400}-\u{11434}\u{11447}-\u{1144A}\u{11450}-\u{11459}\u{1145F}-\u{11461}\u{11480}-\u{114AF}\u{114C4}\u{114C5}\u{114C7}\u{114D0}-\u{114D9}\u{11580}-\u{115AE}\u{115D8}-\u{115DB}\u{11600}-\u{1162F}\u{11644}\u{11650}-\u{11659}\u{11680}-\u{116AA}\u{116B8}\u{116C0}-\u{116C9}\u{116D0}-\u{116E3}\u{11700}-\u{1171A}\u{11730}-\u{1173B}\u{11740}-\u{11746}\u{11800}-\u{1182B}\u{118A0}-\u{118F2}\u{118FF}-\u{11906}\u{11909}\u{1190C}-\u{11913}\u{11915}\u{11916}\u{11918}-\u{1192F}\u{1193F}\u{11941}\u{11950}-\u{11959}\u{119A0}-\u{119A7}\u{119AA}-\u{119D0}\u{119E1}\u{119E3}\u{11A00}\u{11A0B}-\u{11A32}\u{11A3A}\u{11A50}\u{11A5C}-\u{11A89}\u{11A9D}\u{11AB0}-\u{11AF8}\u{11B0A}\u{11BC0}-\u{11BE0}\u{11BF0}-\u{11BF9}\u{11C00}-\u{11C08}\u{11C0A}-\u{11C2E}\u{11C40}\u{11C50}-\u{11C6C}\u{11C72}-\u{11C8F}\u{11D00}-\u{11D06}\u{11D08}\u{11D09}\u{11D0B}-\u{11D30}\u{11D46}\u{11D50}-\u{11D59}\u{11D60}-\u{11D65}\u{11D67}\u{11D68}\u{11D6A}-\u{11D89}\u{11D98}\u{11DA0}-\u{11DA9}\u{11DB0}-\u{11DDB}\u{11DE0}-\u{11DE9}\u{11DF1}\u{11EE0}-\u{11EF2}\u{11F02}\u{11F04}-\u{11F10}\u{11F12}-\u{11F33}\u{11F50}-\u{11F59}\u{11FB0}\u{11FC0}-\u{11FD4}\u{12000}-\u{12399}\u{12400}-\u{1246F}\u{12475}-\u{12543}\u{12550}-\u{12686}\u{12F90}-\u{12FF0}\u{13000}-\u{1342F}\u{13441}-\u{13446}\u{13460}-\u{143FA}\u{14400}-\u{14646}\u{16100}-\u{1611D}\u{16130}-\u{16139}\u{16800}-\u{16A38}\u{16A40}-\u{16A5E}\u{16A60}-\u{16A69}\u{16A70}-\u{16ABE}\u{16AC0}-\u{16AC9}\u{16AD0}-\u{16AED}\u{16B00}-\u{16B2F}\u{16B40}-\u{16B43}\u{16B50}-\u{16B59}\u{16B5B}-\u{16B61}\u{16B63}-\u{16B77}\u{16B7D}-\u{16B8F}\u{16D40}-\u{16D6C}\u{16D70}-\u{16D79}\u{16E40}-\u{16E96}\u{16EA0}-\u{16EB8}\u{16EBB}-\u{16ED3}\u{16F00}-\u{16F4A}\u{16F50}\u{16F93}-\u{16F9F}\u{16FE0}\u{16FE1}\u{16FE3}\u{16FF2}-\u{16FF6}\u{17000}-\u{18CDA}\u{18CFF}-\u{18D20}\u{18D80}-\u{18DF2}\u{18E00}-\u{19191}\u{191A0}-\u{191D2}\u{1AFF0}-\u{1AFF3}\u{1AFF5}-\u{1AFFB}\u{1AFFD}\u{1AFFE}\u{1B000}-\u{1B128}\u{1B132}\u{1B150}-\u{1B152}\u{1B155}\u{1B164}-\u{1B168}\u{1B170}-\u{1B2FB}\u{1BC00}-\u{1BC6A}\u{1BC70}-\u{1BC7C}\u{1BC80}-\u{1BC88}\u{1BC90}-\u{1BC99}\u{1CCF0}-\u{1CCF9}\u{1D2C0}-\u{1D2D3}\u{1D2E0}-\u{1D2F3}\u{1D360}-\u{1D378}\u{1D400}-\u{1D454}\u{1D456}-\u{1D49C}\u{1D49E}\u{1D49F}\u{1D4A2}\u{1D4A5}\u{1D4A6}\u{1D4A9}-\u{1D4AC}\u{1D4AE}-\u{1D4B9}\u{1D4BB}\u{1D4BD}-\u{1D4C3}\u{1D4C5}-\u{1D505}\u{1D507}-\u{1D50A}\u{1D50D}-\u{1D514}\u{1D516}-\u{1D51C}\u{1D51E}-\u{1D539}\u{1D53B}-\u{1D53E}\u{1D540}-\u{1D544}\u{1D546}\u{1D54A}-\u{1D550}\u{1D552}-\u{1D6A6}\u{1D6A8}-\u{1D6C0}\u{1D6C2}-\u{1D6DA}\u{1D6DC}-\u{1D6FA}\u{1D6FC}-\u{1D714}\u{1D716}-\u{1D734}\u{1D736}-\u{1D74E}\u{1D750}-\u{1D76E}\u{1D770}-\u{1D788}\u{1D78A}-\u{1D7A8}\u{1D7AA}-\u{1D7C2}\u{1D7C4}-\u{1D7CB}\u{1D7CE}-\u{1D7FF}\u{1DF00}-\u{1DF81}\u{1DF90}-\u{1DF96}\u{1DFCD}-\u{1DFFF}\u{1E030}-\u{1E06D}\u{1E100}-\u{1E12C}\u{1E137}-\u{1E13D}\u{1E140}-\u{1E149}\u{1E14E}\u{1E290}-\u{1E2AD}\u{1E2C0}-\u{1E2EB}\u{1E2F0}-\u{1E2F9}\u{1E4D0}-\u{1E4EB}\u{1E4F0}-\u{1E4F9}\u{1E5D0}-\u{1E5ED}\u{1E5F0}-\u{1E5FA}\u{1E6C0}-\u{1E6DE}\u{1E6E0}-\u{1E6E2}\u{1E6E4}\u{1E6E5}\u{1E6E7}-\u{1E6ED}\u{1E6F0}-\u{1E6F4}\u{1E6FE}\u{1E6FF}\u{1E7E0}-\u{1E7E6}\u{1E7E8}-\u{1E7EB}\u{1E7ED}\u{1E7EE}\u{1E7F0}-\u{1E7FE}\u{1E800}-\u{1E8C4}\u{1E8C7}-\u{1E8CF}\u{1E900}-\u{1E943}\u{1E94B}\u{1E950}-\u{1E959}\u{1EC71}-\u{1ECAB}\u{1ECAD}-\u{1ECAF}\u{1ECB1}-\u{1ECB4}\u{1ED01}-\u{1ED2D}\u{1ED2F}-\u{1ED3D}\u{1EE00}-\u{1EE03}\u{1EE05}-\u{1EE1F}\u{1EE21}\u{1EE22}\u{1EE24}\u{1EE27}\u{1EE29}-\u{1EE32}\u{1EE34}-\u{1EE37}\u{1EE39}\u{1EE3B}\u{1EE42}\u{1EE47}\u{1EE49}\u{1EE4B}\u{1EE4D}-\u{1EE4F}\u{1EE51}\u{1EE52}\u{1EE54}\u{1EE57}\u{1EE59}\u{1EE5B}\u{1EE5D}\u{1EE5F}\u{1EE61}\u{1EE62}\u{1EE64}\u{1EE67}-\u{1EE6A}\u{1EE6C}-\u{1EE72}\u{1EE74}-\u{1EE77}\u{1EE79}-\u{1EE7C}\u{1EE7E}\u{1EE80}-\u{1EE89}\u{1EE8B}-\u{1EE9B}\u{1EEA1}-\u{1EEA3}\u{1EEA5}-\u{1EEA9}\u{1EEAB}-\u{1EEBB}\u{1F100}-\u{1F10C}\u{1FBF0}-\u{1FBF9}\u{20000}-\u{2A6DF}\u{2A700}-\u{2B81E}\u{2B820}-\u{2CEAD}\u{2CEB0}-\u{2EBE0}\u{2EBF0}-\u{2EE5D}\u{2F800}-\u{2FA1D}\u{30000}-\u{3134A}\u{31350}-\u{33479}\u{3D000}-\u{3FC3F}]+/gu, " ").trim().replace(/doln[a-z]* slask[a-z]*|dolno slask[a-z]*|lower silesia[a-z]*/g, "dolnoslask").replace(/zachodni[a-z]* pomorz[a-z]*|pomorz[a-z]* zachodni[a-z]*|zachodnio pomorsk[a-z]*|west pomerani[a-z]*/g, "zachodniopomorsk").replace(/kujawsko pomorsk[a-z]*/g, "kujaw") + " ";
  function regionRank(s, r) {
    const hit = (t, l) => {
      const x = fold(t);
      return l.some((w) => x.includes(" " + w));
    };
    if (hit(s.name, r.mine)) return 0;
    if (hit(s.name, r.others || [])) return 2;
    return hit((s.state || "") + " , " + (s.tags || []).join(" , "), r.mine) ? 0 : 1;
  }
  const byRegion = (list, r) => list.map((s, i) => [regionRank(s, r), i, s]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map((x) => x[2]);
  const BRANDS = [
    [" chilli ?zet | zet chilli | chillizet ", "https://gfx-player.chillizet.pl/design/player_chillizet/images/favicon/apple-touch-icon.png"],
    [" anty ?radio ", "https://gfx.antyradio.pl/design/antyradio/src/images/favicon/favicon_180x180.png"],
    [" melo ?radio ", "https://gfx.meloradio.pl/extension/meloradio/design/standard/images/favicon/apple-touch-icon.png"],
    [" zlote ?prze?boje ", "https://gfx.zloteprzeboje.pl/extension/zloteprzeboje/design/standard/images/favicon/apple-touch-icon.png"],
    [" radio pogoda ", "https://gfx.radiopogoda.pl/extension/radiopogoda/design/standard/images/favicon/apple-touch-icon.png"],
    [" radio nowy swiat ", "https://nowyswiat.online/assets/favicons/android-icon-192x192.png"],
    ["^ (radio )?357 ", "https://radio357.pl/wp-content/uploads/2022/04/c5399c0d-1b8e-43d5-b23b-e5cef1857856.png"],
    [" rmf ?24 ", "https://www.rmf24.pl/i/2022/favicon/apple-icon-120x120.png"],
    [" rmf ?maxx* ", "https://www.rmfmaxx.pl/assets-22/images/favicons/apple-touch-icon.png"],
    [" rmf fm |^ (radio )?rmf $", "https://www.rmf.fm/assets/images/favicon/apple-icon-120x120.png?3"],
    [" rmf ", "https://www.rmfon.pl/assets/images/favicon/apple-touch-icon.png"],
    [" radio zet |^ zet ", "https://gfx.radiozet.pl/extension/radiozet/design/standard/images/favicon/apple-touch-icon.png"],
    [" vox fm | radio vox ", "https://www.voxfm.pl/apple-touch-icon.png"],
    [" eska rock ", "https://cdn.radios.smcloud.net/t/radios/ESKA_ROCK500_rp-ew5e-TH25-89A9_500x500.jpg"],
    [" eska ?2 ", "https://player2.eska.pl/apple-touch-icon.png"],
    [" eska ", "https://www.eska.pl/apple-touch-icon.png"],
    [" tok ?fm ", "https://static.tokfm.pl/prodstatic360/img/logo_tokfm_fb.png"],
    [" (polskie radio|pr|radio) (program )?(trojka|3|iii) ", "https://static2.mytuner.mobi/media/tvos_radios/260/polskie-radio-program-iii-pr3-trojka.00c2edf5.png"],
    [" polskie radio ($|program |[1-4] |24 |jedynka |dwojka |czworka |chopin |kierowcow )| polskiego radia |^ (radio |pr )?(jedynka|dwojka|czworka|kierowcow) ", "https://www.polskieradio.pl/favicon.ico"],
    [" radio maryja ", "https://www.radiomaryja.pl/wp-content/uploads/2021/08/radio-logo.jpg"],
    [" radio plus ", "https://www.radioplus.pl/apple-touch-icon.png"],
    ["^ rock radio ", "https://covers.tuba.pl/tuba3/_js/player_2020/assets/img/brands/rr/logo-rr.svg"],
    ["^ radio gdansk ", "https://radiogdansk.pl/wp-content/uploads/2020/12/radio-gdansk-logo.svg"],
    [" disco party ", "https://discoparty.pl/wp-content/uploads/2023/01/cropped-logotyp-180x180.png"],
    ["^ (radio )?italo4you ", "https://cdn-radiotime-logos.tunein.com/s98663q.png"]
  ].map(([re, u]) => [new RegExp(re), u]);
  function brandLogo(s) {
    if (s.cc && s.cc !== "PL") return "";
    const n = fold(s.name);
    for (const [re, u] of BRANDS) if (re.test(n)) return u;
    return "";
  }
  const NOT_HOME = /(^|\.)(facebook|google|youtube|youtu|twitch|instagram|twitter|x|tiktok|t|discord|linktr|tunein|radio-polska|onlineradiobox|mytuner|mytuner-radio|zeno|streema|radio|radio-browser|wordpress|blogspot|wixsite|weebly|github|radiojar|caster|shoutcast|icecast|slotex|nadaje|radionomy|laut|live365|supernova|supernowa)\.[a-z.]{2,7}$/i;
  function logos(s, https) {
    const out = [], add = (u, w) => {
      if (/^https?:\/\//i.test(u || "") && !(https && !/^https:/i.test(u)) && !out.some((x) => x[0] === u)) out.push([u, w]);
    };
    add(s.logo, 8);
    add(brandLogo(s), 8);
    try {
      const h = new URL(s.home);
      if (h.port === "" && !NOT_HOME.test(h.hostname)) {
        const o = "https://" + h.hostname;
        add(o + "/apple-touch-icon.png", 32);
        add(o + "/favicon.ico", 32);
      }
    } catch (e) {
    }
    return out;
  }
  const regionOf = (name) => ({ key: name, states: [name], names: [name], mine: [fold(name).trim()], others: [] });
  function song(t) {
    const s = clean(clean(t).replace(/\s*[[(][^\])]*[\])]/g, " ")), i = s.indexOf(" - ");
    if (i < 1 || s.length > 160) return null;
    const artist = s.slice(0, i).trim(), title = s.slice(i + 3).trim();
    return artist.length < 2 || title.length < 2 ? null : { artist, title };
  }
  const AD = /^(?:reklam.*|reclame.*|adverti.*|adverts?|werbung.*|werbe.*|publicite.*|publicidad.*|pubblicita.*|anuncios?|реклам.*|广告.*)$/u;
  const TALK = /^(?:ads?|spoty?|spot reklamowy|promo|jingle|jingiel|news|wiadomosci|serwis|serwis informacyjny|fakty|nachrichten|verkehr|wetter|weather|traffic|pogoda|noticias|notizie|zpravy|spravy|новини|новости|live|na zywo|audycja)$/u;
  function isSong(t, station2) {
    const s = song(t);
    if (!s || /https?:|www\.|[a-z0-9-]+\.(?:pl|com|fm|net|eu|de|org|cz|sk)(?![a-z])/i.test(t)) return false;
    const all = fold(t).trim(), parts = [s.artist, s.title].map((x) => fold(x).trim()), name = tight(station2 || "");
    if (!parts[0] || !parts[1] || !/[^\d ]/.test(all) || all.split(" ").some((w) => AD.test(w)) || parts.some((x) => TALK.test(x))) return false;
    const p = parts.map((x) => x.replace(/ /g, ""));
    return !name || !(p[0] === name || p[1] === name || name.length > 3 && p[0].includes(name));
  }
  function dodgeList(favs, now, last) {
    const i = favs.findIndex((x) => x.id === last);
    return favs.slice(i + 1).concat(favs.slice(0, i + 1)).filter((x) => x.id !== now && !x.gone && !x.hls).slice(0, 24);
  }
  function firstSong(list, peek, ms) {
    return new Promise((done) => {
      let at = 0, busy = 0, over = false;
      const end = (s) => {
        if (!over) {
          over = true;
          clearTimeout(t);
          done(s);
        }
      }, t = setTimeout(() => end(null), ms);
      const next = () => {
        while (!over && busy < 4 && at < list.length) {
          const s = list[at++];
          busy++;
          Promise.resolve().then(() => peek(s)).then((x) => isSong(x, s.name), () => false).then((ok) => {
            busy--;
            if (ok) end(s);
            else next();
          });
        }
        if (!busy && at >= list.length) end(null);
      };
      next();
    });
  }
  const dayShift = (day, n) => new Date(Date.parse(day + "T00:00:00Z") + n * 864e5).toISOString().slice(0, 10);
  function statAdd(o, day, s, sec) {
    const d = Object.assign({}, o && o.d), n = Object.assign({}, o && o.n);
    if (!(sec > 0) || !s || !s.id) return { d, n };
    d[day] = Object.assign({}, d[day]);
    d[day][s.id] = (d[day][s.id] || 0) + Math.round(sec);
    n[s.id] = [s.name, s.logo || ""];
    const from = dayShift(day, -365);
    Object.keys(d).forEach((k) => {
      if (k < from) delete d[k];
    });
    const used = new Set([].concat(...Object.values(d).map(Object.keys)));
    Object.keys(n).forEach((k) => {
      if (!used.has(k)) delete n[k];
    });
    return { d, n };
  }
  function statSum(o, today, days) {
    const d = o && o.d || {}, n = o && o.n || {}, by = {}, bars = [];
    let sec = 0;
    if (days > 31) {
      const y = +today.slice(0, 4), m = +today.slice(5, 7);
      for (let i = 11; i >= 0; i--) {
        const t = new Date(Date.UTC(y, m - 1 - i, 1)).toISOString().slice(0, 10);
        bars.push({ from: t, sec: 0 });
      }
    } else for (let i = days - 1; i >= 0; i--) bars.push({ from: dayShift(today, -i), sec: 0 });
    Object.keys(d).forEach((k) => {
      if (k < bars[0].from || k > today) return;
      let s = 0;
      Object.keys(d[k]).forEach((id) => {
        const v = +d[k][id] || 0;
        by[id] = (by[id] || 0) + v;
        s += v;
      });
      sec += s;
      bars[bars.findIndex((b, i) => k >= b.from && (!bars[i + 1] || k < bars[i + 1].from))].sec += s;
    });
    return { sec, bars, any: Object.keys(d).length > 0, list: Object.keys(by).map((id) => ({ id, name: n[id] && n[id][0] || "?", logo: n[id] && n[id][1] || "", sec: by[id] })).sort((a, b) => b.sec - a.sec) };
  }
  const lead = (a) => a.split(/\s+(?:feat\.?|ft\.?|featuring|vs\.?|x|&|i|and)\s+|\s*[,;/]\s*/i)[0].trim(), tight = (s) => fold(s).replace(/ /g, "");
  function coverQuery(artist, title) {
    const w = (s) => '"' + s.replace(/["\\]/g, " ").trim() + '"';
    return "https://musicbrainz.org/ws/2/recording?fmt=json&limit=15&query=" + encodeURIComponent("recording:" + w(title) + " AND artist:" + w(lead(artist)));
  }
  function coverPick(j, artist, title) {
    const want = tight(lead(artist)), name = tight(title), out = /* @__PURE__ */ new Map();
    for (const r of j && j.recordings || []) {
      const n = tight(r.title);
      if (!((+r.score || 0) >= 80) || !n || !(n.startsWith(name) || name.startsWith(n))) continue;
      if (!(r["artist-credit"] || []).some((a) => {
        const x = tight(a.name);
        return x && (x.includes(want) || want.includes(x));
      })) continue;
      for (const x of r.releases || []) {
        const g = x["release-group"];
        if (!g || !/^[0-9a-f-]{36}$/.test(g.id)) continue;
        const k = ((g["secondary-types"] || []).length ? 4 : 0) + ((x.status || "Official") !== "Official" ? 2 : 0) + (g["primary-type"] === "Album" ? 0 : 1) + (x.date || "9999");
        if (!out.has(g.id) || k < out.get(g.id)) out.set(g.id, k);
      }
    }
    return [...out].sort((a, b) => a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : 0).slice(0, 4).map((x) => `https://coverartarchive.org/release-group/${x[0]}/front-250`);
  }
  const EXTRA = [
    { id: "p-wama", name: "Radio WaMa", url: "https://stream.radio7.pl:8002/wama.mp3", logo: "https://radiowama.pl/assets/radio-wama-logo.png", home: "https://radiowama.pl/", cc: "PL", country: "Poland", state: "Warmińsko-mazurskie", tags: [], codec: "MP3", br: 0, clicks: 0, lat: 0, lng: 0, hls: false, ok: true, custom: true },
    { id: "p-pr1", name: "Polskie Radio Jedynka", url: "https://stream11.polskieradio.pl/pr1/pr1.sdp/playlist.m3u8", logo: "", home: "https://www.polskieradio.pl/", cc: "PL", country: "Poland", tags: ["news", "talk"], codec: "AAC", br: 192, clicks: 0, lat: 0, lng: 0, hls: true, ok: true, custom: true },
    { id: "p-pr2", name: "Polskie Radio Dwójka", url: "https://stream12.polskieradio.pl/pr2/pr2.sdp/playlist.m3u8", logo: "", home: "https://www.polskieradio.pl/", cc: "PL", country: "Poland", tags: ["classical", "culture"], codec: "AAC", br: 192, clicks: 0, lat: 0, lng: 0, hls: true, ok: true, custom: true },
    { id: "p-pr24", name: "Polskie Radio 24", url: "https://stream15.polskieradio.pl/pr24/pr24.sdp/playlist.m3u8", logo: "", home: "https://www.polskieradio.pl/", cc: "PL", country: "Poland", tags: ["news", "talk"], codec: "AAC", br: 192, clicks: 0, lat: 0, lng: 0, hls: true, ok: true, custom: true },
    { id: "p-dewuradio", name: "Dewuradio", url: "https://stream4.nadaje.com:10185/radio", logo: "https://dewuradio.pl/wp-content/uploads/2024/12/cropped-dr1-270x270.jpg", home: "https://dewuradio.pl/", cc: "PL", country: "Poland", state: "Dolnośląskie", tags: ["rock", "indie", "alternative"], codec: "MP3", br: 160, clicks: 0, lat: 0, lng: 0, hls: false, ok: true, custom: true },
    { id: "p-red7", name: "Radio Red7", url: "https://s.red7.pl/stream256", logo: "https://red7.pl/img/R7.webp", home: "https://red7.pl/", cc: "PL", country: "Poland", tags: ["club", "dance"], codec: "MP3", br: 256, clicks: 0, lat: 0, lng: 0, hls: false, ok: true, custom: true },
    { id: "p-red7-vibe", name: "Red7 Vibe", url: "https://s.red7.pl/edm256", logo: "https://red7.pl/img/R7.webp", home: "https://red7.pl/", cc: "PL", country: "Poland", tags: ["edm", "dance"], codec: "MP3", br: 256, clicks: 0, lat: 0, lng: 0, hls: false, ok: true, custom: true },
    { id: "p-red7-disco", name: "Red7 Disco", url: "https://s.red7.pl/disco256", logo: "https://red7.pl/img/R7.webp", home: "https://red7.pl/", cc: "PL", country: "Poland", tags: ["disco polo"], codec: "MP3", br: 256, clicks: 0, lat: 0, lng: 0, hls: false, ok: true, custom: true },
    { id: "p-red7-rap", name: "Red7 Rap i Hip-Hop", url: "https://s.red7.pl/rap256", logo: "https://red7.pl/img/R7.webp", home: "https://red7.pl/", cc: "PL", country: "Poland", tags: ["rap", "hip hop"], codec: "MP3", br: 256, clicks: 0, lat: 0, lng: 0, hls: false, ok: true, custom: true },
    { id: "p-red7-club", name: "Red7 Club Nights", url: "https://s.red7.pl/mixes256", logo: "https://red7.pl/img/R7.webp", home: "https://red7.pl/", cc: "PL", country: "Poland", tags: ["club", "mix"], codec: "MP3", br: 256, clicks: 0, lat: 0, lng: 0, hls: false, ok: true, custom: true },
    { id: "p-radio90", name: "Radio 90 FM", url: "https://srv1.streamradiowy.eu/radio90", logo: "https://www.radio90.pl/favicon.ico", home: "https://www.radio90.pl/", cc: "PL", country: "Poland", state: "Śląskie", tags: ["pop", "rybnik"], codec: "MP3", br: 128, clicks: 0, lat: 0, lng: 0, hls: false, ok: true, custom: true },
    { id: "p-eska2110", name: "Radio ESKA Olsztyn", url: "https://ic1.smcdn.pl/2110-1.mp3", logo: "https://www.eska.pl/favicon.ico", home: "https://www.eska.pl/", cc: "PL", country: "Poland", state: "Warmińsko-mazurskie", tags: ["pop", "top 40"], codec: "MP3", br: 128, clicks: 0, lat: 0, lng: 0, hls: false, ok: true, custom: true },
    { id: "p-eska2190", name: "Radio ESKA Zielona Góra", url: "https://ic1.smcdn.pl/2190-1.mp3", logo: "https://www.eska.pl/favicon.ico", home: "https://www.eska.pl/", cc: "PL", country: "Poland", state: "Lubuskie", tags: ["pop", "top 40"], codec: "MP3", br: 128, clicks: 0, lat: 0, lng: 0, hls: false, ok: true, custom: true },
    { id: "p-eska2150", name: "Radio ESKA Toruń", url: "https://ic1.smcdn.pl/2150-1.mp3", logo: "https://www.eska.pl/favicon.ico", home: "https://www.eska.pl/", cc: "PL", country: "Poland", state: "Kujawsko-pomorskie", tags: ["pop", "top 40"], codec: "MP3", br: 128, clicks: 0, lat: 0, lng: 0, hls: false, ok: true, custom: true },
    { id: "p-eska2450", name: "Radio ESKA Grudziądz", url: "https://ic1.smcdn.pl/2450-1.mp3", logo: "https://www.eska.pl/favicon.ico", home: "https://www.eska.pl/", cc: "PL", country: "Poland", state: "Kujawsko-pomorskie", tags: ["pop", "top 40"], codec: "MP3", br: 128, clicks: 0, lat: 0, lng: 0, hls: false, ok: true, custom: true },
    { id: "p-eska2270", name: "Radio ESKA Koszalin", url: "https://ic1.smcdn.pl/2270-1.mp3", logo: "https://www.eska.pl/favicon.ico", home: "https://www.eska.pl/", cc: "PL", country: "Poland", state: "Zachodniopomorskie", tags: ["pop", "top 40"], codec: "MP3", br: 128, clicks: 0, lat: 0, lng: 0, hls: false, ok: true, custom: true },
    { id: "p-eska2310", name: "Radio ESKA Szczecinek", url: "https://ic1.smcdn.pl/2310-1.mp3", logo: "https://www.eska.pl/favicon.ico", home: "https://www.eska.pl/", cc: "PL", country: "Poland", state: "Zachodniopomorskie", tags: ["pop", "top 40"], codec: "MP3", br: 128, clicks: 0, lat: 0, lng: 0, hls: false, ok: true, custom: true },
    { id: "p-eska2200", name: "Radio ESKA Ostrów-Kalisz", url: "https://ic1.smcdn.pl/2200-1.mp3", logo: "https://www.eska.pl/favicon.ico", home: "https://www.eska.pl/", cc: "PL", country: "Poland", state: "Wielkopolskie", tags: ["pop", "top 40"], codec: "MP3", br: 128, clicks: 0, lat: 0, lng: 0, hls: false, ok: true, custom: true },
    { id: "p-eska2010", name: "Radio ESKA Bełchatów", url: "https://ic1.smcdn.pl/2010-1.mp3", logo: "https://www.eska.pl/favicon.ico", home: "https://www.eska.pl/", cc: "PL", country: "Poland", state: "Łódzkie", tags: ["pop", "top 40"], codec: "MP3", br: 128, clicks: 0, lat: 0, lng: 0, hls: false, ok: true, custom: true },
    { id: "p-eska2460", name: "Radio ESKA Łomża", url: "https://ic1.smcdn.pl/2460-1.mp3", logo: "https://www.eska.pl/favicon.ico", home: "https://www.eska.pl/", cc: "PL", country: "Poland", state: "Podlaskie", tags: ["pop", "top 40"], codec: "MP3", br: 128, clicks: 0, lat: 0, lng: 0, hls: false, ok: true, custom: true },
    { id: "p-eska2570", name: "Radio ESKA Południe", url: "https://ic1.smcdn.pl/2570-1.mp3", logo: "https://www.eska.pl/favicon.ico", home: "https://www.eska.pl/", cc: "PL", country: "Poland", state: "Śląskie", tags: ["pop", "top 40"], codec: "MP3", br: 128, clicks: 0, lat: 0, lng: 0, hls: false, ok: true, custom: true },
    { id: "p-eska2300", name: "Radio ESKA Beskidy", url: "https://ic1.smcdn.pl/2300-1.mp3", logo: "https://www.eska.pl/favicon.ico", home: "https://www.eska.pl/", cc: "PL", country: "Poland", state: "Śląskie", tags: ["pop", "top 40"], codec: "MP3", br: 128, clicks: 0, lat: 0, lng: 0, hls: false, ok: true, custom: true },
    { id: "p-eska2330", name: "Radio ESKA Małopolska", url: "https://ic1.smcdn.pl/2330-1.mp3", logo: "https://www.eska.pl/favicon.ico", home: "https://www.eska.pl/", cc: "PL", country: "Poland", state: "Małopolskie", tags: ["pop", "top 40"], codec: "MP3", br: 128, clicks: 0, lat: 0, lng: 0, hls: false, ok: true, custom: true },
    { id: "p-radom", name: "Radio Radom", url: "https://stream6.nadaje.com:15293/radioradompl", logo: "https://radioradom.pl/favicon.ico", home: "https://radioradom.pl/", cc: "PL", country: "Poland", state: "Mazowieckie", tags: ["local"], codec: "MP3", br: 0, clicks: 0, lat: 0, lng: 0, hls: false, ok: true, custom: true },
    { id: "p-rekord-radom", name: "Radio Rekord Radom", url: "https://stream3.nadaje.com:8007/radom2", logo: "https://www.radiorekord.pl/img/icons/msapplication-icon-144x144.png", home: "https://www.radiorekord.pl/", cc: "PL", country: "Poland", state: "Mazowieckie", tags: ["pop", "local"], codec: "AAC+", br: 64, clicks: 0, lat: 0, lng: 0, hls: false, ok: true, custom: true },
    { id: "p-krdp", name: "KRDP Ciechanów", url: "https://s1.slotex.pl/shoutcast/7762/stream?sid=1", logo: "https://krdp.fm/wp-content/uploads/2021/02/cropped-cropped-LOGO_-1-270x270.png", home: "https://www.krdp.fm/", cc: "PL", country: "Poland", state: "Mazowieckie", tags: ["catholic", "local"], codec: "MP3", br: 192, clicks: 0, lat: 0, lng: 0, hls: false, ok: true, custom: true },
    { id: "p-meteor", name: "Radio Meteor UAM", url: "http://icecast.meteor.amu.edu.pl:8000/meteor.mp3", logo: "", home: "https://meteor.amu.edu.pl/", cc: "PL", country: "Poland", state: "Wielkopolskie", tags: ["student", "alternative"], codec: "MP3", br: 128, clicks: 0, lat: 0, lng: 0, hls: false, ok: true, custom: true },
    { id: "p-slonsky", name: "Slonsky Radio", url: "https://h2866159.stratoserver.net:8443/", logo: "https://slonskyradio.eu/wp-content/uploads/2023/05/SlonskyRadio-logoA.png", home: "https://slonskyradio.eu/", cc: "PL", country: "Poland", state: "Śląskie", tags: ["schlager", "śląskie"], codec: "MP3", br: 128, clicks: 0, lat: 0, lng: 0, hls: false, ok: true, custom: true }
  ];
  function withExtra(list, o) {
    const flat = (s) => clean(s).toLowerCase().replace(/[^0-9A-Za-z\xAA\xB2\xB3\xB5\xB9\xBA\xBC-\xBE\xC0-\xD6\xD8-\xF6\xF8-\u02C1\u02C6-\u02D1\u02E0-\u02E4\u02EC\u02EE\u0370-\u0374\u0376\u0377\u037A-\u037D\u037F\u0386\u0388-\u038A\u038C\u038E-\u03A1\u03A3-\u03F5\u03F7-\u0481\u048A-\u052F\u0531-\u0556\u0558\u0559\u0560-\u0588\u058B\u058C\u05D0-\u05EA\u05EF-\u05F2\u0620-\u064A\u0660-\u0669\u066E\u066F\u0671-\u06D3\u06D5\u06E5\u06E6\u06EE-\u06FC\u06FF\u0710\u0712-\u072F\u074D-\u07A5\u07B1\u07C0-\u07EA\u07F4\u07F5\u07FA\u0800-\u0815\u081A\u0824\u0828\u0840-\u0858\u0860-\u086A\u0870-\u0887\u0889-\u088F\u08A0-\u08C9\u0904-\u0939\u093D\u0950\u0958-\u0961\u0966-\u096F\u0971-\u0980\u0985-\u098C\u098F\u0990\u0993-\u09A8\u09AA-\u09B0\u09B2\u09B6-\u09B9\u09BD\u09CE\u09DC\u09DD\u09DF-\u09E1\u09E6-\u09F1\u09F4-\u09F9\u09FC\u0A05-\u0A0A\u0A0F\u0A10\u0A13-\u0A28\u0A2A-\u0A30\u0A32\u0A33\u0A35\u0A36\u0A38\u0A39\u0A59-\u0A5C\u0A5E\u0A66-\u0A6F\u0A72-\u0A74\u0A85-\u0A8D\u0A8F-\u0A91\u0A93-\u0AA8\u0AAA-\u0AB0\u0AB2\u0AB3\u0AB5-\u0AB9\u0ABD\u0AD0\u0AE0\u0AE1\u0AE6-\u0AEF\u0AF9\u0B05-\u0B0C\u0B0F\u0B10\u0B13-\u0B28\u0B2A-\u0B30\u0B32\u0B33\u0B35-\u0B39\u0B3D\u0B5C\u0B5D\u0B5F-\u0B61\u0B66-\u0B6F\u0B71-\u0B77\u0B83\u0B85-\u0B8A\u0B8E-\u0B90\u0B92-\u0B95\u0B99\u0B9A\u0B9C\u0B9E\u0B9F\u0BA3\u0BA4\u0BA8-\u0BAA\u0BAE-\u0BB9\u0BD0\u0BE6-\u0BF2\u0C05-\u0C0C\u0C0E-\u0C10\u0C12-\u0C28\u0C2A-\u0C39\u0C3D\u0C58-\u0C5A\u0C5C\u0C5D\u0C60\u0C61\u0C66-\u0C6F\u0C78-\u0C7E\u0C80\u0C85-\u0C8C\u0C8E-\u0C90\u0C92-\u0CA8\u0CAA-\u0CB3\u0CB5-\u0CB9\u0CBD\u0CDC-\u0CDE\u0CE0\u0CE1\u0CE6-\u0CEF\u0CF1\u0CF2\u0D04-\u0D0C\u0D0E-\u0D10\u0D12-\u0D3A\u0D3D\u0D4E\u0D54-\u0D56\u0D58-\u0D61\u0D66-\u0D78\u0D7A-\u0D7F\u0D85-\u0D96\u0D9A-\u0DB1\u0DB3-\u0DBB\u0DBD\u0DC0-\u0DC6\u0DE6-\u0DEF\u0E01-\u0E30\u0E32\u0E33\u0E40-\u0E46\u0E50-\u0E59\u0E81\u0E82\u0E84\u0E86-\u0E8A\u0E8C-\u0EA3\u0EA5\u0EA7-\u0EB0\u0EB2\u0EB3\u0EBD\u0EC0-\u0EC4\u0EC6\u0ED0-\u0ED9\u0EDC-\u0EDF\u0F00\u0F20-\u0F33\u0F40-\u0F47\u0F49-\u0F6C\u0F88-\u0F8C\u1000-\u102A\u103F-\u1049\u1050-\u1055\u105A-\u105D\u1061\u1065\u1066\u106E-\u1070\u1075-\u1081\u108E\u1090-\u1099\u10A0-\u10C5\u10C7\u10CD\u10D0-\u10FA\u10FC-\u1248\u124A-\u124D\u1250-\u1256\u1258\u125A-\u125D\u1260-\u1288\u128A-\u128D\u1290-\u12B0\u12B2-\u12B5\u12B8-\u12BE\u12C0\u12C2-\u12C5\u12C8-\u12D6\u12D8-\u1310\u1312-\u1315\u1318-\u135A\u1369-\u137C\u1380-\u138F\u13A0-\u13F5\u13F8-\u13FD\u1401-\u166C\u166F-\u167F\u1681-\u169A\u16A0-\u16EA\u16EE-\u16F8\u1700-\u1711\u171F-\u1731\u1740-\u1751\u1760-\u176C\u176E-\u1770\u1780-\u17B3\u17D7\u17DC\u17E0-\u17E9\u17F0-\u17F9\u1810-\u1819\u1820-\u1878\u1880-\u1884\u1887-\u18A8\u18AA\u18B0-\u18F5\u1900-\u191E\u1946-\u196D\u1970-\u1974\u1980-\u19AB\u19B0-\u19C9\u19D0-\u19DA\u1A00-\u1A16\u1A20-\u1A54\u1A80-\u1A89\u1A90-\u1A99\u1AA7\u1B05-\u1B33\u1B45-\u1B4C\u1B50-\u1B59\u1B83-\u1BA0\u1BAE-\u1BE5\u1C00-\u1C23\u1C40-\u1C49\u1C4D-\u1C7D\u1C80-\u1C8A\u1C90-\u1CBA\u1CBD-\u1CBF\u1CE9-\u1CEC\u1CEE-\u1CF3\u1CF5\u1CF6\u1CFA\u1D00-\u1DBF\u1E00-\u1F15\u1F18-\u1F1D\u1F20-\u1F45\u1F48-\u1F4D\u1F50-\u1F57\u1F59\u1F5B\u1F5D\u1F5F-\u1F7D\u1F80-\u1FB4\u1FB6-\u1FBC\u1FBE\u1FC2-\u1FC4\u1FC6-\u1FCC\u1FD0-\u1FD3\u1FD6-\u1FDB\u1FE0-\u1FEC\u1FF2-\u1FF4\u1FF6-\u1FFC\u2070\u2071\u2074-\u2079\u207F-\u2089\u208F-\u209F\u2102\u2107\u210A-\u2113\u2115\u2119-\u211D\u2124\u2126\u2128\u212A-\u212D\u212F-\u2139\u213C-\u213F\u2145-\u2149\u214E\u2150-\u2189\u2460-\u249B\u24EA-\u24FF\u2776-\u2793\u2C00-\u2CE4\u2CEB-\u2CEE\u2CF2\u2CF3\u2CFD\u2D00-\u2D25\u2D27\u2D2D\u2D30-\u2D67\u2D6F\u2D80-\u2D96\u2DA0-\u2DA6\u2DA8-\u2DAE\u2DB0-\u2DB6\u2DB8-\u2DBE\u2DC0-\u2DC6\u2DC8-\u2DCE\u2DD0-\u2DD6\u2DD8-\u2DDE\u2E2F\u3005-\u3007\u3021-\u3029\u3031-\u3035\u3038-\u303C\u3041-\u3096\u309D-\u309F\u30A1-\u30FA\u30FC-\u30FF\u3105-\u312F\u3131-\u318E\u3192-\u3195\u31A0-\u31BF\u31F0-\u31FF\u3220-\u3229\u3248-\u324F\u3251-\u325F\u3280-\u3289\u32B1-\u32BF\u3400-\u4DBF\u4E00-\uA48C\uA4D0-\uA4FD\uA500-\uA60C\uA610-\uA62B\uA640-\uA66E\uA67F-\uA69D\uA6A0-\uA6EF\uA717-\uA71F\uA722-\uA788\uA78B-\uA7DD\uA7E2\uA7F1-\uA801\uA803-\uA805\uA807-\uA80A\uA80C-\uA822\uA830-\uA835\uA840-\uA873\uA882-\uA8B3\uA8D0-\uA8D9\uA8F2-\uA8F7\uA8FB\uA8FD\uA8FE\uA900-\uA925\uA930-\uA946\uA960-\uA97C\uA984-\uA9B2\uA9CF-\uA9D9\uA9E0-\uA9E4\uA9E6-\uA9FE\uAA00-\uAA28\uAA40-\uAA42\uAA44-\uAA4B\uAA50-\uAA59\uAA60-\uAA76\uAA7A\uAA7E-\uAAAF\uAAB1\uAAB5\uAAB6\uAAB9-\uAABD\uAAC0\uAAC2\uAADB-\uAADD\uAAE0-\uAAEA\uAAF2-\uAAF4\uAB01-\uAB06\uAB09-\uAB0E\uAB11-\uAB16\uAB20-\uAB26\uAB28-\uAB2E\uAB30-\uAB5A\uAB5C-\uAB69\uAB6C\uAB6D\uAB70-\uABE2\uABF0-\uABF9\uAC00-\uD7A3\uD7B0-\uD7C6\uD7CB-\uD7FB\uF900-\uFA6D\uFA70-\uFAD9\uFB00-\uFB06\uFB13-\uFB17\uFB1D\uFB1F-\uFB28\uFB2A-\uFB36\uFB38-\uFB3C\uFB3E\uFB40\uFB41\uFB43\uFB44\uFB46-\uFBB1\uFBD3-\uFD3D\uFD50-\uFD8F\uFD92-\uFDC7\uFDF0-\uFDFB\uFE70-\uFE74\uFE76-\uFEFC\uFF10-\uFF19\uFF21-\uFF3A\uFF41-\uFF5A\uFF66-\uFFBE\uFFC2-\uFFC7\uFFCA-\uFFCF\uFFD2-\uFFD7\uFFDA-\uFFDC\u{10000}-\u{1000B}\u{1000D}-\u{10026}\u{10028}-\u{1003A}\u{1003C}\u{1003D}\u{1003F}-\u{1004D}\u{10050}-\u{1005D}\u{10080}-\u{100FA}\u{10107}-\u{10133}\u{10140}-\u{10178}\u{1018A}\u{1018B}\u{10280}-\u{1029C}\u{102A0}-\u{102D0}\u{102E1}-\u{102FB}\u{10300}-\u{10323}\u{1032D}-\u{1034A}\u{10350}-\u{10375}\u{10380}-\u{1039D}\u{103A0}-\u{103C3}\u{103C8}-\u{103CF}\u{103D1}-\u{103D5}\u{10400}-\u{1049D}\u{104A0}-\u{104A9}\u{104B0}-\u{104D3}\u{104D8}-\u{104FB}\u{10500}-\u{10527}\u{10530}-\u{10563}\u{10570}-\u{1057A}\u{1057C}-\u{1058A}\u{1058C}-\u{10592}\u{10594}\u{10595}\u{10597}-\u{105A1}\u{105A3}-\u{105B1}\u{105B3}-\u{105B9}\u{105BB}\u{105BC}\u{105C0}-\u{105F3}\u{10600}-\u{10736}\u{10740}-\u{10755}\u{10760}-\u{10767}\u{10780}-\u{10785}\u{10787}-\u{107B0}\u{107B2}-\u{107BF}\u{10800}-\u{10805}\u{10808}\u{1080A}-\u{10835}\u{10837}\u{10838}\u{1083C}\u{1083F}-\u{10855}\u{10858}-\u{10876}\u{10879}-\u{1089E}\u{108A7}-\u{108AF}\u{108E0}-\u{108F2}\u{108F4}\u{108F5}\u{108FB}-\u{1091B}\u{10920}-\u{10939}\u{10940}-\u{10959}\u{10980}-\u{109B7}\u{109BC}-\u{109CF}\u{109D2}-\u{10A00}\u{10A10}-\u{10A13}\u{10A15}-\u{10A17}\u{10A19}-\u{10A35}\u{10A40}-\u{10A48}\u{10A60}-\u{10A7E}\u{10A80}-\u{10A9F}\u{10AC0}-\u{10AC7}\u{10AC9}-\u{10AE4}\u{10AEB}-\u{10AEF}\u{10B00}-\u{10B35}\u{10B40}-\u{10B55}\u{10B58}-\u{10B72}\u{10B78}-\u{10B91}\u{10BA9}-\u{10BAF}\u{10C00}-\u{10C48}\u{10C80}-\u{10CB2}\u{10CC0}-\u{10CF2}\u{10CFA}-\u{10D23}\u{10D30}-\u{10D39}\u{10D40}-\u{10D65}\u{10D6F}-\u{10D85}\u{10E60}-\u{10E7E}\u{10E80}-\u{10EA9}\u{10EB0}\u{10EB1}\u{10EC2}-\u{10EC7}\u{10ED9}-\u{10EEE}\u{10F00}-\u{10F27}\u{10F30}-\u{10F45}\u{10F51}-\u{10F54}\u{10F70}-\u{10F81}\u{10FB0}-\u{10FCB}\u{10FE0}-\u{10FF6}\u{11003}-\u{11037}\u{11052}-\u{1106F}\u{11071}\u{11072}\u{11075}\u{11083}-\u{110AF}\u{110D0}-\u{110E8}\u{110F0}-\u{110F9}\u{11103}-\u{11126}\u{11136}-\u{1113F}\u{11144}\u{11147}\u{11150}-\u{11172}\u{11176}\u{11183}-\u{111B2}\u{111C1}-\u{111C4}\u{111D0}-\u{111DA}\u{111DC}\u{111E1}-\u{111F4}\u{11200}-\u{11211}\u{11213}-\u{1122B}\u{1123F}\u{11240}\u{11280}-\u{11286}\u{11288}\u{1128A}-\u{1128D}\u{1128F}-\u{1129D}\u{1129F}-\u{112A8}\u{112B0}-\u{112DE}\u{112F0}-\u{112F9}\u{11305}-\u{1130C}\u{1130F}\u{11310}\u{11313}-\u{11328}\u{1132A}-\u{11330}\u{11332}\u{11333}\u{11335}-\u{11339}\u{1133D}\u{11350}\u{1135D}-\u{11361}\u{11380}-\u{11389}\u{1138B}\u{1138E}\u{11390}-\u{113B5}\u{113B7}\u{113D1}\u{113D3}\u{11400}-\u{11434}\u{11447}-\u{1144A}\u{11450}-\u{11459}\u{1145F}-\u{11461}\u{11480}-\u{114AF}\u{114C4}\u{114C5}\u{114C7}\u{114D0}-\u{114D9}\u{11580}-\u{115AE}\u{115D8}-\u{115DB}\u{11600}-\u{1162F}\u{11644}\u{11650}-\u{11659}\u{11680}-\u{116AA}\u{116B8}\u{116C0}-\u{116C9}\u{116D0}-\u{116E3}\u{11700}-\u{1171A}\u{11730}-\u{1173B}\u{11740}-\u{11746}\u{11800}-\u{1182B}\u{118A0}-\u{118F2}\u{118FF}-\u{11906}\u{11909}\u{1190C}-\u{11913}\u{11915}\u{11916}\u{11918}-\u{1192F}\u{1193F}\u{11941}\u{11950}-\u{11959}\u{119A0}-\u{119A7}\u{119AA}-\u{119D0}\u{119E1}\u{119E3}\u{11A00}\u{11A0B}-\u{11A32}\u{11A3A}\u{11A50}\u{11A5C}-\u{11A89}\u{11A9D}\u{11AB0}-\u{11AF8}\u{11B0A}\u{11BC0}-\u{11BE0}\u{11BF0}-\u{11BF9}\u{11C00}-\u{11C08}\u{11C0A}-\u{11C2E}\u{11C40}\u{11C50}-\u{11C6C}\u{11C72}-\u{11C8F}\u{11D00}-\u{11D06}\u{11D08}\u{11D09}\u{11D0B}-\u{11D30}\u{11D46}\u{11D50}-\u{11D59}\u{11D60}-\u{11D65}\u{11D67}\u{11D68}\u{11D6A}-\u{11D89}\u{11D98}\u{11DA0}-\u{11DA9}\u{11DB0}-\u{11DDB}\u{11DE0}-\u{11DE9}\u{11DF1}\u{11EE0}-\u{11EF2}\u{11F02}\u{11F04}-\u{11F10}\u{11F12}-\u{11F33}\u{11F50}-\u{11F59}\u{11FB0}\u{11FC0}-\u{11FD4}\u{12000}-\u{12399}\u{12400}-\u{1246F}\u{12475}-\u{12543}\u{12550}-\u{12686}\u{12F90}-\u{12FF0}\u{13000}-\u{1342F}\u{13441}-\u{13446}\u{13460}-\u{143FA}\u{14400}-\u{14646}\u{16100}-\u{1611D}\u{16130}-\u{16139}\u{16800}-\u{16A38}\u{16A40}-\u{16A5E}\u{16A60}-\u{16A69}\u{16A70}-\u{16ABE}\u{16AC0}-\u{16AC9}\u{16AD0}-\u{16AED}\u{16B00}-\u{16B2F}\u{16B40}-\u{16B43}\u{16B50}-\u{16B59}\u{16B5B}-\u{16B61}\u{16B63}-\u{16B77}\u{16B7D}-\u{16B8F}\u{16D40}-\u{16D6C}\u{16D70}-\u{16D79}\u{16E40}-\u{16E96}\u{16EA0}-\u{16EB8}\u{16EBB}-\u{16ED3}\u{16F00}-\u{16F4A}\u{16F50}\u{16F93}-\u{16F9F}\u{16FE0}\u{16FE1}\u{16FE3}\u{16FF2}-\u{16FF6}\u{17000}-\u{18CDA}\u{18CFF}-\u{18D20}\u{18D80}-\u{18DF2}\u{18E00}-\u{19191}\u{191A0}-\u{191D2}\u{1AFF0}-\u{1AFF3}\u{1AFF5}-\u{1AFFB}\u{1AFFD}\u{1AFFE}\u{1B000}-\u{1B128}\u{1B132}\u{1B150}-\u{1B152}\u{1B155}\u{1B164}-\u{1B168}\u{1B170}-\u{1B2FB}\u{1BC00}-\u{1BC6A}\u{1BC70}-\u{1BC7C}\u{1BC80}-\u{1BC88}\u{1BC90}-\u{1BC99}\u{1CCF0}-\u{1CCF9}\u{1D2C0}-\u{1D2D3}\u{1D2E0}-\u{1D2F3}\u{1D360}-\u{1D378}\u{1D400}-\u{1D454}\u{1D456}-\u{1D49C}\u{1D49E}\u{1D49F}\u{1D4A2}\u{1D4A5}\u{1D4A6}\u{1D4A9}-\u{1D4AC}\u{1D4AE}-\u{1D4B9}\u{1D4BB}\u{1D4BD}-\u{1D4C3}\u{1D4C5}-\u{1D505}\u{1D507}-\u{1D50A}\u{1D50D}-\u{1D514}\u{1D516}-\u{1D51C}\u{1D51E}-\u{1D539}\u{1D53B}-\u{1D53E}\u{1D540}-\u{1D544}\u{1D546}\u{1D54A}-\u{1D550}\u{1D552}-\u{1D6A6}\u{1D6A8}-\u{1D6C0}\u{1D6C2}-\u{1D6DA}\u{1D6DC}-\u{1D6FA}\u{1D6FC}-\u{1D714}\u{1D716}-\u{1D734}\u{1D736}-\u{1D74E}\u{1D750}-\u{1D76E}\u{1D770}-\u{1D788}\u{1D78A}-\u{1D7A8}\u{1D7AA}-\u{1D7C2}\u{1D7C4}-\u{1D7CB}\u{1D7CE}-\u{1D7FF}\u{1DF00}-\u{1DF81}\u{1DF90}-\u{1DF96}\u{1DFCD}-\u{1DFFF}\u{1E030}-\u{1E06D}\u{1E100}-\u{1E12C}\u{1E137}-\u{1E13D}\u{1E140}-\u{1E149}\u{1E14E}\u{1E290}-\u{1E2AD}\u{1E2C0}-\u{1E2EB}\u{1E2F0}-\u{1E2F9}\u{1E4D0}-\u{1E4EB}\u{1E4F0}-\u{1E4F9}\u{1E5D0}-\u{1E5ED}\u{1E5F0}-\u{1E5FA}\u{1E6C0}-\u{1E6DE}\u{1E6E0}-\u{1E6E2}\u{1E6E4}\u{1E6E5}\u{1E6E7}-\u{1E6ED}\u{1E6F0}-\u{1E6F4}\u{1E6FE}\u{1E6FF}\u{1E7E0}-\u{1E7E6}\u{1E7E8}-\u{1E7EB}\u{1E7ED}\u{1E7EE}\u{1E7F0}-\u{1E7FE}\u{1E800}-\u{1E8C4}\u{1E8C7}-\u{1E8CF}\u{1E900}-\u{1E943}\u{1E94B}\u{1E950}-\u{1E959}\u{1EC71}-\u{1ECAB}\u{1ECAD}-\u{1ECAF}\u{1ECB1}-\u{1ECB4}\u{1ED01}-\u{1ED2D}\u{1ED2F}-\u{1ED3D}\u{1EE00}-\u{1EE03}\u{1EE05}-\u{1EE1F}\u{1EE21}\u{1EE22}\u{1EE24}\u{1EE27}\u{1EE29}-\u{1EE32}\u{1EE34}-\u{1EE37}\u{1EE39}\u{1EE3B}\u{1EE42}\u{1EE47}\u{1EE49}\u{1EE4B}\u{1EE4D}-\u{1EE4F}\u{1EE51}\u{1EE52}\u{1EE54}\u{1EE57}\u{1EE59}\u{1EE5B}\u{1EE5D}\u{1EE5F}\u{1EE61}\u{1EE62}\u{1EE64}\u{1EE67}-\u{1EE6A}\u{1EE6C}-\u{1EE72}\u{1EE74}-\u{1EE77}\u{1EE79}-\u{1EE7C}\u{1EE7E}\u{1EE80}-\u{1EE89}\u{1EE8B}-\u{1EE9B}\u{1EEA1}-\u{1EEA3}\u{1EEA5}-\u{1EEA9}\u{1EEAB}-\u{1EEBB}\u{1F100}-\u{1F10C}\u{1FBF0}-\u{1FBF9}\u{20000}-\u{2A6DF}\u{2A700}-\u{2B81E}\u{2B820}-\u{2CEAD}\u{2CEB0}-\u{2EBE0}\u{2EBF0}-\u{2EE5D}\u{2F800}-\u{2FA1D}\u{30000}-\u{3134A}\u{31350}-\u{33479}\u{3D000}-\u{3FC3F}]/gu, ""), q = flat(o.q || "");
    const add = EXTRA.filter((e) => (q ? q.length >= 3 && flat(e.name).includes(q) && (!o.cc || e.cc === o.cc) : e.cc === o.cc) && !list.some((s) => (!s.cc || s.cc === e.cc) && flat(s.name).includes(flat(e.name))));
    const top = (e) => q && flat(e.name).startsWith(q);
    if (add.filter(top).length > 5) return list.concat(add);
    return add.filter(top).concat(list, add.filter((e) => !top(e)));
  }
  const ALIAS = { PL: "warsaw=Warszawa,trojmiasto=Gdańsk", DE: "munich=München,nuremberg=Nürnberg,hanover=Hannover,cologne=Köln,frankfurt=Frankfurt am Main", AT: "vienna=Wien", CZ: "prague=Praha", IT: "rome=Roma,milan=Milano,naples=Napoli,turin=Torino,florence=Firenze,venice=Venezia,genoa=Genova", PT: "lisbon=Lisboa", ES: "seville=Sevilla", DK: "copenhagen=København", BE: "brussels=Bruxelles,brussel=Bruxelles,antwerp=Antwerpen,ghent=Gent", NL: "the hague=Den Haag", RO: "bucharest=București", RS: "belgrade=Beograd", SE: "gothenburg=Göteborg", GR: "αθηνα=Athens,athina=Athens", RU: "москва=Moscow,moskva=Moscow,санкт петербург=Saint Petersburg,екатеринбург=Yekaterinburg,новосибирск=Novosibirsk,казань=Kazan", UA: "київ=Kyiv,киев=Kyiv,kiev=Kyiv,львів=Lviv,харків=Kharkiv,одеса=Odessa,odesa=Odessa", CH: "geneva=Genève", MX: "cdmx=Mexico City,ciudad de mexico=Mexico City", US: "nyc=New York City,new york=New York City,washington dc=Washington" };
  const COMMON = new Set("radio|nowe|nowa|nowy|dobra|dobre|most|police|best|love|mobile|orange|paradise|hope|star|central|union|energy|reading|bath|sale|bar|nova|victoria|independence|liberty|surprise|enterprise|concord|aurora|melody|classic|hits|gold|international|national|city|music|live|rock|jazz|dance|club|euro|europa|maria|media|world|global|sport|sports|alternative|american|santa|san|college|university|country|folk|opera|campus|zone|power|magic|kiss|virgin|heart|smooth|capital|metro|planet|channel|power|fresno fm|hit|max|sun|moon|eden|normal|gospel|christian|salem|zion|bethel|jordan|rio|plus|zet|melo|wave|sea|beach|river|valley|lake|park|hill|spring|summer|winter|gold coast|temple|mission|bell|cross|marl|unna|male|same|nice fm|chill|deep|house|trance|lounge|mix|top|one|first|unity|pioneer|garden|centro|colon|bravo|alba|progreso|libertad|esperanza|america|estrella|la union|nacional|universal|juventud".split("|"));
  const MIDDLE = { PL: [51.92, 19.15] };
  const CAPITAL = { "Dolnośląskie": "Wrocław", "Kujawsko-pomorskie": "Bydgoszcz", "Lubelskie": "Lublin", "Lubuskie": "Zielona Góra", "Łódzkie": "Łódź", "Małopolskie": "Kraków", "Mazowieckie": "Warszawa", "Opolskie": "Opole", "Podkarpackie": "Rzeszów", "Podlaskie": "Białystok", "Pomorskie": "Gdańsk", "Śląskie": "Katowice", "Świętokrzyskie": "Kielce", "Warmińsko-mazurskie": "Olsztyn", "Wielkopolskie": "Poznań", "Zachodniopomorskie": "Szczecin" };
  const cityMaps = /* @__PURE__ */ new Map(), plain = (s) => clean(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ł/gi, "l").replace(/ß/g, "ss").replace(/ø/gi, "o").toLowerCase().replace(/[^0-9A-Za-z\xAA\xB2\xB3\xB5\xB9\xBA\xBC-\xBE\xC0-\xD6\xD8-\xF6\xF8-\u02C1\u02C6-\u02D1\u02E0-\u02E4\u02EC\u02EE\u0370-\u0374\u0376\u0377\u037A-\u037D\u037F\u0386\u0388-\u038A\u038C\u038E-\u03A1\u03A3-\u03F5\u03F7-\u0481\u048A-\u052F\u0531-\u0556\u0558\u0559\u0560-\u0588\u058B\u058C\u05D0-\u05EA\u05EF-\u05F2\u0620-\u064A\u0660-\u0669\u066E\u066F\u0671-\u06D3\u06D5\u06E5\u06E6\u06EE-\u06FC\u06FF\u0710\u0712-\u072F\u074D-\u07A5\u07B1\u07C0-\u07EA\u07F4\u07F5\u07FA\u0800-\u0815\u081A\u0824\u0828\u0840-\u0858\u0860-\u086A\u0870-\u0887\u0889-\u088F\u08A0-\u08C9\u0904-\u0939\u093D\u0950\u0958-\u0961\u0966-\u096F\u0971-\u0980\u0985-\u098C\u098F\u0990\u0993-\u09A8\u09AA-\u09B0\u09B2\u09B6-\u09B9\u09BD\u09CE\u09DC\u09DD\u09DF-\u09E1\u09E6-\u09F1\u09F4-\u09F9\u09FC\u0A05-\u0A0A\u0A0F\u0A10\u0A13-\u0A28\u0A2A-\u0A30\u0A32\u0A33\u0A35\u0A36\u0A38\u0A39\u0A59-\u0A5C\u0A5E\u0A66-\u0A6F\u0A72-\u0A74\u0A85-\u0A8D\u0A8F-\u0A91\u0A93-\u0AA8\u0AAA-\u0AB0\u0AB2\u0AB3\u0AB5-\u0AB9\u0ABD\u0AD0\u0AE0\u0AE1\u0AE6-\u0AEF\u0AF9\u0B05-\u0B0C\u0B0F\u0B10\u0B13-\u0B28\u0B2A-\u0B30\u0B32\u0B33\u0B35-\u0B39\u0B3D\u0B5C\u0B5D\u0B5F-\u0B61\u0B66-\u0B6F\u0B71-\u0B77\u0B83\u0B85-\u0B8A\u0B8E-\u0B90\u0B92-\u0B95\u0B99\u0B9A\u0B9C\u0B9E\u0B9F\u0BA3\u0BA4\u0BA8-\u0BAA\u0BAE-\u0BB9\u0BD0\u0BE6-\u0BF2\u0C05-\u0C0C\u0C0E-\u0C10\u0C12-\u0C28\u0C2A-\u0C39\u0C3D\u0C58-\u0C5A\u0C5C\u0C5D\u0C60\u0C61\u0C66-\u0C6F\u0C78-\u0C7E\u0C80\u0C85-\u0C8C\u0C8E-\u0C90\u0C92-\u0CA8\u0CAA-\u0CB3\u0CB5-\u0CB9\u0CBD\u0CDC-\u0CDE\u0CE0\u0CE1\u0CE6-\u0CEF\u0CF1\u0CF2\u0D04-\u0D0C\u0D0E-\u0D10\u0D12-\u0D3A\u0D3D\u0D4E\u0D54-\u0D56\u0D58-\u0D61\u0D66-\u0D78\u0D7A-\u0D7F\u0D85-\u0D96\u0D9A-\u0DB1\u0DB3-\u0DBB\u0DBD\u0DC0-\u0DC6\u0DE6-\u0DEF\u0E01-\u0E30\u0E32\u0E33\u0E40-\u0E46\u0E50-\u0E59\u0E81\u0E82\u0E84\u0E86-\u0E8A\u0E8C-\u0EA3\u0EA5\u0EA7-\u0EB0\u0EB2\u0EB3\u0EBD\u0EC0-\u0EC4\u0EC6\u0ED0-\u0ED9\u0EDC-\u0EDF\u0F00\u0F20-\u0F33\u0F40-\u0F47\u0F49-\u0F6C\u0F88-\u0F8C\u1000-\u102A\u103F-\u1049\u1050-\u1055\u105A-\u105D\u1061\u1065\u1066\u106E-\u1070\u1075-\u1081\u108E\u1090-\u1099\u10A0-\u10C5\u10C7\u10CD\u10D0-\u10FA\u10FC-\u1248\u124A-\u124D\u1250-\u1256\u1258\u125A-\u125D\u1260-\u1288\u128A-\u128D\u1290-\u12B0\u12B2-\u12B5\u12B8-\u12BE\u12C0\u12C2-\u12C5\u12C8-\u12D6\u12D8-\u1310\u1312-\u1315\u1318-\u135A\u1369-\u137C\u1380-\u138F\u13A0-\u13F5\u13F8-\u13FD\u1401-\u166C\u166F-\u167F\u1681-\u169A\u16A0-\u16EA\u16EE-\u16F8\u1700-\u1711\u171F-\u1731\u1740-\u1751\u1760-\u176C\u176E-\u1770\u1780-\u17B3\u17D7\u17DC\u17E0-\u17E9\u17F0-\u17F9\u1810-\u1819\u1820-\u1878\u1880-\u1884\u1887-\u18A8\u18AA\u18B0-\u18F5\u1900-\u191E\u1946-\u196D\u1970-\u1974\u1980-\u19AB\u19B0-\u19C9\u19D0-\u19DA\u1A00-\u1A16\u1A20-\u1A54\u1A80-\u1A89\u1A90-\u1A99\u1AA7\u1B05-\u1B33\u1B45-\u1B4C\u1B50-\u1B59\u1B83-\u1BA0\u1BAE-\u1BE5\u1C00-\u1C23\u1C40-\u1C49\u1C4D-\u1C7D\u1C80-\u1C8A\u1C90-\u1CBA\u1CBD-\u1CBF\u1CE9-\u1CEC\u1CEE-\u1CF3\u1CF5\u1CF6\u1CFA\u1D00-\u1DBF\u1E00-\u1F15\u1F18-\u1F1D\u1F20-\u1F45\u1F48-\u1F4D\u1F50-\u1F57\u1F59\u1F5B\u1F5D\u1F5F-\u1F7D\u1F80-\u1FB4\u1FB6-\u1FBC\u1FBE\u1FC2-\u1FC4\u1FC6-\u1FCC\u1FD0-\u1FD3\u1FD6-\u1FDB\u1FE0-\u1FEC\u1FF2-\u1FF4\u1FF6-\u1FFC\u2070\u2071\u2074-\u2079\u207F-\u2089\u208F-\u209F\u2102\u2107\u210A-\u2113\u2115\u2119-\u211D\u2124\u2126\u2128\u212A-\u212D\u212F-\u2139\u213C-\u213F\u2145-\u2149\u214E\u2150-\u2189\u2460-\u249B\u24EA-\u24FF\u2776-\u2793\u2C00-\u2CE4\u2CEB-\u2CEE\u2CF2\u2CF3\u2CFD\u2D00-\u2D25\u2D27\u2D2D\u2D30-\u2D67\u2D6F\u2D80-\u2D96\u2DA0-\u2DA6\u2DA8-\u2DAE\u2DB0-\u2DB6\u2DB8-\u2DBE\u2DC0-\u2DC6\u2DC8-\u2DCE\u2DD0-\u2DD6\u2DD8-\u2DDE\u2E2F\u3005-\u3007\u3021-\u3029\u3031-\u3035\u3038-\u303C\u3041-\u3096\u309D-\u309F\u30A1-\u30FA\u30FC-\u30FF\u3105-\u312F\u3131-\u318E\u3192-\u3195\u31A0-\u31BF\u31F0-\u31FF\u3220-\u3229\u3248-\u324F\u3251-\u325F\u3280-\u3289\u32B1-\u32BF\u3400-\u4DBF\u4E00-\uA48C\uA4D0-\uA4FD\uA500-\uA60C\uA610-\uA62B\uA640-\uA66E\uA67F-\uA69D\uA6A0-\uA6EF\uA717-\uA71F\uA722-\uA788\uA78B-\uA7DD\uA7E2\uA7F1-\uA801\uA803-\uA805\uA807-\uA80A\uA80C-\uA822\uA830-\uA835\uA840-\uA873\uA882-\uA8B3\uA8D0-\uA8D9\uA8F2-\uA8F7\uA8FB\uA8FD\uA8FE\uA900-\uA925\uA930-\uA946\uA960-\uA97C\uA984-\uA9B2\uA9CF-\uA9D9\uA9E0-\uA9E4\uA9E6-\uA9FE\uAA00-\uAA28\uAA40-\uAA42\uAA44-\uAA4B\uAA50-\uAA59\uAA60-\uAA76\uAA7A\uAA7E-\uAAAF\uAAB1\uAAB5\uAAB6\uAAB9-\uAABD\uAAC0\uAAC2\uAADB-\uAADD\uAAE0-\uAAEA\uAAF2-\uAAF4\uAB01-\uAB06\uAB09-\uAB0E\uAB11-\uAB16\uAB20-\uAB26\uAB28-\uAB2E\uAB30-\uAB5A\uAB5C-\uAB69\uAB6C\uAB6D\uAB70-\uABE2\uABF0-\uABF9\uAC00-\uD7A3\uD7B0-\uD7C6\uD7CB-\uD7FB\uF900-\uFA6D\uFA70-\uFAD9\uFB00-\uFB06\uFB13-\uFB17\uFB1D\uFB1F-\uFB28\uFB2A-\uFB36\uFB38-\uFB3C\uFB3E\uFB40\uFB41\uFB43\uFB44\uFB46-\uFBB1\uFBD3-\uFD3D\uFD50-\uFD8F\uFD92-\uFDC7\uFDF0-\uFDFB\uFE70-\uFE74\uFE76-\uFEFC\uFF10-\uFF19\uFF21-\uFF3A\uFF41-\uFF5A\uFF66-\uFFBE\uFFC2-\uFFC7\uFFCA-\uFFCF\uFFD2-\uFFD7\uFFDA-\uFFDC\u{10000}-\u{1000B}\u{1000D}-\u{10026}\u{10028}-\u{1003A}\u{1003C}\u{1003D}\u{1003F}-\u{1004D}\u{10050}-\u{1005D}\u{10080}-\u{100FA}\u{10107}-\u{10133}\u{10140}-\u{10178}\u{1018A}\u{1018B}\u{10280}-\u{1029C}\u{102A0}-\u{102D0}\u{102E1}-\u{102FB}\u{10300}-\u{10323}\u{1032D}-\u{1034A}\u{10350}-\u{10375}\u{10380}-\u{1039D}\u{103A0}-\u{103C3}\u{103C8}-\u{103CF}\u{103D1}-\u{103D5}\u{10400}-\u{1049D}\u{104A0}-\u{104A9}\u{104B0}-\u{104D3}\u{104D8}-\u{104FB}\u{10500}-\u{10527}\u{10530}-\u{10563}\u{10570}-\u{1057A}\u{1057C}-\u{1058A}\u{1058C}-\u{10592}\u{10594}\u{10595}\u{10597}-\u{105A1}\u{105A3}-\u{105B1}\u{105B3}-\u{105B9}\u{105BB}\u{105BC}\u{105C0}-\u{105F3}\u{10600}-\u{10736}\u{10740}-\u{10755}\u{10760}-\u{10767}\u{10780}-\u{10785}\u{10787}-\u{107B0}\u{107B2}-\u{107BF}\u{10800}-\u{10805}\u{10808}\u{1080A}-\u{10835}\u{10837}\u{10838}\u{1083C}\u{1083F}-\u{10855}\u{10858}-\u{10876}\u{10879}-\u{1089E}\u{108A7}-\u{108AF}\u{108E0}-\u{108F2}\u{108F4}\u{108F5}\u{108FB}-\u{1091B}\u{10920}-\u{10939}\u{10940}-\u{10959}\u{10980}-\u{109B7}\u{109BC}-\u{109CF}\u{109D2}-\u{10A00}\u{10A10}-\u{10A13}\u{10A15}-\u{10A17}\u{10A19}-\u{10A35}\u{10A40}-\u{10A48}\u{10A60}-\u{10A7E}\u{10A80}-\u{10A9F}\u{10AC0}-\u{10AC7}\u{10AC9}-\u{10AE4}\u{10AEB}-\u{10AEF}\u{10B00}-\u{10B35}\u{10B40}-\u{10B55}\u{10B58}-\u{10B72}\u{10B78}-\u{10B91}\u{10BA9}-\u{10BAF}\u{10C00}-\u{10C48}\u{10C80}-\u{10CB2}\u{10CC0}-\u{10CF2}\u{10CFA}-\u{10D23}\u{10D30}-\u{10D39}\u{10D40}-\u{10D65}\u{10D6F}-\u{10D85}\u{10E60}-\u{10E7E}\u{10E80}-\u{10EA9}\u{10EB0}\u{10EB1}\u{10EC2}-\u{10EC7}\u{10ED9}-\u{10EEE}\u{10F00}-\u{10F27}\u{10F30}-\u{10F45}\u{10F51}-\u{10F54}\u{10F70}-\u{10F81}\u{10FB0}-\u{10FCB}\u{10FE0}-\u{10FF6}\u{11003}-\u{11037}\u{11052}-\u{1106F}\u{11071}\u{11072}\u{11075}\u{11083}-\u{110AF}\u{110D0}-\u{110E8}\u{110F0}-\u{110F9}\u{11103}-\u{11126}\u{11136}-\u{1113F}\u{11144}\u{11147}\u{11150}-\u{11172}\u{11176}\u{11183}-\u{111B2}\u{111C1}-\u{111C4}\u{111D0}-\u{111DA}\u{111DC}\u{111E1}-\u{111F4}\u{11200}-\u{11211}\u{11213}-\u{1122B}\u{1123F}\u{11240}\u{11280}-\u{11286}\u{11288}\u{1128A}-\u{1128D}\u{1128F}-\u{1129D}\u{1129F}-\u{112A8}\u{112B0}-\u{112DE}\u{112F0}-\u{112F9}\u{11305}-\u{1130C}\u{1130F}\u{11310}\u{11313}-\u{11328}\u{1132A}-\u{11330}\u{11332}\u{11333}\u{11335}-\u{11339}\u{1133D}\u{11350}\u{1135D}-\u{11361}\u{11380}-\u{11389}\u{1138B}\u{1138E}\u{11390}-\u{113B5}\u{113B7}\u{113D1}\u{113D3}\u{11400}-\u{11434}\u{11447}-\u{1144A}\u{11450}-\u{11459}\u{1145F}-\u{11461}\u{11480}-\u{114AF}\u{114C4}\u{114C5}\u{114C7}\u{114D0}-\u{114D9}\u{11580}-\u{115AE}\u{115D8}-\u{115DB}\u{11600}-\u{1162F}\u{11644}\u{11650}-\u{11659}\u{11680}-\u{116AA}\u{116B8}\u{116C0}-\u{116C9}\u{116D0}-\u{116E3}\u{11700}-\u{1171A}\u{11730}-\u{1173B}\u{11740}-\u{11746}\u{11800}-\u{1182B}\u{118A0}-\u{118F2}\u{118FF}-\u{11906}\u{11909}\u{1190C}-\u{11913}\u{11915}\u{11916}\u{11918}-\u{1192F}\u{1193F}\u{11941}\u{11950}-\u{11959}\u{119A0}-\u{119A7}\u{119AA}-\u{119D0}\u{119E1}\u{119E3}\u{11A00}\u{11A0B}-\u{11A32}\u{11A3A}\u{11A50}\u{11A5C}-\u{11A89}\u{11A9D}\u{11AB0}-\u{11AF8}\u{11B0A}\u{11BC0}-\u{11BE0}\u{11BF0}-\u{11BF9}\u{11C00}-\u{11C08}\u{11C0A}-\u{11C2E}\u{11C40}\u{11C50}-\u{11C6C}\u{11C72}-\u{11C8F}\u{11D00}-\u{11D06}\u{11D08}\u{11D09}\u{11D0B}-\u{11D30}\u{11D46}\u{11D50}-\u{11D59}\u{11D60}-\u{11D65}\u{11D67}\u{11D68}\u{11D6A}-\u{11D89}\u{11D98}\u{11DA0}-\u{11DA9}\u{11DB0}-\u{11DDB}\u{11DE0}-\u{11DE9}\u{11DF1}\u{11EE0}-\u{11EF2}\u{11F02}\u{11F04}-\u{11F10}\u{11F12}-\u{11F33}\u{11F50}-\u{11F59}\u{11FB0}\u{11FC0}-\u{11FD4}\u{12000}-\u{12399}\u{12400}-\u{1246F}\u{12475}-\u{12543}\u{12550}-\u{12686}\u{12F90}-\u{12FF0}\u{13000}-\u{1342F}\u{13441}-\u{13446}\u{13460}-\u{143FA}\u{14400}-\u{14646}\u{16100}-\u{1611D}\u{16130}-\u{16139}\u{16800}-\u{16A38}\u{16A40}-\u{16A5E}\u{16A60}-\u{16A69}\u{16A70}-\u{16ABE}\u{16AC0}-\u{16AC9}\u{16AD0}-\u{16AED}\u{16B00}-\u{16B2F}\u{16B40}-\u{16B43}\u{16B50}-\u{16B59}\u{16B5B}-\u{16B61}\u{16B63}-\u{16B77}\u{16B7D}-\u{16B8F}\u{16D40}-\u{16D6C}\u{16D70}-\u{16D79}\u{16E40}-\u{16E96}\u{16EA0}-\u{16EB8}\u{16EBB}-\u{16ED3}\u{16F00}-\u{16F4A}\u{16F50}\u{16F93}-\u{16F9F}\u{16FE0}\u{16FE1}\u{16FE3}\u{16FF2}-\u{16FF6}\u{17000}-\u{18CDA}\u{18CFF}-\u{18D20}\u{18D80}-\u{18DF2}\u{18E00}-\u{19191}\u{191A0}-\u{191D2}\u{1AFF0}-\u{1AFF3}\u{1AFF5}-\u{1AFFB}\u{1AFFD}\u{1AFFE}\u{1B000}-\u{1B128}\u{1B132}\u{1B150}-\u{1B152}\u{1B155}\u{1B164}-\u{1B168}\u{1B170}-\u{1B2FB}\u{1BC00}-\u{1BC6A}\u{1BC70}-\u{1BC7C}\u{1BC80}-\u{1BC88}\u{1BC90}-\u{1BC99}\u{1CCF0}-\u{1CCF9}\u{1D2C0}-\u{1D2D3}\u{1D2E0}-\u{1D2F3}\u{1D360}-\u{1D378}\u{1D400}-\u{1D454}\u{1D456}-\u{1D49C}\u{1D49E}\u{1D49F}\u{1D4A2}\u{1D4A5}\u{1D4A6}\u{1D4A9}-\u{1D4AC}\u{1D4AE}-\u{1D4B9}\u{1D4BB}\u{1D4BD}-\u{1D4C3}\u{1D4C5}-\u{1D505}\u{1D507}-\u{1D50A}\u{1D50D}-\u{1D514}\u{1D516}-\u{1D51C}\u{1D51E}-\u{1D539}\u{1D53B}-\u{1D53E}\u{1D540}-\u{1D544}\u{1D546}\u{1D54A}-\u{1D550}\u{1D552}-\u{1D6A6}\u{1D6A8}-\u{1D6C0}\u{1D6C2}-\u{1D6DA}\u{1D6DC}-\u{1D6FA}\u{1D6FC}-\u{1D714}\u{1D716}-\u{1D734}\u{1D736}-\u{1D74E}\u{1D750}-\u{1D76E}\u{1D770}-\u{1D788}\u{1D78A}-\u{1D7A8}\u{1D7AA}-\u{1D7C2}\u{1D7C4}-\u{1D7CB}\u{1D7CE}-\u{1D7FF}\u{1DF00}-\u{1DF81}\u{1DF90}-\u{1DF96}\u{1DFCD}-\u{1DFFF}\u{1E030}-\u{1E06D}\u{1E100}-\u{1E12C}\u{1E137}-\u{1E13D}\u{1E140}-\u{1E149}\u{1E14E}\u{1E290}-\u{1E2AD}\u{1E2C0}-\u{1E2EB}\u{1E2F0}-\u{1E2F9}\u{1E4D0}-\u{1E4EB}\u{1E4F0}-\u{1E4F9}\u{1E5D0}-\u{1E5ED}\u{1E5F0}-\u{1E5FA}\u{1E6C0}-\u{1E6DE}\u{1E6E0}-\u{1E6E2}\u{1E6E4}\u{1E6E5}\u{1E6E7}-\u{1E6ED}\u{1E6F0}-\u{1E6F4}\u{1E6FE}\u{1E6FF}\u{1E7E0}-\u{1E7E6}\u{1E7E8}-\u{1E7EB}\u{1E7ED}\u{1E7EE}\u{1E7F0}-\u{1E7FE}\u{1E800}-\u{1E8C4}\u{1E8C7}-\u{1E8CF}\u{1E900}-\u{1E943}\u{1E94B}\u{1E950}-\u{1E959}\u{1EC71}-\u{1ECAB}\u{1ECAD}-\u{1ECAF}\u{1ECB1}-\u{1ECB4}\u{1ED01}-\u{1ED2D}\u{1ED2F}-\u{1ED3D}\u{1EE00}-\u{1EE03}\u{1EE05}-\u{1EE1F}\u{1EE21}\u{1EE22}\u{1EE24}\u{1EE27}\u{1EE29}-\u{1EE32}\u{1EE34}-\u{1EE37}\u{1EE39}\u{1EE3B}\u{1EE42}\u{1EE47}\u{1EE49}\u{1EE4B}\u{1EE4D}-\u{1EE4F}\u{1EE51}\u{1EE52}\u{1EE54}\u{1EE57}\u{1EE59}\u{1EE5B}\u{1EE5D}\u{1EE5F}\u{1EE61}\u{1EE62}\u{1EE64}\u{1EE67}-\u{1EE6A}\u{1EE6C}-\u{1EE72}\u{1EE74}-\u{1EE77}\u{1EE79}-\u{1EE7C}\u{1EE7E}\u{1EE80}-\u{1EE89}\u{1EE8B}-\u{1EE9B}\u{1EEA1}-\u{1EEA3}\u{1EEA5}-\u{1EEA9}\u{1EEAB}-\u{1EEBB}\u{1F100}-\u{1F10C}\u{1FBF0}-\u{1FBF9}\u{20000}-\u{2A6DF}\u{2A700}-\u{2B81E}\u{2B820}-\u{2CEAD}\u{2CEB0}-\u{2EBE0}\u{2EBF0}-\u{2EE5D}\u{2F800}-\u{2FA1D}\u{30000}-\u{3134A}\u{31350}-\u{33479}\u{3D000}-\u{3FC3F}]+/gu, " ").trim();
  function cities(cc) {
    let m = cityMaps.get(cc);
    if (m) return m;
    m = /* @__PURE__ */ new Map();
    const src = typeof self !== "undefined" && self.PakerMiasta || typeof globalThis !== "undefined" && globalThis.PakerMiasta || {}, by = /* @__PURE__ */ new Map();
    for (const x of (src[cc] || "").split(";")) {
      const [n, a, o] = x.split("|");
      if (!o) continue;
      const c = [a / 100, o / 100, n], k = plain(n);
      by.set(n, c);
      if (k.length > 3 && !COMMON.has(k) && !m.has(k)) m.set(k, c);
    }
    for (const x of (ALIAS[cc] || "").split(",")) {
      const [k, n] = x.split("=");
      if (by.has(n)) m.set(plain(k), by.get(n));
    }
    m.by = by;
    cityMaps.set(cc, m);
    return m;
  }
  function cityIn(text, m) {
    const w = plain(text).split(" ");
    for (let n = Math.min(4, w.length); n; n--) for (let i = 0; i + n <= w.length; i++) {
      const c = m.get(w.slice(i, i + n).join(" "));
      if (c) return c;
    }
    return null;
  }
  function place(s) {
    const mid = MIDDLE[s.cc];
    if ((s.lat || s.lng) && !(mid && Math.abs(s.lat - mid[0]) < 0.02 && Math.abs(s.lng - mid[1]) < 0.02)) return [s.lat, s.lng, ""];
    const m = cities(s.cc);
    if (!m.size) return null;
    let path = "";
    try {
      path = decodeURIComponent(new URL(s.home).pathname).replace(/[-_/.]+/g, " ");
    } catch (e) {
    }
    const c = cityIn(s.name, m) || cityIn(s.state || "", m) || cityIn(path, m) || cityIn((s.tags || []).join(" , "), m);
    if (c) return c;
    if (s.cc === "PL") {
      const r = REGIONS.PL.find((x) => regionRank(s, x) === 0);
      if (r) return m.by.get(CAPITAL[r.key]) || null;
    }
    return null;
  }
  function countriesIn(b, n) {
    const src = typeof self !== "undefined" && self.PakerMiasta || {}, la = (b[0] + b[2]) / 2, lo = (b[1] + b[3]) / 2, out = [];
    for (const cc in src) {
      let low = Infinity;
      for (const c of cities(cc).by.values()) if (c[0] > b[0] && c[0] < b[2] && c[1] > b[1] && c[1] < b[3]) low = Math.min(low, Math.hypot(c[0] - la, (c[1] - lo) * Math.cos(la / 57.3)));
      if (low < Infinity) out.push([low, cc]);
    }
    return out.sort((x, y) => x[0] - y[0]).slice(0, n).map((x) => x[1]);
  }
  function icyTitle(meta) {
    const m = /StreamTitle='([\s\S]*?)';/.exec(String(meta || ""));
    return m ? tidyTitle(m[1]) : "";
  }
  function tidyTitle(t) {
    t = clean(t).replace(/^[-–—\s]+|[-–—\s]+$/g, "");
    if (/^(unknown|n\/a|-|none|null|undefined|\.+)$/i.test(t)) return "";
    return t;
  }
  function icecastTitle(json, streamUrl2) {
    try {
      let src = json && json.icestats && json.icestats.source;
      if (!src) return "";
      if (!Array.isArray(src)) src = [src];
      const path = new URL(streamUrl2).pathname.replace(/\/+$/, "");
      let hit = src.find((x) => x && x.listenurl && new URL(x.listenurl).pathname.replace(/\/+$/, "") === path);
      if (!hit && src.length === 1) hit = src[0];
      if (!hit) return "";
      const t = hit.title || (hit.artist && hit.title ? hit.artist + " - " + hit.title : "") || hit.yp_currently_playing || "";
      return tidyTitle(t);
    } catch (e) {
      return "";
    }
  }
  const GENRES = [
    ["religia", /relig|christ(?!mas)|chrze[sś]cija|cathol|katol|gospel|worship|maryja|kirche|islam|quran|koran|bible/],
    ["dzieci", /\b(kids?|children|dzieci\w*|kinder\w*|bajki|bajka|enfants|bambini|infantil)\b/],
    ["sport", /\bsports?\b|football|soccer|deporte|fu[sß]ball/],
    ["discopolo", /disco ?polo|vox ?fm/],
    ["info", /\b(news\w*|talk\w*|informac\w*|information\w*|info|publicyst\w*|nachrichten|noticias|notizie|actualit\w*|wiadomo\w*|current affairs|speech|business|rmf ?24|tok ?fm|polskie radio 24)\b/],
    ["klasyka", /\bclassical\b|\bclassic music\b|klassik|klasyczn|muzyka powa|\bopera\b|baroque|symphon|classique|clasica|rmf classic|\bchopin\b/],
    ["jazz", /\bjazz|\bblues\b|\bswing\b|bossa/],
    ["hiphop", /hip ?hop|\brap\b|\br ?n ?b\b|\br ?& ?b\b|\btrap\b|urban/],
    ["reggae", /reggae|\bska\b|\bdub\b|dancehall/],
    ["latino", /latin|salsa|bachata|reggaeton|cumbia|merengue/],
    ["folk", /\bfolk\b|country|ludow|biesiad|schlager|szlagier|\bvolks/],
    ["rock", /rock\b|rock ?fm|metal\b|\bpunk\b|grunge|alternativ|\bindie\b/],
    ["dance", /\bdance\b|electro|elektro|techno|\btrance\b|\bhouse\b|\bedm\b|\bclub\b|drum and bass|\bdnb\b|\brmf maxx/],
    ["spokojna", /chill|lounge|ambient|relax|\beasy listening\b|smooth|medita|\bslow\b/],
    ["dawne", /oldies|\b(50|60|70|80|90)( ?s| ?er|'s)?\b|z[lł]ote ?prze|retro|classic hits|gold\b/],
    ["pop", /\bpop\b|\bhits?\b|top ?40|przeboje|adult contemporary|charts?\b|\brmf fm\b|\bradio zet\b|\beska\b/]
  ];
  const plainG = (s) => clean(s).toLowerCase().replace(/[-_/]+/g, " ");
  function genre(s) {
    if (!s) return "";
    const name = plainG(s.name), hit = GENRES.find((g) => g[0] !== "pop" && g[0] !== "info" && g[1].test(name));
    if (hit) return hit[0];
    let best = "", top = 0;
    const tags = (s.tags || []).map(plainG);
    GENRES.forEach((g) => {
      let n = 0;
      tags.forEach((t) => {
        if (g[1].test(t)) n++;
      });
      if (n > top) {
        top = n;
        best = g[0];
      }
    });
    if (best) return best;
    const last = GENRES.find((g) => g[1].test(name));
    return last ? last[0] : "";
  }
  function folders(o) {
    const list = [], of = {}, ids = /* @__PURE__ */ new Set();
    (o && Array.isArray(o.list) ? o.list : []).forEach((d) => {
      const id = clean(d && d.id).slice(0, 40), n = clean(d && d.n).slice(0, 40);
      if (id && n && !ids.has(id) && list.length < 60) {
        ids.add(id);
        list.push({ id, n, g: clean(d.g).slice(0, 20) });
      }
    });
    const src = o && o.of && typeof o.of === "object" ? o.of : {};
    Object.keys(src).forEach((k) => {
      if (k !== "__proto__" && typeof src[k] === "string" && ids.has(src[k])) of[k] = src[k];
    });
    return { list, of };
  }
  function joinFolders(a, b) {
    const x = folders(a), y = folders(b);
    return folders({ list: x.list.concat(y.list), of: Object.assign({}, y.of, x.of) });
  }
  function newer(a, b) {
    const pa = String(a).replace(/^v/, "").split(".").map((x) => +x || 0), pb = String(b).replace(/^v/, "").split(".").map((x) => +x || 0);
    for (let i = 0; i < 3; i++) {
      if ((pa[i] || 0) > (pb[i] || 0)) return true;
      if ((pa[i] || 0) < (pb[i] || 0)) return false;
    }
    return false;
  }
  return { logos, brandLogo, streamUrl, httpEnabled, SERVERS, LANG_CC, defaultCountry, station, stations, isHttps, query, spellings, spoken, REGIONS, regionRank, byRegion, regionOf, song, isSong, dodgeList, firstSong, statAdd, statSum, coverQuery, coverPick, withExtra, place, countriesIn, icyTitle, tidyTitle, icecastTitle, newer, GENRES: GENRES.map((g) => g[0]), genre, folders, joinFolders };
});
