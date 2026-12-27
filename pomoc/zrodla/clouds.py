#!/usr/bin/env python3
"""Buduje pomoc/clouds.json. Użycie: python3 pomoc/zrodla/clouds.py <folder repozytorium Clouds-by-Paker>
Treść: clouds.txt, ekrany: ekrany/clouds.py (uruchom najpierw). Kolejność instrukcji jest używana w programie."""
from wspolne import Guide, okno, ui18n
G = Guide("clouds", *ui18n()); step = G.step
P = lambda start, *shots: step(start, okno("Komputer", shots[0]), play=" ".join("L:" + x for x in shots))
guides = [
 dict(t="Połącz swoje chmury", steps=[P("Kliknij {Dodaj chmurę}", "add1", "add1b"), P("Przy Dysku Google", "add2")]),
 dict(t="Znajdź i skopiuj pliki", steps=[P("Wpisz nazwę", "find1", "find1b"), P("Zaznacz pliki", "copy1", "copy1b")]),
 dict(t="Odzyskaj miejsce", steps=[P("Otwórz {Co zajmuje", "space1", "space1b"), P("Zobaczysz duplikaty", "space2")]),
 dict(t="Kopia chmury na dysk", steps=[P("{Zrób kopię", "disk1", "disk1b")]),
 dict(t="Zaszyfruj pliki", steps=[P("W {Szyfrowany", "safe1", "safe1b"), P("Zapisz to hasło", "safe2")]),
]
G.save(guides)
