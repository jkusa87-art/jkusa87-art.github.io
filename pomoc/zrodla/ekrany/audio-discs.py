#!/usr/bin/env python3
"""Ekrany „Audio i Płyty”. Użycie: python3 pomoc/zrodla/ekrany/audio-discs.py <repozytorium Audio-Discs-by-Paker> [pl,en…]  (najpierw ./sync.sh w repozytorium)
Interfejs jest prawdziwy, przykładowe są tylko dane: napęd, płyta i pliki."""
import json, pathlib, sys
from aparat import main
APP = pathlib.Path(sys.argv[1]).resolve() / "web"
TYPES = {".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".webp": "image/webp"}
STUB = r"""
(() => {
  localStorage.setItem('paker-lang', '%LANG%'); localStorage.setItem('paker-theme', 'light');
  const song = ['Snow', 'Northern Lights', 'Midnight Train', 'Home', 'Silver River', 'Morning', 'Long Road', 'Lanterns'], sec = [214, 187, 243, 201, 226, 178, 252, 195];
  let at = 150; const tracks = sec.map((s, i) => { const t = { n: i + 1, lba: at, end: at + s * 75, data: false }; at = t.end; return t; });
  const blank = { media: { present: true, blank: true, writable: true, name: 'CD-R', type: 2, freeSectors: 359844, totalSectors: 359844, speeds: [3600, 1800, 1200] }, tracks: [] };
  const dvd = { media: { present: true, blank: true, writable: true, name: 'DVD-R', type: 6, freeSectors: 2295104, totalSectors: 2295104, speeds: [10816, 5408] }, tracks: [] };
  const old = { media: { present: true, name: 'DVD-R', type: 6 }, tracks: [], volume: { label: 'FOTO_2009', size: 3.9e9 } };
  const S = window.__s = { disc: 'cd', job: null, pick: null };
  const cv = document.createElement('canvas'); cv.width = cv.height = 240; const g = cv.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 240); gr.addColorStop(0, '#16305c'); gr.addColorStop(.7, '#5aa7b5'); gr.addColorStop(1, '#eef6fb');
  g.fillStyle = gr; g.fillRect(0, 0, 240, 240); g.fillStyle = '#fff'; for (let i = 0; i < 60; i++) { g.beginPath(); g.arc((i * 73) % 240, (i * 41) % 200, 1 + i % 3, 0, 7); g.fill(); } g.font = '700 26px Inter,sans-serif'; g.fillText('Winter Songs', 36, 120);
  const pic = cv.toDataURL();
  const audio = (dir) => song.slice(0, 6).map((n, i) => ({ ok: true, path: dir + '\\' + n + '.flac', name: n + '.flac', dur: sec[i], codec: 'flac', size: sec[i] * 98000, tags: { title: n, artist: 'Paker Band' }, title: n }));
  window.paker = {
    version: () => '', platform: () => 'win32', musicDir: () => 'D:\\Paker\\Audio', docsDir: () => 'D:\\Paker', oldMusicDir: () => '', setLang() {}, openUrl() {}, showItem() {}, filePath: () => '',
    drives: async () => [{ letter: 'E', vendor: 'HL-DT-ST', product: 'DVDRAM', writer: true }], info: async () => (S.disc === 'cd' ? { media: { present: true, name: 'CD audio', type: 1 }, tracks, leadout: at } : S.disc === 'old' ? old : S.disc === 'dvd' ? dvd : blank), tray: async () => {},
    lookup: async () => ({ found: true, releases: [{ id: '1', artist: 'Paker Band', title: 'Winter Songs', date: '2026', country: '', tracks: song.map((t) => ({ title: t, artist: 'Paker Band' })) }] }), coverPreview: async () => ({ data: pic, file: '' }), imageData: async () => pic,
    usbList: async () => [{ n: 2, letters: ['F'], name: 'USB Flash Drive', size: 31e9, serial: '1' }], isoKind: async () => ({ hybrid: false, size: 6.2e9 }),
    loadAudio: async () => audio('D:\\Audio'), probeVideo: async () => ['Holiday_01.mp4', 'Holiday_02.mp4', 'Birthday.mp4'].map((n, i) => ({ ok: true, path: 'D:\\Video\\' + n, dur: [1840, 2210, 1520][i], size: 2e9, w: 1920, h: 1080, dar: 1.78, audio: true, thumb: '' })),
    sizes: async () => [{ path: 'D:\\Foto 2026', size: 412e6, files: 184, dir: true }, { path: 'D:\\Backup.zip', size: 96e6, files: 1 }], pick: async () => S.pick, coverOf: async () => null, playable: async (f) => f, findCover: async () => null, expandAudio: async (p) => p, probe: async () => null,
    jobStart: async (s) => { S.job = s; S.id = (S.id || 0) + 1; return S.id; }, jobCancel() {}, jobAnswer() {}, onJob: (cb) => { S.emit = (o) => cb(Object.assign({ id: S.id, type: S.job && S.job.type, title: S.job && S.job.title }, o)); }, onOpen() {}, mount: async () => ({}), unmount: async () => ({}), print() {}, savePdf() {},
  };
})();
"""
async def run(b, lang, s):
    cx = await b.new_context(viewport=dict(width=1100, height=720), device_scale_factor=1.5, locale=lang, color_scheme="light")
    async def serve(r):
        u = r.request.url
        if not u.startswith("http://app/"): return await r.abort()
        f = APP / (u[11:].split("?")[0] or "index.html")
        await (r.fulfill(body=f.read_bytes(), content_type=TYPES.get(f.suffix, "text/plain")) if f.is_file() else r.fulfill(status=404, body=""))
    await cx.route("**/*", serve)
    async def fresh(tab, disc="blank", store=None):
        g = await cx.new_page(); await g.add_init_script(STUB.replace("%LANG%", lang) + f"window.__s.disc='{disc}';localStorage.setItem('paker-ad-tab',JSON.stringify('{tab}'));" + "".join(f"localStorage.setItem('paker-ad-{k}',{json.dumps(json.dumps(v))});" for k, v in (store or {}).items()))
        await g.goto("http://app/"); await g.wait_for_timeout(700); return g
    ev = lambda g, o: g.evaluate("(o)=>{window.__s.emit(o)}", o)
    # zgrywanie
    g = await fresh("rip", "cd"); await g.wait_for_selector(".cover img")
    await s.take(g, "rip1", focus=[".album", "table.list"])
    await s.take(g, "rip2", tap=["#rFmt", "#rGo"])
    await g.click("#rGo"); await ev(g, dict(state="running", a="reading", p=.38)); await ev(g, dict(state="running", a="reading", p=.38, trackDone=dict(track=1, status="ok", conf=24))); await ev(g, dict(state="running", a="reading", p=.38, trackDone=dict(track=2, status="ok", conf=24)))
    await s.take(g, "rip2b", focus=["table.list", "#queue"])
    for n in range(3, 9): await ev(g, dict(state="running", a="reading", p=.99, trackDone=dict(track=n, status="ok", conf=24)))
    await ev(g, dict(state="done", p=1, result=dict(dir="D:\\Paker", files=[]))); await g.wait_for_selector("#qShow")
    await s.take(g, "rip3", focus=["table.list td.x"], tap=["table.list td.x .ar", "#qShow"], zoom=1.9)
    await s.take(g, "rescue3", tap=["label.chk:has(#rSlow)"]) if await g.locator("#rSlow").count() else None
    await g.close()
    # konwersja
    g = await fresh("conv"); await s.take(g, "conv1", focus=[".empty"], zoom=1.6)
    await g.evaluate("window.__s.pick=['x']"); await g.click("#cAdd2"); await g.wait_for_selector("#cList tr")
    await s.take(g, "conv1b", focus=["table.list"], zoom=1.6); await s.take(g, "conv2", tap=["#cFmt", "#cGo"])
    await g.click("#cGo"); await ev(g, dict(state="running", a="converting", p=.64)); await s.take(g, "conv2b", focus=["#queue .qt b"], zoom=1.6); await g.close()
    # nagrywanie
    g = await fresh("burn", store=dict(burn=dict(mode="data"))); await s.take(g, "burn1", tap=["[data-mode=data]", "[data-mode=audio]", "[data-mode=mp3]"])
    await g.click("[data-mode=audio]"); await g.evaluate("window.__s.pick=['x']"); await g.click("#bAdd2"); await g.wait_for_selector("table.list")
    await s.take(g, "burn2", focus=[".cap", "table.list"]); await s.take(g, "burn2b", focus=[".cap"]); await s.take(g, "burn3", tap=["#bGo"])
    await g.click("#bGo"); await g.wait_for_selector("#dlg"); await s.take(g, "burn3b", focus=["#dlg .box"], tap=["#dlg .btn.pri"])
    await g.click("#dlg .btn.pri"); await ev(g, dict(state="running", a="writing", p=.46)); await s.take(g, "burn3c", focus=["#queue .qt b"], zoom=1.6); await g.close()
    # DVD-Video
    g = await fresh("burn", "dvd", store=dict(burn=dict(mode="data"))); await s.take(g, "dvd1", tap=["[data-mode=video]"])
    await g.click("[data-mode=video]"); await g.evaluate("window.__s.pick=['x']"); await g.click("#bAdd2"); await g.wait_for_selector("table.vids"); await s.take(g, "dvd1b", focus=["table.vids"], zoom=1.6)
    await s.take(g, "dvd2", focus=[".cap"]); await s.take(g, "dvd3", tap=["#bGo"]); await g.click("#bGo"); await g.wait_for_selector("#dlg"); await g.click("#dlg .btn.pri"); await ev(g, dict(state="running", a="writing", p=.52)); await s.take(g, "dvd3b", focus=["#queue .qt b"], zoom=1.6); await g.close()
    # kopiowanie
    g = await fresh("iso", "old"); await s.take(g, "copy1", focus=[".card:has(#iCopy)"], tap=["#iCopy"]); await g.click("#iCopy"); await g.wait_for_selector("#dlg"); await s.take(g, "copy1b", focus=["#dlg .box"], tap=["#dlg .btn.pri"])
    await g.click("#dlg .btn.pri"); await ev(g, dict(state="running", a="reading", p=.5)); await ev(g, dict(state="running", a="reading", p=.5, ask="blank-disc")); await g.wait_for_selector("#dlg"); await s.take(g, "copy2", focus=["#dlg .box"], tap=["#dlg .btn.pri"])
    await g.click("#dlg .btn.pri"); await ev(g, dict(state="running", a="writing", p=.71)); await s.take(g, "copy2b", focus=["#queue .qt b"], zoom=1.6); await g.close()
    # pendrive
    g = await fresh("iso"); await g.locator("#uGo").scroll_into_view_if_needed(); await s.take(g, "usb1", focus=[".card:has(#uGo)"], tap=["#uPick"])
    await g.evaluate("window.__s.pick=['D:\\\\ISO\\\\Windows.iso']"); await g.click("#uPick"); await g.wait_for_selector("#uGo:not([disabled])"); await g.locator("#uGo").scroll_into_view_if_needed(); await s.take(g, "usb1b", focus=[".card:has(#uGo)"], tap=["#uDisk", "#uGo"])
    await g.click("#uGo"); await g.wait_for_selector("#dConf"); await s.take(g, "usb2", focus=["#dlg .box"]); await g.check("#dConf"); await s.take(g, "usb2b", focus=["#dlg .box"], tap=["#dlg .dconf", "#dlg .btn.pri"])
    await g.click("#dlg .btn.pri"); await ev(g, dict(state="running", a="usbwrite", p=.57)); await s.take(g, "usb3", focus=["#queue .qt b"], zoom=1.6); await g.close()
    # stare płyty
    g = await fresh("tools", "old"); await s.take(g, "rescue1", focus=[".card:has(#sGo)"], tap=["#sGo"], zoom=1.8); await g.click("#sGo")
    cells = "".join("2" if 212 <= i < 219 else "1" if 205 <= i < 226 or i in (90, 91, 300, 333) else "0" for i in range(400))
    await g.wait_for_timeout(200); await ev(g, dict(state="done", p=1, result=dict(scan=dict(map=cells, bad=1840, slow=5210, sectors=1904320, secs=742)))); await g.wait_for_timeout(300); await s.take(g, "rescue1b", focus=[".card:has(.smap)"], zoom=1.8)
    await s.take(g, "rescue2", focus=[".card:has(#rGo)"], tap=["#rOut"]); await g.evaluate("window.__s.pick='D:\\\\Paker'"); await g.click("#rOut"); await g.wait_for_selector("#rGo:not([disabled])"); await s.take(g, "rescue2b", focus=[".card:has(#rGo)"], tap=["#rGo"])
    await g.click("#rGo"); await ev(g, dict(state="running", a="salvage", p=.33)); await s.take(g, "rescue2c", focus=["#queue .qt b"], zoom=1.6); await cx.close()
main("audio-discs", run)
