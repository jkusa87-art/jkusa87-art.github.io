#!/usr/bin/env python3
"""Ekrany „Termo S0-40”. Użycie: python3 pomoc/zrodla/ekrany/termo-s0-40.py <repozytorium termo-s0-40> [pl,en…]
Interfejs jest prawdziwy (wersja w przeglądarce), a obraz to przykład dołączony do programu."""
import base64, pathlib, re, struct, sys
import numpy as np
from aparat import main, app, calm
R = pathlib.Path(sys.argv[1]).resolve() / "web"
# surowa klatka z testów programu; temperatury przykładu wpisujemy do niej, żeby działał wybór emisyjności
exec(re.search(r"^def make_raw.*?(?=^def )", (R / "tests/test_web.py").read_text("utf-8"), re.S | re.M)[0])
RAW = base64.b64encode(make_raw().tobytes()).decode()
MIX = """(b)=>{const C=TermoCore,u=Uint8Array.from(atob(b),c=>c.charCodeAt(0)),d=C.demo(),p=new Uint16Array(u.buffer);for(let i=0;i<49152;i++)p[i]=i&16383;const t=C.decode(u.buffer,{range:C.RANGE.normal}).t,m=[...Array(16384).keys()].filter(i=>isFinite(t[i])).sort((x,y)=>t[x]-t[y]);
for(let y=0;y<192;y++)for(let x=0;x<256;x++){const v=d.t[Math.floor(y*d.h/192)*d.w+Math.floor(x*d.w/256)];let l=0,h=m.length-1;while(l<h){const q=(l+h)>>1;if(t[m[q]]<v)l=q+1;else h=q}p[y*256+x]=m[l]}let s='';for(const c of u)s+=String.fromCharCode(c);return btoa(s)}"""
async def run(b, lang, s):
    g = await app(b, lang, R, w=1100, h=700); await g.wait_for_selector("#demo"); await calm(g, 700); await s.take(g, "op1", focus=["#empty"], tap=["#open2", "#demo"], zoom=1.4); await s.take(g, "op3", focus=["#empty p >> nth=1"], zoom=1.6)
    await g.click("#demo"); await calm(g, 600); await s.take(g, "op2", zoom=1); r = await g.locator("#view").bounding_box(); X = lambda f: r["x"] + r["width"] * f; Y = lambda f: r["y"] + r["height"] * f
    await g.mouse.move(X(.42), Y(.38)); await g.wait_for_timeout(300); await s.take(g, "pt1", focus=["#view"], zoom=1.2); await s.take(g, "ar1", focus=["#side"], tap=["#area"], zoom=1.6); await g.click("#area"); await g.mouse.move(X(.3), Y(.3)); await g.mouse.down(); await g.mouse.move(X(.6), Y(.65), steps=6); await g.mouse.up(); await calm(g, 300); await s.take(g, "ar2", focus=["#view"], zoom=1.2)
    raw = base64.b64decode(await g.evaluate(MIX, RAW)); await g.set_input_files("#file", {"name": "termo_20261227.raw", "mimeType": "application/octet-stream", "buffer": raw}); await g.wait_for_selector("#emis:not([disabled])"); await calm(g, 500)
    await s.take(g, "em1", focus=["#side"], tap=["#emis"], zoom=1.6); v = await g.locator("#emis option").nth(3).get_attribute("value"); await g.select_option("#emis", v); await calm(g, 400); await s.take(g, "em2", focus=["#side", "#status"], zoom=1); await s.take(g, "sh1", focus=["#side"], tap=["#palette", "#snapshot"], zoom=1.6); await g.select_option("#palette", "2"); await calm(g, 300); await s.take(g, "sh2", zoom=1); await g.context.close()
main("termo-s0-40", run)
