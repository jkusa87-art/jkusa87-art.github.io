#!/usr/bin/env python3
"""Ekrany „Pasek Zadań”. Użycie: PAKER_OKNA=<folder z ekranami> python3 pomoc/zrodla/ekrany/taskbar.py
Rysuje je sam program (PasekZadan.exe /ekrany folder) na zmyślonych danych. Robi to Windows na GitHubie, gdy opis zmiany w repozytorium programu zawiera [ekrany]; obrazy są w dzienniku zadania „ekrany” (linie EKR: tar w base64)."""
import hashlib, os, pathlib
from PIL import Image
from aparat import LANGS, Shots
SRC, W, H = pathlib.Path(os.environ["PAKER_OKNA"]), 1200, 820
R = {}
for x in (SRC / "ekrany.txt").read_text("utf-8").splitlines():
    n, tap, foc, zoom = x.split("|"); box = lambda s: [int(v) for v in s.split(",")] if s else None; R[n if "/" in n else "pl/" + n] = (box(tap), box(foc), float(zoom))
for l in LANGS:
    s = Shots("taskbar", l)
    for key, (tap, foc, zoom) in R.items():
        if not key.startswith(l + "/"): continue
        r = [b for b in (tap, foc) if b]; x0, y0, x1, y1 = (min(b[0] for b in r), min(b[1] for b in r), max(b[2] for b in r), max(b[3] for b in r)) if r else (0, 0, W, H)
        k = min(1, max((x1 - x0 + 40) / W, (y1 - y0 + 40) / H, 1 / zoom)); w, h = k * W, k * H; x, y = min(max(0, (x0 + x1 - w) / 2), W - w), min(max(0, (y0 + y1 - h) / 2), H - h); n = lambda v, m: round(v / m, 4)
        im = Image.open(SRC / (key + ".webp")).convert("RGB"); h10 = hashlib.sha256(im.tobytes()).hexdigest()[:10]; p = s.dir / f"{h10}.webp"
        if not p.exists(): im.save(p, "WEBP", quality=60, method=6)
        s.meta[key.split("/")[1]] = dict(s=h10, w=W, r=round(W / H, 4), f=[n(x, W), n(y, H), round(k, 4)], b=[n(x0, W), n(y0, H), n(x1, W), n(y1, H)], t=[[n(tap[0], W), n(tap[1], H), n(tap[2] - tap[0], W), n(tap[3] - tap[1], H)]] if tap else [])
    s.save()
