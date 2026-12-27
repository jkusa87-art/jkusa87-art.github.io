#!/usr/bin/env python3
"""Buduje pomoc/schematics.json. Użycie: python3 pomoc/zrodla/schematics.py <folder repozytorium Schematics-by-Paker>
Treść: schematics.txt, ekrany: ekrany/schematics.py (uruchom najpierw). Kolejność instrukcji jest używana w programie."""
from wspolne import Guide, okno, i18n
G = Guide("schematics", *i18n("shared/i18n.js")); step = G.step
P = lambda start, *shots: step(start, okno("Komputer", shots[0]), play=" ".join("L:" + x for x in shots))
guides = [
 dict(t="Otwórz schemat i płytę", steps=[P("Kliknij {Otwórz…}", "open1", "open1b"), P("Kliknij element", "link1", "link1b")]),
 dict(t="Znajdź element lub zasilanie", steps=[P("Wpisz nazwę", "find1", "find1b"), P("Kliknij zasilanie", "net1", "net1b")]),
 dict(t="Skorzystaj z pomocnika naprawy", steps=[P("Otwórz {Naprawa}", "fix1", "fix1b"), P("Program mówi", "fix2")]),
]
G.save(guides)
