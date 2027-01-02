"""Klika menu ustawień w prawdziwym programie (szeroko i jak na telefonie): python tests/klik_ustawienia.py <folder web>::<nazwa>[::strona.html] …
Zrzuty trafiają do folderu z ZRZUTY (domyślnie ./zrzuty). Programy, które bez okna Electron nie startują do końca, mogą tu pokazać ZLE przy instrukcji."""
import os,sys,re,threading,http.server,functools
from playwright.sync_api import sync_playwright
OUT=os.environ.get('ZRZUTY','zrzuty'); os.makedirs(OUT,exist_ok=True)
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
H.extensions_map.update({'.mjs':'text/javascript','.js':'text/javascript','.wasm':'application/wasm'})
def go(p,d,name,pg='index.html'):
    s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=d)); threading.Thread(target=s.serve_forever,daemon=True).start()
    b=p.chromium.launch(); res=[]
    for w,h in ((1100,720),(390,780)):
        c=b.new_context(viewport={'width':w,'height':h},locale='pl-PL',color_scheme='light',service_workers='block'); g=c.new_page()
        g.route(re.compile(r'^https?://(?!127\.0\.0\.1)'),lambda r:r.fulfill(body='<html></html>',content_type='text/html') if 'pakersoft.com/pomoc' in r.request.url else r.abort())
        try:
            g.goto(f'http://127.0.0.1:{s.server_port}/{pg}',wait_until='domcontentloaded'); g.wait_for_timeout(1500)
            J="document.getElementById('paker-settings').click()"; op=lambda:(g.evaluate("document.getElementById('paker-set')||"+J),g.wait_for_timeout(120))
            vis=g.evaluate("(()=>{const e=document.getElementById('paker-settings');return e?e.offsetWidth:-1})()"); 
            if vis==-1: res.append('BRAK KOŁA'); continue
            op(); rows=g.evaluate("[...document.querySelectorAll('.ps-main>*')].map(e=>e.classList.contains('ps-r')?e.className.replace('ps-r ps-','').replace(' ps-t',''):'part')")
            inb=g.evaluate("(()=>{const r=document.querySelector('.ps-box').getBoundingClientRect();return r.left>=0&&r.top>=0&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1&&getComputedStyle(document.querySelector('.ps-box')).position==='absolute'})()")
            g.screenshot(path=f'{OUT}/{name}-{w}.png'); seq=[]
            for _ in range(3): op(); g.evaluate("document.querySelector('.ps-look').click()"); g.wait_for_timeout(200); seq.append(g.evaluate("(document.querySelector('.ps-look .ps-v')||{textContent:'ZAMKNIĘTE'}).textContent+'/'+document.documentElement.dataset.theme"))
            op(); g.evaluate("document.querySelector('.ps-lang').click()"); n=g.evaluate("document.querySelectorAll('.ps-grid button').length")
            own='-'
            if 'more' in rows: op(); g.evaluate("document.querySelector('.ps-more').click()"); g.wait_for_timeout(200); own=g.evaluate("document.querySelector('.ps-own')?document.querySelector('.ps-own').textContent.trim().length:typeof PakerMoreSettings=='function'||typeof PakerProgramSettings=='object'?'osobne okno':0"); g.evaluate("(document.querySelector('#paker-set .ps-x')||{click(){}}).click()")
            how='-'
            if 'how' in rows: op(); g.evaluate("document.querySelector('.ps-how').click()"); g.wait_for_timeout(400); how=g.evaluate("[...document.querySelectorAll('iframe')].some(f=>f.src.includes('pomoc')&&f.offsetWidth>50)")
            ok=inb and seq[-1].startswith('Automatyczny') and n>=13 and how is True and own!=0
            res.append(('OK ' if ok else 'ZLE ')+f"{w} {rows} okno={inb} {'' if ok else seq} jezyki={n} program={own} instrukcja={how}"+('' if vis else ' KOŁO UKRYTE'))
        except Exception as e: res.append('ZLE '+str(e)[:160])
        c.close()
    b.close(); s.shutdown(); print('##',name,'\n   '+'\n   '.join(res),flush=True)
if __name__=='__main__':
    with sync_playwright() as p:
        for a in sys.argv[1:]: d,n,*q=a.split('::'); go(p,d,n,*q)
