#!/usr/bin/env python3
"""Buduje pomoc/phone-backup.json. Użycie: python3 pomoc/zrodla/phone-backup.py <folder repozytorium phone-backup>
Treść: phone-backup.txt, ekrany: ekrany/phone-backup.py (uruchom najpierw). Kolejność instrukcji jest używana w programie."""
import json, pathlib, subprocess, sys
from wspolne import Guide, okno, catalog
r = json.loads(subprocess.check_output(["node", "-e", "global.window={};require(process.argv[1]);console.log(JSON.stringify(Object.values(window.PakerJezyki.T)))", str(pathlib.Path(sys.argv[1]).resolve() / "desktop/jezyki.js")]))
SRC = {v[0]: v for v in r if len(v) == 14}
# pełna kopia Androida jest po polsku i angielsku, więc w pozostałych językach przyciski mają angielskie nazwy
WEB = {"Zrób kopię zapasową": "Back up", "Wybierz folder z kopią…": "Choose backup folder…", "Przywróć zaznaczone": "Restore selected"}
H = (pathlib.Path(sys.argv[1]) / "index.html").read_text("utf-8")
for p, e in WEB.items():
    assert p in H and f"'{e}'" in H, p; SRC[p] = [p] + [e] * 13
G = Guide("phone-backup", SRC, catalog("phone-backup")); step = G.step
P = lambda start, *shots: step(start, okno("Komputer", shots[0]), play=" ".join("L:" + x for x in shots))
guides = [
 dict(t="Skopiuj zdjęcia i pliki", steps=[P("Podłącz telefon", "cp1"), P("Kliknij {Wybierz", "cp2"), P("Zaznacz, co chcesz", "cp3", "cp4", "cp5")]),
 dict(t="iPhone: kontakty i wiadomości", steps=[P("Najpierw zrób", "ip1", "ip2"), P("Wybierz kopię", "ip3", "ip4", "ip5")]),
 dict(t="Android: pełna kopia", steps=[P("Otwórz pełną", "ad1", "ad2"), P("Kliknij rysunek", "ad3", "ad4", "ad5"), P("Zaznacz, co skopiować", "ad6", "ad7")]),
 dict(t="Przenieś kopię na nowy telefon", steps=[P("Podłącz nowy", "re1"), P("Zaznacz, co przywrócić", "re2", "re3")]),
]
G.save(guides)
