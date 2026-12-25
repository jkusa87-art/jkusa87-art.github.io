#!/usr/bin/env python3
"""Ekrany „Drukuj do PDF”. Użycie: python3 pomoc/zrodla/ekrany/print-to-pdf.py <repozytorium Print-to-PDF-by-Paker> [pl,en…]
Okna Windows: PAKER_OKNA=<folder z gałęzi ekrany-wynik> (patrz okna.py). Telefon i strona: prawdziwy interfejs z web/."""
import os, pathlib, sys
import aparat, okna
APP = pathlib.Path(sys.argv[1]).resolve() / "web"
TYPES = {".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".webp": "image/webp", ".ttf": "font/ttf"}
KEEP = {}
async def run(b, lang, s):
    KEEP[lang] = s
    cx = await b.new_context(viewport=dict(width=390, height=760), device_scale_factor=2, locale=lang, color_scheme="light", bypass_csp=True)
    async def serve(r):
        u = r.request.url
        if not u.startswith("https://app/"): return await r.abort()
        f = APP / (u[12:].split("?")[0] or "index.html")
        await (r.fulfill(body=f.read_bytes(), content_type=TYPES.get(f.suffix, "text/plain")) if f.is_file() else r.fulfill(status=404, body=""))
    await cx.route("**/*", serve); await cx.add_init_script(f"localStorage.setItem('lang','{lang}');localStorage.setItem('paker-lang','{lang}');localStorage.setItem('paker-theme','light')")
    g = await cx.new_page(); await g.goto("https://app/"); await g.wait_for_timeout(1200)
    async def calm(t=300): await g.evaluate("()=>{document.activeElement&&document.activeElement.blur()}"); await g.wait_for_timeout(t)
    await s.take(g, "tel1", focus=["#pickBtn"], tap=["#pickBtn"], zoom=1.5)
    probki = pathlib.Path(__file__).parent / "probki"
    await g.set_input_files("#fileInput", [str(probki / n) for n in ("Holiday photo.jpg", "Receipt.jpg", "Report.pdf")]); await g.wait_for_selector("#work:not([hidden])"); await g.wait_for_timeout(700); await calm()
    await g.locator("#list").scroll_into_view_if_needed(); await s.take(g, "tel2", focus=["#list"], zoom=1.3); await g.evaluate("()=>document.querySelector('#makeBtn').scrollIntoView({block:'center'})"); await calm(); await s.take(g, "tel2b", focus=["#makeBtn"], tap=["#makeBtn"], zoom=1.5); await cx.close()
aparat.main("print-to-pdf", run)
U = "Ustawienia programu"
okna.convert("print-to-pdf", os.environ["PAKER_OKNA"], {
 "inst": ("brak", ["Zainstaluj drukarkę"], ["Zainstaluj drukarkę"], 1.6), "pust": ("puste", [], [], 1),
 "dod": ("puste", ["Dodaj pliki…"], ["Dodaj pliki…"], 1.6), "poz": ("zaznaczony", ["Report", "W górę"], ["Report", "W górę"], 1.3), "gora": ("gora", ["Report"], [], 1.3), "zap": ("gora", ["Zapisz jako PDF…"], ["Zapisz jako PDF…"], 1.6),
 "ust1": ("puste", ["Ustawienia"], ["Ustawienia"], 1.7), "ust2": ("ustawienia", [U, "Zapisz od razu do folderu (bez pytania):"], [U, "Zapisz od razu do folderu (bez pytania):"], 1.3), "ust3": ("ustawienia", ["Zmień…"], ["Zmień…"], 1.5),
 "ocr": ("ustawienia", ["Rozpoznawaj tekst na stronach-obrazach (OCR), żeby PDF dało się edytować i przeszukiwać"], ["Rozpoznawaj tekst na stronach-obrazach (OCR), żeby PDF dało się edytować i przeszukiwać"], 1.3)}, KEEP)
