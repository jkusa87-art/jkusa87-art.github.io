#!/usr/bin/env python3
"""Ekrany „Office”. Użycie: python3 pomoc/zrodla/ekrany/office.py <repozytorium Office-by-Paker, po npm ci i npx vite build> [pl,en…]
Interfejs jest prawdziwy, przykładowa jest tylko treść plików."""
import pathlib, sys
from aparat import main, app, calm, LANGS
R = pathlib.Path(sys.argv[1]).resolve() / "dist"
W = {k: v.split("|") for k, v in {
 "t": "Zaproszenie|Invitation|Einladung|Invitation|Invitación|Invito|Convite|Uitnodiging|Pozvánka|Pozvánka|Запрошення|Приглашение|Davetiye|邀请",
 "p": "Zapraszamy na spotkanie w sobotę o 17:00.|Join us on Saturday at 5 pm.|Wir laden Sie am Samstag um 17 Uhr ein.|Nous vous invitons samedi à 17 h.|Os invitamos el sábado a las 17:00.|Vi invitiamo sabato alle 17.|Convidamos para sábado às 17h.|Je bent zaterdag om 17.00 uur welkom.|Zveme vás v sobotu v 17:00.|Pozývame vás v sobotu o 17:00.|Запрошуємо в суботу о 17:00.|Приглашаем в субботу в 17:00.|Cumartesi saat 17.00’de bekliyoruz.|诚邀您周六 17:00 参加。",
 "a": "Czynsz|Rent|Miete|Loyer|Alquiler|Affitto|Renda|Huur|Nájem|Nájom|Оренда|Аренда|Kira|房租", "b": "Prąd|Power|Strom|Électricité|Luz|Luce|Luz|Stroom|Elektřina|Elektrina|Світло|Свет|Elektrik|电费", "c": "Internet|Internet|Internet|Internet|Internet|Internet|Internet|Internet|Internet|Internet|Інтернет|Интернет|İnternet|网费"}.items()}
assert all(len(v) == 14 for v in W.values())
async def run(b, lang, s):
    i = LANGS.index(lang); w = {k: v[i] for k, v in W.items()}
    async def op(k):
        g = await app(b, lang, R, "Object.defineProperty(window,'paker',{value:{initialFile:async()=>null},configurable:true});" if not k else "", w=1240, h=760); await g.wait_for_selector(".tile"); await calm(g, 500)
        if k: await g.click(f".tile[data-app={k}]"); await g.wait_for_selector("#save"); await calm(g, 1200)
        return g
    g = await op(""); await s.take(g, "start", focus=[".tiles", "#openfile"], tap=["#openfile"], zoom=1.3); await g.context.close()
    g = await op("dokumenty"); E = ".ProseMirror"; await g.click(E); await g.keyboard.type(w["t"]); await g.keyboard.press("Enter"); await g.keyboard.type(w["p"]); await calm(g, 300); await s.take(g, "doc1", focus=[E + " > *:nth-child(1)", E + " > *:nth-child(2)"], zoom=1.5)
    await g.click(E + " > *:nth-child(1)", click_count=3); await g.wait_for_timeout(200); await s.take(g, "doc2", focus=[E + " > *:nth-child(1)", "#style"], tap=["#style", "#size", "#bold"], zoom=1.4); await g.select_option("#size", "24") if await g.locator("#size option[value='24']").count() else None; await g.click("#bold"); await g.click("#al-center"); await calm(g, 300); await s.take(g, "doc3", focus=[E + " > *:nth-child(1)", E + " > *:nth-child(2)"], zoom=1.5)
    await s.take(g, "sv1", focus=["#save"], tap=["#save"], zoom=1.8); await g.click("#save"); await g.wait_for_timeout(300); await s.take(g, "sv2", focus=["#save", "#savemenu"], zoom=1.6); await g.keyboard.press("Escape"); await g.mouse.click(20, 500); await calm(g, 200); await s.take(g, "sv3", focus=["#share"], tap=["#share"], zoom=1.8); await g.context.close()
    g = await op("tabele"); r = await g.locator("#gridwrap").bounding_box(); X = lambda c: r["x"] + 54 + 108 * c + 40; hd = await g.evaluate("()=>{const t=[...document.querySelectorAll('#grid td')].slice(1,4).map(e=>{const r=e.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2,r.width,r.height]});return t}")
    x0, y0, cw, ch = hd[0]; at = lambda c, q: g.mouse.click(x0 + cw * c, y0 + ch * q)
    for q, (n, v) in enumerate([(w["a"], "1200"), (w["b"], "240"), (w["c"], "60")]):
        for c, t in ((0, n), (1, v)): await at(c, q); await g.keyboard.type(t); await g.keyboard.press("Enter"); await g.wait_for_timeout(60)
    await at(1, 3); await calm(g, 200); T = "#grid tr:nth-child(5)"; await s.take(g, "tab1", focus=["#sum", "#cellname", T], tap=["#sum"], zoom=1.5); await g.click("#sum"); await g.wait_for_timeout(200); await g.keyboard.press("Enter"); await calm(g, 300); await s.take(g, "tab2", focus=["#cellname", T], zoom=1.7)
    await g.mouse.move(x0, y0); await g.mouse.down(); await g.mouse.move(x0 + cw, y0 + 2 * ch, steps=4); await g.mouse.up(); await g.wait_for_timeout(150); await s.take(g, "tab3", focus=["#mkchart", "#cellname", T], tap=["#mkchart"], zoom=1.4); await g.select_option("#mkchart", "column"); await calm(g, 700); await s.take(g, "tab4", focus=["#gridwrap"], zoom=1.1); await g.context.close()
    g = await op("prezentacje"); await s.take(g, "sl1", focus=[".toolbar"], tap=["#layout", "#theme"], zoom=1.3); await g.select_option("#layout", "two"); await g.wait_for_timeout(300); await g.select_option("#theme", "navy"); await calm(g, 500); await s.take(g, "sl2", zoom=1)
    await s.take(g, "sl3", focus=["#play"], tap=["#play"], zoom=1.8); await g.click("#play"); await calm(g, 900); await s.take(g, "sl4", zoom=1); await g.context.close()
main("office", run)
