#!/usr/bin/env python3
"""Buduje pomoc/monitor.json. Użycie: python3 pomoc/zrodla/monitor.py <folder repozytorium Monitor-by-Paker>
Treść: monitor.txt, ekrany: ekrany/monitor.py (uruchom najpierw). Kolejność instrukcji jest używana w programie."""
from wspolne import Guide, okno, i18n
G = Guide("monitor", *i18n("shared/i18n.js")); step = G.step
P = lambda start, *shots: step(start, okno("Komputer", shots[0]), play=" ".join("L:" + x for x in shots))
guides = [
 dict(t="Sprawdź temperatury", steps=[P("Najważniejsze odczyty", "sen1"), P("Niżej jest", "sen2"), P("Windows nie pokazuje", "sen3")]),
 dict(t="Zobacz, co masz w komputerze", steps=[P("Otwórz {Sprzęt}", "hw1", "hw1b"), P("{Zapisz raport}", "hw2")]),
 dict(t="Zobacz wykres i zapisz odczyty", steps=[P("Zaznacz czujniki", "cha1"), P("Otwórz zakładkę {Wykres}", "cha2", "cha2b"), P("W zakładce {Historia}", "cha3")]),
 dict(t="Ustaw alarm przegrzania", steps=[P("W {Alarmy}", "ala1", "ala1b"), P("Zaznacz {Dźwięk}", "ala2")]),
 dict(t="Zmierz wydajność procesora", steps=[P("Zamknij inne", "tst1", "tst1b"), P("Po około 10", "tst2")]),
 dict(t="Pokaż odczyty na pulpicie", steps=[P("W kolumnie {Widżet}", "wid1"), P("Kliknij zębatkę", "wid2", "wid2b")]),
]
G.save(guides)
