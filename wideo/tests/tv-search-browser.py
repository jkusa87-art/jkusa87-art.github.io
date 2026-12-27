"""Szukanie na telewizorze: spacja z klawiatury w pilocie, literówki, podpowiedzi, mikrofon, daty publikacji na kartach."""
import http.server, threading, pathlib, os, json, urllib.parse as U
from functools import partial
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).resolve().parents[2]; SHOT=os.environ.get('SHOTS')
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT))); threading.Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_port}/wideo/'
SUG={'karolk modzelewski':['karol modzelewski','karol mo'],'litlem big':['little big','little big planet'],'karol modzelewski':['karol modzelewski','karol modzelewski stand up'],'karol m':['karol modzelewski']}
def item(n): return {'id':'abcdefghi%02d'%n,'snippet':{'title':f'Film {n}','channelTitle':'Kanał próbny','channelId':'UC1','publishedAt':'2026-12-%02dT10:00:00Z'%n,'thumbnails':{}},'contentDetails':{'duration':'PT10M'},'statistics':{'viewCount':'56400'}}
def eq(a,b): assert a==b,(a,b)
asked=[]
with sync_playwright() as pw:
    browser=pw.chromium.launch(**({'executable_path':os.environ['CHROMIUM_PATH']} if os.environ.get('CHROMIUM_PATH') else {}))
    page=browser.new_context(viewport={'width':960,'height':540},device_scale_factor=2).new_page(); errs=[]; page.on('pageerror',lambda e:errs.append(str(e)))
    def route(r):
        u=r.request.url; q=U.parse_qs(U.urlparse(u).query)
        if u.startswith(base): return r.fulfill(content_type='application/javascript',body='window.PAKER_VIDEO_CONFIG={API_KEY:"test-only",CLIENT_ID:""};') if '/config.js' in u else r.continue_()
        if 'suggestqueries.google.com' in u: return r.fulfill(content_type='text/javascript',body='window.google&&0;%s(%s)'%(q['callback'][0],json.dumps([q['q'][0],[[x,0,[512]] for x in SUG.get(q['q'][0],[])],{}])))
        if 'googleapis.com/youtube/v3/' in u:
            l=[item(n) for n in (3,9,5,7,1,8)]
            if '/search?' in u: asked.append(q['q'][0]); l=[{**x,'id':{'kind':'youtube#video','videoId':x['id']}} for x in l]
            if '/playlistItems?' in u: l=[{**x,'contentDetails':{'videoId':x['id'],'videoPublishedAt':x['snippet']['publishedAt']}} for x in l]
            if '/channels?' in u: l=[{'id':'UC1','snippet':{'title':'KAROL MODZELEWSKI - kanał oficjalny','thumbnails':{}},'statistics':{}}]
            if '/videos?' in u: l[3]['contentDetails']={'duration':'PT20S'} # krótki zwykły film: w zakładce Wideo kanału zostaje
            return r.fulfill(headers={'access-control-allow-origin':'*'},json={'items':l})
        return r.abort()
    page.route('**/*',route)
    page.add_init_script("""localStorage.setItem('paker-lang','pl');localStorage.setItem('paker-video-welcomed','true');if(!localStorage.getItem('paker-video-history'))localStorage.setItem('paker-video-history',JSON.stringify([{kind:'video',id:'aaaaaaaaaaa',title:'x',chId:'UC1',ch:'KAROL MODZELEWSKI - kanał oficjalny'},{kind:'video',id:'aaaaaaaaaab',title:'y',chId:'UC2',ch:'Little Big'}]));
      window.__v=[];window.PakerAndroid={isTv:()=>true,voice:(a,b)=>window.__v.push(a+' '+b)};""")
    page.goto(base+'?tv=1'); page.locator('#grid .card').first.wait_for()
    text=lambda: page.locator('.tvq span').inner_text(); left=lambda: page.locator('.tvsg span').all_inner_texts()
    page.click('[data-r=tvs]'); page.locator('.tvkb').wait_for(); page.keyboard.type('karol'); page.locator('.tvkb [data-a=del]').focus()
    page.keyboard.press(' '); page.keyboard.press('m'); eq(text(),'karol m') # spacja przy zaznaczonym ⌫ pisze odstęp
    page.keyboard.press('Backspace'); eq(text().strip(),'karol'); page.locator('.tvkb [data-a=clr]').click(); eq(text(),'Szukaj w YouTube')
    page.keyboard.type('litlembig'); assert 'Little Big' in left(),left() # kanał z tego urządzenia od razu
    page.wait_for_function("[...document.querySelectorAll('.tvsg [data-q]')].some(x=>x.textContent.trim()==='little big')")
    page.click('.tvkb [data-a=clr]'); page.keyboard.type('karolkmodzelewski'); page.wait_for_function("[...document.querySelectorAll('.tvsg [data-q]')].some(x=>x.textContent.trim()==='karol modzelewski')"); eq(left()[0],'KAROL MODZELEWSKI - kanał oficjalny')
    if SHOT: page.screenshot(path=f'{SHOT}/tv-szukaj.png')
    page.click('.tvkb [data-a=go]'); page.locator('[data-exact]').wait_for(); page.locator('#grid .card').first.wait_for(); eq(asked,['karol modzelewski']); assert '„karol modzelewski”' in page.locator('#lh h2').inner_text()
    assert ' · Kanał próbny' in page.locator('#grid .card small').first.inner_text(),page.locator('#grid .card small').first.inner_text()
    if SHOT: page.screenshot(path=f'{SHOT}/tv-wyniki.png')
    page.click('[data-exact]'); page.wait_for_function("document.querySelector('#lh h2').textContent.includes('karolkmodzelewski')"); page.locator('#grid .card').first.wait_for(); eq(asked[-1],'karolkmodzelewski'); eq(page.locator('[data-exact]').count(),0)
    # kanał: od najnowszego, z datą
    page.click('[data-r=tvs]'); page.click('.tvkb [data-a=clr]'); page.click('.tvsg [data-ch=UC1]'); page.wait_for_function("document.querySelector('#lh h2')&&/MODZELEWSKI/.test(document.querySelector('#lh h2').textContent)&&document.querySelectorAll('#grid .card').length>5")
    eq([x.split()[1] for x in page.locator('#grid .card b').all_inner_texts()],['9','8','7','5','3','1']); s=page.locator('#grid .card small').first.inner_text(); assert '2026' in s and '56' in s,s
    if SHOT: page.screenshot(path=f'{SHOT}/tv-kanal.png')
    # mikrofon: okno, Wstecz zamyka, wynik szuka
    page.click('[data-r=tvs]'); page.click('.tvkb [data-a=mic]'); page.locator('.vbox').wait_for(); eq(page.evaluate('__v')[0],'start pl-PL')
    if SHOT: page.screenshot(path=f'{SHOT}/tv-glos.png')
    eq(page.evaluate('tvBack()'),True); eq(page.locator('.vbox').count(),0); eq(page.locator('.tvkb').count(),1)
    page.click('.tvkb [data-a=mic]'); page.evaluate("pakerSpeech({final:'Karol Modzelewski'})"); page.wait_for_function("document.querySelector('#lh h2')&&document.querySelector('#lh h2').textContent.includes('Karol Modzelewski')"); page.wait_for_timeout(300); eq(asked[-1],'Karol Modzelewski')
    eq(errs,[]); browser.close()
print('Szukanie na telewizorze: OK')
