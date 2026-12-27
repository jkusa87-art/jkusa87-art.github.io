#!/usr/bin/env python3
"""Buduje pomoc/termo-s0-40.json. Użycie: python3 pomoc/zrodla/termo-s0-40.py <folder repozytorium termo-s0-40>
Treść: termo-s0-40.txt, ekrany: ekrany/termo-s0-40.py (uruchom najpierw). Kolejność instrukcji jest używana w programie."""
import json, subprocess, sys, pathlib
from wspolne import Guide, okno, catalog, LANGS
r = json.loads(subprocess.check_output(["node", "-e", "global.window={};require(process.argv[1]);console.log(JSON.stringify(Object.values(window.TERMO_TEXT)))", str(pathlib.Path(sys.argv[1]).resolve() / "web/data.js")]))
G = Guide("termo-s0-40", {v["pl"]: [v[l] for l in LANGS] for v in r}, catalog("termo-s0-40")); step = G.step
P = lambda start, *shots: step(start, okno("Komputer", shots[0]), play=" ".join("L:" + x for x in shots))
guides = [
 dict(t="Otwórz zapisany pomiar", steps=[P("Kliknij {Otwórz", "op1", "op2"), P("Obraz na żywo", "op3")]),
 dict(t="Odczytaj temperaturę", steps=[P("Najedź na", "pt1"), P("Kliknij {Obszar}", "ar1", "ar2")]),
 dict(t="Popraw dokładność", steps=[P("Na liście", "em1", "em2")]),
 dict(t="Zapisz obraz", steps=[P("Dobierz kolory", "sh1", "sh2")]),
]
G.save(guides)
