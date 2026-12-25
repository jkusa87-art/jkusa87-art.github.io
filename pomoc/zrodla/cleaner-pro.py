#!/usr/bin/env python3
"""Buduje pomoc/cleaner-pro.json. Użycie: python3 pomoc/zrodla/cleaner-pro.py <folder repozytorium Cleaner-Pro-by-Paker>
Treść: cleaner-pro.txt, ekrany: ekrany/cleaner-pro.py (uruchom najpierw). Kolejność instrukcji jest używana w programie."""
import json, pathlib, re, sys
from wspolne import Guide, okno
raw = "".join(json.loads(m) for m in re.findall(r'RAW \+?= ("(?:[^"\\]|\\.)*")', (pathlib.Path(sys.argv[1]) / "renderer/i18n.js").read_text("utf-8")))
src = {p[0]: p for p in (l.split("|") for l in raw.split("\n")) if len(p) == 14}
G = Guide("cleaner-pro", src, ["Cleaner Pro by Paker"] * 14); step = G.step
P = lambda start, *shots: step(start, okno("Komputer", shots[0]), play=" ".join("L:" + x for x in shots))
guides = [
 dict(t="Posprzątaj dysk", steps=[P("Kliknij {Analizuj", "home1", "home1b"), P("Zaznacz, co", "clean1"), P("Zamknij programy", "clean2", "clean2b")]),
 dict(t="Przyspiesz start komputera", steps=[P("W dziale {Autostart", "start1", "start1b"), P("W zakładce {Usługi", "start2", "start2b")]),
 dict(t="Programy i aktualizacje", steps=[P("Kliknij {Rzadko", "prog1", "prog1b"), P("W dziale {Aktualizacje", "upd1", "upd1b")]),
 dict(t="Rejestr i cofanie zmian", steps=[P("Rejestr czyść", "reg1", "reg1b"), P("Przed naprawą", "reg2")]),
 dict(t="Reklamy i prywatność", steps=[P("{Blokada", "ads1"), P("Zanim zmienisz", "priv1", "priv1b")]),
 dict(t="Klucz BitLocker", steps=[P("Windows potrafi", "bl1", "bl1b"), P("Kliknij {Zapisz klucz", "bl2"), P("Możesz też", "bl3")]),
 dict(t="Komputer dla seniora", steps=[P("Otwórz {Komputer dla", "sen1", "sen1b"), P("Kliknij {Pokaż plan", "sen2", "sen2b"), P("Zapisz pracę", "sen3"), P("Odczekaj 5", "sen4", "sen4b"), P("Coś przestało", "sen5")]),
]
G.save(guides)
