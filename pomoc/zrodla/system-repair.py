#!/usr/bin/env python3
"""Buduje pomoc/system-repair.json. Użycie: python3 pomoc/zrodla/system-repair.py <folder repozytorium System-Repair-by-Paker>
Treść: system-repair.txt, ekrany: ekrany/system-repair.py (uruchom najpierw). Kolejność instrukcji jest używana w programie."""
import pathlib, sys
from wspolne import Guide, okno, catalog, table
G = Guide("system-repair", table(pathlib.Path(sys.argv[1]) / "src/i18n_dict.txt", False), catalog("system-repair")); step = G.step
P = lambda start, *shots: step(start, okno("Komputer", shots[0]), play=" ".join("L:" + x for x in shots))
guides = [
 dict(t="Sprawdź, co jest nie tak", steps=[P("Kliknij {Diagnozuj}", "di1", "di2")]),
 dict(t="Napraw Windows", steps=[P("Kliknij {Naprawy}", "fi1"), P("Kliknij {Wykonaj", "fi2")]),
 dict(t="Przygotuj pendrive ratunkowy", steps=[P("Zrób go", "us1"), P("Gdy Windows", "us2")]),
 dict(t="Uratuj swoje pliki", steps=[P("{Kopia plików}", "co1")]),
]
G.save(guides)
