#!/usr/bin/env python3
"""Ekrany „Edytor PDF”. Użycie: python3 pomoc/zrodla/ekrany/pdf-editor.py <repozytorium PDF-Editor-by-Paker> [pl,en…]  (najpierw scripts/fetch-libs.sh w repozytorium)
Interfejs jest prawdziwy, przykładowe są tylko dokumenty (powstają tutaj, w języku użytkownika)."""
import base64, io, json, pathlib, sys
from aparat import main, LANGS
APP = pathlib.Path(sys.argv[1]).resolve() / "web"
TYPES = {".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".png": "image/png", ".webp": "image/webp", ".svg": "image/svg+xml", ".wasm": "application/wasm"}
W = {k: v.split("|") for k, v in {
 "t": "Oferta|Offer|Angebot|Offre|Oferta|Offerta|Proposta|Offerte|Nabídka|Ponuka|Пропозиція|Предложение|Teklif|报价单",
 "n": "Klient: Anna Nowak|Customer: Anna Nowak|Kundin: Anna Nowak|Cliente : Anna Nowak|Cliente: Anna Nowak|Cliente: Anna Nowak|Cliente: Anna Nowak|Klant: Anna Nowak|Zákaznice: Anna Nowak|Zákazníčka: Anna Nowak|Клієнтка: Anna Nowak|Клиент: Anna Nowak|Müşteri: Anna Nowak|客户：Anna Nowak",
 "f": "Telefon: 000 000 000|Phone: 000 000 000|Telefon: 000 000 000|Téléphone : 000 000 000|Teléfono: 000 000 000|Telefono: 000 000 000|Telefone: 000 000 000|Telefoon: 000 000 000|Telefon: 000 000 000|Telefón: 000 000 000|Телефон: 000 000 000|Телефон: 000 000 000|Telefon: 000 000 000|电话：000 000 000",
 "p": "Cena: 1 200|Price: 1 200|Preis: 1 200|Prix : 1 200|Precio: 1 200|Prezzo: 1 200|Preço: 1 200|Prijs: 1 200|Cena: 1 200|Cena: 1 200|Ціна: 1 200|Цена: 1 200|Fiyat: 1 200|价格：1 200",
 "s": "Podpis:|Signature:|Unterschrift:|Signature :|Firma:|Firma:|Assinatura:|Handtekening:|Podpis:|Podpis:|Підпис:|Подпись:|İmza:|签名：",
 "a": "Załącznik|Appendix|Anlage|Annexe|Anexo|Allegato|Anexo|Bijlage|Příloha|Príloha|Додаток|Приложение|Ek|附件"}.items()}
assert all(len(v) == 14 for v in W.values())
CSS = "@page{size:A4;margin:0}body{margin:0;font:19px Inter,'Noto Sans','Noto Sans CJK SC',sans-serif;color:#1c2536}.s{width:210mm;height:296.5mm;box-sizing:border-box;padding:22mm 20mm;page-break-after:always;position:relative;overflow:hidden}h1{font-size:44px;margin:0 0 14mm;color:#1f4e8c}p{margin:0 0 9mm;font-size:24px}i{display:block;height:9px;border-radius:5px;background:#dfe4ec;margin:0 0 15px}i:nth-of-type(3n){width:72%}.b{height:70mm;border-radius:12px;margin:0 0 12mm}"
bars = lambda n: "<i></i>" * n
def html(i, k):
    w = lambda x: W[x][i]; pic = lambda a, b: f'<div class="b" style="background:linear-gradient(135deg,{a},{b})"></div>'
    if k in ("offer", "offer2"): s = [f'<h1>{w("t")}</h1><p>{w("n")}</p><p>{w("f")}</p><p>{w("p") if k == "offer" else w("p").replace("200", "350")}</p><p>{w("s")}</p>{bars(12)}'] + [f"<h1>{n}</h1>{x}" for n, x in ((2, pic("#7fb7be", "#1d4e89") + bars(12)), (3, bars(24)), (4, pic("#f3b562", "#b5532a") + bars(10)))]
    elif k == "add": s = [f'<h1>{w("a")}</h1>{pic("#a7d49b", "#0b3d2e")}{bars(12)}', f'<h1>{w("a")} 2</h1>{bars(20)}']
    else:  # skan: polski albo angielski, bo te języki czyta program
        j = 0 if i == 0 else 1; s = [f'<h1>{W["t"][j]}</h1><p>{W["n"][j]}</p><p>{W["f"][j]}</p><p>{W["p"][j]}</p>{pic("#c9ccd3", "#8b919e")}']
    return f"<meta charset=utf-8><style>{CSS}</style>" + "".join(f'<div class=s>{x}</div>' for x in s)
async def run(b, lang, s):
    i = LANGS.index(lang); cx = await b.new_context(viewport=dict(width=1100, height=720), device_scale_factor=1.5, locale=lang, color_scheme="light")
    async def serve(r):
        u = r.request.url
        if not u.startswith("https://app/"): return await r.abort()
        f = APP / (u[12:].split("?")[0] or "index.html")
        await (r.fulfill(body=f.read_bytes(), content_type=TYPES.get(f.suffix, "application/octet-stream")) if f.is_file() else r.fulfill(status=404, body=""))
    d = await cx.new_page(); pdf = {}
    for k in ("offer", "add", "offer2"): await d.set_content(html(i, k)); pdf[k] = await d.pdf(prefer_css_page_size=True, print_background=True)
    await d.set_viewport_size(dict(width=794, height=1122)); await d.set_content(html(i, "scan")); scan = await d.screenshot(type="jpeg", quality=90); await d.close()
    await cx.route("**/*", serve)
    F = lambda n, x, t="application/pdf": dict(name=n, mimeType=t, buffer=x)
    async def fresh(f=None):
        g = await cx.new_page(); await g.add_init_script(f"localStorage.setItem('paker-lang','{lang}');localStorage.setItem('paker.editor.settings',JSON.stringify({{lang:'{lang}',theme:'light'}}))"); await g.goto("https://app/"); await g.wait_for_timeout(500)
        if f: await g.set_input_files("#fileInput", f); await g.wait_for_function("document.getElementById('bigImg').naturalWidth>0&&document.getElementById('loading').hidden"); await g.wait_for_timeout(900)
        return g
    offer = F(W["t"][i] + ".pdf", pdf["offer"]); mode = lambda m: f"#modeBar [data-mode={m}]"; act = lambda a: f"#tools [data-act={a}]"
    # tekst i podpis
    g = await fresh(); await s.take(g, "open1", focus=["#welcome .card"], tap=["#btnOpenBig"], zoom=1.5); await g.close()
    g = await fresh(offer); await s.take(g, "text1", focus=[mode("text")], tap=[mode("text")], zoom=1.7); await g.click(mode("text")); await g.wait_for_selector(".txhit"); await g.wait_for_timeout(300)
    await g.evaluate("()=>{const h=[...document.querySelectorAll('.txhit')].sort((a,b)=>a.getBoundingClientRect().top-b.getBoundingClientRect().top);h[3].id='cel'}"); await s.take(g, "text1b", focus=["#bigStage"], tap=["#cel"], zoom=1.7)
    await g.click("#cel"); await g.wait_for_selector(".ovtext"); await g.wait_for_timeout(300); await g.keyboard.type(W["p"][i].replace("200", "350")); await s.take(g, "text1c", focus=[".ovtext", "#propBar"], zoom=1.7); await g.keyboard.press("Escape"); await g.wait_for_timeout(200)
    await s.take(g, "sign1", focus=[mode("sign")], tap=[mode("sign")], zoom=1.7); [await g.click("#zoomOut") for _ in range(4)]; await g.wait_for_timeout(500); await g.click(mode("sign")); await g.wait_for_selector("#dlgSign[open]"); q = await g.locator("#signPad").bounding_box()
    P = [(.16, .62), (.24, .3), (.3, .66), (.34, .45), (.4, .62), (.47, .4), (.52, .62), (.6, .36), (.63, .64), (.71, .44), (.76, .6), (.86, .5)]
    for n, (x, y) in enumerate(P): await g.mouse.move(q["x"] + x * q["width"], q["y"] + y * q["height"], steps=8); (await g.mouse.down()) if not n else None
    await g.mouse.up(); await s.take(g, "sign1b", focus=["#dlgSign"], tap=["#signOk"]); await g.click("#signOk"); await g.wait_for_selector("#ovLayer img.ov"); await g.wait_for_timeout(400); c = await g.locator("#ovLayer img.ov").bounding_box(); z = await g.locator("#bigStage").bounding_box()
    await g.mouse.move(c["x"] + c["width"] / 2, c["y"] + c["height"] / 2); await g.mouse.down(); await g.mouse.move(z["x"] + z["width"] * .42, z["y"] + z["height"] * .345, steps=8); await g.mouse.up(); await g.wait_for_timeout(300)
    await g.evaluate("getSelection().removeAllRanges()"); await s.take(g, "sign1c", focus=["#ovLayer img.ov", "#ovLayer .ovtext"], zoom=1.6); await s.take(g, "save1", focus=["#btnSave"], tap=["#btnSave"], zoom=1.7)
    # strony
    await s.take(g, "page1", focus=["#btnView"], tap=["#btnView"], zoom=1.7); await g.click("#btnView"); await g.wait_for_timeout(700); await g.click("#grid .pg >> nth=1"); await g.wait_for_timeout(200); await s.take(g, "page1b", focus=["#tools", "#grid .pg >> nth=1"], tap=["#grid .pg >> nth=1", act("rotR"), act("delete")], zoom=1.3)
    await s.take(g, "join1", focus=["#btnAdd"], tap=["#btnAdd"], zoom=1.7); await g.set_input_files("#addInput", F(W["a"][i] + ".pdf", pdf["add"])); await g.wait_for_timeout(1500); await s.take(g, "join1b", focus=["#gridWrap"], zoom=1.2)
    await s.take(g, "split1", focus=[act("split")], tap=[act("split")], zoom=1.7); await g.click(act("split")); await g.wait_for_selector("#dlgSplit[open]"); await g.click("[name=splitMode][value=ranges]"); await g.fill("#splitRanges", "1-2, 3-6"); await s.take(g, "split1b", focus=["#dlgSplit"], tap=["#dlgSplit .primary"]); await g.close()
    # numery, znak wodny
    g = await fresh(offer)
    for a, D in (("numbers", "#dlgNumbers"), ("watermark", "#dlgWatermark"), ("compress", "#dlgCompress"), ("password", "#dlgSetPassword")):
        await s.take(g, a + "1", focus=[act(a)], tap=[act(a)], zoom=1.7); await g.click(act(a)); await g.wait_for_selector(D + "[open]"); await g.wait_for_timeout(250)
        if a == "password": await g.fill("#newPwd1", "demo-demo"); await g.fill("#newPwd2", "demo-demo")
        await s.take(g, a + "1b", focus=[D], tap=[D + " .primary"]); await g.keyboard.press("Escape"); await g.wait_for_timeout(100)
    # więcej narzędzi
    await s.take(g, "more1", focus=[act("tools")], tap=[act("tools")], zoom=1.7); await g.click(act("tools")); await g.wait_for_selector("#dlgTools[open]"); await g.wait_for_timeout(200); await s.take(g, "more1b", focus=["#dlgTools"], zoom=1.5)
    # zamiana na Worda i porównanie
    await s.take(g, "word1", focus=["#dlgTools [data-tool=word]"], tap=["#dlgTools [data-tool=word]"], zoom=1.7); await g.click("#dlgTools [data-tool=word]"); await s.take(g, "word1b", focus=["#dlgTools"], tap=["#toolsOk"]); await g.click("#toolsBack")
    await s.take(g, "cmp1", focus=["#dlgTools [data-tool=cmp]"], tap=["#dlgTools [data-tool=cmp]"], zoom=1.7); await g.click("#dlgTools [data-tool=cmp]")
    async with g.expect_file_chooser() as fc: await g.click("#toolsBody .xpick button")
    await (await fc.value).set_files(F(W["t"][i] + " 2.pdf", pdf["offer2"])); await g.wait_for_timeout(300); await s.take(g, "cmp1b", focus=["#dlgTools"], tap=["#toolsOk"]); await g.click("#toolsOk"); await g.wait_for_selector("#dlgCompare[open]", timeout=60000); await g.wait_for_timeout(1500); await s.take(g, "cmp1c", zoom=1); await g.click("#cmpClose"); await g.wait_for_timeout(200)
    # trwałe zamazanie
    await s.take(g, "red1", focus=[mode("rect")], tap=[mode("rect")], zoom=1.7); await g.click(mode("rect")); await g.wait_for_selector("#propBar .sw"); await s.take(g, "red1b", focus=["#propBar"], tap=["#propBar .sw >> nth=2"], zoom=1.8); await g.click("#propBar .sw >> nth=2")
    z = await g.locator("#bigStage").bounding_box(); X = lambda f: z["x"] + z["width"] * f; Y = lambda f: z["y"] + z["height"] * f
    await g.mouse.move(X(.09), Y(.212)); await g.mouse.down(); await g.mouse.move(X(.52), Y(.258), steps=8); await g.mouse.up(); await g.wait_for_timeout(250); await s.take(g, "red1c", focus=["#bigStage"], zoom=1.5)
    await s.take(g, "red2", focus=[act("redact")], tap=[act("redact")], zoom=1.7); await g.click(act("redact")); await g.wait_for_selector("#dlgConfirm[open]"); await s.take(g, "red2b", focus=["#dlgConfirm"], tap=["#dlgConfirm .primary"]); await g.close()
    # skan
    g = await fresh(F("scan.jpg", scan, "image/jpeg")); await s.take(g, "ocr1", focus=[mode("ocr")], tap=[mode("ocr")], zoom=1.7); await g.click(mode("ocr")); await g.wait_for_selector(".txhit", timeout=60000); await g.wait_for_timeout(400)
    await g.evaluate("()=>{const h=[...document.querySelectorAll('.txhit')].sort((a,b)=>a.getBoundingClientRect().top-b.getBoundingClientRect().top);h[h.length>3?3:h.length-1].id='cel'}"); await s.take(g, "ocr1b", focus=["#bigStage"], tap=["#cel"], zoom=1.7); await g.click("#cel"); await g.wait_for_selector(".ovtext"); await g.wait_for_timeout(300); await s.take(g, "ocr1c", focus=[".ovtext", "#propBar"], zoom=1.7); await cx.close()
main("pdf-editor", run)
