#!/usr/bin/env python3
"""Buduje pomoc/hardcheck.json. Użycie: python3 pomoc/zrodla/hardcheck.py <folder repozytorium HardCheck-by-Paker>
Treść: hardcheck.txt, ekrany: ekrany/hardcheck.py (uruchom najpierw). Kolejność instrukcji jest używana w programie."""
from wspolne import Guide, okno, raw
G = Guide("hardcheck", *raw("hardcheck", "web/i18n.js")); step = G.step
P = lambda start, *shots: step(start, okno("Komputer", shots[0]), play=" ".join("L:" + x for x in shots))
guides = [
 dict(t="Sprawdź cały sprzęt", steps=[P("Zaznacz testy", "all1"), P("Po każdym teście", "all2")]),
 dict(t="Sprawdź jedną rzecz", steps=[P("Kliknij kartę", "one1", "one1b", "one1c"), P("W teście klawiatury", "key1", "key1b")]),
 dict(t="Raport do rozmowy o cenie", steps=[P("{📄 Raport}", "rep1", "rep1b"), P("Skopiuj go", "rep2")]),
]
G.save(guides)
