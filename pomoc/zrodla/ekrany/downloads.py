#!/usr/bin/env python3
"""Ekrany „Pobieranie i Torrent”. Użycie: python3 pomoc/zrodla/ekrany/downloads.py <repozytorium Downloads-by-Paker> [pl,en…]  (najpierw ./sync.sh)
Interfejs jest prawdziwy, przykładowe są tylko pliki, kanał i telefon."""
import json, pathlib, sys
from aparat import main
APP = pathlib.Path(sys.argv[1]).resolve() / "desktop" / "app"
TYPES = {".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png"}
STUB = r"""(()=>{localStorage.setItem('paker-lang','%L%');localStorage.setItem('paker-downloads-lang','"%L%"');localStorage.setItem('paker-theme','light');const G=1024**3,M=1024**2;
const it=(id,o)=>({id,url:'https://files.example/'+o.name,status:'downloading',got:0,size:0,speed:0,conns:1,added:id,...o});
const A=it(1,{name:'Holiday photos.zip',size:1.8*G,got:.7*G,speed:9.4*M,conns:8}),B=it(2,{name:'Printer manual.pdf',size:12*M,got:12*M,status:'done',scan:'ok'}),T=it(3,{name:'debian-13-amd64-netinst.iso',kind:'torrent',size:754*M,got:0,status:'choose',files:[{name:'debian/debian-13-amd64-netinst.iso',size:754*M},{name:'debian/SHA256SUMS.txt',size:2048}]});
const S=window.__s={items:[],opts:{canPower:true},phone:{on:false,addrs:[{name:'Wi-Fi',address:'192.168.0.10'}],devices:[]},feeds:[],A,B,T};
const F={id:1,title:'Travel Podcast',auto:false,words:'',items:['Lisbon in two days','Hiking with kids','Night trains'].map((t,i)=>({title:t,date:Date.UTC(2026,11,24-7*i),key:'k'+i,got:false}))};
const P={dlList:async()=>({items:S.items,opts:S.opts,dir:'D:\\Paker'}),dlAdd:async(u)=>{S.items=[B,A];return u.map(()=>({id:1}))},dlOpts:async(o)=>{Object.assign(S.opts,o)},phone:async(c,v)=>{if(c==='set')S.phone.on=v;if(c==='pair'){S.phone.waiting=true;return{url:'http://192.168.0.10:8787/#abc123'}}return S.phone},
feeds:async(c)=>{if(c==='add'){S.feeds=[F];return ''}if(c==='set'){F.auto=true}return S.feeds},progOpts:async(o)=>{Object.assign(S.opts,o)},stats:async()=>null,svcIcons:async()=>({}),onSvc(){},svcPlace(){},dlChoose:async()=>{T.status='downloading';T.got=212*M;T.speed=6.1*M;T.peers=48;T.up=310*1024;T.sent=20*M}};
window.paker=new Proxy(P,{get:(o,k)=>o[k]||(async()=>null)})})()"""
async def run(b, lang, s):
    cx = await b.new_context(viewport=dict(width=1100, height=720), device_scale_factor=1.5, locale=lang, color_scheme="light", timezone_id="Europe/Warsaw")
    async def serve(r):
        u = r.request.url
        if not u.startswith("https://app/"): return await r.abort()
        f = APP / (u[12:].split("?")[0] or "index.html")
        await (r.fulfill(body=f.read_bytes(), content_type=TYPES.get(f.suffix, "text/plain")) if f.is_file() else r.fulfill(status=404, body=""))
    await cx.route("**/*", serve); await cx.add_init_script(STUB.replace("%L%", lang))
    g = await cx.new_page(); await g.goto("https://app/"); await g.wait_for_selector("#bAdd"); await g.wait_for_timeout(700)
    async def calm(t=150): await g.evaluate("()=>{document.activeElement&&document.activeElement.blur();const t=document.querySelector('.toast');if(t)t.hidden=true}"); await g.wait_for_timeout(t)
    tab = lambda t: f".mtab[data-tab={t}]"
    await g.fill("#uUrls", "https://files.example/Holiday photos.zip".replace(" ", "%20")); await calm(); await s.take(g, "get1", focus=[".addbar"], tap=["#uUrls", "#bAdd"], zoom=1.5); await g.click("#bAdd"); await g.wait_for_selector(".dl"); await calm(1200); await s.take(g, "get1b", focus=["#dlist"], zoom=1.4)
    await s.take(g, "slow1", focus=["#bSlow", "#aftBox"], tap=["#bSlow", "#aft"], zoom=1.6)
    await s.take(g, "tor1", focus=[".addbar"], tap=["#bTor"], zoom=1.6); await g.evaluate("()=>{const s=window.__s;s.items=[s.T,s.B]}"); await g.wait_for_selector("#dlg .files", timeout=15000); await calm(); await s.take(g, "tor1b", focus=["#dlg .box"], tap=["#dlg [data-x=ok]"], zoom=1.6); await g.click("#dlg [data-x=ok]"); await calm(1500); await s.take(g, "tor2", focus=["#dlist .dl >> nth=0"], zoom=1.5)
    await g.evaluate("()=>{const T=window.__s.T;T.status='done';T.got=T.size;T.seeding=true;T.sent=T.size*.4}"); await g.wait_for_selector("[data-a=unseed]", timeout=15000); await calm(); await s.take(g, "tor2b", focus=["#dlist .dl >> nth=0"], tap=["[data-a=unseed]"], zoom=1.5)
    await s.take(g, "svc1", focus=[tab("svc")], tap=[tab("svc")], zoom=1.6); await g.click(tab("svc")); await calm(); await s.take(g, "svc1b", focus=[".tiles"], tap=[".tile >> nth=0"], zoom=1.4)
    await s.take(g, "tel1", focus=[tab("tel")], tap=[tab("tel")], zoom=1.6); await g.click(tab("tel")); await g.wait_for_timeout(300); await g.check("#telOn"); await g.wait_for_timeout(300); await calm(); await s.take(g, "tel1b", focus=["#telOn", "#telNew"], tap=["label:has(#telOn)", "#telNew"], zoom=1.6); await g.click("#telNew"); await g.wait_for_selector("#telQr svg"); await calm(); await s.take(g, "tel2", focus=["#telQr", "#telTip"], zoom=1.6)
    await g.click(tab("rss")); await g.fill("#rssUrl", "https://podcast.example/rss"); await calm(); await s.take(g, "rss1", focus=["#rssForm"], tap=["#rssUrl", "#rssForm .pri"], zoom=1.5); await g.click("#rssForm .pri"); await g.wait_for_selector(".feed"); await calm(400); await s.take(g, "rss1b", focus=[".feed"], tap=["label:has([data-r=auto])", ".feed .fi .btn"], zoom=1.4); await cx.close()
main("downloads", run)
