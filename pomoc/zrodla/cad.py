#!/usr/bin/env python3
"""Buduje pomoc/cad.json. Użycie: python3 pomoc/zrodla/cad.py <folder repozytorium CAD-by-Paker>
Treść: cad.txt, ekrany: ekrany/cad.py (uruchom najpierw). Kolejność instrukcji jest używana w programie."""
from wspolne import Guide, okno, i18n
G = Guide("cad", *i18n("shared/i18n.js")); step = G.step
P = lambda start, *shots: step(start, okno("Komputer", shots[0]), play=" ".join("L:" + x for x in shots))
guides = [
 dict(t="Otwórz rysunek", steps=[P("Kliknij {Otwórz…}", "open1", "open1b"), P("Kółkiem myszy", "open2", "open2b")]),
 dict(t="Zmierz odległość", steps=[P("Kliknij {Zmierz}", "mes1", "mes1b"), P("Program sam łapie", "mes2")]),
 dict(t="Warstwy i tło", steps=[P("Odznacz warstwę", "lay1", "lay1b"), P("{Tło} zmienia", "bg1", "bg1b")]),
 dict(t="Zapisz jako obraz", steps=[P("{Zapisz PNG}", "png1")]),
]
G.save(guides)
