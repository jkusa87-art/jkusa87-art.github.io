#!/usr/bin/env python3
"""Ekrany „Odzyskiwanie plików”. Użycie: python3 pomoc/zrodla/ekrany/file-recovery.py <repozytorium File-Recovery-by-Paker> [pl,en…]
Interfejs jest prawdziwy, przykładowe są tylko dyski i pliki."""
import json, pathlib, sys
from aparat import main, app, calm, LANGS
D = pathlib.Path(sys.argv[1]).resolve() / "desktop" / "renderer"
W = {k: v.split("|") for k, v in {
 "pics": "Zdjęcia|Photos|Fotos|Photos|Fotos|Foto|Fotos|Foto’s|Fotky|Fotky|Фото|Фото|Fotoğraflar|照片", "docs": "Dokumenty|Documents|Dokumente|Documents|Documentos|Documenti|Documentos|Documenten|Dokumenty|Dokumenty|Документи|Документы|Belgeler|文档",
 "inv": "Faktura|Invoice|Rechnung|Facture|Factura|Fattura|Fatura|Factuur|Faktura|Faktúra|Рахунок|Счёт|Fatura|发票", "trip": "Wakacje|Holiday|Urlaub|Vacances|Vacaciones|Vacanze|Férias|Vakantie|Dovolená|Dovolenka|Відпустка|Отпуск|Tatil|假期",
 "me": "Dane|Data|Daten|Données|Datos|Dati|Dados|Gegevens|Data|Dáta|Дані|Данные|Veriler|数据", "out": "Odzyskane|Recovered|Gerettet|Récupérés|Recuperados|Recuperati|Recuperados|Hersteld|Obnovené|Obnovené|Відновлені|Восстановленные|Kurtarılan|已恢复"}.items()}
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Electron/33.4.11 Safari/537.36"  # jak w programie: w rogu samo koło zębate
assert all(len(v) == 14 for v in W.values())
STUB = r"""(()=>{const W=%W%,ok=async(x)=>({ok:x}),G=1e9,T=Date.UTC(2026,11,12,10);let prog=()=>{},end=null,sel=new Set(),dest={dir:'',why:'NONE',free:null},src='vol:E';
const drives=()=>[{id:'win:1',type:'drive',label:'WDC WD10EZEX',size:1000*G,bus:'SATA',media:'HDD',hurt:!!window.__hurt,volumes:[{id:'vol:D',type:'volume',name:'D:',label:W.me,fs:window.__lock?'':'NTFS',size:1000*G}]},{id:'win:2',type:'drive',label:'Kingston DataTraveler',size:64*G,bus:'USB',media:'Wymienny',volumes:[{id:'vol:E',type:'volume',name:'E:',label:W.pics,fs:'exFAT',size:64*G}]},{id:'win:0',type:'drive',label:'Samsung SSD 980 1TB',size:1000*G,bus:'NVMe',media:'SSD',system:true,volumes:[{id:'vol:C',type:'volume',name:'C:',label:'Windows',fs:'NTFS',size:999*G,system:true}]}];
let images=[];const all=()=>({drives:drives(),images,admin:true,platform:'win32'});
const F=[[W.trip+' 01.jpg',W.pics+'\\'+W.trip,4.2e6,'image','good'],[W.trip+' 02.jpg',W.pics+'\\'+W.trip,3.9e6,'image','good'],[W.trip+' 03.jpg',W.pics+'\\'+W.trip,4.6e6,'image','partial'],[W.trip+'.mp4',W.pics+'\\'+W.trip,84e6,'video','good'],[W.inv+' 11.pdf',W.docs,214000,'doc','good'],[W.inv+' 12.pdf',W.docs,198000,'doc','good'],[W.docs+'.zip','',12.4e6,'archive','unknown'],['IMG_2041.jpg',W.pics,3.1e6,'image','good']].map(([name,dir,size,kind,q],id)=>({id,name,dir,size,kind,q,ext:name.split('.').pop(),mtime:T-id*864e5*3,src:'name'}));
const deepF=[...F.slice(0,3),...Array.from({length:9},(_,i)=>({id:10+i,name:(i%3?'jpg_0000':'pdf_0000')+(10+i)+(i%3?'.jpg':'.pdf'),dir:'',size:(i%3?3.4e6:2.2e5)+i*91000,kind:i%3?'image':'doc',q:'good',ext:i%3?'jpg':'pdf',mtime:null,src:'content'}))];
let list=F;const pick=()=>({selected:sel.size,bytes:list.filter(f=>sel.has(f.id)).reduce((a,f)=>a+f.size,0),here:sel.size});
const sum=(o)=>{const k={};list.forEach(f=>k[f.kind]=(k[f.kind]||0)+1);return{cancelled:false,count:list.length,kinds:k,left:k,quality:{},canResume:false,deep:false,source:{id:src,locked:0,bad:0,size:64*G},...o}};
const pic="data:image/svg+xml,"+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="480" height="320"><defs><linearGradient id="a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4aa8e8"/><stop offset="1" stop-color="#cdeafc"/></linearGradient></defs><rect width="480" height="320" fill="url(#a)"/><circle cx="385" cy="65" r="30" fill="#ffe27a"/><path d="M0 215 120 95 215 190 300 115 480 235V320H0z" fill="#5f7f95"/><path d="M0 235Q130 190 260 235T480 225V320H0z" fill="#3d8b55"/><path d="M0 285Q160 255 480 290V320H0z" fill="#2e6f9e"/></svg>');
const wait=(p)=>new Promise(r=>{end=r;setTimeout(()=>prog(p),60)});window.__end=(x)=>end({ok:x});window.__sum=sum;window.__deep=()=>{list=deepF};
window.paker={list:async()=>({ok:all()}),smart:async(id)=>({ok:{id,hurt:!!window.__hurt&&id==='win:1',smart:'good'}}),openImage:()=>ok(null),load:()=>ok(null),save:()=>ok(true),reset:()=>ok(true),stop:()=>ok(true),site:()=>ok(true),close:()=>ok(true),openDest:()=>ok(true),
scan:async(o)=>{src=o.id;sel.clear();if(window.__lock)return{error:'LOCKED'};return o.deep?wait({stage:'content',p:.38,found:1284}):{ok:sum()}},makeImage:async()=>{const id='img:1';images=[{id,type:'image',label:'D-2026-12-29.img',size:1000*G}];return{ok:{size:1000*G,badBytes:49152,id,file:'F:\\Paker\\D-2026-12-29.img',...all()}}},
query:async(o)=>({ok:{total:list.length,rows:list.map(f=>({...f,sel:sel.has(f.id)})),...pick()}}),select:async(o)=>{(o.ids||list.map(f=>f.id)).forEach(i=>o.on?sel.add(i):sel.delete(i));return{ok:pick()}},preview:()=>ok(pic),
dest:()=>ok(dest),pickDest:()=>{dest={dir:'F:\\'+W.out,why:'',free:212*G};return ok(dest)},recover:async()=>({ok:{ok:sel.size,total:sel.size,errors:[],dir:dest.dir}}),onProgress(f){prog=f},onState(){},onAskClose(){}};window.pakerFolder=async()=>({dir:'C:\\Paker',standard:true})})();"""
async def run(b, lang, s):
    i = LANGS.index(lang); st = STUB.replace("%W%", json.dumps({k: v[i] for k, v in W.items()}))
    async def start(pre=""):
        g = await app(b, lang, D, pre + st, h=700, user_agent=UA); await g.wait_for_selector(".src"); await g.evaluate("()=>{const r=Math.random;window.setInterval=()=>0}"); await calm(g, 500); return g
    src = lambda x: f".src[data-id='{x}']"; row = lambda n: f"#rows .row >> nth={n}"
    g = await start(); e = src("vol:E")
    await s.take(g, "find1", focus=[".ahead", e], tap=[e], zoom=1.7); await g.click(e); await calm(g); await s.take(g, "find1b", focus=[".modes"], tap=["#fast"], zoom=1.4)
    await g.click("#fast"); await g.wait_for_selector(row(0)); await g.click(row(0) + " >> input"); await g.click(row(1) + " >> input"); await g.click(row(4) + " >> input"); await g.click(row(0) + " >> span >> nth=0"); await g.wait_for_selector("#side img"); await calm(g, 300)
    await s.take(g, "find2", focus=[".split"], tap=[row(1) + " >> input", row(0) + " >> span >> nth=0"], zoom=1.3); await s.take(g, "find3", focus=[".save"], tap=["#pickDest"], zoom=1.4)
    await g.click("#pickDest"); await calm(g); await s.take(g, "find3b", focus=[".save"], tap=["#go"], zoom=1.4); await g.context.close()
    g = await start(); await g.click(e); await calm(g); await s.take(g, "deep1", focus=[".modes"], tap=["#deep"], zoom=1.4); await g.click("#deep"); await g.wait_for_selector("#vWork:not([hidden])"); await g.wait_for_function("()=>document.querySelector('#wText').textContent"); await calm(g, 500); await s.take(g, "deep1b", focus=["#vWork"], tap=["#stop"], zoom=1.4)
    await g.evaluate("()=>{__deep();__end(__sum({cancelled:true,canResume:true}))}"); await g.wait_for_selector(row(0)); await calm(g, 300); await s.take(g, "deep2", focus=[".tools", "#info"], tap=["#saveSession", "#more"], zoom=1.3); await g.context.close()
    g = await start("window.__hurt=true;"); d = src("vol:D"); await g.click(d); await calm(g, 300); await s.take(g, "copy1", focus=["#warn", ".modes"], tap=["#copy"], zoom=1.3); await g.click("#copy"); await g.wait_for_selector("#modal:not([hidden])"); await calm(g, 200); await s.take(g, "copy2", focus=[".mbox"], tap=["#mBtns .main"], zoom=1.7); await g.context.close()
    g = await start("window.__lock=true;"); await g.click(d); await g.click("#fast"); await g.wait_for_selector("#modal:not([hidden])"); await calm(g, 200); await s.take(g, "bit1", focus=[".mbox"], zoom=1.6); await g.click("#mBtns .main"); await g.evaluate("()=>{window.__lock=false}"); await g.click("#refresh"); await g.wait_for_function("()=>!document.querySelector('#refresh').disabled"); await calm(g, 200)
    await s.take(g, "bit1b", focus=[".ahead", d], tap=["#refresh", d], zoom=1.7); await g.context.close()
    g = await start(); c = src("vol:C"); await g.click(c); await calm(g, 300); await s.take(g, "ssd1", focus=["#pick", "#warn"], zoom=1.3); await g.context.close()
main("file-recovery", run)
