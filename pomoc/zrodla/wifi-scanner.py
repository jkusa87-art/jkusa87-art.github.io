#!/usr/bin/env python3
"""Buduje pomoc/wifi-scanner.json. Użycie: python3 pomoc/zrodla/wifi-scanner.py <folder repozytorium WiFi-Scanner-by-Paker>
Treść: wifi-scanner.txt, ekrany: ekrany/wifi-scanner.py (uruchom najpierw). Kolejność instrukcji jest używana w programie."""
from wspolne import Guide, okno, raw
G = Guide("wifi-scanner", *raw("wifi-scanner", "shared/i18n.js")); step = G.step
P = lambda start, *shots: step(start, okno("Komputer", shots[0]), play=" ".join("L:" + x for x in shots))
guides = [
 dict(t="Zobacz sieci w pobliżu", steps=[P("Kliknij {Skanuj", "net1", "net1b"), P("Kliknij sieć", "net2", "net2b")]),
 dict(t="Wybierz najlepszy kanał", steps=[P("Otwórz {Kanały", "chan1", "chan1b"), P("Ten numer", "chan2")]),
 dict(t="Znajdź miejsce z najlepszym sygnałem", steps=[P("Wybierz swoją", "find1"), P("Chodź z", "find2")]),
 dict(t="Zapisz wynik", steps=[P("{CSV", "save1")]),
]
G.save(guides)
