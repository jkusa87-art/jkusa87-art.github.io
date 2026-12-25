#!/usr/bin/env python3
"""Buduje pomoc/backup.json. Użycie: python3 pomoc/zrodla/backup.py <folder repozytorium Backup-by-Paker>
Treść: backup.txt, ekrany: ekrany/backup.py (uruchom najpierw). Kolejność instrukcji jest używana w programie."""
from wspolne import Guide, okno, i18n
G = Guide("backup", *i18n("shared/i18n.js")); step = G.step
P = lambda start, *shots: step(start, okno("Komputer", shots[0]), play=" ".join("L:" + x for x in shots))
guides = [
 dict(t="Pierwsza kopia", steps=[P("Kliknij {Nowe", "new1"), P("Dodaj foldery", "new2"), P("Zapisz zadanie", "run1", "run1b", "run1c")]),
 dict(t="Jak ma działać kopia", steps=[P("{Tryb kopii}", "mode1"), P("Zaznacz {Sprawdzaj", "mode2"), P("Wpisz 24", "mode3")]),
 dict(t="Sprawdź i przywróć", steps=[P("{Podgląd} pokaże", "dry1"), P("Raz na jakiś", "ver1"), P("Straciłeś", "res1"), P("Wynik każdej", "log1", "log1b")]),
 dict(t="Spakuj pliki do ZIP", steps=[P("W zakładce {Archiwum", "zip1", "zip1b"), P("Sprawdź nazwę", "zip2"), P("Masz stary", "chk1", "chk1b")]),
]
G.save(guides)
