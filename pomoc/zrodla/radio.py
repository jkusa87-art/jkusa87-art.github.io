#!/usr/bin/env python3
"""Buduje pomoc/radio.json. Użycie: python3 pomoc/zrodla/radio.py <folder repozytorium Radio-by-Paker>
Treść: radio.txt, ekrany: ekrany/radio.py (uruchom najpierw). Kolejność instrukcji jest używana w programie."""
from wspolne import Guide, okno
G = Guide("radio"); step = G.step
P = lambda start, *shots: step(start, okno("Komputer", shots[0]), play=" ".join("L:" + x for x in shots))
guides = [
 dict(t="Znajdź swoją stację", steps=[P("Kliknij nazwę", "find1", "find1b"), P("Gwiazdka", "fav1", "fav1b")]),
 dict(t="Timer snu i budzik", steps=[P("Przycisk z", "tool1", "sleep1"), P("Ustaw godzinę", "alarm1")]),
 dict(t="Cofanie i nagrywanie", steps=[P("W programie", "back1", "back1b"), P("{Nagrywaj", "rec1", "rec1b")]),
 dict(t="Ulubione na innym urządzeniu", steps=[P("Kliknij {Skopiuj", "move1"), P("Na drugim", "move1b")]),
]
G.save(guides)
