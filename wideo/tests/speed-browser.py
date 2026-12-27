"""Szybkie otwieranie: ostatnia lista od razu, świeża w tle bez przeskakiwania, a program z kopii na urządzeniu – także bez internetu."""
import json, http.server, threading, pathlib, os, time
from functools import partial
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).resolve().parents[2]; net={'on':True,'ver':'','hits':[]}
class Site(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
    def do_GET(self):
        net['hits'].append(self.path)
        if not net['on']: self.send_error(503); return
        p=self.path.split('?')[0]; body=None
        if p=='/wideo/config.js': body=b'window.PAKER_VIDEO_CONFIG={API_KEY:"test-only",CLIENT_ID:""};'
        if p=='/wideo/' and net['ver']: body=(ROOT/'wideo/index.html').read_bytes().replace(b'<body>',b'<body data-nowa="'+net['ver'].encode()+b'">')
        if body is None: return super().do_GET()
        self.send_response(200); self.send_header('Content-Type','text/html; charset=utf-8' if p=='/wideo/' else 'application/javascript'); self.send_header('Content-Length',str(len(body))); self.end_headers(); self.wfile.write(body)
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),partial(Site,directory=str(ROOT))); threading.Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_port}/wideo/'; api={'from':1,'fail':False}
def item(n): return {'id':'abcdefgh%03d'%n,'snippet':{'title':f'Film {n}','channelTitle':'Kanał','channelId':'UC1','publishedAt':'2026-01-01T00:00:00Z','thumbnails':{}},'contentDetails':{'duration':'PT10M'},'statistics':{'viewCount':'5'}}
def route(r):
    u=r.request.url
    if u.startswith(base): return r.continue_()
    if 'googleapis.com/youtube/v3/videos' in u:
        if api['fail']: return r.fulfill(status=500,headers={'access-control-allow-origin':'*'},json={})
        return r.fulfill(headers={'access-control-allow-origin':'*'},json={'items':[item(n) for n in range(api['from'],api['from']+40)]})
    return r.abort()
OLD="for(const k of Object.keys(localStorage))if(k==='paker-video-shelf'){const s=JSON.parse(localStorage[k]);for(const x in s)s[x].at-=%d;localStorage[k]=JSON.stringify(s)}"
with sync_playwright() as pw:
    b=pw.chromium.launch(**({'executable_path':os.environ['CHROMIUM_PATH']} if os.environ.get('CHROMIUM_PATH') else {}))
    for tv in (False,True):
        api.update({'from':1,'fail':False}); c=b.new_context(viewport={'width':1280,'height':720}); p=c.new_page(); errs=[]; p.on('pageerror',lambda e:errs.append(str(e))); p.route('**/*',route)
        p.add_init_script("localStorage.setItem('paker-lang','pl');localStorage.setItem('paker-video-welcomed','true');const f0=window.fetch;window.fetch=async(u,o)=>{if(String(u).includes('googleapis'))await new Promise(r=>setTimeout(r,1200));return f0(u,o)}"); url=base+('?tv=1' if tv else '')
        first=lambda:p.locator('#grid .card').first.inner_text()
        def opened():
            t=time.time(); p.goto(url,wait_until='commit'); p.locator('#grid .card').first.wait_for(); return time.time()-t
        a=opened(); assert 'Film 1' in first() and a>1.1,a
        z=opened(); assert z<1.0,z; print(('telewizor' if tv else 'okno'),f'pierwszy raz {a:.2f} s, następny {z:.2f} s')
        # lista sprzed 10 minut: widać ją od razu, a po chwili nowe filmy na początku
        api['from']=21; p.evaluate(OLD%3600000); z=opened(); assert z<1.0 and 'Film 1\n' in first()+'\n',(z,first()); p.wait_for_function("document.querySelector('#grid .card').innerText.includes('Film 21')",timeout=5000); assert p.locator('#grid .card').count()==40
        # ktoś już przegląda: nic nie skacze, nowe dochodzą na końcu
        api['from']=41; p.evaluate(OLD%3600000); opened()
        if tv: p.keyboard.press('ArrowRight')
        else: p.evaluate("document.querySelector('#grid').scrollTop=500")
        p.wait_for_function("document.querySelectorAll('#grid .card').length===60",timeout=5000); assert 'Film 21' in first(); assert p.evaluate("new Set([...document.querySelectorAll('#grid .card')].map(x=>x.innerText)).size")==60
        # błąd YouTube nie zabiera listy; zbyt stara lista nie jest pokazywana
        api['fail']=True; p.evaluate(OLD%3600000); opened(); p.wait_for_timeout(1800); assert p.locator('#grid .card').count()==40; api['fail']=False
        p.evaluate(OLD%300000000); assert opened()>1.1
        assert not errs,errs; c.close()
    # program z kopii na urządzeniu (bez podmiany adresów: ona wyłącza pamięć podręczną przeglądarki)
    c=b.new_context(viewport={'width':1280,'height':720}); p=c.new_page(); p.add_init_script("const f0=window.fetch;window.fetch=async(u,o)=>String(u).includes('googleapis')?new Response(JSON.stringify({items:"+json.dumps([item(n) for n in range(1,41)])+"})):f0(u,o);window.PakerSwTest=1;localStorage.setItem('paker-lang','pl');localStorage.setItem('paker-video-welcomed','true')")
    p.goto(base); p.evaluate("navigator.serviceWorker.ready.then(()=>1)"); p.locator('#grid .card').first.wait_for()
    net['on']=False; net['hits'].clear(); p.goto(base+'?tv=1'); p.locator('#grid .card').first.wait_for(timeout=5000); assert p.locator('body').evaluate("()=>!!document.querySelector('#app').children.length")
    r=p.goto(base+'auth.html'); assert r.status==503,r.status; net['on']=True # logowanie nigdy nie idzie z kopii
    # nowa wersja: pobiera się w tle, widać ją przy następnym otwarciu
    net['ver']='2'; p.goto(base); assert p.evaluate("document.body.dataset.nowa||''")==''
    for _ in range(40):
        p.wait_for_timeout(500)
        if '"2"' in p.evaluate("caches.open('wideo-1').then(c=>c.match('./')).then(r=>r.text())").split('<body')[1][:20]: break
    p.goto(base); assert p.evaluate("document.body.dataset.nowa")=='2'
    b.close()
print('PASS szybkie otwieranie')
