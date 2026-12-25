#!/usr/bin/env python3
"""Ekrany „Prosty Skaner Dokumentów”. Użycie: python3 pomoc/zrodla/ekrany/scan.py <repozytorium Scan-by-Paker> [pl,en…]
Interfejs jest prawdziwy, przykładowy jest tylko skaner i kartki."""
import base64, json, pathlib, sys
from aparat import main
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
main("scan", run)
