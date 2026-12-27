"""Szukanie i wybieranie głosem w samochodzie: mikrofon w pasku, w wynikach i przy filmie, polecenia, brak mikrofonu w starszym programie."""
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

seen=[]
with sync_playwright() as pw:
    browser=pw.chromium.launch(headless=True, **({"executable_path":os.environ["CHROMIUM_PATH"]} if os.environ.get("CHROMIUM_PATH") else {}))
    def start(voice, w=1280, h=600):
        ctx=browser.new_context(viewport={'width':w,'height':h},screen={'width':w,'height':max(h,720) if w>h else h},is_mobile=True,has_touch=True); page=ctx.new_page()
        def route(r):
            u=r.request.url
            if u.startswith(base):
                return r.fulfill(content_type='application/javascript',body='window.PAKER_VIDEO_CONFIG={API_KEY:"test-only",CLIENT_ID:""};') if '/config.js' in u else r.continue_()
            if 'youtube.com/iframe_api' in u: return r.fulfill(content_type='application/javascript',body=YT)
            if 'www.googleapis.com/youtube/v3/' in u:
                seen.append(u); l=[item(n) for n in range(1,25)]
                if '/search?' in u: l=[{**x,'id':{'kind':'youtube#video','videoId':x['id']}} for x in l]
                return r.fulfill(status=200,headers={'access-control-allow-origin':'*'},json={'items':l})
            return r.abort()
        page.route('**/*',route); page.on('pageerror',lambda e: (_ for _ in ()).throw(e))
        page.add_init_script("localStorage.setItem('paker-lang','pl');localStorage.setItem('paker-video-welcomed','true');window.__v=[];window.PakerAndroid={isTv:()=>false,immersive(){},enterPip(){},setWatching(){},openUrl(){},openInBrave(){},setLang(){},setTheme(){}"+(",voice:(a,l)=>window.__v.push(a+':'+l)" if voice else "")+"};")
        page.goto(base,wait_until='domcontentloaded'); page.locator('#grid .card').first.wait_for(); return page
    say=lambda p,t: (p.evaluate("t=>{pakerSpeech({partial:t.slice(0,4)});pakerSpeech({final:t})}",t), p.wait_for_timeout(500))
    mic=lambda p: p.locator('.vopen:visible').first.click()
    vid=lambda p: p.evaluate("+window.__id.slice(-2)")
    p=start(False); assert p.locator('.vopen:visible').count()==0,'mikrofon bez obsługi w programie'
    for w,h in ((1280,600),(412,860)):
        p=start(True,w,h); mic(p); p.locator('.vbox.on').wait_for(); assert p.evaluate('__v')==['start:pl-PL']
        if SHOT: p.evaluate("pakerSpeech({partial:'little big'})"); p.screenshot(path=f'{SHOT}/voice-{w}.png')
        say(p,'Little Big'); assert p.locator('.vbox').count()==0; p.locator('.v-search').wait_for(); assert any('/search?' in u and 'Little' in u for u in seen); p.locator('#grid .card').first.wait_for()
        if SHOT: p.screenshot(path=f'{SHOT}/voice-list-{w}.png')
        assert p.locator('.vopen:visible').count()>=1; mic(p); say(p,'włącz trzeci'); assert vid(p)==3,vid(p)
        if w>h:
            b=p.locator('#cMic'); show=lambda: (p.wait_for_timeout(300),p.evaluate("document.querySelector('#cTap').onclick()"),p.wait_for_timeout(300)); show(); assert b.bounding_box()['height']>=50; b.click(); assert p.evaluate("!!document.elementFromPoint(innerWidth/2,innerHeight/2).closest('.vbox')"); say(p,'następny'); assert vid(p)==4; show(); b.click(); say(p,'włącz Sanah'); p.wait_for_timeout(900); assert vid(p)==1 and p.evaluate("history.length")>2
            show(); b.click(); p.evaluate("pakerSpeech({err:'network'})"); assert 'internetu' in p.locator('.vbox p').inner_text(); p.locator('.vx').click(); assert p.locator('.vbox').count()==0 and p.evaluate('__v').pop()=='stop:'
    browser.close()
print('OK szukanie i wybieranie głosem')
