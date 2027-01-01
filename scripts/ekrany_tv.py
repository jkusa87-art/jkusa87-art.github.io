"""Zrzuty radio-tv/ekran.webp i iptv-tv/ekran.webp: prawdziwe programy z tv/out/samsung, stacje i kanały zmyślone (te same co w instrukcjach).
python3 scripts/ekrany_tv.py <folder z repozytoriami radio-by-paker i iptv-by-paker>, wcześniej w każdym node tv/build.js"""
import asyncio, io, json, pathlib, re, sys, types, urllib.parse
from PIL import Image
from playwright.async_api import async_playwright
R = pathlib.Path(__file__).resolve().parents[1]; REPOS = pathlib.Path(sys.argv[1]); Z = R / "pomoc/zrodla/ekrany"; sys.path.insert(0, str(Z))
def dane(n):  # dane z pomoc/zrodla/ekrany/<n>.py, bez uruchamiania
    m = types.ModuleType(n); m.__file__ = str(Z / (n + ".py")); sys.argv = ["", str(REPOS / f"{n}-by-paker")]
    exec(re.sub(r'(?m)^main\(.*$', '', (Z / (n + ".py")).read_text("utf-8")), m.__dict__); return m
async def otworz(b, n, stub, siec, zegar=None):
    app = (REPOS / f"{n}-by-paker/tv/out/samsung").resolve(); m = dane(n)
    c = await b.new_context(viewport=dict(width=1280, height=720), locale="pl", color_scheme="dark", timezone_id="Europe/Warsaw"); g = await c.new_page()
    async def serve(r):
        u = urllib.parse.urlparse(r.request.url)
        if u.netloc != "app": a = siec(u); return await (r.fulfill(headers={"Access-Control-Allow-Origin": "*"}, **a) if a else r.abort())
        f = app / (u.path[1:] or "index.html"); await (r.fulfill(body=f.read_bytes(), content_type=m.TYPES.get(f.suffix, "text/plain")) if f.is_file() else r.fulfill(status=404, body=""))
    await c.route("**/*", serve); await c.add_init_script("localStorage.setItem('paker-lang','pl');localStorage.setItem('paker-theme','dark');" + stub)
    g.on("pageerror", lambda e: print(n, "błąd:", str(e)[:200]))
    if zegar: await g.clock.set_fixed_time(zegar)
    await g.goto("https://app/"); await g.wait_for_timeout(900); return g
async def zapisz(g, n):
    Image.open(io.BytesIO(await g.screenshot())).convert("RGB").save(R / n / "ekran.webp", "WEBP", quality=86, method=6)
async def radio(b):
    m = dane("radio"); st = [dict(stationuuid=f"s{i}", name=x, url_resolved=f"https://s{i}.example/a.mp3", countrycode="PL", tags=t, bitrate=192, codec="MP3", clickcount=900 - i, lastcheckok=1) for i, (x, t) in enumerate(zip(m.NAMES.split("|") if isinstance(m.NAMES, str) else m.NAMES, m.TAGS))]
    siec = lambda u: dict(json=st if "/stations" in u.path else [dict(name="PL", iso_3166_1="PL", stationcount=900)] if "/countr" in u.path else []) if "/json/" in u.path else None
    g = await otworz(b, "radio", "HTMLMediaElement.prototype.play=function(){setTimeout(()=>this.dispatchEvent(new Event('playing')),50);return Promise.resolve()};const S=(k,v)=>localStorage.setItem('paker-radio-'+k,JSON.stringify(v));S('welcomed',true);S('updAt',Date.now());S('cc','PL');", siec)
    await g.wait_for_selector("#grid [data-id]"); await g.locator("#grid [data-id]").first.click(); await g.wait_for_timeout(1200); await zapisz(g, "radio-tv")
async def iptv(b):
    m = dane("iptv")
    def siec(u):
        if u.path.endswith("player_api.php"): return dict(json=m.api(urllib.parse.parse_qs(u.query), 0))
        if u.path.endswith("xmltv.php"): return dict(body=m.epg(0))
    stub = """const st=(k,v)=>localStorage.setItem('paker-iptv-'+k,JSON.stringify(v));if(!localStorage.getItem('s')){localStorage.setItem('s',1);st('welcomed',true);st('lang','pl');st('freeEpgAsked',true);st('settings',{lastOnStart:false,listsOnStart:false,epgOnStart:false})}
    HTMLMediaElement.prototype.play=function(){return Promise.resolve()};addEventListener('DOMContentLoaded',()=>{for(const v of document.querySelectorAll('video'))v.poster='data:image/jpeg;base64,%s'})""" % m.FILM
    g = await otworz(b, "iptv", stub, siec, m.NOW); await g.click("#emptyAdd"); await g.click("#lType [data-t=xt]")
    await g.evaluate("()=>{for(const [k,v] of [['lName','Paker TV'],['lSrv','https://tv.example.com:8080'],['lUser','anna'],['lPass','demo-demo']]){const e=document.getElementById(k);e.readOnly=false;e.value=v}}")
    await g.click("#dlg [data-a=ok]"); await g.wait_for_selector("#rows .pg.now"); await g.click("#glist .gi >> nth=1"); await g.click('#rows .row[data-i="3"] .ch'); await g.add_style_tag(content="#pvMsg{display:none!important}"); await g.wait_for_timeout(700); await zapisz(g, "iptv-tv")  # bez napisu o połączeniu, bo przykładowy kanał nie istnieje
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); await radio(b); await iptv(b); await b.close()
asyncio.run(main())
