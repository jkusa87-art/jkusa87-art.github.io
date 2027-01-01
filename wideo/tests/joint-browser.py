"""Filmy i muzyka w przeglądarce: zakładka Muzyka otwiera własną muzykę nad filmami, granie trwa po powrocie, a serwisy otwierają się w osobnej karcie."""
import http.server, io, math, os, pathlib, struct, threading, wave
from functools import partial
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parents[2]; SHOTS = os.environ.get('SHOTS')
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args): pass
server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), partial(Quiet, directory=str(ROOT))); threading.Thread(target=server.serve_forever, daemon=True).start()
base = f'http://127.0.0.1:{server.server_port}/'
b = io.BytesIO(); w = wave.open(b, 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(8000); w.writeframes(b''.join(struct.pack('<h', int(3000 * math.sin(i / 4))) for i in range(8000 * 40))); w.close(); SONG = b.getvalue()
def route(r):
    u = r.request.url
    if u.startswith(base):
        return r.fulfill(content_type='application/javascript', body='window.PAKER_VIDEO_CONFIG={API_KEY:"test-only",CLIENT_ID:""};') if '/wideo/config.js' in u else r.continue_()
    if 'www.googleapis.com/youtube/v3/' in u: return r.fulfill(status=200, headers={'access-control-allow-origin': '*'}, json={'items': []})
    return r.abort()
with sync_playwright() as p:
    br = p.chromium.launch(executable_path=os.environ.get('CHROME_BIN') or None, args=['--autoplay-policy=no-user-gesture-required'])
    for size, mobile in (((1200, 760), False), ((390, 780), True)):
        ctx = br.new_context(viewport={'width': size[0], 'height': size[1]}, locale='pl-PL', has_touch=mobile, is_mobile=mobile, service_workers='block'); ctx.route('**/*', route)
        ctx.add_init_script("localStorage.setItem('paker-lang','pl');localStorage.setItem('paker-video-welcomed','true');localStorage.setItem('paker-video-first','true');")
        page = ctx.new_page(); errors = []; page.on('pageerror', lambda e: errors.append(str(e))); page.goto(base + 'wideo/'); page.wait_for_selector('#nav'); page.wait_for_timeout(900)
        if page.locator('#fGo').count(): page.locator('#fGo').click()
        assert page.title() == 'Całe Twoje Wideo i Muzyka by Paker', page.title()
        page.locator('.nmz').click(); mz = page.frame_locator('#mz'); mz.locator('#tabs [data-a=video]').wait_for()
        with page.expect_file_chooser() as fc: mz.locator('body').evaluate("() => { window.paker.addFiles(); }")
        fc.value.set_files([{'name': 'Pierwszy.wav', 'mimeType': 'audio/wav', 'buffer': SONG}, {'name': 'Drugi.wav', 'mimeType': 'audio/wav', 'buffer': SONG}])
        mz.locator('#tabs [data-k=trk]').click(); mz.get_by_text('Drugi', exact=True).first.wait_for()
        if SHOTS: page.screenshot(path=f'{SHOTS}/razem-{size[0]}.png')
        frame = next(f for f in page.frames if '/muzyka/' in f.url); mz.get_by_text('Drugi', exact=True).first.dblclick()
        sound = "() => navigator.mediaSession.playbackState + '|' + ((navigator.mediaSession.metadata || {}).title || '')"
        for _ in range(40):
            if 'Drugi' in frame.evaluate(sound): break
            page.wait_for_timeout(100)
        assert 'Drugi' in frame.evaluate(sound), frame.evaluate(sound)
        # „Wideo” wraca do filmów, a muzyka zostaje; drugi raz otwiera się ta sama strona
        frame.evaluate("() => { window.__same = 1; }"); mz.locator('#tabs [data-a=video]').click(); page.locator('#mz').wait_for(state='hidden'); assert page.locator('.nmz').is_visible(); assert 'Drugi' in frame.evaluate(sound)
        page.locator('.nmz').click(); page.locator('#mz').wait_for(state='visible'); assert frame.evaluate('() => window.__same') == 1
        page.go_back(); page.locator('#mz').wait_for(state='hidden'); assert '/wideo/' in page.url
        # serwis muzyczny otwiera się w osobnej karcie
        page.locator('#nav [data-v=sites]').click(); page.locator('[data-music=spotify]').first.wait_for()
        with ctx.expect_page() as extra: page.locator('[data-music=spotify]').first.click()
        extra.value.close(); assert page.locator('#mz').is_hidden(); page.locator('[data-music=mine]').first.click(); page.locator('#mz').wait_for(state='visible'); mz.locator('#tabs [data-k=trk].on').wait_for()
        assert not errors, errors
        # sama strona muzyki: „Wideo” prowadzi do filmów
        solo = ctx.new_page(); solo.goto(base + 'muzyka/'); solo.locator('#tabs [data-a=video]').click(); solo.wait_for_url('**/wideo/**'); ctx.close()
    br.close()
print('PASS filmy i muzyka w przeglądarce')
