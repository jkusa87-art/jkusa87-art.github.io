#!/usr/bin/env python3
"""Buduje pomoc/notepad.json. Użycie: python3 pomoc/zrodla/notepad.py <folder repozytorium Notepad-by-Paker>
Treść: notepad.txt, ekrany: ekrany/notepad.py (uruchom najpierw). Kolejność instrukcji jest używana w programie."""
from wspolne import Guide, okno, i18n
G = Guide("notepad", *i18n("shared/i18n.js")); step = G.step
P = lambda start, *shots: step(start, okno("Komputer", shots[0]), play=" ".join("L:" + x for x in shots))
guides = [
 dict(t="Zapisz notatkę", steps=[P("Kliknij {Nowa notatka}", "not1", "not1b"), P("Karteczka czeka", "not2")]),
 dict(t="Zrób listę zakupów", steps=[P("Kliknij {Nowa lista}", "lst1", "lst1b"), P("W sklepie", "lst2", "lst2b")]),
 dict(t="Ustaw przypomnienie", steps=[P("Otwórz notatkę", "rem1"), P("Możesz ustawić", "rem2")]),
 dict(t="Przyklej karteczkę do pulpitu", steps=[P("W programie na", "pin1"), P("Karteczka zostaje", "pin1b")]),
 dict(t="Edytuj pliki tekstowe", steps=[P("Przejdź do", "txt1", "txt1b"), P("{Szukaj i zamień}", "txt2", "txt2b", "txt2c"), P("{Zapisz} zmienia", "txt3")]),
 dict(t="Mów zamiast pisać", steps=[P("Kliknij {Powiedz}", "say1", "say1b"), P("{Wywiad} nagra", "say2")]),
]
G.save(guides)
