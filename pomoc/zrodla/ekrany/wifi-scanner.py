#!/usr/bin/env python3
"""Ekrany „Skaner Wi-Fi”. Użycie: python3 pomoc/zrodla/ekrany/wifi-scanner.py <repozytorium WiFi-Scanner-by-Paker> [pl,en…]  (najpierw ./sync.sh)
Interfejs jest prawdziwy, przykładowe są tylko sieci."""
import pathlib, sys
from aparat import main
APP = pathlib.Path(sys.argv[1]).resolve() / "desktop" / "app"
TYPES = {".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png"}
STUB = r"""(()=>{localStorage.setItem('paker-lang','%L%');localStorage.setItem('paker-theme','light');let k=0;
const N=(ssid,b,dbm,channel,band,security,standard,width,x)=>({ssid,bssid:b,dbm,percent:Math.min(100,2*(dbm+100)),channel,band,freq:band[0]==='2'?2407+5*channel:5000+5*channel,security,securityLevel:security==='WPA3'?3:security==='WPA2'?2:0,standard,width,vendor:'',radio:'',...x});
window.paker={scan:async()=>{k++;return{measuredAt:Date.now(),connection:{ssid:'Home',bssid:'9c:53:22:10:20:31'},networks:[
N('Home','9c:53:22:10:20:31',-46+(k%3)*2,44,'5 GHz','WPA3','Wi-Fi 6',80,{vendor:'TP-Link',connected:true,rate:1201}),N('Home','9c:53:22:10:20:30',-52,6,'2.4 GHz','WPA2','Wi-Fi 6',20,{vendor:'TP-Link'}),
N('Maple 12','50:c7:bf:aa:01:10',-58,6,'2.4 GHz','WPA2','Wi-Fi 4',20,{vendor:'TP-Link'}),N('FibreBox-7A','a8:9f:ec:22:11:07',-63,6,'2.4 GHz','WPA2','Wi-Fi 5',20,{vendor:'ARRIS'}),N('Sunny','00:25:9c:31:44:02',-71,11,'2.4 GHz','WPA2','Wi-Fi 4',20,{vendor:'Cisco-Linksys'}),
N('Maple 12','50:c7:bf:aa:01:11',-66,36,'5 GHz','WPA2','Wi-Fi 5',80,{vendor:'TP-Link'}),N('Cafe Guest','f0:9f:c2:18:90:33',-79,11,'2.4 GHz','Otwarta','Wi-Fi 4',20,{vendor:'Ubiquiti'}),N('Office 5G','f0:9f:c2:18:90:34',-82,100,'5 GHz','WPA3','Wi-Fi 6',80,{vendor:'Ubiquiti'})]}}};})()"""
async def run(b, lang, s):
    cx = await b.new_context(viewport=dict(width=1180, height=700), device_scale_factor=1.5, locale=lang, color_scheme="light")
    async def serve(r):
        u = r.request.url
        if not u.startswith("https://app/"): return await r.abort()
        f = APP / (u[12:].split("?")[0] or "index.html")
        await (r.fulfill(body=f.read_bytes(), content_type=TYPES.get(f.suffix, "text/plain")) if f.is_file() else r.fulfill(status=404, body=""))
    await cx.route("**/*", serve); await cx.add_init_script(STUB.replace("%L%", lang))
    g = await cx.new_page(); await g.goto("https://app/"); await g.wait_for_selector("#rows tr"); await g.wait_for_timeout(700)
    async def calm(t=250): await g.evaluate("()=>{document.activeElement&&document.activeElement.blur()}"); await g.mouse.move(3, 690); await g.wait_for_timeout(t)
    await s.take(g, "net1", focus=["#scan"], tap=["#scan"], zoom=1.7)
    for _ in range(4): await g.click("#scan"); await g.wait_for_timeout(120)
    await calm(); await s.take(g, "net1b", focus=["#netCard"], zoom=1.3)
    row = "#rows tr >> nth=1"; await s.take(g, "net2", focus=[row + " >> td >> nth=0"], tap=[row + " >> td >> nth=0"], zoom=1.4); await g.click(row); await calm(); await s.take(g, "net2b", focus=["#detail"], zoom=1.6)
    await s.take(g, "chan1", focus=[".vtab[data-v=kanaly]"], tap=[".vtab[data-v=kanaly]"], zoom=1.7); await g.click(".vtab[data-v=kanaly]"); await calm(400); await s.take(g, "chan1b", focus=["#recCard"], zoom=1.4)
    await s.take(g, "chan2", focus=["#chanCard h2", "#chan"], tap=["#ctabs .tab >> nth=0"], zoom=1.1)
    await g.click(".vtab[data-v=sieci]"); await calm(); await s.take(g, "find1", focus=["#finder"], tap=["#finder"], zoom=1.7); await g.click("#finder"); await calm(); await s.take(g, "find2", focus=["#detail"], zoom=1.6); await g.click("#finder")
    await calm(); await s.take(g, "save1", focus=["#csv", "#json"], tap=["#csv"], zoom=1.7); await cx.close()
main("wifi-scanner", run)
