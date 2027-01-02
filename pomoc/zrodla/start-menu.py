#!/usr/bin/env python3
"""Buduje pomoc/start-menu.json. Użycie: python3 pomoc/zrodla/start-menu.py <folder repozytorium Start-Menu-by-Paker>
Treść: start-menu.txt, ekrany: ekrany/start-menu.py (uruchom najpierw). Kolejność instrukcji jest używana w programie."""
import pathlib, re, sys
from wspolne import Guide, okno, catalog, table, LANGS
R = pathlib.Path(sys.argv[1]); S = (R / "src/main.cpp").read_text("utf-8-sig")
T = dict(l.split("=", 1) for l in (R / "tools/teksty.txt").read_text("utf-8-sig").splitlines() if "=" in l); T = {k: v.split("|") for k, v in T.items()}
SRC = table(R / "pasek/tools/teksty.txt")   # przyciski paska; te z menu mają pierwszeństwo
for p, e in re.findall(r'L"([^"]+)", L"([^"]+)"', S):
    if e in T["en"]: i = T["en"].index(e); SRC[p] = [p, e] + [T[l][i] for l in LANGS[2:]]
G = Guide("start-menu", SRC, catalog("start-menu")); step = G.step
P = lambda start, *shots: step(start, okno("Komputer", shots[0]), play=" ".join("L:" + x for x in shots))
guides = [
 dict(t="Otwórz program", steps=[P("Naciśnij klawisz", "menu"), P("Możesz też", "szukaj")]),
 dict(t="Miej ulubione pod ręką", steps=[P("Kliknij program prawym", "prawy")]),
 dict(t="Menu kołowe pod kursorem", steps=[P("Naciśnij Windows + Alt", "kolo")]),
 dict(t="Ustaw po swojemu", steps=[P("Kliknij prawym przyciskiem puste", "ustawienia", "ust"), P("W zakładce {Wygląd}", "wyglad1", "wyglad"), P("W {Ustawienia programu}", "ust1", "ust2"), P("Złap myszą górny róg menu", "menu")]),
 # od piątej: pasek (program otwiera instrukcję z &g=4)
 dict(t="Programy i okna", steps=[P("Kliknij ikonę, aby", "p-prog"), P("Przytrzymaj Alt", "p-alttab"), P("Kliknij kreskę", "p-pulpit"), P("Strzałka przed", "p-ikony0", "p-ikony"), P("Masz Menedżera plików", "p-pliki")]),
 dict(t="Zestaw dwóch programów", steps=[P("Kliknij program na pasku", "p-prog"), P("Oba programy mają", "p-zestaw0", "p-zestaw")]),
 dict(t="Twój dzień", steps=[P("Kliknij napis", "p-dzien0", "p-dzien"), P("Pogoda pojawi", "p-miasto"), P("Kliknij notatkę", "p-notatka0", "p-notatka"), P("Ustaw czas", "p-minutnik0", "p-minutnik"), P("Okienko jest za", "p-dzien")]),
 dict(t="Szybkie ustawienia", steps=[P("Kliknij ikony sieci", "p-szybkie0", "p-szybkie"), P("Kliknij kółko", "p-sprzet0", "p-sprzet")]),
 dict(t="Skopiuj raz, wklej później", steps=[P("Włącz {Historia schowka", "p-schowek0"), P("Naciśnij Windows + V", "p-schowek")]),
 dict(t="Motywy i postacie", steps=[P("Kliknij pasek prawym", "p-motyw0", "p-motyw"), P("Na pasku może", "p-postac0", "p-postac"), P("W tym samym oknie", "p-wyglad"), P("Włącz {Okna", "p-okna"), P("Masz kilka monitorów", "p-monitory")]),
 dict(t="Menu, pasek albo oba", steps=[P("W ustawieniach menu", "modul"), P("W ustawieniach paska", "p-modul")]),
 dict(t="Wróć do paska Windows", steps=[P("Kliknij {Wróć", "p-wroc")]),
]
G.save(guides)
