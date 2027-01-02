"""Menu ustawień (wspolne/paker-theme.js) w prawdziwym Chromium: python tests/test_ustawienia.py [folder ze zrzutami]."""
import sys, re, http.server, threading, functools
from pathlib import Path
from playwright.sync_api import sync_playwright
W = Path(__file__).resolve().parents[1] / 'wspolne'; out = Path(sys.argv[1]) if len(sys.argv) > 1 else None
JS = (W / 'paker-theme.js').read_text(encoding='utf8'); CSS = (W / 'paker-theme.css').read_text(encoding='utf8')
PAGE = '''<!doctype html><html lang="pl"><meta charset=utf-8><meta name=viewport content="width=device-width"><style>body{margin:0;font-family:sans-serif;background:light-dark(#f6f7fa,#0b101b);color:light-dark(#101828,#f3f6fb)}header{height:52px;display:flex;align-items:center;padding:0 12px;background:light-dark(#fff,#141b2a)}</style>
<body><header><b>Program</b>&nbsp;by Paker</header><main>treść</main><script>window.klik=0;%s</script><script src="paker-theme.js" %s></script></body></html>'''
OWN = "window.PakerProgramSettings={mount(p){p.innerHTML='<p>Opcje <button id=opcja>x</button></p>';return()=>{window.sprzatniete=1}}};window.PakerGuide=()=>{window.klik++};"
LANGS = 'en pl de fr es it pt nl cs sk uk ru tr zh'.split()
def serve(route):
    u = route.request.url
    if 'paker-theme.js' in u: return route.fulfill(body=JS, content_type='text/javascript')
    if 'paker-theme.css' in u: return route.fulfill(body=CSS, content_type='text/css')
    if 'pakersoft.com' in u: return route.fulfill(body='ok', content_type='text/html')
    q = u.split('?')[-1]
    route.fulfill(body=PAGE % (OWN if 'own' in q else '', 'data-pomoc="radio"' + (' data-kolor="#3b9eff"' if 'blue' in q else '')), content_type='text/html')
INSIDE = "(()=>{const r=document.querySelector('.ps-box').getBoundingClientRect();return r.left>=0&&r.top>=0&&r.right<=innerWidth+.5&&r.bottom<=innerHeight+.5})()"
with sync_playwright() as p:
    b = p.chromium.launch()
    for (w, h) in ((1100, 720), (390, 780), (780, 360), (320, 480)):
        c = b.new_context(viewport={'width': w, 'height': h}, locale='pl-PL', color_scheme='light'); c.route('**/*', serve); g = c.new_page(); err = []; g.on('pageerror', lambda e: err.append(str(e)))
        g.goto('http://x.test/?own'); g.wait_for_timeout(200); g.click('#paker-settings')
        n = g.locator('.ps-main>.ps-r .ps-n').all_inner_texts(); assert n == ['Wygląd', 'Język', 'Ustawienia programu', 'Jak to działa', 'Strona programu'], (n, err, g.content()[-3000:])
        assert g.locator('.ps-look .ps-v').inner_text() == 'Automatyczny' and g.locator('.ps-lang .ps-v').inner_text() == 'Systemu' and g.evaluate(INSIDE)
        if out: g.screenshot(path=out / f'menu-{w}.png')
        seen = []
        for _ in range(3): g.click('.ps-look'); seen.append((g.locator('.ps-look .ps-v').inner_text(), g.evaluate('document.documentElement.dataset.theme')))
        assert seen == [('Jasny', 'light'), ('Ciemny', 'dark'), ('Automatyczny', 'light')], seen
        g.click('.ps-lang'); assert g.locator('.ps-grid button').count() == 15 and g.evaluate(INSIDE)
        if out: g.screenshot(path=out / f'jezyk-{w}.png')
        g.click('.ps-lang'); assert g.locator('.ps-grid').count() == 0
        g.click('.ps-more'); assert g.locator('#opcja').is_visible() and not g.locator('.ps-look').is_visible() and g.evaluate(INSIDE)
        if out: g.screenshot(path=out / f'program-{w}.png')
        g.click('.ps-h .ps-t'); assert g.locator('.ps-look').is_visible(); g.click('.ps-more'); g.click('.ps-x'); assert g.locator('#paker-set').count() == 0 and g.evaluate('window.sprzatniete') == 1
        g.click('#paker-settings'); g.click('.ps-how'); assert g.evaluate('klik') == 1 and g.locator('#paker-set').count() == 0
        g.click('#paker-settings'); g.keyboard.press('Escape'); assert g.locator('#paker-set').count() == 0
        g.click('#paker-settings'); g.mouse.click(5, h - 5); assert g.locator('#paker-set').count() == 0
        # klawiatura: wejście, zmiana trybu, powrót do koła
        g.focus('#paker-settings'); g.keyboard.press('Enter'); g.keyboard.press('Tab') ; g.focus('.ps-look'); g.keyboard.press('Enter'); assert g.locator('.ps-look .ps-v').inner_text() == 'Jasny'; g.keyboard.press('Escape'); assert g.evaluate('document.activeElement.id') == 'paker-settings'
        # wybór języka zostaje po ponownym otwarciu
        g.click('#paker-settings'); g.click('.ps-lang'); g.click('.ps-grid button:has-text("Deutsch")'); g.wait_for_timeout(400); g.evaluate("document.documentElement.lang='de'"); g.click('#paker-settings'); assert g.locator('.ps-lang .ps-v').inner_text() == 'Deutsch', g.locator('.ps-lang .ps-v').inner_text()
        assert not err, err; c.close()
    # 14 języków: nic nie jest ucięte
    for l in LANGS:
        c = b.new_context(viewport={'width': 340, 'height': 700}, locale=l); c.route('**/*', serve); g = c.new_page(); g.goto('http://x.test/?own'); g.evaluate(f"document.documentElement.lang='{l}'"); g.click('#paker-settings'); g.click('.ps-lang')
        bad = g.evaluate("[...document.querySelectorAll('.ps-n,.ps-v,.ps-grid button span:last-child')].filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>e.textContent)"); assert not bad, (l, bad); c.close()
    # bez własnych ustawień i instrukcji: wspólne okno instrukcji
    c = b.new_context(viewport={'width': 900, 'height': 640}, locale='pl-PL', color_scheme='dark'); c.route('**/*', serve); g = c.new_page(); g.goto('http://x.test/?blue'); g.click('#paker-settings')
    assert g.locator('.ps-more').count() == 0
    if out: g.screenshot(path=out / 'ciemny.png')
    g.click('.ps-how'); assert 'app=radio' in g.locator('#paker-pomoc iframe').get_attribute('src'); b.close()
print('OK menu ustawień')
