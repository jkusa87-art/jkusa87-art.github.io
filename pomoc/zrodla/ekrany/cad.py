#!/usr/bin/env python3
"""Ekrany „CAD”. Użycie: python3 pomoc/zrodla/ekrany/cad.py <repozytorium CAD-by-Paker> [pl,en…]
Interfejs jest prawdziwy, przykładowy jest tylko rysunek (rzut mieszkania w DXF, robiony niżej)."""
import pathlib, sys
from aparat import main, app, calm, LANGS
APP = pathlib.Path(sys.argv[1]).resolve() / "shared"
W = {k: v.split("|") for k, v in {
 "walls": "Ściany|Walls|Wände|Murs|Paredes|Muri|Paredes|Muren|Stěny|Steny|Стіни|Стены|Duvarlar|墙体", "doors": "Drzwi|Doors|Türen|Portes|Puertas|Porte|Portas|Deuren|Dveře|Dvere|Двері|Двери|Kapılar|门",
 "furn": "Meble|Furniture|Möbel|Meubles|Muebles|Mobili|Móveis|Meubels|Nábytek|Nábytok|Меблі|Мебель|Mobilya|家具", "text": "Opisy|Labels|Beschriftung|Textes|Textos|Testi|Textos|Teksten|Popisky|Popisky|Підписи|Подписи|Etiketler|标注",
 "kit": "Kuchnia|Kitchen|Küche|Cuisine|Cocina|Cucina|Cozinha|Keuken|Kuchyň|Kuchyňa|Кухня|Кухня|Mutfak|厨房", "room": "Pokój|Room|Zimmer|Chambre|Habitación|Camera|Quarto|Kamer|Pokoj|Izba|Кімната|Комната|Oda|房间",
 "liv": "Salon|Living room|Wohnzimmer|Salon|Salón|Soggiorno|Sala|Woonkamer|Obývák|Obývačka|Вітальня|Гостиная|Salon|客厅", "file": "Mieszkanie|Apartment|Wohnung|Appartement|Piso|Appartamento|Apartamento|Woning|Byt|Byt|Квартира|Квартира|Daire|公寓"}.items()}
assert all(len(v) == 14 for v in W.values())
def dxf(w):
    """Rzut 9 × 6 m w milimetrach."""
    e = []; LAY = [(w["walls"], 7), (w["doors"], 30), (w["furn"], 4), (w["text"], 3)]
    line = lambda l, a, b, c, d: e.extend([0, "LINE", 8, l, 10, a, 20, b, 11, c, 21, d])
    def rect(l, x, y, W_, H_):
        for a in ((x, y, x + W_, y), (x + W_, y, x + W_, y + H_), (x + W_, y + H_, x, y + H_), (x, y + H_, x, y)): line(l, *a)
    wl, dr, fu, tx = (l[0] for l in LAY); rect(wl, 0, 0, 9000, 6000); rect(wl, 250, 250, 4800, 5500); rect(wl, 5200, 250, 3550, 2600); rect(wl, 5200, 3000, 3550, 2750)
    for x, y in ((5200, 900), (5200, 3700)): line(dr, x, y, x - 850, y); e.extend([0, "ARC", 8, dr, 10, x, 20, y, 40, 850, 50, 90, 51, 180])
    rect(fu, 600, 600, 900, 2400); rect(fu, 700, 900, 500, 1800); rect(fu, 2300, 3700, 1700, 1000); rect(fu, 5300, 2250, 3350, 600); rect(fu, 6900, 3200, 1700, 2100); rect(fu, 7000, 4750, 700, 450); rect(fu, 7800, 4750, 700, 450)
    for x, y in ((2700, 3350), (3600, 3350), (2700, 5050), (3600, 5050)): e.extend([0, "CIRCLE", 8, fu, 10, x, 20, y, 40, 220])
    for x, y, t in ((1900, 1700, w["liv"]), (5700, 1300, w["kit"]), (5400, 4900, w["room"])): e.extend([0, "TEXT", 8, tx, 10, x, 20, y, 40, 330, 1, t])
    t = [0, "SECTION", 2, "HEADER", 9, "$INSUNITS", 70, 4, 0, "ENDSEC", 0, "SECTION", 2, "TABLES", 0, "TABLE", 2, "LAYER"]
    for n, c in LAY: t += [0, "LAYER", 2, n, 70, 0, 62, c, 6, "CONTINUOUS"]
    return "\n".join(map(str, [*t, 0, "ENDTAB", 0, "ENDSEC", 0, "SECTION", 2, "ENTITIES", *e, 0, "ENDSEC", 0, "EOF"])).encode()
async def run(b, lang, s):
    i = LANGS.index(lang); w = {k: v[i] for k, v in W.items()}
    g = await app(b, lang, APP, "localStorage.setItem('paker-cad-lang','\"%L%\"');"); await g.wait_for_selector("#bOpen"); await calm(g, 500)
    await s.take(g, "open1", focus=["#bOpen", "#empty"], tap=["#bOpen"], zoom=1.3); await g.set_input_files("#fIn", dict(name=w["file"] + ".dxf", mimeType="application/dxf", buffer=dxf(w))); await g.wait_for_selector(".lyr"); await calm(g, 500); await s.take(g, "open1b", zoom=1)
    r = await g.locator("#cv").bounding_box(); await g.mouse.move(r["x"] + r["width"] * .72, r["y"] + r["height"] * .35); await g.mouse.wheel(0, -520); await calm(g, 300); await s.take(g, "open2", focus=["#stage"], zoom=1.2); await s.take(g, "open2b", focus=["#bFit"], tap=["#bFit"], zoom=1.7); await g.click("#bFit"); await calm(g, 300)
    await s.take(g, "mes1", focus=["#bMeas"], tap=["#bMeas"], zoom=1.7); await g.click("#bMeas")
    k = min((r["width"] - 48) / 9000, (r["height"] - 48) / 6000); X = lambda x: r["x"] + (r["width"] - 9000 * k) / 2 + x * k; Y = lambda y: r["y"] + (r["height"] + 6000 * k) / 2 - y * k
    await g.mouse.click(X(250), Y(250)); await g.mouse.move(X(4000), Y(400)); await g.wait_for_timeout(200); await s.take(g, "mes1b", focus=["#stage"], zoom=1.2); await g.mouse.click(X(5050), Y(250)); await calm(g, 300); await s.take(g, "mes2", focus=["#hud"], zoom=1.5); await g.click("#bMeas"); await calm(g)
    f = ".lyr >> nth=2 >> input"; await s.take(g, "lay1", focus=["#files"], tap=[f], zoom=1.5); await g.uncheck(f); await calm(g, 300); await s.take(g, "lay1b", zoom=1); await g.check(f)
    await s.take(g, "bg1", focus=["#bBg"], tap=["#bBg"], zoom=1.7); await g.click("#bBg"); await calm(g, 300); await s.take(g, "bg1b", zoom=1); await s.take(g, "png1", focus=["#bPng"], tap=["#bPng"], zoom=1.6); await g.context.close()
main("cad", run)
