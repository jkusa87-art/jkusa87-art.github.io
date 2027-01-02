"""Telewizor, tryb muzyki (?tv=1&muzyka=1): rzędy na wejściu, własna historia, „Posłuchaj jeszcze raz”, szukanie muzyki, działanie bez odpowiedzi YouTube."""
import http.server, threading, pathlib, os, json
from functools import partial
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).resolve().parents[2]; SHOT=os.environ.get('SHOTS')
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT))); threading.Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_port}/wideo/'
YT="""window.YT={Player:function(id,o){const d=document.getElementById(id),f=document.createElement('div');f.id=id;d.replaceWith(f);const t0=Date.now();
Object.assign(this,{getPlayerState:()=>1,getCurrentTime:()=>(Date.now()-t0)/1000,getDuration:()=>200,getVideoData:()=>({video_id:o.videoId,title:'Utwór'}),setPlaybackRate(){},getPlaybackRate:()=>1,setOption(){},playVideo(){},destroy(){},pauseVideo(){}});
setTimeout(()=>{o.events.onReady({target:this});o.events.onStateChange({data:1})},50)}};window.onYouTubeIframeAPIReady&&onYouTubeIframeAPIReady();"""
def item(n): return {'id':'abcdefghi%02d'%n,'snippet':{'title':f'Utwór {n}','channelTitle':'Wykonawca','channelId':'UC%d'%n,'categoryId':'10','publishedAt':'2026-01-01T00:00:00Z','thumbnails':{}},'contentDetails':{'duration':'PT3M10S'},'statistics':{'viewCount':'5'}}
def eq(a,b): assert a==b,(a,b)
heads="[...document.querySelectorAll('.tvrows h3')].map(e=>e.textContent)"
with sync_playwright() as pw:
    browser=pw.chromium.launch(**({'executable_path':os.environ['CHROMIUM_PATH']} if os.environ.get('CHROMIUM_PATH') else {}))
    asked=[]; down=[False]
    def route(r):
        u=r.request.url
        if u.startswith(base): return r.fulfill(content_type='application/javascript',body='window.PAKER_VIDEO_CONFIG={API_KEY:"test-only",CLIENT_ID:""};') if '/config.js' in u else r.continue_()
        if 'youtube.com/iframe_api' in u: return r.fulfill(content_type='application/javascript',body=YT)
        if 'googleapis.com/youtube/v3/' in u:
            asked.append(u); return r.abort() if down[0] else r.fulfill(headers={'access-control-allow-origin':'*'},json={'items':[item(n) for n in range(1,13)]} if '/search' not in u else {'items':[]})
        return r.abort()
    def open_(lang='pl',ctx=None):
        c=ctx or browser.new_context(viewport={'width':960,'height':540},device_scale_factor=2); p=c.new_page(); p.errs=[]; p.on('pageerror',lambda e:p.errs.append(str(e))); p.route('**/*',route)
        p.add_init_script(f"localStorage.setItem('paker-lang','{lang}');localStorage.setItem('paker-video-welcomed','true')"); p.goto(base+'?tv=1&muzyka=1'); p.locator('#grid .card').first.wait_for(); p.wait_for_timeout(400); return p
    p=open_(); eq(p.evaluate(heads),['Popularna muzyka','Gatunki i nastroje']); eq(p.title(),'Całe Twoje Wideo i Muzyka by Paker'); assert any('videoCategoryId=10' in u for u in asked)
    n=len(asked); eq(p.evaluate("document.activeElement.className"),'card video')
    p.keyboard.press('ArrowRight'); p.keyboard.press('ArrowRight'); eq(p.evaluate("document.activeElement.querySelector('b').textContent"),'Utwór 3')
    p.keyboard.press('Enter'); p.locator('#watch').wait_for(); p.wait_for_timeout(500)
    eq(p.evaluate("[...document.querySelectorAll('#next .card b')].slice(0,2).map(e=>e.textContent)"),['Utwór 4','Utwór 5']) # dalej gra ten sam rząd
    eq(p.evaluate('tvBack()'),True); p.locator('#grid .card').first.wait_for(); p.wait_for_timeout(300); eq(p.evaluate("[document.activeElement.closest('section').querySelector('h3').textContent,document.activeElement.querySelector('b').textContent]"),['Popularna muzyka','Utwór 3']) # wracamy do tego samego utworu
    p.keyboard.press('Enter'); p.locator('#watch').wait_for(); p.wait_for_timeout(400); p.evaluate('tvBack()'); p.close()
    c=p.context; p=open_(ctx=c); eq(p.evaluate(heads),['Ostatnio uruchamiane','Posłuchaj jeszcze raz','Popularna muzyka','Gatunki i nastroje']); eq(p.evaluate("JSON.parse(localStorage['paker-video-mhistory'])[0].n"),2); eq(p.evaluate("localStorage['paker-video-history']||null"),None) # filmy mają swoją historię
    eq(len([u for u in asked if 'chart=mostPopular' in u]),1) # popularne z pamięci, bez nowego zapytania
    if SHOT: p.screenshot(path=f'{SHOT}/muzyka-tv.png')
    p.keyboard.press('ArrowDown'); eq(p.evaluate("document.activeElement.closest('section').querySelector('h3').textContent"),'Posłuchaj jeszcze raz'); p.keyboard.press('ArrowUp'); p.keyboard.press('ArrowUp'); eq(p.evaluate("document.activeElement.dataset.find"),''); p.keyboard.press('ArrowDown')
    for _ in range(3): p.keyboard.press('ArrowDown'); p.wait_for_timeout(120)
    eq(p.evaluate("document.activeElement.classList.contains('mood')"),True); p.wait_for_timeout(400)
    if SHOT: p.screenshot(path=f'{SHOT}/muzyka-nastroje.png')
    p.keyboard.press('Enter'); p.wait_for_timeout(1200); s=[u for u in asked if '/search' in u]; assert s and 'topicId=' in s[-1] and 'Pop' in s[-1],s
    down[0]=True; p.evaluate("localStorage.removeItem('paker-video-mhits')"); eq(p.errs,[]); p.close(); p=open_(ctx=c); eq(p.evaluate(heads),['Ostatnio uruchamiane','Posłuchaj jeszcze raz','Gatunki i nastroje']); down[0]=False # YouTube nie odpowiada: historia zostaje
    p.keyboard.press('ArrowLeft'); p.wait_for_timeout(300)
    if SHOT: p.screenshot(path=f'{SHOT}/muzyka-menu.png')
    p.evaluate("[...document.querySelectorAll('#trail button')].find(b=>b.dataset.r==='sites').click()"); p.locator('.sgo').first.wait_for(); assert 'Spotify' in p.inner_text('.sites')
    p.evaluate("[...document.querySelectorAll('#trail button')].find(b=>b.dataset.r==='film').click()"); p.wait_for_url(lambda u:'muzyka' not in u); p.locator('#grid .card').first.wait_for(); eq(p.title(),'Całe Twoje Wideo i Muzyka by Paker'); eq(p.evaluate("document.querySelectorAll('.tvrows').length"),0)
    p.evaluate("[...document.querySelectorAll('#trail button')].find(b=>b.dataset.r==='muz').click()"); p.wait_for_url('**muzyka=1'); eq(p.errs,[]); c.close()
    for l in ['en','de','fr','es','it','pt','nl','cs','sk','uk','ru','tr','zh']:
        p=open_(l); t=p.evaluate(heads); assert 'Popularna' not in t[0] and 'Gatunki' not in t[-1],(l,t); eq(p.evaluate("[...document.querySelectorAll('.mood b')].some(e=>e.scrollWidth>e.parentElement.clientWidth)"),False); eq(p.errs,[]); p.context.close()
    browser.close()
print('Muzyka na telewizorze: OK')
