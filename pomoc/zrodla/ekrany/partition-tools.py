#!/usr/bin/env python3
"""Ekrany „Partition Tools”. Użycie: python3 pomoc/zrodla/ekrany/partition-tools.py <repozytorium Partition-Tools-by-Paker> [pl,en…]
Interfejs i kolejka operacji są prawdziwe, przykładowe są tylko dyski. Nic nie jest zapisywane na żadnym dysku."""
import json, pathlib, subprocess, sys
from aparat import main
REPO = pathlib.Path(sys.argv[1]).resolve(); APP = REPO / "desktop" / "renderer"
S = json.loads(subprocess.check_output(["node", pathlib.Path(__file__).with_suffix(".mjs"), REPO]))
TYPES = {".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".webp": "image/webp"}
STUB = r"""(()=>{localStorage.setItem('paker-lang','%L%');localStorage.setItem('paker-theme','light');const D=%S%,st=window.__s={n:0};const wait=()=>new Promise(r=>{st.go=r});
window.paker={listDisks:async()=>D.states[0],queueAdd:async()=>D.states[Math.min(2,++st.n)],queueUndo:async()=>D.states[--st.n],queueClear:async()=>D.states[st.n=0],queueRun:wait,onProgress(){},supportedSize:async()=>D.range,checkConvert:async()=>{},
checkHealth:async()=>({available:true,counters:{Temperature:34,TemperatureMax:61,Wear:3,PowerOnHours:4120,ReadErrorsTotal:0,ReadErrorsCorrected:0,ReadErrorsUncorrected:0,WriteErrorsTotal:0,WriteErrorsCorrected:0,WriteErrorsUncorrected:0,StartStopCycleCount:812}}),
scanDisk:async(o)=>{await wait();return{status:'completed',readBytes:33554432,plannedBytes:33554432,elapsedMs:4000}},cancelScan(){},onScanProgress(){},copyStart:wait,copyResume:wait,onCopyProgress:(cb)=>{st.copy=cb},cancelImage(){},copyShow(){},onRestoreProgress(){},restorePick:wait,openSite(){}};
window.paker=new Proxy(window.paker,{get:(o,k)=>o[k]||(async()=>{})});})();"""
async def run(b, lang, s):
    cx = await b.new_context(viewport=dict(width=1100, height=720), device_scale_factor=1.5, locale=lang, color_scheme="light", bypass_csp=True)
    async def serve(r):
        u = r.request.url
        if not u.startswith("https://app/"): return await r.abort()
        f = APP / (u[12:].split("?")[0] or "index.html")
        await (r.fulfill(body=f.read_bytes(), content_type=TYPES.get(f.suffix, "text/plain")) if f.is_file() else r.fulfill(status=404, body=""))
    await cx.route("**/*", serve); await cx.add_init_script(STUB.replace("%L%", lang).replace("%S%", json.dumps(S)))
    async def fresh():
        g = await cx.new_page(); await g.goto("https://app/"); await g.locator(".seg").first.wait_for(); await g.wait_for_timeout(400); return g
    nav = lambda k: f"nav [data-page={k}]"; act = lambda a: f"#actions [data-act={a}]"; card = lambda a: f".card[data-act={a}]"; seg = lambda d, n: f'.seg[data-d="{d}"][data-s="{n}"]'
    go = lambda v=None: g.evaluate("(v)=>{window.__s.go(v)}", v); calm = lambda: g.evaluate("()=>{document.activeElement&&document.activeElement.blur()}")
    g = await fresh(); await s.take(g, "size1", focus=["#maps"], tap=[seg(0, 4)], zoom=1.6); await g.click(seg(0, 4)); await s.take(g, "size1b", focus=["#side"], tap=[act("resize")], zoom=1.7)
    await g.click(act("resize")); await g.wait_for_selector("#resizeHandle"); await g.wait_for_timeout(250); q = await g.locator("#resizeHandle").bounding_box(); await g.fill("#fSize", str(160 * 1024)); await g.wait_for_timeout(100); await calm(); await s.take(g, "size2", focus=["#opd"], tap=["#resizeHandle", "#opOk"], zoom=1.6)
    await g.click("#opOk"); await g.locator("#opd").wait_for(state="hidden"); await g.wait_for_timeout(150); await calm(); await s.take(g, "size3", focus=["#queue"], tap=["#qApply"], zoom=1.6); await g.click("#qApply"); await g.wait_for_timeout(150); await calm(); await s.take(g, "size3b", focus=["#run"], tap=["#runOk"]); await g.click("#runCancel")
    n = await g.evaluate("()=>[...document.querySelectorAll('.seg[data-d=\"0\"]')].findLastIndex(x=>x.classList.contains('free'))"); await s.take(g, "new1", focus=["#maps"], tap=[seg(0, n)], zoom=1.6); await g.click(seg(0, n)); await s.take(g, "new1b", focus=["#side"], tap=[act("create")], zoom=1.7)
    await g.click(act("create")); await g.wait_for_selector("#fLetter"); await g.fill("#fLabel", "Photo"); await g.select_option("#fLetter", "F"); await calm(); await s.take(g, "new2", focus=["#opd"], tap=["#fLabel", "#opOk"], zoom=1.7); await g.click("#opOk"); await g.locator("#opd").wait_for(state="hidden"); await g.wait_for_timeout(150); await calm(); await s.take(g, "new3", focus=["#queue"], tap=["#qUndo", "#qApply"], zoom=1.6); await g.close()
    # kopia
    g = await fresh(); await s.take(g, "copy1", focus=[nav("images")], tap=[nav("images")], zoom=1.7); await g.click(nav("images")); await g.click('#copyMap .cseg[data-i="4"]'); await g.wait_for_timeout(100); await calm(); await s.take(g, "copy1b", focus=["#copyMap", "label.copy-all"], tap=['#copyMap .cseg[data-i="4"]'], zoom=1.5)
    await s.take(g, "copy2", focus=["#copyNormal", "#copySum", "#copyStart"], tap=["#copyStart"], zoom=1.6); await g.click("#copyStart"); await g.evaluate("()=>{window.__s.copy({phase:'copy',index:1,total:1,copied:71e9,size:252e9})}"); await g.wait_for_timeout(100); await g.locator("#copyRun").scroll_into_view_if_needed(); await s.take(g, "copy2b", focus=["#copyRun", "#copyStart"], zoom=1.6)
    await go(dict(status="completed", mode="normal", results=[dict(status="completed", file="E:\\Paker\\Data-2026-12-27.pimg", bad=0)], warnings=[])); await g.wait_for_timeout(150); await g.locator("#btnRestoreCopy").scroll_into_view_if_needed(); await calm(); await s.take(g, "copy3", focus=["#btnRestoreCopy"], tap=["#btnRestoreCopy"], zoom=1.7); await g.click("#btnRestoreCopy"); await g.wait_for_timeout(150); await calm(); await s.take(g, "copy3b", focus=["#restoreDialog"], tap=["#rsPick"], zoom=1.7); await g.close()
    # ratowanie
    g = await fresh(); await g.click(nav("images")); await g.select_option('[data-page-body=images] [data-disk]', "1"); await g.wait_for_timeout(100); await calm(); await s.take(g, "save1", focus=[".copy-modes"], tap=[".copy-modes label >> nth=1"], zoom=1.5); await g.click(".copy-modes label >> nth=1"); await g.locator("#copyStart").scroll_into_view_if_needed(); await calm(); await s.take(g, "save2", focus=["#copyRescue"], tap=["#rSkip", "#rBack"], zoom=1.4)
    await g.click("#copyStart"); await g.evaluate("()=>{const m=Array.from({length:400},(_,i)=>i>268?0:(i>151&&i<158)||i===203||i===204?2:1);window.__s.copy({phase:'copy',index:1,total:1,copied:648e9,size:1000204886016,map:m,bad:3.1e8,left:3.5e11})}"); await g.wait_for_timeout(100); await g.locator("#copyCancel").scroll_into_view_if_needed(); await s.take(g, "save3", focus=["#copyRun"], zoom=1.5)
    await go(dict(status="cancelled", mode="rescue", results=[], warnings=[])); await g.wait_for_timeout(150); await g.locator("#copyOut").scroll_into_view_if_needed(); await calm(); await s.take(g, "save3b", focus=["#copyResume", "#copyOut"], tap=["#copyResume"], zoom=1.6); await g.close()
    # konwersja i diagnostyka
    g = await fresh(); await g.click(seg(1, 0)); await s.take(g, "conv1", focus=[nav("convert")], tap=[nav("convert")], zoom=1.7); await g.click(nav("convert")); await s.take(g, "conv1b", focus=[".page:not([hidden]) .target", card("convert")], tap=[card("convert")], zoom=1.6); await g.click(card("convert")); await g.wait_for_timeout(200); await calm(); await s.take(g, "conv2", focus=["#opd"], tap=["#opOk"], zoom=1.7); await g.click("#opCancel")
    await s.take(g, "diag1", focus=[nav("diag")], tap=[nav("diag")], zoom=1.7); await g.click(nav("diag")); await s.take(g, "diag1b", focus=[card("health")], tap=[card("health")], zoom=1.6); await g.click(card("health")); await g.wait_for_timeout(200); await calm(); await s.take(g, "diag1c", focus=["#healthDialog"], zoom=1.6); await g.click("#healthClose")
    await s.take(g, "diag2", focus=[card("surface")], tap=[card("surface")], zoom=1.6); await g.click(card("surface")); await calm(); await s.take(g, "diag2b", focus=["#scanDialog"], tap=["#scanStart"], zoom=1.7); await g.click("#scanStart"); await go(); await g.wait_for_timeout(150); await calm(); await s.take(g, "diag2c", focus=["#scanDialog"], zoom=1.7); await cx.close()
main("partition-tools", run)
