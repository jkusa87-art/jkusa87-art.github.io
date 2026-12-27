#!/usr/bin/env python3
"""Ekrany „HardCheck”. Użycie: python3 pomoc/zrodla/ekrany/hardcheck.py <repozytorium HardCheck-by-Paker> [pl,en…]
Interfejs jest prawdziwy, przykładowe są tylko dane laptopa i notatki."""
import json, pathlib, sys
from aparat import main, app, calm, LANGS
APP = pathlib.Path(sys.argv[1]).resolve() / "web"
NOTE = "jasna kropka w rogu|bright dot in the corner|heller Punkt in der Ecke|point clair dans le coin|punto claro en la esquina|puntino chiaro nell’angolo|ponto claro no canto|lichte stip in de hoek|světlá tečka v rohu|svetlá bodka v rohu|світла цятка в кутку|светлая точка в углу|köşede parlak nokta|角落有亮点".split("|")
STUB = r"""Object.defineProperty(navigator,'hardwareConcurrency',{get:()=>8});"""
async def run(b, lang, s):
    note = NOTE[LANGS.index(lang)]
    g = await app(b, lang, APP, STUB, w=1100, h=760); await g.wait_for_selector("#grid .card"); await calm(g, 900); c = lambda n: f".card:has(img[src*='{n}.webp']) >> nth=0"
    await s.take(g, "all1", focus=["#runAll", "#grid .card >> nth=0"], tap=["#runAll"], zoom=1.3)
    await g.evaluate("()=>document.querySelector(\".card img[src*='screen.webp']\").scrollIntoView({block:'center',behavior:'instant'})"); await calm(g, 500); await s.take(g, "one1", focus=[c("screen")], tap=[c("screen")], zoom=1.6)
    await g.click(c("screen") + " >> .cardbtn"); await g.wait_for_selector("#stageBody .btn.primary"); await calm(g, 300); await s.take(g, "one1b", focus=["#stageBody .panel"], tap=["#stageBody .btn.primary"], zoom=1.3)
    await g.evaluate("()=>{Element.prototype.requestFullscreen=()=>Promise.resolve()}"); await g.click("#stageBody .btn.primary"); await g.wait_for_selector(".screentest"); [await g.keyboard.press("ArrowRight") for _ in range(4)]; await g.wait_for_timeout(300); await s.take(g, "one1c", zoom=1)
    await g.keyboard.press("Escape"); await g.wait_for_timeout(300); await g.fill("#noteInput", note); await calm(g, 200); await s.take(g, "all2", focus=["#stageBar"], tap=["#vOk", "#vFail"], zoom=1.4); await g.click("#vFail"); await calm(g, 300)
    await g.evaluate("()=>document.querySelector(\".card img[src*='keyboard.webp']\").scrollIntoView({block:'center',behavior:'instant'})"); await calm(g, 500); await s.take(g, "key1", focus=[c("keyboard")], tap=[c("keyboard")], zoom=1.6); await g.click(c("keyboard") + " >> .cardbtn"); await g.wait_for_timeout(400)
    for k in "KeyQ KeyW KeyE KeyR KeyT KeyA KeyS KeyD KeyF KeyG Digit1 Digit2 Digit3 Digit4".split(): await g.keyboard.press(k)
    await calm(g, 300); await s.take(g, "key1b", focus=["#stageBody"], zoom=1.2); await g.click("#vOk"); await g.evaluate("()=>{for(const id of ['info','cpu','speakers','battery'])results[id]={status:'ok',note:'',time:1};saveResults();renderHome();scrollTo({top:0,behavior:'instant'})}"); await calm(g, 500)
    await s.take(g, "rep1", focus=["#openReport"], tap=["#openReport"], zoom=1.6); await g.click("#openReport"); await g.wait_for_function("()=>document.querySelectorAll('#repInfo span').length>20"); await calm(g, 600)
    # dane komputera, na którym robimy ekrany, zamieniamy na przykładowy laptop
    await g.evaluate("()=>{const V=['Chrome 143','Windows','8','≥ 8 GB','1920×1080, DPR 1','24 bit','sRGB','–','0','60 Hz','Intel Iris Xe Graphics','4g, 10 Mb/s','120 GB','1 / 1 / 2','"+lang+"'];document.querySelectorAll('#repInfo span:nth-child(even)').forEach((e,i)=>{e.textContent=V[i]||''})}")
    await s.take(g, "rep1b", focus=["#repTable"], zoom=1.2); await g.evaluate("()=>scrollTo({top:900,behavior:'instant'})"); await g.wait_for_timeout(300); await s.take(g, "rep2", focus=["#repCopy", "#repPrint"], tap=["#repPrint"], zoom=1.5); await g.context.close()
main("hardcheck", run)
