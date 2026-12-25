#!/usr/bin/env python3
"""Ekrany „Backup”. Użycie: python3 pomoc/zrodla/ekrany/backup.py <repozytorium Backup-by-Paker> [pl,en…]  (najpierw ./sync.sh)
Interfejs jest prawdziwy, przykładowe są tylko foldery, zadania i pliki."""
import json, pathlib, sys
from aparat import main, LANGS
APP = pathlib.Path(sys.argv[1]).resolve() / "web"
TYPES = {".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png"}
W = {k: v.split("|") for k, v in {
 "photos": "Zdjęcia|Photos|Fotos|Photos|Fotos|Foto|Fotos|Foto’s|Fotky|Fotky|Фото|Фото|Fotoğraflar|照片",
 "docs": "Dokumenty|Documents|Dokumente|Documents|Documentos|Documenti|Documentos|Documenten|Dokumenty|Dokumenty|Документи|Документы|Belgeler|文档",
 "copy": "Kopia|Backup|Sicherung|Sauvegarde|Copia|Backup|Backup|Back-up|Záloha|Záloha|Копія|Копия|Yedek|备份"}.items()}
assert all(len(v) == 14 for v in W.values())
STUB = r"""(()=>{localStorage.setItem('paker-lang','%L%');localStorage.setItem('paker-backup-lang','"%L%"');localStorage.setItem('paker-theme','light');
const P='%P%',D='%D%',B='%B%',S=window.__s={jobs:[],pick:[],res:null};const wait=()=>new Promise(r=>{S.go=r});
window.paker={jobs:async()=>S.jobs,pickFolder:async()=>({path:S.pick.shift()}),jobSave:async(j)=>{j.id=j.id||'j1';S.jobs=S.jobs.filter(x=>x.id!==j.id).concat([j]);return{}},jobDelete:async()=>{},onProgress:(cb)=>{S.emit=cb},
jobRun:async(id,o)=>{await wait();const r=o.dry?{copied:12,updated:3,skipped:1840,removed:0,bytes:48e6,errors:[],dry:true}:{copied:1843,updated:0,skipped:0,removed:0,bytes:6.2e9,errors:[]};if(!o.dry)S.jobs[0].last={when:Date.now(),errors:0};return r},
jobVerify:async()=>({checked:1843,hashed:1843,missing:[],changed:[]}),jobRestore:async()=>({copied:1843,skipped:0,errors:[],target:'D:\\'+B}),jobCancel(){},saveAs:async()=>true,openUrl(){},setLang(){}}})();"""
async def run(b, lang, s):
    i = LANGS.index(lang); p, d, k = (W[x][i] for x in ("photos", "docs", "copy")); import datetime
    cx = await b.new_context(viewport=dict(width=1100, height=720), device_scale_factor=1.5, locale=lang, timezone_id="Europe/Warsaw", color_scheme="light")
    async def serve(r):
        u = r.request.url
        if not u.startswith("https://app/"): return await r.abort()
        f = APP / (u[12:].split("?")[0] or "index.html")
        await (r.fulfill(body=f.read_bytes(), content_type=TYPES.get(f.suffix, "text/plain")) if f.is_file() else r.fulfill(status=404, body=""))
    await cx.route("**/*", serve); await cx.add_init_script(STUB.replace("%L%", lang).replace("%P%", p).replace("%D%", d).replace("%B%", k))
    g = await cx.new_page(); await g.clock.set_fixed_time(datetime.datetime(2026, 12, 27, 20, 12, tzinfo=datetime.timezone(datetime.timedelta(hours=1)))); await g.goto("https://app/"); await g.wait_for_timeout(500)
    pick = lambda *x: g.evaluate("(x)=>{window.__s.pick=x}", list(x)); go = lambda: g.evaluate("()=>{window.__s.go()}"); prog = lambda o: g.evaluate("(o)=>{window.__s.emit(o)}", o); A = lambda a: f"#jList [data-a={a}]"
    calm = lambda: g.evaluate("()=>{document.activeElement&&document.activeElement.blur();document.querySelectorAll('.toast').forEach(t=>t.hidden=true)}")
    await s.take(g, "new1", focus=["#pgJobs .card"], tap=["#jNew"], zoom=1.7); await g.click("#jNew"); await g.fill("#jName", p + " + " + d); await pick(f"C:\\Users\\Anna\\{p}", f"C:\\Users\\Anna\\{d}"); await g.click("#jAddSrc"); await g.click("#jAddSrc"); await calm()
    await s.take(g, "new2", focus=["#jFormTitle", "#jPickDest"], tap=["#jAddSrc", "#jPickDest"], zoom=1.7); await pick(f"E:\\{k}"); await g.click("#jPickDest")
    await s.take(g, "mode1", focus=["#jPickDest", "#jEx"], tap=["#jMode"], zoom=1.7); await g.check("#jVerify"); await s.take(g, "mode2", focus=["#jMode", "#jEx"], tap=["label:has(#jVerify)"], zoom=1.7); await g.fill("#jAuto", "24"); await g.locator("#jSave").scroll_into_view_if_needed(); await calm(); await s.take(g, "mode3", focus=["#jEx", "#jSave"], tap=["#jAuto", "#jSave"], zoom=1.7)
    await g.click("#jSave"); await g.wait_for_selector(".job"); await g.wait_for_timeout(100); await calm(); await s.take(g, "run1", focus=[".job"], tap=[A("run")], zoom=1.7); await g.click(A("run")); await prog(dict(phase="copy", done=1106, total=1843, current=f"{p}/IMG_1106.jpg")); await s.take(g, "run1b", focus=["#jRunCard"], zoom=1.7); await go(); await g.wait_for_timeout(150); await calm(); await s.take(g, "run1c", focus=[".job"], zoom=1.7)
    await s.take(g, "dry1", focus=[".job"], tap=[A("dry")], zoom=1.7); await g.click(A("dry")); await go(); await g.wait_for_timeout(150); await calm(); await s.take(g, "ver1", focus=[".job"], tap=[A("verify")], zoom=1.7); await g.click(A("verify")); await g.wait_for_timeout(150); await calm()
    await s.take(g, "res1", focus=[".job"], tap=[A("restore")], zoom=1.7); await g.click(A("restore")); await g.wait_for_timeout(150); await calm(); await s.take(g, "log1", focus=[".tabsbar .mtab"], tap=["#tabLog"], zoom=1.7); await g.click("#tabLog"); await s.take(g, "log1b", focus=["#lList li"], zoom=1.6)
    await s.take(g, "zip1", focus=[".tabsbar .mtab"], tap=["#tabZip"], zoom=1.7); await g.click("#tabZip"); F = lambda n, z: dict(name=n, mimeType="application/octet-stream", buffer=bytes(z)); await g.set_input_files("#zFile", [F("IMG_2041.jpg", 3400000), F("IMG_2042.jpg", 2900000), F(d + ".pdf", 840000)]); await g.wait_for_timeout(150); await calm()
    await s.take(g, "zip1b", focus=["#pgZip .card"], tap=["#zAdd"], zoom=1.6); await g.locator("#zMake").scroll_into_view_if_needed(); await s.take(g, "zip2", focus=["#zList", "#zMake"], tap=["#zName", "#zMake"], zoom=1.7)
    z = await g.evaluate("""async(n)=>{const e=[['IMG_2041.jpg',3400000],['IMG_2042.jpg',2900000],[n+'.pdf',840000]].map(([name,k])=>({name,data:new Uint8Array(k),mtime:Date.now()}));const z=await PakerBackup.makeZip(e,{compress:true,onProgress(){}});return btoa(String.fromCharCode(...z))}""", d)
    import base64; await g.set_input_files("#vFile", dict(name=k + ".zip", mimeType="application/zip", buffer=base64.b64decode(z))); await g.wait_for_selector("#vCheck:not([disabled])"); await calm(); await g.locator("#vCheck").scroll_into_view_if_needed(); await s.take(g, "chk1", focus=["#vPick", "#vList"], tap=["#vPick", "#vCheck"], zoom=1.7); await g.click("#vCheck"); await g.wait_for_timeout(300); await calm(); await s.take(g, "chk1b", focus=["#vPick", "#vList"], zoom=1.7); await cx.close()
main("backup", run)
