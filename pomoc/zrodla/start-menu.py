#!/usr/bin/env python3
"""Buduje pomoc/start-menu.json. Użycie: python3 pomoc/zrodla/start-menu.py <folder repozytorium Start-Menu-by-Paker>
Treść: start-menu.txt, ekrany: ekrany/start-menu.py (uruchom najpierw). Kolejność instrukcji jest używana w programie."""
import pathlib, re, sys
from wspolne import Guide, okno, catalog, LANGS
R = pathlib.Path(sys.argv[1]); S = (R / "src/main.cpp").read_text("utf-8-sig")
T = dict(l.split("=", 1) for l in (R / "tools/teksty.txt").read_text("utf-8-sig").splitlines() if "=" in l); T = {k: v.split("|") for k, v in T.items()}
SRC = {}
for p, e in re.findall(r'L"([^"]+)", L"([^"]+)"', S):
    if e in T["en"]: i = T["en"].index(e); SRC[p] = [p, e] + [T[l][i] for l in LANGS[2:]]
G = Guide("start-menu", SRC, catalog("start-menu")); step = G.step
P = lambda start, *shots: step(start, okno("Komputer", shots[0]), play=" ".join("L:" + x for x in shots))
guides = [
 dict(t="Otwórz program", steps=[P("Naciśnij klawisz", "menu"), P("Możesz też", "szukaj")]),
 dict(t="Miej ulubione pod ręką", steps=[P("Kliknij program prawym", "prawy")]),
 dict(t="Menu kołowe pod kursorem", steps=[P("Naciśnij Windows + Alt", "kolo")]),
 dict(t="Ustaw po swojemu", steps=[P("Otwórz program Menu", "ust"), P("W {Ustawienia programu}", "ust1", "ust2"), P("Złap myszą", "menu")]),
]
G.save(guides)
