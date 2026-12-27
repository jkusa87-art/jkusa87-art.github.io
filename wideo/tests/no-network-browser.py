"""Bez internetu w miejscu filmu nie ma białej strony błędu, a film włącza się sam, gdy sieć wróci."""
import http.server, threading, pathlib, os, io
from functools import partial
from playwright.sync_api import sync_playwright
from PIL import Image
ROOT=pathlib.Path(__file__).resolve().parents[2]
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT)))
threading.Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_port}/wideo/'
# prawdziwa ramka jak w odtwarzaczu; gotowość zgłasza dopiero wczytana strona
YT="window.YT={Player:function(id,o){const d=document.getElementById(id),f=document.createElement('iframe');f.id=id;f.src='https://www.youtube.com/embed/'+o.videoId;d.replaceWith(f);window.__n=(window.__n||0)+1;for(const k of ['setVolume','mute','unMute','setPlaybackRate','setOption','pauseVideo','destroy'])this[k]=()=>{};this.getPlayerState=()=>1;this.getPlaybackRate=()=>1;this.getCurrentTime=()=>0;this.getDuration=()=>0;addEventListener('message',e=>{if(e.data==='gotowy'&&f.isConnected)o.events.onReady({target:this})})}};window.onYouTubeIframeAPIReady&&window.onYouTubeIframeAPIReady();"
net={'api':True,'on':True,'slow':0}
def route(r):
    u=r.request.url
    if u.startswith(base): return r.fulfill(content_type='application/javascript',body='window.PAKER_VIDEO_CONFIG={API_KEY:"",CLIENT_ID:""};') if '/config.js' in u else r.continue_()
    if 'youtube.com' in u:
        if not net['on'] or ('iframe_api' in u and not net['api']): return r.abort('namenotresolved')
        if 'iframe_api' in u: return r.fulfill(content_type='application/javascript',body=YT)
        if 'generate_204' in u: return r.fulfill(status=204)
        if '/embed/' in u: return r.fulfill(content_type='text/html',body="<html><body style='margin:0;background:#07c'><script>setTimeout(()=>parent.postMessage('gotowy','*'),%d)</script>"%net['slow'])
    return r.abort()
with sync_playwright() as pw:
    b=pw.chromium.launch(**({"executable_path":os.environ["CHROMIUM_PATH"]} if os.environ.get("CHROMIUM_PATH") else {}))
    def page(theme):
        c=b.new_context(viewport={'width':1280,'height':500},screen={'width':1280,'height':720},is_mobile=True,has_touch=True); p=c.new_page(); p.route('**/*',route)
        p.add_init_script("localStorage.setItem('paker-lang','pl');localStorage.setItem('paker-theme','%s');localStorage.setItem('paker-video-welcomed','true');window.PakerAndroid={isTv:()=>false,immersive(){},enterPip(){},setWatching(){},openUrl(){},openInBrave(){},setLang(){},setTheme(){}};"%theme); return p
    def dot(p,name=None):
        p.evaluate("document.querySelector('.pover')||document.querySelector('#car').classList.remove('on')"); p.wait_for_timeout(300) # przyciski przyciemniają film
        s=p.screenshot(path=f"{os.environ['SHOTS']}/{name}.png" if name and os.environ.get('SHOTS') else None); return Image.open(io.BytesIO(s)).convert('RGB').getpixel((300,60))
    for theme in ('dark','light'):
        net.update(on=True,api=True,slow=1200); p=page(theme); p.goto(base+'?v=abcdefghi01'); p.locator('#pbox iframe').wait_for(state='attached')
        p.wait_for_timeout(500); assert dot(p)==(0,0,0),(theme,'wczytywanie',dot(p))
        p.locator('#pbox:not(.wait)').wait_for(timeout=5000); p.wait_for_timeout(100); assert dot(p)==(0,119,204),(theme,'film',dot(p))
        net.update(slow=0); p.goto('about:blank')
        # skrypt odtwarzacza też się nie wczytuje
        net['on']=False; p.goto(base+'?v=abcdefghi03'); p.locator('.nonet').wait_for(timeout=9000); p.wait_for_timeout(300); assert p.evaluate("['.nonet button','#cBack'].every(q=>{const e=document.querySelector(q),b=e.getBoundingClientRect();return e.contains(document.elementFromPoint((b.left+b.right)/2,(b.top+b.bottom)/2))})"),'przyciski przy braku sieci'; assert dot(p,'brak-'+theme)==(0,0,0),(theme,'brak sieci',dot(p))
        net['on']=True; p.locator('#pbox:not(.wait) iframe').wait_for(timeout=9000); p.wait_for_timeout(200); assert dot(p)==(0,119,204) and not p.locator('.nonet').count(),(theme,'powrót sieci',dot(p)); p.close()
        # skrypt jest, a ramka dostaje stronę błędu systemu
        net.update(on=True,api=True); p=page(theme); embed=[True]; p.route('**/embed/**',lambda r: r.abort('namenotresolved') if embed[0] else r.fallback()); p.route('**/generate_204',lambda r: r.abort('namenotresolved') if embed[0] else r.fallback())
        p.goto(base+'?v=abcdefghi04'); p.locator('#pbox iframe').wait_for(state='attached'); p.wait_for_timeout(700); assert dot(p)==(0,0,0),(theme,'strona błędu',dot(p))
        p.locator('.nonet').wait_for(timeout=16000); embed[0]=False; p.locator('#pbox:not(.wait) iframe').wait_for(timeout=9000); p.wait_for_timeout(200); assert dot(p)==(0,119,204),(theme,'powrót po błędzie',dot(p)); assert p.evaluate('__n')==2; p.close()
    b.close()
print('Brak internetu przy filmie: OK')
