#!/usr/bin/env python3
"""Buduje pomoc/mail.json. Użycie: python3 pomoc/zrodla/mail.py <folder repozytorium Mail-by-Paker>
Treść: mail.txt, ekrany: ekrany/mail.py (uruchom najpierw). Kolejność instrukcji jest używana w programie."""
from wspolne import Guide, okno, ui18n
G = Guide("mail", *ui18n()); step = G.step
P = lambda start, *shots: step(start, okno("Komputer", shots[0]), play=" ".join("L:" + x for x in shots))
guides = [
 dict(t="Dodaj skrzynkę", steps=[P("Kliknij {Dodaj konto}", "add1", "add1b"), P("Gmail wymaga", "add2")]),
 dict(t="Podejrzane wiadomości", steps=[P("W {Podejrzane}", "sus1", "sus1b"), P("Czerwona ramka", "sus2"), P("Znasz nadawcę", "sus3")]),
 dict(t="Spam i obrazki", steps=[P("Niechcianą", "spam1"), P("Obrazki z internetu", "img1", "img1b")]),
 dict(t="Napisz wiadomość", steps=[P("Kliknij {Napisz}", "new1", "new1b"), P("Plik dodasz", "new2", "new2b")]),
]
G.save(guides)
