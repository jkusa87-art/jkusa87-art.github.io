#!/usr/bin/env python3
"""Buduje pomoc/downloads.json. Użycie: python3 pomoc/zrodla/downloads.py <folder repozytorium Downloads-by-Paker>
Treść: downloads.txt, ekrany: ekrany/downloads.py (uruchom najpierw). Kolejność instrukcji jest używana w programie."""
from wspolne import Guide, okno, i18n
G = Guide("downloads", *i18n("shared/i18n.js")); step = G.step
P = lambda start, *shots: step(start, okno("Komputer", shots[0]), play=" ".join("L:" + x for x in shots))
guides = [
 dict(t="Pobierz plik", steps=[P("Wklej adres pliku", "get1", "get1b"), P("{Tryb wolny}", "slow1")]),
 dict(t="Pobierz torrent", steps=[P("Kliknij {Otwórz plik", "tor1", "tor1b"), P("Inni pobierający", "tor2"), P("Program jednocześnie", "tor2b")]),
 dict(t="Pliki z serwisów z logowaniem", steps=[P("Otwórz {Serwisy", "svc1"), P("Zaloguj się", "svc1b")]),
 dict(t="Steruj z telefonu", steps=[P("Otwórz {Telefon", "tel1", "tel1b"), P("Zeskanuj kod", "tel2")]),
 dict(t="Podcasty i nowości same się pobierają", steps=[P("W {Kanały", "rss1"), P("Zaznacz {Pobieraj", "rss1b")]),
]
G.save(guides)
