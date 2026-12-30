#!/usr/bin/env python3
"""Buduje pomoc/taskbar.json. Użycie: python3 pomoc/zrodla/taskbar.py <folder repozytorium Taskbar-by-Paker>
Treść: taskbar.txt, ekrany: ekrany/taskbar.py (uruchom najpierw). Nazwy przycisków: tools/teksty.txt programu."""
import pathlib, sys
from wspolne import Guide, okno, catalog, table
G = Guide("taskbar", table(pathlib.Path(sys.argv[1]) / "tools/teksty.txt"), catalog("taskbar"))
P = lambda start, *shots: G.step(start, okno("Komputer", shots[0]), play=" ".join("L:" + x for x in shots))
G.save([
 dict(t="Programy i okna", steps=[P("Kliknij ikonę, aby", "prog"), P("Przytrzymaj Alt", "alttab"), P("Kliknij kreskę", "pulpit"), P("Strzałka przed", "ikony0", "ikony")]),
 dict(t="Twój dzień", steps=[P("Kliknij napis", "dzien0", "dzien"), P("Pogoda pojawi", "miasto"), P("Kliknij notatkę", "notatka0", "notatka"), P("Ustaw czas", "minutnik0", "minutnik"), P("Okienko jest za", "dzien")]),
 dict(t="Szybkie ustawienia", steps=[P("Kliknij ikony sieci", "szybkie0", "szybkie"), P("Kliknij kółko", "sprzet0", "sprzet")]),
 dict(t="Motywy i postacie", steps=[P("Kliknij pasek prawym", "motyw0", "motyw"), P("Na pasku może", "postac0", "postac"), P("W tym samym oknie", "wyglad")]),
 dict(t="Wróć do paska Windows", steps=[P("Kliknij {Wróć", "wroc")]),
])
