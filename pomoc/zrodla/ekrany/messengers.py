#!/usr/bin/env python3
"""Ekrany „Bezpieczne Komunikatory”. Użycie: python3 pomoc/zrodla/ekrany/messengers.py <repozytorium Komunikatory-by-Paker> [pl,en…]
Interfejs jest prawdziwy, przykładowe są tylko konta. Stron komunikatorów nie pokazujemy."""
import json, pathlib, re, subprocess, sys
from aparat import main, app, calm, LANGS
R = pathlib.Path(sys.argv[1]).resolve()
SV = json.loads(subprocess.check_output(["node", "-e", "const s=require(process.argv[1]);console.log(JSON.stringify(Object.fromEntries(Object.entries(s).map(([k,x])=>[k,{name:x.name,hint:x.hint||'qr',color:x.color,letter:x.letter,icon:'ikony/'+k+'.svg',app:!!x.app}]))))", str(R / "src/services.js")]))
D = json.loads(subprocess.check_output(["node", "-e", "console.log(JSON.stringify(require(process.argv[1]).D))", str(R / "src/i18n.js")]))
V = json.loads((R / "package.json").read_text("utf-8"))["version"]
STUB = r"""(()=>{const S=%S%;let cb=()=>{};const acc=(k,n,u)=>({id:k,service:k,color:S.services[k].color,letter:S.services[k].letter,name:n,zoom:1,unread:u,status:'ready'});
window.shot=(o)=>{Object.assign(S,o);cb(JSON.parse(JSON.stringify(S)))};window.acc=()=>[acc('whatsapp','WhatsApp',2),acc('messenger','Messenger',0),acc('telegram','Telegram',1)];
window.api={onState(c){cb=c},onNotice(){},call:async(m,...a)=>{if(m==='state')return JSON.parse(JSON.stringify(S));if(m==='count'){shot({count:a[0],panes:[...S.panes,null,null,null].slice(0,a[0]),active:0})}if(m==='activate')shot({active:a[0]});if(m==='show'){const p=[...S.panes];p[S.active]=a[0];shot({panes:p})}if(m==='add')shot({accounts:[acc(a[0],S.services[a[0]].name,0)],panes:[a[0]]});if(m==='setting')shot({[a[0]]:a[1]});if(m==='setPin'){shot({hasPin:true});return'ok'}if(m==='lock')shot({locked:true,accounts:[],panes:[]});return null}}})();"""
async def run(b, lang, s):
    sv = {k: {**v, "name": D["gmessages"][LANGS.index(lang)] if k == "gmessages" else v["name"]} for k, v in SV.items()}
    st = dict(lang=lang, langSet=lang, version=V, locked=False, hasPin=False, until=0, accounts=[], services=sv, count=1, panes=[None], active=0, split=.5, theme="light", dnd=False, priv=False, quiet=False, **{"from": "22:00", "to": "07:00"}, autostart=False, guard=True, windows=True, tray=False, sleep=0, lockIdle=0)
    g = await app(b, lang, R, STUB.replace("%S%", json.dumps(st)), page="renderer/index.html"); await g.wait_for_selector(".msg .btn"); await calm(g, 700)
    await s.take(g, "add1", focus=[".msg"], tap=[".msg .btn"], zoom=1.6); await g.click(".msg .btn"); W = "#box .svc >> nth=0"; await g.wait_for_selector(W); await calm(g, 300); await s.take(g, "add1b", focus=["#box"], tap=[W], zoom=1.4); await g.click(W); await calm(g, 400); await s.take(g, "add2", focus=["aside nav .item", "main .body .msg"], zoom=1.2)
    await g.evaluate("()=>shot({accounts:acc(),panes:['whatsapp'],active:0})"); await calm(g, 300); C = "#counts button >> nth=1"; await s.take(g, "two1", focus=["#counts"], tap=[C], zoom=2); await g.click(C); await calm(g, 300); await s.take(g, "two1b", zoom=1)
    await g.evaluate("()=>shot({active:1})"); await calm(g, 200); M = "#nav .item:nth-child(3) .rail"; await s.take(g, "two2", focus=["#nav", ".pane >> nth=1"], tap=[".pane:nth-child(2) .msg", M], zoom=1); await g.click(M); await calm(g, 300); await s.take(g, "two2b", zoom=1)
    await g.evaluate("()=>{if(!document.getElementById('paker-set'))document.getElementById('paker-settings').click();document.querySelectorAll('#paker-set .ps-t')[1].click()}"); P = ".pinrow input"; await g.wait_for_selector(P); await calm(g, 300)
    q = "label[for=f-guard]"; await g.locator(q).scroll_into_view_if_needed(); await calm(g, 100); await s.take(g, "grd", focus=[".line:has(#f-guard)"], zoom=1.6)
    await g.fill(P, "2580"); await g.locator(".pinrow").evaluate("e=>e.scrollIntoView({block:'center',behavior:'instant'})"); await calm(g, 200); await s.take(g, "pin1", focus=[".pinrow"], tap=[".pinrow .btn"], zoom=1.6)
    await g.evaluate("()=>{const e=document.getElementById('paker-set');e&&e.remove();shot({hasPin:true})}"); await calm(g, 200)
    await s.take(g, "dnd", focus=["#dnd"], tap=["#dnd"], zoom=2.2); await g.click("#dnd"); await calm(g, 200); await s.take(g, "dndb", focus=["#dnd"], zoom=2.2); await g.click("#dnd")
    await s.take(g, "pin2", focus=["#lock"], tap=["#lock"], zoom=2.2); await g.click("#lock"); await g.wait_for_selector("#lockscreen form"); await calm(g, 300); await s.take(g, "pin2b", focus=["#lockscreen > div"], zoom=1.6); await g.context.close()
main("messengers", run)
