#!/usr/bin/env python3
"""Buduje pomoc/recorder.json. Użycie: python3 pomoc/zrodla/recorder.py <folder repozytorium Screen-Recorder-by-Paker>
Treść: recorder.txt, ekrany: ekrany/recorder.py (uruchom najpierw). Kolejność instrukcji jest używana w programie."""
from wspolne import Guide, okno, i18n
G = Guide("recorder", *i18n("shared/i18n.js")); step = G.step
P = lambda start, *shots: step(start, okno("Komputer", shots[0]), play=" ".join("L:" + x for x in shots))
guides = [
 dict(t="Nagraj ekran", steps=[P("Wybierz, co nagrać", "nag1"), P("W zakładce {Dźwięk}", "nag2"), P("Kliknij {Nagrywaj}", "nag3", "nag3b")]),
 dict(t="Znajdź i przytnij nagranie", steps=[P("Nagrania są", "prz1"), P("Kliknij {Przytnij}", "prz2", "prz2b"), P("{Zapisz jako GIF}", "prz3", "prz3b")]),
 dict(t="Dodaj siebie z kamerki", steps=[P("W zakładce {Kamerka}", "kam1", "kam1b"), P("Niżej wybierz", "kam2")]),
 dict(t="Zrzut ekranu i tekst z obrazu", steps=[P("{Zrzut ekranu}", "zrz1", "zrz1b"), P("{Kopiuj tekst", "zrz2", "zrz2b")]),
 dict(t="Nagraj o wybranej godzinie", steps=[P("Kliknij zegar", "har1", "har1b"), P("Zostaw program", "har2")]),
 dict(t="Mniejszy plik i folder nagrań", steps=[P("W zakładce {Jakość}", "jak1"), P("W zakładce {Opcje}", "jak2")]),
]
G.save(guides)
