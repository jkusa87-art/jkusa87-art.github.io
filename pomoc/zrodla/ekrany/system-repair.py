#!/usr/bin/env python3
"""Ekrany „Naprawa systemu”. Użycie: PAKER_OKNA=<obrazy z gałęzi ekrany-wynik> python3 pomoc/zrodla/ekrany/system-repair.py
Okna robi prawdziwy Windows z danymi przykładowymi programu: windows/system-repair.yml, .ps1 i wspolne.ps1 na gałęzi „ekrany”."""
import os, okna
okna.convert("system-repair", os.environ["PAKER_OKNA"], {
 "di1": ("diag", ["Diagnozuj", "Zapisz raport"], ["Diagnozuj"], 1.6), "di2": ("diag", [], [], 1),
 "fi1": ("fix", ["Naprawy", "Napraw pliki systemowe (SFC)"], ["Naprawy", "Napraw pliki systemowe (SFC)"], 1.3), "fi2": ("fix", ["Wykonaj zaznaczone", "Najpierw utwórz punkt przywracania"], ["Wykonaj zaznaczone"], 1.5),
 "us1": ("usb", ["Pendrive ratunkowy", "Utwórz pendrive", "Odśwież"], ["Pendrive ratunkowy", "Utwórz pendrive"], 1.2), "us2": ("usb", ["Pendrive ratunkowy"], [], 1.4),
 "co1": ("copy", ["Kopia plików", "Kopiuj", "Zapisz na:"], ["Kopia plików", "Kopiuj"], 1.3)})
