#!/usr/bin/env python3
"""Ekrany „Narzędzia dysków”. Użycie: python3 pomoc/zrodla/ekrany/disk-tools.py <repozytorium Disk-Tools-by-Paker> [pl,en…]
Interfejs i oceny są prawdziwe (lib/smart.js, lib/verdict.js), przykładowe są tylko dyski i pomiary."""
import json, pathlib, subprocess, sys
from aparat import main
ROOT = pathlib.Path(sys.argv[1]).resolve() / "desktop"; APP = ROOT / "renderer"
TYPES = {".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png"}
DATA = json.loads(subprocess.check_output(["node", "-e", r"""
const s=require('./lib/smart.js'),v=require('./lib/verdict.js'),u=require('./lib/surface.js'),G=1024**3;
const ssd={id:'0',index:0,model:'Samsung SSD 980 1TB',busType:'NVMe',mediaType:'SSD',sizeBytes:1000204886016,serial:'S64ANS0T000000',firmware:'3B4QFXO7',smartctl:true,volumes:[{mount:'C:\\',label:'Windows',fs:'NTFS',size:930*G,free:412*G,cluster:4096}],smart:{available:true,passed:true,source:'smartctl',temperatureC:38,powerOnHours:6240,powerCycles:1312,dataWrittenBytes:21.4e12,dataReadBytes:33.1e12,attributes:[],nvme:{percentUsed:3,availableSpare:100,spareThreshold:10,mediaErrors:0,unsafeShutdowns:41}}};
const pen={id:'1',index:1,model:'USB DISK 3.0',busType:'USB',mediaType:'Wymienny',removable:true,sizeBytes:1.0e12,serial:'—',firmware:'—',volumes:[{mount:'E:\\',label:'USB',fs:'exFAT',size:931*G,free:930*G,cluster:131072}],smart:null};
for(const d of[ssd,pen])d.smartInfo=s.interpret(d);
const c={verdict:'fake',scope:'free-space',mode:'quick',wrap:{exact:false},realBytes:31.9e9,size:930*G,totalBlocks:9300,testedBlocks:640,badBlockCount:612,writeMBps:18.4,readMBps:31.2,elapsedSec:214,badRanges:[]};
const sur={cells:Array.from({length:400},(_,i)=>({ms:(i>=231&&i<=233)?900:i%37===0?28:3,err:i===232?1:0})),speedSeries:Array.from({length:100},(_,i)=>i>=57&&i<=58?22:205-i*.9+(i%5)*2),avgMBps:158,minMBps:22,maxMBps:212,maxMs:1840,errorCount:1,buckets:[9120,210,64,31,8,3,1],reallyBad:1};
let vv;try{vv=u.verdictFor({...sur,error:0,errors:1,cancelled:false})}catch(e){vv={level:'bad',text:''}}
console.log(JSON.stringify({ssd,pen,cap:{result:c,stability:null,assessment:v.assess({capacity:c,declaredBytes:1e12})},sur:{...sur,verdict:vv}}))"""], cwd=ROOT))
STUB = r"""(()=>{localStorage.setItem('paker-lang','%L%');localStorage.setItem('paker-theme','light');const D=%D%;const G=1024**3;
const q=(r,w,i,j)=>({readMBps:r,writeMBps:w,readIops:i,writeIops:j,readLatencyUs:58});
const files=[[4096,2000,38,52],[65536,1000,410,520],[1048576,500,1650,1810],[16777216,40,2900,2850],[268435456,4,3350,2920]].map(([size,count,w,r])=>({size,count,writeMBps:w,readMBps:r,writeFilesPerSec:w*1e6/size,readFilesPerSec:r*1e6/size}));
window.paker=new Proxy({listDrives:async()=>({drives:structuredClone([D.pen,D.ssd]),platform:'win32',admin:true,smartctl:true}),readSmart:async(id)=>({drive:structuredClone(id==='0'?D.ssd:D.pen),warnings:[],history:[1,2,3]}),dirInfo:async(p)=>p[0]==='C'?{free:412*G,total:930*G,system:true}:{free:930*G,total:931*G},
runCapacity:async()=>D.cap,runSurface:async()=>D.sur,runBenchmark:async()=>({engine:'DiskSpd',seq1m:q(3420,2960,3261,2822),seq1mQ1:q(2510,2380,2393,2269),rnd4kQ32:q(1480,1320,361328,322265),rnd4kQ1:q(62,171,15136,41748),files}),saveReport:async()=>'C:\\Paker\\Disk.html',onProgress(){},onState(){}},{get:(o,k)=>o[k]||(async()=>null)})})()"""
async def run(b, lang, s):
    cx = await b.new_context(viewport=dict(width=1240, height=740), device_scale_factor=1.5, locale=lang, color_scheme="light", bypass_csp=True)
    async def serve(r):
        u = r.request.url
        if not u.startswith("https://app/"): return await r.abort()
        f = APP / (u[12:].split("?")[0] or "index.html")
        await (r.fulfill(body=f.read_bytes(), content_type=TYPES.get(f.suffix, "text/plain")) if f.is_file() else r.fulfill(status=404, body=""))
    await cx.route("**/*", serve); await cx.add_init_script(STUB.replace("%L%", lang).replace("%D%", json.dumps(DATA)))
    g = await cx.new_page(); await g.goto("https://app/"); await g.wait_for_selector(".drive"); await g.wait_for_timeout(700)
    async def calm(t=250): await g.evaluate("()=>{document.activeElement&&document.activeElement.blur()}"); await g.mouse.move(3, 730); await g.wait_for_timeout(t)
    tab = lambda t: f"#tabs [data-tab={t}]"; pen, ssd = ".drive[data-id='1']", ".drive[data-id='0']"
    async def top(sel): await g.locator(sel).first.scroll_into_view_if_needed(); await calm()
    await s.take(g, "info1", focus=[ssd], tap=[ssd], zoom=1.5); await g.click(ssd); await g.wait_for_selector(".hero"); await calm(); await s.take(g, "info2", focus=[".hero", ".findings >> nth=0"], zoom=1.4)
    await g.click(pen); await calm(); await s.take(g, "cap1", focus=[pen, tab("cap")], tap=[pen, tab("cap")], zoom=1.4); await g.click(tab("cap")); await calm()
    await s.take(g, "cap2", focus=[".radio >> nth=0", "#capStart"], tap=["#capStart"], zoom=1.4); await g.click("#capStart"); await g.wait_for_selector("#capResult .verdict"); await top("#capResult .capleg"); await s.take(g, "cap3", focus=["#capResult .panel >> nth=0"], zoom=1.4)
    await g.evaluate("()=>document.querySelectorAll('*').forEach(e=>e.scrollTop=0)"); await g.click(ssd); await g.click(tab("bench")); await calm(); await s.take(g, "ben1", focus=[tab("bench"), "#benchStart"], tap=[tab("bench"), "#benchStart"], zoom=1.4); await g.click("#benchStart"); await g.wait_for_selector("#benchResult .grid"); await calm(); await s.take(g, "ben2", focus=["#benchResult .grid"], zoom=1.4)
    await g.click(tab("surface")); await calm(); await s.take(g, "sur1", focus=[tab("surface"), "#surfStart"], tap=[tab("surface"), "#surfStart"], zoom=1.4); await g.click("#surfStart"); await g.wait_for_selector("#surfResult .verdict", state="attached"); await calm(); await s.take(g, "sur2", focus=["#surfMap", "#surfLegend"], zoom=1.3)
    await g.click(tab("report")); await calm(); await s.take(g, "rep1", focus=[tab("report"), "#repHtml"], tap=[tab("report"), "#repHtml"], zoom=1.4); await cx.close()
main("disk-tools", run)
