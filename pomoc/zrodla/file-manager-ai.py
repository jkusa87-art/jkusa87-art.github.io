#!/usr/bin/env python3
"""Buduje pomoc/file-manager-ai.json. Użycie: python3 pomoc/zrodla/file-manager-ai.py <folder repozytorium File-Manager-AI-by-Paker>
Treść: file-manager-ai.txt, ekrany: ekrany/file-manager-ai.py (uruchom najpierw). Kolejność instrukcji jest używana w programie."""
import json, pathlib, subprocess, sys
from wspolne import Guide, okno, LANGS
r = json.loads(subprocess.check_output(["node", "-e", "global.window={};global.localStorage={getItem(){}};require(process.argv[1]);console.log(JSON.stringify({src:window.FM_I18N.D,names:window.FM_I18N.NAMES}))", str(pathlib.Path(sys.argv[1]).resolve() / "desktop/ui/i18n.js")]))
G = Guide("file-manager-ai", {k: v for k, v in r["src"].items() if len(v) == 14}, [r["names"][l] for l in LANGS]); step = G.step
P = lambda start, *shots: step(start, okno("Komputer", shots[0]), play=" ".join("L:" + x for x in shots))
guides = [
 dict(t="Kopiuj między folderami", steps=[P("W każdym panelu", "cp1"), P("Zaznacz pliki z klawiszem", "cp2", "cp2b")]),
 dict(t="Co zajmuje miejsce", steps=[P("Otwórz folder", "sp1"), P("Zobaczysz największe", "sp2")]),
 dict(t="Znajdź plik", steps=[P("Kliknij {Szukaj}", "fi1", "fi1b")]),
 dict(t="Zmień wiele nazw naraz", steps=[P("Zaznacz pliki i kliknij", "na1", "na1b"), P("Pomyłka?", "na2")]),
 dict(t="Spakuj i rozpakuj", steps=[P("{Spakuj do ZIP}", "zip1", "zip1b"), P("Archiwum otworzysz", "zip2")]),
]
G.save(guides)
