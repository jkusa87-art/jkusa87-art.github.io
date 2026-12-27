"""Telefon pionowo: ekran filmu bez belek, okna ustawień, pętla, napisy, komentarze i opis w 14 językach. Odtwarzacz i dane są zastępcze."""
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
with sync_playwright() as pw:
    b = pw.chromium.launch(headless=True, **({'executable_path': os.environ['CHROMIUM_PATH']} if os.environ.get('CHROMIUM_PATH') else {}))
    for lang in 'pl en de fr es it pt nl cs sk uk ru tr zh'.split():
        cx = b.new_context(viewport={'width': 360, 'height': 780}, is_mobile=True, has_touch=True); p = cx.new_page(); err = []; p.on('pageerror', lambda e: err.append(str(e))); p.route('**/*', route)
        p.add_init_script(f"localStorage.setItem('paker-lang','{lang}');localStorage.setItem('paker-video-welcomed','true')"); p.goto(base); p.locator('#grid .card .th').first.click(); p.locator('#mCom').wait_for()
        assert p.evaluate("document.documentElement.scrollWidth<=innerWidth"), lang
        assert p.evaluate("Math.round(document.querySelector('#pbox').getBoundingClientRect().top)") == 0, 'film ma zaczynać się od góry'
        for s in ('header', '#nav', '#paker-ad', '.info'): assert not p.locator(s).first.is_visible(), s
        assert p.locator('#mCom').inner_text().count('komentarz') == 3 and not p.locator('#mCom img[src=x]').count()
        def fits(): assert p.evaluate("[...document.querySelectorAll('.sht button')].every(e=>e.scrollWidth<=e.clientWidth+1)&&document.querySelector('.sht').getBoundingClientRect().bottom<=innerHeight"), lang
        p.locator('#mSet').click(); fits(); p.locator('[data-r=cc]').click(); assert p.evaluate("localStorage.getItem('paker-video-cc')") == 'true'; p.locator('[data-r=cc]').click(); assert p.evaluate("Object.keys(__cc.at(-1)).length") == 0
        p.locator('[data-r=rate]').click(); p.locator('[data-v="1.5"]').click(); p.locator('.sht').wait_for(state='detached'); assert p.evaluate('__rate') == 1.5
        p.locator('#mSet').click(); p.locator('[data-r=more]').click(); p.locator('[data-r=loop]').click(); fits(); p.evaluate('__seek=[];__t=99.6'); p.wait_for_function('__seek[0]===0'); p.locator('[data-r=loop]').click(); p.evaluate('__seek=[];__t=99.6'); p.wait_for_timeout(500); assert p.evaluate('__seek.length') == 0
        p.locator('[data-r=sleep]').click(); p.locator('[data-v="30"]').click(); p.locator('.sht').wait_for(state='detached')
        p.locator('#mCom').click(); p.locator('.sht .com').first.wait_for(); p.go_back(); p.locator('.sht').wait_for(state='detached'); assert p.locator('.info #coms').count() == 1 and p.locator('#pbox').is_visible()
        p.locator('#mMeta').click(); assert 'Opis <b>' in p.locator('.fb').inner_text(); p.locator('[data-x]').click(); p.locator('.sht').wait_for(state='detached')
        p.locator('#mBack').click(); p.locator('#grid .card').first.wait_for(); assert p.locator('#nav').is_visible() and p.locator('header').is_visible()
        assert not err, err; cx.close()
    b.close()
print('Telefon: ekran filmu, ustawienia, pętla, napisy, komentarze i opis w 14 językach OK')
