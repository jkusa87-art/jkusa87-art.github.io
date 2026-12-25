#!/usr/bin/env python3
"""Ekrany „Cleaner Pro”. Użycie: python3 pomoc/zrodla/ekrany/cleaner-pro.py <repozytorium Cleaner-Pro-by-Paker> [pl,en…]
Interfejs, kategorie i ustawienia są prawdziwe, przykładowe są tylko programy, rozmiary i klucz (same cyfry kolejne). Nic nie jest usuwane."""
import json, pathlib, re, sys
from aparat import main
REPO = pathlib.Path(sys.argv[1]).resolve(); APP = REPO / "renderer"
TYPES = {".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".webp": "image/webp"}
def rows(f):
    out = []
    for m in re.finditer(r"\{ id: '([^']+)', group: '([^']+)', name: '([^']+)', desc: '((?:[^'\\]|\\.)*)'(.*)", (REPO / "src/lib" / f).read_text("utf-8")):
        out.append(dict(id=m[1], group=m[2], name=m[3], desc=m[4].replace("\\\\", "\\"), **{"def": "def: true" in m[5], "admin": "admin: true" in m[5], "applied": False}))
    return out
D = dict(cats=rows("cleaner.js"), tweaks=rows("privacy.js")); assert len(D["cats"]) > 15 and len(D["tweaks"]) > 15
STUB = r"""(()=>{localStorage.setItem('paker-lang','%L%');localStorage.setItem('paker-theme','light');const D=%D%,G=1024**3,M=1024**2,S=window.__s={bl:false};
const size={'temp-user':1.9*G,'temp-win':410*M,recycle:3.2*G,thumbs:96*M,wu:2.4*G,do:380*M,dumps:120*M,'br-cache':1.6*G,'ff-cache':210*M};
const progs=[['a','Photo Album','Album Soft','4.2',340e3,'ok',1],['b','Old Scanner Tools','Scan Co.','2.0',820e3,'old',612],['c','Notes Plus','Notes Lab','7.1',95e3,'ok',0],['d','Music Box','MB Audio','3.4',410e3,'stale',148],['e','Video Converter 2019','VC Media','1.8',1.3e6,'old',940]].map(([key,name,publisher,version,sizeKB,status,days])=>({key,name,publisher,version,date:'',sizeKB,hasQuiet:false,x:{status,days}}));
const st=(id,name,publisher,enabled)=>({id,name,publisher,enabled,command:'C:\\Program Files\\'+name+'\\start.exe',source:'reg'}),start=[st('1','Music Box','MB Audio',true),st('2','Photo Album','Album Soft',true),st('3','Old Scanner Tools','Scan Co.',true),st('4','Notes Plus','Notes Lab',false)];
const svc=[['s1','Old Scanner Service','Scan Co.'],['s2','VC Media Update','VC Media']].map(([id,name,p])=>({...st(id,name,p,true),source:'svc',running:true}));
const reg=[['1','HKCU\\Software\\Old Scanner Tools','Nieaktualny wpis MUI Cache'],['2','HKLM\\Software\\VC Media\\Path','Nieaktualny wpis MUI Cache']].map(([id,key,label])=>({id,key,label,detail:key.split('\\')[2]}));
const R={'sys:info':()=>({version:'%V%',host:'DOM-PC',os:'Windows 11',admin:true,ramTotal:16*G,ramFree:9.1*G,diskTotal:476*G,diskFree:61*G}),'clean:categories':()=>D.cats,'clean:scan':(ids)=>ids.map(id=>({id,bytes:Math.round(size[id]||0),count:0})),'clean:run':(ids)=>ids.map(id=>({id,freed:Math.round(size[id]||0),skipped:0})),
'reg:scan':()=>reg,'reg:backups':()=>[{id:'1',created:'2026-12-20T18:05:00',count:14}],'reg:fix':()=>({fixed:2,failed:0,backup:''}),'startup:list':()=>start,'startup:part':(p)=>p==='services'?svc:[],'startup:icons':()=>({}),'startup:publishers':(l)=>Object.fromEntries(l.map(x=>[x.id,start.find(s=>s.id===x.id)?.publisher])),'startup:toggle':()=>true,
'prog:list':()=>progs,'prog:extras':()=>Object.fromEntries(progs.map(p=>[p.key,p.x])),'upd:list':()=>({items:[{id:'NotesLab.NotesPlus',name:'Notes Plus',version:'7.1',available:'7.3'},{id:'AlbumSoft.PhotoAlbum',name:'Photo Album',version:'4.2',available:'5.0'}]}),
'ads:status':()=>({hosts:{active:false,count:0},ext:[]}),'tweaks:list':()=>D.tweaks,'tweaks:apply':()=>true,'bl:status':()=>({ok:true,items:S.bl?[{drive:'C:',system:true,state:'on'},{drive:'D:',system:false,state:'off'}]:[]}),'bl:keys':()=>[{id:'01234567-89AB-CDEF-0123-456789ABCDEF',key:'111111-222222-333333-444444-555555-666666-777777-888888'}],
'confirm':()=>true,'senior:hardware':()=>({cpu:'Intel Celeron N4020',ram:4*G,kind:'SSD',disk:238*G,advice:['ram'],safety:['av-ok','upd-ok'],av:'Windows Defender',updated:'2026-12-10'}),'senior:status':()=>S.senior||null,
'senior:plan':()=>({oneDriveLinked:false,items:[['Wygląd','Animacje okien i przezroczystość'],['Ochrona','Lżejsze skanowanie Defendera'],['Usługi','Usługi Xbox'],['Usługi','Usługa map'],['Autostart','Microsoft Teams'],['Aplikacje Windows','Wiadomości (Bing)'],['Aplikacje Windows','Pogoda (Bing)'],['Aplikacje Windows','Clipchamp'],['Aplikacje Windows','Teams (osobisty)'],...D.tweaks.filter(t=>['tips','suggest-start','telemetry','copilot'].includes(t.id)).map(t=>['Ustawienia Windows',t.name,t.desc])].map(([group,label,desc],i)=>({id:'p'+i,group,label,desc:desc||''}))}),
'senior:begin':()=>({restorePoint:true}),'senior:step':()=>{S.senior={before:{ram:2.9*G,procs:158,svcs:99,autostart:7,bootMs:82e3},after:null};return true},'senior:measure':()=>({before:S.senior.before,after:{ram:2.6*G,procs:139,svcs:90,autostart:4,bootMs:69e3}}),
'hw:info':()=>({ramUsed:43,diskFree:61*G,advice:[],mem:{total:16*G,modules:[{size:8*G,form:'SO-DIMM',type:'DDR4',speed:3200},{size:8*G,form:'SO-DIMM',type:'DDR4',speed:3200}],slots:2,max:32*G},disks:[{name:'SSD NVMe 512 GB',size:512e9,kind:'SSD NVMe',system:true}]})};
window.api={call:async(c,a)=>(R[c]?R[c](a):null)}})();"""
async def run(b, lang, s):
    ver = json.loads((REPO / "package.json").read_text())["version"]
    cx = await b.new_context(viewport=dict(width=1100, height=720), device_scale_factor=1.5, locale=lang, timezone_id="Europe/Warsaw", color_scheme="light", bypass_csp=True)
    async def serve(r):
        u = r.request.url
        if not u.startswith("https://app/"): return await r.abort()
        f = APP / (u[12:].split("?")[0] or "index.html")
        await (r.fulfill(body=f.read_bytes(), content_type=TYPES.get(f.suffix, "text/plain")) if f.is_file() else r.fulfill(status=404, body=""))
    await cx.route("**/*", serve); await cx.add_init_script(STUB.replace("%L%", lang).replace("%D%", json.dumps(D)).replace("%V%", ver))
    g = await cx.new_page(); await g.goto("https://app/"); await g.wait_for_selector("#view .btn.pri"); await g.add_style_tag(content="#mascot{visibility:hidden!important}"); await g.wait_for_timeout(500)
    nav = lambda i: f"#nav [data-id={i}]"; view = lambda q: "#view " + q
    left = set()
    async def calm():
        await g.evaluate("()=>{document.activeElement&&document.activeElement.blur()}"); await g.wait_for_timeout(120)
        if lang != "pl": left.update(await g.evaluate("()=>{const o=[],w=document.createTreeWalker(document.body,4);while(w.nextNode()){const t=w.currentNode.nodeValue.trim(),p=w.currentNode.parentNode;if(/[ąćęłńóśźż]/i.test(t)&&!/SCRIPT|STYLE|OPTION/.test(p.nodeName))o.push(t)}return o}"))
    async def go(i): await g.click(nav(i)); await g.wait_for_timeout(250); await calm()
    async def click(q): await g.locator(q).first.click(); await g.wait_for_timeout(200); await calm()
    btn = view(".btn"); T = lambda n, base="#view .btn": f"{base} >> nth={n}"
    # sprzątanie
    await calm(); await s.take(g, "home1", focus=[view(".cards"), view(".btn.pri")], tap=[view(".btn.pri")], zoom=1.6); await click(view(".btn.pri")); await s.take(g, "home1b", focus=[view(".cards >> nth=1"), T(1)], tap=[T(1)], zoom=1.6)
    await go("clean"); await click(T(0)); await s.take(g, "clean1", focus=[T(0), view(".list >> nth=0") + " >> .item >> nth=2"], tap=[T(0), view(".item >> nth=0")], zoom=1.5); await s.take(g, "clean2", focus=[T(0), view(".item >> nth=1")], tap=[T(1)], zoom=1.5); await click(T(1)); await s.take(g, "clean2b", focus=[view(".item >> nth=0"), view(".item >> nth=3")], zoom=1.5)
    # autostart
    await s.take(g, "start1", focus=[nav("startup")], tap=[nav("startup")], zoom=1.7); await go("startup"); await s.take(g, "start1b", focus=[view(".startlist")], tap=[view(".startlist .sw >> nth=0")], zoom=1.5); await s.take(g, "start2", focus=[view(".tabs")], tap=[view(".tabs button >> nth=2")], zoom=1.5); await click(view(".tabs button >> nth=2")); await s.take(g, "start2b", focus=[view(".tabs"), view(".startlist")], tap=[view(".startlist .sw >> nth=0")], zoom=1.5)
    # programy
    await go("programs"); await g.wait_for_selector(".use.warn"); await calm(); await s.take(g, "prog1", focus=[view("input"), T(0)], tap=[T(0)], zoom=1.6); await click(T(0)); await s.take(g, "prog1b", focus=[view(".list")], tap=[T(0, "#view .item .btn")], zoom=1.5)
    await go("updates"); await s.take(g, "upd1", focus=[T(0), T(1)], tap=[T(0)], zoom=1.6); await click(T(0)); await s.take(g, "upd1b", focus=[T(0), view(".list")], tap=[T(1)], zoom=1.5)
    # rejestr i cofanie
    await go("registry"); await s.take(g, "reg1", focus=[T(0), T(1)], tap=[T(0)], zoom=1.6); await click(T(0)); await s.take(g, "reg1b", focus=[T(0), view(".list >> nth=0")], tap=[T(1)], zoom=1.5); q = view(".list >> nth=-1") + " >> .btn"; await s.take(g, "reg2", focus=[view(".list >> nth=-1")], tap=[q], zoom=1.6)
    # reklamy i prywatność
    await go("ads"); await s.take(g, "ads1", focus=[view(".card >> nth=0")], tap=[view(".sw >> nth=0")], zoom=1.6); await go("privacy"); await s.take(g, "priv1", focus=[view("h1"), T(0)], tap=[T(0)], zoom=1.6); await s.take(g, "priv1b", focus=[view(".list >> nth=0")], tap=[view(".sw >> nth=0"), view(".sw >> nth=2")], zoom=1.5)
    # BitLocker
    await g.evaluate("()=>{window.__s.bl=true}"); await go("home"); await s.take(g, "bl1", focus=[view(".card")], tap=[view(".card .btn")], zoom=1.6); await go("disks"); await g.locator(".item.bl").first.scroll_into_view_if_needed(); await g.evaluate("()=>document.querySelector('main').scrollBy(0,120)"); await calm(); r = "#view .item.bl >> nth=0"
    await s.take(g, "bl1b", focus=[r], tap=[r + " >> .btn >> nth=0"], zoom=1.6); await click(r + " >> .btn >> nth=0"); await s.take(g, "bl2", focus=[r], tap=[r + " >> .btn >> nth=1"], zoom=1.6); await s.take(g, "bl3", focus=[r], tap=[r + " >> .btn >> nth=2"], zoom=1.6)
    # komputer dla seniora
    await go("home"); await s.take(g, "sen1", focus=[nav("senior")], tap=[nav("senior")], zoom=1.7); await go("senior"); U = view(".senior-uses label"); await s.take(g, "sen1b", focus=[view(".senior-uses")], tap=[f"{U} >> nth=2", f"{U} >> nth=3"], zoom=1.5); await click(f"{U} >> nth=3")
    await s.take(g, "sen2", focus=[view(".senior-uses"), view(".btn.pri")], tap=[view(".btn.pri")], zoom=1.6); await click(view(".btn.pri")); await click(view("summary >> nth=4")); await g.evaluate("()=>document.querySelector('main').scrollBy(0,330)"); await calm(); await s.take(g, "sen2b", focus=[view("details >> nth=4")], tap=[view("details[open] .item >> nth=1")], zoom=1.5)
    await g.evaluate("()=>document.querySelector('main').scrollTo(0,1e5)"); await calm(); await s.take(g, "sen3", focus=[view(".btn.pri")], tap=[view(".btn.pri")], zoom=1.6); await click(view(".btn.pri")); await g.wait_for_selector(view(".senior-table")); await go("home"); await go("senior")
    await s.take(g, "sen4", focus=[view(".senior-table"), view(".btn.pri")], tap=[view(".btn.pri")], zoom=1.5); await click(view(".btn.pri")); await s.take(g, "sen4b", focus=[view(".senior-table")], zoom=1.5); await s.take(g, "sen5", focus=[view(".btn.pri"), view(".btn.danger")], tap=[view(".btn.danger")], zoom=1.6)
    if "-t" in sys.argv: print(lang, "po polsku:", sorted(left))
    await cx.close()
main("cleaner-pro", run)
