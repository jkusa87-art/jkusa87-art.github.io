#!/usr/bin/env python3
"""Ekrany „Nagrywanie ekranu”. Użycie: python3 pomoc/zrodla/ekrany/recorder.py <repozytorium Screen-Recorder-by-Paker> [pl,en…]  (najpierw ./sync.sh)
Interfejs jest prawdziwy; wymyślone są nagrywany pulpit, osoba w kamerce, pliki i odczytany tekst. Mały pasek jest w programie osobnym oknem, tu leży na tym pulpicie."""
import base64, pathlib, subprocess, sys, tempfile
from aparat import main, app, calm
R = pathlib.Path(sys.argv[1]).resolve(); APP = R / "desktop" / "app"
# pulpit z oknem wykresu, bez napisów; t zmienia słupki
PAINT = r"""window.__paint=(g,w,h,t)=>{const k=w/1280,r=(x,y,a,b,c,q)=>{g.fillStyle=c;g.beginPath();g.roundRect(x*k,y*k,a*k,b*k,(q||0)*k);g.fill()};const G=g.createLinearGradient(0,0,w,h);G.addColorStop(0,'#3a6fd8');G.addColorStop(1,'#7b4fc4');g.fillStyle=G;g.fillRect(0,0,w,h);
r(150,80,860,520,'#fff',14);r(150,80,860,44,'#e9eef7',14);['#f0586b','#f5b53d','#34c98b'].forEach((c,i)=>r(172+i*26,94,16,16,c,8));r(190,160,300,24,'#1d2639',6);r(190,200,220,14,'#b9c4d8',6);
for(let i=0;i<9;i++){const v=90+70*Math.sin(i*.8+t)+i*14;r(200+i*86,560-v,54,v,i%3===1?'#f08a2c':'#3b9eff',6)}const B=h/k;r(0,B-44,1280,44,'#141a28');for(let i=0;i<6;i++)r(510+i*44,B-36,28,28,['#3b9eff','#f08a2c','#34c98b','#f0586b','#a678ff','#f5b53d'][i],8)};
window.__face=(g,w,h)=>{g.fillStyle='#dfe8f5';g.fillRect(0,0,w,h);const c=w/2,k=h/720;g.fillStyle='#2f6fd0';g.beginPath();g.ellipse(c,760*k,270*k,250*k,0,0,7);g.fill();g.fillStyle='#4a2f22';g.beginPath();g.arc(c,300*k,170*k,0,7);g.fill();g.fillStyle='#f1c7a5';g.beginPath();g.ellipse(c,340*k,135*k,165*k,0,0,7);g.fill();g.fillStyle='#222';[-50,50].forEach(d=>{g.beginPath();g.arc(c+d*k,320*k,13*k,0,7);g.fill()});g.strokeStyle='#a0503a';g.lineWidth=9*k;g.beginPath();g.arc(c,375*k,58*k,.35,2.8);g.stroke()};"""
STUB = r"""(()=>{const pic=(f,w,h,t)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h,t);return c},png=async c=>(await new Promise(r=>c.toBlob(r,'image/png'))).arrayBuffer();
const live=(f,w,h,a)=>{const c=pic(f,w,h,0);const g=c.getContext('2d');let t=0;setInterval(()=>f(g,w,h,t+=.04),80);const s=c.captureStream(15);if(a)tone().getAudioTracks().forEach(x=>s.addTrack(x));return s};
const tone=()=>{const a=new AudioContext(),o=a.createOscillator(),v=a.createGain(),d=a.createMediaStreamDestination();v.gain.value=.4;o.connect(v);v.connect(d);o.start();return d.stream};
const M=navigator.mediaDevices;M.getDisplayMedia=async()=>live(__paint,1280,720,true);M.getUserMedia=async c=>c.video?live(__face,1280,720):tone();M.enumerateDevices=async()=>[];
const u=Uint8Array.from(atob('%REC%'),x=>x.charCodeAt(0)),REC=URL.createObjectURL(new Blob([u],{type:'video/webm'}));
const T=s=>window.PakerI18n.translator('%L%')(s),at=(d,h,m)=>+new Date(2026,11,d,h,m),L=()=>[[T('Nagranie')+' 2026-12-19 18.20.mp4',48.6,at(19,18,20)],[T('Nagranie')+' 2026-12-18 09.05.mp4',21.3,at(18,9,5)],[T('Dźwięk')+' 2026-12-16 12.40.m4a',3.4,at(16,12,40)]].map(([name,s,mtime])=>({name,path:'C:\\Paker\\'+name,size:s*1048576,mtime}));
window.__text=()=>T('Program sam zacznie nagrywać o wybranej godzinie z obecnymi ustawieniami. Zostaw program włączony.');
const cut=async()=>{const c=document.createElement('canvas');c.width=600;c.height=200;return png(c)};
const I={version:()=>'1.1.16',platform:()=>'win32',folder:()=>'C:\\Paker\\'+T('Nagrania'),sources:async()=>[{id:'s1',kind:'screen',name:'1',display:{id:'1',w:1280,h:720,primary:true}}],displays:async()=>[],list:async()=>L(),mediaUrl:()=>REC,recOpen:async()=>1,recWrite:async()=>1e6,recClose:async()=>null,capture:async()=>png(pic(__paint,1280,720,1)),grabRegion:cut,copyText:async()=>true,copyImage:async()=>true};
window.paker=new Proxy(I,{get:(o,k)=>k in o?o[k]:k==='titleBar'||k==='then'?undefined:()=>undefined});})();"""
def rec():
    """Krótki film z tego samego pulpitu, żeby odtwarzacz i miniatury miały prawdziwy obraz."""
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p, tempfile.TemporaryDirectory() as d:
        b = p.chromium.launch(); g = b.new_page(viewport=dict(width=640, height=360)); g.set_content("<body style='margin:0'><canvas width=640 height=360></canvas>"); g.evaluate("()=>{" + PAINT + "}")
        for i in range(24): g.evaluate("t=>__paint(document.querySelector('canvas').getContext('2d'),640,360,t)", i * .1); g.screenshot(path=f"{d}/{i:03}.png")
        b.close(); subprocess.run(["ffmpeg", "-v", "error", "-stream_loop", "4", "-framerate", "4", "-i", f"{d}/%03d.png", "-c:v", "libvpx", "-g", "4", "-b:v", "200k", f"{d}/a.webm"], check=True); return pathlib.Path(d, "a.webm").read_bytes()
TESS = b"window.Tesseract={createWorker:async()=>({recognize:async()=>({data:{text:window.__text(),lines:[]}}),terminate(){}})};"
edit = lambda n, d: TESS if n == "lib/tess/tesseract.min.js" else d
def stub(): return PAINT + STUB.replace("%REC%", base64.b64encode(REC).decode())
if __name__ == "__main__": REC = rec()
async def run(b, lang, s):
    async def start(**S):
        import json
        g = await app(b, lang, APP, f"localStorage.setItem('paker-rec-set',JSON.stringify({json.dumps(dict(S, countdown=0))}));localStorage.setItem('paker-rec-shotTool','\"arrow\"');" + stub(), edit=edit); await g.wait_for_selector(".rc"); await calm(g, 1500); return g
    g = await start(); m = lambda k: f".modes [data-m={k}]"; tab = lambda k: f"#tabs [data-tab={k}]"
    await s.take(g, "nag1", focus=[m("screen"), m("region")], tap=[m("screen")], zoom=1.6); await g.click(m("screen")); await g.wait_for_selector("#pvSrc:not([hidden])"); await g.click("#oMic"); await calm(g, 700)
    await s.take(g, "nag2", focus=[tab("audio"), "#oMicVol"], tap=["#oSys", "#oMic"], zoom=1.5); await s.take(g, "nag3", focus=["#bRec"], tap=["#bRec"], zoom=1.6); await g.click("#bRec"); await g.wait_for_selector("#rbStop"); await g.wait_for_timeout(2300)
    await g.evaluate("()=>{const c=document.createElement('canvas');c.width=1650;c.height=1080;__paint(c.getContext('2d'),1650,1080,1);const i=document.createElement('style');i.textContent=`html.compact,html.compact body{background:url(${c.toDataURL()}) 0 0/100% 100%!important}html.compact #app{background:none!important}html.compact #recbar{position:fixed!important;left:auto!important;bottom:auto!important;right:60px!important;top:40px!important;width:max-content!important;height:34px!important;border-radius:8px;box-shadow:0 6px 24px #0008}`;document.head.append(i)}")
    await g.wait_for_timeout(200); await s.take(g, "nag3b", focus=["#recbar"], tap=["#rbStop"], zoom=2.0); await g.context.close()
    g = await start(); r = ".rc >> nth=0"; await s.take(g, "prz1", focus=[r, ".rc >> nth=2"], tap=[r], zoom=1.5); await g.click(r); await g.wait_for_selector("#plTrim"); await g.evaluate("()=>new Promise(r=>{const v=document.querySelector('video.player'),f=()=>{v.pause();v.currentTime=3;v.onseeked=()=>r()};v.readyState>1?f():v.onloadeddata=f;setTimeout(r,3000)})"); await calm(g, 300)
    await s.take(g, "prz2", focus=["#plTrim", "#plGif"], tap=["#plTrim"], zoom=1.6); await s.take(g, "prz3", focus=["#plTrim", "#plGif"], tap=["#plGif"], zoom=1.6)
    await g.click("#plTrim"); await g.wait_for_selector("#tGo"); await g.wait_for_function("()=>document.querySelector('#tE').value"); await g.fill("#tS", "00:03"); await g.fill("#tE", "00:12"); await g.wait_for_function("()=>{const v=document.querySelector('video.player');return v.readyState>=4&&!v.seeking}"); await calm(g, 1200); await s.take(g, "prz2b", focus=["#tS", "#tE", "#tGo"], tap=["#tGo"], zoom=1.5); await g.click("#dlg .x")
    await g.click(r); await g.click("#plGif"); await g.wait_for_selector("#gGo"); await g.wait_for_function("()=>{const v=document.querySelector('video.player');return v.readyState>=4&&!v.seeking}"); await calm(g, 1200); await s.take(g, "prz3b", focus=["#gS", "#gGo"], tap=["#gGo"], zoom=1.4); await g.context.close()
    g = await start(); await g.click(m("screen")); await g.wait_for_selector("#pvSrc:not([hidden])"); await calm(g, 500); await s.take(g, "kam1", focus=[tab("camera"), tab("audio")], tap=[tab("camera")], zoom=1.7); await g.click(tab("camera")); await g.click("#oCam"); await g.wait_for_selector("#pvc:not([hidden])"); await calm(g, 700)
    await s.take(g, "kam1b", focus=["#oCam", "#pvc"], tap=["#oCam"], zoom=1.3); await s.take(g, "kam2", focus=["#oShape", "#oPos"], tap=["#oPos [data-v=br]"], zoom=1.6); await g.context.close()
    g = await start(); await s.take(g, "zrz1", focus=["#bShot"], tap=["#bShot"], zoom=1.9); await g.click("#bShot"); await g.wait_for_selector("#shv"); await calm(g, 400); v = await g.locator("#shv").bounding_box(); X = lambda x, y: (v["x"] + v["width"] * x, v["y"] + v["height"] * y)
    async def drag(k, a, c): await g.click(f"#dlg [data-k={k}]"); await g.mouse.move(*X(*a)); await g.mouse.down(); await g.mouse.move(*X(*c), steps=4); await g.mouse.up()
    await drag("arrow", (.86, .22), (.70, .36)); await drag("blur", (.14, .20), (.40, .31)); await calm(g, 300); await s.take(g, "zrz1b", focus=[".shbar"], tap=["#dlg [data-k=arrow]", "#dlg [data-k=blur]"], zoom=1.3); await g.click("#shx")
    await s.take(g, "zrz2", focus=["#bText"], tap=["#bText"], zoom=1.9); await g.click("#bText"); await g.wait_for_function("()=>{const t=document.querySelector('#tt');return t&&t.value}"); await calm(g, 300); await s.take(g, "zrz2b", focus=["#tt", "#tc"], tap=["#tc"], zoom=1.4); await g.click("#dlg .x")
    await s.take(g, "har1", focus=["#bSched"], tap=["#bSched"], zoom=1.9); await g.click("#bSched"); await g.fill("#scAt", "2030-01-15T20:00"); await g.fill("#scDur", "90"); await calm(g, 200); await s.take(g, "har1b", focus=["#scAt", "#scOn"], tap=["#scOn"], zoom=1.6); await g.click("#scOn"); await calm(g, 300); await s.take(g, "har2", focus=["#status svg", "#status svg + span"], zoom=1.7)
    await g.click(tab("quality")); await g.select_option("#oRes", "720"); await g.select_option("#oQ", "2"); await calm(g, 300); await s.take(g, "jak1", focus=[tab("quality"), "#oRes", "#oQ"], tap=["#oRes", "#oQ"], zoom=1.6); await g.click(tab("options")); await calm(g, 300); await s.take(g, "jak2", focus=[tab("options"), "#oFolder", "#oCount"], tap=["#oFolder"], zoom=1.5); await g.context.close()
main("recorder", run)
