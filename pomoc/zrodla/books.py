#!/usr/bin/env python3
"""Buduje pomoc/books.json. Użycie: python3 pomoc/zrodla/books.py <folder repozytorium Books-by-Paker>
Treść: books.txt, ekrany: ekrany/books.py (uruchom najpierw). Kolejność instrukcji jest używana w programie."""
from wspolne import Guide, okno, i18n
G = Guide("books", *i18n("shared/i18n.js")); step = G.step
P = lambda start, *shots: step(start, okno("Komputer", shots[0]), play=" ".join("L:" + x for x in shots))
guides = [
 dict(t="Dodaj książkę i czytaj", steps=[P("Kliknij {Dodaj książki…}", "add1", "add2"), P("Kliknij okładkę", "red1", "red1b"), P("A− i A+", "red2", "red2b")]),
 dict(t="Spis treści i zakładki", steps=[P("{Spis treści} przeniesie", "toc1", "toc1b"), P("W {Zakładki}", "mar1", "mar1b"), P("Kliknij zakładkę", "mar2")]),
 dict(t="Słuchaj audiobooka", steps=[P("Dodaj pliki MP3", "aud1"), P("−15 i +30", "aud2", "aud2b"), P("Zasypiasz", "aud3")]),
 dict(t="Skąd wziąć książki", steps=[P("W tej zakładce", "svc1", "svc1b"), P("Są też sklepy", "svc2")]),
 dict(t="Czytaj na kilku komputerach", steps=[P("Kliknij {Folder z", "dir1"), P("Na drugim komputerze", "dir2")]),
]
G.save(guides)
