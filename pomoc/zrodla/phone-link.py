#!/usr/bin/env python3
"""Buduje pomoc/phone-link.json. Użycie: python3 pomoc/zrodla/phone-link.py <folder repozytorium Phone-Link-by-Paker>
Treść: phone-link.txt, ekrany: ekrany/phone-link.py (uruchom najpierw). Kolejność instrukcji jest używana w programie."""
from wspolne import Guide, okno, tel, i18n
G = Guide("phone-link", *i18n("shared/i18n.js")); step = G.step
P = lambda start, *shots: step(start, okno("Komputer", shots[0]), play=" ".join("L:" + x for x in shots))
T = lambda start, *shots: step(start, tel("Telefon", shots[0]), play=" ".join("L:" + x for x in shots))
guides = [
 dict(t="Połącz telefon z komputerem", steps=[T("Zainstaluj program", "con1", "con1b"), P("Na komputerze kliknij {Sparuj}", "con2"), step("Porównaj cyfry", okno("Komputer", "con3"), tel("Telefon", "con3b"), wire=2)]),
 dict(t="Pliki z telefonu na komputerze", steps=[P("Włącz {Pendrive}", "usb1", "usb1b")]),
 dict(t="Telefon jako kamera", steps=[P("Włącz {Kamera}", "cam1", "cam1b"), P("W Teams", "cam2")]),
 dict(t="Telefon jako gładzik i pilot", steps=[P("Na komputerze otwórz {Sterowanie", "pad1", "pad1b"), T("Na telefonie otwórz", "pad2", "pad2b")]),
 dict(t="Telefon na ekranie komputera", steps=[P("Otwórz {Ekran telefonu}", "mir1", "mir1b"), P("Włącz {Ekran telefonu na", "mir2", "mir2b"), P("Kliknij {Przełącz", "mir3")]),
 dict(t="Powiadomienia z telefonu na komputerze", steps=[T("Włącz {Powiadomienia} w", "not1", "not1b"), T("Przyciskiem {Wybierz", "not2", "not2b"), P("Na komputerze otwórz {Powiadomienia}", "not3", "not4", "not4b")]),
]
G.save(guides)
