#!/usr/bin/env python3
"""Ekrany „Prosty Skaner Dokumentów”. Użycie: python3 pomoc/zrodla/ekrany/scan.py <repozytorium Scan-by-Paker> [pl,en…]
Interfejs jest prawdziwy, przykładowy jest tylko skaner i kartki."""
import base64, json, pathlib, sys
from aparat import main, app, calm as cisza
APP = pathlib.Path(sys.argv[1]).resolve() / "src"
TYPES = {".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".png": "image/png"}
LINE = "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. "
def sheet(n):
    return f"""<body style="margin:0;background:#f4f3ef;width:744px;height:1052px;font:19px/1.6 Georgia;color:#223"><div style="padding:80px 76px"><div style="display:flex;justify-content:space-between"><b style="font:700 38px Arial;color:#1d4f91">Lorem {n}</b><span>2026-12-0{n}</span></div><hr style="margin:26px 0;border:0;border-top:3px solid #1d4f91"><p>{LINE*2}</p>{'<table style="width:100%;border-collapse:collapse;margin:24px 0">'+''.join(f'<tr>{"".join(f"<td style=border:1px_solid_#889;padding:9px>{c}</td>".replace("_"," ").replace("style=border:1px solid #889;padding:9px","style=\'border:1px solid #889;padding:9px\'") for c in (f"Dolor {i}",i*3,f"{i*120}.00"))}</tr>' for i in range(1,5))+'</table>' if n==1 else f'<div style="height:220px;background:linear-gradient(135deg,#9cc4ea,#2f6fb5);margin:24px 0"></div>'}<p>{LINE*2}</p><p style="font:italic 30px Georgia;margin-top:50px">J. Lorem</p></div>"""
STUB = r"""(()=>{localStorage.setItem('paker-lang','%L%');const SH=%SH%;let n=-1;window.__empty=false;
const S={language:'%L%',lang:'%L%',theme:'light',folder:'C:\\Paker\\Scan',recentFolders:[],source:'flatbed',mode:'color',dpi:200,format:'pdf',jpegQuality:85,namePattern:'Scan_{data}_{godzina}',askAfterScan:true,autoSave:false,pdfMulti:true,openAfterSave:false};
window.api={getSettings:async()=>({...S}),setSettings:async(o)=>({...Object.assign(S,o)}),chooseFolder:async()=>null,openFolder(){},listScanners:async()=>({ok:true,list:window.__empty?[]:[{id:'1',name:'Canon LiDE 300'}]}),
scan:async(o)=>{const p=o.dpi===75;if(!p)n++;return{ok:true,dataUrl:SH[p?0:n%2],width:1654,height:2339,dpi:o.dpi}},savePages:async(p,d)=>({ok:true,name:d.name,folder:S.folder,saved:[d.name+'.pdf'],files:[d.name+'.pdf'],recentFolders:[S.folder]}),
pickFolder:async()=>null,defaultName:async()=>'Scan 2026-12-25',pickFiles:async()=>[{kind:'pdf',name:'Contract.pdf',pageCount:120,dataUrl:null}],reveal(){}}})()"""
# telefon: zamiast aparatu obraz kartki albo przykładowego dowodu na biurku
KAMERA = r"""navigator.mediaDevices.getUserMedia=async()=>{const c=document.createElement('canvas'),x=c.getContext('2d');c.width=1200;c.height=1600;const im=new Image();im.src=%SH%[0];await im.decode();
const wood=()=>{x.fillStyle='#8a6a48';x.fillRect(0,0,1200,1600);for(let y=0;y<1600;y+=14){x.fillStyle=`rgba(60,36,16,${.05+.05*Math.sin(y/37)})`;x.fillRect(0,y,1200,8)}};
const card=(b)=>{x.fillStyle='#dbe6ee';x.fillRect(-430,-271,860,542);x.fillStyle='#33507e';if(b){x.fillRect(-430,-200,860,90);x.fillStyle='#223';x.font='600 42px monospace';for(let i=0;i<3;i++)x.fillText('ID<<0000000<<<<<<<<<<<<<<<'.slice(0,30),-390,120+i*56)}else{x.font='700 46px sans-serif';x.fillText('SPECIMEN',-390,-195);x.fillStyle='#9fb0bd';x.fillRect(-390,-150,240,320);x.fillStyle='#d8ab8c';x.beginPath();x.arc(-270,-40,62,0,7);x.fill();x.fillStyle='#3a466e';x.beginPath();x.arc(-270,160,105,Math.PI,0);x.fill();x.fillStyle='#223';x.font='600 38px sans-serif';['SPECIMEN','ANNA','ID 0000000'].forEach((t,i)=>x.fillText(t,-90,-80+i*100))}};
const draw=()=>{wood();x.save();x.translate(600,790);x.rotate(.028);x.shadowColor='rgba(0,0,0,.5)';x.shadowBlur=26;x.shadowOffsetY=10;const id=window.__dowod;if(id){x.fillStyle='#dbe6ee';x.fillRect(-430,-271,860,542);x.shadowColor='transparent';card(id===2)}else x.drawImage(im,-470,-664,940,1329);x.restore()};draw();setInterval(draw,80);return c.captureStream(12)};delete window.ImageCapture;"""
async def telefon(b, lang, s):
    g = await app(b, lang, APP.parent / "telefon", KAMERA.replace("%SH%", json.dumps(SHEETS)), w=360, h=720); g.set_default_timeout(20000)
    await g.wait_for_selector(".start .anim"); await cisza(g, 500); await s.take(g, "t-scan1", focus=[], tap=[".acts .pri"], zoom=1)
    await g.click(".acts .pri"); await g.wait_for_selector(".cam .hint.ok"); await cisza(g); await s.take(g, "t-scan2", tap=[".shot"], zoom=1); await g.click(".shot"); await g.wait_for_selector(".rog"); await cisza(g, 400)
    await s.take(g, "t-scan3", tap=[".rog .bar .pri"], zoom=1); await g.click(".rog .bar .pri"); await g.wait_for_selector(".dok1 .str img"); await cisza(g, 600)
    await s.take(g, "t-scan4", tap=[".dod"], zoom=1); await s.take(g, "t-scan5", tap=[".dol .pri"], zoom=1); await g.evaluate("()=>PakerWstecz()"); await g.wait_for_selector(".start .dok")
    await g.evaluate("()=>{window.__dowod=1}"); await g.wait_for_timeout(500); await s.take(g, "t-id1", tap=[".acts .btn >> nth=1"], zoom=1); await g.click(".acts .btn >> nth=1"); await g.wait_for_selector(".cam .hint.ok"); await cisza(g); await s.take(g, "t-id2", tap=[".shot"], zoom=1)
    for n in (1, 2):
        await g.evaluate("n=>{window.__dowod=n}", n); await g.wait_for_timeout(500); await g.wait_for_selector(".cam .hint.ok"); await g.click(".shot"); await g.wait_for_selector(".rog"); await g.click(".rog .bar .pri"); await g.wait_for_selector(".hold", state="detached")
    await g.wait_for_selector("#znak"); await cisza(g, 500); await g.locator("#znak").scroll_into_view_if_needed(); await s.take(g, "t-id3", tap=["#znak"], zoom=1)
    await g.fill("#znak", ZNAK[lang]); await g.wait_for_timeout(700); await g.evaluate("()=>document.querySelector('.a4').scrollIntoView({block:'end'})"); await cisza(g, 300); await s.take(g, "t-id4", focus=[".a4"], zoom=1); await g.context.close()
ZNAK = dict(pl="Kopia dla wypożyczalni", en="Copy for the rental shop", de="Kopie für den Verleih", fr="Copie pour le loueur", es="Copia para el alquiler", it="Copia per il noleggio", pt="Cópia para o aluguer", nl="Kopie voor de verhuur", cs="Kopie pro půjčovnu", sk="Kópia pre požičovňu", uk="Копія для прокату", ru="Копия для проката", tr="Kiralama için kopya", zh="仅供租赁使用")
SHEETS = None
async def run(b, lang, s):
    global SHEETS
    if not SHEETS:
        g = await b.new_page(viewport=dict(width=744, height=1052)); made = []
        for n in (1, 2): await g.set_content(sheet(n)); made.append("data:image/jpeg;base64," + base64.b64encode(await g.screenshot(type="jpeg", quality=85)).decode())
        await g.close(); SHEETS = made  # dopiero gotowy komplet, bo języki idą równolegle
    cx = await b.new_context(viewport=dict(width=1180, height=760), device_scale_factor=1.5, locale=lang, color_scheme="light")
    async def serve(r):
        u = r.request.url
        if not u.startswith("https://app/"): return await r.abort()
        f = APP / (u[12:].split("?")[0] or "index.html")
        await (r.fulfill(body=f.read_bytes(), content_type=TYPES.get(f.suffix, "text/plain")) if f.is_file() else r.fulfill(status=404, body=""))
    await cx.route("**/*", serve); await cx.add_init_script(STUB.replace("%L%", lang).replace("%SH%", json.dumps(SHEETS)))
    g = await cx.new_page(); await g.goto("https://app/"); await g.wait_for_selector("#scanner option", state="attached"); await g.wait_for_timeout(700)
    async def calm(t=250): await g.evaluate("()=>document.activeElement&&document.activeElement.blur()"); await g.mouse.move(5, 750); await g.wait_for_timeout(t)
    await s.take(g, "scan1", focus=["#btnPreview"], tap=["#btnPreview"], zoom=1.7); await g.click("#btnPreview"); await calm()
    r = await g.locator("#view").bounding_box(); await g.mouse.move(r["x"] + 14, r["y"] + 14); await g.mouse.down(); await g.mouse.move(r["x"] + r["width"] - 14, r["y"] + r["height"] * .72, steps=4); await g.mouse.up(); await calm()
    await s.take(g, "scan2", focus=["#sel"], zoom=1.1); await s.take(g, "scan2b", focus=["#btnScan"], tap=["#btnScan"], zoom=1.7); await g.click("#btnScan"); await g.wait_for_selector("#dlg:not([hidden])"); await calm()
    await s.take(g, "scan3", focus=["#dlgBox"], tap=["#dlgName", "#dlgSave"], zoom=1.4); await s.take(g, "multi1", focus=["#dlgNext"], tap=["#dlgNext"], zoom=1.6)
    await g.click("#dlgNext"); await g.wait_for_timeout(500); await g.click("#dlgClose"); await calm(); await s.take(g, "multi2", focus=["#pages"], tap=[".thumb >> nth=1 >> .ord button >> nth=0"], zoom=1.6)
    await s.take(g, "multi3", focus=["#btnSave"], tap=["#btnSave"], zoom=1.6)
    await s.take(g, "fix1", focus=["#btnRotR"], tap=["#btnRotL", "#btnRotR"], zoom=1.7); await s.take(g, "fix2", focus=["#btnRescan"], tap=["#btnRescan"], zoom=1.6); await s.take(g, "fix3", focus=["#btnDelPage"], tap=["#btnDelPage"], zoom=1.6)
    await s.take(g, "add1", focus=["#btnAddFiles"], tap=["#btnAddFiles"], zoom=1.6); await g.click("#btnAddFiles"); await calm(); await s.take(g, "add2", focus=["#pages"], zoom=1.5); await s.take(g, "add2b", focus=["#btnSave"], tap=["#btnSave"], zoom=1.6)
    await g.evaluate("()=>{window.__empty=true}"); await g.click("#btnRefresh"); await calm(); await s.take(g, "find1", focus=["#scannerMsg", "#btnRefresh"], tap=["#btnRefresh"], zoom=1.7); await cx.close()
    await telefon(b, lang, s)
main("scan", run)
