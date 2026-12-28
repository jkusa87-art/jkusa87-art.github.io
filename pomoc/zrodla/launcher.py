#!/usr/bin/env python3
"""Buduje pomoc/launcher.json. Użycie: python3 pomoc/zrodla/launcher.py <folder repozytorium Launcher-by-Paker>
Treść: launcher.txt, ekrany: ekrany/launcher.py (uruchom najpierw)."""
import ast, pathlib, re, sys
from wspolne import Guide, okno, catalog
S = (pathlib.Path(sys.argv[1]) / "tools/teksty.py").read_text("utf-8")
SRC = {}
for v in ast.literal_eval(re.search(r"^T = (\{.*?^\})", S, re.M | re.S)[1]).values():
    f = v.split("|")
    if len(f) == 14: SRC[f[1]] = [f[1], f[0], *f[2:]]  # program ma najpierw angielski
G = Guide("launcher", SRC, catalog("launcher")); step = G.step
V = lambda start, *shots: step(start, okno("Telewizor", shots[0]), play=" ".join("L:" + x for x in shots))
guides = [
 dict(t="Przycisk Home na pilocie", steps=[V("Przy pierwszym", "home1"), V("Telewizor na to", "home2"), V("Fabryczny", "home3")]),
 dict(t="Ułóż kafelki po swojemu", steps=[V("Przytrzymaj OK na kafelku", "ord1", "ord2"), V("Ukryty kafelek", "ord3", "ord4")]),
 dict(t="Nazwij wejścia HDMI", steps=[V("Przytrzymaj OK na wejściu", "hd1", "hd2"), V("Wskaż gotową", "hd3", "hd4")]),
 dict(t="Start po włączeniu telewizora", steps=[V("Przytrzymaj OK na aplikacji albo", "au1", "au2"), V("Start po wybudzeniu", "au3")]),
 dict(t="Zablokuj aplikacje PIN-em", steps=[V("W ustawieniach launchera", "pin1", "pin2", "pin3"), V("Przytrzymaj OK na aplikacji i", "pin4", "pin5")]),
 dict(t="Tapeta i ochrona ekranu", steps=[V("W pozycji {Tapeta}", "wa1", "wa2"), V("{Ukryj kafelki", "wa3", "wa4")]),
 dict(t="Zachowaj swoje ustawienia", steps=[V("{Zapisz kopię", "ko1"), V("Wczytasz ją", "ko2", "ko3")]),
]
G.save(guides)
