#!/usr/bin/env python3
"""Ekrany „Bateria i zasilanie”. Użycie: python3 pomoc/zrodla/ekrany/battery-info.py <repozytorium Battery-Info-by-Paker> [pl,en…]
Interfejs jest prawdziwy, przykładowe są tylko odczyty wymyślonego laptopa."""
import json, pathlib, sys
from aparat import main, app, calm
R = pathlib.Path(sys.argv[1]).resolve() / "desktop" / "renderer"; D = json.loads((R / "locales/i18n.json").read_text("utf-8"))
STUB = r"""(()=>{const I=%I%;let k=0;window.__ac=true;const S={alerts:{enabled:false,highPct:80,lowPct:20},log:{enabled:false,intervalSec:60},alwaysOnTop:false,autostart:false,dark:false,cpuMaxW:65,cpuMaxBatW:28,restW:20,price:1.1,currency:'',devices:{tray:true,low:true},lang:'%L%'};
const d=()=>{const a=window.__ac,w=a?32.4+Math.sin(k++)*.6:-(11.8+Math.sin(k++)*.5);return{present:true,batteryId:1,state:a?'charging':'discharging',acOnline:a,level:64,powerW:w,currentMa:w/11.9*1000,voltageV:11.912,remainingMwh:24900,fullMwh:38900,designMwh:52000,healthPct:74.8,wearPct:25.2,cycles:412,chemistry:'Li-ion',manufacturer:'Example',systemManufacturer:'Example',systemModel:'Laptop 15',os:'Windows 11',minutesLeft:a?null:126,chips:{cpuW:7.4,gpuW:1.1,restW:3.6,estimated:false}}};
window.paker={getBattery:async()=>({ok:true,data:[d()]}),getDevices:async()=>({ready:true,list:[{kind:'headphones',name:'Headphones',percent:72,text:'72%'},{kind:'mouse',name:'Mouse',percent:38,text:'38%'},{kind:'keyboard',name:'Keyboard',percent:14,text:'14%'}]}),getI18n:async()=>I,saveReport:async()=>{},openSite(){},getSettings:async()=>S,setSettings:async(s)=>Object.assign(S,s),
getSessions:async()=>[[24,52,31,82],[22,47,18,79]].map(([dd,m,a,b])=>({start:Date.UTC(2026,11,dd,18,10),minutes:m,startLevel:a,endLevel:b,avgMa:2480,peakMa:3110,avgW:29.4,peakW:36.8,addedMwh:19800})),getHealth:async()=>[81.2,80.1,79.4,77.9,76.5,75.6,74.8].map((h,i)=>({date:'2026-'+String(6+i).padStart(2,'0')+'-10',healthPct:h})),showLog(){}};window.pakerFolder=async()=>null})();"""
async def run(b, lang, s):
    i = json.dumps(dict(lang=lang, dict=D[lang], rtl=False, languages=[dict(code=c, name=v["name"]) for c, v in D.items()]))
    g = await app(b, lang, R, STUB.replace("%I%", i), w=860, h=620); await g.wait_for_selector("#grid dl"); await calm(g, 7000)
    await s.take(g, "pow1", focus=["#cur", "#acText", "#batText"], zoom=1.4); await s.take(g, "wear2", focus=["#save"], tap=["#save"], zoom=1.6)
    await g.evaluate("(t)=>{const r=[...document.querySelectorAll('#grid dt')].filter(e=>t.includes(e.textContent)).map(e=>e.parentNode);r.forEach((e,i)=>{e.id='__w'+i});r[1].scrollIntoView({block:'center',behavior:'instant'})}", [D[lang][k] for k in ("full", "design", "health")]); await calm(g, 200); await s.take(g, "wear1", focus=["#__w0", "#__w2"], zoom=1.6)
    await g.evaluate("()=>document.querySelector('#devs').scrollIntoView({block:'center',behavior:'instant'})"); await calm(g, 200); await s.take(g, "dev1", focus=["#devList .devrow >> nth=0", "#devList .devrow >> nth=2"], zoom=1.5)
    await g.evaluate("()=>{window.__ac=false;scrollTo({top:0,behavior:'instant'})}"); await calm(g, 3600); await s.take(g, "pow1b", focus=["#cur", "#acText", "#batText"], zoom=1.4)
    await s.take(g, "rem1", focus=["#more"], tap=["#more"], zoom=1.6); await g.click("#more"); await g.evaluate("()=>document.querySelector('#alEnabled').scrollIntoView({block:'center',behavior:'instant'})"); await calm(g, 300); await s.take(g, "rem1b", focus=["[data-t=notif]", "#alEnabled", "#alHigh"], tap=["#alEnabled"], zoom=1.4); await g.check("#alEnabled"); await calm(g, 200); await s.take(g, "rem2", focus=["[data-t=fromcharge]", "#alLow"], tap=["#alHigh", "#alLow"], zoom=1.5); await g.context.close()
main("battery-info", run)
