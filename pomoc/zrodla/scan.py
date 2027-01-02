#!/usr/bin/env python3
"""Buduje pomoc/scan.json. Użycie: python3 pomoc/zrodla/scan.py <folder repozytorium Scan-by-Paker>
Treść: scan.txt, ekrany: ekrany/scan.py (uruchom najpierw). Kolejność instrukcji jest używana w programie."""
import json, pathlib, subprocess, sys
from wspolne import Guide, okno, tel, i18n
src, names = i18n("src/i18n.js")
# napisy programu na telefon: {polski: [13 języków]}
src = {**json.loads(subprocess.check_output(["node", "-e", "const D=require(process.argv[1]).D;console.log(JSON.stringify(Object.fromEntries(Object.entries(D).map(([k,v])=>[k,[k,...v]]))))", str(pathlib.Path(sys.argv[1]).resolve() / "telefon/i18n.js")])), **src}
G = Guide("scan", src, names); step = G.step
P = lambda start, *shots: step(start, okno("Komputer", shots[0]), play=" ".join("L:" + x for x in shots))
T = lambda start, *shots: step(start, tel("Telefon", shots[0]), play=" ".join("L:" + x for x in shots))
guides = [
 dict(t="Zeskanuj dokument", steps=[P("Połóż kartkę", "scan1"), P("Zaznacz myszką", "scan2", "scan2b"), P("Wpisz nazwę", "scan3")]),
 dict(t="Wiele stron w jednym PDF", steps=[P("Połóż następną", "multi1"), P("Kolejność stron", "multi2"), P("Kliknij {Zapisz /", "multi3")]),
 dict(t="Popraw stronę", steps=[P("Strona leży", "fix1"), P("Skan się", "fix2"), P("Niepotrzebną", "fix3")]),
 dict(t="Dołącz istniejący PDF", steps=[P("Kliknij {Dodaj", "add1"), P("Plik dołączy", "add2", "add2b")]),
 dict(t="Nie widać skanera?", steps=[P("Włącz skaner", "find1")]),
 dict(t="Zeskanuj telefonem", steps=[T("Na telefonie dotknij", "t-scan1", "t-scan2"), T("Sprawdź rogi", "t-scan3"), T("Dodaj kolejne", "t-scan4", "t-scan5")]),
 dict(t="Skan dowodu telefonem", steps=[T("Dotknij {Skanuj dowód}", "t-id1", "t-id2"), T("Wpisz, dla kogo", "t-id3", "t-id4")]),
]
G.save(guides)
