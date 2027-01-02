#!/usr/bin/env python3
"""Ekrany „Radio”. Użycie: python3 pomoc/zrodla/ekrany/radio.py <repozytorium Radio-by-Paker> [pl,en…]
Interfejs jest prawdziwy, stacje są wymyślone."""
import json, pathlib, sys
from aparat import main
APP = pathlib.Path(sys.argv[1]).resolve() / "shared"
TYPES = {".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".webp": "image/webp"}
CC = dict(pl="PL", en="GB", de="DE", fr="FR", es="ES", it="IT", pt="PT", nl="NL", cs="CZ", sk="SK", uk="UA", ru="KZ", tr="TR", zh="CN")
NAMES = "Radio Aurora|Blue Lake FM|Rock Harbor|Jazz Corner|Classic Garden|Night Drive|Radio Comet|Folk Valley|Disco Planet|Piano Room|Country Road FM|Radio Lagoon|Soul Kitchen|Radio Pinewood|Metal Forge|Lounge Bar FM|Radio Skylark|Indie Attic|Retro Wave 80|Radio Meadow|Dance Avenue|Reggae Bay|Radio Lighthouse|Chill Terrace|Radio Orchard|Opera House FM|Morning Coffee|Radio Compass|Blues Station 12|Radio Sundial".split("|")
TAGS = "pop|news|rock|jazz|classical|electronic|pop|folk|disco|piano|country|pop|soul|pop|metal|lounge|pop|indie|80s|pop|dance|reggae|pop|chillout|pop|opera|pop|news|blues|pop".split("|")
STUB = r"""(()=>{localStorage.setItem('paker-lang','%L%');localStorage.setItem('paker-theme','light');const st=%ST%,S=(k,v)=>localStorage.setItem('paker-radio-'+k,JSON.stringify(v));S('welcomed',true);S('updAt',Date.now());S('cc','%CC%');if(%PC%){const c=st.map(x=>({id:x.stationuuid,name:x.name,url:x.url_resolved,logo:'',home:'',cc:x.countrycode,country:'',tags:[x.tags],codec:'MP3',br:192,clicks:9,lat:0,lng:0,hls:false,ok:true}));S('current',c[0]);S('view','country');window.__f=c;
const s=window.__s={};window.paker=new Proxy({version:()=>'%V%',platform:()=>'win32',onRec:(f)=>{s.rec=f},castScan:()=>{},onCast:()=>{},recStart:()=>{s.rec({on:true,file:'D:\\Paker\\Radio Aurora 2026-12-27.mp3'})}},{get:(o,k)=>k in o?o[k]:()=>{}})}})()"""
async def run(b, lang, s):
    cc = CC[lang]; ver = json.loads((APP.parent / "desktop/package.json").read_text())["version"]
    st = [dict(stationuuid=f"s{n}", name=x, url_resolved=f"https://s{n}.example/a.mp3", countrycode=cc, tags=t, bitrate=192, codec="MP3", clickcount=900 - n, lastcheckok=1) for n, (x, t) in enumerate(zip(NAMES, TAGS))]
    cx = await b.new_context(viewport=dict(width=1100, height=720), device_scale_factor=1.5, locale=lang, color_scheme="light", timezone_id="Europe/Warsaw")
    async def serve(r):
        u = r.request.url
        if "/json/countrycodes" in u or "/json/countries" in u: return await r.fulfill(json=[dict(name=c, iso_3166_1=c, stationcount=900 - 20 * i) for i, c in enumerate(["PL", "DE", "GB", "FR", "ES", "IT", "NL", "CZ", "US", "UA", "SE", "TR", "BR", "CA"])], headers={"access-control-allow-origin": "*"})
        if "/json/" in u: return await r.fulfill(json=st if "/stations" in u else [], headers={"access-control-allow-origin": "*"})
        if not u.startswith("https://app/"): return await r.abort()
        f = APP / (u[12:].split("?")[0] or "index.html")
        await (r.fulfill(body=f.read_bytes(), content_type=TYPES.get(f.suffix, "text/plain")) if f.is_file() else r.fulfill(status=404, body=""))
    await cx.route("**/*", serve); await cx.add_init_script(STUB.replace("%L%", lang).replace("%ST%", json.dumps(st)).replace("%CC%", cc).replace("%PC%", "true").replace("%V%", ver))
    g = await cx.new_page(); await g.goto("https://app/"); await g.wait_for_selector("#grid [data-id]"); await g.wait_for_timeout(600)
    calm = lambda: g.evaluate("()=>{document.activeElement&&document.activeElement.blur();document.getElementById('toast').hidden=true}")
    async def show(q): await g.locator(q).first.evaluate("e=>e.scrollIntoView({block:'center'})"); await g.wait_for_timeout(150); await calm()
    await calm(); await s.take(g, "find1", focus=["#tabs [data-v=country]", "#tabs [data-v=tag]"], tap=["#tabs [data-v=country]", "#tabs [data-v=tag]"], zoom=1.6); await g.click("#tabs [data-v=country]"); await g.wait_for_timeout(500); await calm(); await s.take(g, "find1b", focus=["#dlg .box"], tap=["#cq"], zoom=1.5); await g.click("#dx")
    await s.take(g, "fav1", focus=["#player"], tap=["#pf"], zoom=1.6); await g.click("#pf"); await g.click("#dx"); await calm(); await s.take(g, "fav1b", focus=["#tabs [data-v=fav]"], tap=["#tabs [data-v=fav]"], zoom=1.7)
    await s.take(g, "tool1", focus=["#tl"], tap=["#tl"], zoom=1.7); await g.click("#tl"); await g.wait_for_timeout(200); await show("[data-sl='30']"); await s.take(g, "sleep1", focus=["#dlg .box .tools h4", "#as"], tap=["[data-sl='30']"], zoom=1.7); await g.fill("#al", "06:30"); await show("#as"); await s.take(g, "alarm1", focus=["#al", "#as"], tap=["#al", "#as"], zoom=1.7)
    await show("#tsc"); await s.take(g, "back1", focus=["#tsc"], tap=["label:has(#tsc)"], zoom=1.7); await g.check("#tsc"); await g.wait_for_timeout(300); await show("#tsb"); await s.take(g, "back1b", focus=["#tsb"], tap=["#tsb [data-tb='30']"], zoom=1.7)
    await show("#rc"); await s.take(g, "rec1", focus=["#rc"], tap=["#rc"], zoom=1.7); await g.click("#rc"); await g.wait_for_timeout(300); await show("#rc"); await s.take(g, "rec1b", focus=["#rc", "#rf"], tap=["#rc", "#rf"], zoom=1.7)
    await show("#bc"); await s.take(g, "move1", focus=["#bk", "#bl"], tap=["#bc"], zoom=1.7); await g.evaluate("()=>{document.getElementById('bk').value=JSON.stringify(window.__f.slice(0,1)).slice(0,180)}"); await s.take(g, "move1b", focus=["#bk", "#bl"], tap=["#bk", "#bl"], zoom=1.7); await cx.close()
main("radio", run)
