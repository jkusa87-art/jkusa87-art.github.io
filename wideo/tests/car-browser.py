"""Ekran w samochodzie (szeroki i niski): film na cały ekran z przyciskami po dotknięciu, lista z prawej i małe okienko po wyjściu; bez skakania układu, gdy program chowa paski systemu."""
import http.server, threading, json, pathlib, os, sys, io
from PIL import Image
from functools import partial
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).resolve().parents[2]; SHOT=os.environ.get('SHOTS')
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT)))
threading.Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_port}/wideo/'
YT="""window.YT={Player:function(id,o){const d=document.getElementById(id),f=document.createElement('div');f.id=id;f.style.cssText='width:100%;height:100%;background:linear-gradient(135deg,#357,#a53)';f.innerHTML='<style>#fy *{position:absolute;color:#f0f;background:#f0f}</style><div id="fy" style="position:absolute;inset:0;pointer-events:none"><i style="left:22px;top:14px;width:44px;height:44px"></i><b style="left:76px;top:14px;font:700 19px Roboto">KAMANO - Tak Tak Tak (Oficjalny Teledysk)</b><u style="left:calc(50% - 98px);top:calc(50% - 22px);width:44px;height:44px"></u><u style="left:calc(50% - 32px);top:calc(50% - 32px);width:64px;height:64px"></u><u style="left:calc(50% + 54px);top:calc(50% - 22px);width:44px;height:44px"></u><s style="right:20px;bottom:24px;width:230px;height:44px"></s></div>';d.replaceWith(f);window.__players=(window.__players||0)+1;window.__pv=o.playerVars;window.__id=o.videoId;window.__gone=false;
for(const k of ['setVolume','mute','unMute','setPlaybackRate','setOption','loadModule'])this[k]=()=>{};let st=1,at=0;window.__end=()=>{st=0;o.events.onStateChange({data:0})};this.destroy=()=>{window.__gone=true};this.pauseVideo=()=>{st=2;o.events.onStateChange({data:2})};this.playVideo=()=>{st=1;o.events.onStateChange({data:1})};this.seekTo=(t)=>{at=t;window.__at=t};
this.getPlayerState=()=>st;this.getPlaybackRate=()=>1;this.getCurrentTime=()=>at;this.getDuration=()=>200;setTimeout(()=>{o.events.onReady({target:this});o.events.onStateChange({data:1})},30)}};window.onYouTubeIframeAPIReady&&window.onYouTubeIframeAPIReady();"""
def item(n):
    s={'title':f'Teledysk numer {n} (Official Video)','channelTitle':'Kanał próbny','channelId':'UC123','publishedAt':'2026-01-01T00:00:00Z','thumbnails':{}}
    return {'id':'abcdefghi%02d'%n,'snippet':s,'contentDetails':{'duration':'PT3M8S'},'statistics':{'viewCount':'564000'}}
# szerokość, wysokość z paskami, wysokość bez pasków, najkrótszy bok ekranu, czy ma być lista obok
CASES=[(1070,470,510,540,True),(1280,455,500,720,True),(960,480,528,540,True),(1024,560,600,600,True),(1280,600,648,720,True),(860,370,412,412,False),(1280,752,800,800,None),(1920,1000,1000,1080,None)]
bad=[]
with sync_playwright() as pw:
    browser=pw.chromium.launch(headless=True, **({"executable_path":os.environ["CHROMIUM_PATH"]} if os.environ.get("CHROMIUM_PATH") else {}))
    for w,low,high,short,side in CASES:
        ctx=browser.new_context(viewport={'width':w,'height':low},screen={'width':w,'height':short},is_mobile=True,has_touch=True); page=ctx.new_page(); log=[]
        def route(r):
            u=r.request.url
            if u.startswith(base):
                return r.fulfill(content_type='application/javascript',body='window.PAKER_VIDEO_CONFIG={API_KEY:"test-only",CLIENT_ID:""};') if '/config.js' in u else r.continue_()
            if 'youtube.com/iframe_api' in u: return r.fulfill(content_type='application/javascript',body=YT)
            if 'www.googleapis.com/youtube/v3/' in u: return r.fulfill(status=200,headers={'access-control-allow-origin':'*'},json={'items':[item(n) for n in range(1,25)]})
            return r.abort()
        page.route('**/*',route)
        page.add_init_script("for(const [k,v] of [['width',%d],['height',%d]])Object.defineProperty(screen,k,{get:()=>v});"%(w,short)); page.add_init_script("localStorage.setItem('paker-lang','pl');localStorage.setItem('paker-video-welcomed','true');window.__imm=[];window.PakerAndroid={isTv:()=>false,immersive:(on)=>{window.__imm.push(!!on);},enterPip(){},setWatching(){},openUrl(){},openInBrave(){},setLang(){},setTheme(){}};")
        page.goto(base,wait_until='domcontentloaded'); page.locator('#grid .card').first.wait_for()
        row="(()=>{const c=[...document.querySelectorAll('#grid .card')].map(e=>Math.round(e.getBoundingClientRect().top));return c.filter(t=>t===c[0]).length})()"
        cols=page.evaluate(row); first=page.evaluate("(()=>{const c=document.querySelector('#grid .card').getBoundingClientRect(),g=document.querySelector('#grid').getBoundingClientRect();return c.bottom<=g.bottom+1})()"); wide=page.evaluate('document.documentElement.scrollWidth>innerWidth')
        if SHOT: page.screenshot(path=f'{SHOT}/home-{w}x{low}.png')
        near=page.evaluate("(()=>{const b=(q)=>document.querySelector(q).getBoundingClientRect(),h=b('.video-brand .ttl h1'),t=b('#serviceTrigger'),c=document.querySelector('#main .chips');return [Math.round(t.left-h.right),c&&b('#main>.lh').top<40?Math.round(c.getBoundingClientRect().left-t.right):9]})()")
        got=[]
        for n in (3,5,6,0):
            page.evaluate("n=>{localStorage.setItem('paker-video-cols',JSON.stringify(n));dispatchEvent(new Event('resize'))}",n); page.wait_for_timeout(200); got.append(page.evaluate(row))
        page.locator('#grid .card .th').first.click(); page.locator('#pbox').wait_for()
        state=None; flips=0; seen=[]
        for _ in range(14):                                       # program chowa i pokazuje paski na polecenie strony, a okno zmienia wysokość
            page.wait_for_timeout(180); on=page.evaluate("window.__imm.length?window.__imm[window.__imm.length-1]:false")
            if on!=state: flips+=1 if state is not None else 0; state=on; page.set_viewport_size({'width':w,'height':high if on else low})
            seen.append(page.evaluate("document.body.classList.contains('land')||!!document.querySelector('#car')"))
        errs=[]; vis=lambda q: page.evaluate("q=>{const e=document.querySelector(q);return !!e&&!!e.getClientRects().length&&getComputedStyle(e).visibility==='visible'}",q)
        box=lambda q: page.evaluate("q=>{const b=document.querySelector(q).getBoundingClientRect();return [b.left,b.top,b.right,b.bottom].map(Math.round)}",q)
        shot=lambda n: SHOT and page.screenshot(path=f'{SHOT}/{n}-{w}x{high}.png')
        if side is False and cols!=2: errs.append(f'telefon bokiem: {cols} w rzędzie zamiast 2')
        if side and (cols!=4 or not first): errs.append(f'główna: {cols} w rzędzie, cały kafelek: {first}')
        if got[:3]!=[3,5,6] or got[3]!=cols or wide: errs.append(f'wybór liczby kafelków: {got}')
        if side is not None and not (0<=near[0]<=24 and near[1]>=0): errs.append(f'wybór serwisu nie stoi za nazwą {near}')
        if flips>1 or len(set(seen[4:]))!=1: errs.append(f'układ skacze ({flips} zmian)')
        if side is not None and not seen[-1]: errs.append('brak układu z dużym filmem')
        if bool(side)!=page.evaluate("!!document.querySelector('#car')"): errs.append('zły układ: samochód')
        if side:
            page.wait_for_timeout(4500)
            if vis('#cOv'): errs.append('przyciski nie znikają same')
            if box('#pbox')!=[0,0,w,high]: errs.append(f'film nie na całym ekranie {box("#pbox")}')
            shot('film'); page.mouse.click(w/2,high/2); page.wait_for_timeout(350); shot('przyciski')
            if not vis('#cOv'): errs.append('dotknięcie nie pokazuje przycisków')
            im=Image.open(io.BytesIO(page.screenshot())).convert('RGB'); pink=sum(n for n,(a,b,c) in im.getcolors(1<<24) if a>120 and c>120 and b<90)  # udawane przyciski YouTube pod spodem
            if pink: errs.append(f'prześwitują przyciski YouTube: {pink} punktów')
            r=page.evaluate("[...document.querySelectorAll('#cOv button')].filter(e=>e.getClientRects().length).map(e=>{const b=e.getBoundingClientRect(),t=document.elementFromPoint((b.left+b.right)/2,(b.top+b.bottom)/2);return [e.id,Math.round(b.width),Math.round(b.height),b.left>=0&&b.right<=innerWidth&&b.top>=0&&b.bottom<=innerHeight,e.contains(t)]})")
            if len(r)<9 or any(x[1]<50 or x[2]<50 or not x[3] or not x[4] for x in r): errs.append(f'przyciski za małe albo zasłonięte {r}')
            page.locator('#cPlay').click(); page.wait_for_timeout(5200)
            if not vis('#cOv'): errs.append('po zatrzymaniu przyciski znikają')
            page.locator('#cPlay').click(); page.evaluate("()=>{const s=document.querySelector('#cSeek');s.value=500;s.oninput();s.onchange()}")
            if page.evaluate('window.__at')!=100: errs.append('przewijanie')
            page.locator('#cList').click(); page.wait_for_timeout(300); shot('lista'); b,l=box('#pbox'),box('.side')
            if not vis('.side') or l[0]<b[2] or l[2]>w or page.locator('#next .card').count()<10: errs.append(f'lista źle ułożona {b} {l}')
            page.locator('#cX').click(); page.wait_for_timeout(200)
            if vis('.side'): errs.append('lista się nie zamyka')
            ti=lambda: page.evaluate("String(+window.__id.slice(-2))"); steps=[ti()]
            def tap(q):
                if not vis('#cOv'): page.mouse.click(w/2,40)
                page.wait_for_timeout(250); page.locator(q).click(); page.wait_for_timeout(300); steps.append(ti())
            tap('#cNext'); page.evaluate("tvKey('next')"); page.wait_for_timeout(300); steps.append(ti()); tap('#cPrev'); page.evaluate("tvKey('prev')"); page.wait_for_timeout(300); steps.append(ti())
            if steps!=['1','2','3','2','1']: errs.append(f'następny/poprzedni: {steps}')
            if page.evaluate("(window.__pv.playlist||'').split(',')[0]!==window.__id"): errs.append('odtwarzacz zacznie od innego filmu niż wybrany')
            if len(page.evaluate("window.__pv.playlist||''").split(','))<10: errs.append('odtwarzacz nie dostał listy następnych')
            if page.evaluate("window.__pv.controls")!=0: errs.append('podwójne przyciski odtwarzacza')
            # wyjście: film gra dalej w małym okienku, bez ponownego wczytania
            n=page.evaluate('window.__players'); tap('#cBack'); page.set_viewport_size({'width':w,'height':low}); page.wait_for_timeout(800); shot('okienko'); m=box('#car')
            if page.evaluate('[window.__players,window.__gone]')!=[n,False] or not page.locator('#grid .card').count(): errs.append('po wyjściu film nie gra dalej albo nie ma listy')
            if m[2]-m[0]>w*.34 or m[2]>w or m[3]>page.evaluate("document.querySelector('#main').getBoundingClientRect().bottom") or not vis('#cMP') or not vis('#cMX'): errs.append(f'małe okienko {m}')
            if page.evaluate("window.__imm[window.__imm.length-1]||document.body.classList.contains('carfull')"): errs.append('po wyjściu zostaje pełny ekran')
            page.locator('#cMP').click(); page.locator('#cMP').click(); page.evaluate('window.__end()'); page.wait_for_timeout(300)
            if ti()!='2' or not page.evaluate("document.querySelector('#car').classList.contains('mini')") or not page.locator('#grid .card').count(): errs.append('następny film w małym okienku')
            n=page.evaluate('window.__players'); page.mouse.click((m[0]+m[2])/2,(m[1]+m[3])/2+15); page.wait_for_timeout(400)
            if page.evaluate('window.__players')!=n or page.evaluate("document.querySelector('#car').classList.contains('mini')"): errs.append('powrót z okienka na cały ekran')
            page.go_back(); page.wait_for_timeout(500); page.locator('#grid .card .th').nth(1).click(); page.wait_for_timeout(400)
            if ti()!='2' or box('#car')[0]!=0: errs.append('wybranie filmu z listy przy małym okienku')
            tap('#cBack'); page.locator('#cMX').click(); page.wait_for_timeout(200)
            if page.evaluate("!!document.querySelector('#car')||!window.__gone"): errs.append('zamknięcie okienka')
            page.locator('#grid .card .th').first.click(); page.wait_for_timeout(300); tap('#cBack'); page.locator('.nav [data-v=playlists]').click(); page.wait_for_timeout(300)
            if page.evaluate("history.state.v")!='playlists' or not vis('#cMP'): errs.append('okienko znika na innej zakładce')
        elif seen[-1]:
            page.locator('#rBack').click(); page.wait_for_timeout(500)
            if not page.locator('#grid .card').count() or page.evaluate("history.state.p")!=0: errs.append('„Wróć” nie prowadzi do listy')
        else: shot('film')
        if page.evaluate("document.documentElement.scrollWidth>innerWidth"): errs.append('strona szersza od ekranu')
        print(w,low,high,'BŁĄD '+'; '.join(errs) if errs else 'OK'); bad+=errs; ctx.close()
    browser.close()
sys.exit(1 if bad else 0)
