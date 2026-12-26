"""Klawiatura telewizora (wspolne/paker-klawiatura.js): otwieranie pilotem, pisanie, znaki narodowe, Wstecz, Enter i formularze. SHOTS=folder zapisuje zrzuty."""
import os, pathlib
from playwright.sync_api import sync_playwright
W = pathlib.Path(__file__).resolve().parents[1] / 'wspolne'; SHOT = os.environ.get('SHOTS')
JS = (W / 'paker-klawiatura.js').read_text('utf-8') + (W / 'paker-pilot.js').read_text('utf-8')
UA = 'Mozilla/5.0 (Linux; Android 12; Box) AppleWebKit/537.36 Chrome/120.0 Safari/537.36'
PAGE = '''<!doctype html><html lang="%s"><body style="background:#223;color:#fff;font:18px sans-serif;margin:20px"><button id=a>Start</button><p><input id=q placeholder="Szukaj stacji"></p><div id=res></div>
<form id=f><input id=u placeholder=Nazwa><input id=p type=password placeholder=Haslo><button>OK</button></form><p><input id=n type=number><input id=m maxlength=3><textarea id=t></textarea><input id=off data-klawiatura=off></p>
<script>window.log=[];q.addEventListener('input',e=>{res.textContent='Wyniki: '+q.value});q.addEventListener('keydown',e=>{if(e.key==='Enter')log.push('enter:'+q.value)});f.addEventListener('submit',e=>{e.preventDefault();log.push('submit:'+u.value+'/'+p.value)});q.addEventListener('change',()=>log.push('change'));addEventListener('popstate',()=>{if(!PakerKlawiatura.busy)log.push('pop')});%s</script></body></html>'''
KEY = "document.querySelector('[data-klawiatura=okno]')"
with sync_playwright() as pw:
    b = pw.chromium.launch(**({'executable_path': os.environ['CHROMIUM_PATH']} if os.environ.get('CHROMIUM_PATH') else {}))
    def start(lang='pl', extra='', touch=False, size=(960, 540)):
        c = b.new_context(user_agent=UA, viewport={'width': size[0], 'height': size[1]}, has_touch=touch, locale=lang); p = c.new_page()
        p.route('**/*', lambda r: r.fulfill(content_type='text/html; charset=utf-8', body=PAGE % (lang, extra))); p.goto('http://tv.test/'); p.add_script_tag(content=JS); return p
    def is_open(p): return p.evaluate(f'!!{KEY}')
    def sel(p): return p.evaluate(f"{KEY}.shadowRoot.querySelector('.f').getAttribute('data-k')")
    def go(p, k): # strzałkami do klawisza, jak na pilocie
        for _ in range(40):
            if sel(p) == k: return p.keyboard.press('Enter')
            d = p.evaluate("""k=>{const r=%s.shadowRoot,a=r.querySelector('.f').getBoundingClientRect(),b=[...r.querySelectorAll('button')].find(x=>x.getAttribute('data-k')===k).getBoundingClientRect();const y=(b.top+b.bottom-a.top-a.bottom)/2,x=(b.left+b.right-a.left-a.right)/2;return Math.abs(y)>8?(y>0?'ArrowDown':'ArrowUp'):(x>0?'ArrowRight':'ArrowLeft')}""" % KEY, k)
            p.keyboard.press(d)
        raise AssertionError('nie da się dojść do ' + k + ', stoi na ' + sel(p))
    val = lambda p, i: p.evaluate(f"document.getElementById('{i}').value")
    def eq(a, b): assert a == b, (a, b)

    p = start(); p.focus('#q'); eq(p.get_attribute('#q', 'inputmode'), 'none'); p.keyboard.press('Enter'); assert is_open(p); eq(sel(p), 'ca')
    for k in ('cr', 'cm', 'cf'): go(p, k)
    eq(val(p, 'q'), 'rmf'); eq(p.inner_text('#res'), 'Wyniki: rmf'); go(p, 'c '); go(p, 'set'); go(p, 'c2'); go(p, 'set'); go(p, 'set'); go(p, 'more'); go(p, 'cż'); eq(val(p, 'q'), 'rmf 2ż')
    if SHOT: p.screenshot(path=SHOT + '/more.png')
    go(p, 'set'); go(p, 'del'); go(p, 'up'); go(p, 'cb'); go(p, 'cb'); eq(val(p, 'q'), 'rmf 2Bb')
    if SHOT: p.screenshot(path=SHOT + '/pl.png')
    eq(p.evaluate('log'), []); go(p, 'go'); p.wait_for_timeout(200); assert not is_open(p); eq(p.evaluate('log'), ['change', 'enter:rmf 2Bb'])
    # Wstecz: tylko zamyka klawiaturę, program tego nie widzi
    p.keyboard.press('Enter'); assert is_open(p); p.evaluate('history.back()'); p.wait_for_timeout(200); assert not is_open(p); eq(p.evaluate('log.length'), 2); eq(val(p, 'q'), 'rmf 2Bb')
    p.keyboard.press('Enter'); p.keyboard.press('Escape'); p.wait_for_timeout(200); assert not is_open(p); eq(p.evaluate('log.length'), 2)
    # formularz: Dalej przechodzi do hasła, a dopiero ostatnie pole wysyła
    p.focus('#u'); p.keyboard.press('Enter'); go(p, 'cj'); go(p, 'go'); p.wait_for_timeout(200); eq(p.evaluate('document.activeElement.id'), 'p'); p.keyboard.press('Enter'); go(p, 'cx'); go(p, 'cy')
    eq(p.evaluate(f"{KEY}.shadowRoot.querySelector('.q').textContent"), '••'); go(p, 'go'); p.wait_for_timeout(200); eq(p.evaluate('log.slice(-1)[0]'), 'submit:j/xy')
    # liczby, długość, kilka wierszy, wyłączone pole
    p.focus('#n'); p.keyboard.press('Enter'); go(p, 'c4'); go(p, 'c.'); go(p, 'c5'); eq(val(p, 'n'), '4.5'); p.keyboard.press('Escape'); p.wait_for_timeout(100)
    p.focus('#m'); p.keyboard.press('Enter'); [go(p, 'cb') for _ in range(5)]; eq(val(p, 'm'), 'bbb'); go(p, 'clr'); eq(val(p, 'm'), ''); p.keyboard.press('Escape'); p.wait_for_timeout(100)
    p.focus('#t'); p.keyboard.press('Enter'); go(p, 'ca'); go(p, 'nl'); go(p, 'cb'); eq(val(p, 't'), 'a\nb'); p.keyboard.press('Escape'); p.wait_for_timeout(100)
    p.focus('#off'); p.keyboard.press('Enter'); assert not is_open(p)
    # prawdziwa klawiatura: Enter zostaje dla programu
    p.focus('#q'); p.keyboard.type('z'); p.keyboard.press('Enter'); assert not is_open(p); assert p.evaluate('log.slice(-2)')[0].startswith('enter:')
    # program z własnym pakerBack
    p = start(extra="window.pakerBack=()=>{log.push('app');return false};"); p.focus('#q'); p.keyboard.press('Enter'); n = p.evaluate('history.length'); eq(p.evaluate('pakerBack()'), True); assert not is_open(p); eq(p.evaluate('pakerBack()'), False); eq(p.evaluate('log'), ['app']); eq(p.evaluate('history.length'), n)
    # program rysuje pole od nowa w czasie pisania
    p = start(extra="document.addEventListener('input',e=>{if(e.target.id==='q'){const v=e.target.value,n=e.target.cloneNode();n.value=v;e.target.replaceWith(n)}});"); p.focus('#q'); p.keyboard.press('Enter'); go(p, 'cc'); go(p, 'cd'); go(p, 'ce'); eq(val(p, 'q'), 'cde')
    # kliknięcie (kulka albo mysz) też otwiera, a program dostaje o tym znać
    p = start(extra="window.PakerKlawiaturaWstecz=true;addEventListener('paker-klawiatura',e=>log.push(e.detail));"); n = p.evaluate('history.length'); p.click('#q'); assert is_open(p); go(p, 'cw'); eq(val(p, 'q'), 'w'); p.evaluate('PakerKlawiatura.close()'); eq(p.evaluate('log'), [True, False]); eq(p.evaluate('history.length'), n)
    # okienko z „Anuluj” na pierwszym miejscu: Gotowe zatwierdza
    p = start(); p.evaluate("document.body.insertAdjacentHTML('beforeend','<dialog id=d><form method=dialog><input id=di><button value=delete>Usuń</button><button value=no>Anuluj</button><button value=ok>OK</button></form></dialog>');d.returnValue='no';d.showModal()"); p.focus('#di'); p.keyboard.press('Enter'); go(p, 'cx'); go(p, 'go'); p.wait_for_timeout(200); eq(p.evaluate('[d.open,d.returnValue,di.value]'), [False, 'ok', 'x'])
    # telefon: klawiatura systemowa zostaje, chiński też
    p = start(touch=True); p.click('#q'); assert not is_open(p); p.focus('#q'); eq(p.get_attribute('#q', 'inputmode'), None); p.keyboard.press('Enter'); assert not is_open(p)
    p = start('zh'); p.focus('#q'); p.keyboard.press('Enter'); assert not is_open(p)
    # każdy język i ekran: wszystko mieści się w oknie i w klawiszach
    for lang in 'pl en de fr es it pt nl cs sk uk ru tr'.split():
        for size in ((960, 540), (1280, 720), (1920, 1080)):
            p = start(lang, size=size); p.focus('#q'); p.keyboard.press('Enter')
            for step in ('', 'more'):
                if step and not p.evaluate(f"!!{KEY}.shadowRoot.querySelector('[data-k=more]')"): continue
                if step: go(p, step)
                bad = p.evaluate(f"(()=>{{const r={KEY}.shadowRoot,k=r.querySelector('.p').getBoundingClientRect();return [k.top<0||k.left<0||k.right>innerWidth||k.bottom>innerHeight,...[...r.querySelectorAll('button')].filter(b=>{{const i=b.firstChild.getBoundingClientRect(),q=b.getBoundingClientRect();return i.width>q.width||q.right>k.right}}).map(b=>b.textContent)].filter(Boolean)}})()"); eq(bad, [])
            if SHOT and size[0] == 960: p.screenshot(path=f'{SHOT}/{lang}.png')
            p.context.close()
    b.close()
print('Klawiatura telewizora: OK')
