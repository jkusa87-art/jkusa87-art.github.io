"""Ekrany programów Windows (bez strony WWW w środku): obrazy okien i położenia elementów robi prawdziwy Windows
(gałąź „ekrany” w repozytorium programu: ekrany/zrob.ps1), a ten moduł zamienia je na format instrukcji.
Element wskazujemy polską nazwą; w innych językach bierzemy element o tym samym numerze."""
import hashlib, json, pathlib
from PIL import Image
from aparat import LANGS, Shots
def convert(id, src, shots, keep=None):
    """shots: {nazwa: (plik, [focus], [tap], zoom)}; keep: ekrany z przeglądarki dopisywane do tego samego języka."""
    src = pathlib.Path(src)
    for l in LANGS:
        s = keep[l] if keep else Shots(id, l)
        for name, (f, focus, tap, zoom) in shots.items():
            d = json.loads((src / l / f"{f}.json").read_text("utf-8-sig")); pl = json.loads((src / "pl" / f"{f}.json").read_text("utf-8-sig"))["e"]
            im = Image.open(src / l / f"{f}.png").convert("RGB"); W, H = im.size
            def rect(n):
                i = [k for k, e in enumerate(pl) if e[0] == n and e[4] and "Window" not in e[1] and "TitleBar" not in e[1]]
                assert i, f"{f}: brak elementu {n}: " + ", ".join(sorted({e[0] for e in pl if e[4]}))
                _, _, x, y, w, h = d["e"][i[-1]]; return [max(0, x), max(0, y), min(W, x + w), min(H, y + h)]
            taps = [rect(n) for n in tap]; r = [rect(n) for n in focus] or taps
            x0, y0, x1, y1 = (min(a[0] for a in r), min(a[1] for a in r), max(a[2] for a in r), max(a[3] for a in r)) if r else (0, 0, W, H)
            k = min(1, max((x1 - x0 + 40) / W, (y1 - y0 + 40) / H, 1 / zoom)); w, h = k * W, k * H
            x, y = min(max(0, (x0 + x1 - w) / 2), W - w), min(max(0, (y0 + y1 - h) / 2), H - h)
            key = hashlib.sha256(im.tobytes()).hexdigest()[:10]; p = s.dir / f"{key}.webp"
            if not p.exists(): im.save(p, "WEBP", quality=70, method=6)
            n = lambda v, m: round(v / m, 4)
            s.meta[name] = dict(s=key, w=W, r=round(W / H, 4), f=[n(x, W), n(y, H), round(k, 4)], b=[n(x0, W), n(y0, H), n(x1, W), n(y1, H)], t=[[n(a, W), n(b, H), n(c - a, W), n(e - b, H)] for a, b, c, e in taps])
        s.save()
