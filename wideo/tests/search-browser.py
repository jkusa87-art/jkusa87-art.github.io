import http.server, threading, json, pathlib, os
from functools import partial
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).resolve().parents[2]
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT)))
threading.Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_port}/wideo/'
with sync_playwright() as pw:
    browser=pw.chromium.launch(headless=True, **({"executable_path":os.environ["CHROMIUM_PATH"]} if os.environ.get("CHROMIUM_PATH") else {}))
    for width,height in [(1280,800),(390,844)]:
        page=browser.new_page(viewport={'width':width,'height':height},is_mobile=width<=720,has_touch=width<=720)
        mode={'value':'success'}
        def route(r):
            u=r.request.url
            if u.startswith(base):
                if '/config.js' in u:
                    return r.fulfill(content_type='application/javascript',body='window.PAKER_VIDEO_CONFIG={API_KEY:"test-only",CLIENT_ID:""};')
                return r.continue_()
            if 'www.googleapis.com/youtube/v3/' in u:
                headers={'access-control-allow-origin':'*'}
                if mode['value']=='denied':
                    return r.fulfill(status=403,headers=headers,json={'error':{'errors':[{'reason':'forbidden'}],'details':[{'reason':'ACCESS_DENIED'}]}})
                if mode['value']=='quota':
                    return r.fulfill(status=403,headers=headers,json={'error':{'errors':[{'reason':'quotaExceeded'}]}})
                if mode['value']=='network':
                    return r.abort('failed')
                snippet={'title':'Fixture Pezet','channelTitle':'Test channel','channelId':'UC123','publishedAt':'2026-01-01T00:00:00Z','thumbnails':{}}
                item={'id':{'kind':'youtube#video','videoId':'abcdefghijk'},'snippet':snippet} if '/search?' in u else {'id':'abcdefghijk','snippet':snippet,'contentDetails':{'duration':'PT2M'},'statistics':{'viewCount':'5'}}
                return r.fulfill(status=200,headers=headers,json={'items':[item]})
            return r.abort()
        page.route('**/*',route)
        page.add_init_script("localStorage.setItem('paker-lang','en'); window.open=(url)=>{window.__opened=url;};")
        page.goto(base,wait_until='domcontentloaded')
        page.locator('#grid .card').first.wait_for()
        def search(value):
            if width<=720: page.locator('#sOpen').click()
            page.locator('#q').fill(value)
            page.locator('#q').press('Enter')
        search('Pezet')
        page.get_by_text('Fixture Pezet',exact=True).first.wait_for()
        if width<=720:
            # Na telefonie w miejscu napisu „Wyniki” jest pole z szukanym tekstem, które można poprawić; filtry zostają.
            assert page.locator('#rq').input_value()=='Pezet' and not page.locator('#lh h2').is_visible()
            if os.environ.get('SHOTS'): page.screenshot(path=os.environ['SHOTS']+'/wideo-wyniki.png')
            page.locator('#lh [data-f=when]').select_option('week')
            page.locator('#rq').click(); page.locator('#q').fill('Pezet live')
            with page.expect_request(lambda q:'/search?' in q.url and 'q=Pezet+live' in q.url and 'publishedAfter' in q.url): page.locator('#q').press('Enter')
            page.get_by_text('Fixture Pezet',exact=True).first.wait_for()
            assert page.locator('#rq').input_value()=='Pezet live'
            page.locator('#rx').click(); assert page.locator('#q').input_value()=='' and page.locator('#q').is_visible(); page.go_back()
        else: assert not page.locator('#rf').is_visible()
        mode['value']='denied'
        search('pezet & test')
        page.get_by_text('YouTube denied API access.',exact=False).wait_for()
        page.locator('#eYouTube').click()
        assert page.evaluate('window.__opened')=='https://www.youtube.com/results?search_query=pezet+%26+test'
        mode['value']='quota'
        page.locator('#eRetry').click()
        page.locator('#grid .empty p').filter(has_text='limit').wait_for()
        page.locator('#eYouTube').wait_for()
        mode['value']='network'
        page.locator('#eRetry').click()
        page.locator('#grid .empty p').filter(has_text='internet connection').wait_for()
        mode['value']='success'
        page.locator('#eRetry').click()
        page.get_by_text('Fixture Pezet',exact=True).first.wait_for()
        # Back closes the action sheet first, then a video returns to the list without another request.
        page.locator('#grid .kb').first.click()
        page.locator('.sht [data-a=share]').wait_for()
        page.go_back()
        page.locator('.shv').wait_for(state='detached')
        assert page.locator('#grid .card').count()>=1
        page.locator('#grid .card').first.click()
        page.locator('#watch').wait_for()
        mode['value']='network'
        page.go_back()
        page.get_by_text('Fixture Pezet',exact=True).first.wait_for()
        if width<=720:
            # Rotating the phone gives the whole height to the official player; controls stay beside it.
            page.locator('#grid .card').first.click()
            page.locator('#watch').wait_for()
            page.set_viewport_size({'width':844,'height':390})
            page.wait_for_timeout(400)
            box=page.evaluate("(()=>{const r=s=>document.querySelector(s).getBoundingClientRect(),p=r('#pbox');return {land:matchMedia('(max-height:480px) and (pointer:coarse)').matches,h:p.height,l:p.left,r:p.right,b:r('#rBack').right,n:r('#rNext').left}})()")
            if box['land']: assert box['h']>=385 and box['b']<=box['l']+1 and box['n']>=box['r']-1,box
        page.close()
    browser.close()
server.shutdown()
print('Real Chromium: desktop and phone viewport, search results, HTTP403/quota/network, explicit YouTube fallback, retry verified (isolated fixtures).')
