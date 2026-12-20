# Microsoft Store / Windows — oddzielna ścieżka MSIX

Ta zmiana **nie wydaje nowej wersji**. Używa tych samych plików
PyInstaller x64, które sprawdzono w istniejącym teście instalatora NSIS.
Pakiet MSIX jest kompletny dopiero po zaliczeniu MakeAppx w Windows CI.
Nie instalujemy niepodpisanego pakietu, nie tworzymy zastępczego certyfikatu
i nie modyfikujemy magazynu zaufania.

- Tożsamość rozwojowa: `PakerSoft.AISecurity.Development`, testowy wydawca,
  wersja pakietu `0.20.0.0`. Ekran aplikacji nadal ma wersję 0.20.0-beta.1
  i istniejącą obsługę 14 języków. Grafiki kafelków pochodzą z ikony
  dostarczonej przez właściciela. Nazwa systemowa tego pilota jest angielska.
- Windows SDK MakeAppx: pakiet jest niepodpisany, bez nowych usług, sterowników,
  autostartu, rozszerzeń czy rejestracji protokołu. `runFullTrust` jest
  jedyną zadeklarowaną ograniczoną funkcją, ponieważ to istniejąca aplikacja
  desktopowa Win32. Zgodność z wymaganiami sklepu pozostaje do weryfikacji.
- Porównanie SHA-256 każdego pliku w MSIX z układem wejściowym, w tym
  skanera, workerów, bibliotek i informacji o licencjach. Brak tolerancji
  dla nieoczekiwanych plików, podpisów, duplikatów i zmiany danych.
  Kontrole syntetyczne nie zastępują walidacji MakeAppx ani działania po instalacji.

## Do wykonania przed zgłoszeniem do Microsoft Store

1. Zweryfikować rzeczywistą, przypisaną tej aplikacji tożsamość i Publisher
   w Partner Center (nie używać tożsamości testowej ani danych innego produktu).
2. Przygotować docelowy manifest, lokalizowane nazwy pakietu, opis użycia
   `runFullTrust`, politykę prywatności i poprawne obrazy katalogowe.
3. Zweryfikować działanie po instalacji w środowisku testowym Store, szczególnie
   uruchamianie workerów, zapis konfiguracji i baz, dostęp do plików, usuwanie
   pakietu i zgodność migracji danych z istniejącą instalacją NSIS.
4. Uzyskać zatwierdzenie certyfikacyjne Store; nie deklarować pełnej ochrony
   w tle czy automatycznego monitorowania, których aplikacja nie implementuje.
5. Oddzielny kanał EXE pozostaje niepodpisany do czasu uzyskania zaufanego
   poświadczenia podpisywania kodu. Podpisanie tylko zewnętrznego instalatora
   nie wystarcza do zgłoszenia MSI/EXE: trzeba zweryfikować również pliki PE,
   urządzenia testowe, aktualizacje i podpis deinstalatora. Nie ufać
   samopodpisanym certyfikatom na urządzeniach użytkowników.

Dokumentacja Microsoft:
- https://learn.microsoft.com/en-us/windows/apps/publish/faq/get-started-with-the-microsoft-store
- https://learn.microsoft.com/en-us/windows/apps/publish/publish-your-app/msi/app-package-requirements
- https://learn.microsoft.com/en-us/windows/msix/desktop/desktop-to-uwp-manual-conversion
