#!/usr/bin/env python3
"""Ekrany „Paker”. Użycie: PAKER_OKNA=<obrazy z gałęzi ekrany-wynik> python3 pomoc/zrodla/ekrany/paker.py
Okna robi prawdziwy Windows: windows/paker.yml, paker.ps1 i wspolne.ps1 na gałęzi „ekrany” repozytorium Paker."""
import os, okna
okna.convert("paker", os.environ["PAKER_OKNA"], {
 "op1": ("start", ["Otwórz archiwum…"], ["Otwórz archiwum…"], 1.6), "ex1": ("arch", ["Wypakuj", "Wypakuj tutaj"], ["Wypakuj", "Wypakuj tutaj"], 1.5),
 "pk1": ("start", ["Spakuj pliki…"], ["Spakuj pliki…"], 1.6), "pk2": ("dodaj", ["Pakuj", "Hasło:", "Format:"], ["Pakuj"], 1.2),
 "sd1": ("start", ["Wyślij na inne urządzenie"], ["Wyślij na inne urządzenie"], 1.6), "sd2": ("wyslij", [], [], 1),
 "rc1": ("start", ["Odbierz z innego urządzenia"], ["Odbierz z innego urządzenia"], 1.6), "rc2": ("odbierz", ["Kod z urządzenia wysyłającego:", "Pobierz"], ["Pobierz"], 1.3)})
