#!/usr/bin/env python3
"""Buduje pomoc/invoices.json. Użycie: python3 pomoc/zrodla/invoices.py <folder repozytorium Invoices-by-Paker>
Treść: invoices.txt, ekrany: ekrany/invoices.py (uruchom najpierw). Kolejność instrukcji jest używana w programie."""
from wspolne import Guide, okno, catalog
# program jest po polsku (faktury i KSeF są polskie), więc nazwy przycisków są takie same w każdym języku
SRC = """Ustawienia|Zapisz dane firmy|Utwórz certyfikat do prób|Sprawdź połączenie|Nowa faktura|Pobierz dane po NIP|Wystaw i wyślij do KSeF|Zapisz PDF|Drukuj|Dodaj wpłatę|Wystaw korektę|Koszty|Pobierz z KSeF|Raport|Pliki dla księgowej""".split("|")
G = Guide("invoices", {x: [x] * 14 for x in SRC}, catalog("invoices")); step = G.step
APP = (G.app / "app/app.js").read_text("utf-8") + (G.app / "app/index.html").read_text("utf-8")
assert all(x in APP for x in SRC), [x for x in SRC if x not in APP]
P = lambda start, *shots: step(start, okno("Komputer", shots[0]), play=" ".join("L:" + x for x in shots))
guides = [
 dict(t="Przygotuj program", steps=[P("W {Ustawienia}", "set1"), P("Kliknij {Utwórz", "set2", "set3")]),
 dict(t="Wystaw fakturę", steps=[P("Kliknij {Nowa faktura}", "new1", "new2"), P("Wpisz, co", "new3"), P("Kliknij {Wystaw i", "new4", "new5", "new6")]),
 dict(t="Przekaż ją klientowi i odnotuj wpłatę", steps=[P("Kliknij fakturę", "pay1", "pay2"), P("Gdy klient", "pay3", "pay4", "pay5")]),
 dict(t="Popraw wystawioną fakturę", steps=[P("Wysłanej", "kor1"), P("Podaj przyczynę", "kor2")]),
 dict(t="Koszty i pliki dla księgowej", steps=[P("W {Koszty}", "cost1", "cost2"), P("W {Raport}", "rep1")]),
]
G.save(guides)
