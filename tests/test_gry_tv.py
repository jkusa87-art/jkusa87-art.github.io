"""Gry na telewizorze (Chromium udający Android TV): plansza mieści się w oknie, a gry „na palec” da się przejść samym pilotem."""
import functools, http.server, os, threading
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); H = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=root)); threading.Thread(target=H.serve_forever, daemon=True).start()
UA = 'Mozilla/5.0 (Linux; Android 11; Chromecast) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0 Safari/537.36'; SHOT = os.environ.get('SHOTS'); errs = []
KEY = {'U': 'ArrowUp', 'D': 'ArrowDown', 'L': 'ArrowLeft', 'R': 'ArrowRight'}
with sync_playwright() as pw:
    b = pw.chromium.launch(); c = b.new_context(user_agent=UA, viewport={'width': 960, 'height': 540}, locale='pl-PL', service_workers='block'); c.route(lambda u: '127.0.0.1' not in u, lambda r: r.abort()); p = c.new_page(); p.on('pageerror', lambda e: errs.append(str(e)))
    base = f'http://127.0.0.1:{H.server_port}/gry/index.html'; p.goto(base); p.wait_for_timeout(500); ids = p.evaluate('GAMES.map(g=>g.id)')
    def game(g): p.goto('about:blank'); p.goto(base + '#' + g); p.wait_for_timeout(450)
    def press(s):
        for k in s: p.keyboard.press(KEY.get(k, 'Enter' if k == 'O' else k)); p.wait_for_timeout(25)
    cur = "(()=>{const e=document.querySelector('.tvcur');return e&&[+(e.dataset.r??e.dataset.i),+(e.dataset.c??e.dataset.j??0)]})()"
    def to(r, col): # strzałkami do pola
        for _ in range(60):
            a = p.evaluate(cur); assert a, 'brak zaznaczenia'
            if a == [r, col]: return
            press('D' if a[0] < r else 'U' if a[0] > r else 'R' if a[1] < col else 'L')
        raise AssertionError(('nie doszedł', a, r, col))
    for size in ((960, 540), (1280, 720)): # każda plansza w całości w oknie
        p.set_viewport_size({'width': size[0], 'height': size[1]})
        for g in ids:
            game(g); press('D'); p.wait_for_timeout(120); r = p.evaluate("(()=>{const c=document.querySelector('.cbox canvas');if(!c)return null;const q=c.getBoundingClientRect(),m=main.getBoundingClientRect();return [q.top>=m.top-1,q.bottom<=innerHeight+1,main.scrollHeight<=main.clientHeight+1,Math.round(q.height)]})()")
            assert r is None or all(r[:3]), (g, size, r)
            if SHOT and g == 'tanki' and size[0] == 960: p.screenshot(path=SHOT + '/tv-tanki.png')
    p.set_viewport_size({'width': 960, 'height': 540})
    # wyszukiwanie słów: wszystkie słowa samym pilotem
    game('wyszukiwanie'); press('D'); assert p.evaluate(cur), 'plansza bez zaznaczenia'
    ws = p.evaluate("""(()=>{const g=[];document.querySelectorAll('[data-r]').forEach(e=>{(g[+e.dataset.r]??=[])[+e.dataset.c]=e.textContent});const L=[...document.querySelectorAll('.gwrap>div:nth-child(2)>span')].map(e=>e.textContent),o=[];
      for(const w of L){let f=null;for(let r=0;r<12&&!f;r++)for(let c=0;c<12&&!f;c++)for(const [a,b] of [[0,1],[1,0],[1,1],[-1,1],[0,-1],[-1,0],[-1,-1],[1,-1]]){let ok=true;for(let i=0;i<w.length;i++)if((g[r+a*i]||[])[c+b*i]!==w[i]){ok=false;break}if(ok){f=[r,c,r+a*(w.length-1),c+b*(w.length-1)];break}}o.push(f)}return o})()"""); assert len(ws) >= 8 and all(ws), ws
    for i, (r1, c1, r2, c2) in enumerate(ws):
        to(r1, c1); press('O'); to(r2, c2)
        if SHOT and i == 1: p.screenshot(path=SHOT + '/tv-slowa.png')
        press('O'); p.wait_for_timeout(40)
        assert f'{i + 1}/' in p.inner_text('#info'), (i, p.inner_text('#info'))
    p.wait_for_timeout(400); assert p.is_visible('#modal'); print('wyszukiwanie słów: OK')
    # z brzegu planszy do przycisków i z powrotem
    game('wyszukiwanie'); press('D'); press('U' * 14); assert p.evaluate("document.activeElement.tagName") == 'BUTTON', p.evaluate('document.activeElement.outerHTML.slice(0,80)'); press('D'); assert p.evaluate(cur)
    # nonogram: OK maluje pole; pętla: linia między sąsiednimi polami
    game('nonogram'); press('D'); n = p.evaluate(cur); press('O'); assert 'gradient' in p.evaluate("document.querySelector('.tvcur').style.background"); press('R'); assert p.evaluate(cur) != n
    game('flow'); press('D'); e = p.evaluate("[...document.querySelectorAll('[data-i]')].map((e,i)=>e.firstElementChild&&e.firstElementChild.style.width==='70%'?i:-1).filter(i=>i>=0)"); N = 6; i0 = e[0]
    for _ in range(40):
        a = p.evaluate(cur)[0]
        if a == i0: break
        press('D' if a // N < i0 // N else 'U' if a // N > i0 // N else 'R' if a < i0 else 'L')
    press('O'); assert p.evaluate("document.querySelectorAll('[data-tvboard].tvhold').length") == 1; moved = False
    for k in 'RDLU':
        press(k)
        if p.evaluate("[...document.querySelectorAll('[data-i]')].filter(e=>e.style.background&&!/44, 44, 51/.test(e.style.background)).length") > 1: moved = True; break
    assert moved, 'linia się nie rysuje'; press('O'); assert p.evaluate(cur); print('nonogram i pętla: OK')
    # pasjans: OK na stosie dobiera kartę
    game('pasjans'); press('D'); before = p.evaluate("localStorage.getItem('gry.pasjans.game')||document.querySelector('#info').textContent")
    p.evaluate("(()=>{const l=[...document.querySelectorAll('.card.down')].map(e=>[e.getBoundingClientRect(),+e.style.zIndex,e]),t=Math.min(...l.map(x=>x[0].top)),s=l.filter(x=>x[0].top<t+2).sort((a,b)=>a[0].left-b[0].left||b[1]-a[1])[0][2];s.tabIndex=-1;s.focus()})()"); u = p.evaluate("document.querySelectorAll('.card:not(.down)').length"); press('O'); p.wait_for_timeout(100); assert p.evaluate("document.querySelectorAll('.card:not(.down)').length") == u + 1; print('karty: OK')
    # tanki: OK strzela także po wybraniu gry pilotem
    game('tanki'); press('O'); p.wait_for_timeout(200); p.keyboard.down('ArrowUp'); p.wait_for_timeout(300); p.keyboard.up('ArrowUp'); assert p.evaluate('document.activeElement===document.body')
    assert errs == [], errs; b.close(); print('Gry na telewizorze: OK')
