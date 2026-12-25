#!/usr/bin/env python3
"""Buduje pomoc/ip-scanner.json. Użycie: python3 pomoc/zrodla/ip-scanner.py <folder repozytorium IP-Scanner-by-Paker>
Treść: ip-scanner.txt, ekrany: ekrany/ip-scanner.py (uruchom najpierw). Kolejność instrukcji jest używana w programie."""
import json, pathlib, subprocess, sys
from wspolne import Guide, LANGS, catalog, okno
js = """const fs=require('fs'),d=process.argv[1];const s=fs.readFileSync(d+'/web/app.js','utf8');
const pe=Function(s.slice(s.indexOf('const TEXT'),s.indexOf('Object.assign(TEXT, moreTexts'))+';return TEXT')();
const m=Function(fs.readFileSync(d+'/web/texts-more.js','utf8').replace(/export /g,'')+';return moreTexts(a=>a)')();console.log(JSON.stringify({...pe,...m}))"""
D = json.loads(subprocess.check_output(["node", "-e", js, str(pathlib.Path(sys.argv[1]).resolve())]))
src = {v: [D[l][k] for l in LANGS] for k, v in D["pl"].items() if isinstance(v, str) and all(isinstance(D[l].get(k), str) for l in LANGS)}
G = Guide("ip-scanner", src, catalog("ip-scanner")); step = G.step
P = lambda start, *shots: step(start, okno("Komputer", shots[0]), play=" ".join("L:" + x for x in shots))
guides = [
 dict(t="Znajdź urządzenia w sieci", steps=[P("Program sam", "scan1"), P("Na liście", "scan2")]),
 dict(t="Sprawdź, czy ktoś obcy korzysta z Twojej sieci", steps=[P("Przy kolejnych", "new1"), P("Nie znasz", "new2")]),
 dict(t="Otwórz stronę lub pliki urządzenia", steps=[P("Kliknij urządzenie", "open1", "open1b"), P("{RDP", "open2")]),
 dict(t="Obudź komputer przez sieć", steps=[P("Zaznacz komputer", "wake1", "wake1b")]),
 dict(t="Nazwij urządzenia i zapisz listę", steps=[P("Zaznacz urządzenie", "name1", "name1b"), P("Otwórz menu", "exp1", "exp1b")]),
]
G.save(guides)
