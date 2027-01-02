# Nowe menu ustawień: co zostało

Ta gałąź jest tylko do pracy, nie łączymy jej z main. Wzór: Radio 1.13.3 i Czytnik PDF 0.11.34.

Dla każdego programu z `paker-theme.js`: najnowszy main, `python scripts/wspolne.py <repo>`, poprawka `<repo>.patch` z tego folderu (jeśli jest), `sync.sh` lub `sync.js`, `python tests/klik_ustawienia.py`, testy programu, `scripts/wydawanie/numer.py`, RELEASE.md (wzór w Radiu), `scripts/wydawanie/wydaj.sh`, po wydaniu gałąź `wydano-<Repo>-vX.Y.Z`. Programy .NET: też `net.py` (numer pakietu Androida i opis wydania w workflow).

Uwagi do programów:
- Office: sprawdzić ciemny wygląd menu (program odwraca barwy filtrem).
- Battery-Info: przełącznik „dark” zna tylko jasny i ciemny. Zastąpić go wspólnym wyborem z trybem automatycznym, przenieść dawny wybór. Do paker-theme.js dodać data-kolor, jeśli zostaje niebieski.
- Komunikatory: test e2e czyta .ps-box i dawne zakładki .ps-t (pierwszy to teraz „wstecz”, drugi wiersz „Ustawienia programu”).
- IMEI i Cleaner-Pro: dodatek z kopią ustawień jest już we wspólnym pliku, sprawdzić ich testy.
- Video-by-Paker i strona (wideo, muzyka, wideo-tv): data-kolor="#3b9eff", wideo-tv zbudować od nowa. Strona: hardcheck, termo, pdf-editor, print-to-pdf przez scripts/sync_web.py, vidaa przez scripts/vidaa.py.
- Bez instrukcji: Printer-Service, Security, debloat-pro, Parental-Control (menu nie pokazuje wtedy „Jak to działa”).

Bez wspólnego pliku:
- Android natywnie: wspolne/PakerSettings.kt (WiFi-Scanner, termo-s0-40, Battery-Info, phone-backup) i PakerSettings.cs (Paker, Paker-Menedzer: dwa ekrany, wybór typu urządzenia). Menu w prawym górnym rogu; tryb zmieniać po chwili albo po zamknięciu, bo programy tworzą wtedy ekran od nowa.
- WinForms: Print-to-PDF (SettingsForm.cs), Paker (SettingsForm.cs), Paker-Menedzer.
- C++: Start-Menu, Taskbar, System-Repair, Parental-Control. Kotlin: Launcher.
Na końcu: `python scripts/wspolne.py --sprawdz` i automatyczne sprawdzanie wersji na GitHubie.
