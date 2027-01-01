#!/usr/bin/env python3
"""Ekrany „Cała Twoja Muzyka”. Użycie: python3 pomoc/zrodla/ekrany/music.py <repozytorium Music-by-Paker> [pl,en…]
Interfejs jest prawdziwy; utwory i wykonawcy są wymyśleni, a dźwięku nie ma."""
import json, pathlib, sys
from aparat import main, app, calm
APP = pathlib.Path(sys.argv[1]).resolve() / "shared"
STUB = r"""localStorage.setItem('mu-start','"mine"');localStorage.setItem('mu-lists','[]');
(()=>{const A=[['Harbour Lights','North Pier',['Low Tide','Lanterns','Salt and Rope','First Ferry']],['Paper Kites','Ella Moss',['Cloud Nine','Kite String','Open Window']],['Night Bus','The Late Shift',['Last Stop','Neon Rain','City Asleep','Window Seat']],['Garden Songs','Ivy Lane',['Sundial','Green Gate','Bees']]];
const tracks=[];A.forEach(([album,artist,l],a)=>l.forEach((title,i)=>tracks.push({id:(a*16+i).toString(16).padStart(16,'0'),title,artist,album,aartist:artist,no:i+1,disc:1,dur:171+37*((a*3+i*5)%7)})));
const lib={folders:[],tracks:[],scanning:false},on={};const mk=()=>{const au=new EventTarget();return Object.assign(au,{paused:true,currentTime:0,duration:NaN,volume:.8,preload:'',src:'',play(){au.paused=false;au.duration=208;au.currentTime=74;for(const e of['playing','play','durationchange','timeupdate'])au.dispatchEvent(new Event(e));return Promise.resolve()},pause(){au.paused=true;au.dispatchEvent(new Event('pause'))},load(){},setAttribute(){},removeAttribute(){},getAttribute:()=>null})},au=mk();window.Audio=function(){return mk()};
const V=()=>({value:1,cancelScheduledValues(){},setTargetAtTime(){},setValueAtTime(){},setValueCurveAtTime(){},linearRampToValueAtTime(){}}),N=()=>new Proxy({connect:x=>x},{get:(o,k)=>k in o?o[k]:o[k]=V(),set:(o,k,v)=>(o[k]=v,true)});window.AudioContext=function(){return new Proxy({state:'running',currentTime:0,sampleRate:48000,destination:N(),resume(){}},{get:(o,k)=>k in o?o[k]:String(k).startsWith('create')?N:undefined})};
const P={audio:au,setLang(){},info:async()=>({version:'1.0',services:Object.fromEntries('ytmusic spotify tidal deezer soundcloud apple amazon qobuz bandcamp'.split(' ').map(k=>[k,'app'])),icons:{},adblock:true,hasTray:true,tray:false}),lib:async()=>lib,
addFolder:async()=>{lib.folders=['D:\\Music'];lib.tracks=tracks;setTimeout(()=>on.lib(lib),50);return false},openService:async id=>{setTimeout(()=>on.svc({id,back:true}),50);return 'app'},svcPlace(){},svcNav(){},playing(){},mini(){},lyrics:async()=>null,setTray(){},setAdblock(){},on(n,f){on[n]=f}};
window.paker=new Proxy(P,{get:(o,k)=>k in o?o[k]:['remote','kind','icon','iconAlt','coverUrl','trackUrl','prepare','remembers','svcFocus'].includes(k)?undefined:async()=>null})})();"""
SONGS = [("Paper Boats", "Mila Hart"), ("Slow Morning", "Fern & Fable"), ("Rooftop Radio", "Kite Parade"), ("Blue Hour", "Nadia Vale"), ("Second Spring", "The Quiet Park"), ("Golden Mile", "Otto Reed"), ("Little Storms", "Juniper Lake"), ("After the Rain", "Low Valley"), ("Moonlit Tram", "Sora Lind"), ("Warm Static", "Tape Garden"), ("Far Away Fields", "Hollow Oak"), ("Summer Letters", "Ada Winter")]
SHOWS = [("Coffee and Maps", "Lena Brook"), ("The Curious Garden", "Tom Alder"), ("Night Train Stories", "Ruth Calder"), ("Small Town Science", "Bridge Street Studio"), ("Kitchen Table History", "Owen Marsh"), ("Slow Travel Diary", "Iris Vane"), ("Everyday Inventions", "Paper Lamp Audio"), ("Voices of the Coast", "Nell Harbor"), ("Ten Quiet Minutes", "Juno Reeve")]
EPISODES = ["The lighthouse keeper", "A map without names", "What the river remembers", "Letters from the north", "The last bakery in town", "Why we collect things"]
def net(u):
    """Udawana odpowiedź Audius i katalogu podcastów: wymyślone utwory, podcasty i wykonawcy."""
    if u.startswith("https://pakersoft.com/podcasty/"):
        d = [dict(id=100 + i, t=t, a=a, c="", w="https://podcast.example/", e=[dict(id=1000 + i * 10 + n, t=e, d=1798200000 - n * 604800, s=1500 + 190 * ((i + n * 2) % 7), u="https://podcast.example/a.mp3") for n, e in enumerate(EPISODES)]) for i, (t, a) in enumerate(SHOWS)]
        return dict(body=json.dumps(dict(v=1, p=d)), content_type="application/json", headers={"Access-Control-Allow-Origin": "*"})
    if u.startswith("https://api.audius.co/") and "/stream" not in u:
        d = [dict(id=f"song{i}", title=t, duration=158 + 23 * (i * 5 % 9), user=dict(name=a)) for i, (t, a) in enumerate(SONGS)]
        return dict(body=json.dumps(dict(data=d)), content_type="application/json", headers={"Access-Control-Allow-Origin": "*"})
async def run(b, lang, s):
    g = await app(b, lang, APP, STUB, net=net); await g.wait_for_selector("#tabs"); await calm(g, 900)
    tab = lambda k: f".tab[data-k={k}]"; a = lambda x: f"[data-a={x}]"
    await s.take(g, "own1", focus=["#grid .btn"], tap=["#grid .btn"], zoom=1.5); await g.click("#grid .btn"); await g.wait_for_selector(".st.trk"); await calm(g, 300); await s.take(g, "own2", focus=[tab("alb")], tap=[tab("alb")], zoom=1.7); await g.click(tab("alb")); await calm(g, 300); await s.take(g, "own2b", focus=["#grid .st >> nth=0", "#grid .st >> nth=1"], zoom=1.6)
    await g.click(tab("trk")); await calm(g, 300); t = "#grid .trk >> nth=1"; await s.take(g, "own3", focus=[t], tap=[t], zoom=1.6); await g.click(t); await calm(g, 300); await s.take(g, "own3b", focus=["#player .logo", "#player .now b"], zoom=1.7)
    t = "#grid .trk >> nth=2"; H, L = t + " >> [data-a=fav]", t + " >> [data-a=addl]"; await g.hover(t); await s.take(g, "lst1", focus=[t], tap=[H, L], zoom=1.7); await g.click(L); await g.wait_for_selector("#nln"); await g.fill("#nln", "Relax"); await calm(g); await s.take(g, "lst1b", focus=["#dlg .box"], tap=["#dlg .btn"], zoom=1.6); await g.click("#dlg .btn"); await calm(g, 300)
    await g.evaluate("()=>{document.querySelector('#toast').hidden=true}"); await s.take(g, "lst2", focus=[tab("lst")], tap=[tab("lst")], zoom=1.7); await g.click(tab("lst")); await calm(g, 300); await s.take(g, "lst2b", focus=["#grid .st"], tap=["#grid .st"], zoom=1.6)
    await g.click(tab("trk")); await calm(g, 300); p = "#player "; await s.take(g, "eq1", focus=[p + a("eq")], tap=[p + a("eq")], zoom=1.7); await g.click(p + a("eq")); await calm(g); await s.take(g, "eq1b", focus=["#dlg .box"], tap=["#dlg [data-a=pre] >> nth=1"], zoom=1.6); await g.click("#dlg [data-a=close]"); await calm(g)
    await s.take(g, "slp1", focus=[p + a("sleep")], tap=[p + a("sleep")], zoom=1.7); await g.click(p + a("sleep")); await calm(g); await s.take(g, "slp1b", focus=["#dlg .box"], tap=["#dlg [data-a=slp] >> nth=1"], zoom=1.6); await g.click("#dlg [data-a=close]"); await calm(g); await s.take(g, "min1", focus=[p + a("mini")], tap=[p + a("mini")], zoom=1.7)
    await s.take(g, "net1", focus=[tab("net")], tap=[tab("net")], zoom=1.7); await g.click(tab("net")); await g.wait_for_selector("#grid .trk"); await calm(g, 300); t = "#grid .trk >> nth=0"; await s.take(g, "net1b", focus=["#bar .search"], tap=["#bar .search"], zoom=1.5)
    await g.click(t); await calm(g, 300); await s.take(g, "net2", focus=[t], tap=[t + " >> [data-a=addl]", t + " >> [data-a=fav]"], zoom=1.6)
    await s.take(g, "pod1", focus=[tab("pod")], tap=[tab("pod")], zoom=1.7); await g.click(tab("pod")); await g.wait_for_selector("#grid [data-a=grp]"); await calm(g, 300); await s.take(g, "pod1b", focus=["#podl"], tap=["#podl"], zoom=1.6)
    t = "#grid .st >> nth=0"; await s.take(g, "pod2", focus=[t], tap=[t], zoom=1.6); await g.click(t); await g.wait_for_selector("#grid .trk"); await calm(g, 300); t = "#grid .trk >> nth=0"; await s.take(g, "pod2b", focus=[t], tap=[t], zoom=1.6); await g.click(t); await calm(g, 400); await s.take(g, "pod3", focus=["#player"], zoom=1.6)
    await g.click(tab("svc")); await calm(g, 400); c = ".sc[data-id=spotify]"; await s.take(g, "svc1", focus=[c, tab("svc")], tap=[c], zoom=1.6); await g.click(c); await calm(g, 500); await s.take(g, "svc2", focus=[".scn"], tap=[a("sback"), a("sout")], zoom=1.6); await g.context.close()
main("music", run)
