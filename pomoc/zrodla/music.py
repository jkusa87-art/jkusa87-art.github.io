#!/usr/bin/env python3
"""Buduje pomoc/music.json. Użycie: python3 pomoc/zrodla/music.py <folder repozytorium Music-by-Paker>
Treść: music.txt, ekrany: ekrany/music.py (uruchom najpierw). Kolejność instrukcji jest używana w programie."""
from wspolne import Guide, okno, i18n
G = Guide("music", *i18n("shared/i18n.js")); step = G.step
P = lambda start, *shots: step(start, okno("Komputer", shots[0]), play=" ".join("L:" + x for x in shots))
guides = [
 dict(t="Słuchaj serwisów w jednym oknie", steps=[P("W {Serwisy}", "svc1"), P("Strzałka cofa", "svc2")]),
 dict(t="Dodaj własną muzykę", steps=[P("Otwórz {Utwory}", "own1"), P("Program sam", "own2", "own2b"), P("Kliknij utwór", "own3", "own3b")]),
 dict(t="Ułóż listę odtwarzania", steps=[P("Przy utworze", "lst1", "lst1b"), P("Gotowe listy", "lst2", "lst2b")]),
 dict(t="Dźwięk i wyłączanie na noc", steps=[P("{Korektor} zmienia", "eq1", "eq1b"), P("{Timer snu}", "slp1", "slp1b"), P("Na komputerze", "min1")]),
 dict(t="Słuchaj niezależnych wykonawców z Audius", steps=[P("W zakładce Audius", "net1", "net1b"), P("Utwór z Audius", "net2")]),
 dict(t="Słuchaj podcastów", steps=[P("W zakładce {Podcasty}", "pod1", "pod1b"), P("Kliknij podcast", "pod2", "pod2b"), P("Program pamięta", "pod3")]),
]
G.save(guides)
