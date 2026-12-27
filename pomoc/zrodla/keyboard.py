#!/usr/bin/env python3
"""Buduje pomoc/keyboard.json. Użycie: python3 pomoc/zrodla/keyboard.py <folder repozytorium Keyboard-by-Paker>
Treść: keyboard.txt, ekrany: ekrany/keyboard.py (uruchom najpierw). Kolejność instrukcji jest używana w programie."""
from wspolne import Guide, okno, tel, i18n
G = Guide("keyboard", *i18n("shared/i18n.js")); step = G.step
P = lambda start, *shots: step(start, okno("Komputer", shots[0]), play=" ".join("L:" + x for x in shots))
T = lambda start, *shots: step(start, tel("Telefon", shots[0]), play=" ".join("L:" + x for x in shots))
guides = [
 dict(t="Włącz klawiaturę", steps=[T("Kliknij {Włącz}", "on1"), T("Kliknij {Wybierz}", "on2", "on2b")]),
 dict(t="Pisz szybciej", steps=[T("W zakładce {Pisanie}", "lang1", "lang1b"), T("{Autokorekta}", "fix1")]),
 dict(t="Duże klawisze", steps=[T("W zakładce {Wygląd}", "big1", "big1b")]),
 dict(t="Dyktuj bez internetu", steps=[T("W zakładce {Dyktowanie}", "dic1", "dic1b"), T("Pobierz model", "dic2", "dic2b")]),
 dict(t="Własne skróty", steps=[T("W zakładce {Skróty", "abc1", "abc1b"), T("Kliknij {Dodaj skrót}", "abc2", "abc2b")]),
]
G.save(guides)
