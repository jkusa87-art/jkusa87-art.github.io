#!/usr/bin/env python3
"""Ekrany „Sprawdź IMEI”. Użycie: python3 pomoc/zrodla/ekrany/imei.py <repozytorium IMEI-by-Paker> [pl,en…]  (najpierw ./sync.sh)
Interfejs i odczyt numeru ze zdjęcia są prawdziwe; telefon, jego zdjęcie i naklejka są wymyślone, a numery to przykłady z pól programu."""
import io, json, pathlib, sys, urllib.parse
from PIL import Image, ImageDraw, ImageFont
from aparat import main, app, calm
R = pathlib.Path(sys.argv[1]).resolve(); APP = R / "desktop" / "app"; IMEI = "352099001761481"
F = lambda n, b=True: ImageFont.truetype(f"/usr/share/fonts/truetype/dejavu/DejaVuSans{'-Bold' if b else ''}.ttf", n)
def label():
    im = Image.new("RGB", (1200, 700), "#8a6a4a"); d = ImageDraw.Draw(im); d.rounded_rectangle((90, 90, 1110, 610), 24, fill="#fbfbf8")
    d.text((150, 140), "PAKER PHONE 5", font=F(60), fill="#111"); d.text((150, 225), "128 GB  Dual SIM", font=F(38, False), fill="#333"); d.text((150, 330), "IMEI: " + IMEI, font=F(58), fill="#111")
    x = 150
    for i in range(110): w = 3 + (i * 7 % 5); d.rectangle((x, 450, x + w, 550), fill="#111"); x += w + 3 + (i * 5 % 3); 
    o = io.BytesIO(); im.save(o, "PNG"); return o.getvalue()
def phone():
    im = Image.new("RGB", (480, 480), "#eef2f9"); d = ImageDraw.Draw(im); d.rounded_rectangle((150, 40, 330, 440), 30, fill="#1d2639"); d.rounded_rectangle((160, 52, 320, 428), 22, fill="#3b9eff")
    d.rounded_rectangle((160, 240, 320, 428), 22, fill="#f08a2c"); d.ellipse((232, 62, 248, 78), fill="#111"); o = io.BytesIO(); im.save(o, "PNG"); return o.getvalue()
LABEL, PHONE = label(), phone()
STUB = r"""navigator.mediaDevices.getUserMedia=async()=>{const c=document.createElement('canvas');c.width=1280;c.height=720;const g=c.getContext('2d'),i=new Image();i.src='https://app/__label.png';await i.decode();setInterval(()=>g.drawImage(i,0,0,1280,720),100);g.drawImage(i,0,0,1280,720);return c.captureStream(10)};"""
def edit(n, d):
    if n != "tac/3520.json": return d
    j = json.loads(d); j["records"]["35209900"] = "Paker|Paker Phone 5, PKR-501, 2024"; return json.dumps(j).encode()
def net(u):
    q = urllib.parse.parse_qs(urllib.parse.urlparse(u).query); J = lambda o: dict(status=200, content_type="application/json", headers={"access-control-allow-origin": "*"}, body=json.dumps(o))
    if "commons.wikimedia.org" in u: return J({"query": {"pages": [{"index": 1, "title": "File:Paker Phone 5.png", "imageinfo": [{"thumburl": "https://upload.wikimedia.org/p.png", "url": "https://upload.wikimedia.org/p.png", "descriptionurl": "https://commons.wikimedia.org/wiki/x"}]}]}})
    if "upload.wikimedia.org" in u: return dict(status=200, content_type="image/png", body=PHONE)
    if "wikipedia.org" in u and "search" in q.get("list", []): return J({"query": {"search": []}})
async def run(b, lang, s):
    async def start():
        g = await app(b, lang, APP, STUB, edit=edit, net=net)
        await g.context.route("https://app/__label.png", lambda r: r.fulfill(status=200, content_type="image/png", body=LABEL)); await calm(g, 700); return g
    top = lambda sel: g.evaluate("s=>{const e=document.querySelector(s),r=document.querySelector('#res');r.scrollTop+=e.getBoundingClientRect().top-r.getBoundingClientRect().top-12}", sel)
    g = await start(); go = "#form .btn.pri"
    await g.fill("#num", "35 209900 176148 1"); await calm(g); await s.take(g, "tel1", focus=["#num", go], tap=[go], zoom=1.6); await g.click(go); await g.wait_for_selector("#photo img"); await calm(g, 500)
    await s.take(g, "tel2", focus=["#res .hero"], zoom=1.6); await s.take(g, "tel2b", focus=["#res .hero .alert"], zoom=1.7); await s.take(g, "uzy1", focus=["#num", go], zoom=1.6)
    await top("#links [data-topic]"); await calm(g); await s.take(g, "ster2", focus=["#links .topics"], tap=["#links [data-topic=battery]"], zoom=1.5); await g.click("#links [data-topic=battery]"); await calm(g); await s.take(g, "ster2b", focus=["#links .blk:first-child .btn.ext >> nth=0", "#links .blk:first-child .btn.ext >> nth=2"], tap=["#links .blk:first-child .btn.ext >> nth=1"], zoom=1.6)
    k = '#links .btn[data-url*="imei.info"]'; await top(k); await calm(g); await s.take(g, "uzy2", focus=[k], tap=[k], zoom=1.7)
    d = '#links .btn[data-url*="oem-usb"]'; await top(d); await calm(g); await s.take(g, "ster1", focus=[d], tap=[d], zoom=1.7); await g.context.close()
    g = await start(); await s.take(g, "fot1", focus=["#btnPhoto"], tap=["#btnPhoto"], zoom=1.7); await g.set_input_files("#file", files=[dict(name="label.png", mimeType="image/png", buffer=LABEL)]); await g.wait_for_selector("#cands .cand", timeout=60000); await calm(g, 300)
    await s.take(g, "fot2", focus=["#ocr"], tap=["#cands .cand >> nth=0"], zoom=1.5); await g.click("#cands .cand >> nth=0"); await calm(g); await s.take(g, "fot2b", focus=["#num", go], tap=[go], zoom=1.6)
    await g.click("#tabPc"); await g.click("#tabPhone"); await calm(g, 300); await s.take(g, "fot3", focus=["#btnCam"], tap=["#btnCam"], zoom=1.7); await g.click("#btnCam"); await g.wait_for_selector("#vwrap:not([hidden])"); await g.wait_for_timeout(500); await s.take(g, "fot3b", focus=["#vwrap"], zoom=1.4); await g.context.close()
    g = await start(); await s.take(g, "lap1", focus=["#tabPc"], tap=["#tabPc"], zoom=1.7); await g.click("#tabPc"); await g.fill("#num", "5CD1234XYZ"); await calm(g, 300); await s.take(g, "lap1b", focus=["#num", go], zoom=1.6); await s.take(g, "lap2", focus=["#num", go], tap=[go], zoom=1.6); await g.click(go); await calm(g, 400)
    await s.take(g, "lap2b", focus=["#res .blk .kv"], zoom=1.5); w = "#res .btn.ext >> nth=0"; await g.locator(w).scroll_into_view_if_needed(); await calm(g); await s.take(g, "lap3", focus=[w], tap=[w], zoom=1.7); await g.context.close()
main("imei", run)
