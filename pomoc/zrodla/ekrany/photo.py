#!/usr/bin/env python3
"""Ekrany „Przeglądarka i Edytor Zdjęć”. Użycie: python3 pomoc/zrodla/ekrany/photo.py <repozytorium Photo-by-Paker> [pl,en…]  (najpierw ./sync.sh)
Interfejs jest prawdziwy, zdjęcia przykładowe są narysowane."""
import pathlib, sys
from aparat import main
APP = pathlib.Path(sys.argv[1]).resolve() / "web"
TYPES = {".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".png": "image/png", ".webp": "image/webp", ".wasm": "application/wasm"}
def hills(y, h, c, k): return f'<path d="M0 {y} ' + " ".join(f"Q{x+80} {y-h*(1 if (x//160+k)%2 else .35)} {x+160} {y-h*.3*((x//160)%3)}" for x in range(0, 1600, 160)) + f' V1000 H0Z" fill="{c}"/>'
def scene(sky, sun, a, b, c, extra=""):
    return f'<body style="margin:0"><svg xmlns="http://www.w3.org/2000/svg" width="1500" height="1000" viewBox="0 0 1500 1000"><defs><linearGradient id="s" x2="0" y2="1"><stop stop-color="{sky[0]}"/><stop offset="1" stop-color="{sky[1]}"/></linearGradient><linearGradient id="w" x2="0" y2="1"><stop stop-color="{sky[1]}"/><stop offset="1" stop-color="{c}"/></linearGradient></defs><rect width="1500" height="1000" fill="url(#s)"/><circle cx="{sun[0]}" cy="{sun[1]}" r="70" fill="#fff6d8"/>{hills(520,260,a,0)}{hills(610,150,b,1)}<rect y="690" width="1500" height="310" fill="url(#w)"/>{extra}</svg>'
BOAT = '<g transform="translate(430 760)"><path d="M0 60h260l-40 50H40z" fill="#8a3b22"/><path d="M125 55V-120L235 40H125z" fill="#fff"/><path d="M115 55V-90L30 40h85z" fill="#ffd9a8"/></g>'
BALL = '<circle cx="560" cy="130" r="26" fill="#e02b2b"/><circle cx="552" cy="122" r="8" fill="#ff9b9b"/><path d="M560 156q-8 30 4 56" fill="none" stroke="#445" stroke-width="3"/>'
SCENES = [("Lake.jpg", scene(("#4a90d9", "#cfe6f7"), (1180, 190), "#7b96ad", "#3f6b52", "#2f6f8f", BOAT + BALL)), ("Sunset.jpg", scene(("#3b2a5e", "#ff9d5c"), (760, 380), "#6b4a72", "#3a2d4c", "#7a3f52")), ("Meadow.jpg", scene(("#69b7ee", "#eaf6ff"), (300, 200), "#8fb58a", "#5a9a4a", "#4f8f3f", "".join(f'<circle cx="{(i*137)%1500}" cy="{730+(i*61)%260}" r="13" fill="{["#fff","#ffd23f","#ff6f91"][i%3]}"/>' for i in range(60))))]
FILES = None
async def run(b, lang, s):
    global FILES
    if not FILES:
        g = await b.new_page(viewport=dict(width=1500, height=1000)); made = []
        for n, h in SCENES: await g.set_content(h); made.append(dict(name=n, mimeType="image/jpeg", buffer=await g.screenshot(type="jpeg", quality=88)))
        await g.close(); FILES = made  # dopiero gotowy komplet, bo języki idą równolegle
    cx = await b.new_context(viewport=dict(width=1100, height=720), device_scale_factor=1.5, locale=lang, color_scheme="light")
    async def serve(r):
        u = r.request.url
        if not u.startswith("https://app/"): return await r.abort()
        f = APP / (u[12:].split("?")[0] or "index.html")
        await (r.fulfill(body=f.read_bytes(), content_type=TYPES.get(f.suffix, "text/plain")) if f.is_file() else r.fulfill(status=404, body=""))
    await cx.route("**/*", serve); await cx.add_init_script(f"localStorage.setItem('paker-lang','{lang}');localStorage.setItem('paker-theme','light')")
    g = await cx.new_page(); await g.goto("https://app/"); await g.wait_for_selector("#eOpen"); await g.wait_for_timeout(700)
    async def calm(t=300): await g.evaluate("()=>{document.activeElement&&document.activeElement.blur();const t=document.querySelector('#toast');if(t)t.hidden=true}"); await g.mouse.move(3, 400); await g.wait_for_timeout(t)
    await s.take(g, "open1", focus=["#eOpen"], tap=["#eOpen"], zoom=1.6)
    await g.set_input_files("#fileIn", FILES); await g.wait_for_selector("#strip:not([hidden])"); await calm(900)
    async def point(x, y): r = await g.locator("#cv").bounding_box(); k = min(1, (r["width"] - 16) / 1500, (r["height"] - 16) / 1000); return r["x"] + r["width"] / 2 + (x - 750) * k, r["y"] + r["height"] / 2 + (y - 500) * k
    async def drag(*p):
        await g.mouse.move(*await point(*p[0])); await g.mouse.down()
        for q in p[1:]: await g.mouse.move(*await point(*q), steps=5)
        await g.mouse.up()
    await s.take(g, "open2", focus=["#strip"], tap=["#bPrev", "#bNext"], zoom=1.0)
    await s.take(g, "erase1", focus=["#bTools"], tap=["#bTools"], zoom=1.7); await g.click("#bTools"); await g.wait_for_timeout(200); er = "#menu button >> nth=" + str(await g.evaluate("()=>[...document.querySelectorAll('#menu button')].findIndex(b=>b.textContent.includes(PakerI18n.translator(document.documentElement.lang)('Gumka do obiektów')))"))
    await g.locator(er).scroll_into_view_if_needed(); await s.take(g, "erase1b", focus=[er], tap=[er], zoom=1.6); await g.click(er); await g.select_option("#dw", "16"); await g.wait_for_timeout(300)
    await g.mouse.move(*await point(545, 112)); await g.mouse.down()
    for q in ((575, 112), (575, 145), (545, 145), (560, 130), (560, 175), (564, 214)): await g.mouse.move(*await point(*q), steps=5)
    await g.wait_for_timeout(200); await s.take(g, "erase2", zoom=1.0); await g.mouse.up(); await g.wait_for_timeout(1500); await calm(); await s.take(g, "erase2b", focus=["#dDone", "#bUndo"], tap=["#bUndo"], zoom=1.0); await g.click("#dDone")
    await s.take(g, "crop1", focus=["#bCrop"], tap=["#bCrop"], zoom=1.7); await g.click("#bCrop"); await calm(); await s.take(g, "crop1b", focus=["#cropbar"], tap=["#cr", "#crOk"], zoom=1.3); await g.click("#crOk"); await calm(700)
    await s.take(g, "adj1", focus=["#bAdjust"], tap=["#bAdjust"], zoom=1.7); await g.click("#bAdjust"); await g.wait_for_selector("#aauto"); await calm(); await s.take(g, "adj1b", focus=["#dlg .box"], tap=["#aauto", "#aok"], zoom=1.4); await g.click("#aauto"); await g.wait_for_timeout(300); await g.click("#aok"); await calm(700)
    await s.take(g, "save1", focus=["#bSaveAs"], tap=["#bSaveAs"], zoom=1.7)
    await s.take(g, "mail1", focus=["#bBatch"], tap=["#bBatch"], zoom=1.7); await g.click("#bBatch"); await g.wait_for_selector("#bpre"); await g.click("[data-p=mail]"); await calm(); await s.take(g, "mail2", focus=["#bpre"], tap=["[data-p=mail]"], zoom=1.6); await g.locator("#bok").scroll_into_view_if_needed(); await s.take(g, "mail3", focus=["#bgps", "#bok"], tap=["label:has(#bgps)", "#bok"], zoom=1.4); await g.click("#bno")
    await g.click("#bTools"); await g.wait_for_timeout(200); await s.take(g, "pdf1", focus=["#menu button >> nth=0"], tap=["#menu button >> nth=0"], zoom=1.6); await g.click("#menu button >> nth=0"); await g.wait_for_selector("#pok"); await calm(); await s.take(g, "pdf2", focus=["#dlg .box"], tap=["#pp", "#pok"], zoom=1.3); await cx.close()
main("photo", run)
