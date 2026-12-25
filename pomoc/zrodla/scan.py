#!/usr/bin/env python3
"""Buduje pomoc/scan.json. Użycie: python3 pomoc/zrodla/scan.py <folder repozytorium Scan-by-Paker>
Treść: scan.txt, ekrany: ekrany/scan.py (uruchom najpierw). Kolejność instrukcji jest używana w programie."""
from wspolne import Guide, okno, i18n
G = Guide("scan", *i18n("src/i18n.js")); step = G.step
P = lambda start, *shots: step(start, okno("Komputer", shots[0]), play=" ".join("L:" + x for x in shots))
guides = [
 dict(t="Zeskanuj dokument", steps=[P("Połóż kartkę", "scan1"), P("Zaznacz myszką", "scan2", "scan2b"), P("Wpisz nazwę", "scan3")]),
 dict(t="Wiele stron w jednym PDF", steps=[P("Połóż następną", "multi1"), P("Kolejność stron", "multi2"), P("Kliknij {Zapisz /", "multi3")]),
 dict(t="Popraw stronę", steps=[P("Strona leży", "fix1"), P("Skan się", "fix2"), P("Niepotrzebną", "fix3")]),
 dict(t="Dołącz istniejący PDF", steps=[P("Kliknij {Dodaj", "add1"), P("Plik dołączy", "add2", "add2b")]),
 dict(t="Nie widać skanera?", steps=[P("Włącz skaner", "find1")]),
]
G.save(guides)
