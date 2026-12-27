#!/usr/bin/env python3
"""Buduje pomoc/drivers.json. Użycie: python3 pomoc/zrodla/drivers.py <folder repozytorium Drivers-by-Paker>
Treść: drivers.txt, ekrany: ekrany/drivers.py (uruchom najpierw). Kolejność instrukcji jest używana w programie."""
from wspolne import Guide, okno, wiersz
G = Guide("drivers", *wiersz("drivers", "desktop/renderer/i18n.js")); step = G.step
P = lambda start, *shots: step(start, okno("Komputer", shots[0]), play=" ".join("L:" + x for x in shots))
guides = [
 dict(t="Znajdź brakujące sterowniki", steps=[P("Kliknij {Znajdź", "go1", "go2"), P("Zostaw zaznaczone", "go3", "go4", "go5")]),
 dict(t="Przed instalacją Windows od nowa", steps=[P("Otwórz {Przed", "pack1", "pack2"), P("Po instalacji", "pack3")]),
 dict(t="Zatrzymaj podmianę sterowników", steps=[P("W {Ochrona}", "gu1", "gu2")]),
 dict(t="Cofnij sterownik", steps=[P("Coś przestało", "hi1", "hi2")]),
]
G.save(guides)
