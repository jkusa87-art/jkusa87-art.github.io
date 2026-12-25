#!/usr/bin/env python3
"""Buduje pomoc/pdf-reader.json. Użycie: python3 pomoc/zrodla/pdf-reader.py <folder repozytorium PDF-Reader-by-Paker>
Treść: pdf-reader.txt ({klucz} = tekst programu o tym kluczu), ekrany: ekrany/pdf-reader.py (uruchom najpierw)."""
import json, pathlib, subprocess, sys
from wspolne import Guide, okno
src = json.loads(subprocess.check_output(["node", pathlib.Path(__file__).with_name("pdf-editor.mjs"), pathlib.Path(sys.argv[1]).resolve()]))
G = Guide("pdf-reader", src, src["appName"]); step = G.step
P = lambda start, *shots: step(start, okno("Komputer", shots[0]), play=" ".join("L:" + x for x in shots))
guides = [
 dict(t="Czytaj wygodnie", steps=[P("Kliknij {openPdf", "open1"), P("W menu", "menu1", "menu1b")]),
 dict(t="Znajdź i wróć", steps=[P("Kliknij lupę", "find1", "find1b"), P("Wybierz {bookmark", "mark1", "mark1b")]),
 dict(t="Zaznacz ważne miejsca", steps=[P("Wybierz {toolHigh", "high1", "high1b"), P("{toolNoteShort}", "note1", "note1b"), P("Czerwona", "save1")]),
 dict(t="Podpisz dokument", steps=[P("Wybierz {toolSign", "sign1", "sign1b"), P("Przeciągnij podpis", "sign1c")]),
]
G.save(guides)
