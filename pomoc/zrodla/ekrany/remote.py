#!/usr/bin/env python3
"""Ekrany „Pomoc i Dostęp Zdalny”. Użycie: python3 pomoc/zrodla/ekrany/remote.py <repozytorium Remote-by-Paker> [pl,en…]  (najpierw ./sync.sh w repozytorium)
Programy są prawdziwe i naprawdę łączą się ze sobą; udawane są tylko: broker MQTT, konto Google i pulpit."""
import asyncio, base64, datetime, json, pathlib, sys, urllib.parse
from aparat import main, LANGS
APP = pathlib.Path(sys.argv[1]).resolve() / "web"
TYPES = {".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".webp": "image/webp"}
OWN = {p[0]: p for l in (pathlib.Path(__file__).resolve().parents[1] / "remote.txt").read_text("utf-8").splitlines() if len(p := l.split("|")) == 14}

class Broker:  # tyle MQTT, ile potrzebuje program
    def __init__(self): self.subs = []
    def attach(self, ws):
        def msg(m):
            m = bytes(m) if not isinstance(m, str) else m.encode("latin1"); i, n, k = 1, 0, 1
            while True:
                n += (m[i] & 127) * k; k *= 128; i += 1
                if not m[i - 1] & 128: break
            b, t = m[i:i + n], m[0] & 0xF0
            if t == 0x10: ws.send(bytes([0x20, 2, 0, 0]))
            elif t == 0x80: l = int.from_bytes(b[2:4], "big"); self.subs.append((b[4:4 + l], ws)); ws.send(bytes([0x90, 3, 0, 1, 0]))
            elif t == 0xC0: ws.send(bytes([0xD0, 0]))
            elif t == 0x30:
                tp = b[2:2 + int.from_bytes(b[:2], "big")]
                for x, c in self.subs:
                    if x == tp:
                        try: c.send(m)
                        except Exception: pass
        ws.on_message(msg)

class Google:
    def __init__(self): self.f, self.n, self.ok = {}, 0, False
    def __call__(self, method, url, body):
        u = urllib.parse.urlparse(url); now = datetime.datetime.now(datetime.timezone.utc).isoformat().replace("+00:00", "Z")
        r = lambda o, s=200: dict(status=s, text=o if isinstance(o, str) else json.dumps(o))
        if u.path == "/device/code": return r(dict(user_code="WDJB-MJHT", device_code="x", interval=5, expires_in=1800))
        if u.path == "/token":
            if "device_code" in body and not self.ok: return r(dict(error="authorization_pending"), 428)
            return r(dict(access_token="t", refresh_token="r", expires_in=3600, scope="drive.appdata", id_token="x." + base64.urlsafe_b64encode(b'{"email":"anna@example.com"}').decode().rstrip("=") + ".x"))
        id = u.path.split("/files/")[1] if "/files/" in u.path else ""
        if method == "GET": return r(dict(files=[dict(id=i, name=n, modifiedTime=m) for i, (n, _, m) in self.f.items()])) if not id else r(self.f[id][1]) if id in self.f else r("", 404)
        if method == "DELETE": self.f.pop(id, None); return r("", 204)
        if method == "PATCH": self.f[id] = (self.f[id][0], body, now); return r({})
        p = body.split("\r\n\r\n"); self.n += 1; self.f[f"f{self.n}"] = (json.loads(p[1].split("\r\n")[0])["name"], p[2].split("\r\n--")[0], now); return r({})

STUB = r"""
(() => {
  const NAME = %NAME%, PHONE = %PHONE%, id = %ID%;
  localStorage.setItem('paker-lang', '%LANG%'); localStorage.setItem('paker-theme', 'light'); localStorage.setItem('paker-remote-intro', 'true');
  localStorage.setItem('paker-remote-cfg', JSON.stringify({ id, token: 'a', name: NAME, signal: 'wss://broker.test/mqtt', want: 2 }));
  const G = (m, u, h, b) => window.gf(m, u, b == null ? '' : String(b)), nop = () => {};
  const b64 = (o, v) => o === 'enc' ? btoa(unescape(encodeURIComponent(v))) : decodeURIComponent(escape(atob(v)));
  if (PHONE) window.PakerAndroid = { isTv: () => false, setLang: nop, deviceName: () => NAME, version: () => '', attention: nop, copy: nop, openUrl: nop, permState: () => '{"access":true,"notif":true}', hostStart() { setTimeout(() => window.PakerHostEvent('{"e":"net","s":"on"}'), 100); }, hostStop: nop, hostConfig: nop, hostLan: nop, hostDecide: nop,
    secret: b64, http(k, m, u, h, b) { G(m, u, h, b).then((r) => window.onPakerHttp(k, r.status, r.text)); } };
  else window.paker = { hostname: () => NAME, platform: () => 'win32', version: () => '', canControl: () => true, clipRead: () => '', clipWrite: nop, sources: async () => [{ id: 's', name: '1', display_id: '1', w: 1280, h: 800 }], useDisplay: nop, input: nop, privacy: nop, sessionBar: nop, guardWatch: nop, onForeground: (cb) => { window.__fg = cb; }, onBar: nop, programs: async () => [], canSave: () => true, secret: async (o, v) => b64(o, v), attention: nop, setLang: nop, loginItem: () => false, always: nop, openUrl: nop, gfetch: G,
    lan: { nets: () => [{ ip: '192.168.1.10', prefix: 24 }], connect: nop, write: nop, deliver: nop, ack: nop, close: nop, finish: nop, stopLocal: nop, listen: async () => null, run: async () => true, on: nop }, term: { on: nop, open: async () => 0, write: nop, resize: nop, answer: nop, shown: nop, install: nop, close: nop } };
  /* przykładowy pulpit */
  navigator.mediaDevices.getUserMedia = async () => {
    const k = document.createElement('canvas'); k.width = 1280; k.height = 800; const g = k.getContext('2d');
    const box = (x, y, w, h, c, r) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r || 0); g.fill(); };
    const draw = () => {
      const s = g.createLinearGradient(0, 0, 1280, 800); s.addColorStop(0, '#1c4f8f'); s.addColorStop(.6, '#3f9fc0'); s.addColorStop(1, '#bfe6dc'); g.fillStyle = s; g.fillRect(0, 0, 1280, 800);
      g.fillStyle = '#ffffff22'; g.beginPath(); g.arc(1000, 760, 520, 0, 7); g.fill(); g.beginPath(); g.arc(240, 900, 460, 0, 7); g.fill();
      [['#f5b942', 60], ['#4c9aff', 170], ['#34c98b', 280], ['#e5674d', 390]].forEach(([c, y]) => { box(48, y, 58, 50, c, 9); box(42, y + 60, 70, 9, '#ffffffcc', 5); });
      box(300, 120, 720, 470, '#fff', 12); box(300, 120, 720, 44, '#e8eef7', 12); box(300, 150, 720, 14, '#e8eef7'); ['#e5674d', '#f5b942', '#34c98b'].forEach((c, i) => box(960 - i * 26, 134, 15, 15, c, 8));
      box(330, 190, 180, 370, '#f3f6fb', 8); for (let i = 0; i < 6; i++) box(350, 212 + i * 42, 130 - i % 3 * 22, 13, '#c3cfe0', 6);
      for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) { box(540 + c * 116, 196 + r * 120, 78, 62, ['#ffcf5c', '#8ec5ff', '#a7e3c5'][(r + c) % 3], 9); box(544 + c * 116, 268 + r * 120, 70, 10, '#c3cfe0', 5); }
      box(0, 756, 1280, 44, '#0f1b30dd'); for (let i = 0; i < 6; i++) box(500 + i * 48, 764, 28, 28, ['#4c9aff', '#f5b942', '#34c98b', '#e5674d', '#b38cff', '#8ec5ff'][i], 7); box(Date.now() / 500 % 2 | 0 ? 1200 : 1201, 772, 60, 12, '#ffffffaa', 6);
    }; draw(); setInterval(draw, 200); return k.captureStream(10);
  };
})();
"""
async def run(b, lang, s):
    li = LANGS.index(lang); W = lambda k: OWN[k][li]; broker, google = Broker(), Google()
    async def serve(r):
        u = r.request.url
        if "wideo/config.js" in u: return await r.fulfill(body="x={ TV_CLIENT_ID: 'i.test', TV_CLIENT_SECRET: 'k-test' }", headers={"access-control-allow-origin": "*"})
        if not u.startswith("https://app.test/"): return await r.abort()
        f = APP / (u[17:].split("?")[0] or "index.html")
        await (r.fulfill(body=f.read_bytes(), content_type=TYPES.get(f.suffix, "text/plain")) if f.is_file() else r.fulfill(status=404, body=""))
    async def dev(name, id, phone=False):
        cx = await b.new_context(viewport=dict(width=390, height=780) if phone else dict(width=1100, height=720), device_scale_factor=2 if phone else 1.5, locale=lang, color_scheme="light", service_workers="block")
        await cx.route("**/*", serve); await cx.route_web_socket("wss://broker.test/**", broker.attach); await cx.expose_function("gf", google)
        g = await cx.new_page(); g.set_default_timeout(20000); await g.add_init_script(STUB.replace("%NAME%", json.dumps(name)).replace("%PHONE%", json.dumps(phone)).replace("%ID%", json.dumps(id)).replace("%LANG%", lang)); await g.goto("https://app.test/"); await g.wait_for_selector("#dot.on"); return g
    dlg = ["#dlg"]; calm = lambda g: g.wait_for_timeout(500)
    connect = lambda g, id, pw, want: g.evaluate("([a,b,c])=>{PakerRemoteApp.connectTo(a,b,c)}", [id, pw, want])
    video = lambda g: g.wait_for_function("document.querySelector('#vid').videoWidth>0 && document.querySelector('#vmsg').hidden")

    # --- pomoc drugiej osobie
    A, B = await dev("Tom", "524318706"), await dev("Anna", "318452706")
    await s.take(B, "help1", focus=["#heroBox", "#myId", "#myPw"])
    pw = await B.inner_text("#myPw"); await A.fill("#cId", "318 452 706"); await A.fill("#cPw", pw)
    await s.take(A, "help2", focus=["#cId", "#conBtn"], tap=["#wantSeg [data-l='2']", "#conBtn"]); await A.click("#conBtn"); await B.wait_for_selector("#okLv"); await calm(A)
    await s.take(A, "help3a", focus=["#vmsg"], zoom=1.6); await s.take(B, "help3", focus=dlg, tap=["#okLv"]); await B.click("#okLv"); await video(A); await calm(B)
    await s.take(A, "help4"); await s.take(B, "help4b", focus=[".sess"], tap=[".sess [data-a=end]"])
    # ochrona przed oszustwami
    await B.evaluate("()=>{window.__fg('Bank')}"); await B.wait_for_selector("#gAllow"); await A.wait_for_selector("#vguard:not([hidden])"); await s.take(B, "scam2", focus=dlg); await s.take(A, "scam2b", focus=["#vguard b"], zoom=1.5)
    await B.evaluate("()=>{window.__fg('')}"); await A.wait_for_selector("#vguard", state="hidden"); await calm(B)
    if await B.is_visible("#dlg"): await B.keyboard.press("Escape")
    word = await B.evaluate("['BLIK','Western Union','PayPal','gift card'].find((w)=>PakerGuard.words(w+'?').length)"); await A.evaluate("(w)=>{PakerRemoteApp.ctl.send({t:'chat',s:w+'?'})}", word)
    await B.wait_for_selector(".mwarn"); await s.take(B, "scam3", focus=dlg); await B.click("#dlg [data-close]"); await calm(B); await s.take(B, "scam3b", focus=[".sess"], tap=[".sess [data-a=end]"]); await B.click(".sess [data-a=end]"); await A.wait_for_selector("#dlg .pri"); await A.click("#dlg .pri")
    await A.evaluate("()=>{PakerRemoteApp.cfg.name='Support'}"); await connect(A, "318452706", await B.inner_text("#myPw"), 3); await B.wait_for_selector("#okLv"); await s.take(B, "scam1", focus=dlg, tap=["#dlg [data-close='0']"]); await B.click("#dlg [data-close='0']"); await A.wait_for_selector("#dlg .pri"); await A.click("#dlg .pri"); await A.evaluate("()=>{PakerRemoteApp.cfg.name='Tom'}")

    # --- urządzenia w sieci
    await B.evaluate("(n)=>{PakerRemoteApp.cfg.name=n;PakerRemoteApp.backend.h.o.name=n}", W("Dom"))
    await s.take(B, "net1b", focus=["#myId", "#myPw"]); await A.fill("#cId", "318 452 706"); await A.fill("#cPw", await B.inner_text("#myPw")); await s.take(A, "net1", focus=["#cId", "#conBtn"], tap=["#wantSeg [data-l='3']", "#conBtn"])
    await connect(A, "318452706", await B.inner_text("#myPw"), 3); await B.wait_for_selector("#okLv"); await B.click("#okLv"); await video(A); await s.take(A, "net2", tap=["#vLan"])
    await A.evaluate("""(n)=>{const C=PakerLan.Client.prototype;C.scan=async(a,p,d)=>{d({ip:'192.168.1.24',name:n,kind:'enigma',ports:[80,22,21],alive:true});d({ip:'192.168.1.1',name:'Router',kind:'',ports:[80],alive:true});}}""", W("Dekoder"))
    await A.click("#vLan"); await B.wait_for_selector("#dlg [data-close='1']"); await s.take(B, "net2b", focus=dlg, tap=["#dlg [data-close='1']"])
    await B.click("#dlg [data-close='1']"); await A.wait_for_selector("#lanList [data-k=http]"); await A.wait_for_selector("#lanAgain:not([disabled])"); await s.take(A, "net3", focus=dlg, tap=["#lanList [data-k=http]"])
    for g in (A, B): await g.context.close()

    # --- moje komputery
    H = await dev(W("Dom"), "705214983"); await s.take(H, "perm1", focus=["#me"], tap=["#mineIn"]); await H.click("#mineIn"); await H.wait_for_selector("#gOpen:not([disabled])"); await s.take(H, "perm1b", focus=dlg, tap=["#gOpen"]); google.ok = True
    await H.wait_for_selector("#cdCp"); await s.take(H, "perm2", focus=dlg); await H.click("#dlg .pri"); await H.wait_for_selector("#aOn"); await s.take(H, "perm3", focus=dlg, tap=["#aOn"]); await H.check("#aOn"); await calm(H); await s.take(H, "perm3b", focus=dlg, tap=["#aOk"]); await H.click("#aOk"); await calm(H)
    sync = lambda g: g.evaluate("PakerRemoteApp.account.sync()")
    async def join(g, shots=False):
        await g.click("#mineIn"); await g.wait_for_selector("#jRec"); code = await g.inner_text(".codebig"); await sync(H); await H.wait_for_selector("#apIn"); await H.fill("#apIn", code)
        if shots: await s.take(g, "perm4b", focus=dlg); await s.take(H, "perm4", focus=dlg, tap=["#apIn", "#apOk"])
        await H.click("#apOk"); await g.wait_for_selector("#mineSet")
    P = await dev(W("Telefon"), "461907325", True); await join(P, True)
    S = await dev(W("Sklep"), "839145620"); await join(S); await S.wait_for_selector("#aOn"); await S.check("#aOn"); await S.click("#aOk"); await calm(S)
    await sync(P); await P.wait_for_selector("#mine [data-m]"); await P.locator("#mine").scroll_into_view_if_needed()
    row = "#mine li:has-text(%s) [data-m]" % json.dumps(W("Sklep"), ensure_ascii=False); await s.take(S, "perm5b", focus=["#mine"], zoom=1.6); await s.take(P, "perm5", focus=["#mine"], tap=[row], zoom=1.4); await P.click(row); await video(P); await calm(P); await s.take(P, "perm5c")
    await P.click("#vClose"); await sync(H); await H.click("#mineSet"); x = "#dlg li:has-text(%s) [data-x]" % json.dumps(W("Telefon"), ensure_ascii=False); await H.wait_for_selector(x); await H.locator(x).scroll_into_view_if_needed(); await s.take(H, "perm6", focus=dlg, tap=[x]); await H.click(x); await H.wait_for_selector("#dlg [data-close=y]"); await s.take(H, "perm6b", focus=dlg, tap=["#dlg [data-close=y]"])
    for g in (H, P, S): await g.context.close()
main("remote", run)
