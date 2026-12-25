#!/usr/bin/env python3
"""Ekrany „Czytnik PDF”. Użycie: python3 pomoc/zrodla/ekrany/pdf-reader.py <repozytorium PDF-Reader-by-Paker> [pl,en…]  (najpierw scripts/fetch-pdfjs.sh w repozytorium)
Interfejs jest prawdziwy, przykładowy jest tylko dokument (ten sam co w ekranach Edytora PDF)."""
import pathlib
exec((pathlib.Path(__file__).with_name("pdf-editor.py")).read_text("utf-8").split("async def run")[0])
async def run(b, lang, s):
    i = LANGS.index(lang); cx = await b.new_context(viewport=dict(width=1100, height=720), device_scale_factor=1.5, locale=lang, color_scheme="light")
    async def serve(r):
        u = r.request.url
        if not u.startswith("https://app/"): return await r.abort()
        f = APP / (u[12:].split("?")[0] or "index.html")
        await (r.fulfill(body=f.read_bytes(), content_type=TYPES.get(f.suffix, "application/octet-stream")) if f.is_file() else r.fulfill(status=404, body=""))
    d = await cx.new_page(); await d.set_content(html(i, "offer")); pdf = await d.pdf(prefer_css_page_size=True, print_background=True); await d.close(); await cx.route("**/*", serve)
    async def fresh(doc=True):
        g = await cx.new_page(); await g.add_init_script(f"localStorage.setItem('paker-lang','{lang}');localStorage.setItem('paker-theme','light');localStorage.setItem('paker.reader.settings',JSON.stringify({{lang:'{lang}',theme:'light'}}))"); await g.goto("https://app/"); await g.wait_for_timeout(600)
        if doc: await g.set_input_files("#fileInput", dict(name=W["t"][i] + ".pdf", mimeType="application/pdf", buffer=pdf)); await g.wait_for_selector(".textLayer span"); await g.wait_for_timeout(900)
        return g
    tool = lambda n: f"#tools [data-tool={n}]"; act = lambda a: f"#moreMenu [data-act={a}]"
    calm = lambda: g.evaluate("()=>{document.activeElement&&document.activeElement.blur()}")
    line = lambda n: g.locator(".textLayer").first.locator("span", has_text=W[n][i][0] if lang == "zh" else W[n][i].split(" ")[0]).first
    g = await fresh(False); await s.take(g, "open1", focus=["#welcome .card"], tap=["#btnOpenBig"], zoom=1.5); await g.close()
    g = await fresh(); await s.take(g, "menu1", focus=["#btnMore"], tap=["#btnMore"], zoom=1.6); await g.click("#btnMore"); await g.wait_for_timeout(150); await calm(); await s.take(g, "menu1b", focus=["#btnMore", act("speak")], tap=[act("night"), act("speak")], zoom=1.6)
    await g.locator(act("bookmark")).scroll_into_view_if_needed(); await s.take(g, "mark1", focus=[act("bookmark")], tap=[act("bookmark")], zoom=1.7); await g.click(act("bookmark")); await g.click("#btnSidebar"); await g.click("[data-side=bookmarks]"); await g.wait_for_timeout(400); await calm(); await s.take(g, "mark1b", focus=["#sidebar .tabs", "#bookmarks > :first-child"], tap=["#btnSidebar", "[data-side=bookmarks]"], zoom=1.7); await g.click("#btnSidebar")
    await s.take(g, "find1", focus=["#btnFind"], tap=["#btnFind"], zoom=1.6); await g.click("#btnFind"); await g.fill("#findInput", "Nowak"); await g.keyboard.press("Enter"); await g.wait_for_timeout(700); await calm(); await s.take(g, "find1b", focus=["#findbar"], tap=["#findNext", "#findList"], zoom=1.4); await g.click("#findClose"); await g.close()
    # zakreślacz i notatka
    g = await fresh(); await s.take(g, "high1", focus=[tool("highlight")], tap=[tool("highlight")], zoom=1.6); await g.click(tool("highlight")); await g.wait_for_timeout(400); q = await line("p").bounding_box(); await g.mouse.move(q["x"] + 2, q["y"] + q["height"] / 2); await g.mouse.down(); await g.mouse.move(q["x"] + q["width"] - 2, q["y"] + q["height"] / 2, steps=8); await g.mouse.up(); await g.wait_for_timeout(600)
    await g.evaluate("(r)=>{const d=document.createElement('div');d.id='cel';d.style.cssText=`position:fixed;left:${r.x}px;top:${r.y}px;width:${r.width}px;height:${r.height}px;pointer-events:none`;document.body.append(d)}", q); await s.take(g, "high1b", focus=["#cel"], zoom=1.7)
    await s.take(g, "note1", focus=[tool("note")], tap=[tool("note")], zoom=1.6); await g.click(tool("note")); await g.wait_for_timeout(200); q = await line("n").bounding_box(); await g.mouse.click(q["x"] + q["width"] + 60, q["y"] + 10); await g.wait_for_selector("#dlgNote[open]"); await g.fill("#noteText", "2026-12-27, 10:00"); await s.take(g, "note1b", focus=["#dlgNote"], tap=["#dlgNote .primary"], zoom=1.7); await g.click("#dlgNote .primary"); await g.wait_for_timeout(300); await calm(); await s.take(g, "save1", focus=["#btnSave"], tap=["#btnSave"], zoom=1.7); await g.close()
    # podpis
    g = await fresh(); await s.take(g, "sign1", focus=[tool("sign")], tap=[tool("sign")], zoom=1.6); await g.click(tool("sign")); await g.wait_for_selector("#dlgSign[open]"); await g.wait_for_timeout(200); q = await g.locator("#sigCanvas").bounding_box()
    P = [(.16, .62), (.24, .3), (.3, .66), (.34, .45), (.4, .62), (.47, .4), (.52, .62), (.6, .36), (.63, .64), (.71, .44), (.76, .6), (.86, .5)]
    for n, (x, y) in enumerate(P): await g.mouse.move(q["x"] + x * q["width"], q["y"] + y * q["height"], steps=8); (await g.mouse.down()) if not n else None
    await g.mouse.up(); await s.take(g, "sign1b", focus=["#dlgSign"], tap=["#sigOk"], zoom=1.6); await g.click("#sigOk"); await g.wait_for_selector(".stampEditor"); await g.wait_for_timeout(900); c = await g.locator(".stampEditor").first.bounding_box(); z = await line("s").bounding_box()
    await g.mouse.move(c["x"] + c["width"] / 2, c["y"] + c["height"] / 2); await g.mouse.down(); await g.mouse.move(z["x"] + z["width"] + 20 + c["width"] / 2, z["y"] + z["height"] / 2, steps=10); await g.mouse.up(); await g.wait_for_timeout(400); await s.take(g, "sign1c", focus=[".stampEditor"], zoom=1.5); await cx.close()
main("pdf-reader", run)
