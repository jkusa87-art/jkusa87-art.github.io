#!/usr/bin/env python3
"""Ekrany „Menu Start”. Użycie: PAKER_OKNA=<obrazy z gałęzi ekrany-wynik> python3 pomoc/zrodla/ekrany/start-menu.py
Okna robi prawdziwy Windows (windows/start-menu.yml i .ps1). Program sam rysuje swoje okna, więc miejsca podajemy w pikselach."""
import hashlib, os, pathlib
from PIL import Image, ImageDraw
from aparat import LANGS, Shots
SRC = pathlib.Path(os.environ["PAKER_OKNA"])
# nazwa: (plik, kadr albo None, [miejsca kliknięcia], zbliżenie)
S = {"menu": ("menu", None, [], 1), "szukaj": ("szukaj", [8, 20, 350, 630], [[10, 580, 346, 618], [12, 42, 340, 74]], 1), "prawy": ("prawy", [8, 200, 420, 500], [[124, 370, 312, 394]], 1.8), "kolo": ("kolo", None, [], 1),
     "ust": ("ust", [8, 140, 544, 560], [], 1.2), "ust1": ("ust", [8, 60, 544, 300], [[239, 101, 461, 137]], 1.4), "ust2": ("ust2", None, [], 1)}
for l in LANGS:
    s = Shots("start-menu", l)
    for name, (f, focus, taps, zoom) in S.items():
        im = Image.open(SRC / l / f"{f}.png").convert("RGB"); W, H = im.size
        if f == "kolo":  # za kołem widać przypadkowy pulpit
            m = Image.new("L", (W * 4, H * 4), 0); ImageDraw.Draw(m).ellipse([4, 4, W * 4 - 5, H * 4 - 5], fill=255); bg = Image.new("RGB", (W, H), "#f3f4f6"); bg.paste(im, mask=m.resize((W, H))); im = bg
        x0, y0, x1, y1 = focus or (0, 0, W, H); k = min(1, max((x1 - x0) / W, (y1 - y0) / H, 1 / zoom)); w, h = k * W, k * H
        x, y = min(max(0, (x0 + x1 - w) / 2), W - w), min(max(0, (y0 + y1 - h) / 2), H - h); n = lambda v, m: round(v / m, 4)
        key = hashlib.sha256(im.tobytes()).hexdigest()[:10]; p = s.dir / f"{key}.webp"
        if not p.exists(): im.save(p, "WEBP", quality=75, method=6)
        s.meta[name] = dict(s=key, w=W, r=round(W / H, 4), f=[n(x, W), n(y, H), round(k, 4)], b=[n(x0, W), n(y0, H), n(x1, W), n(y1, H)], t=[[n(a, W), n(b, H), n(c - a, W), n(e - b, H)] for a, b, c, e in taps])
    s.save()
