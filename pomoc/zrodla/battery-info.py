#!/usr/bin/env python3
"""Buduje pomoc/battery-info.json. Użycie: python3 pomoc/zrodla/battery-info.py <folder repozytorium Battery-Info-by-Paker>
Treść: battery-info.txt, ekrany: ekrany/battery-info.py (uruchom najpierw). Kolejność instrukcji jest używana w programie."""
import json, pathlib, sys
from wspolne import Guide, okno, catalog, LANGS
d = json.loads((pathlib.Path(sys.argv[1]) / "desktop/renderer/locales/i18n.json").read_text("utf-8"))  # kluczem jest nazwa pola, nie tekst polski
G = Guide("battery-info", {k: [d[l][k] for l in LANGS] for k in d["en"] if all(k in d[l] for l in LANGS)}, catalog("battery-info")); step = G.step
P = lambda start, *shots: step(start, okno("Komputer", shots[0]), play=" ".join("L:" + x for x in shots))
guides = [
 dict(t="Ile mocy pobiera laptop", steps=[P("Pośrodku widać", "pow1", "pow1b")]),
 dict(t="Czy bateria jest zużyta", steps=[P("Porównaj {full}", "wear1"), P("{save} zapisze", "wear2")]),
 dict(t="Słuchawki, mysz i klawiatura", steps=[P("W części {dev}", "dev1")]),
 dict(t="Przypomnienie o ładowaniu", steps=[P("Otwórz {more}", "rem1", "rem1b"), P("Ustaw, przy ilu", "rem2")]),
]
G.save(guides)
