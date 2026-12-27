#!/usr/bin/env python3
"""Ekrany „Schematy”. Użycie: python3 pomoc/zrodla/ekrany/schematics.py <repozytorium Schematics-by-Paker> [pl,en…]
Interfejs jest prawdziwy, a schemat i płyta to przykład dołączony do programu. Kroki naprawy program ma po polsku i angielsku."""
import pathlib, sys
from aparat import main, app, calm
APP = pathlib.Path(sys.argv[1]).resolve() / "shared"
async def run(b, lang, s):
    g = await app(b, lang, APP, "localStorage.setItem('paker-schematics-lang','\"%L%\"');"); await g.wait_for_selector("#sDemo"); await calm(g, 500)
    await s.take(g, "open1", focus=["#start"], tap=["#bOpen", "#sDemo"], zoom=1.2); await g.click("#sDemo"); await g.wait_for_selector("#info .it"); await calm(g, 2500); await s.take(g, "open1b", zoom=1)
    r = await g.locator("#pBoard canvas").bounding_box(); X, Y = r["x"] + r["width"] * .5, r["y"] + r["height"] * .57
    # układ U3 jest na lewo od środka, w dolnej części płyty
    await s.take(g, "link1", focus=["#pBoard .stage"], zoom=1.5); await g.mouse.click(r["x"] + r["width"] * .372, r["y"] + r["height"] * .665); await calm(g, 1500); await s.take(g, "link1b", focus=["#pDoc", "#pBoard"], zoom=1.2)
    await g.keyboard.press("Escape"); await g.fill("#q", "PU1"); await g.wait_for_selector("#res .it"); await calm(g, 500); await s.take(g, "find1", focus=["#q", "#res"], tap=["#res .it >> nth=0"], zoom=1.6); await g.click("#res .it >> nth=0"); await calm(g, 1500); await s.take(g, "find1b", zoom=1)
    await g.fill("#q", "+3VALW"); await g.wait_for_selector("#res .it"); await calm(g, 500); await s.take(g, "net1", focus=["#q", "#res .it >> nth=0"], tap=["#res .it >> nth=0"], zoom=1.6); await g.click("#res .it >> nth=0"); await calm(g, 1500); await s.take(g, "net1b", focus=["#pBoard .stage"], zoom=1.4)
    await s.take(g, "fix1", focus=["#bFix"], tap=["#bFix"], zoom=1.7); await g.click("#bFix"); x = "#help [data-s=dead]"; await g.wait_for_selector(x); await calm(g, 300); await s.take(g, "fix1b", focus=["#help"], tap=[x], zoom=1.3); await g.click(x); await calm(g, 500); await s.take(g, "fix2", focus=["#help"], zoom=1.3); await g.context.close()
main("schematics", run)
