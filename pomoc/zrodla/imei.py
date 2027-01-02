#!/usr/bin/env python3
"""Buduje pomoc/imei.json. Użycie: python3 pomoc/zrodla/imei.py <folder repozytorium IMEI-by-Paker>  (najpierw ./sync.sh)
Treść: imei.txt, ekrany: ekrany/imei.py (uruchom najpierw). Kolejność instrukcji jest używana w programie."""
from wspolne import Guide, okno, i18n
G = Guide("imei", *i18n("shared/i18n.js")); step = G.step
P = lambda start, *shots: step(start, okno("Komputer", shots[0]), play=" ".join("L:" + x for x in shots))
guides = [
 dict(t="Sprawdź telefon po IMEI", steps=[P("Wybierz na telefonie", "tel1"), P("Zobaczysz model", "tel2", "tel2b")]),
 dict(t="Odczytaj numer ze zdjęcia", steps=[P("Kliknij {Z galerii}", "fot1"), P("Kliknij znaleziony", "fot2", "fot2b"), P("{Zrób zdjęcie}", "fot3", "fot3b")]),
 dict(t="Sprawdź laptopa po numerze seryjnym", steps=[P("Otwórz {Komputer", "lap1", "lap1b"), P("{Sprawdź} pokaże", "lap2", "lap2b"), P("{Sprawdź gwarancję}", "lap3")]),
 dict(t="Znajdź sterowniki i pomoc", steps=[P("Pod wynikiem", "ster1"), P("W części", "ster2", "ster2b")]),
 dict(t="Kupujesz używany telefon?", steps=[P("Porównaj IMEI", "uzy1"), P("{Blokada", "uzy2")]),
]
G.save(guides)
