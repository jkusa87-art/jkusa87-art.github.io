#!/usr/bin/env python3
"""Buduje pomoc/web-browser.json. Użycie: python3 pomoc/zrodla/web-browser.py <folder repozytorium Web-Browser-by-Paker>
Treść: web-browser.txt, ekrany: ekrany/web-browser.py (uruchom najpierw). Kolejność instrukcji jest używana w programie."""
import json, pathlib, subprocess, sys
from wspolne import Guide, okno
r = json.loads(subprocess.check_output(["node", "-e", "const I=require(process.argv[1]);console.log(JSON.stringify({src:Object.fromEntries(Object.entries(I.D).map(([k,v])=>[k,[k,...v]])),names:I.CODES.map((l)=>I.APP[l])}))", str(pathlib.Path(sys.argv[1]).resolve() / "desktop/ui/i18n.js")]))
G = Guide("web-browser", r["src"], r["names"]); step = G.step
P = lambda start, *shots: step(start, okno("Komputer", shots[0]), play=" ".join("L:" + x for x in shots))
guides = [
 dict(t="Na start", steps=[P("Otwórz ustawienia", "ads2", "def1"), P("Gwiazdka", "def2", "def2b")]),
 dict(t="Reklamy i okienka cookie", steps=[P("Tarcza", "ads1", "ads1b"), P("Większość", "ads2b")]),
 dict(t="Podejrzane strony", steps=[P("Widzisz takie", "scam1"), P("Ochrona jest", "scam2")]),
 dict(t="Bezpieczne hasła", steps=[P("Otwórz w menu", "pass1", "pass1b"), P("Kliknij {Dodaj", "pass2"), P("{Sprawdź hasła}", "pass3", "pass3b"), P("Na stronie logowania", "pass4", "pass4b")]),
 dict(t="Prywatne przeglądanie", steps=[P("W menu", "priv1"), P("To nie jest", "priv1b")]),
 dict(t="Tryb rodzinny", steps=[P("W ustawieniach", "fam1", "fam1b"), P("Blokowane", "fam2")]),
 dict(t="Programy i panel boczny", steps=[P("Kliknij {Programy}", "apps1", "apps1b"), P("Najedź", "apps2"), P("{Panel boczny}", "side1", "side1b"), P("Kliknij nazwę", "side2", "side2b")]),
]
G.save(guides)
