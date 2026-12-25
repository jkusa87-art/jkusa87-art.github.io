"""Robi ekrany programu do instrukcji: otwiera prawdziwy interfejs z przykładowymi danymi, w 14 językach.
Wynik: pomoc/ekrany/<id>/<język>/*.webp i <język>.json (zbliżenie i miejsca kliknięć w ułamkach obrazu).
Takie same obrazy są zapisywane raz."""
import asyncio, hashlib, io, json, pathlib, shutil, sys
from PIL import Image
LANGS = "pl en de fr es it pt nl cs sk uk ru tr zh".split()
OUT = pathlib.Path(__file__).resolve().parents[2] / "ekrany"
DEBUG = "-v" in sys.argv
CALM = "*,*::before,*::after{transition:none!important;caret-color:transparent!important}#toast{display:none!important}"

class Shots:
    def __init__(self, id, lang):
        self.dir, self.meta, self.lang, self.pl = OUT / id / lang, {}, lang, set()
        shutil.rmtree(self.dir, ignore_errors=True); self.dir.mkdir(parents=True)
    async def take(self, page, name, focus=(), tap=(), zoom=2.0):
        page.set_default_timeout(8000)
        if DEBUG: print(self.lang, name, flush=True)
        await page.add_style_tag(content=CALM); await page.wait_for_timeout(120)
        v = page.viewport_size; W, H = v["width"], v["height"]
        if self.lang == "en":  # polskie słowa na angielskim ekranie to brak tłumaczenia w programie
            for x in await page.evaluate("()=>[...new Set([...document.querySelectorAll('body *')].filter(e=>e.offsetWidth&&!['SCRIPT','STYLE'].includes(e.tagName)).flatMap(e=>[...e.childNodes].filter(n=>n.nodeType===3).map(n=>n.nodeValue.trim()).concat(['title','placeholder','aria-label'].map(a=>e.getAttribute(a)||''))).filter(t=>/[ąćęłńśźż]/i.test(t)&&t!=='Język'&&t!=='Polski'))]"):
                if x not in self.pl: self.pl.add(x); print("  bez tłumaczenia:", x[:200], flush=True)
        async def rect(sel):
            b = await page.locator(sel).first.bounding_box()
            assert b, f"{self.lang}/{name}: nie widać {sel}"
            return [max(0, b["x"]), max(0, b["y"]), min(W, b["x"] + b["width"]), min(H, b["y"] + b["height"])]
        taps = [await rect(s) for s in tap]
        for s, r in zip(tap, taps): assert r[2] - r[0] > 4 and r[3] - r[1] > 4, f"{self.lang}/{name}: {s} poza ekranem"
        f = [await rect(s) for s in focus] or taps
        x0, y0, x1, y1 = (min(r[0] for r in f), min(r[1] for r in f), max(r[2] for r in f), max(r[3] for r in f)) if f else (0, 0, W, H)
        # kadr o proporcjach ekranu, z marginesem i najwyżej zoom-krotnym zbliżeniem
        s = min(1, max((x1 - x0 + 48) / W, (y1 - y0 + 48) / H, 1 / zoom)); w, h = s * W, s * H
        x, y = min(max(0, (x0 + x1 - w) / 2), W - w), min(max(0, (y0 + y1 - h) / 2), H - h)
        im = Image.open(io.BytesIO(await page.screenshot(animations="disabled"))).convert("RGB")
        k = hashlib.sha256(im.tobytes()).hexdigest()[:10]; p = self.dir / f"{k}.webp"
        if not p.exists(): im.save(p, "WEBP", quality=40, method=6)
        n = lambda v, m: round(v / m, 4)
        self.meta[name] = dict(s=k, w=W, r=round(W / H, 4), f=[n(x, W), n(y, H), round(s, 4)], b=[n(x0, W), n(y0, H), n(x1, W), n(y1, H)], t=[[n(a, W), n(b, H), n(c - a, W), n(d - b, H)] for a, b, c, d in taps])
    def save(self):
        (self.dir / "ekrany.json").write_text(json.dumps(self.meta, separators=(",", ":")), "utf-8")

def main(id, run, par=2):
    from playwright.async_api import async_playwright
    langs = sys.argv[2].split(",") if len(sys.argv) > 2 else LANGS
    async def go():
        async with async_playwright() as p:
            b = await p.chromium.launch(args=["--disable-features=WebRtcHideLocalIpsWithMdns"]); sem = asyncio.Semaphore(par)
            async def one(l):
                async with sem:
                    s = Shots(id, l); await run(b, l, s); s.save(); print(id, l, len(s.meta), "ekranów,", len(list(s.dir.glob("*.webp"))), "obrazów", flush=True)
            r = await asyncio.gather(*[one(l) for l in langs], return_exceptions=True)
            await b.close()
            bad = [f"{l}: {e!r}"[:600] for l, e in zip(langs, r) if isinstance(e, Exception)]
            if bad: sys.exit("\n".join(bad))
    asyncio.run(go()); sz = sum(f.stat().st_size for f in (OUT / id).rglob("*.webp")); print(f"razem {sz / 1e6:.1f} MB")
