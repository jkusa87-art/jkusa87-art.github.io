#!/usr/bin/env python3
"""Ekrany „Speedtest”. Użycie: python3 pomoc/zrodla/ekrany/speedtest.py <repozytorium Speedtest-by-Paker> [pl,en…]  (najpierw ./sync.sh)
Interfejs jest prawdziwy, przykładowe są tylko wyniki pomiarów i adresy (zakresy przeznaczone do dokumentacji)."""
import pathlib, sys
from aparat import main, app, calm
APP = pathlib.Path(sys.argv[1]).resolve() / "desktop" / "app"
STUB = r"""localStorage.setItem('paker-speedtest-lang','"%L%"');
localStorage.setItem('paker-speedtest-hist',JSON.stringify([[287,41.2,11,1.4],[301,40.8,10.6,1.1],[94.3,38.9,14.2,3.8],[296,41,11.3,1.6]].map(([down,up,lat,jit],i)=>({t:Date.UTC(2026,11,20-3*i,17,12+i),down,up,lat,jit,server:'FRA · Frankfurt, DE'}))));
let on=()=>{};window.paker={onNet(f){on=f},netCancel(){},saveAs:async()=>true,site:async()=>null,net:async(k)=>{const l=[12,11,12,13].map((t,i)=>`64 bytes from 1.1.1.1: icmp_seq=${i+1} ttl=57 time=${t}.${i+2} ms`);l.forEach(x=>on(x));return{out:l.join('\n'),count:4}}};"""
FAKE = r"""
;(()=>{const S=window.PakerSpeed,m={ip:'203.0.113.24',colo:'FRA',city:'Frankfurt',country:'DE',asn:'64500'},w=t=>new Promise(r=>setTimeout(r,t));
S.latency=async()=>{await w(60);return{ms:11.2,jitter:1.3,meta:m}};
const run=async(o,top)=>{for(let i=1;i<=30;i++){o.onProgress({t:i*260,mbps:top*(1-Math.exp(-i/4))*(1+.03*Math.sin(i*1.7))});await w(8)}o.onProgress({t:8000,mbps:top});return{mbps:top}};
S.download=o=>run(o,298);S.upload=o=>run(o,41.3);
S.lookupIp=async ip=>({ip,host:'host24.example.net',asn:'64500',net:'203.0.113.0/24',country:'DE',since:'2015-04-14',owner:'Example Internet'});
S.lookupHost=async n=>({name:n,ips:['198.51.100.7'],mx:['mail.example.com'],ns:['ns1.example.net','ns2.example.net'],owner:{asn:'64501',net:'198.51.100.0/24',country:'US',owner:'Example Hosting'}});
S.dohQuery=async(r)=>({ms:r==='google'?24.1:13.8,status:0,answers:[{type:1,ttl:300,data:'198.51.100.7'}]})})();"""
async def run(b, lang, s):
    g = await app(b, lang, APP, STUB, edit=lambda n, d: d + FAKE.encode() if n == "core.js" else d); await g.wait_for_selector("#tStart"); await calm(g, 700)
    await s.take(g, "spd1", focus=["#tStart", "#tDur"], tap=["#tStart"], zoom=1.6); await g.click("#tStart"); await g.wait_for_function("()=>!document.querySelector('#tStart').hidden", timeout=20000); await calm(g, 500); await s.take(g, "spd2", focus=[".dialbox"], zoom=1.5); await s.take(g, "spd2b", focus=[".gauges"], zoom=1.6)
    await s.take(g, "ip1", focus=["#tabIp"], tap=["#tabIp"], zoom=1.7); await g.click("#tabIp"); await calm(g); await s.take(g, "ip1b", focus=["#iMine", "#iMe"], tap=["#iMine"], zoom=1.6); await g.click("#iMine"); await g.wait_for_selector("#iMe .facts"); await calm(g); await s.take(g, "ip2", focus=["#iMe"], zoom=1.6)
    await g.fill("#iQ", "example.com"); await calm(g); await s.take(g, "ip3", focus=["#iForm"], tap=["#iGo"], zoom=1.6); await g.click("#iGo"); await g.wait_for_selector("#iOut .facts"); await calm(g); await s.take(g, "ip3b", focus=["#iOut"], zoom=1.5)
    await s.take(g, "his1", focus=["#tabHist"], tap=["#tabHist"], zoom=1.7); await g.click("#tabHist"); await calm(g); await s.take(g, "his1b", focus=["#hSum", "#hList"], zoom=1.2); await s.take(g, "his2", focus=["#hCsv"], tap=["#hCsv"], zoom=1.8)
    await g.click("#tabPing"); await calm(g); await s.take(g, "png1", focus=["#tabPing", "#nHost", "#nPing"], tap=["#nPing"], zoom=1.5); await g.click("#nPing"); await g.wait_for_selector("#nStats .stat"); await calm(g); await s.take(g, "png1b", focus=["#sysCard"], zoom=1.5)
    await g.click("#tabDns"); await calm(g); await s.take(g, "dns1", focus=["#dName", "#dGo"], tap=["#dGo"], zoom=1.6); await g.click("#dGo"); await g.wait_for_selector("#dOut .dres"); await calm(g); await s.take(g, "dns1b", focus=["#dOut"], zoom=1.5); await g.context.close()
main("speedtest", run)
