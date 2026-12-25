#!/usr/bin/env python3
"""Ekrany „QR Skaner i Generator”. Użycie: python3 pomoc/zrodla/ekrany/qr.py <repozytorium QR-by-Paker> [pl,en…]  (najpierw ./sync.sh)
Interfejs i kody są prawdziwe, przykładowe są tylko dane."""
import base64, pathlib, sys
from aparat import main, LANGS
APP = pathlib.Path(sys.argv[1]).resolve() / "web"
TYPES = {".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png"}
NET = "Dom|Home|Zuhause|Maison|Casa|Casa|Casa|Thuis|Domov|Domov|Dim|Dom|Ev|Home".split("|"); assert len(NET) == 14
STUB = "(()=>{localStorage.setItem('paker-lang','%L%');localStorage.setItem('paker-qr-lang','\"%L%\"');localStorage.setItem('paker-theme','light');window.paker={save:async()=>true,shot:async()=>null}})()"
async def run(b, lang, s):
    net = NET[LANGS.index(lang)]
    async def ctx(w, h, dpr, pc):
        cx = await b.new_context(viewport=dict(width=w, height=h), device_scale_factor=dpr, locale=lang, color_scheme="light")
        async def serve(r):
            u = r.request.url
            if not u.startswith("https://app/"): return await r.abort()
            f = APP / (u[12:].split("?")[0] or "index.html")
            await (r.fulfill(body=f.read_bytes(), content_type=TYPES.get(f.suffix, "text/plain")) if f.is_file() else r.fulfill(status=404, body=""))
        await cx.route("**/*", serve); await cx.add_init_script((STUB if pc else STUB.split("window.paker=")[0] + "})()").replace("%L%", lang))
        g = await cx.new_page(); await g.goto("https://app/"); await g.wait_for_selector("#camBtn"); await g.wait_for_timeout(500); return cx, g
    calm = lambda: g.evaluate("()=>{document.activeElement&&document.activeElement.blur();document.querySelectorAll('.toast').forEach(t=>t.remove())}")
    # telefon: skanowanie
    cx, g = await ctx(390, 780, 2, False)
    code = await g.evaluate("""(t)=>{const m=PakerQR.matrix(t,'M'),n=m.n,k=8,c=document.createElement('canvas');c.width=c.height=(n+8)*k;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.fillStyle='#000';for(let r=0;r<n;r++)for(let q=0;q<n;q++)if(m.get(r,q))x.fillRect((q+4)*k,(r+4)*k,k,k);return c.toDataURL().split(',')[1]}""", "https://paczka-doplata.example/pay")
    await s.take(g, "scan1", focus=["#pgScan .card"], tap=["#camBtn"], zoom=1.0)
    await g.set_input_files("#file", dict(name="kod.png", mimeType="image/png", buffer=base64.b64decode(code))); await g.wait_for_selector("#resBox .res"); await calm(); await g.locator("#resBox").evaluate("e=>e.closest('.card').scrollIntoView({block:'center'})"); await g.wait_for_timeout(150)
    await s.take(g, "scan3", focus=["#resBox"], tap=["#resBox [data-a=open]"], zoom=1.0); await cx.close()
    # komputer
    cx, g = await ctx(1100, 720, 1.5, True); await s.take(g, "scan2", focus=["#drop", "#screen"], tap=["#pick", "#screen"], zoom=1.7)
    await g.click("#tabGen"); await g.click("#types [data-t=wifi]"); await calm(); await s.take(g, "wifi1", focus=[".tabsbar", "#types"], tap=["#tabGen", "#types [data-t=wifi]"], zoom=1.6)
    await g.fill("#f_ssid", net + "-WiFi"); await g.fill("#f_pass", "Lato-2026-Morze"); await g.wait_for_timeout(300); await calm(); await s.take(g, "wifi2", focus=["#types", "#f_pass"], tap=["#f_ssid", "#f_pass"], zoom=1.6); await g.evaluate("()=>document.querySelectorAll('.side').forEach(e=>{e.scrollTop=0})"); await g.wait_for_timeout(120); await s.take(g, "wifi3", focus=["#prevCard .preview", "#savePng"], tap=["#savePng"], zoom=1.5)
    await g.click("#types [data-t=url]"); await g.fill("#f_url", "pakersoft.com"); await g.evaluate("()=>{const f=document.getElementById('fg');f.value='#1556b0';f.dispatchEvent(new Event('input',{bubbles:true}))}"); await g.click("#styles [data-v=round]"); await g.wait_for_timeout(300); await calm()
    await g.locator("#styles").evaluate("e=>e.scrollIntoView({block:'center'})"); await g.wait_for_timeout(150); await s.take(g, "look1", focus=["#fg", "#styles"], tap=["#fg", "#styles [data-v=round]"], zoom=1.6)
    await g.click("#logoOwn"); await g.wait_for_timeout(500); await calm(); await g.locator("#logoBtn").evaluate("e=>e.scrollIntoView({block:'center'})"); await g.wait_for_timeout(150); await s.take(g, "look2", focus=["#logoBtn", "#logoOwn"], tap=["#logoBtn"], zoom=1.7)
    await g.evaluate("()=>document.querySelectorAll('.side').forEach(e=>{e.scrollTop=0})"); await g.wait_for_timeout(120); await s.take(g, "look3", focus=["#prevCard .preview", "#savePng"], tap=["#savePng", "#saveSvg"], zoom=1.5); await cx.close()
main("qr", run)
