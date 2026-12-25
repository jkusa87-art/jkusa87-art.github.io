#!/usr/bin/env python3
"""Buduje pomoc/partition-tools.json. Użycie: python3 pomoc/zrodla/partition-tools.py <folder repozytorium Partition-Tools-by-Paker>
Treść: partition-tools.txt, ekrany: ekrany/partition-tools.py (uruchom najpierw). Kolejność instrukcji jest używana w programie."""
import json, pathlib, re, sys
from wspolne import Guide, okno
js = (pathlib.Path(sys.argv[1]) / "desktop/renderer/i18n.js").read_text("utf-8")
raw = "".join(json.loads(m) for m in re.findall(r'RAW \+?= ("(?:[^"\\]|\\.)*")', js))
src = {p[0]: p for p in (l.split("|") for l in raw.split("\n")) if len(p) == 14}
G = Guide("partition-tools", src, ["Partition Tools by Paker"] * 14); step = G.step
P = lambda start, *shots: step(start, okno("Komputer", shots[0]), play=" ".join("L:" + x for x in shots))
guides = [
 dict(t="Zmień rozmiar partycji", steps=[P("Kliknij partycję", "size1", "size1b"), P("Przeciągnij", "size2"), P("Na razie nic", "size3", "size3b")]),
 dict(t="Nowa partycja w wolnym miejscu", steps=[P("Kliknij wolne", "new1", "new1b"), P("Podaj rozmiar", "new2"), P("Zmieniłeś zdanie", "new3")]),
 dict(t="Kopia dysku i przywracanie", steps=[P("W dziale {Obrazy", "copy1", "copy1b"), P("Kliknij {Utwórz kopię", "copy2", "copy2b"), P("Żeby ją", "copy3", "copy3b")]),
 dict(t="Uratuj dane z uszkodzonego dysku", steps=[P("Dysk zwalnia", "save1"), P("Najpierw kopiuje", "save2"), P("Możesz przerwać", "save3", "save3b")]),
 dict(t="Zamień MBR na GPT", steps=[P("Zaznacz dysk", "conv1", "conv1b"), P("Pliki zostają", "conv2")]),
 dict(t="Sprawdź stan dysku", steps=[P("W dziale {Diag", "diag1", "diag1b", "diag1c"), P("{Test odczytu", "diag2", "diag2b", "diag2c")]),
]
G.save(guides)
