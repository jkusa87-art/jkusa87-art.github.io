#!/usr/bin/env python3
"""Buduje pomoc/print-to-pdf.json. Użycie: python3 pomoc/zrodla/print-to-pdf.py <folder repozytorium Print-to-PDF-by-Paker>
Treść: print-to-pdf.txt, ekrany: ekrany/print-to-pdf.py (uruchom najpierw). Kolejność instrukcji jest używana w programie."""
import json, pathlib, re, subprocess, sys
from wspolne import Guide, catalog, okno, tel
R = pathlib.Path(sys.argv[1]).resolve()
# okna Windows: L.T("pl", "en") w kodzie i 12 pozostałych języków w Teksty.cs
STR = r'"(?:[^"\\]|\\.)*"'
en = {json.loads(a): json.loads(b) for f in (R / "PakerPDF").glob("*.cs") for a, b in re.findall(rf"L\.T\(({STR}),\s*({STR})\)", f.read_text("utf-8-sig"))}
src = {}
for k, v in re.findall(rf"\[({STR})\] = new\[\] \{{ ((?:{STR}(?:, )?)+) \}}", (R / "PakerPDF/Teksty.cs").read_text("utf-8-sig")):
    k = json.loads(k); src[k] = [k, en.get(k, k), *(json.loads(x) for x in re.findall(STR, v))]
# strona i Android: web/app.js + web/i18n-more.js
js = """const fs=require('fs'),d=process.argv[1];const s=fs.readFileSync(d+'/web/app.js','utf8'),m=fs.readFileSync(d+'/web/i18n-more.js','utf8').replace(/export /g,'');
const a=s.indexOf('const T = {');const T=Function(s.slice(a,s.indexOf('\\n};',a)+3)+';return T')();const M=Function(m+';return MORE')();console.log(JSON.stringify(Object.fromEntries(Object.keys(M).map(k=>[T.pl[k],[T.pl[k],T.en[k],...M[k]]]))))"""
src.update({k: v for k, v in json.loads(subprocess.check_output(["node", "-e", js, str(R)])).items() if k not in src})
G = Guide("print-to-pdf", src, catalog("print-to-pdf")); step = G.step
P = lambda start, *shots: step(start, okno("Komputer", shots[0]), play=" ".join("L:" + x for x in shots))
F = lambda start, *shots: step(start, tel("Telefon", shots[0]), play=" ".join("L:" + x for x in shots))
guides = [
 dict(t="Zapisz do PDF z każdego programu", steps=[P("Jeśli widzisz", "inst"), P("W dowolnym", "pust"), P("Kliknij {Zapisz jako", "zap")]),
 dict(t="Połącz pliki w jeden PDF", steps=[P("Kliknij {Dodaj", "dod"), P("Zaznacz plik", "poz", "gora"), P("Kliknij {Zapisz jako", "zap")]),
 dict(t="Zapisuj wydruki bez pytania", steps=[P("Kliknij koło", "ust1", "ust2"), P("Folder wybierzesz", "ust3"), P("Zostaw włączone", "ocr")]),
 dict(t="Na telefonie i w przeglądarce", steps=[F("Naciśnij {Wybierz", "tel1"), F("Kolejność zmienisz", "tel2", "tel2b")]),
]
G.save(guides)
