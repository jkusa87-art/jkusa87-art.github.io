# Ochrona AI by Paker 0.20.0-beta.1 — stan przekazania do wydania (2026-12-21)

**Tylko kontrolowany pilot. Nie publikować w stabilnym apps.json.** To lokalny skaner bezpieczeństwa i narzędzia pomocnicze, nie zamiennik pełnego antywirusa.

## Zaliczone
- Windows: [CI 50788794577](https://github.com/jkusa87-art/jkusa87-art.github.io/actions/runs/50788794577), 451 zaliczonych, 8 pominiętych; spakowane silniki, instalacja, ponowna instalacja, blokada zajętego pliku i ponowienia. Właściciel potwierdził uruchomienie instalatora na fizycznym Windows 11; UI pokazał aktywne ClamAV/YARA/AI Lab. Nagłówek daily v28218 był aktualny, ale niezweryfikowany; kod 75 oznaczał przerwę między próbami, nie udaną zmianę bazy.
- Bieżące źródła: lokalne unittest, 461 wykonanych przypadków (449 OK, 12 pominiętych, 0 błędów). Android wyłącznie INTERNET; bez nowych uprawnień.
- Android: [CI 50791451263](https://github.com/jkusa87-art/jkusa87-art.github.io/actions/runs/50791451263) sukces; Java portable core, Gradle debug/unsigned release/pilot, lint, podpis testowy, kontrola ID i uprawnień; emulator API 35, aktualizacja starego debug APK, 16 kontroli interfejsu, równoległa instalacja pilota, uruchomienie i usunięcie.
- Menedżer: [CI 50791848793](https://github.com/jkusa87-art/jkusa87-art.github.io/actions/runs/50791848793), 14 kontroli, rzeczywisty walidator ReleaseIntegrity.cs (blob 4496428b48a2aaffd57d5084ebef0a1523c2bb9b). Wpis z 14 nazwami, bez kolizji ID, kategoria narzedzia/sekcja bezpieczenstwo. Walidator odrzuca beta, draft, prerelease, brak SHA-256 i obce URL. Metadane wydania w teście są sztuczne; nie przeprowadzono pobierania produkcyjnego.
- APK TEST ONLY: io.github.jkusa87art.security.pilot; versionCode 21, versionName 0.20.0-beta.1-pilot; SHA-256 6c38d7a2889563e90495e09257133c20ed9dac54dbd44611b553d9698a20e970. Odrębny identyfikator i jednorazowy podpis debug. Nie jest ścieżką aktualizacji stabilnej. Jeśli Play Protect odmówi, nie omijać ochrony.

## Bramka produkcyjna (wciąż zablokowana)

1. Przenieść sprawdzone źródła do docelowego repozytorium (proponowane jkusa87-art/AI-Security-by-Paker, jeszcze nie istnieje). Utrzymać historię, licencje, dokumentację, podpisane kanały aktualizacji, branch protection i weryfikowane artefakty.
2. Ustalić rzeczywistą konfigurację podpisu Android i Authenticode Windows dla produktu. [Poprzednia kontrola](https://github.com/jkusa87-art/jkusa87-art.github.io/actions/runs/50692560837) wykazała brak produkcyjnych danych podpisu Android w repozytorium testowym. Nie eksportować kluczy; nie podpisywać stabilnego APK kluczem debug. Stabilny pakiet pozostaje io.github.jkusa87art.security. Wersja kodowa musi monotonicznie wzrastać.
3. Potwierdzić fizyczny Android, instalację/aktualizację podpisanej wersji oraz Windows 10/11, prawidłowy klucz deinstalacji, cichą instalację i skróty. Nie przenosić automatycznie haseł ani danych pilota.
4. Potwierdzić rzeczywistą autentyczność i legalność dystrybucji baz, niezależną skuteczność detekcji i fałszywe alarmy oraz przegląd prywatności i bezpieczeństwa (w szczególności sejfu). Syntetyczne testy nie dowodzą ochrony w czasie rzeczywistym. Brak automatycznego odczytu rozmów i komunikatorów.
5. Wydać produkcyjnie podpisane artefakty dopiero po spełnieniu powyższego, z faktycznym stabilnym tagiem, SHA-256 i rozmiarami z metadanych GitHub release. Sprawdzić pobranie, uruchomienie, aktualizację i odinstalowanie z prawdziwego Menedżera. Dopiero wtedy zintegrować zatwierdzony wpis z apps.json; nie kopiować szkicu w ciemno.

Kandydat: źródła + Ochrona-AI-beta1-release-candidate-v5.diff + Ochrona-AI-beta1-auto-setup-v7.diff. Dokładny odcisk drzewa: 1cd904b3e54e210ba520fd5fe19cd0f3cac83ff582f1af7e6e791bd0aa597788. Nie przypisano numeru stabilnego i nie zmieniono głównej gałęzi ani stabilnych wydań.
