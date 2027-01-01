#!/usr/bin/env python3
"""Ekrany „Launcher by Paker”. Użycie: PAKER_OKNA=<folder z ekranami telewizora, telefonu i samochodu> python3 pomoc/zrodla/ekrany/launcher.py
Ekrany robi emulator Android TV w Launcher-by-Paker: wypchnij main na gałąź instrukcja-* (tests/instrukcja.py i tests/instrukcja-telefon.py); wynik jest na gałęzi podglad-<nazwa>. Wejścia HDMI są przykładowe."""
import hashlib, json, os, pathlib, shutil
from aparat import LANGS, Shots
SRC = pathlib.Path(os.environ["PAKER_OKNA"]); W, H = 1920, 1080
for l in LANGS:
    s = Shots("launcher", l)
    for name, m in json.loads((SRC / l / "miejsca.json").read_text()).items():
        d = (SRC / l / f"{name}.webp").read_bytes(); key = hashlib.sha256(d).hexdigest()[:10]; (s.dir / f"{key}.webp").write_bytes(d)
        x0, y0, x1, y1 = m["box"] or (0, 0, W, H); k = min(1, max((x1 - x0 + 90) / W, (y1 - y0 + 60) / H, 1 / 1.7)); w, h = k * W, k * H
        x, y = min(max(0, (x0 + x1 - w) / 2), W - w), min(max(0, (y0 + y1 - h) / 2), H - h); n = lambda v, q: round(v / q, 4)
        s.meta[name] = dict(s=key, w=960, r=1.7778, f=[n(x, W), n(y, H), round(k, 4)], b=[n(x0, W), n(y0, H), n(x1, W), n(y1, H)], t=[[n(a, W), n(b, H), n(c - a, W), n(e - b, H)] for a, b, c, e in m["tap"]])
    for name, m in json.loads((SRC / l / "telefon.json").read_text()).items():  # telefon (pionowo) i samochód (szeroki ekran radia)
        d = (SRC / l / f"{name}.webp").read_bytes(); key = hashlib.sha256(d).hexdigest()[:10]; (s.dir / f"{key}.webp").write_bytes(d); w, h = m["size"]; n = lambda v, q: round(v / q, 4)
        x0, y0, x1, y1 = m["box"] or (0, 0, w, h)
        s.meta[name] = dict(s=key, w=360 if w < h else 960, r=round(w / h, 4), f=[0, 0, 1], b=[n(x0, w), n(y0, h), n(x1, w), n(y1, h)], t=[[n(a, w), n(b, h), n(c - a, w), n(e - b, h)] for a, b, c, e in m["tap"]])
    s.save()
