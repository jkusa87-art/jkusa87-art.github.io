#!/usr/bin/env python3
"""Ekrany „IPTV”. Użycie: python3 pomoc/zrodla/ekrany/iptv.py <repozytorium IPTV-by-Paker> [pl,en…]  (najpierw w repozytorium: ./sync.sh i node tv/build.js --komputer)
Interfejs jest prawdziwy, przykładowe są tylko dane: dostawca, kanały, filmy a obraz to kadr z filmu Big Buck Bunny. Zegar stoi, żeby ekrany wychodziły zawsze takie same."""
import base64, datetime, json, pathlib, sys, urllib.parse
from aparat import app, main, LANGS
APP = pathlib.Path(sys.argv[1]).resolve() / "web"
TYPES = {".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".webp": "image/webp"}
NOW = datetime.datetime(2026, 12, 27, 20, 12, tzinfo=datetime.timezone(datetime.timedelta(hours=1)))
W = {k: v.split("|") for k, v in {
 "news": "Wiadomości|News|Nachrichten|Infos|Noticias|Notizie|Notícias|Nieuws|Zprávy|Správy|Новини|Новости|Haberler|新闻",
 "sport": "Sport|Sport|Sport|Sport|Deportes|Sport|Esportes|Sport|Sport|Šport|Спорт|Спорт|Spor|体育",
 "film": "Filmy|Movies|Filme|Films|Películas|Film|Filmes|Films|Filmy|Filmy|Фільми|Фильмы|Filmler|电影",
 "kids": "Dla dzieci|Kids|Kinder|Enfants|Infantil|Bambini|Infantil|Kinderen|Pro děti|Pre deti|Дітям|Детям|Çocuk|少儿",
 "nature": "Przyroda|Nature|Natur|Nature|Naturaleza|Natura|Natureza|Natuur|Příroda|Príroda|Природа|Природа|Doğa|自然",
 "adult": "Dla dorosłych|Adults only|Für Erwachsene|Adultes|Adultos|Adulti|Adultos|Volwassenen|Pro dospělé|Pre dospelých|Для дорослих|Для взрослых|Yetişkin|成人",
 "p0": "Wieczorne wiadomości|Evening News|Abendnachrichten|Journal du soir|Noticias de la noche|Notizie della sera|Notícias da noite|Avondnieuws|Večerní zprávy|Večerné správy|Вечірні новини|Вечерние новости|Akşam Haberleri|晚间新闻",
 "p1": "Prognoza pogody|Weather|Wetter|Météo|El tiempo|Meteo|Previsão do tempo|Het weer|Předpověď počasí|Predpoveď počasia|Прогноз погоди|Прогноз погоды|Hava Durumu|天气预报",
 "p2": "Mecz na żywo|Live match|Spiel live|Match en direct|Partido en directo|Partita in diretta|Jogo ao vivo|Live wedstrijd|Zápas živě|Zápas naživo|Матч наживо|Матч в прямом эфире|Canlı Maç|比赛直播",
 "p3": "Górskie szlaki|Mountain Trails|Wege durch die Berge|Sentiers de montagne|Rutas de montaña|Sentieri di montagna|Trilhas na montanha|Bergpaden|Horské stezky|Horské chodníky|Гірські стежки|Горные тропы|Dağ Yolları|山间小径",
 "p4": "Życie oceanu|Ocean Life|Leben im Ozean|La vie de l’océan|Vida en el océano|Vita nell’oceano|Vida no oceano|Leven in de oceaan|Život v oceánu|Život v oceáne|Життя океану|Жизнь океана|Okyanusta Yaşam|海洋生物",
 "p5": "Gotowanie w domu|Home Cooking|Kochen zu Hause|Cuisine à la maison|Cocina en casa|Cucina di casa|Cozinha em casa|Koken thuis|Vaříme doma|Varíme doma|Готуємо вдома|Готовим дома|Evde Yemek|家常菜",
 "p6": "Film wieczoru|Evening Film|Film am Abend|Film du soir|Película de la noche|Film della sera|Filme da noite|Avondfilm|Večerní film|Večerný film|Вечірній фільм|Вечерний фильм|Akşam Filmi|晚间电影",
 "p7": "Bajka na dobranoc|Bedtime Story|Gutenachtgeschichte|Histoire du soir|Cuento para dormir|Favola della buonanotte|História para dormir|Verhaaltje voor het slapen|Večerníček|Rozprávka na dobrú noc|Казка на ніч|Сказка на ночь|Uyku Masalı|睡前故事",
 "d": "Wędrówka szlakami, na których łatwiej spotkać kozicę niż turystę.|A walk along trails where you are more likely to meet a chamois than a tourist.|Eine Wanderung auf Wegen, auf denen man eher Gämsen als Touristen trifft.|Une marche sur des sentiers où l’on croise plus de chamois que de touristes.|Un paseo por sendas donde hay más rebecos que turistas.|Un cammino su sentieri dove si incontrano più camosci che turisti.|Uma caminhada por trilhas com mais camurças do que turistas.|Een wandeling over paden met meer gemzen dan toeristen.|Putování po stezkách, kde potkáte spíš kamzíka než turistu.|Putovanie po chodníkoch, kde stretnete skôr kamzíka než turistu.|Мандрівка стежками, де частіше трапляються сарни, ніж туристи.|Путь по тропам, где серну встретишь чаще, чем туриста.|Turistten çok dağ keçisine rastlanan yollarda bir yürüyüş.|走在一条羚羊比游客还多的山路上。",
}.items()}
assert all(len(v) == 14 for v in W.values()), [k for k, v in W.items() if len(v) != 14]
# kanał: nazwa, grupa, archiwum, programy z długością w minutach
CH = [("Paker News", "news", 1, [("p0", 45), ("p1", 15), ("p5", 60)]), ("Paker 24", "news", 0, [("p1", 30), ("p0", 60)]), ("Paker Sport", "sport", 1, [("p2", 120), ("p0", 30)]),
      ("Paker Natura", "nature", 1, [("p4", 60), ("p3", 50), ("p5", 40)]), 
      ("Paker Film", "film", 1, [("p6", 110), ("p1", 10)]), ("Paker Kino", "film", 0, [("p6", 95), ("p5", 25)]), ("Paker Junior", "kids", 1, [("p7", 30), ("p4", 45)]),
      ("Paker Planet", "nature", 1, [("p3", 55), ("p4", 65)]), ("Paker Night", "adult", 0, [("p6", 90)])]
FILMS = [("Silver River", 2026, 8.4), ("Northern Lights", 2025, 7.9), ("Midnight Train", 2026, 8.1), ("Lanterns", 2024, 7.2), ("Long Road", 2025, 7.6), ("Snow Harbor", 2023, 8.0), ("Paper Moon Bay", 2026, 7.4), ("Two Bridges", 2024, 6.9)]
SER = [("Harbor Street", 2025, 8.2), ("The Clockmaker", 2026, 8.6), ("Hill Farm", 2024, 7.3)]
HUE = ["#1d4e89,#7fb7be", "#0b3d2e,#a7d49b", "#2b1b4d,#c98bb9", "#6b2d1a,#f3b562", "#12343b,#e1b382", "#1b2a49,#9fb8d9", "#3a1c40,#ff9a76", "#24361c,#d8d98b"]
def svg(w, h, i, text, big):
    a, b = HUE[i % 8].split(",")
    s = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}"><defs><linearGradient id="g" x2="0" y2="1"><stop stop-color="{a}"/><stop offset="1" stop-color="{b}"/></linearGradient></defs><rect width="{w}" height="{h}" rx="{0 if big else 8}" fill="url(#g)"/>'
    if big: s += f'<circle cx="{40 + i * 14 % 80}" cy="70" r="18" fill="#fff" opacity=".85"/><path d="M0 {h - 60}L45 {h - 120}L80 {h - 80}L120 {h - 135}L{w} {h - 70}V{h}H0Z" fill="#0006"/>' + "".join(f'<text x="12" y="{h - 34 + k * 20}" font-family="Inter,sans-serif" font-weight="700" font-size="17" fill="#fff">{t}</text>' for k, t in enumerate([text] if len(text) < 13 else text.rsplit(" ", 1)))
    else: s += f'<text x="{w / 2}" y="{h / 2 + 8}" text-anchor="middle" font-family="Inter,sans-serif" font-weight="800" font-size="22" fill="#fff">{text}</text>'
    return "data:image/svg+xml," + urllib.parse.quote(s + "</svg>")
# kadr z filmu Big Buck Bunny (© Blender Foundation, CC BY 3.0, peach.blender.org)
FILM = base64.b64encode((pathlib.Path(__file__).parent / 'probki/film.jpg').read_bytes()).decode()
SCENE = "(c)=>{c.toDataURL=()=>'data:image/jpeg;base64," + FILM + "'}"
STUB = r"""
(() => {
  const L = '%LANG%', TV = %TV%, st = (k, v) => localStorage.setItem('paker-iptv-' + k, JSON.stringify(v));
  localStorage.setItem('paker-lang', L); localStorage.setItem('paker-theme', '%THEME%');
  if (!localStorage.getItem('s')) { localStorage.setItem('s', 1); st('welcomed', true); st('settings', { lastOnStart: false, listsOnStart: false, epgOnStart: false }); }
  const no = () => {};
  // bez natData: szybki ekran kanałów rysuje sam program, więc tu widać jego odpowiednik ze strony
  if (TV) window.PakerAndroid = new Proxy({ isTv: () => true, version: () => '', deviceName: () => 'TV' }, { get: (o, k) => (/^nat/.test(k) ? undefined : o[k] || no) });
  else window.paker = { version: () => '', platform: () => 'win32', setLang: no, setUA: no, setFullScreen: no, setAutostart: no, openUrl: no, openSite: no, saveText: async () => true };
  const scene = %SCENE%;
  addEventListener('DOMContentLoaded', () => {
    const c = document.createElement('canvas'); c.width = 1280; c.height = 720; scene(c);
    if (TV) { const s = document.createElement('style'); s.textContent = 'html{background:url(' + c.toDataURL() + ') center/cover!important}'; document.head.append(s);
      // telewizor zmniejsza obraz do okienka podglądu, a nie pokazuje jego wycinka
      setInterval(() => { const h = document.querySelector('#pvHost'), r = h && h.getBoundingClientRect(), small = r && r.width > 50 && r.width < innerWidth * .9; const b = small ? 'url(' + c.toDataURL() + ') ' + r.left + 'px ' + r.top + 'px/' + r.width + 'px ' + r.height + 'px no-repeat #0d1526' : 'url(' + c.toDataURL() + ') center/cover'; if (window.__b !== b) { window.__b = b; s.textContent = 'html{background:' + b + '!important}'; } }, 40); return; }
    const v = document.getElementById('vid'); v.poster = c.toDataURL(); v.play = () => Promise.resolve(); v.load = no;
    Object.defineProperties(v, { src: { set() {}, get: () => '' }, duration: { get: () => 6420 }, paused: { get: () => false }, currentTime: { get: () => window.__t || 2710, set(x) { window.__t = x; } },
      audioTracks: { get: () => [{ language: L, label: '', enabled: true }, { language: L === 'en' ? 'fr' : 'en', label: '', enabled: false }] }, textTracks: { get: () => [{ kind: 'subtitles', language: L, label: '', mode: 'disabled' }, { kind: 'subtitles', language: L === 'en' ? 'fr' : 'en', label: '', mode: 'disabled' }] } });
    window.mpegts = { isSupported: () => true, Events: { ERROR: 'e' }, createPlayer: () => ({ on: no, attachMediaElement: no, load: no, destroy: no }) };
  });
})();
"""
def epg(i):
    t0 = NOW.replace(hour=12, minute=0); f = "%Y%m%d%H%M%S %z"; x = "<tv>"
    for n, (_, _, _, ps) in enumerate(CH):
        t, k = t0 + datetime.timedelta(minutes=n * 7 % 20), 0
        while t < t0 + datetime.timedelta(hours=16):
            p, m = ps[k % len(ps)]; e = t + datetime.timedelta(minutes=m); k += 1
            x += f'<programme start="{t.strftime(f)}" stop="{e.strftime(f)}" channel="c{n}"><title>{W[p][i]}</title><desc>{W["d"][i] if p == "p3" else ""}</desc></programme>'; t = e
    return x + "</tv>"
def api(q, i):
    a = q.get("action", [""])[0]; G = ["news", "sport", "film", "kids", "nature", "adult"]; cat = [dict(category_id=str(n), category_name=W[g][i]) for n, g in enumerate(G)]
    if not a: return dict(user_info=dict(auth=1, max_connections="2"), server_info={})
    if a.endswith("categories"): return cat if "live" in a else [dict(category_id="2", category_name=W["film"][i]), dict(category_id="4", category_name=W["nature"][i])]
    if a == "get_live_streams": return [dict(stream_id=n + 1, num=n + 1, name=c[0], category_id=str(G.index(c[1])), epg_channel_id=f"c{n}", tv_archive=c[2], tv_archive_duration=7, stream_icon=svg(92, 60, n, c[0].split()[1][:2].upper(), 0)) for n, c in enumerate(CH)]
    if a == "get_vod_streams": return [dict(stream_id=100 + n, name=f[0], year=str(f[1]), rating=f[2], added=str(n), category_id="24"[n % 3 == 1], container_extension="mp4", stream_icon=svg(170, 255, n, f[0], 1)) for n, f in enumerate(FILMS)]
    if a == "get_series": return [dict(series_id=200 + n, name=f[0], year=str(f[1]), rating=f[2], category_id="2", cover=svg(170, 255, n + 3, f[0], 1)) for n, f in enumerate(SER)]
    if a == "get_vod_info": return dict(info=dict(duration="1:47:00"))
    return {}
async def run(b, lang, s):
    i = LANGS.index(lang)
    async def ctx(tv):
        cx = await b.new_context(viewport=dict(width=1280, height=720) if tv else dict(width=1100, height=720), device_scale_factor=1.3 if tv else 1.5, locale=lang, timezone_id="Europe/Warsaw", color_scheme="light")
        async def serve(r):
            u = urllib.parse.urlparse(r.request.url)
            pre = ""  # program na Androidzie: kod odpowiedzi stoi przed treścią (?s=1), a ?ping sprawdza, czy pobieranie działa w tle
            if u.path == "/proxy":
                q = urllib.parse.parse_qs(u.query)
                if "u" not in q: return await (r.fulfill(body="ok") if "ping" in q else r.fulfill(status=404, body=""))
                u = urllib.parse.urlparse(q["u"][0]); pre = "200" if "s" in q else ""
            h = {"Access-Control-Allow-Origin": "*"}
            if u.path.endswith("player_api.php"): return await r.fulfill(body=pre + json.dumps(api(urllib.parse.parse_qs(u.query), i)), content_type="application/json", headers=h)
            if u.path.endswith("xmltv.php"): x = epg(i); return await r.fulfill(body=(pre.encode() + x) if isinstance(x, bytes) else pre + x, headers=h)
            if u.netloc != "app": return await r.abort()
            f = APP / (u.path[1:] or "index.html")
            await (r.fulfill(body=f.read_bytes(), content_type=TYPES.get(f.suffix, "text/plain")) if f.is_file() else r.fulfill(status=404, body=""))
        await cx.route("**/*", serve); await cx.add_init_script(STUB.replace("%LANG%", lang).replace("%TV%", "true" if tv else "false").replace("%THEME%", "dark" if tv else "light").replace("%SCENE%", SCENE))
        g = await cx.new_page(); await g.clock.set_fixed_time(NOW); await g.goto("http://app/"); await g.wait_for_timeout(700); return cx, g
    BOX = "#dlg .dbox"; PI = "#pBody [data-cel]"; row = lambda n: f'#rows .row[data-i="{n}"]'; nav = lambda k: f'#rail [data-nav={k}]'
    async def fill(g):
        await g.click("#emptyAdd"); await g.click("#lType [data-t=xt]"); await g.fill("#lName", "Paker TV"); await g.fill("#lSrv", "https://tv.example.com:8080"); await g.fill("#lUser", "anna"); await g.fill("#lPass", "demo-demo")
    async def group(g, n, button="left"): await g.click(f'#glist .gi >> nth={n}', button=button)
    async def item(g, text):
        await g.evaluate("(t)=>{const T=PakerI18n.translator(document.documentElement.lang)(t);document.querySelectorAll('#pBody [data-cel]').forEach(x=>x.removeAttribute('data-cel'));[...document.querySelectorAll('#pBody .pi')].find(x=>x.querySelector('span').firstChild.textContent===T).setAttribute('data-cel','')}", text)
        await g.locator("#pBody [data-cel]").scroll_into_view_if_needed(); return "#pBody [data-cel]"
    async def settings(g): await g.evaluate("PakerProgramSettings.mount(null,()=>{})"); await g.wait_for_selector("#pBody .pi")
    calm = lambda g: g.evaluate("document.activeElement&&document.activeElement.blur()")
    cx, g = await ctx(False)
    # lista
    await s.take(g, "add1", focus=[".empty-content"], tap=["#emptyAdd"], zoom=1.7)
    await g.click("#emptyAdd"); await g.wait_for_timeout(60); await calm(g); await s.take(g, "add1b", focus=["#lType", BOX], tap=["#lType [data-t=xt]"]); await g.keyboard.press("Escape")
    await fill(g); await calm(g); await s.take(g, "add2", focus=[BOX], tap=["#lSrv", "#dlg [data-a=ok]"]); await g.click("#dlg [data-a=ok]"); await g.wait_for_selector("#rows .pg.now")
    await g.wait_for_timeout(300); await s.take(g, "add3", focus=["#glist .gi", row(3) + " .ch"], zoom=1.6)
    await settings(g); await g.click(await item(g, "Listy kanałów")); await s.take(g, "add3b", focus=["#panel .ph", PI], tap=[await item(g, "Aktualizuj wszystkie listy")]); await g.keyboard.press("Escape"); await g.keyboard.press("Escape")
    # przewodnik
    await group(g, 1); await s.take(g, "tv1", focus=["#epg"], tap=[row(0) + " .ch"], zoom=1.5); await g.click(row(0) + " .ch"); await g.wait_for_timeout(150); await s.take(g, "tv1b", focus=["#top"], tap=[row(0) + " .ch"], zoom=1.3)
    await g.click(row(0) + " .ch"); await g.wait_for_timeout(300); await s.take(g, "tv1c", focus=["#osd"], zoom=1); await g.click("#osd [data-o=exit]"); await g.wait_for_timeout(200)
    await s.take(g, "epg1", focus=["#epg"], tap=["#tlNext"], zoom=1.5); await g.click("#tlNext"); await s.take(g, "epg1b", focus=["#epg"], tap=[row(3) + " .pg:not(.past):not(.now)"], zoom=1.5); await g.click(row(3) + " .pg:not(.past):not(.now)"); await g.wait_for_selector(BOX); await calm(g); await s.take(g, "epg1c", focus=[BOX])
    await g.keyboard.press("Escape"); await g.click("#tlNow"); await s.take(g, "arch1", focus=["#epg"], tap=["#tlPrev"], zoom=1.5); await g.click("#tlPrev"); await g.click("#tlPrev"); await s.take(g, "arch1b", focus=["#epg"], tap=[row(3) + " .pg.past >> nth=1"], zoom=1.5); await g.click(row(3) + " .pg.past >> nth=1"); await g.wait_for_timeout(300); await s.take(g, "arch1c", focus=["#osd .ol", "#osd [data-o=ff]"], zoom=1.7)
    await g.click("#osd [data-o=exit]"); await g.wait_for_timeout(200); await g.click("#tlNow")
    # ulubione i porządek
    for n in (3, 2, 0): await g.click(row(n) + " .ch", button="right"); await g.wait_for_selector(BOX); await calm(g); (await s.take(g, "fav1", focus=[BOX], tap=["#dlg .mi"])) if n == 3 else None; await g.click("#dlg .mi")
    await s.take(g, "fav1b", focus=[nav("search"), nav("fav"), "#glist .gi >> nth=1"], tap=[nav("fav")], zoom=1.7); await g.click(nav("fav")); await s.take(g, "fav1c", focus=[nav("fav"), row(2) + " .ch"], zoom=1.7); await g.click(nav("live"))
    await group(g, 3, "right"); await g.wait_for_selector(BOX); await calm(g); await s.take(g, "hide1", focus=[BOX], tap=["#dlg .mi >> nth=1"]); await g.keyboard.press("Escape")
    await g.click(nav("search")); await s.take(g, "find1", focus=[BOX], tap=["#sIn"], zoom=1.8); await g.fill("#sIn", W["p3"][i][:4 if lang == "zh" else 7]); await g.wait_for_selector("#sRes .mi"); await calm(g); await s.take(g, "find1b", focus=[BOX], zoom=1.8); await g.keyboard.press("Escape")
    # filmy
    await g.evaluate("""()=>{const k=(n)=>'v:'+PakerIPTV.hash('https://tv.example.com:8080/movie/anna/demo-demo/'+n+'.mp4'),l=JSON.parse(localStorage['paker-iptv-lists'])[0].id,F=['Silver River','','Midnight Train'],o={};for(const n of [0,2])o[k(100+n)]={title:F[n],sub:'',kind:'movies',ref:l+'|'+(100+n),t:n?1290:2710,d:6420,at:Date.now()-n};localStorage['paker-iptv-vpos']=JSON.stringify(o)}""")
    await g.reload(); await g.wait_for_timeout(700); await g.click(nav("movies")); await g.wait_for_selector("#vgrid .vc img"); await g.wait_for_timeout(200); await s.take(g, "vod1", focus=["#vbar", "#vgrid .vc >> nth=2"], tap=["#vsort"], zoom=1.7); await g.click('#vgrid .vc >> nth=1'); await g.wait_for_timeout(250); await calm(g); await s.take(g, "vod1b", focus=[BOX], tap=["#dlg .btn.pri"]); await g.keyboard.press("Escape")
    await s.take(g, "vod2", focus=["#vclist .gi", "#vgrid .vc >> nth=1"], tap=["#vclist .gi >> nth=1"], zoom=1.7); await g.click("#vclist .gi >> nth=1"); await g.click("#vgrid .vc"); await g.wait_for_timeout(250); await g.click("#dlg .btn.pri"); await g.wait_for_timeout(100); await calm(g); await s.take(g, "vod2b", focus=[BOX], tap=["#dlg .btn.pri"])
    await g.click("#dlg .btn.pri"); await g.wait_for_timeout(200); await s.take(g, "vod3", focus=["#osd [data-o=tracks]", "#osd [data-o=exit]"], tap=["#osd [data-o=tracks]"], zoom=1.7); await g.click("#osd [data-o=tracks]"); await g.wait_for_timeout(100); await calm(g); await s.take(g, "vod3b", focus=[BOX]); await g.keyboard.press("Escape"); await g.wait_for_timeout(100)
    await g.evaluate("window.IPTV.key('back')"); await g.evaluate("window.IPTV.key('back')"); await g.wait_for_timeout(200)
    # kopia danych
    await g.click(nav("live")); await settings(g); await g.click(await item(g, "Ogólne")); await s.take(g, "copy1", focus=["#panel .ph", PI], tap=[await item(g, "Zapisz dane")]); await g.click("#pBody [data-cel]"); await g.wait_for_selector(BOX); await calm(g); await s.take(g, "copy1b", focus=[BOX], tap=["#dlg .btn.pri"]); await g.keyboard.press("Escape")
    await s.take(g, "copy2", focus=["#panel .ph", PI], tap=[await item(g, "Wczytaj dane")]); await g.keyboard.press("Escape")
    # blokada
    for _ in range(3): await g.keyboard.press("Escape")
    await s.take(g, "lock0", focus=["#paker-bar"], tap=["#paker-settings"], zoom=1.6); await g.click("#paker-settings"); await g.wait_for_selector("#paker-set"); await s.take(g, "lock0b", focus=["#paker-set > div"], tap=["#paker-set [role=tab] >> nth=1"], zoom=1.7); await g.click("#paker-set [role=tab] >> nth=1"); await g.wait_for_selector("#pBody .pi")
    await s.take(g, "lock1", focus=["#panel .ph", PI], tap=[await item(g, "Kontrola rodzicielska")]); await g.click("#pBody [data-cel]"); await s.take(g, "lock1b", focus=["#panel .ph", "#pBody .pi.f"], tap=["#pBody .pi.f:has(.sw) >> nth=0"]); await g.click("#pBody .pi.f:has(.sw) >> nth=0"); await g.wait_for_selector("#pIn"); await g.fill("#pIn", "4827"); await calm(g); await s.take(g, "lock1c", focus=[BOX], tap=["#pIn"])
    await g.click("#dlg .btn.pri"); await g.wait_for_timeout(60); await g.fill("#pIn", "4827"); await g.click("#dlg .btn.pri"); await g.wait_for_timeout(100); await g.keyboard.press("Escape"); await g.keyboard.press("Escape"); await g.keyboard.press("Escape")
    n = await g.locator("#glist .gi").count() - 1; await g.locator(f"#glist .gi >> nth={n}").scroll_into_view_if_needed(); await group(g, n, "right"); await g.wait_for_selector(BOX); await calm(g); await s.take(g, "lock2", focus=[BOX], tap=["#dlg .mi"]); await g.click("#dlg .mi"); await g.wait_for_selector("#pIn"); await g.fill("#pIn", "4827"); await g.click("#dlg .btn.pri"); await g.wait_for_selector("#glist .gi svg")
    await g.click(nav("live")); await s.take(g, "lock3", focus=["#glist"], tap=[f"#glist .gi >> nth={n}"], zoom=1.6); await group(g, n); await g.wait_for_selector("#pIn"); await calm(g); await s.take(g, "lock3b", focus=[BOX])
    # przekazywanie na telewizor Hisense, z przykładowym adresem i kodem
    await g.keyboard.press("Escape"); await g.evaluate("()=>{let on=false;window.paker.tv=async(o)=>{if(o==='on')on=true;return{on,code:'482913',urls:on?['http://192.168.1.20:8099/482913']:[]}}}")
    await settings(g); await s.take(g, "his1", focus=["#panel .ph"], tap=[await item(g, "Oglądaj na telewizorze Hisense")]); await g.click("#pBody [data-cel]"); await g.wait_for_selector("#pBody .pi.f:has(.sw)"); await calm(g); await s.take(g, "his1b", focus=["#panel .ph", "#pBody .pi.f"], tap=["#pBody .pi.f:has(.sw)"])
    await g.click("#pBody .pi.f:has(.sw)"); await g.wait_for_selector(".tvurl"); await calm(g); await s.take(g, "his2", focus=["#panel .ph", ".tvurl"], tap=[])
    await cx.close()
    # program podawany z komputera na telewizor (desktop/telewizor, robi go: node tv/build.js --komputer)
    tv = APP.parent / "desktop/telewizor"; assert (tv / "index.html").is_file(), "najpierw: node tv/build.js --komputer"
    g = await app(b, lang, tv, "localStorage.setItem('paker-theme','dark');localStorage.setItem('paker-iptv-lang',JSON.stringify('%L%'));localStorage.setItem('paker-iptv-freeEpgAsked','true');", 1280, 720)
    await g.clock.set_fixed_time(NOW); await g.reload(); await g.wait_for_selector("#emptyAdd"); await g.wait_for_timeout(700); await s.take(g, "his3", focus=[".empty-content"], tap=["#emptyAdd"], zoom=1.4); await g.context.close()
    # telewizor i pilot
    cx, g = await ctx(True); await g.click("#emptyAdd"); await g.click("#lType [data-t=xt]")  # na telewizorze pola czekają na OK, więc wpisujemy wprost
    await g.evaluate("()=>{for(const [k,v] of [['lName','Paker TV'],['lSrv','https://tv.example.com:8080'],['lUser','anna'],['lPass','demo-demo']]){const e=document.getElementById(k);e.readOnly=false;e.value=v}}"); await g.click("#dlg [data-a=ok]"); await g.wait_for_selector("#rows .pg.now"); await group(g, 1); key = lambda k: g.evaluate("(k)=>{window.IPTV.key(k)}", k)
    await g.click(row(3) + " .ch"); await g.click(row(3) + " .ch"); await g.evaluate("window.IPTV.onTracks(JSON.stringify([{type:'audio',lang:'%s',ch:6,sel:1},{type:'audio',lang:'%s',ch:2},{type:'text',lang:'%s'}]))" % (lang, "fr" if lang == "en" else "en", lang))
    await key("info"); await g.wait_for_timeout(150); await s.take(g, "rem1", focus=["#osd"], zoom=1); await key("ok"); await g.wait_for_selector("#fsList:not([hidden])"); await s.take(g, "rem1b", focus=["#fsList h3", "#fsList .fl >> nth=5"], zoom=1.7); await key("back"); await key("long"); await g.wait_for_timeout(120); await s.take(g, "rem2b", focus=[BOX], zoom=1.8); await key("back"); await g.wait_for_timeout(50)
    while await g.evaluate("document.documentElement.classList.contains('fsmode')"): await key("back"); await g.wait_for_timeout(200)
    await s.take(g, "rem2", focus=["#epg"], zoom=1.4); await key("long"); await g.wait_for_timeout(120); await s.take(g, "rem2a", focus=[BOX], zoom=1.8); await key("back")
    await settings(g); await g.click(await item(g, "Pilot")); await s.take(g, "rem3", focus=["#panel .ph", "#pBody .pi.f >> nth=2"]); await cx.close()
main("iptv", run, par=1)
