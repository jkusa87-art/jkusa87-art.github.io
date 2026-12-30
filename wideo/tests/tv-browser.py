"""Telewizor: stały rozmiar odtwarzacza (bez zmiany jakości przy pasku sterowania), niższa jakość po zacięciach, Wstecz z filmu do listy."""
import http.server, threading, pathlib, os
from functools import partial
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).resolve().parents[2]; SHOT=os.environ.get('SHOTS')
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT))); threading.Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_port}/wideo/'
YT="""window.__s={state:1,t0:Date.now()};window.YT={Player:function(id,o){const d=document.getElementById(id),f=document.createElement('div');f.id=id;f.style.background='linear-gradient(135deg,#357,#a53)';d.replaceWith(f);
window.__sizes=[];new ResizeObserver(()=>window.__sizes.push(f.offsetWidth+'x'+f.offsetHeight)).observe(f);
Object.assign(this,{getPlayerState:()=>__s.state,getCurrentTime:()=>(Date.now()-__s.t0)/1000,getDuration:()=>600,getVideoData:()=>({video_id:o.videoId,title:'Teledysk'}),setPlaybackRate(){},getPlaybackRate:()=>1,setOption(){},playVideo(){},pauseVideo(){},seekTo(){},destroy(){f.remove()}});
setTimeout(()=>{o.events.onReady({target:this});o.events.onStateChange({data:1})},50)}};window.onYouTubeIframeAPIReady&&onYouTubeIframeAPIReady();"""
def item(n): return {'id':'abcdefghi%02d'%n,'snippet':{'title':f'Film {n}','channelTitle':'Kanał','channelId':'UC1','publishedAt':'2026-01-01T00:00:00Z','thumbnails':{'medium':{'url':'https://i.ytimg.com/vi/abcdefghi01/mqdefault.jpg'},'high':{'url':'https://i.ytimg.com/vi/abcdefghi01/hqdefault.jpg'}}},'contentDetails':{'duration':'PT10M'},'statistics':{'viewCount':'5'}}
def eq(a,b): assert a==b,(a,b)
with sync_playwright() as pw:
    browser=pw.chromium.launch(**({'executable_path':os.environ['CHROMIUM_PATH']} if os.environ.get('CHROMIUM_PATH') else {}))
    for dpr in (1,2):
        w,h=(1920,1080) if dpr==1 else (960,540); page=browser.new_context(viewport={'width':w,'height':h},device_scale_factor=dpr).new_page(); errs=[]; page.on('pageerror',lambda e:errs.append(str(e)))
        def route(r):
            u=r.request.url
            if u.startswith(base): return r.fulfill(content_type='application/javascript',body='window.PAKER_VIDEO_CONFIG={API_KEY:"test-only",CLIENT_ID:""};') if '/config.js' in u else r.continue_()
            if 'youtube.com/iframe_api' in u: return r.fulfill(content_type='application/javascript',body=YT)
            if 'googleapis.com/youtube/v3/' in u: return r.fulfill(headers={'access-control-allow-origin':'*'},json={'items':[item(n) for n in range(1,13)]})
            return r.abort()
        page.route('**/*',route); page.add_init_script("localStorage.setItem('paker-lang','pl');localStorage.setItem('paker-video-welcomed','true')")
        page.goto(base+'?tv=1'); page.locator('#grid .card').first.wait_for(); page.wait_for_timeout(500); assert 'hqdefault' in page.locator('#grid .card img').first.get_attribute('src'); page.keyboard.press('Enter'); page.wait_for_function("window.__sizes&&__sizes.length"); page.wait_for_timeout(700)
        full=f'{1920//dpr}x{1080//dpr}'; box="(()=>{const r=document.querySelector('#player').getBoundingClientRect();return [r.left,r.top,r.width,r.height].map(Math.round)})()"
        on=page.evaluate(box); assert on[1]>=0 and on[3]<=h-176+1,on
        if SHOT: page.screenshot(path=f'{SHOT}/tv-on-{dpr}.png')
        page.wait_for_timeout(6000); eq(page.evaluate("document.querySelector('#watch').classList.contains('on')"),False); eq(page.evaluate(box),[0,0,w,h])
        page.keyboard.press('ArrowDown'); page.wait_for_timeout(400); page.keyboard.press('ArrowDown'); page.wait_for_timeout(400); eq(set(page.evaluate('__sizes')),{full}) # pasek sterowania nie zmienia rozmiaru
        page.wait_for_timeout(1500); eq(page.locator('.toast').count(),0)
        for _ in range(3): page.evaluate('__s.state=3'); page.wait_for_timeout(500); page.evaluate('__s.state=1'); page.wait_for_timeout(900)
        eq(page.evaluate('__sizes').pop(),f'{1280//dpr}x{720//dpr}'); assert 'jakość' in page.locator('.toast').first.inner_text()
        eq(page.evaluate('tvBack()'),True); page.locator('#grid .card').first.wait_for(); eq(page.locator('#watch').count(),0) # Wstecz: z filmu do listy
        eq(page.evaluate("JSON.parse(localStorage.getItem('paker-video-tvlow'))[0]"),720) # następny film od razu w jakości, z którą telewizor nadąża
        eq(errs,[]); page.context.close()
    browser.close()
print('Telewizor: OK')
