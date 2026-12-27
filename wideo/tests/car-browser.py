"""Ekran w samochodzie (szeroki i niski): film z listą obok, bez skakania układu, gdy program chowa paski systemu."""
import http.server, threading, json, pathlib, os, sys
from functools import partial
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).resolve().parents[2]; SHOT=os.environ.get('SHOTS')
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT)))
threading.Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_port}/wideo/'
YT="window.YT={Player:function(id,o){const d=document.getElementById(id),f=document.createElement('div');f.id=id;f.style.cssText='width:100%;height:100%;background:linear-gradient(135deg,#357,#a53)';d.replaceWith(f);window.__players=(window.__players||0)+1;window.__pv=o.playerVars;window.__id=o.videoId;for(const k of ['setVolume','mute','unMute','setPlaybackRate','setOption','pauseVideo','destroy','loadVideoById'])this[k]=()=>{};this.getPlayerState=()=>1;this.getPlaybackRate=()=>1;this.getCurrentTime=()=>0;this.getDuration=()=>0;}};window.onYouTubeIframeAPIReady&&window.onYouTubeIframeAPIReady();"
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
        page.add_init_script("localStorage.setItem('paker-lang','pl');localStorage.setItem('paker-video-welcomed','true');window.__imm=[];window.PakerAndroid={isTv:()=>false,immersive:(on)=>{window.__imm.push(!!on);},enterPip(){},setWatching(){},openUrl(){},openInBrave(){},setLang(){},setTheme(){}};")
        page.goto(base,wait_until='domcontentloaded'); page.locator('#grid .card').first.wait_for()
        row="(()=>{const c=[...document.querySelectorAll('#grid .card')].map(e=>Math.round(e.getBoundingClientRect().top));return c.filter(t=>t===c[0]).length})()"
        cols=page.evaluate(row); first=page.evaluate("(()=>{const c=document.querySelector('#grid .card').getBoundingClientRect(),g=document.querySelector('#grid').getBoundingClientRect();return c.bottom<=g.bottom+1})()"); wide=page.evaluate('document.documentElement.scrollWidth>innerWidth')
        if SHOT: page.screenshot(path=f'{SHOT}/home-{w}x{low}.png')
        got=[]
        for n in (3,5,6,0):
            page.evaluate("n=>{localStorage.setItem('paker-video-cols',JSON.stringify(n));dispatchEvent(new Event('resize'))}",n); page.wait_for_timeout(200); got.append(page.evaluate(row))
        page.locator('#grid .card .th').first.click(); page.locator('#pbox').wait_for()
        state=None; flips=0; seen=[]
        for _ in range(14):                                       # program chowa i pokazuje paski na polecenie strony, a okno zmienia wysokość
            page.wait_for_timeout(180); on=page.evaluate("window.__imm.length?window.__imm[window.__imm.length-1]:false")
            if on!=state: flips+=1 if state is not None else 0; state=on; page.set_viewport_size({'width':w,'height':high if on else low})
            seen.append(page.evaluate("document.body.classList.contains('land')"))
        info=page.evaluate("""()=>{const r=(s)=>{const e=document.querySelector(s);if(!e||!e.getClientRects().length)return null;const b=e.getBoundingClientRect();return [b.left,b.top,b.right,b.bottom].map(Math.round)};
          return {box:r('#pbox'),side:r('.side'),nx:document.querySelectorAll('#next .card').length,cards:[...document.querySelectorAll('#next .card')].filter(c=>c.getClientRects().length&&c.getBoundingClientRect().bottom<=innerHeight+30).length,back:r('#rBack'),later:r('#rQ'),next:r('#sNext'),prev:r('#sPrev'),H:innerHeight,W:innerWidth,over:document.documentElement.scrollWidth>innerWidth,players:window.__players,fb:(()=>{const f=document.querySelector('#paker-fb');return !!f&&getComputedStyle(f).display!=='none'})()}}""")
        if SHOT: page.screenshot(path=f'{SHOT}/car-{w}x{high}.png')
        errs=[]
        if side is False and cols!=2: errs.append(f'telefon bokiem: {cols} w rzędzie zamiast 2')
        if side and (cols!=4 or not first): errs.append(f'główna: {cols} w rzędzie, cały kafelek: {first}')
        if got[:3]!=[3,5,6] or got[3]!=cols or wide: errs.append(f'wybór liczby kafelków: {got}')
        if flips>1 or len(set(seen[4:]))!=1: errs.append(f'układ skacze ({flips} zmian)')
        if side is not None and not seen[-1]: errs.append('brak układu z dużym filmem')
        if side:
            b,s=info['box'],info['side']
            if not s: errs.append('brak listy obok filmu')
            else:
                if s[0]<b[2] or s[2]>info['W'] or info['cards']<2: errs.append(f'lista źle ułożona {info}')
                if not info['back'] or not info['later'] or info['back'][0]<b[2] or info['next'][3]-info['next'][1]<50 or info['prev'][0]<b[2] or info['prev'][3]>s[1]+2 or info['next'][2]>info['W'] or info['later'][2]>info['W'] or info['back'][2]-info['back'][0]<80: errs.append(f'przyciski źle ułożone {info}')
                if (b[2]-b[0])<info['W']*.6 and (b[3]-b[1])<info['H']-2: errs.append(f'film za mały {b}')
                ti=lambda: page.evaluate("String(+window.__id.slice(-2))"); steps=[ti()]
                page.locator('#sNext').click(); page.wait_for_timeout(250); steps.append(ti()); page.evaluate("tvKey('next')"); page.wait_for_timeout(250); steps.append(ti()); page.locator('#sPrev').click(); page.wait_for_timeout(250); steps.append(ti()); page.evaluate("tvKey('prev')"); page.wait_for_timeout(250); steps.append(ti())
                if steps!=['1','2','3','2','1']: errs.append(f'następny/poprzedni: {steps}')
                if page.evaluate("(window.__pv.playlist||'').split(',')[0]!==window.__id"): errs.append('odtwarzacz zacznie od innego filmu niż wybrany')
                if len(page.evaluate("window.__pv.playlist||''").split(','))<10: errs.append('odtwarzacz nie dostał listy następnych')
                page.locator('#next .card .th').nth(1).click(); page.wait_for_timeout(300)
                if not page.evaluate("document.body.classList.contains('carside')&&!!document.querySelector('.side').getClientRects().length"): errs.append('lista znika po wybraniu następnego')
        if side is False and info['side']: errs.append('telefon: lista nie powinna zabierać miejsca')
        if side is not None and info['fb']: errs.append('przycisk uwag na filmie')
        if info['over']: errs.append('strona szersza od ekranu')
        if seen[-1]:
            page.locator('#rBack').click(); page.wait_for_timeout(500)      # także po drugim filmie „Wróć” prowadzi od razu do listy
            if not page.locator('#grid .card').count() or page.evaluate("history.state.p")!=0: errs.append('„Wróć” nie prowadzi do listy')
            page.set_viewport_size({'width':w,'height':low}); page.wait_for_timeout(300)
            page.locator('#grid .card .th').first.click(); page.wait_for_timeout(300); page.locator('#rBack').click(); page.wait_for_timeout(500)
            if not page.locator('#grid .card').count(): errs.append('drugi powrót nie działa')
            if page.evaluate("document.body.classList.contains('land')||document.body.classList.contains('carside')||window.__imm[window.__imm.length-1]"): errs.append('po powrocie zostaje układ filmu')
        print(w,low,high,'BŁĄD '+'; '.join(errs) if errs else 'OK',info['box'],info['side']); bad+=errs; ctx.close()
    browser.close()
sys.exit(1 if bad else 0)
