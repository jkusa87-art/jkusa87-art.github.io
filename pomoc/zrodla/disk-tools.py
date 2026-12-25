#!/usr/bin/env python3
"""Buduje pomoc/disk-tools.json. Użycie: python3 pomoc/zrodla/disk-tools.py <folder repozytorium Disk-Tools-by-Paker>
Treść: disk-tools.txt, ekrany: ekrany/disk-tools.py (uruchom najpierw). Kolejność instrukcji jest używana w programie."""
from wspolne import Guide, okno, raw
G = Guide("disk-tools", *raw("disk-tools", "desktop/renderer/i18n.js")); step = G.step
P = lambda start, *shots: step(start, okno("Komputer", shots[0]), play=" ".join("L:" + x for x in shots))
guides = [
 dict(t="Sprawdź, czy dysk jest zdrowy", steps=[P("Wybierz dysk", "info1"), P("Zobaczysz ocenę", "info2")]),
 dict(t="Wykryj fałszywy pendrive", steps=[P("Podłącz pendrive", "cap1"), P("Najpierw skopiuj", "cap2"), P("Czerwona część", "cap3")]),
 dict(t="Zmierz prędkość", steps=[P("Otwórz {Prędkość", "ben1"), P("SEQ to", "ben2")]),
 dict(t="Poszukaj uszkodzonych miejsc", steps=[P("Uruchom program", "sur1"), P("Zielone miejsca", "sur2")]),
 dict(t="Zapisz raport", steps=[P("W zakładce {Raport", "rep1")]),
]
G.save(guides)
