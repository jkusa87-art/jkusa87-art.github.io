#!/usr/bin/env python3
"""Buduje pomoc/launcher.json. Użycie: python3 pomoc/zrodla/launcher.py <folder repozytorium Launcher-by-Paker>
Treść: launcher.txt, ekrany: ekrany/launcher.py (uruchom najpierw)."""
import ast, pathlib, re, sys
from wspolne import Guide, okno, tel, catalog
S = (pathlib.Path(sys.argv[1]) / "tools/teksty.py").read_text("utf-8")
SRC = {}
for v in ast.literal_eval(re.search(r"^T = (\{.*?^\})", S, re.M | re.S)[1]).values():
    f = v.split("|")
    if len(f) == 14: SRC[f[1]] = [f[1], f[0], *f[2:]]  # program ma najpierw angielski
G = Guide("launcher", SRC, catalog("launcher")); step = G.step
V = lambda start, *shots: step(start, okno("Telewizor", shots[0]), play=" ".join("L:" + x for x in shots))
F = lambda start, *shots: step(start, tel("Telefon", shots[0]), play=" ".join("L:" + x for x in shots))
A = lambda start, *shots: step(start, okno("Samochód", shots[0]), play=" ".join("L:" + x for x in shots))
guides = [
 dict(t="Pierwsze uruchomienie na telefonie", steps=[F("Na telefonie wybierz", "p-home1"), F("Ten sam program", "p-home2")]),
 dict(t="Menu Start i szukanie na telefonie", steps=[F("Dotknij znaku Start", "p-menu1", "p-menu2"), F("Lupa obok", "p-find1", "p-find2")]),
 dict(t="Ułóż ekran telefonu", steps=[F("Przytrzymaj aplikację w menu", "p-add1", "p-add2"), F("Przeciągnij jedną", "p-fold1", "p-fold2"), F("Przytrzymaj puste", "p-wid1", "p-wid2")]),
 dict(t="Motyw i kolor", steps=[F("Koło zębate", "p-look1", "p-menu-ust", "p-look2", "p-look3", "p-look4")]),
 dict(t="Dwie aplikacje obok siebie w samochodzie", steps=[A("Dotknij {Nowy zestaw}", "c-add1", "c-add2", "c-add3"), A("Dotknięcie zestawu", "c-set1", "c-set2")]),
 dict(t="Zakładki na telefonie i w samochodzie", steps=[F("Plus dodaje zakładkę. Wybierz", "p-tab1", "p-tab2", "p-tab3"), F("Dotknięcie zakładki", "p-tab4"), A("Plus dodaje zakładkę. Wybierz", "c-tab1", "c-tab2", "c-tab3", "c-tab4")]),
 dict(t="Mapy i start w samochodzie", steps=[A("Przyciski takie jak", "c-maps"), A("Dotknij {Ustawienia}, potem", "c-auto1", "c-menu-ust", "c-auto2")]),
 dict(t="Zakładki na telewizorze", steps=[V("Na pierwszym kafelku naciśnij", "tab1"), V("Plus dodaje zakładkę z aplikacją", "tab2", "tab3")]),
 dict(t="Przycisk Home na pilocie", steps=[V("Przy pierwszym", "home1"), V("Telewizor na to", "home2"), V("Fabryczny", "home3")]),
 dict(t="Ułóż kafelki po swojemu", steps=[V("Przytrzymaj OK na kafelku", "ord1", "ord2"), V("Ukryty kafelek", "ord3", "menu-ust", "ord4")]),
 dict(t="Nazwij wejścia HDMI", steps=[V("Przytrzymaj OK na wejściu", "hd1", "hd2"), V("Wskaż gotową", "hd3", "hd4")]),
 dict(t="Start po włączeniu telewizora", steps=[V("Przytrzymaj OK na aplikacji albo", "au1", "au2"), V("Start po wybudzeniu", "au3")]),
 dict(t="Zablokuj aplikacje PIN-em", steps=[V("W ustawieniach launchera", "pin1", "pin2", "pin3"), V("Przytrzymaj OK na aplikacji i", "pin4", "pin5")]),
 dict(t="Tapeta i ochrona ekranu", steps=[V("W pozycji {Tapeta}", "wa1", "wa2"), V("{Ukryj kafelki", "wa3", "wa4")]),
 dict(t="Zachowaj swoje ustawienia", steps=[V("{Zapisz kopię", "ko1"), V("Wczytasz ją", "ko2", "ko3")]),
]
G.save(guides)
