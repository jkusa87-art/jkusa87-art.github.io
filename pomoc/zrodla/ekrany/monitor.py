#!/usr/bin/env python3
"""Ekrany „Monitor”. Użycie: python3 pomoc/zrodla/ekrany/monitor.py <repozytorium Monitor-by-Paker> [pl,en…]  (najpierw ./sync.sh)
Interfejs jest prawdziwy; przykładowe są tylko odczyty i wymyślony laptop z testów programu."""
import pathlib, subprocess, sys
from aparat import main, app, calm
R = pathlib.Path(sys.argv[1]).resolve(); APP = R / "desktop" / "app"
HW = subprocess.run(["node", "-e", "console.log(JSON.stringify(require('./tests/hw-sample.js')))"], cwd=R, capture_output=True, text=True, check=True).stdout.strip()
STUB = r"""localStorage.setItem('paker-monitor-lang','"%L%"');Object.defineProperty(navigator,'hardwareConcurrency',{get:()=>12});
localStorage.setItem('paker-monitor-bench',JSON.stringify([[1268,8890],[1291,9120]].map(([one,all],i)=>({t:Date.UTC(2026,11,12+6*i,17,20),one,all}))));
(()=>{const C='Intel Core i5-1335U',G='Intel Iris Xe Graphics',D='Samsung SSD 512 GB',B='Battery',M='Total Memory';let n=0;const S=(hw,t,type,name,v,a)=>({id:'/'+(hw+type+name).replace(/\W/g,''),hw,hwType:t,type,name,v,a});
const L=[S(C,'cpu','temp','CPU Package',58,7),S(C,'cpu','temp','CPU Core #1',56,7),S(C,'cpu','temp','CPU Core #2',55,6),S(C,'cpu','load','CPU Total',23,14),S(C,'cpu','load','CPU Core Max',41,20),S(C,'cpu','clock','CPU Core #1',3400,600),S(C,'cpu','clock','CPU Core #2',3300,600),S(C,'cpu','power','CPU Package',14.5,5),
S(M,'memory','load','Memory',61,1),S(M,'memory','data','Memory Used',9.6,.2),S(M,'memory','data','Memory Available',6.1,.2),S(G,'gpu','temp','GPU Core',51,4),S(G,'gpu','load','GPU Core',12,8),S(D,'storage','temp','Temperature',41,1),S(D,'storage','level','Used Space',62,0),S(D,'storage','level','Remaining Life',97,0),S(B,'battery','level','Charge Level',84,0),S(B,'battery','voltage','Voltage',12.4,.05)];
window.__at=k=>L.map((s,i)=>({id:s.id,hw:s.hw,hwType:s.hwType,type:s.type,name:s.name,value:s.v+s.a*(.6*Math.sin(k/23+i*.4)+.3*Math.sin(k/7+i)+(k%97>70?.35:0))}));
window.__drv=true;window.paker={monStart:async()=>window.paker.monRead(),monRead:async()=>({mode:'helper',status:'running',admin:true,driver:window.__drv,sensors:window.__at(600+n++).filter(s=>window.__drv||s.hwType!=='cpu'||s.type==='load')}),monHw:async()=>(%HW%),monDriver:async()=>'',monRestart(){},monNotify(){},monWidget:async()=>false,saveAs:async()=>true}})();""".replace("%HW%", HW)
PAST = b"\n;(()=>{const H=window.PakerMon.History.prototype,p=H.push;H.push=function(t,s){if(!this.n&&s.length>5&&window.__at)for(let k=0;k<600;k++)p.call(this,t-(600-k)*1000,window.__at(k));p.call(this,t,s)}})();"
def edit(n, d): return d + PAST if n == "core.js" else b"onmessage=e=>setTimeout(()=>postMessage({rate:e.data.ms===4000?1284:770}),60)" if n == "bench.js" else d
async def run(b, lang, s):
    g = await app(b, lang, APP, STUB, edit=edit); await g.wait_for_selector("#sList tr[data-id]"); await calm(g, 900)
    c = lambda a, i: f"#sList .pc[data-act={a}] >> nth={i}"
    await s.take(g, "sen1", focus=["#tiles .tile >> nth=0", "#tiles .tile >> nth=2"], zoom=1.7); await s.take(g, "sen2", focus=["#sList tr[data-id] >> nth=0", "#sList tr[data-id] >> nth=4"], zoom=1.5)
    await g.evaluate("()=>{window.__drv=false}"); await g.wait_for_selector("#sDrv:not([hidden])"); await calm(g, 300); await s.take(g, "sen3", focus=["#sDrvBtn"], tap=["#sDrvBtn"], zoom=1.6); await g.evaluate("()=>{window.__drv=true}"); await g.wait_for_selector("#sDrv", state="hidden"); await calm(g, 300)
    await s.take(g, "hw1", focus=["#tabHw"], tap=["#tabHw"], zoom=1.7); await g.click("#tabHw"); await g.wait_for_selector("#hwBody dl"); await calm(g, 300); await s.take(g, "hw1b", focus=["#hwNav", "#hwBody .spec >> nth=0"], tap=["#hwNav .chip >> nth=2"], zoom=1.4); await s.take(g, "hw2", focus=["#hwSave", "#hwCopy"], tap=["#hwSave"], zoom=1.7)
    await g.click("#tabSens"); await calm(g, 300); await s.take(g, "cha1", focus=[c("chart", 3)], tap=[c("chart", 3)], zoom=1.7); await s.take(g, "cha2", focus=["#tabChart"], tap=["#tabChart"], zoom=1.7); await g.click("#tabChart"); await calm(g, 1200); await s.take(g, "cha2b", focus=["#cv"], zoom=1.2)
    await g.click("#tabHist"); await calm(g, 300); await s.take(g, "cha3", focus=["#hCsv"], tap=["#hCsv"], zoom=1.6)
    await s.take(g, "ala1", focus=["#tabAlert"], tap=["#tabAlert"], zoom=1.7); await g.click("#tabAlert"); await calm(g, 300); await s.take(g, "ala1b", focus=["#aVal", "#aSecs", "#aAdd"], tap=["#aAdd"], zoom=1.5); await g.click("#aAdd"); await calm(g, 300); await s.take(g, "ala2", focus=["#aSound", "#aSys"], tap=["#aSound", "#aSys"], zoom=1.6)
    await s.take(g, "tst1", focus=["#tabBench"], tap=["#tabBench"], zoom=1.7); await g.click("#tabBench"); await calm(g, 300); await s.take(g, "tst1b", focus=["#bRun"], tap=["#bRun"], zoom=1.6); await g.click("#bRun"); await g.wait_for_function("()=>/\\d/.test(document.querySelector('#bAll').textContent)"); await calm(g, 300); await s.take(g, "tst2", focus=["#pgBench .tiles"], zoom=1.4)
    await g.click("#tabSens"); await calm(g, 300); await s.take(g, "wid1", focus=[c("pin", 0)], tap=[c("pin", 0)], zoom=1.7); await s.take(g, "wid2", focus=["#paker-settings"], tap=["#paker-settings"], zoom=1.7); await g.click("#paker-settings"); await calm(g, 300); await g.click(".ps-t >> nth=1"); await calm(g, 300); await s.take(g, "wid2b", focus=["#uWidget", ".ps-t >> nth=1"], tap=["#uWidget"], zoom=1.5); await g.context.close()
main("monitor", run)
