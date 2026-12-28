"""„Dla Ciebie”: strona główna z ulubionych kanałów, muzyka pod gust, limit zapytań, kanał do pominięcia, telewizor, wylogowanie."""
import http.server, threading, pathlib, os, json
from urllib.parse import urlparse, parse_qs
from functools import partial
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).resolve().parents[2]
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT))); threading.Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_port}/wideo/'; CH=['UC'+c*22 for c in 'ABCD']; CAT=dict(zip(CH,['10','20','10','25'])); calls=[]
def vid(ch,n): return (ch[2]*6+'%05d'%n)
def snip(ch,n): return {'title':f'Kanał {ch[2]} film {n}','channelTitle':'Kanał '+ch[2],'channelId':ch,'publishedAt':'2026-12-%02dT00:00:00Z'%(27-n),'thumbnails':{},'categoryId':CAT.get(ch,'10')}
def full(i): 
    ch='UC'+i[0]*22; return {'id':i,'snippet':snip(ch,int(i[6:])),'contentDetails':{'duration':'PT10M'},'statistics':{'viewCount':'500'}}
def route(r):
    u=r.request.url; q={k:v[0] for k,v in parse_qs(urlparse(u).query).items()}
    if u.startswith(base): return r.fulfill(content_type='application/javascript',body='window.PAKER_VIDEO_CONFIG={API_KEY:"test-only",CLIENT_ID:""};') if '/config.js' in u else r.continue_()
    if 'googleapis.com/youtube/v3/' not in u: return r.abort()
    w=urlparse(u).path.split('/')[-1]; calls.append(w); J=lambda x:r.fulfill(headers={'access-control-allow-origin':'*'},json={'items':x})
    if w=='playlistItems': ch='UC'+q['playlistId'][-22:]; return J([{'snippet':snip(ch,n),'contentDetails':{'videoId':vid(ch,n),'videoPublishedAt':snip(ch,n)['publishedAt']}} for n in range(1,9)])
    if w=='videos' and 'id' in q: return J([full(i) for i in q['id'].split(',')])
    if w=='videos' and q.get('chart'): return J([{'id':'popular%04d'%n,'snippet':{**snip('UCZ',1),'title':f'Popularny {n}','channelTitle':'Obcy','categoryId':q.get('videoCategoryId','24')},'contentDetails':{'duration':'PT4M'},'statistics':{'viewCount':'9000000'}} for n in range(12)])
    return J([])
hist=[{'kind':'video','id':'AAAAAA0000%d'%n,'title':'x','ch':'Kanał A','chId':CH[0],'thumb':''} for n in (1,2)]+[{'kind':'video','id':'%s00009'%(c[2]*6),'title':'x','ch':'x','chId':c,'thumb':''} for c in CH[1:]]
with sync_playwright() as pw:
    b=pw.chromium.launch(**({'executable_path':os.environ['CHROMIUM_PATH']} if os.environ.get('CHROMIUM_PATH') else {}))
    for tv in (False,True):
        calls.clear(); c=b.new_context(viewport={'width':412,'height':860} if not tv else {'width':1280,'height':720},is_mobile=not tv,has_touch=not tv); p=c.new_page(); errs=[]; p.on('pageerror',lambda e:errs.append(str(e))); p.route('**/*',route)
        p.add_init_script("localStorage.setItem('paker-lang','pl');localStorage.setItem('paker-video-welcomed','true');if(!localStorage.getItem('paker-video-history'))localStorage.setItem('paker-video-history',%s)"%json.dumps(json.dumps(hist)))
        p.goto(base+('?tv=1' if tv else '')); p.locator('#grid .card').first.wait_for(); T=lambda:[x.split('\n') for x in p.locator('#grid .card').all_inner_texts()]; titles=lambda:[next(l for l in x if 'film' in l or 'Popularny' in l) for x in T()]
        t=titles(); assert t[0].startswith('Kanał A'),t[:5]; assert len({x[:7] for x in t[:6]})>=3,t[:6]; assert not any(x in t for x in ('Kanał A film 1','Kanał A film 2')),'obejrzane wracają'; assert any('Popularny' in x for x in t)
        assert len(calls)<=9 and 'search' not in calls,calls # 4 kanały, opis filmów, popularne z 2 kategorii
        if os.environ.get('SHOTS'): p.screenshot(path=f"{os.environ['SHOTS']}/dla-ciebie-{'tv' if tv else 'tel'}.png")
        if tv: assert p.locator('#lh .tvtabs .on').inner_text()=='Dla Ciebie'; p.locator('#lh .tvtabs button',has_text='Na czasie').click()
        else: assert p.locator('.chips .on').inner_text()=='Dla Ciebie'; p.locator('.chips button',has_text='Wszystkie').click()
        p.wait_for_function("[...document.querySelectorAll('#grid .card')].every(x=>x.innerText.includes('Popularny'))&&document.querySelector('#grid .card')"); n=len(calls)
        # Muzyka: najpierw to, co się lubi, bez nowych zapytań o kanały
        if tv: p.evaluate("history.replaceState({v:'home',a:'10'},'');dispatchEvent(new PopStateEvent('popstate',{state:{v:'home',a:'10'}}))") # na telewizorze „Muzyka” to osobny ekran (tv-music-browser.py)
        else: p.locator('.chips button',has_text='Muzyka').click()
        p.wait_for_function("document.querySelector('#grid .card')&&document.querySelector('#grid .card').innerText.includes('Kanał')"); t=titles(); assert t[0][:7] in ('Kanał A','Kanał C') and not any(x.startswith(('Kanał B','Kanał D')) for x in t) and any('Popularny' in x for x in t),t; assert calls[n:]==['videos'],calls[n:]
        if not tv:
            p.locator('.chips button',has_text='Dla Ciebie').click(); p.wait_for_timeout(300); p.locator('#grid .card .kb').first.click(); p.locator('.sht [data-a=no]').click(); p.wait_for_timeout(500); assert not any(x.startswith('Kanał A') for x in titles()); assert p.evaluate("JSON.parse(localStorage.getItem('paker-video-fyno'))")==[CH[0]]
        assert not errs,errs; c.close()
    # ktoś nowy: bez historii i konta zostaje „Na czasie”
    c=b.new_context(viewport={'width':1280,'height':720}); p=c.new_page(); p.route('**/*',route); p.add_init_script("localStorage.setItem('paker-lang','pl');localStorage.setItem('paker-video-welcomed','true')"); p.goto(base); p.locator('#grid .card').first.wait_for(); assert 'Dla Ciebie' not in p.locator('.chips').inner_text(); b.close()
print('PASS dla ciebie')
