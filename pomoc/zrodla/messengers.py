#!/usr/bin/env python3
"""Buduje pomoc/messengers.json. Użycie: python3 pomoc/zrodla/messengers.py <folder repozytorium Komunikatory-by-Paker>
Treść: messengers.txt, ekrany: ekrany/messengers.py (uruchom najpierw). Kolejność instrukcji jest używana w programie."""
import json, pathlib, subprocess, sys
from wspolne import Guide, okno, catalog
r = json.loads(subprocess.check_output(["node", "-e", "console.log(JSON.stringify(Object.values(require(process.argv[1]).D)))", str(pathlib.Path(sys.argv[1]).resolve() / "src/i18n.js")]))
G = Guide("messengers", {v[0]: v for v in r if len(v) == 14}, catalog("messengers")); step = G.step
P = lambda start, *shots: step(start, okno("Komputer", shots[0]), play=" ".join("L:" + x for x in shots))
guides = [
 dict(t="Dodaj swój komunikator", steps=[P("Kliknij {Dodaj", "add1", "add1b"), P("Zaloguj się", "add2")]),
 dict(t="Kilka rozmów obok siebie", steps=[P("Tymi przyciskami", "two1", "two1b"), P("Kliknij puste", "two2", "two2b")]),
 dict(t="Zasłoń rozmowy PIN-em", steps=[P("W ustawieniach", "pin1"), P("Gdy odchodzisz", "pin2", "pin2b")]),
 dict(t="Ochrona i cisza", steps=[P("{Ochrona", "grd"), P("{Cisza}", "dnd", "dndb")]),
]
G.save(guides)
