#!/usr/bin/env python3
"""Buduje pomoc/video.json. Użycie: python3 pomoc/zrodla/video.py <folder repozytorium jkusa87-art.github.io (ta strona, wideo/)>
Treść: video.txt, ekrany: ekrany/video.py (uruchom najpierw). Kolejność instrukcji jest używana w programie."""
from wspolne import Guide, okno, i18n
G = Guide("video", *i18n("wideo/i18n.js")); step = G.step
P = lambda start, *shots: step(start, okno("Komputer", shots[0]), play=" ".join("L:" + x for x in shots))
guides = [
 dict(t="Znajdź i obejrzyj film", steps=[P("Wpisz u góry", "fnd1", "fnd1b"), P("Film gra", "wat1"), P("Księżyc to", "wat2", "wat2b")]),
 dict(t="Netflix i inne serwisy", steps=[P("Otwórz {Serwisy}", "sit1", "sit1b"), P("Gdy film nie", "sit2"), P("W programie na Windows", "loc1")]),
 dict(t="Zapisz film na później", steps=[P("Wskaż film", "lat1"), P("Zapisane filmy", "lat2", "lat2b")]),
 dict(t="Zobacz swoje subskrypcje", steps=[P("Kliknij {Zaloguj", "log1", "log1b"), P("W {Subskrypcje}", "log2")]),
]
G.save(guides)
