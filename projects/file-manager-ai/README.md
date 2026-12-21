# Menedżer plików AI by Paker / File Manager AI by Paker
Kandydat 0.9.0-rc.2. **Nie jest wydaniem instalacyjnym.**

Wspólny lokalny interfejs HTML/CSS/JS oraz adaptery Electron (Windows) i Android (Storage Access Framework). Wybrano JS zamiast Fluttera, aby współdzielić kod z Office/QR i nie wymagać pełnego dostępu do plików Androida.

## Zakres
- Wybór folderu przez system, nawigacja, lista plików i folderów, filtr nazwy, tworzenie folderu, kopiowanie pojedynczych plików między wybranymi katalogami. Bez celowego nadpisywania. W obu adapterach kod weryfikuje zawartość kopii SHA-256; wykonanie przetestowano na lokalnym systemie plików (Node/Linux).
- 14 nazw aplikacji i podstawowych etykiet, angielski fallback, motyw systemowy/jasny/ciemny. Nazwa w UI aktualizuje się po wyborze języka.
- Lokalny asystent regułowy PL/EN: `znajdź raport` / `find report`. Ograniczony do bieżącej listy; nie jest modelem generatywnym.
- Bez dostępu do sieci w podstawowej aplikacji, konta, mikrofonu, uprawnienia do całej pamięci, instalacji APK przez aplikację ani dowolnych poleceń powłoki.

## Budowanie
Windows: Node i npm, `npm install`, `npm start`, `npm run dist` (Electron/NSIS prototyp; wymagany standardowy instalator Paker).
Android: Java 17, Android SDK 35, Gradle zgodny z AGP 8.7.3; `cd android && gradle assembleDebug`. Debug wyłącznie do lokalnych testów; nie publikować. Wydanie produkcyjne wymaga bezpiecznego podpisu i testów na urządzeniu.
Testy: `npm test` (Node 24; testy bez zewnętrznych bibliotek).
## Standard
[STANDARD.md](https://github.com/jkusa87-art/jkusa87-art.github.io/blob/main/STANDARD.md), [AI_ASSISTANT_STANDARD.md](https://github.com/jkusa87-art/jkusa87-art.github.io/blob/main/AI_ASSISTANT_STANDARD.md).
Nie dodawać wpisu do produkcyjnego katalogu przed gotowymi instalatorami. Identyfikator proponowany: io.github.jkusa87art.filemanager. Nazwy plików: File-Manager-AI-Windows.exe, File-Manager-AI-Android.apk.
## Braki i dalsze kroki
- Test aktualizacji Windows i test pakietów na emulatorze Androida opisano w tests/RESULTS.md. Pozostają testy na fizycznych urządzeniach, podpisy, pełny instalator PakerSoft z animacją, ikona i pasek banerowy oraz weryfikacja skrótów Windows i motywu.
- Prototyp desktop: przenoszenie/zmiana nazwy pojedynczego pliku na tym samym woluminie przez ekskluzywne utworzenie twardego dowiązania i usunięcie starej nazwy. Wymaga wsparcia systemu plików; blokuje istniejące twarde dowiązania, konflikty i przestarzałe uchwyty. Cofnięcie tylko ostatniego przeniesienia lub zmiany nazwy w bieżącej sesji, bez nadpisania i tylko przy niezmienionym pliku. Zatwierdzanie przez dialog UI. Testy Node/Linux, nie Windows. Android: funkcje zmiany nazwy/przenoszenia/cofania celowo wyłączone do czasu walidacji SAF.
- Usuwanie, otwieranie pliku, archiwa, Paker Connect, przenoszenie między woluminami nie są gotowe.
- Nie wykonywać pracy nad plikami w katalogach aktywnie zmienianych przez inne procesy; walidacja ścieżek nie jest atomowa. Android SAF zależy od dostawcy dokumentów i może obejmować dostawców synchronizujących dane poza urządzenie; program sam nie przesyła danych. W razie przerwania operacji lub błędu weryfikacji możliwe jest pozostawienie niepełnej kopii lub dwóch nazw tego samego pliku. Nie wykonujemy automatycznej destrukcyjnej naprawy. Nie ma dziennika odzyskiwania po awarii. Nie używać prototypu na istotnych danych.
- Przed wydaniem: przegląd zależności, testy na urządzeniach, podpisy, SHA256SUMS.txt, weryfikacja zabezpieczeń, publikacja katalogu.

## Analiza folderu i duplikaty (0.3.0)
- Sumowanie znanych rozmiarów plików bez zawartości podfolderów, 5 największych plików, liczba folderów i plików o nieznanym rozmiarze. Nie jest to analiza całego dysku.
- Grupowanie kandydatów według rozmiaru, następnie SHA-256, bez usuwania. Limity: 256 MiB na plik, 1 GiB i 200 prób haszowania na skan; pliki puste nie są kandydatami. Przy błędach/pominięciu wynik jest oznaczony jako częściowy, zatrzymanie następuje między plikami. Zmiany w trakcie odczytu mogą być niewykrywalne u części dostawców SAF. Identyczny hash nie jest oceną bezpieczeństwa pliku.
- Workflow test-build.yml przygotowuje testowe EXE i debug APK, kontroluje zawartość APK i sumy SHA-256. Nie tworzy Releases, nie używa sekretów produkcyjnych. Lockfile jest przypięty. Przed produkcją sprawdzić aktualność zależności, testy urządzeń i podpis.
- Planowana sekcja katalogu: Pliki (pliki); starsze klienty: narzedzia. Nie publikować wpisu instalacyjnego przed zweryfikowanym wydaniem.

## Dwupanelowość i karty (0.4.0-alpha.1)
- Windows: domyślnie dwa panele; Android: jeden z przełącznikiem dwóch (na małym ekranie jeden pod drugim). Każdy panel ma maksymalnie 8 niezależnych kart z folderem, filtrem i sortowaniem. Przycisk nagłówka panelu wskazuje aktywny cel paska operacji. Po przełączeniu na kartę ze znanym folderem aplikacja ponownie pobiera listę; nie wykonuje automatycznych operacji na nieaktywnym panelu.
- Kopiowanie: wybierz plik → Kopiuj → aktywuj drugi panel → wybierz folder docelowy → Wklej. Prawy przycisk na pliku (desktop) lub przycisk ⋯ otwiera menu kontekstowe. Android nadal udostępnia wyłącznie kopiowanie. Kosz, podgląd, archiwa i przenoszenie między woluminami nie są zaimplementowane.
- Test UI opcjonalny: przy dostępnym Playwright i Chromium `CHROMIUM_PATH=/ścieżka/do/chromium node tests/ui-smoke.cjs`. Symulowany most Androida nie zastępuje testu SAF na urządzeniu.

## Kolejka kopiowania i wyszukiwanie w podfolderach (0.5.0-alpha.1)
- Zaznaczanie plików checkboxami, maks. 100 plików, także zaznaczenie widocznych. Foldery nie są kopiowane rekurencyjnie. Zmiana filtra i ponowne wczytanie karty usuwają zaznaczenie; menu pojedynczego pliku również zeruje zaznaczenie zbiorcze.
- Kolejka kopiuje sekwencyjnie do folderu wskazanego przy wklejaniu. Pauza po ukończeniu bieżącego pliku, wznowienie tylko jeszcze nie rozpoczętych pozycji w tym samym folderze. Błąd zatrzymuje kolejkę; sprawdzić folder docelowy przed wznowieniem. Nie ponawia automatycznie niezweryfikowanej kopii ani nie usuwa jej. Odrzucenie kolejki nie usuwa już skopiowanych plików. Kolejka działa tylko w bieżącej sesji, nie wznawia części pojedynczego pliku po awarii.
- Wyszukiwanie nazw plików i folderów w obrębie wybranego folderu, bez indeksowania dysku ani odczytu zawartości. Ograniczenia: maks. 100 odwiedzonych folderów, 5000 rozpatrzonych wpisów, 12 poziomów podfolderów, 200 wyników. Odczyt pojedynczej listy przez dostawcę SAF lub system plików może być większy lub wolniejszy; zatrzymanie działa między odczytami. Wyniki częściowe i błędy są oznaczone; kliknięcie wyniku otwiera folder zawierający, bez otwierania pliku lub wykonywania operacji na nim.

## Podgląd i szczegóły (0.6.0-alpha.1)
- Przycisk Podgląd / szczegóły i menu pojedynczego pliku: nazwa, rozmiar i data z listy folderu oraz opcjonalna suma SHA-256 (maks. 256 MiB).
- Tekst UTF-8 (TXT, LOG, CSV, TSV, Markdown, JSON, XML, INI, CFG, YAML, HTML/HTM) do 256 KiB jako zwykły tekst, bez wykonywania kodu, linków i interpretowania HTML. Pliki binarne i nieprawidłowy UTF-8 są odrzucane.
- PNG (bez animacji) i JPEG do 1 MiB, maks. 4096 px na bok i 8 mln pikseli; typ i wymiary są sprawdzane przed przekazaniem obrazu do wbudowanego dekodera. Nie obsługujemy SVG, PDF, Office ani filmów. W razie błędu renderowania pozostają szczegóły.
- Dane podglądu nie są celowo zapisywane, wysyłane do AI ani uruchamiane. Odczyt tylko przez wybrany uchwyt, z limitem i weryfikacją zmian; nadal obowiązują ograniczenia dostawców SAF i nieatomowych operacji desktop. Nie gwarantujemy wyczyszczenia pamięci procesu po zamknięciu podglądu.
- Etykiety w 14 językach. Systemowe Wstecz zamyka podgląd, a zamknięcie usuwa jego zawartość z interfejsu. Wymaga testów na rzeczywistym Androidzie i Windows.

## Kosz odzyskiwania (0.7.0-alpha.1, desktop)
- Dla pojedynczego zaznaczonego zwykłego pliku, po potwierdzeniu, tworzy unikalny widoczny folder `Paker-Recovery-*` bezpośrednio w pierwotnym katalogu i przenosi plik bez zmiany nazwy, używając dotychczasowego mechanizmu ekskluzywnego hardlink/unlink na tym samym woluminie. Istniejące hardlinki, zmienione uchwyty i pliki w folderach odzyskiwania są odrzucane.
- Lista kosza (maks. 100 wpisów) istnieje w bieżącej sesji. Przywracanie oryginalnej nazwy i lokalizacji wymaga potwierdzenia, nie nadpisuje istniejących plików i nie usuwa wpisu przy błędzie. Nie ma funkcji trwałego usunięcia ani opróżniania kosza. Po restarcie użytkownik może ręcznie przenieść plik z widocznego folderu odzyskiwania do jego katalogu nadrzędnego. Pusty folder pozostaje po przywróceniu; ewentualne sprzątanie ręczne po sprawdzeniu zawartości.
- Nie jest to integracja z systemowym Koszem Windows. Nie obsługuje folderów ani plików na systemach plików bez hardlinków. W razie błędu podczas przenoszenia mogą pozostać oba wpisy lub pusty folder, a lista sesji nie musi zawierać nieukończonej operacji. Należy sprawdzić oba miejsca; brak automatycznego kasowania.
- Android: akcje kosza są celowo ukryte i nieobsługiwane przez natywny adapter, do czasu testów bezpiecznego przenoszenia i przywracania przez dostawców SAF. Nie dodano uprawnień.
- Weryfikacja Node/Linux i symulacji UI nie zastępuje testu na Windows/NTFS, exFAT, zasobach sieciowych ani przy równoczesnej modyfikacji plików przez inny proces.

## Masowa zmiana nazw (0.8.0-alpha.1, desktop)
- Zaznacz 2–100 plików w aktywnym folderze, wybierz masową zmianę nazw. Tryby: dodanie prefiksu, sufiksu przed ostatnim rozszerzeniem lub nowa baza z numeracją 01, 02 itd. (100 pozycji używa trzech cyfr). Kolejność to bieżące sortowanie panelu. Pliki z kropką na początku i bez innej kropki są traktowane jako bez rozszerzenia.
- Podgląd pokazuje wszystkie stare i nowe nazwy oraz konflikty jeszcze przed zatwierdzeniem. Nazwy docelowe nie mogą już istnieć, także przy zmianie wyłącznie wielkości liter; nie obsługujemy zamiany nazw w cyklu. Porównanie wstępne jest konserwatywne (NFC i wielkie litery), a natywny adapter ponawia kontrolę rzeczywistych wpisów katalogu i korzysta z ekskluzywnego hardlink/unlink. Nie nadpisuje celowo innych plików.
- Przed zmianami adapter sprawdza wszystkie uchwyty, zakres jednego katalogu, unikatowość, brak istniejących hardlinków i kolizji. Operacja jest sekwencyjna, nie atomowa. Przy błędzie zatrzymuje się i raportuje liczbę zweryfikowanych zmian, niepewną parę nazw i liczbę nierozpoczętych pozycji. Nie ponawia i nie cofa automatycznie operacji. Po częściowym wykonaniu sprawdź obie nazwy w katalogu. Zbiorcze cofanie nie jest dostępne; poprzednie cofanie pojedynczej operacji zostaje wyłączone po rozpoczęciu serii.
- Działa tylko w prototypie desktop na systemie plików wspierającym hardlinki. Android: akcja ukryta do czasu weryfikacji operacji SAF. Nie dodano uprawnień, przesyłania danych ani zewnętrznych usług. Etykiety w 14 językach.

## Zestawy aplikacji od 0.9.0-rc.2
Otwórz asystenta lub wybierz plik i potwierdź „Propozycje aplikacji”. Wybierz „Utwórz pakiet aplikacji”, zaznacz programy i sprawdź listę „Wybrane”. Zapis wymaga potwierdzenia i wyboru nowego pliku z końcówką .pakerpack.json. Zestaw ma format 1 zgodny z Paker.Intelligence.SmartWorkspace. Zawiera wyłącznie identyfikatory aplikacji. Czytnik i edytor PDF pełnią różne role, podobnie jak edytor dokumentów i drukarka PDF.

W Menedżerze Paker z funkcją Smart Migration otwórz import zestawu i sprawdź dostępne pozycje. Zestaw nie jest instalatorem. Wersja Android Menedżera wymaga osobnego wdrożenia funkcji przeglądu zestawów. Sam Menedżer plików nie uruchamia programów, nie instaluje APK i nie przegląda procesów.

Katalog offline pochodzi z wersji 6874a94 strony PakerSoft. Dostępność i zgodność rozstrzyga docelowy Menedżer na podstawie bieżącego katalogu. Zestawy testowe można sprawdzić w środowisku Linux z Node i .NET 8 poleceniem `bash tests/sdk/check.sh`. Test pobiera SDK i katalog o przypiętych sumach SHA-256. Aplikacja nie pobiera tych danych z sieci w czasie pracy.
