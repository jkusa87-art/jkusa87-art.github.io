#!/usr/bin/env python3
"""Ekrany „Całe Twoje Wideo”. Użycie: python3 pomoc/zrodla/ekrany/video.py <folder tej strony> [pl,en…]
Interfejs jest prawdziwy; filmy, kanały i obrazki są wymyślone, a z serwisów nic się nie wczytuje (zamiast ich ikon są litery)."""
import io, json, math, pathlib, random, sys, urllib.parse
from PIL import Image, ImageDraw
from aparat import main, app, calm
APP = pathlib.Path(sys.argv[1]).resolve() / "wideo"
V = [("Alps 4K", "Peak View", "PT12M40S", "geo"), ("Pizza Margherita", "Casa Forno", "PT8M05S", "food"), ("Lo-fi Piano", "Soft Keys", "PT1H02M11S", "keys"), ("Tokyo 4K", "City Walks", "PT24M31S", "city"), ("Aquarium 4K", "Blue Room", "PT45M00S", "sea"), ("Yoga 10 min", "Studio Lea", "PT10M12S", "sun"), ("Safari", "Wild Cam", "PT18M54S", "dune"), ("Origami", "Paper Fox", "PT6M27S", "fold")]
def art(i):
    r = random.Random(i * 7 + 3); k = V[i][3]; W, H = 640, 360
    c = {"geo": ((120, 180, 235), (235, 240, 250)), "food": ((230, 205, 165), (200, 160, 110)), "keys": ((60, 50, 90), (140, 100, 150)), "city": ((15, 18, 50), (90, 40, 110)), "sea": ((10, 70, 130), (20, 160, 190)), "sun": ((255, 190, 130), (255, 235, 205)), "dune": ((250, 170, 80), (255, 225, 160)), "fold": ((240, 240, 245), (210, 220, 235))}[k]
    im = Image.new("RGB", (W, H)); d = ImageDraw.Draw(im)
    for y in range(H): d.line([(0, y), (W, y)], fill=tuple(int(a + (b - a) * y / H) for a, b in zip(*c)))
    if k in ("geo", "dune"):
        for n in range(3):
            f = [(95, 115, 150), (70, 105, 95), (45, 80, 60)][n] if k == "geo" else [(215, 130, 60), (190, 105, 50), (150, 80, 40)][n]; b = 170 + n * 55
            d.polygon([(0, H)] + [(x, b + (90 - 25 * n) * abs(math.sin(x / (95 + 30 * n) + n)) - 60) for x in range(0, W + 9, 8)] + [(W, H)], fill=f)
    if k in ("sun", "dune"): d.ellipse([430, 50, 530, 150], fill=(255, 245, 200))
    if k == "sun": d.ellipse([285, 110, 345, 170], fill=(120, 70, 60)); d.polygon([(315, 165), (240, 290), (390, 290)], fill=(120, 70, 60)); d.ellipse([190, 270, 440, 315], fill=(150, 90, 75))
    if k == "food":
        d.ellipse([170, 30, 470, 330], fill=(205, 140, 70)); d.ellipse([190, 50, 450, 310], fill=(215, 70, 45))
        for _ in range(9): x, y = r.randint(225, 375), r.randint(90, 240); d.ellipse([x, y, x + 45, y + 38], fill=(250, 240, 220))
        for _ in range(6): x, y = r.randint(230, 390), r.randint(95, 245); d.ellipse([x, y, x + 30, y + 14], fill=(60, 130, 60))
    if k == "keys":
        for x in range(0, W, 64): d.rectangle([x + 2, 150, x + 62, H], fill=(245, 245, 248))
        for n, x in enumerate(range(44, W, 64)):
            if n % 7 not in (2, 6): d.rectangle([x, 150, x + 38, 265], fill=(25, 22, 35))
    if k == "city":
        for x in range(0, W, 54):
            t = r.randint(90, 230); d.rectangle([x, t, x + 48, H], fill=(25, 25, 45))
            for yy in range(t + 12, H, 20):
                for xx in range(x + 7, x + 42, 13):
                    if r.random() < .55: d.rectangle([xx, yy, xx + 6, yy + 9], fill=r.choice([(255, 215, 120), (255, 120, 170), (120, 220, 255)]))
    if k == "sea":
        for _ in range(9): x, y, s = r.randint(20, 540), r.randint(30, 290), r.randint(26, 60); f = r.choice([(255, 165, 60), (250, 230, 90), (240, 110, 130)]); d.ellipse([x, y, x + s, y + s * .55], fill=f); d.polygon([(x + s * .9, y + s * .27), (x + s * 1.35, y), (x + s * 1.35, y + s * .55)], fill=f)
    if k == "fold": d.polygon([(200, 260), (330, 90), (330, 260)], fill=(240, 130, 60)); d.polygon([(330, 90), (460, 260), (330, 260)], fill=(215, 105, 45)); d.polygon([(330, 260), (270, 300), (400, 300)], fill=(190, 85, 35))
    o = io.BytesIO(); im.save(o, "JPEG", quality=85); return o.getvalue()
ART = [art(i) for i in range(len(V))]
vid = lambda i: f"video{i:06d}"; cid = lambda i: f"UCchannel{i:015d}"
def snip(i, at="snippet"): return dict(title=V[i][0], channelTitle=V[i][1], channelId=cid(i), publishedAt=f"2026-12-{24 - i:02d}T09:00:00Z", liveBroadcastContent="none", thumbnails={"medium": {"url": f"https://pic.example/{i}.jpg"}}, description="")
def full(i): return dict(id=vid(i), snippet=snip(i), contentDetails=dict(duration=V[i][2]), statistics=dict(viewCount=str([1840000, 92000, 5600000, 310000, 780000, 1200000, 45000, 23000][i]), likeCount="4200", commentCount="0"))
PLAYER = "window.YT={Player:function(id,o){const e=document.getElementById(id);e.style.cssText='width:100%;height:100%;background:#000 center/cover url(https://pic.example/'+(+o.videoId.slice(5))+'.jpg)';const p={setVolume(){},mute(){},unMute(){},setPlaybackRate(){},getPlaybackRate(){return 1},setOption(){},getPlayerState(){return 2},getCurrentTime(){return 0},getDuration(){return 0},getVideoData(){return null},pauseVideo(){},destroy(){}};setTimeout(()=>o.events.onReady({target:p}),30);return p}};window.onYouTubeIframeAPIReady&&onYouTubeIframeAPIReady()"
def net(u):
    p = urllib.parse.urlparse(u); q = {k: v[0] for k, v in urllib.parse.parse_qs(p.query).items()}; js = lambda o: dict(body=json.dumps(o), content_type="application/json", headers={"access-control-allow-origin": "*"})
    if p.netloc == "pic.example": return dict(body=ART[int(p.path[1:-4])], content_type="image/jpeg")
    if p.netloc == "www.youtube.com" and p.path == "/iframe_api": return dict(body=PLAYER, content_type="text/javascript")
    if p.netloc != "www.googleapis.com": return None
    m = p.path.rsplit("/", 1)[1]; n = range(len(V))
    if m == "videos": return js(dict(items=[full(int(x[5:])) for x in q["id"].split(",")] if "id" in q else [full(i) for i in n]))
    if m == "search": return js(dict(items=[dict(id=dict(kind="youtube#video", videoId=vid(i)), snippet=snip(i)) for i in (1, 7, 5, 0)]))
    if m == "subscriptions": return js(dict(items=[dict(snippet=dict(snip(i), title=V[i][1], resourceId=dict(channelId=cid(i)))) for i in (0, 2, 3, 6)]))
    if m == "playlistItems": i = int(q["playlistId"][-6:]); return js(dict(items=[dict(snippet=snip(i), contentDetails=dict(videoId=vid(i), videoPublishedAt=snip(i)["publishedAt"]))]))
    if m == "channels": return js(dict(items=[dict(id=cid(0), snippet=dict(title="Alex", thumbnails={}))] if "mine" in q else [dict(id=x, snippet=dict(title=V[int(x[-6:])][1], thumbnails={}), statistics=dict(subscriberCount="52000", videoCount="120")) for x in q.get("id", cid(0)).split(",")]))
    return js(dict(items=[]))
STUB = r"""localStorage.setItem('paker-video-welcomed','true');window.__ok=false;window.paker={openExternal(){},openSite(){},openLocal:async()=>true,getAdblock:async()=>true,setAdblock(){},setConsent(){},showYouTube(){},hideYouTube(){},onAuth(){},
postForm:async(u)=>u.includes('device/code')?{status:200,text:JSON.stringify({device_code:'d',user_code:'WKDP-HTZR',verification_url:'https://www.google.com/device',interval:3,expires_in:1800})}:{status:200,text:JSON.stringify(window.__ok?{access_token:'t',refresh_token:'r',expires_in:3600}:{error:'authorization_pending'})}};"""
async def run(b, lang, s):
    g = await app(b, lang, APP, STUB, net=net); await g.wait_for_selector(".card"); await calm(g, 900)
    nav = lambda v: f"#nav [data-v={v}]"; c = "#grid .card >> nth=0"
    await s.take(g, "fnd1", focus=["#sf"], tap=["#q"], zoom=1.5); await g.fill("#q", "pizza"); await g.press("#q", "Enter"); await g.wait_for_timeout(600); await calm(g, 300); await s.take(g, "fnd1b", focus=[c], tap=[c + " >> .th"], zoom=1.5)
    await g.click(c + " >> b"); await g.wait_for_selector("#wSleep"); await calm(g, 900); await s.take(g, "wat1", focus=["#pbox"], zoom=1.4); await s.take(g, "wat2", focus=["#wSleep", "#wRate"], tap=["#wSleep"], zoom=1.6); await g.click("#wSleep"); await calm(g); await s.take(g, "wat2b", focus=[".mbox"], tap=[".mbox [data-m='30']"], zoom=1.6); await g.click("#mX")
    await g.click(nav("home")); await g.wait_for_selector(c); await calm(g, 500); await g.hover(c + " >> .th"); await g.wait_for_timeout(200); await s.take(g, "lat1", focus=[c], tap=[c + " >> .lt[data-i]", c + " >> .lq"], zoom=1.6); await g.click(c + " >> .lt[data-i]"); await calm(g, 200); await s.take(g, "lat2", focus=[nav("later"), nav("queue")], tap=[nav("later")], zoom=1.6); await g.click(nav("later")); await calm(g, 400); await s.take(g, "lat2b", focus=[c], zoom=1.6)
    await s.take(g, "sit1", focus=[nav("sites")], tap=[nav("sites")], zoom=1.6); await g.click(nav("sites")); await calm(g, 400); n = ".site:has-text('Netflix')"; await s.take(g, "sit1b", focus=[n], tap=[n + " .sgo"], zoom=1.5); await s.take(g, "sit2", focus=[n], tap=[n + " .sext"], zoom=1.7)
    await s.take(g, "loc1", focus=["#openLocal"], tap=["#openLocal"], zoom=1.6)
    await s.take(g, "log1", focus=["#signin"], tap=["#signin"], zoom=1.7); await g.click("#signin"); await g.wait_for_function("()=>document.querySelector('#dCode').textContent"); await calm(g, 300); await s.take(g, "log1b", focus=[".mbox"], tap=[".mbox .pri"], zoom=1.6)
    await g.evaluate("()=>{window.__ok=true}"); await g.wait_for_selector("#who", timeout=15000); await calm(g, 900); await g.click(nav("subs")); await calm(g, 900); await s.take(g, "log2", focus=[c], zoom=1.6); await g.context.close()
main("video", run)
