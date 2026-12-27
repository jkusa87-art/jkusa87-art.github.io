#!/usr/bin/env python3
"""Buduje pomoc/office.json. Użycie: python3 pomoc/zrodla/office.py <folder repozytorium Office-by-Paker>
Treść: office.txt, ekrany: ekrany/office.py (uruchom najpierw). Kolejność instrukcji jest używana w programie."""
from wspolne import Guide, okno, wiersz
G = Guide("office", *wiersz("office", "public/i18n.js")); step = G.step
P = lambda start, *shots: step(start, okno("Komputer", shots[0]), play=" ".join("L:" + x for x in shots))
guides = [
 dict(t="Zacznij pracę", steps=[P("Wybierz, co chcesz", "start")]),
 dict(t="Napisz dokument", steps=[P("Po prostu pisz", "doc1"), P("Zaznacz tekst", "doc2", "doc3")]),
 dict(t="Policz w tabeli", steps=[P("Wpisz liczby", "tab1", "tab2"), P("Zaznacz dane", "tab3", "tab4")]),
 dict(t="Zrób prezentację", steps=[P("Dodaj slajdy", "sl1", "sl2"), P("{▶ Pokaz}", "sl3", "sl4")]),
 dict(t="Zapisz i wyślij", steps=[P("{Zapisz jako", "sv1", "sv2"), P("{📤", "sv3")]),
]
G.save(guides)
