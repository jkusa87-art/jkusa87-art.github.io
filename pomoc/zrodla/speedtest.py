#!/usr/bin/env python3
"""Buduje pomoc/speedtest.json. Użycie: python3 pomoc/zrodla/speedtest.py <folder repozytorium Speedtest-by-Paker>
Treść: speedtest.txt, ekrany: ekrany/speedtest.py (uruchom najpierw). Kolejność instrukcji jest używana w programie."""
from wspolne import Guide, okno, i18n
G = Guide("speedtest", *i18n("shared/i18n.js")); step = G.step
P = lambda start, *shots: step(start, okno("Komputer", shots[0]), play=" ".join("L:" + x for x in shots))
guides = [
 dict(t="Zmierz prędkość internetu", steps=[P("Zatrzymaj pobieranie", "spd1"), P("{Pobieranie} to", "spd2", "spd2b")]),
 dict(t="Sprawdź swój adres IP", steps=[P("Otwórz {Adres", "ip1", "ip1b"), P("Zobaczysz to", "ip2"), P("Tu sprawdzisz", "ip3", "ip3b")]),
 dict(t="Porównaj wyniki", steps=[P("W {Historia}", "his1", "his1b"), P("{Eksport CSV}", "his2")]),
 dict(t="Gdy strony się nie otwierają", steps=[P("W zakładce Ping", "png1", "png1b"), P("W zakładce DNS", "dns1", "dns1b")]),
]
G.save(guides)
