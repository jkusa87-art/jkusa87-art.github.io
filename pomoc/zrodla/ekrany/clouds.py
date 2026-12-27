#!/usr/bin/env python3
"""Ekrany „Wszystkie Twoje Chmury”. Użycie: python3 pomoc/zrodla/ekrany/clouds.py <repozytorium Clouds-by-Paker> [pl,en…]
Interfejs jest prawdziwy, przykładowe są tylko konta i pliki."""
import json, pathlib, sys
from aparat import main, app, calm, LANGS
D = pathlib.Path(sys.argv[1]).resolve() / "desktop" / "ui"
W = {k: v.split("|") for k, v in {
 "pics": "Zdjęcia|Photos|Fotos|Photos|Fotos|Foto|Fotos|Foto’s|Fotky|Fotky|Фото|Фото|Fotoğraflar|照片", "docs": "Dokumenty|Documents|Dokumente|Documents|Documentos|Documenti|Documentos|Documenten|Dokumenty|Dokumenty|Документи|Документы|Belgeler|文档",
 "inv": "Faktura|Invoice|Rechnung|Facture|Factura|Fattura|Fatura|Factuur|Faktura|Faktúra|Рахунок|Счёт|Fatura|发票", "trip": "Wakacje|Holiday|Urlaub|Vacances|Vacaciones|Vacanze|Férias|Vakantie|Dovolená|Dovolenka|Відпустка|Отпуск|Tatil|假期"}.items()}
assert all(len(v) == 14 for v in W.values())
STUB = r"""(()=>{const W=%W%,G=1073741824,T=Date.UTC(2026,11,12);let on=()=>{};const acc=[['a','drive','Google Drive',15,9.4],['b','onedrive','OneDrive',5,1.8],['c','dropbox','Dropbox',2,1.1]].map(([id,type,name,t,u])=>({id,type,name,total:t*G,used:u*G,free:(t-u)*G}));
const f=(path,size,d=0)=>({name:path.split('/').pop(),path,size,dir:false,time:T-d*864e5}),dir=(n)=>({name:n,path:n,dir:true,time:T});
const list=[dir(W.docs),dir(W.pics),f(W.inv+' 11.pdf',214000,9),f(W.inv+' 12.pdf',198000,2),f(W.trip+'.mp4',842000000,140),f(W.trip+'.zip',1240000000,120)];
window.app={on(f){on=f},paths:()=>[],call:async(c,...a)=>{if(c==='hello')return{accounts:window.__empty?[]:acc,tasks:[],keep:true};if(c==='local')return[];if(c==='list')return{list:a[1]?[]:list};if(c==='search')return[{acc:'a',...f(W.docs+'/'+W.inv+' 12.pdf',198000,2)},{acc:'b',...f(W.inv+' 12.pdf',198000,2)},{acc:'c',...f(W.docs+'/'+W.inv+' 07.pdf',187000,150)}];
if(c==='scan')return{errors:[],save:842*1e6+1240*1e6,big:[],dup:[[{acc:'a',...f(W.trip+'.zip',1240000000,120)},{acc:'c',...f(W.trip+'.zip',1240000000,119)}],[{acc:'a',...f(W.trip+'.mp4',842000000,140)},{acc:'b',...f(W.pics+'/'+W.trip+'.mp4',842000000,139)}]]};return null}};window.paker={openUrl(){}}})();"""
async def run(b, lang, s):
    i = LANGS.index(lang); w = {k: v[i] for k, v in W.items()}; st = STUB.replace("%W%", json.dumps(w))
    g = await app(b, lang, D, "window.__empty=true;" + st); hb = "#view .hero .btn.main"; await g.wait_for_selector(hb); await calm(g, 500)
    await s.take(g, "add1", focus=["#view .hero"], tap=[hb], zoom=1.4); await g.click(hb); await g.wait_for_selector(".tiles"); await calm(g, 300); await s.take(g, "add1b", focus=[".tiles"], tap=[".tile >> nth=0"], zoom=1.3)
    await g.click(".tile >> nth=0"); await g.wait_for_selector("#view .form"); await calm(g, 300); await s.take(g, "add2", focus=["#view .form .tip >> nth=0", "#view .form .main"], tap=["#view .form .main"], zoom=1.5); await g.context.close()
    g = await app(b, lang, D, st); await g.wait_for_selector(".card"); await calm(g, 500); q = "#view input[type=search]"
    c = ".card >> nth=0 >> .cb .btn"; await s.take(g, "disk1", focus=[".cards"], tap=[c], zoom=1.3); await g.click(c); await g.wait_for_selector("#ask form"); await calm(g, 200); await s.take(g, "disk1b", focus=["#ask form"], tap=["#ask .main"], zoom=1.6); await g.keyboard.press("Escape"); await g.click("#ask .btn >> nth=0") if await g.is_visible("#ask form") else None
    await g.fill(q, w["inv"] + " 12"); await calm(g); await s.take(g, "find1", focus=[".search"], tap=[q], zoom=1.6); await g.press(q, "Enter"); await g.wait_for_selector(".row.hit"); await calm(g, 300); await s.take(g, "find1b", focus=[".rows"], zoom=1.4)
    await g.click("#side .fo >> nth=1"); await g.wait_for_selector(".rows .row"); await g.check(".row >> nth=2 >> input"); await g.check(".row >> nth=3 >> input"); await calm(g, 300); t = "#view .tools .btn >> nth=1"
    await s.take(g, "copy1", focus=["#view .tools", ".row >> nth=3"], tap=[t], zoom=1.3); await g.click(t); await g.wait_for_selector("#ask .pick .fo"); await calm(g, 200); await s.take(g, "copy1b", focus=["#ask form"], tap=["#ask .pick .fo >> nth=1"], zoom=1.6); await g.click("#ask .btns .btn >> nth=0")
    e = "#side .fo >> nth=4"; await s.take(g, "space1", focus=[e], tap=[e], zoom=1.7); await g.click(e); await calm(g, 300); await s.take(g, "space1b", focus=["#view .hero"], tap=[hb], zoom=1.4); await g.click(hb); await g.wait_for_selector(".dup"); await calm(g, 300); await s.take(g, "space2", focus=["#view .scroll"], zoom=1.1)
    v = "#side .fo >> nth=5"; await s.take(g, "safe1", focus=[v], tap=[v], zoom=1.7); await g.click(v); await g.fill("#view input[type=password] >> nth=0", "xxxxxxxxxx"); await g.fill("#view input[type=password] >> nth=1", "xxxxxxxxxx"); await calm(g, 300); await s.take(g, "safe1b", focus=["#view .form"], tap=["#view .form .main"], zoom=1.2); await s.take(g, "safe2", focus=["#view .tip.warn"], zoom=1.6); await g.context.close()
main("clouds", run)
