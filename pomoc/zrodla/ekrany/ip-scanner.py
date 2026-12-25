#!/usr/bin/env python3
"""Ekrany „Skaner IP”. Użycie: python3 pomoc/zrodla/ekrany/ip-scanner.py <repozytorium IP-Scanner-by-Paker> [pl,en…]
Interfejs jest prawdziwy, urządzenia pochodzą z trybu pokazowego programu (web/demo.js) z nazwami bez polskich słów."""
import pathlib, sys
from aparat import main
APP = pathlib.Path(sys.argv[1]).resolve() / "web"
TYPES = {".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".webp": "image/webp"}
SWAP = {"NAS-DOM": "NAS-HOME", "DESKTOP-JACEK": "DESKTOP-PC1", "drukarka-biuro": "brother-printer", "kamera-wejscie": "camera-door", "LAPTOP-ANIA": "LAPTOP-02", "serwer-plikow": "file-server", "stary-telefon": "old-phone", "skan-sieci.csv": "network.csv"}
async def run(b, lang, s):
    cx = await b.new_context(viewport=dict(width=1240, height=720), device_scale_factor=1.5, locale=lang, color_scheme="light", bypass_csp=True)
    async def serve(r):
        u = r.request.url
        if not u.startswith("https://app/"): return await r.abort()
        f = APP / (u[12:].split("?")[0] or "index.html")
        if not f.is_file(): return await r.fulfill(status=404, body="")
        d = f.read_bytes()
        if f.name == "demo.js":
            for a, c in SWAP.items(): d = d.replace(a.encode(), c.encode())
        await r.fulfill(body=d, content_type=TYPES.get(f.suffix, "text/plain"))
    await cx.route("**/*", serve); await cx.add_init_script(f"localStorage.setItem('lang','{lang}');localStorage.setItem('paker-lang','{lang}');localStorage.setItem('paker-theme','light')")
    g = await cx.new_page(); await g.goto("https://app/"); await g.wait_for_timeout(1500)
    async def calm(t=250): await g.evaluate("()=>{document.activeElement&&document.activeElement.blur();const b=document.querySelector('#banner');if(b&&!b.querySelector('.primary')&&!window.__keep)b.hidden=true}"); await g.mouse.move(3, 715); await g.wait_for_timeout(t)
    act = lambda icon: f"#actions button:has(use[href='#i-{icon}'])"
    row = lambda ip: f"#rows tr[data-ip='{ip}']"
    await calm(); await s.take(g, "scan1", focus=["#range", "#scan"], tap=["#scan"], zoom=1.5); await g.click("#scan"); await g.wait_for_function("()=>!document.querySelector('#scan use').getAttribute('href').includes('stop')&&document.querySelectorAll('#rows tr').length>10", timeout=20000); await g.wait_for_timeout(500)
    await g.evaluate("()=>{window.__keep=true}"); await calm(); await s.take(g, "scan2", focus=["#grid"], zoom=1.0); await s.take(g, "new1", focus=["#banner"], tap=["#banner button >> nth=0"], zoom=1.4); await s.take(g, "new2", focus=[row("192.168.1.40") + " >> td >> nth=0", row("192.168.1.40") + " >> td >> nth=2"], zoom=1.4)
    r = row("192.168.1.15"); await s.take(g, "open1", focus=[r + " >> td >> nth=0"], tap=[r + " >> td >> nth=0"], zoom=1.5); await g.click(r + " >> td >> nth=0"); await calm(); await s.take(g, "open1b", focus=[act("globe")], tap=[act("globe")], zoom=1.6)
    r = row("192.168.1.12"); await g.click(r + " >> td >> nth=0"); await calm(); await s.take(g, "open2", focus=[act("monitor"), act("folder")], tap=[act("monitor"), act("folder")], zoom=1.6)
    await s.take(g, "wake1", focus=[r + " >> td >> nth=0"], tap=[r + " >> td >> nth=0"], zoom=1.5); await s.take(g, "wake1b", focus=[act("power")], tap=[act("power")], zoom=1.6)
    r = row("192.168.1.40"); await g.click(r + " >> td >> nth=0"); await calm(); await s.take(g, "name1", focus=[act("edit")], tap=[act("edit")], zoom=1.6); await g.click(act("edit")); await g.fill("#nameInput", "Raspberry Pi"); await calm(); await s.take(g, "name1b", focus=["#dlgName .dlg"], tap=["#nameGo"], zoom=1.6); await g.click("#nameGo")
    await calm(); await s.take(g, "exp1", focus=["#menuBtn"], tap=["#menuBtn"], zoom=1.7); await g.click("#menuBtn"); await calm(); await s.take(g, "exp1b", focus=["#menu button >> nth=0"], tap=["#menu button >> nth=0"], zoom=1.6); await cx.close()
main("ip-scanner", run)
