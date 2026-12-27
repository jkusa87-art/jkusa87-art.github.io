#!/usr/bin/env python3
"""Ekrany „Kalibracja pada”. Użycie: python3 pomoc/zrodla/ekrany/gamepad-calibration.py <repozytorium Gamepad-Calibration-by-Paker> [pl,en…]
Interfejs jest prawdziwy, a pad udawany: jego ruchy podaje skrypt."""
import pathlib, sys
from aparat import main, app, calm
R = pathlib.Path(sys.argv[1]).resolve()
STUB = r"""(()=>{const P={on:false,a:[0.09,-0.05,0.01,0.01],t:[0,0],p:-1};window.pad=P;const n=()=>(Math.random()-.5)*.006;let spin=null;
window.kolo=()=>{let i=0;clearInterval(spin);spin=setInterval(()=>{const f=i++*.09;P.a=[Math.cos(f)*.99,Math.sin(f)*.98,Math.cos(-f)*.98,Math.sin(-f)*.99]},8)};window.stoj=()=>{clearInterval(spin);P.a=[0.09,-0.05,0.01,0.01]};
Navigator.prototype.getGamepads=function(){if(!P.on)return[null,null,null,null];return[{id:'DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)',index:0,connected:true,mapping:'standard',timestamp:performance.now(),axes:P.a.map(v=>Math.max(-1,Math.min(1,v+n()))),buttons:Array.from({length:17},(_,i)=>{const v=i===6?P.t[0]:i===7?P.t[1]:i===P.p?1:0;return{pressed:v>.1,touched:v>0,value:v}}),vibrationActuator:null},null,null,null]}})();"""
async def run(b, lang, s):
    g = await app(b, lang, R, STUB, w=1180, h=780); await g.wait_for_selector("#tabs"); await calm(g, 700); await s.take(g, "con1", focus=[".tiles", "#tabs"], zoom=1.1)
    await g.evaluate("()=>{pad.on=true;pad.p=0;dispatchEvent(new Event('gamepadconnected'))}"); await calm(g, 700); await s.take(g, "con2", focus=[".tiles", "#p-test .card >> nth=0"], zoom=1.1); await g.evaluate("()=>{pad.p=-1}"); await calm(g, 300)
    cen = lambda q, m="center": g.locator(q).first.evaluate("(e,m)=>e.scrollIntoView({block:m,behavior:'instant'})", m); C = "#p-test .card:has(.trails)"; await cen(C); await calm(g, 200); await s.take(g, "dr1", focus=[C], zoom=1.5)
    await g.evaluate("()=>scrollTo(0,0)"); T = "#tabs [data-tab=cal]"; await g.click(T); await cen(T, "start"); await calm(g, 300); await s.take(g, "cal1", focus=[T, "#p-cal .cols3"], tap=[T, "#wizGo"], zoom=1.1); await g.click("#wizGo"); await g.wait_for_timeout(500); W = "#p-cal .cols3 .card >> nth=1"; await s.take(g, "cal2", focus=["#p-cal .cols3"], zoom=1.2)
    await g.wait_for_selector("#wizGo:not([disabled])", timeout=15000); await g.evaluate("()=>kolo()"); await g.wait_for_timeout(2600); await s.take(g, "cal3", focus=["#p-cal"], zoom=1)
    await g.evaluate("()=>stoj()"); await g.click("#wizGo"); await g.wait_for_timeout(300); await g.evaluate("()=>{pad.t=[1,1]}"); await g.wait_for_timeout(600); await s.take(g, "cal4", focus=["#p-cal .cols3"], tap=["#wizGo"], zoom=1.2); await g.evaluate("()=>{pad.t=[0,0]}"); await g.wait_for_timeout(300); await g.click("#wizGo"); await g.wait_for_selector("#rep .score"); await calm(g, 300); await cen("#repCard"); await calm(g, 150); await s.take(g, "cal5", focus=["#repCard"], zoom=1.6)
    async def tab(k): await g.evaluate("()=>scrollTo(0,0)"); await g.click(f"#tabs [data-tab={k}]"); await cen("#tabs", "start"); await calm(g, 300)
    await tab("prof"); await s.take(g, "prof1", focus=["#tabs [data-tab=prof]", "#p-prof .card >> nth=0"], tap=["#tabs [data-tab=prof]", "#dl"], zoom=1.2); await tab("hw"); H = "#p-hw .card >> nth=0"; await s.take(g, "hw1", focus=["#tabs [data-tab=hw]", H], tap=["#tabs [data-tab=hw]", "#hwOk", "#hwConn"], zoom=1.2)
    await cen("#hwSave"); await calm(g, 150); await s.take(g, "hw2", focus=["#hwC", "#hwR", "#hwSave"], zoom=1.5); await g.context.close()
main("gamepad-calibration", run)
