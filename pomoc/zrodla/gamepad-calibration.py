#!/usr/bin/env python3
"""Buduje pomoc/gamepad-calibration.json. Użycie: python3 pomoc/zrodla/gamepad-calibration.py <folder repozytorium Gamepad-Calibration-by-Paker>
Treść: gamepad-calibration.txt, ekrany: ekrany/gamepad-calibration.py (uruchom najpierw). Kolejność instrukcji jest używana w programie."""
from wspolne import Guide, okno, wiersz
G = Guide("gamepad-calibration", *wiersz("gamepad-calibration", "i18n.js")); step = G.step
P = lambda start, *shots: step(start, okno("Komputer", shots[0]), play=" ".join("L:" + x for x in shots))
guides = [
 dict(t="Sprawdź pada", steps=[P("Podłącz pada", "con1", "con2"), P("Puść drążki", "dr1")]),
 dict(t="Zmierz i skalibruj", steps=[P("Otwórz {Kalibracja}", "cal1", "cal2"), P("Potem kręć", "cal3", "cal4", "cal5")]),
 dict(t="Zapisz profil", steps=[P("W {Profil", "prof1")]),
 dict(t="Zapis w padzie PS4 i PS5", steps=[P("Pad PS4 lub", "hw1"), P("Wykonaj kolejno", "hw2")]),
]
G.save(guides)
