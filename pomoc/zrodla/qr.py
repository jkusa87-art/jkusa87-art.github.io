#!/usr/bin/env python3
"""Buduje pomoc/qr.json. Użycie: python3 pomoc/zrodla/qr.py <folder repozytorium QR-by-Paker>
Treść: qr.txt, ekrany: ekrany/qr.py (uruchom najpierw). Kolejność instrukcji jest używana w programie."""
from wspolne import Guide, okno, tel, i18n
G = Guide("qr", *i18n("shared/i18n.js")); step = G.step
P = lambda start, *shots: step(start, okno("Komputer", shots[0]), play=" ".join("L:" + x for x in shots))
F = lambda start, *shots: step(start, tel("Telefon", shots[0]), play=" ".join("L:" + x for x in shots))
guides = [
 dict(t="Skanuj bezpiecznie", steps=[F("Kliknij {Włącz", "scan1"), P("Kod jest na", "scan2"), F("Zanim klikniesz", "scan3")]),
 dict(t="Kod do domowego Wi-Fi", steps=[P("Otwórz {Generuj", "wifi1"), P("Wpisz nazwę", "wifi2"), P("Kliknij {Zapisz PNG", "wifi3")]),
 dict(t="Kolor i logo", steps=[P("Wybierz kolor", "look1"), P("Pod napisem", "look2"), P("{Zapisz PNG} pasuje", "look3")]),
]
G.save(guides)
