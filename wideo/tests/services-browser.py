"""Real Chromium exercises the actual Wideo UI with isolated network/native fixtures.
Player initialization and policy callbacks are exercised, not actual media playback."""
import http.server, threading, pathlib, os
from functools import partial
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parents[2]
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args): pass
server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), partial(Quiet, directory=str(ROOT)))
threading.Thread(target=server.serve_forever, daemon=True).start()
base = f'http://127.0.0.1:{server.server_port}/wideo/'
languages = 'pl en de fr es it pt nl cs sk uk ru tr zh'.split()
sites = [
    ('twitch','Twitch','https://www.twitch.tv/'),
    ('vimeo','Vimeo','https://vimeo.com/'),
    ('dailymotion','Dailymotion','https://www.dailymotion.com/'),
    ('peertube','PeerTube','https://sepiasearch.org/'),
    ('archive','Archive.org','https://archive.org/details/movies'),
    ('tvp','TVP VOD','https://vod.tvp.pl/'),
    ('cda','CDA','https://www.cda.pl/'),
    ('player','Player.pl','https://www.player.pl/'),
    ('netflix','Netflix','https://www.netflix.com/'),
    ('hbomax','HBO Max','https://www.hbomax.com/'),
    ('disney','Disney+','https://www.disneyplus.com/'),
    ('prime','Prime Video','https://www.primevideo.com/'),
]
ICONS = {'on': False, 'seen': []}
def route(r):
    u = r.request.url
    if u.startswith(base):
        if '/config.js' in u:
            return r.fulfill(content_type='application/javascript', body='window.PAKER_VIDEO_CONFIG={API_KEY:"test-only",CLIENT_ID:""};')
        return r.continue_()
    if 'www.googleapis.com/youtube/v3/' in u:
        snippet={'title':'Fixture Pezet','channelTitle':'Fixture channel','channelId':'UC123','publishedAt':'2026-01-01T00:00:00Z','thumbnails':{}}
        item={'id':{'kind':'youtube#video','videoId':'abcdefghijk'},'snippet':snippet} if '/search?' in u else {'id':'abcdefghijk','snippet':snippet,'contentDetails':{'duration':'PT2M'},'statistics':{'viewCount':'5'}}
        return r.fulfill(status=200,headers={'access-control-allow-origin':'*'},json={'items':[item]})
    if u == 'https://www.youtube.com/iframe_api':
        return r.fulfill(content_type='application/javascript',body="""window.YT={Player:function(id,config){
            window.__playerConfig={id,videoId:config.videoId,origin:config.playerVars.origin};
            window.__playerEvents=config.events;
            this.destroy=()=>window.__destroyed=true;
            this.getPlayerState=()=>2;
            this.getCurrentTime=()=>0;
            this.getDuration=()=>120;
            this.pauseVideo=()=>window.__paused=true;
        }}; window.onYouTubeIframeAPIReady();""")
    if ICONS['on'] and (u.endswith('/favicon.ico') or 'google.com/s2/favicons' in u):
        ICONS['seen'].append(u)
        # Netflix nie oddaje ikony ze swojej strony, więc ma ją dać usługa zapasowa
        if 'netflix.com/favicon.ico' in u: return r.abort()
        return r.fulfill(content_type='image/png', body=(ROOT/'img/video.png').read_bytes())
    return r.abort()
def open_page(browser,lang,theme,width,height,mode='web'):
    p=browser.new_page(viewport={'width':width,'height':height},has_touch=mode.startswith('android'))
    p.route('**/*',route)
    p.add_init_script(f"""localStorage.setItem('paker-lang','{lang}');localStorage.setItem('paker-theme','{theme}');
      localStorage.setItem('paker-video-welcomed','true');
      window.__launches=[];window.open=(...args)=>window.__launches.push(['web',...args]);
      const mode='{mode}';
      if(mode==='desktop'||mode==='desktop-legacy'){{window.paker={{openExternal:(u)=>window.__launches.push(['external',u])}};if(mode==='desktop')window.paker.openSite=(u,i)=>window.__launches.push(['site',u,i]);}}
      if(mode==='android'||mode==='android-legacy'){{window.PakerAndroid={{openUrl:(u)=>window.__launches.push(['external',u]),setLang:()=>{{}}}};if(mode==='android')window.PakerAndroid.openSite=(u,i)=>window.__launches.push(['site',u,i]);}}
    """)
    p.goto(base,wait_until='domcontentloaded')
    p.locator('#grid .card').first.wait_for()
    p.locator('#paker-bar').wait_for()
    return p
def geometry(p,lang,theme,w,h):
    phone=w<=720
    data=p.evaluate("""(phone) => {
      const sel=phone?['.video-brand .logo','.video-brand .ttl h1','#serviceTrigger','#sOpen','#paker-bar']:['#ham','.video-brand .logo','.video-brand .ttl h1','#serviceTrigger','#sf','#acct','#paker-bar'];
      const box = s => { const r=document.querySelector(s).getBoundingClientRect();return [Math.round(r.left),Math.round(r.top),Math.round(r.right),Math.round(r.bottom)]};
      const r=sel.map(box);
      const overlaps=[];for(let i=0;i<r.length;i++)for(let j=i+1;j<r.length;j++){let a=r[i],b=r[j];if(Math.min(a[2],b[2])-Math.max(a[0],b[0])>1&&Math.min(a[3],b[3])-Math.max(a[1],b[1])>1)overlaps.push([sel[i],sel[j],a,b]);}
      const outside=r.filter(x=>x[0]<-1||x[2]>innerWidth+1||x[3]>innerHeight+1||x[2]<=x[0]||x[3]<=x[1]);
      const hits=(phone?['#serviceTrigger','#sOpen','#paker-settings','#nav [data-v=home]','#nav [data-v=sites]','#nav [data-v=subs]',(window.paker||window.PakerAndroid)?'#nav [data-v=playlists]':'#nav [data-music]','#nav [data-v=me]']:['#ham','#serviceTrigger','#q','#sf .ib','#acct button','#paker-settings']).map(s=>{const el=document.querySelector(s);const b=el.getBoundingClientRect();return [s,el.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)),b.width]});
      return {overlaps,outside,hits,theme:document.documentElement.dataset.theme,language:document.documentElement.lang};
    }""",phone)
    assert not data['overlaps'] and not data['outside'],(lang,theme,w,h,data)
    assert all(x[1] and x[2]>=28 for x in data['hits']),(lang,theme,w,h,data)
    assert data['language']==lang and data['theme']==theme,data
    trigger=p.locator('#serviceTrigger')
    assert trigger.get_attribute('aria-expanded')=='false'
    trigger.click()
    menu=p.get_by_role('menu')
    joined=p.evaluate('!window.paker&&!window.PakerAndroid'); MUSIC=8 if joined else 0 # w przeglądarce w menu jest też osiem serwisów muzycznych
    assert menu.is_visible()
    assert trigger.get_attribute('aria-expanded')=='true'
    assert menu.get_by_role('menuitem').count()==13+MUSIC
    assert menu.locator('[aria-current=true]').inner_text()=='YouTube'
    assert menu.locator('.service-icon svg').count()==13+MUSIC
    bounds=p.evaluate("""() => {
      let m=document.querySelector('#servicePanel').getBoundingClientRect(),s=document.querySelector(getComputedStyle(document.querySelector('#sf')).display==='none'?'#sOpen':'#sf').getBoundingClientRect(),
      h=document.querySelector('header').getBoundingClientRect(),b=document.querySelector('#paker-ad');
      return {panel:[m.left,m.top,m.right,m.bottom],headerBottom:h.bottom,searchBottom:s.bottom,bannerTop:b&&b.getBoundingClientRect().height>0?b.getBoundingClientRect().top:innerHeight,w:innerWidth};
    }""")
    a=bounds['panel']
    assert a[0]>=0 and a[2]<=bounds['w']+1 and a[1]>=bounds['searchBottom'] and a[1]>=bounds['headerBottom'] and a[3]<=bounds['bannerTop']+1 and a[3]>a[1]+35,(lang,theme,w,h,bounds)
    # Keyboard, active item, closing with focus restored, and actual search hit.
    p.keyboard.press('End')
    assert p.evaluate("document.activeElement.dataset.service")==('bandcamp' if joined else 'prime')
    p.keyboard.press('Home')
    assert p.evaluate("document.activeElement.dataset.service")=='youtube'
    p.keyboard.press('ArrowDown')
    assert p.evaluate("document.activeElement.dataset.service")==('ytmusic' if joined else 'twitch')
    p.keyboard.press('Escape')
    assert trigger.get_attribute('aria-expanded')=='false'
    assert p.evaluate("document.activeElement.id")=='serviceTrigger'
    if phone: p.locator('#sOpen').click()
    p.locator('#q').click()
    assert p.evaluate("document.activeElement.id")=='q'
with sync_playwright() as pw:
    browser=pw.chromium.launch(headless=True,**({"executable_path":os.environ["CHROMIUM_PATH"]} if os.environ.get("CHROMIUM_PATH") else {}))
    count=0
    for lang in languages:
        for theme in ['light','dark']:
            for w,h in [(1366,768),(1021,600),(640,296),(320,640)]:
                p=open_page(browser,lang,theme,w,h)
                geometry(p,lang,theme,w,h)
                p.close()
                count+=1
    print('Real Chromium layout: %d language/theme/viewport combinations' % count,flush=True)
    # Rotate while the menu is open; resize must reposition below the real header.
    p=open_page(browser,'de','light',390,844,'android')
    p.locator('#serviceTrigger').tap()
    p.set_viewport_size({'width':844,'height':390})
    p.wait_for_function("document.querySelector('#servicePanel').getBoundingClientRect().top >= document.querySelector('header').getBoundingClientRect().bottom")
    assert p.locator('#servicePanel').is_visible()
    p.locator('[data-service=prime]').tap()
    assert p.evaluate('window.__launches.at(-1)')==['site','https://www.primevideo.com/','prime']
    assert p.locator('#serviceTrigger').get_attribute('aria-expanded')=='false'
    p.close()
    # Actual SDK follow-system theme, not a separate selector color policy.
    p=open_page(browser,'en','system',1366,768)
    p.emulate_media(color_scheme='dark')
    p.wait_for_function("document.documentElement.dataset.theme==='dark'")
    geometry(p,'en','dark',1366,768)
    p.emulate_media(color_scheme='light')
    p.wait_for_function("document.documentElement.dataset.theme==='light'")
    geometry(p,'en','light',1366,768)
    p.close()

    for mode in ['web','desktop','desktop-legacy','android','android-legacy']:
        p=open_page(browser,'en','dark',390 if mode.startswith('android') else 1366,844 if mode.startswith('android') else 768,mode)
        phone=mode.startswith('android')
        if phone: p.locator('#sOpen').tap()
        p.locator('#q').fill('Pezet')
        p.locator('#q').press('Enter')
        p.get_by_text('Fixture Pezet',exact=True).first.wait_for()
        for i,name,url in sites:
            p.locator('#serviceTrigger').click()
            item=p.locator(f'[data-service="{i}"]')
            assert item.locator('.service-name').inner_text()==name
            if mode.startswith('android'): item.tap()
            else: item.click()
            expected=['site',url,i] if mode in ['desktop','android'] else ['external',url] if mode.endswith('legacy') else ['web',url,'_blank','noopener']
            assert p.evaluate('window.__launches.at(-1)')==expected,(mode,name,p.evaluate('window.__launches'))
            assert p.locator('#serviceTrigger').get_attribute('aria-expanded')=='false'
            assert p.locator('#q').input_value()=='Pezet'
        # Menu closes on outside click and after Tab; search is still usable.
        p.locator('#serviceTrigger').click()
        p.locator('#main .lh').click(position={'x':3,'y':3}) if phone else p.locator('#q').click()
        assert p.locator('#serviceTrigger').get_attribute('aria-expanded')=='false'
        p.locator('#serviceTrigger').focus()
        p.keyboard.press('ArrowDown')
        p.keyboard.press('Tab')
        assert p.locator('#serviceTrigger').get_attribute('aria-expanded')=='false'
        # Selecting YouTube does not reload, lose the query or launch an external URL.
        p.locator('#serviceTrigger').click()
        p.locator('[data-service=youtube]').click()
        assert p.locator('#q').input_value()=='Pezet'
        assert p.evaluate('window.__launches.length')==len(sites)
        p.locator('#grid .card').first.click()
        p.wait_for_function("window.__playerConfig!==undefined")
        assert p.evaluate('window.__playerConfig')=={'id':'player','videoId':'abcdefghijk','origin':base.split('/wideo/')[0]}
        if phone: # film bez belek; ustawienia filmu nie przerywają odtwarzania
            assert not p.locator('#serviceTrigger').is_visible() and not p.locator('#nav').is_visible()
            p.locator('#mSet').click(); p.keyboard.press('Escape'); p.locator('.sht').wait_for(state='detached')
        else:
            p.locator('#serviceTrigger').click()
            p.keyboard.press('ArrowDown')
            p.keyboard.press('Escape')
        assert not p.evaluate('window.__destroyed===true')
        # Existing official YouTube restricted-embed fallback still controlled by the real app.
        p.evaluate('window.__playerEvents.onError({data:101})')
        p.locator('.pover button').click()
        expected=['web','https://www.youtube.com/watch?v=abcdefghijk','_blank','noopener'] if mode=='web' else ['external','https://www.youtube.com/watch?v=abcdefghijk']
        assert p.evaluate('window.__launches.at(-1)')==expected
        if phone: p.locator('#mBack').click()
        p.locator('#nav button[data-v=sites]').click()
        assert p.locator('.sgo').count()==len(sites)+(8 if mode=='web' else 0)
        p.locator('.sgo').first.click()
        expected=['site',sites[0][2],sites[0][0]] if mode in ['desktop','android'] else ['external',sites[0][2]] if mode.endswith('legacy') else ['web',sites[0][2],'_blank','noopener']
        assert p.evaluate('window.__launches.at(-1)')==expected
        p.close()
    # Oryginalne ikony: nic nie jest pobierane przed otwarciem menu, potem każdy serwis ma obrazek, a zapas działa.
    ICONS['on']=True
    p=open_page(browser,'pl','dark',412,817)
    assert not ICONS['seen']
    p.locator('#serviceTrigger').click()
    p.wait_for_function("document.querySelectorAll('#serviceMenu .service-icon img').length===21")
    assert p.locator('#serviceTrigger .service-icon img').count()==1
    assert any('google.com/s2/favicons' in u and 'netflix' in u for u in ICONS['seen'])
    if os.environ.get('SHOT'): p.screenshot(path=os.environ['SHOT'])
    p.close()
    browser.close()
server.shutdown()
print('Real Chromium: all 12 fixed external URLs, web and native bridge fixtures including legacy fallbacks, pointer/touch/keyboard, search and official player integration (isolated fixtures, NOT real playback).')
