"""Telewizor: Wstecz ma stałe trzy kroki: film -> lista, z której go włączono -> menu z lewej -> wyjście. Tak samo z programu (tvBack), klawisza Escape i historii."""
import http.server, threading, pathlib, os, urllib.parse
from functools import partial
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).resolve().parents[2]
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT))); threading.Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_port}/wideo/'
YT="""window.YT={Player:function(id,o){const d=document.getElementById(id),f=document.createElement('div');f.id=id;d.replaceWith(f);
Object.assign(this,{getPlayerState:()=>1,getCurrentTime:()=>3,getDuration:()=>600,getVideoData:()=>({video_id:o.videoId,title:'Teledysk'}),setPlaybackRate(){},getPlaybackRate:()=>1,setOption(){},playVideo(){},pauseVideo(){},seekTo(){},destroy(){f.remove()}});
setTimeout(()=>{o.events.onReady({target:this});o.events.onStateChange({data:1})},50)}};window.onYouTubeIframeAPIReady&&onYouTubeIframeAPIReady();"""
def item(n): return {'id':'abcdefghi%02d'%n,'snippet':{'title':f'Film {n}','channelTitle':'Kanał','channelId':'UC1','publishedAt':'2026-01-01T00:00:00Z','thumbnails':{}},'contentDetails':{'duration':'PT10M'},'statistics':{'viewCount':'5'}}
def ids(u): return [x for v in urllib.parse.parse_qs(urllib.parse.urlparse(u).query).get('id',[]) for x in v.split(',') if x.startswith('abc')]
def eq(a,b): assert a==b,(a,b)
with sync_playwright() as pw:
    browser=pw.chromium.launch(**({'executable_path':os.environ['CHROMIUM_PATH']} if os.environ.get('CHROMIUM_PATH') else {}))
    for how in ('tvBack','Escape','history'):
        page=browser.new_context(viewport={'width':1280,'height':720}).new_page(); errs=[]; page.on('pageerror',lambda e:errs.append(str(e)))
        def route(r):
            u=r.request.url
            if u.startswith(base): return r.fulfill(content_type='application/javascript',body='window.PAKER_VIDEO_CONFIG={API_KEY:"test-only",CLIENT_ID:""};') if '/config.js' in u else r.continue_()
            if 'youtube.com/iframe_api' in u: return r.fulfill(content_type='application/javascript',body=YT)
            if 'googleapis.com/youtube/v3/' in u: return r.fulfill(headers={'access-control-allow-origin':'*'},json={'items':[x for x in (item(n) for n in range(1,13)) if not ids(u) or x['id'] in ids(u)]})
            return r.abort()
        page.route('**/*',route); page.add_init_script("localStorage.setItem('paker-lang','pl');localStorage.setItem('paker-video-welcomed','true')")
        page.goto(base+'?tv=1'); page.locator('#grid .card').first.wait_for(); page.wait_for_timeout(500)
        rail="document.querySelector('#trail').contains(document.activeElement)"
        def back():
            r=None
            if how=='tvBack': r=page.evaluate('tvBack()')
            elif how=='Escape': page.keyboard.press('Escape')
            else: page.evaluate('history.back()')
            page.wait_for_timeout(500); return r
        def menu(x): page.evaluate(f"document.querySelector('#trail [data-r=\"{x}\"]').click()"); page.wait_for_timeout(500); page.locator('#grid .card').first.wait_for()
        for lap in (1,2): # drugi raz: Wstecz działa tak samo także po powrocie z menu
            menu('home:17'); menu('home:20') # wcześniej odwiedzone listy nie wracają
            page.locator('#grid .card').first.click(); page.locator('#watch').wait_for(); page.wait_for_timeout(300)
            for n in range(3): page.evaluate("document.querySelector('#tvNext').click()"); page.wait_for_timeout(300)
            eq(page.locator('#vt').inner_text(),'Film 4')
            back(); eq(page.locator('#watch').count(),0); eq(page.evaluate("document.querySelector('#trail .on').dataset.r"),'home:20'); eq(page.evaluate(rail),False)
            r=back(); eq(page.evaluate(rail),True); eq(page.evaluate("document.activeElement.dataset.r"),'home:20'); eq(page.locator('#watch').count(),0)
            if how=='tvBack': eq(r,True); eq(back(),False) # False: program się zamyka
        eq(errs,[]); page.context.close()
    browser.close()
print('Wstecz na telewizorze: OK')
