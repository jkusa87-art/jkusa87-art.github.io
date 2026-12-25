#!/usr/bin/env python3
"""Buduje pomoc/photo.json. Użycie: python3 pomoc/zrodla/photo.py <folder repozytorium Photo-by-Paker>
Treść: photo.txt, ekrany: ekrany/photo.py (uruchom najpierw). Kolejność instrukcji jest używana w programie."""
from wspolne import Guide, okno, i18n
G = Guide("photo", *i18n("shared/i18n.js")); step = G.step
P = lambda start, *shots: step(start, okno("Komputer", shots[0]), play=" ".join("L:" + x for x in shots))
guides = [
 dict(t="Otwórz i oglądaj", steps=[P("Kliknij {Otwórz", "open1"), P("Następne zdjęcie", "open2")]),
 dict(t="Przytnij i popraw kolory", steps=[P("Kliknij {Kadruj", "crop1", "crop1b"), P("Otwórz {Kolory", "adj1", "adj1b"), P("{Zapisz jako", "save1")]),
 dict(t="Usuń zbędny przedmiot", steps=[P("Otwórz {Narzędzia", "erase1", "erase1b"), P("Zamaluj", "erase2", "erase2b")]),
 dict(t="Zmniejsz zdjęcia do maila", steps=[P("Otwórz {Konwersja", "mail1"), P("Wybierz {Do maila", "mail2"), P("Zostaw zaznaczone", "mail3")]),
 dict(t="Zdjęcia w jednym PDF", steps=[P("W {Narzędzia", "erase1", "pdf1"), P("Wybierz rozmiar", "pdf2")]),
]
G.save(guides)
