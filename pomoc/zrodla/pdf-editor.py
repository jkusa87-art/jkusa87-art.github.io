#!/usr/bin/env python3
"""Buduje pomoc/pdf-editor.json. Użycie: python3 pomoc/zrodla/pdf-editor.py <folder repozytorium PDF-Editor-by-Paker>
Treść: pdf-editor.txt ({klucz} = tekst programu o tym kluczu), ekrany: ekrany/pdf-editor.py (uruchom najpierw)."""
import json, pathlib, subprocess, sys
from wspolne import Guide, okno
src = json.loads(subprocess.check_output(["node", pathlib.Path(__file__).with_suffix(".mjs"), pathlib.Path(sys.argv[1]).resolve()]))
G = Guide("pdf-editor", src, src["appName"]); step = G.step
K = lambda n: okno("Komputer", n)
P = lambda start, *shots: step(start, K(shots[0]), play=" ".join("L:" + x for x in shots))
guides = [
 dict(t="Popraw tekst i podpisz", steps=[P("Otwórz plik", "open1"), P("Kliknij {modeText}", "text1", "text1b", "text1c"), P("Kliknij {modeSign}", "sign1", "sign1b", "sign1c"), P("Na koniec", "save1")]),
 dict(t="Układaj, łącz i dziel", steps=[P("Pokaż wszystkie", "page1", "page1b"), P("Przycisk {add}", "join1", "join1b"), P("Chcesz mniejsze", "split1", "split1b")]),
 dict(t="Popraw tekst na skanie", steps=[P("Skan to zdjęcie", "ocr1"), P("Teraz kliknij", "ocr1b", "ocr1c")]),
 dict(t="Usuń poufne dane", steps=[P("Wybierz {modeRect}", "red1", "red1b", "red1c"), P("Sam prostokąt", "red2"), P("Powstanie nowa", "red2b")]),
 dict(t="Numery i znak wodny", steps=[P("{numbersShort} dodaje", "numbers1", "numbers1b"), P("{watermarkShort} to", "watermark1", "watermark1b")]),
 dict(t="Wyślij mały i bezpieczny plik", steps=[P("Plik za duży", "compress1", "compress1b"), P("Przycisk {passwordShort}", "password1", "password1b")]),
 dict(t="Druk i inne narzędzia", steps=[P("Pod przyciskiem", "more1", "more1b")]),
 dict(t="Zamień na Worda i porównaj", steps=[P("{xWord} zapisuje", "word1", "word1b"), P("{xCmp} pokazuje", "cmp1", "cmp1b", "cmp1c")]),
]
G.save(guides)
