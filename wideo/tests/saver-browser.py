"""Telefon: tryb oszczędny i „Słuchaj w YouTube Music” w 14 językach, pionowo i bokiem. Odtwarzacz, dane i most Androida są zastępcze."""
import http.server, threading, pathlib, os, json
from functools import partial
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parents[2]
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), partial(Quiet, directory=str(ROOT))); threading.Thread(target=server.serve_forever, daemon=True).start()
base = f'http://127.0.0.1:{server.server_port}/wideo/'
YT = """window.__cc=[];window.__seek=[];window.__t=1;window.YT={Player:function(id,o){window.__ev=o.events;const p={setPlaybackRate(r){window.__rate=r},getPlaybackRate(){return window.__rate||1},setOption(m,k,v){window.__cc.push(v)},loadModule(){},getPlayerState(){return 1},getCurrentTime(){return window.__t},getDuration(){return 100},getVideoData(){return null},pauseVideo(){},playVideo(){},seekTo(t){window.__seek.push(t);window.__t=t},destroy(){}};setTimeout(()=>o.events.onReady({target:p}),20);return p}};window.onYouTubeIframeAPIReady&&onYouTubeIframeAPIReady()"""
item = lambda n: {'id': 'abcdefghi%02d' % n, 'snippet': {'title': f'Bardzo długi tytuł filmu numer {n}, który nie mieści się w jednym wierszu', 'channelTitle': 'Kanał z dość długą nazwą oficjalną', 'channelId': 'UC123', 'publishedAt': '2026-01-01T00:00:00Z', 'thumbnails': {}, 'description': 'Opis <b>próbny</b>'}, 'contentDetails': {'duration': 'PT3M8S'}, 'statistics': {'viewCount': '564000', 'likeCount': '10', 'commentCount': '355'}}
def route(r):
    u = r.request.url
    if u.startswith(base): return r.fulfill(content_type='application/javascript', body='window.PAKER_VIDEO_CONFIG={API_KEY:"test-only",CLIENT_ID:""};') if '/config.js' in u else r.continue_()
    if 'youtube.com/iframe_api' in u: return r.fulfill(content_type='application/javascript', body=YT)
    if '/commentThreads' in u: return r.fulfill(headers={'access-control-allow-origin': '*'}, json={'items': [{'snippet': {'topLevelComment': {'snippet': {'textDisplay': f'<img src=x onerror=alert(1)> komentarz {n}', 'authorDisplayName': '@a', 'publishedAt': '2026-01-01T00:00:00Z'}}}} for n in range(3)]})
    if '/youtube/v3/' in u: return r.fulfill(headers={'access-control-allow-origin': '*'}, json={'items': [item(n) for n in range(1, 13)]})
    return r.abort()
BRIDGE = "window.__n=[];window.PakerAndroid={isTv:()=>false,immersive(v){__n.push('immersive '+v)},enterPip(){},setWatching(){},setNow(){},openUrl(u){__n.push('url '+u)},openYouTubeMusic(i){__n.push('ytm '+i)},saver(v){__n.push('saver '+v)}};"
with sync_playwright() as pw:
    b = pw.chromium.launch(headless=True, **({'executable_path': os.environ['CHROMIUM_PATH']} if os.environ.get('CHROMIUM_PATH') else {}))
    def start(lang, bridge, w=360, h=780):
        cx = b.new_context(viewport={'width': w, 'height': h}, is_mobile=True, has_touch=True); p = cx.new_page(); p.err = []; p.on('pageerror', lambda e: p.err.append(str(e))); p.route('**/*', route)
        p.add_init_script(f"localStorage.setItem('paker-lang','{lang}');localStorage.setItem('paker-video-welcomed','true');" + bridge); p.goto(base); p.locator('#grid .card .th').first.click(); p.locator('#pbox').wait_for(); p.wait_for_timeout(300); return cx, p
    box = lambda p, s: p.evaluate("s=>{const r=document.querySelector(s).getBoundingClientRect();return [r.left,r.top,r.right,r.bottom]}", s)
    def saver_ok(p, w, h, where):
        a, c = box(p, '#pbox'), box(p, '#saver')
        assert a[0] >= -.5 and a[1] >= 0 and a[2] <= w + .5 and a[3] <= h and a[2] - a[0] >= 200 and a[3] - a[1] >= 200, (where, a)
        assert c[1] >= a[3] or c[0] >= a[2], ('przycisk zasłania film', where, a, c); assert c[3] <= h, (where, c)
        assert p.evaluate("(()=>{const r=document.querySelector('#pbox').getBoundingClientRect();return [[5,5],[r.width/2,r.height/2],[r.width-5,r.height-5]].every(([x,y])=>document.querySelector('#pbox').contains(document.elementFromPoint(r.left+x,r.top+y)))})()"), ('coś leży na filmie', where)
    def hold(p):
        p.locator('#saver button').dispatch_event('pointerdown'); p.locator('#saver').wait_for(state='detached')
    for lang in 'pl en de fr es it pt nl cs sk uk ru tr zh'.split():
        cx, p = start(lang, BRIDGE)
        p.locator('#mSet').click(); assert p.evaluate("[...document.querySelectorAll('.sht button')].every(e=>e.scrollWidth<=e.clientWidth+1)&&document.querySelector('.sht').getBoundingClientRect().bottom<=innerHeight"), lang
        p.screenshot(path=f'/tmp/menu-{lang}.png') if lang in ('pl', 'de') else None
        p.locator('[data-r=ytm]').click(); p.locator('[data-go]').wait_for(); assert not p.evaluate("__n.some(x=>x.startsWith('ytm'))"); p.screenshot(path=f'/tmp/ytm-{lang}.png') if lang == 'pl' else None
        p.locator('[data-go]').click(); p.locator('.sht').wait_for(state='detached'); assert p.evaluate("__n.includes('ytm abcdefghi01')"), lang
        p.locator('#mSet').click(); p.locator('[data-r=ytm]').click(); p.locator('.sht').wait_for(state='detached'); assert p.evaluate("__n.filter(x=>x==='ytm abcdefghi01').length") == 2, 'wyjaśnienie tylko za pierwszym razem'
        p.locator('#mSet').click(); p.locator('[data-r=saver]').click(); p.locator('#saver').wait_for(); p.wait_for_timeout(100); assert p.evaluate("__n.at(-1)") == 'saver true'; saver_ok(p, 360, 780, lang)
        if lang == 'pl':
            p.screenshot(path='/tmp/saver.png')
            p.evaluate("tvKey('next')"); p.wait_for_timeout(500); assert p.locator('#saver').is_visible() and not p.evaluate("__n.includes('saver false')"); saver_ok(p, 360, 780, 'następny film')
            p.locator('#saver button').dispatch_event('pointerdown'); p.wait_for_timeout(200); p.locator('#saver button').dispatch_event('pointerup'); p.wait_for_timeout(900); assert p.locator('#saver').is_visible(), 'krótkie dotknięcie nie wychodzi'
        hold(p); p.wait_for_timeout(100); assert p.evaluate("__n.includes('saver false')") and p.locator('#pbox').is_visible() and p.locator('#mSet').is_visible()
        p.locator('#mSet').click(); p.locator('[data-r=saver]').click(); p.locator('#saver').wait_for(); p.go_back(); p.locator('#saver').wait_for(state='detached'); assert p.locator('#pbox').is_visible()
        p.locator('#mSet').click(); p.locator('[data-r=saver]').click(); p.locator('#saver').wait_for(); p.evaluate('onPip(true)'); assert not p.locator('#saver').count(); p.evaluate('onPip(false)'); p.go_back(); p.wait_for_timeout(200)
        p.locator('#mBack').click(); p.locator('#grid .card').first.wait_for(); assert not p.err, p.err; cx.close()
    # telefon bokiem
    cx, p = start('pl', BRIDGE, 780, 360); p.evaluate("document.querySelector('#wSaver').click()"); p.locator('#saver').wait_for(); p.wait_for_timeout(200); saver_ok(p, 780, 360, 'bokiem'); p.screenshot(path='/tmp/saver-bok.png'); assert not p.err, p.err; cx.close()
    # przeglądarka i starszy program: bez trybu oszczędnego, YouTube Music zwykłym adresem
    old = BRIDGE.replace(",openYouTubeMusic(i){__n.push('ytm '+i)},saver(v){__n.push('saver '+v)}", '')
    cx, p = start('pl', old); p.locator('#mSet').click(); assert not p.locator('[data-r=saver]').count(); p.locator('[data-r=ytm]').click(); p.locator('[data-go]').click(); p.wait_for_function("__n.some(x=>x==='url https://music.youtube.com/watch?v=abcdefghi01')"); cx.close()
    b.close()
print('Tryb oszczędny i YouTube Music w 14 językach OK')
