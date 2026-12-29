#!/usr/bin/env python3
"""Buduje pomoc/file-recovery.json. Użycie: python3 pomoc/zrodla/file-recovery.py <folder repozytorium File-Recovery-by-Paker>
Treść: file-recovery.txt, ekrany: ekrany/file-recovery.py (uruchom najpierw). Kolejność instrukcji jest używana w programie."""
from wspolne import Guide, okno, raw
G = Guide("file-recovery", *raw("file-recovery", "desktop/renderer/i18n.js")); step = G.step
P = lambda start, *shots: step(start, okno("Komputer", shots[0]), play=" ".join("L:" + x for x in shots))
guides = [
 dict(t="Odzyskaj skasowane pliki", steps=[P("Po lewej wybierz dysk", "find1", "find1b"), P("Zaznacz pliki", "find2"), P("Kliknij {Zmień folder}", "find3", "find3b")]),
 dict(t="Odzyskaj pliki po formatowaniu", steps=[P("Kliknij {Szukaj głęboko}", "deep1", "deep1b"), P("Szukanie możesz zatrzymać", "deep2")]),
 dict(t="Uszkodzony dysk", steps=[P("Gdy zobaczysz ostrzeżenie", "copy1"), P("Kliknij {Szukaj w kopii}", "copy2")]),
 dict(t="Dysk z BitLockerem", steps=[P("Odblokuj dysk w Windows", "bit1", "bit1b")]),
 dict(t="Dysk SSD i dysk systemowy", steps=[P("Na dysku SSD", "ssd1")]),
]
G.save(guides)
