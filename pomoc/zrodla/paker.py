#!/usr/bin/env python3
"""Buduje pomoc/paker.json. Użycie: python3 pomoc/zrodla/paker.py <folder repozytorium Paker>
Treść: paker.txt, ekrany: ekrany/paker.py (uruchom najpierw). Kolejność instrukcji jest używana w programie."""
import json, pathlib, sys
from wspolne import Guide, okno, catalog, LANGS
T = {l: json.loads((pathlib.Path(sys.argv[1]) / f"PakerCore/Lang/{l}.json").read_text("utf-8-sig")) for l in LANGS[1:]}
G = Guide("paker", {k: [k] + [T[l].get(k, v) for l in LANGS[1:]] for k, v in T["en"].items()}, catalog("paker")); step = G.step
P = lambda start, *shots: step(start, okno("Komputer", shots[0]), play=" ".join("L:" + x for x in shots))
guides = [
 dict(t="Rozpakuj archiwum", steps=[P("Kliknij {Otwórz", "op1"), P("{Wypakuj tutaj}", "ex1")]),
 dict(t="Spakuj pliki", steps=[P("Kliknij {Spakuj", "pk1"), P("Wybierz format", "pk2")]),
 dict(t="Wyślij plik na inne urządzenie", steps=[P("Kliknij {Wyślij", "sd1", "sd2"), P("Na drugim urządzeniu", "rc1", "rc2")]),
]
G.save(guides)
