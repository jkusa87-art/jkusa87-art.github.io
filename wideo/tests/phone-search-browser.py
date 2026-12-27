"""Szukanie w telefonie i na komputerze: czytelna lista z miniaturami, strzałka wstawiająca tekst, podpowiedzi, wybór, Wstecz."""
import http.server, threading, pathlib, os, json, urllib.parse as U
from functools import partial
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).resolve().parents[2]; SHOT=os.environ.get('SHOTS')
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT))); threading.Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_port}/wideo/'; PIC="<svg xmlns='http://www.w3.org/2000/svg' width='320' height='180'><rect width='320' height='180' fill='#%s'/></svg>"
def item(n): return {'id':'abcdefghi%02d'%n,'snippet':{'title':f'Film {n}','channelTitle':'Kanał','channelId':'UC1','publishedAt':'2026-12-01T00:00:00Z','thumbnails':{'medium':{'url':'https://i.ytimg.com/%d'%n}}},'contentDetails':{'duration':'PT10M'},'statistics':{'viewCount':'5'}}
def eq(a,b): assert a==b,(a,b)
with sync_playwright() as pw:
    b=pw.chromium.launch(**({'executable_path':os.environ['CHROMIUM_PATH']} if os.environ.get('CHROMIUM_PATH') else {}))
    for phone in (True,False):
        cx=b.new_context(viewport={'width':360,'height':780} if phone else {'width':1280,'height':760},is_mobile=phone,has_touch=phone,device_scale_factor=2 if phone else 1); p=cx.new_page(); err=[]; p.on('pageerror',lambda e:err.append(str(e))); asked=[]
        def route(r):
            u=r.request.url; q=U.parse_qs(U.urlparse(u).query)
            if u.startswith(base): return r.fulfill(content_type='application/javascript',body='window.PAKER_VIDEO_CONFIG={API_KEY:"test-only",CLIENT_ID:""};') if '/config.js' in u else r.continue_()
            if 'ytimg' in u: return r.fulfill(content_type='image/svg+xml',body=PIC%('%06x'%(hash(u)%0xffffff)))
            if 'suggestqueries' in u: return r.fulfill(content_type='text/javascript',body='%s(%s)'%(q['callback'][0],json.dumps([q['q'][0],[[x,0] for x in (['pezet','pezet mata'] if q['q'][0].startswith('pez') else [])],{}])))
            if '/youtube/v3/' in u:
                l=[item(n) for n in range(1,9)]
                if '/search?' in u: asked.append(q['q'][0]); l=[{**x,'id':{'kind':'youtube#video','videoId':x['id']}} for x in l]
                return r.fulfill(headers={'access-control-allow-origin':'*'},json={'items':l})
            return r.abort()
        p.route('**/*',route)
        p.add_init_script("""localStorage.setItem('paker-lang','pl');localStorage.setItem('paker-video-welcomed','true');if(!localStorage.getItem('paker-video-sh')){localStorage.setItem('paker-video-sh',JSON.stringify(['karol modzelewski','filtr odwróconej osmozy do domu i na działkę','little big','blok ekipa','piosenki swiateczne','m4k','espresso macchiato','Tommy Cash','pezet']));
          localStorage.setItem('paker-video-sht',JSON.stringify({'karol modzelewski':'https://i.ytimg.com/a','little big':'https://i.ytimg.com/b','blok ekipa':'https://i.ytimg.com/c','m4k':'https://i.ytimg.com/d','tommy cash':'https://i.ytimg.com/e'}));}"""+("window.PakerAndroid={isTv:()=>false,voice(){}};" if phone else ''))
        p.goto(base); p.locator('#grid .card').first.wait_for()
        if phone: p.click('#sOpen')
        else: p.click('#q')
        p.locator('#sug .sgr').first.wait_for(); eq(p.locator('#sug .sgr').count(),9); assert p.locator('#sug img').count()>=5; eq(p.locator('datalist').count(),0)
        assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
        if phone:
            r=p.evaluate("(()=>{const r=document.querySelector('#sug').getBoundingClientRect(),i=document.querySelector('#q').getBoundingClientRect();return [r.left,r.width,r.bottom,innerHeight,r.top>=i.bottom-1]})()"); eq(r,[0,360,780,780,True]); assert p.evaluate("(()=>{const e=document.elementFromPoint(180,760);return !!e.closest('#sug')})()") # lista zasłania belki pod spodem
        p.wait_for_timeout(300)
        if SHOT: p.screenshot(path=f"{SHOT}/{'telefon' if phone else 'komputer'}-szukaj.png")
        p.locator('#sug .sgf').nth(2).click(); eq(p.input_value('#q'),'little big '); eq(asked,[])
        p.fill('#q','pez'); p.wait_for_function("[...document.querySelectorAll('#sug span')].some(x=>x.textContent==='pezet mata')"); eq(p.locator('#sug span').first.inner_text(),'pezet')
        if SHOT: p.screenshot(path=f"{SHOT}/{'telefon' if phone else 'komputer'}-pisze.png")
        if not phone: p.keyboard.press('ArrowDown'); p.keyboard.press('ArrowDown'); eq(p.evaluate("document.activeElement.dataset.q"),'pezet mata')
        p.locator('#sug [data-q="pezet mata"]').click(); p.wait_for_function("document.querySelector('#lh h2').textContent.includes('pezet mata')"); p.locator('#grid .card').first.wait_for(); eq(asked,['pezet mata']); eq(p.locator('#sug').count(),0)
        assert p.evaluate("!!JSON.parse(localStorage.getItem('paker-video-sht'))['pezet mata']")
        if phone:
            p.click('#rq'); p.locator('#sug').wait_for(); eq(p.input_value('#q'),'pezet mata'); p.go_back(); p.wait_for_timeout(300); eq(p.locator('#sug').count(),0); assert 'pezet mata' in p.locator('#lh h2').text_content()
        eq(err,[]); cx.close()
    b.close()
print('Szukanie w telefonie i na komputerze: OK')
