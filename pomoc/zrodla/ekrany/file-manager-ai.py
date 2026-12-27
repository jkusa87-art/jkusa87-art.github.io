#!/usr/bin/env python3
"""Ekrany „Menedżer plików”. Użycie: python3 pomoc/zrodla/ekrany/file-manager-ai.py <repozytorium File-Manager-AI-by-Paker> [pl,en…]
Interfejs jest prawdziwy, przykładowe są tylko foldery i pliki."""
import json, pathlib, sys
from aparat import main, app, calm, LANGS
R = pathlib.Path(sys.argv[1]).resolve()
W = {k: v.split("|") for k, v in {
 "docs": "Dokumenty|Documents|Dokumente|Documents|Documentos|Documenti|Documentos|Documenten|Dokumenty|Dokumenty|Документи|Документы|Belgeler|文档", "pics": "Zdjęcia|Photos|Fotos|Photos|Fotos|Foto|Fotos|Foto’s|Fotky|Fotky|Фото|Фото|Fotoğraflar|照片",
 "home": "Dom|Home|Haus|Maison|Casa|Casa|Casa|Huis|Dům|Dom|Дім|Дом|Ev|家庭", "work": "Praca|Work|Arbeit|Travail|Trabajo|Lavoro|Trabalho|Werk|Práce|Práca|Робота|Работа|İş|工作", "trip": "Wakacje|Holiday|Urlaub|Vacances|Vacaciones|Vacanze|Férias|Vakantie|Dovolená|Dovolenka|Відпустка|Отпуск|Tatil|假期",
 "inv": "Faktura|Invoice|Rechnung|Facture|Factura|Fattura|Fatura|Factuur|Faktura|Faktúra|Рахунок|Счёт|Fatura|发票", "film": "Film|Video|Video|Vidéo|Vídeo|Video|Vídeo|Video|Video|Video|Відео|Видео|Video|视频"}.items()}
assert all(len(v) == 14 for v in W.values())
STUB = r"""(()=>{const W=%W%,T=Date.UTC(2026,11,12,9,30),day=864e5,D='C:\\'+W.docs,F='C:\\'+W.pics,dir=(name,d)=>({name,dir:true,size:-1,time:T-d*day}),f=(name,size,d)=>({name,dir:false,size,time:T-d*day});let ev=()=>{};
const FS={[D]:[dir(W.home,30),dir(W.work,3),f(W.inv+' 10.pdf',214300,40),f(W.inv+' 11.pdf',198200,12),f(W.inv+' 12.pdf',201700,2),f('CV.docx',48200,60),f(W.trip+'.zip',1240000000,120)],[F]:[dir(W.trip,120),...[1,2,3,4,5].map(i=>f('IMG_204'+i+'.jpg',2400000+i*91000,120)),f(W.film+'.mp4',842000000,140)]};
window.fm={on(c){ev=c},pathOf:()=>'',call:async(m,...a)=>({ok:await(async()=>{if(m==='home')return{desktop:F,documents:D,sep:'\\',windows:true};if(m==='places')return[{id:'disk',path:'C:\\'},{id:'documents',path:D},{id:'pictures',path:F}];if(m==='list')return FS[a[0]]||[];if(m==='exists')return true;if(m==='free')return{free:184e9,total:512e9};if(m==='icons')return a[0].map(()=>null);if(m==='canUndo')return true;
if(m==='analyze')return{value:{bytes:2098e6,count:46,subs:[{path:D+'\\'+W.trip,size:1650e6},{path:D+'\\'+W.work,size:212e6},{path:D+'\\'+W.home,size:34e6}],files:[{path:D+'\\'+W.trip+'.zip',size:1240e6},{path:F+'\\'+W.film+'.mp4',size:842e6},{path:D+'\\'+W.inv+' 10.pdf',size:214300}],same:[{size:842e6,paths:[F+'\\'+W.film+'.mp4',D+'\\'+W.trip+'\\'+W.film+'.mp4']}]}};return null})()})};
localStorage.setItem('fm-path0',JSON.stringify(D));localStorage.setItem('fm-path1',JSON.stringify(F))})();"""
async def run(b, lang, s):
    i = LANGS.index(lang); w = {k: v[i] for k, v in W.items()}
    g = await app(b, lang, R, STUB.replace("%W%", json.dumps(w)), page="desktop/ui/index.html"); L = "[data-p='0'] .row"; await g.wait_for_selector(L); await g.wait_for_selector("[data-p='1'] .row"); await calm(g, 700)
    row = lambda t: f"[data-p='0'] .row:has(b:text-is(\"{t}\"))"; inv = [row(f"{w['inv']} {n}") for n in (10, 11, 12)]; T = lambda k: f"#tools [data-k={k}]"; M = "#mid [data-k=copy]"
    async def pick():
        await g.click(inv[0]); [await g.click(x, modifiers=["Control"]) for x in inv[1:]]; await calm(g, 200)
    await s.take(g, "cp1", focus=["main"], zoom=1); await pick(); await s.take(g, "cp2", focus=[*inv, M], tap=[M], zoom=1.4); await g.click(M); await g.wait_for_selector("#dlg[open]"); await calm(g, 200); await s.take(g, "cp2b", focus=["#dlg"], tap=["#dlg .pri"], zoom=1.5); await g.click("#dlg .btns button >> nth=0")
    await s.take(g, "sp1", focus=[T("chart")], tap=[T("chart")], zoom=1.7); await g.click(T("chart")); await g.wait_for_selector("#dlg[open]"); await calm(g, 200); await s.take(g, "sp2", focus=["#dlg"], zoom=1.2); await g.click("#dlg .pri")
    await s.take(g, "fi1", focus=[T("search")], tap=[T("search")], zoom=1.7); await g.click(T("search")); await g.fill("#dlg input >> nth=0", "*.pdf"); await calm(g, 200); await s.take(g, "fi1b", focus=["#dlg"], tap=["#dlg .pri"], zoom=1.5); await g.click("#dlg .btns button >> nth=0")
    await pick(); await s.take(g, "na1", focus=[T("many")], tap=[T("many")], zoom=1.6); await g.click(T("many")); await g.fill("#dlg input[type=text] >> nth=2", "2026 "); await calm(g, 200); await s.take(g, "na1b", focus=["#dlg"], tap=["#dlg .pri"], zoom=1.2); await g.click("#dlg .btns button >> nth=0"); await s.take(g, "na2", focus=[T("undo")], tap=[T("undo")], zoom=1.7)
    await pick(); await s.take(g, "zip1", focus=[T("zip")], tap=[T("zip")], zoom=1.7); await g.click(T("zip")); await calm(g, 200); await s.take(g, "zip1b", focus=["#dlg"], tap=["#dlg .pri"], zoom=1.5); await g.click("#dlg .btns button >> nth=0"); z = row(w["trip"]) + " >> nth=-1"; await g.click(z); await calm(g, 200); await s.take(g, "zip2", focus=[T("unzip"), z], tap=[T("unzip")], zoom=1.5); await g.context.close()
main("file-manager-ai", run)
