# Standard programów Paker

Każdy program z rodziny Paker wygląda, instaluje się i zachowuje tak samo. Ten dokument jest obowiązujący: nowy program i każda zmiana w istniejącym muszą się z nim zgadzać.

## 1. Zasady ogólne

1. **Jedno źródło prawdy.** Nazwa, opis, ikona, animacja, platformy i linki programu są zapisane raz, w `apps.json` na tej stronie. Strona, Menedżer Paker na Windows i Menedżer na Androida czytają ten sam plik. Zmiana w jednym miejscu zmienia wszystko.
2. **Nazwa.** Zawsze „<Nazwa> by Paker”, przetłumaczona na 14 języków w polu `names`. Wyjątek stały: po polsku „QR Skaner i Generator by Paker”.
3. **Autor i wydawca.** Aplikacje własne wydaje PakerSoft; podpisem w programach, instalatorach i dokumentach jest **pakersoft.com**. Nie używamy w nich nazwy konta GitHub ani imienia i nazwiska. Nazwa konta zostaje tylko w adresach repozytoriów i stałych identyfikatorach technicznych (pakiet Android, MSIX, klucze). Publiczne opisy, metadane wydawcy, README i informacje o wydaniach koncentrują się na produkcie i marce by Paker, bez zbędnych nazw narzędzi użytych podczas prac. Nie składamy nieprawdziwych deklaracji autorstwa ani nie zmieniamy autentycznych metadanych historii Git. Zachowujemy istniejące informacje o współautorach, pochodzeniu kodu, bibliotekach, licencjach i wymaganych atrybucjach; nie zmieniamy historycznego autorstwa. Szczegóły: „Własny kod i licencje” niżej.
4. **Autor commitów.** We wszystkich repozytoriach: `PakerSoft.com <PakerSoft@gmail.com>`. Nigdy adres prywatny, także w kodzie, dokumentach i linkach programu.
5. **Platformy.** Każdy program powstaje na Windows i Androida; Linux (AppImage) i wersja w przeglądarce jako dodatek, jeśli technologia na to pozwala. Na Maca, iPhone’a i iPada nie robimy osobnych programów: dla nich jest wersja w przeglądarce (decyzja z 30.12.2026, bo tych plików prawie nikt nie pobierał).
6. **Bez konta i bez opłat.** Programy są darmowe, działają bez logowania, a dane zostają na urządzeniu użytkownika.
7. **Ten sam wygląd.** Ta sama ikona, ta sama animacja, ten sam pasek banerowy na dole, ta sama ikona ustawień z trybem i językiem w każdym programie.

## Własny kod i licencje (decyzja z 1.01.2027)

- **Nie kopiujemy cudzego kodu.** Z innych programów bierzemy tylko pomysły, a kod, teksty, ikony i układ piszemy po swojemu. Dotyczy to też kodu na wolnych licencjach (MIT, GPL i innych).
- **Kolejność wyboru** przy nowej funkcji: 1) własny kod, 2) to, co ma już system (np. rozpoznawanie tekstu w Windows), 3) gotowa biblioteka, ale tylko gdy napisanie jej od nowa jest nierealne: silnik przeglądarki, FFmpeg, odtwarzacz VLC, PDF.js, 7-Zip, rozpoznawanie mowy, sterowniki.
- **Małe rzeczy piszemy sami** i trzymamy w `wspolne/` w jednej wersji dla wszystkich programów. Kod QR: `wspolne/paker-qr.js` (tworzenie) i `wspolne/paker-qr-odczyt.js` (odczyt). Zapis GIF: `wspolne/paker-gif.js`. Rozpakowywanie danych deflate/zlib: `wspolne/paker-inflate.js`. Pliki ZIP w oknie programu i w przeglądarce (DOCX, XLSX, ODT i podobne): `wspolne/paker-zip.mjs` z typami `paker-zip.d.mts`; duże archiwa na dysku: `desktop/zip.cjs` w File-Manager-AI-by-Paker. Kody kreskowe (Code 128/39/93, EAN, UPC, ITF, Codabar): `wspolne/paker-kody.js`, Data Matrix: `wspolne/paker-kody2d.js`, PDF417 i Aztec: `wspolne/paker-pdf-aztec.js` (potrzebuje dwóch poprzednich); test wszystkich `tests/test_kody.cjs` z wzorami w `tests/kody.json`. Podgląd z aparatu czyta je w osobnym wątku, wzór: `shared/scan-worker.js` w Phone-Link-by-Paker. Mapa (kafelki, kropki, zdjęcia, gesty, klawiatura): `wspolne/paker-mapa.js` i `paker-mapa.css`, test `tests/test_mapa.cjs`; podpis autorów podkładu zostaje na mapie. Czytanie tagów, okładek i słów z plików muzycznych (MP3, FLAC, OGG, Opus, M4A, AAC, WAV): `wspolne/paker-tagi.js`, test w Music-by-Paker (`tests/tagi.js`). Kod QR w C#: `PakerCore/Qr*.cs` w Paker. Po zmianie odczytu QR uruchamiamy `node tests/test_qr_odczyt.cjs`.
- **Samej inspiracji nie opisujemy** w README, opisach wydań, na stronie ani w programie.
- **Zastępujemy wszędzie, gdzie się da, ale bez utraty funkcji.** Cudzą część wymieniamy na własną tylko wtedy, gdy program robi potem co najmniej to samo: te same funkcje, obsługiwany sprzęt, modele i formaty, nie gorsza dokładność i bezpieczeństwo. Jeśli cokolwiek by ubyło albo nie da się tego sprawdzić, część zostaje razem z licencją. Przed wydaniem porównujemy starą i nową wersję na tych samych danych. Z tego powodu bez zmian zostają: czytnik urządzeń w Battery-Info-by-Paker, przeliczanie temperatur w termo-s0-40 silnik i bazy w Printer-Service-by-Paker oraz opis formatów płyt w `shared/board.js` w Schematics-by-Paker (formaty nie mają publicznej dokumentacji ani norm, jedynym opisem są tamte projekty, więc wpisy o OpenBoardView i EagleView zostają).
- **Dopóki używamy cudzej części, jej licencja zostaje.** Autor i licencja są w jednym pliku (`NOTICE.md` albo `THIRD-PARTY-NOTICES.txt`) dołączonym do programu; w oknach programu i w README wystarczy odnośnik „Składniki”. Wpis usuwamy dopiero razem z tą częścią, nigdy wcześniej: skasowanie samej informacji łamie licencję i grozi usunięciem programu z GitHuba lub sklepu. Jeśli licencja wymaga informacji w innym miejscu (np. podpis OpenStreetMap na mapie, pogoda, zdjęcia), pokazujemy ją tam.
- Przy zastępowaniu cudzej części piszemy nową od zera według normy, dokumentacji albo własnych pomiarów, a nie przerabiając stary kod. Przeróbka nadal podlega starej licencji.

## 2. Ikona i animacja

- Pliki na stronie: `img/<id>.png` (ikona, przezroczyste tło) i `img/<id>-anim.webp` (animacja, przezroczyste klatki). W `apps.json` pola `icon` i `anim` wskazują na te pliki.
- Strona i Menedżery: po najechaniu na kafelek programu ikona zamienia się na animację. Tak samo na stronie, w Menedżerze na Windows i w Menedżerze na Androidzie (dotknięcie lub przytrzymanie).
- Środek okna programu: jeśli program pokazuje swoją ikonę na środku okna (ekran startowy, pusty stan typu „przeciągnij plik tutaj”), ta ikona też jest animowana, tą samą animacją.
- Instalator: pierwszy ekran pokazuje tę samą animację.
- Ikona `.exe`, skrótu i Androida jest generowana z tego samego PNG (`.ico` i ikony adaptacyjne), bez ręcznie rysowanych wariantów.
- Zmiana ikony: podmieniasz `img/<id>.png` i `img/<id>-anim.webp` na stronie, a przy najbliższym wydaniu programu odświeżasz `.ico`, klatki instalatora i ikonę Androida z tych samych plików. Pasek banerowy bierze ikonę z tego samego miejsca.

## 3. Instalator Windows

Wszystkie instalatory to NSIS (Modern UI 2). Wzorzec: instalator QR Skaner i Generator by Paker.

Kolejność ekranów:

1. Powitanie z animacją: po lewej animowana ikona programu (klatki `welcome-1…4.bmp`, kolejność 1-2-3-4-3-2, co 250 ms), tytuł i krótki opis w języku systemu.
2. Wybór języka: lista 14 języków (`langpage.nsh`), domyślnie zaznaczony język systemu. Zmiana języka uruchamia instalator ponownie z `/LANG=<id>`, wtedy ten ekran jest pomijany.
3. Licencja (`license.txt`).
4. Folder instalacji, domyślnie `Program Files\<Nazwa> by Paker`.
5. Instalacja (pasek postępu).
6. Zakończenie: ta sama grafika z boku, opcja „Uruchom program” (jako zwykły użytkownik, nie administrator).

Wymagania techniczne:

- `Unicode true`, kompresja `/SOLID lzma`, tylko 64-bit (komunikat i przerwanie na 32-bit).
- **Pierwszy `MUI_LANGUAGE` to `English`.** Gdy języka systemu nie ma w instalatorze, NSIS bierze pierwszy zadeklarowany. Tylko tak działa zasada „brak języka = angielski”.
- Wszystkie 14 języków w `MUI_LANGUAGE` i wszystkie teksty instalatora (`LangString`) w 14 językach.
- Wszystkie pliki `.nsi` i `.nsh` w UTF-8 **z** BOM. Bez BOM NSIS czyta polskie litery w złej stronie kodowej.
- `langpage.nsh` w jednej wersji, identycznej we wszystkich repozytoriach.
- Metadane pliku: `CompanyName` = PakerSoft, `Publisher` = pakersoft.com, `LegalCopyright` = „Copyright © 2026 PakerSoft (pakersoft.com) – licencja …”, `FileDescription` = „Instalator <Nazwa>”.
- Cichy tryb `/S` (używa go Menedżer) i klucz deinstalacji zgodny z `uninstallKey` w `apps.json`.
- **Osobne wydanie dla starszych Windows.** Plik `<Nazwa>-Windows7.exe` (32 bity, Electron 22, od Windows 7) powstaje w tym samym wydaniu co `<Nazwa>-Windows.exe`; w `apps.json` wpisujemy go w `downloads` → `windows-old`. Ma dopisek „(wersja testowa)” i zdanie, że nie był sprawdzony na prawdziwym Windows 7. Wzorzec: Notepad-by-Paker (`desktop/win7.cjs`, `installer/win7.nsh`, `tests/win7-*`, zadanie `desktop-windows7`).
- Nazwa pliku wydania: `<Nazwa>-Windows.exe`, bez numeru wersji, zgodnie z polem `asset` w `apps.json`.
- Deinstalator: ta sama ikona, te same 14 języków, usuwa wpis w „Aplikacjach” i **wszystkie skróty prowadzące do programu**: z pulpitu (użytkownika i wspólnego, także w OneDrive) i z menu Start, bez względu na to, czy utworzył je instalator, Menedżer Paker czy użytkownik. Skrótów do innych programów nie rusza.
- Wspólny kod: `skroty.nsh` obok `langpage.nsh`, w jednej wersji, identycznej we wszystkich repozytoriach (wzorzec: Start-Menu-by-Paker). Wywołanie w sekcji `Uninstall` przed usunięciem plików: `!insertmacro PakerUsunSkroty "$INSTDIR\${EXE}" all` (`current` przy instalacji bez administratora). Test wydania tworzy skrót na pulpicie, odinstalowuje program i sprawdza, że skrót zniknął, a obcy został.
- Menedżer Paker tworzy skrót na pulpicie tylko przy pierwszej instalacji programu; aktualizacja i naprawa nie przywracają skrótu usuniętego przez użytkownika. Skrót nie powstaje wcale, gdy wpis w `apps.json` ma `"desktopShortcut": false` (programy działające w tle, np. Menu Start).
- Zmiana nazwy programu dotyczy tylko nazwy widocznej (14 języków). Plik programu, folder instalacji, klucz odinstalowania, nazwy plików wydania i identyfikator aplikacji zostają. Dawne nazwy trafiają do `formerNames` w `apps.json` (Menedżer podpisuje wtedy skrót na nowo), a instalator usuwa skróty pod starą nazwą.
- Menedżer Paker przy uruchomieniu usuwa utworzone przez siebie skróty, których program już nie istnieje.
- Program, który działa w tle i zastępuje część systemu (np. Menu Start), domyślnie uruchamia się z Windows; wyłącznik jest w ustawieniach i program szanuje wybór użytkownika.
- Osobne okno z opcjami programu ma widoczny przycisk „OK”, który je zamyka (działa też Enter i Esc). Menu pod kołem zębatym go nie potrzebuje.

Android: pierwsze uruchomienie to ekran z animowaną ikoną, potem wybór języka (domyślnie język systemu).

## 4. Języki

Każdy program, jego instalator i jego wpis na stronie mają te same 14 języków: `en`, `pl`, `de`, `fr`, `es`, `it`, `pt`, `nl`, `cs`, `sk`, `uk`, `ru`, `tr`, `zh`.

Kolejność wyboru języka przy uruchomieniu:

1. Język wybrany ręcznie w programie (zapamiętany w ustawieniach).
2. Język systemu operacyjnego, jeśli jest na liście.
3. Angielski.

Zasady:

- W programie jest przełącznik języka (nazwy języków w ich własnym języku).
- Tłumaczony jest cały program: menu, okna, komunikaty, nazwa programu, pasek banerowy, „O programie”.
- Wzorzec kodu: `shared/i18n.js` w QR-by-Paker (programy webowe i Electron); w C# klasa `Lang.cs` jak w PDF Reader; na Androidzie foldery `values-<kod>` (13 plus domyślny angielski).
- Programy webowe i Electron (WiFi, HardCheck, Disk, Cleaner, Partition, Gamepad, Office): jeden plik `i18n.js` generowany z szablonu i słownika `pl|en|de|fr|es|it|pt|nl|cs|sk|uk|ru|tr|zh`. Kluczem jest polski tekst, wybór języka zapisuje się w `localStorage` (`paker-lang`), a w nagłówku jest `<select id="lang" data-notr>`. Przy ścisłym CSP (`style-src 'self'`) stylowanie selecta idzie przez klasę w `style.css`, nie przez `style`. Treść dokumentu użytkownika (edytor, siatka, slajdy) nie jest tłumaczona.
- Programy natywne w C++ (System Repair): `i18n.cpp` ze słownikiem w `i18n_data.inc`, język z `GetUserDefaultUILanguage`, brak języka = angielski.
- Znane braki: długie teksty pomocy i komunikaty zwracane przez system mogą być po polsku; Debloat Pro i Phone Backup mają jeszcze tylko PL/EN.
- Nowy tekst dostaje od razu wszystkie 14 tłumaczeń. Brakujące tłumaczenie pokazuje się po angielsku, nigdy po polsku.


### Lokalizowana nazwa aplikacji (obowiązkowa)

- Nazwa wyświetlana jest częścią lokalizacji, nie stałym angielskim napisem. Każda aplikacja ma komplet 14 nazw w polu `names` w `apps.json` (oraz w `wpis-do-apps.json`). Końcówka marki **by Paker** pozostaje niezmienna. Przykład: `pl: Menedżer plików AI by Paker`, `en: File Manager AI by Paker`.
- W oknie aplikacji, nagłówku, „O programie”, dialogach i banerach nazwa podąża za aktualnym językiem interfejsu: ręczny wybór użytkownika → język systemu → angielski. Zmiana języka aktualizuje nazwę w interfejsie bez restartu, gdy platforma to umożliwia.
- W systemowym menu aplikacji, na ekranie głównym Androida, w menu Start i ustawieniach systemowych używamy lokalizowanej nazwy zgodnie z mechanizmami platformy. Android: zasób `@string/app_name` w manifeście, domyślny zasób angielski i 13 tłumaczeń w `values-<kod>`. Windows: lokalizowana nazwa pakietu w MSIX, a dla klasycznego instalatora NSIS lokalizowany opis i skrót tworzony według języka instalacji; zmiana nazwy istniejącego skrótu lub wpisu deinstalacji przy zmianie języka tylko tam, gdzie jest bezpiecznie obsługiwana, bez duplikatów. Nie obiecujemy natychmiastowej zmiany nazwy przechowywanej przez system lub launcher.
- W Google Play i Microsoft Store przygotowujemy lokalizowane tytuły, krótkie opisy i opisy dla wszystkich obsługiwanych lokalizacji, z angielskim jako wersją domyślną; lokalizacja oferty zależy od możliwości, ustawień języka i zasad danego sklepu. Nazwa ma być naturalna, wyszukiwalna w danym języku i zgodna z limitami sklepu (nie dodajemy sztucznych słów kluczowych). Jeżeli pełna nazwa przekracza limit, przygotowujemy zwięzły lokalny tytuł zachowujący markę.
- Nie zmieniamy technicznej tożsamości aplikacji: package/applicationId, tożsamości MSIX, klucza deinstalacji, identyfikatora katalogu, nazw artefaktów, podpisów, katalogu danych ani adresów aktualizacji z powodu lokalizacji. Menedżer rozpoznaje aplikację po stabilnym ID, nie po wyświetlanej nazwie.
- Brak tłumaczenia pojedynczej nazwy lub nieobsługiwany język oznacza angielski, nie polski. Weryfikujemy PL, EN, wszystkie pozostałe obsługiwane języki oraz nieobsługiwany język, instalację i aktualizację, zmianę języka interfejsu, widoczne nazwy w systemie oraz lokalizacje ofert sklepowych (jeśli aplikacja jest w sklepie). Aktualizacje nie mogą utworzyć drugiej aplikacji lub zduplikowanych skrótów.

## 5. Motyw jasny i ciemny

Trzy ustawienia: **Jak w systemie**, **Jasny**, **Ciemny**. Domyślnie, dopóki użytkownik niczego nie zmieni, jest „Jak w systemie”.

- „Jak w systemie” śledzi system na żywo: zmiana motywu w systemie od razu zmienia program, bez restartu.
- Wybór jest zapamiętany w ustawieniach programu.
- Przełącznik jest w tym samym miejscu i ma te same nazwy (w 14 językach) w każdym programie.
- Źródło systemu: Windows `AppsUseLightTheme`; Electron `nativeTheme.themeSource = 'system'`; strony `prefers-color-scheme`; Android `MODE_NIGHT_FOLLOW_SYSTEM`.
- Ikona, animacja i pasek banerowy wyglądają dobrze w obu motywach (przezroczyste tło).

## Wspólna paleta ekosystemu (01.01.2027)

Strona, Menedżery, launchery i wszystkie programy to jeden ekosystem i mają te same kolory. Nowy program bierze je stąd, a zmiana koloru wchodzi wszędzie naraz.

| Rola | Jasny | Ciemny |
|---|---|---|
| tło | `#F6F7FA` | `#0B101B` |
| karta, okno | `#FFFFFF` | `#141B2A` |
| linia | `#E1E6EE` | `#263147` |
| tekst | `#101828` | `#F3F6FB` |
| tekst drugorzędny | `#4B5870` | `#B3BFD3` |
| wyróżnienie (pomarańcz Paker) | `#F97316` | `#F97316` |
| napis na wyróżnieniu | `#101828` | `#101828` |
| poświata tła: lewy górny / prawy dolny róg | `#FFD9B8` / `#B9D4F5` | `#4A2A18` / `#17335C` |

- Źródło: `strona/strona.css`. To jest też motyw „Klasyczny” w launcherze.
- Motywy dodatkowe: Wróżka, Paker, Ocean, Las i Zachód słońca. Kolory i wzory są w `Start-Menu-by-Paker/src/motywy.h` (Windows) i w `Launcher-by-Paker`, plik `Look.kt` (Android). Nazwy są te same w 14 językach.
- Wspólne elementy: znak Start (trzy kwadraty w kolorze wyróżnienia, czwarty w kolorze tekstu), karty z rogiem 12–14 px w szklanym oknie z rogiem 20–24 px, pole szukania z ramką w kolorze wyróżnienia.
- Napis w kolorze wyróżnienia na zwykłym tle: `#9A3412` (jasny) i `#FDBA74` (ciemny); sam pomarańcz jest za jasny na białe tło. Karta druga, pola i przyciski: `#EEF1F7` / `#1F283A`.
- Przeniesienie starszego programu: `python scripts/paleta.py <folder repozytorium>`, potem obejrzeć oba tryby. Skrypt zmienia też wspólne okno ustawień (`paker-theme.js`, `PakerSettings.kt` i `.cs`), pasek z innymi programami i ich kopie w programie. Wyjątki, które zostają: kolory stanu (zielony, żółty, czerwony), wykresy, karteczki w Notatniku, obszar filmu i zdjęcia, wygląd „Całe Twoje Wideo i Muzyka” i kolor wybrany przez użytkownika w ustawieniach.

## Pasek w prawym górnym rogu (jeden dla wszystkich programów)

Wszystkie programy, aplikacje i strony mają ten sam pasek okrągłych przycisków 36 px, 8 px od góry i 12 px od prawej krawędzi. Wspólny kod: `paker-theme.js` (+ `paker-theme.css` dla stron z restrykcyjnym CSP), w programach WinForms `FlagButtons.cs`.

- **Programy (Android, Windows, Linux):** w prawym górnym rogu jest **tylko ikona ustawień** (koło zębate). Trybu i języka nie ma obok, są w menu pod kołem.
- **Położenie:** ikona jest na stałe w górnym pasku, na prawo od nazwy programu i w jednym poziomie z nią. Nie przesuwa się przy przewijaniu i nie zasłania treści. Na telefonie w pionie nazwa i ikona są w pierwszym wierszu, a wyszukiwarka i zakładki pod nimi, na całą szerokość.
- **Menu pod kołem zębatym (od 02.01.2027)** to małe menu, a nie duże okno. Ma 310 px szerokości, wiersze po 48 px i zawsze tę samą kolejność:
  1. **Wygląd:** jeden przycisk, każde kliknięcie to następny tryb: Automatyczny, Jasny, Ciemny. Nazwa trybu jest zawsze widoczna, a menu zostaje otwarte.
  2. **Język:** po prawej widać obecny wybór (domyślnie „Systemu”). Lista z flagami rozwija się dopiero po kliknięciu. Program w jednym języku nie ma tego wiersza.
  3. **Folder zapisu:** tylko w programach, które coś zapisują.
  4. **Ustawienia programu:** tylko gdy program ma własne opcje. Otwierają się w tym samym oknie, ze strzałką wstecz.
  5. **Jak to działa:** zawsze, gdy program ma instrukcję (poza telewizorem). Przycisk instrukcji na ekranie programu może zostać.
  6. **Strona programu.**
- **Wszystkie ustawienia programu są pod kołem**, nie w osobnym menu ani pod drugą zębatką. Wyjątek: IPTV ma też własne menu po lewej.
- **Jeden plik dla wszystkich:** `wspolne/paker-theme.js` (i `paker-theme.css` dla programów ze ścisłym CSP). Kopii w programach nie zmieniamy ręcznie: `python scripts/wspolne.py <folder repozytorium>` wkłada aktualną, a `python scripts/wspolne.py --sprawdz` pokazuje programy z inną wersją. Test: `python tests/test_ustawienia.py`.
- Podłączenie w HTML: `window.PakerProgramSettings = { mount(pole, zamknij) { …; return sprzątanie } }` albo `window.PakerMoreSettings = funkcja`; instrukcja: `window.PakerGuide = funkcja`, przycisk o id `howTo` albo `data-pomoc="<id>"`. Inny kolor wyróżnienia: `data-kolor="#…"`. Android natywnie: `PakerSettings.kt` albo `PakerSettings.cs` z `wspolne/`, okna WinForms: `PakerMenu.cs`.
- Napis w menu nigdy się nie łamie ani nie jest ucięty, w żadnym z 14 języków. Menu zamyka kliknięcie obok, Esc, przycisk Wstecz i ponowne kliknięcie koła.
- **Ciemny motyw obejmuje wszystko:** także menu, okno ustawień i dolny pasek z innymi programami Paker. Kolory napisów na pasku wynikają z jego tła, nigdy nie są wpisane na stałe.
- **Okienka** (udostępnianie, wybór, edycja) zamyka znak X w prawym górnym rogu, klawisz Esc i kliknięcie poza okienkiem.
- **Bez zbędnego menu „⋮”:** gdy wszystkie czynności są już przyciskami na ekranie, menu się nie pokazuje.
- **Dół ekranu:** treść kończy się nad paskiem banerowym, nic nie jest ucięte.
- **Ikony serwisów:** lista innych serwisów (np. w Wideo i Muzyce) pokazuje ich oryginalne ikony pobrane ze stron tych serwisów, a rysunek zastępczy tylko bez internetu.
- **Strony i aplikacje webowe (telefon i komputer):** od prawej **koło zębate** z tym samym oknem ustawień co w programach (tryb i język) i **dodaj do ulubionych** (gwiazdka; pokazuje skrót Ctrl+D / ⌘+D, bo przeglądarka nie pozwala dodać zakładki jednym kliknięciem). Flagi i trybu nie ma już osobno w rogu.
- **Nagłówek strony** zawiera tylko ikonę, nazwę i krótkie hasło. Dłuższy opis i przyciski są pod nim, na całą szerokość; na telefonie nic nie jest ściśnięte obok ikon.
- **Pamięć podręczna strony (`sw.js`)** pobiera nową wersję w tle, a przy zmianie plików rośnie numer pamięci; inaczej telefon pokazuje starą stronę. PDF, HardCheck i Termo kopiuje na stronę `scripts/sync_web.py`.
- Język: lista 14 języków z flagami , zawsze w tej samej kolejności, i pierwsza, domyślna pozycja „Język systemu”; tryb domyślnie „jak w systemie”. Program z większą liczbą tłumaczeń pokazuje w oknie tylko te 14.
- W nagłówku zostaje wolne miejsce na pasek, także na telefonie. Własny pas pod ikony (do 560 px) mają tylko strony bez nagłówka.
- Nowy program dołącza `paker-theme.js` i nie rysuje własnych przełączników motywu ani języka.

## Zakładki przesuwane palcem (01.01.2027)

- Każdy program z zakładkami na górze przełącza je też ruchem palca: w lewo następna, w prawo poprzednia. Robi to `paker-ads.js` (źródło: `wspolne/paker-zakladki.js`), program nie pisze własnej obsługi.
- Wystarczy pasek `role="tablist"` z przyciskami `role="tab"` i `aria-selected="true"` na zaznaczonym. Obszar z własnym ruchem w bok dostaje `data-bez-przesuwania`.
- Ruch od krawędzi ekranu zostaje dla gestu Wstecz Androida. Test: `node tests/test_zakladki.cjs <folder web>`.

## Folder zapisu

- Na komputerze każdy program domyślnie zapisuje w `Pulpit\Paker\<nazwa programu>`, na telefonie w `Pobrane/Paker/<nazwa programu>` (telefon nie ma pulpitu na pliki). Folder powstaje przy pierwszym zapisie.
- Użytkownik zmienia folder w oknie ustawień: wiersz „Folder zapisu” z przyciskami „Zmień” i „Domyślny”. Program, który ma już własny, widoczny wybór folderu (np. Skaner), nie pokazuje drugiego.
- Dokument otwarty z dysku zapisuje się obok oryginału. Po zmianie domyślnego folderu wcześniejsze pliki zostają na miejscu.
- Wspólny kod: `wspolne/zapis/` – `paker-folder.js` (Electron), `PakerFolder.cs`, `PakerFolder.kt`; wiersz w ustawieniach rysuje `paker-theme.js`.

## Listy na ekranie startowym

Dotyczy listy „Ostatnio otwierane” i każdej podobnej listy plików lub pozycji w oknie programu.

- Domyślnie widoczne są **3 pozycje**. Okno startowe nie rozciąga się i nie wymaga przewijania z powodu tej listy.
- Gdy pozycji jest więcej niż 3, pod listą jest przycisk **Pokaż więcej**. Po rozwinięciu zmienia się na **Pokaż mniej**.
- Gdy pozycji jest 3 lub mniej, przycisku nie ma.
- Napisy przycisku są w 14 językach, tak jak reszta programu.
- Przycisk ma ten sam wygląd w każdym programie: tekst w kolorze akcentu, wyśrodkowany pod listą.

## Uwagi od użytkowników („Prześlij uwagi”)

Każda uwaga, opinia i zgłoszenie błędu trafia na monitorowaną skrzynkę **pakersoft@gmail.com**. Dotyczy wszystkich programów, wersji na Androida, stron i gier.

- Każdy program ma widoczny przycisk **Prześlij uwagi**. Jego miejsce to prawa strona dolnego paska (`paker-ads.js`): ikona koperty z napisem, a do 640 px szerokości sama ikona z podpowiedzią. Program bez dolnego paska ma ten przycisk w nagłówku, menu albo ustawieniach.
- Przycisk otwiera Centrum zgłoszeń: `https://pakersoft.com/feedback/index.html#app=<id>&version=<wersja>&platform=<platforma>&lang=<pl|en>`. Program przekazuje tylko te cztery wartości, bez danych użytkownika. Centrum otwiera gotowy e-mail, a wysyła go sam użytkownik.
- Adres strony w kodzie to zawsze `https://pakersoft.com/`. Stary `jkusa87-art.github.io` tylko przekierowuje; zostaje wyłącznie tam, gdzie wymaga go zewnętrzna usługa (np. adres powrotu logowania).
- Program z polityką treści (CSP) dopuszcza `https://pakersoft.com` w `img-src` i `connect-src`, inaczej lista banerów się nie pobierze. Okno programu przepuszcza linki do `https://pakersoft.com/` i otwiera je w przeglądarce systemowej, nie we własnym oknie.
- Paska nie zasłania treść: wysokości liczone od `100vh` odejmują `var(--paker-ad-h, 0px)`.
- Natywne paski (Android `PakerAds.kt`, Windows `PakerAds.cs`) mają ten sam przycisk ✉ „Prześlij uwagi” po prawej, także gdy pasek pokazuje własną grafikę.
- Dozwolony jest też bezpośredni e-mail na `pakersoft@gmail.com` (np. raport z programu).
- Nie kierujemy uwag do publicznych zgłoszeń GitHub (`/issues`) ani na adres prywatny. Nic nie wysyła się automatycznie.
- Napisy w 14 językach. Link otwiera przeglądarka systemowa, nie okno programu.

## Okno dopasowane do ekranu

- Program i wersja w przeglądarce skalują się do okna: całość mieści się bez przewijania strony w pionie. Przewijać się mogą tylko listy, dokumenty i inne długie treści, we własnym obszarze.
- Dolny pasek i pasek w prawym górnym rogu nie zasłaniają treści. Sprawdzamy 1100×720 i 390×780, jasny i ciemny motyw oraz najdłuższe tłumaczenia.

## Gry

- Sterowanie dotykowe we wszystkich grach: krzyżak po lewej, dwa przyciski akcji po prawej (gra dwoma kciukami). Przyciski, których gra nie używa, są wyszarzone.
- Postacie: **Wróżka** i **Paker**, z szybkim przełączaniem w każdej grze, która ma postać.

## 6. Pasek banerowy i katalog

Na dole każdego programu, Menedżera i strony jest ten sam pasek banerowy z innymi programami Paker. Lista i grafiki pochodzą wyłącznie ze strony.

- Lista: `banners.json`; program pobiera ją przy starcie.
- Program nie pokazuje sam siebie (filtr po `id`).
- Platformy w polu `platforms`: `windows`, `android`, `linux`, `web`; wydania ze Sklepu Play pokazują tylko pozycje z polem `play`.
- Tekst w 14 językach (`titles`, `text`).
- Grafiki tylko ze strony (PNG do 200 kB, tylko adresy https). Ikona banera to docelowo ta sama `img/<id>.png` co w katalogu.
- Telefon trzymany bokiem (wysokość do 480, szerokość od 560): u góry jedna cienka belka (44 px) z logo, nazwą, krótkim opisem, zakładkami i ustawieniami; pod nią ekran w dwóch kolumnach (po lewej sterowanie, po prawej treść); dolny pasek ma 32 px i sięga krawędzi ekranu. Żaden tekst nie może być ucięty. Wspólne style: `wspolne/poziom.py`.
- Pasek na dole: ikona, nazwa programu i przycisk „Zobacz na PakerSoft.com” razem na środku, bez opisu programu, tak samo w pionie i w poziomie. Gdy brakuje miejsca, kolejno: mniejsze litery, nazwa bez „by Paker”, bez ikony, a na końcu przycisk „PakerSoft.com”. Tekst paska jest w języku programu, czyli domyślnie w języku systemu. Archiwizator Paker ma w pasku samą nazwę „Paker”, bez „by Paker”.
- Telefon trzymany bokiem: pasek zostaje, tylko niższy (32 px). Znika wyłącznie przy otwartej klawiaturze. Zawartość ekranu startowego mieści się w poziomie bez ucinania.
- Wspólny kod paska: `paker-ads.js` oraz odpowiedniki w C# i Kotlinie, z tym samym wyglądem i wysokością.

Wpis w `apps.json` ma pola: `id`, `name`, `nameEn`, `names`, `tagline`, `description`, `about`, `platforms` (wszystkie w 14 językach), `icon`, `anim`, `category`, `repo`, `asset`, `silentArgs`, `uninstallKey`, `exe`, `android`, `downloads`, `web`, `privacy`, `store`, `hue`, `keywords` (po polsku i angielsku: słowa, którymi ludzie nazywają to, co chcą zrobić, np. „połącz pdf”; Menedżery po nich szukają, nigdzie ich nie pokazują). Repozytorium programu trzyma swój wpis w `wpis-do-apps.json`.

### Telefon, telewizor i radio samochodowe

- Menedżer na Androida rozpoznaje urządzenie. Telefon, tablet i Chromebook pokazują wszystkie programy; telewizor i radio samochodowe krótką listę z pola `devices` (`tv`, `car`) w `apps.json`, w podanej kolejności, i gry. `notPhone` to programy, których na telefonie nie proponujemy (od 01.01.2027 lista jest pusta: Launcher działa na każdym urządzeniu).
- Nowy program na Androida, który ma sens na telewizorze albo w radiu, dopisujemy do `devices`. Zmiana działa od razu, bez nowej wersji Menedżera.
- Program już zainstalowany jest na liście zawsze, żeby dostawał aktualizacje. Na dole jest „Pokaż wszystkie programy”, a w ustawieniach „Typ urządzenia”.
- Radia i tanie przystawki często udają tablet. Gdy brakuje baterii albo czujnika ruchu, Menedżer pyta raz, co to za urządzenie.
- Kafle w Menedżerach mają tę samą barwę co na stronie (`hue`, uzupełnia je `scripts/generate_catalog.py`). Barw nie wpisujemy ręcznie: `scripts/barwy.py` dobiera je tak, żeby obok siebie, nad sobą i po skosie nigdy nie stały podobne tła.
- Układ kafli jest wspólny dla strony i Menedżerów: treść najwyżej 1280 px na środku, trzy programy obok siebie, w wąskim oknie dwa albo jeden; po lewej ikona, obok nazwa, „by Paker” mniejszą czcionką i krótki opis.

### Kategorie według przeznaczenia
- Katalog `apps.json` zawiera uporządkowane `sections` oraz dokładnie jedną `section` każdej pozycji. Nazwy sekcji mają 14 języków. Sekcje: `biuro` (biuro i dokumenty), `pliki` (archiwa, menedżery plików, kopie zapasowe), `narzedzia` (system i narzędzia ogólne), `sprzet` (sprzęt i diagnostyka), `siec` (sieć i internet, komunikacja, pomoc zdalna), `bezpieczenstwo` (ochrona, weryfikacja urządzeń, kopia telefonu), `multimedia` (obraz, dźwięk, wideo), `rozrywka` (gry). Nie ma osobnej sekcji wersji testowych: program testowy jest w swojej sekcji i ma dopisek „(wersja testowa)” na końcu `tagline` we wszystkich 14 językach. Dopisek znika dopiero wtedy, gdy właściciel sam sprawdzi program i powie, że nie jest już testowy.
- Kolejność i nazwy zakładek pochodzą z katalogu, nie z ręcznie zakodowanej listy w UI. Nowe aplikacje przypisujemy wg głównej funkcji, bez duplikatów. Nie wpisujemy niewydanych aplikacji jako dostępnych do instalacji.
- Przejściowo zachowujemy dotychczasowe pola `categories` i `category` jako warstwę zgodności dla starszych Menedżerów. Nowsze klienty i strona używają `sections`/`section`, jeśli zestaw jest kompletny i poprawny; w razie braku lub błędu wracają do starszego układu. Nie zmieniamy identyfikatorów aplikacji ani dystrybucji. Po potwierdzeniu migracji wszystkich wspieranych klientów można uzgodnić usunięcie warstwy zgodności.
- Zakładki nie mogą zasłaniać treści ani skracać nazw do nieczytelnych fragmentów: przewijanie poziome lub zawijanie na małych ekranach, widoczna wybrana zakładka; testy przy 320 dp, powiększonej czcionce i najdłuższych tłumaczeniach.

## 7. Repozytorium i wydania

- Nazwa repozytorium: `<Nazwa>-by-Paker`.
- Pliki w katalogu głównym: `README.md` (polski), `README.en.md` (angielski), `LICENSE.txt`, `PRIVACY.md`, `NOTICE.md` i `THIRD-PARTY-NOTICES.txt` (gdy są biblioteki obce), `wpis-do-apps.json`.
- Układ folderów: `shared/` (kod wspólny), `desktop/`, `android/`, `web/`, `installer/`, `art/`.
- Licencja jest dobierana i weryfikowana osobno dla każdego programu oraz wydania; nie cofamy dotychczas przyznanych praw. Szczegóły: [standard migracji PakerSoft](PAKERSOFT_STANDARD.md).
- Pliki wydania o stałych nazwach: `<Nazwa>-Windows.exe`, `<Nazwa>-Android.apk`, `<Nazwa>-Linux.AppImage`.
- Ta sama wersja w programie, instalatorze, APK i wydaniu.
- „O programie”: nazwa, wersja, podpis pakersoft.com, licencja, link do strony i repozytorium.
- Commity: autor `PakerSoft.com <PakerSoft@gmail.com>`, opisy po polsku; prawdziwe informacje o autorstwie i współautorstwie pozostają zachowane.

## 8. Lista kontrolna przed wydaniem

- [ ] Ikona i animacja na stronie, w `apps.json`, w instalatorze i na środku okna programu
- [ ] Instalator: animacja, wybór języka, 14 języków, `English` pierwszy w `MUI_LANGUAGE`
- [ ] Odinstalowanie usuwa skróty z pulpitu i menu Start (`skroty.nsh`), obce skróty zostają
- [ ] Pasek i przycisk uwag otwierają pakersoft.com w przeglądarce; CSP dopuszcza pakersoft.com
- [ ] Menu ustawień: aktualna wersja wspólnego pliku, wszystkie opcje programu pod kołem zębatym, „Jak to działa” otwiera instrukcję
- [ ] Program startuje w języku systemu, a gdy go nie ma na liście, po angielsku
- [ ] Nazwa aplikacji jest lokalizowana w interfejsie, katalogu, instalatorze, systemie i ofertach sklepów (jeżeli są dostępne); angielski jako fallback, stabilne identyfikatory instalacji
- [ ] Pasek w prawym górnym rogu: koło zębate, a w przeglądarce także gwiazdka – okrągłe 36 px, to samo miejsce
- [ ] „Ostatnio otwierane” i podobne listy: 3 pozycje, reszta pod „Pokaż więcej”
- [ ] Pasek banerowy na dole
- [ ] Windows, Android (Linux i przeglądarka tam, gdzie się da; bez osobnych wersji na Maca i iPhone’a)
- [ ] Przycisk „Prześlij uwagi” otwiera Centrum zgłoszeń, a w kodzie nie ma linków do publicznych zgłoszeń ani prywatnego adresu
- [ ] Okno mieści się bez przewijania całej strony (1100×720, 390×780)
- [ ] Wydawca pakersoft.com, commity jako PakerSoft.com; zachowane licencje i atrybucje


## 9. Asystent AI by Paker – standard docelowy

Szczegóły techniczne, kontrakt i plan pilotażu: [AI_ASSISTANT_STANDARD.md](AI_ASSISTANT_STANDARD.md).

Wszystkie aplikacje rodziny Paker mają docelowo oferować wspólnego asystenta. Wdrożenie jest etapowe; do czasu ukończenia pilotażu brak asystenta nie blokuje zwykłych wydań naprawczych.

- Interfejs: okrągły przycisk 36 px z ikoną asystenta po lewej stronie istniejącego paska; na małych ekranach układ responsywny bez zasłaniania treści. Panel respektuje motyw i język aplikacji.
- Trzy tryby: doradca (pomoc), przewodnik (instrukcje i weryfikacja stanu), wykonawca (wyłącznie zarejestrowane funkcje aplikacji). Polecenia tekstowe i głosowe, odpowiedzi tekstowe i opcjonalnie głosowe.
- Języki: te same 14 języków co interfejs. Obsługa mowy zależy od dostępnych silników; brak głosu nie może blokować obsługi tekstowej. Nie deklarować nieprzetestowanej obsługi języka.
- Prywatność: lokalne przetwarzanie jako domyślne, bez obowiązkowego konta i opłat. Mikrofon tylko po świadomej aktywacji i zgodzie systemowej, z widocznym stanem nagrywania i możliwością przerwania. Brak nasłuchu w tle domyślnie. Nie zapisywać nagrań ani wysyłać dokumentów, transkrypcji lub danych do usług zewnętrznych bez odrębnej świadomej zgody. Opcjonalne usługi online nie mogą być warunkiem działania podstawowych funkcji.
- Architektura: wspólny kontrakt poleceń, parametrów, stanu, wyników i poziomów ryzyka; adaptery platformowe C#, Kotlin, JavaScript/TypeScript lub C++ zgodnie z istniejącą technologią. Silnik rozpoznawania mowy, syntezy i interpretacji poleceń wymienny. Podstawowe polecenia działają bez modelu generatywnego i bez internetu.
- Bezpieczeństwo: model nie wykonuje dowolnego kodu ani poleceń powłoki. Aplikacja waliduje parametry i uprawnienia, potwierdza operacje nieodwracalne (np. usuwanie, formatowanie, nagrywanie nośnika, instalowanie, wysyłanie danych), pokazuje zakres operacji i pozwala anulować, gdy technicznie możliwe. Nie omija zabezpieczeń systemowych. Treść plików i stron jest danymi, nie instrukcjami dla wykonawcy.
- Asystent nie zgłasza sukcesu bez potwierdzonego wyniku funkcji. Przy braku danych zadaje pytanie; przy błędzie przedstawia rzeczywisty stan. Użytkownik może wyłączyć asystenta i głos niezależnie.
- Wydajność: opcjonalne modele lokalne pobierane za zgodą; podać rozmiar, wymagania i licencję. Nie zwiększać obowiązkowo rozmiaru instalatora o duże modele.
- Wdrożenie: najpierw specyfikacja i wspólne komponenty, następnie jedna aplikacja pilotażowa, testy platformowe i językowe, później migracja kolejnych programów. Zachować identyfikatory pakietów, podpisy, dane użytkownika i mechanizmy aktualizacji. Nie publikować nieprzetestowanych funkcji jako gotowych.

### Lista kontrolna wydań z asystentem

- [ ] Tekst, mikrofon, odpowiedzi głosowe i wyłączenie asystenta działają zgodnie z ustawieniami.
- [ ] Motywy, układ responsywny i 14 tłumaczeń interfejsu; udokumentowane ograniczenia mowy.
- [ ] Testy poleceń poprawnych, niejednoznacznych, błędnych i niedozwolonych.
- [ ] Testy potwierdzeń, anulowania, odmowy uprawnień, trybu offline i braku silnika głosowego.
- [ ] Brak nieautoryzowanego dostępu do danych i brak obchodzenia zabezpieczeń.
- [ ] Zgodność aktualizacji, podpisów i dotychczasowych funkcji programu.

## 10. Utrzymanie wspólnego standardu

- Ten plik pozostaje centralnym źródłem wymagań dla wszystkich repozytoriów i narzędzi programistycznych.
- Zmiany standardu najpierw dokumentujemy, następnie wdrażamy we wspólnych komponentach i aplikacjach. Nie zastępujemy istniejących zasad bez uzgodnienia.
- **Mały instalator (próba w Książkach):** `<Program>-Online.exe` (ok. 0,3 MB) pobiera najnowsze wydanie, sprawdza sumę SHA-256 i uruchamia pełny instalator. Kod: `wspolne/instalator/` (`program.h` z nazwą, repozytorium i plikiem, budowanie `buduj.sh`). Pełny instalator zostaje w wydaniu.
- Wzorcowe pliki wspólne są w folderze [`wspolne/`](wspolne/): `paker-ads.js` (i `paker-ads.css` dla stron ze ścisłym CSP), `paker-theme.js`, `langpage.nsh`, `skroty.nsh`. Poprawiamy je tam, a potem przenosimy bez zmian do programów.
- Zgodność wszystkich programów sprawdza `python3 scripts/audit_apps.py <folder z repozytoriami>`. Wypisuje brakujące elementy i kopie plików inne niż wzorcowe.
- Docelowo każde repozytorium odsyła do tego dokumentu i ma testy zgodności adekwatne do platformy. Odstępstwa i brakujące funkcje zapisujemy jawnie.
- Wdrożenie asystenta nie oznacza automatycznego wydania wszystkich aplikacji; każda przechodzi własne testy regresji i aktualizacji.

## 11. Kontrakt dystrybucji i bezpiecznej aktualizacji

Dotyczy wszystkich aplikacji z wpisem instalacyjnym w `apps.json`. Nie zastępuje wymagań certyfikacji poszczególnych systemów.

- Zachowujemy istniejące identyfikatory pakietu Android, nazwy plików instalacyjnych (w tym starszy, jawny szablon `{version}`), identyfikator deinstalacji Windows i dane użytkownika. Nie zmieniamy ich przy refaktoryzacji lub zmianie UI.
- Wydanie stabilne ma wszystkie deklarowane pliki gotowe przed publikacją. ZIP/MSIX/portable może być dodatkowym plikiem, ale nie może zastępować instalatora wskazanego przez katalog. Gdy platforma nie jest jeszcze gotowa, nie deklarujemy jej jako dostępnej.
- Budowanie na poszczególnych platformach i testy odbywają się przed publikacją. Artefakty trafiają do wersji roboczej (draft), a dopiero kompletny i sprawdzony zestaw zostaje oznaczony jako najnowsza stabilna wersja. Nie podmieniamy plików już opublikowanych.
- Każde wydanie zawiera `SHA256SUMS.txt`; Menedżer sprawdza dokładny plik, rozmiar i SHA-256 z metadanych GitHub Releases. Brak pliku, skrótu lub zgodności blokuje instalację. Sam SHA-256 nie jest podpisem wydawcy; niezależny podpis manifestu pozostaje osobnym etapem.
- APK: zweryfikować nazwę pakietu, versionName, rosnący versionCode i podpis za pomocą `apksigner`; porównać certyfikat z ostatnią publiczną wersją. Nie publikować APK z nowym kluczem ani kluczem debug w miejsce produkcyjnego. Klucze pozostają wyłącznie w zabezpieczonych sekretach wydawcy. Nie omijać Play Protect.
- Windows: sprawdzić w izolowanym środowisku tryb interaktywny, `/S`, wykrywanie wersji, uruchamianie, aktualizację poprzedniej wersji i deinstalację. Podpis Authenticode, gdy dostępny, weryfikować przed publikacją; brak certyfikatu jawnie dokumentować. Nie obchodzić SmartScreen.
- Kod projektu, katalog, wersja aplikacji oraz metadane wydania muszą opisywać ten sam zestaw funkcji. Zachowywać wymagane atrybucje, licencje i informacje o zewnętrznych bibliotekach; nie usuwać ich w ramach ujednolicania autorstwa.
- Wspólny katalog ma unikalne identyfikatory, znane kategorie i jawne nazwy instalatorów. `python scripts/audit_releases.py --catalog apps.json` sprawdza najnowsze wydania ze wszystkich platform deklarowanych jako pobieralne. Kontrola jest tylko odczytowa; błędy są raportowane, nie są automatycznie naprawiane ani nie wyłączają zabezpieczeń. Weryfikacja metadanych nie zastępuje sprawdzenia podpisu binarnego ani instalacji na urządzeniu.

### Obowiązkowa publikacja aktualizacji w Menedżerze Paker

- Każda zakończona i zweryfikowana zmiana aplikacji przeznaczona do wydania kończy się publikacją kolejnej wersji stabilnej w GitHub Releases (publiczna, nie draft i nie prerelease, oznaczona jako latest). Publikacja jest domyślną częścią zadania, bez ponownego potwierdzenia użytkownika; sam commit, tag, artefakt Actions lub ręczne udostępnienie instalatora nie kończy wydania.
- Podnosimy numer wersji zgodnie z konwencją projektu; zachowujemy rosnący versionCode, tożsamość instalacji, certyfikaty i dane użytkownika. Instalatory mają nazwy zgodne z aktualnym katalogiem apps.json i zawierają wymagane sumy kontrolne. Publikujemy informacje o zmianach.
- Po publikacji sprawdzamy, czy publiczne metadane najnowszego wydania oraz pliki odpowiadają katalogowi Menedżera Paker, tak aby aktualizacja była dostępna przez Menedżera aplikacji Paker bez ręcznego pobierania każdej wersji. Wynik audytu katalogu i faktyczne testy dokumentujemy oddzielnie. Nie publikujemy pustych wydań bez zmian.
- **Lista wersji (`versions.json`) odświeżana od razu.** Czytają ją pytanie „Aktualizuj / Pomiń” w programach, Menedżer na Linuxa, dekodery i strona. Razem z gałęzią `wydaj-vX.Y.Z` wypychamy w repozytorium strony (z najnowszego `main`) gałąź `wydano-<Repozytorium>-vX.Y.Z`, np. `git push origin origin/main:refs/heads/wydano-Radio-by-Paker-v1.10.0`. Robot czeka do 90 minut na wydanie, odświeża listę i sam kasuje gałąź. Plan co 5 minut to tylko zapas, bo GitHub pomija większość uruchomień.
- Automatyczna promocja draftu następuje dopiero po przejściu wymaganych testów i kontroli zgodności z poprzednią stabilną wersją. W razie błędu naprawiamy przyczynę i ponawiamy sprawdzenia; do tego czasu zachowujemy poprzednie stabilne wydanie. Jeśli przeszkody nie da się usunąć, raportujemy konkretny blocker zamiast oznaczać niezweryfikowane wydanie jako stabilne.

### Aktualizacja otwartego programu (31.12.2026)

Gdy instaluje się nowa wersja, a program jest otwarty, sam się zamyka. Program z pracą użytkownika najpierw ją zapisuje, a po aktualizacji otwiera się z tym samym. Gdy coś trwa, odmawia i nikt go nie zabija.

**Umowa plikowa** (folder `%ProgramData%\Paker\aktualizacja`, w testach zmienna `PAKER_WZNOWIENIE`):

- `<program>.gotowy` zakłada działający program i kasuje go przy wyjściu. `<program>` to nazwa pliku `.exe` bez rozszerzenia.
- `<program>-<cokolwiek>.zamknij` to prośba Menedżera albo instalatora. Program zapisuje pracę i kończy się najpóźniej po 20 s. Skasowana prośba przy działającym programie oznacza odmowę.
- Prośby starsze niż uruchomienie programu albo niż 2 minuty są nieważne.

**Zasady dla programu:**

- Odmawia, gdy trwa nagrywanie, zapis, skanowanie, kopiowanie, operacja na dysku, płycie, drukarce lub sterowniku, gdy jest otwarte okno systemowe albo wypełniane okienko.
- Wraca z tym samym: dokumenty i niezapisane zmiany, listy plików, wyniki, folder, zakładka. Pobieranie rusza od miejsca, w którym stanęło; pliku, którego nie da się wznowić, nie przerywamy.
- Kopia pracy znika dopiero, gdy okno ją odtworzy. Niezapisane zmiany czekają bez terminu, a samo położenie wygasa.
- Haseł nie zapisujemy: z wpisanym hasłem program odmawia. Odzyskiwanie plików nie zapisuje wyników po cichu, bo mogłoby nadpisać dane do odzyskania, więc z wynikami też odmawia. Partycje odmawiają, gdy w kolejce czekają zmiany.
- Działa jedno okno programu (`requestSingleInstanceLock`) albo wszystkie okna uzgadniają zamknięcie między sobą (C#: znacznik `<prośba>.<numer procesu>`). Inaczej jedno okno zabrałoby znak gotowości pozostałym.
- `app.exit` pomija `before-quit` i `will-quit`, więc sprzątanie (silniki, torrenty, procesy pomocnicze) wykonujemy przed zgodą na zamknięcie.

**Kod** (kopiujemy bez zmian z `wspolne/aktualizacja/`):

- Electron: `wznowienie.js` (umowa), `zajete.js` (czy trwa polecenie okna; wczytać przed pierwszym `ipcMain.handle`), `praca.js` (stan okna przez `window.pakerZapiszPrace` i `window.pakerWroc`). Dokumenty z obrazami: wzór Photo-by-Paker i Scan-by-Paker.
- C#: `PakerEditor/Wznowienie.cs` w PDF-Editor-by-Paker, bez dokumentów `Paker/Wznowienie.cs` w Paker. C++: `src/wznow.h` w System-Repair-by-Paker. Python: `desktop/wznowienie.py` w Printer-Service-by-Paker.
- Program z uprawnieniami administratora (Electron): `administrator.js` przed `requestSingleInstanceLock`, a w `package.json` `requestedExecutionLevel: asInvoker`. Z `requireAdministrator` w pliku `.exe` piaskownica Chromium nie uruchamia okna: zostaje pusta ramka albo program znika. Sam tytuł okna w teście tego nie wykrywa; `wznowienie.ps1` wykrywa, bo odpowiada dopiero działające okno.
- Instalator: `wznowienie.nsh` i `!insertmacro PakerZapiszPrace "<program>"` przed pierwszym `taskkill`. Po odmowie albo braku odpowiedzi przez ok. 22 s instalator kończy się kodem 5 i niczego nie zmienia. Przy instalacji bez administratora zaraz po makrze wraca `SetShellVarContext current`.
- Test wydania: `tests/wznowienie.cjs` (zapis, odmowa, powrót) i `wznowienie.ps1` na Windows (instalator aktualizuje otwarty program, a odmowę szanuje).

**Menedżer** (`PakerMenedzer/AppClose.cs`): program bez tej obsługi, a z pracą użytkownika, jest na liście `Careful` i Menedżer go nie zamyka. Po wdrożeniu przenosimy go do `SavesSince` z numerem pierwszej wydanej wersji, która to umie. Najpierw wychodzi program, potem Menedżer. Na `Careful` została tylko Ochrona AI, której Menedżer nie instaluje.

### Kontrola przed wydaniem
- [ ] Aktualizacja przy otwartym programie: praca wraca, a w czasie operacji program odmawia (`wznowienie.cjs`, `wznowienie.ps1`); numer wersji jest w `SavesSince` Menedżera.
- [ ] Wszystkie zgłoszone platformy mają gotowe i zweryfikowane artefakty.
- [ ] APK aktualizuje poprzednią wersję z tym samym podpisem; Windows zachowuje tożsamość instalacji.
- [ ] Katalog i metadane zgadzają się z faktycznymi plikami oraz wersją.
- [ ] Testy regresji, tryb offline, języki i motywy nie mają regresji.


## 12. Systemowa nawigacja Wstecz na Androidzie

- Przycisk systemowy Wstecz (nawigacja przyciskami) i zakończony gest Wstecz (nawigacja gestami, także predictive back) mają ten sam efekt. Anulowany gest nie wykonuje nawigacji. Używamy aktualnych mechanizmów Android/AndroidX lub odpowiedniego adaptera frameworka; nie przechwytujemy Wstecz bez akcji.
- Najpierw zamykamy aktywne okno dialogowe, menu, klawiaturę lub widok pełnoekranowy, następnie wracamy do poprzedniego widoku. Na ekranie startowym Wstecz opuszcza aplikację (bez wymuszania zatrzymania procesu i bez utraty danych).
- Przed opuszczeniem edytora zatwierdzamy bieżącą edycję i sprawdzamy niezapisane zmiany. Przejście następuje dopiero po świadomym wyborze: zapis pliku lub wyraźnie oznaczonego lokalnego szkicu, odrzucenie zmian albo anulowanie (pozostanie w edytorze). Błąd zapisu, brak miejsca, odmowa uprawnień lub anulowanie zapisu nie mogą oznaczać sukcesu ani zamykać edytora. Nie traktujemy udostępnienia lub wydruku jako zapisu.
- Ta sama ochrona obowiązuje przy przycisku powrotu w aplikacji, zmianie widoku i otwarciu innego dokumentu z systemu. Ochrona nie może zależeć wyłącznie od opóźnionego automatycznego zapisywania szkicu. Interfejs dialogu korzysta z motywu oraz 14 języków.
- Testy regresji: Wstecz na ekranie startowym i podrzędnym, przycisk i gest, anulowany gest, niezapisana treść (zapis, odrzucenie, anulowanie, błąd zapisu), ponowne wejście do edytora bez powielonych listenerów, Android z przyciskami i gestami oraz aktualna wersja Androida. Faktycznie wykonane testy na urządzeniu/emulatorze odróżniamy od testów jednostkowych.

## 13. PakerSoft — marka, licencje i pomoc

Zasady migracji dystrybucji, weryfikacji praw i licencji, zachowania starego kanału aktualizacji oraz pilotażu Feedback Center: [PAKERSOFT_STANDARD.md](PAKERSOFT_STANDARD.md). Pilotaż nie jest jeszcze pocztowym systemem wsparcia. Nie aktywujemy niezweryfikowanej domeny, adresu ani zmiany widoczności repozytorium bez spełnienia warunków migracji. Zgłoszenie jest dobrowolne, a dane pozostają lokalne do świadomego udostępnienia.

## Belki na telefonie – wzór: Czytnik PDF by Paker (24.12.2026)
- **Górna belka** jest taka sama w każdym programie: pionowo 52 px (logo 32, nazwa 16, opis 12), bokiem 44 px (logo 30, nazwa 15, opis 11). Od lewej logo, nazwa i obok niej „by Paker” mniejszą, jaśniejszą czcionką (76%), pod spodem krótki opis; po prawej tylko koło zębate z cienkim obrysem.
- **Menu programu** (zakładki, przyciski, narzędzia) nigdy nie stoi w górnej belce – ma swój rząd pod nią.
- **Dolna belka**: pionowo 48 px, bokiem 32 px; ikona programu jest zawsze (gdy ciasno, maleją litery), nazwa, „Zobacz na PakerSoft.com” i koperta w kółku.
- Bez samych ikon, których nie da się zrozumieć: przycisk ma napis. Gdy program czegoś potrzebuje (GPS, zgoda), mówi to dużymi literami na środku i prowadzi do ustawienia.
- Android: `targetSdk` co najmniej 35, żeby Menedżer mógł aktualizować bez pytania o każdy program.

- **Tło dookoła programu zawsze w kolorze programu**: pas przy aparacie, pasek stanu i przyciski Androida. Robi to `PakerEdge.kt`, a kolory podaje `paker-ads.js` (także po zmianie trybu jasny / ciemny).
- Paski Androida nigdy nie zasłaniają belek programu. Chowają się tylko przy filmie na pełnym ekranie.
- Miejsce na aparat odejmuje tylko `PakerEdge.kt`; strona widzi już `safe-area-inset` równe 0.

## Instrukcje „Jak to działa” (25.12.2026)
- Jeden odtwarzacz dla wszystkich programów: `pomoc/` na tej stronie. Treść programu to `pomoc/<id>.json`, budowany skryptem `pomoc/zrodla/<id>.py` z tekstów w 14 językach. Zmiana w tym miejscu działa od razu na stronie i w programach.
- Instrukcja to krótkie animacje krok po kroku z tekstem pod spodem; każdą można też przeczytać. Nazwy przycisków pochodzą z tłumaczeń programu, nie są wpisywane ręcznie.
- Instrukcje pokazują prawdziwe ekrany programu w każdym z 14 języków, nie rysunki. Robi je `pomoc/zrodla/ekrany/<id>.py` z folderu `web/` programu, na zmyślonych danych; po zmianie wyglądu programu uruchamia się go ponownie, a potem `pomoc/zrodla/<id>.py`. Rysunek zostaje tylko tam, gdzie nie ma ekranu programu (napęd, telewizor, oszust).
- W `apps.json` pole `guide` włącza przycisk „Jak to działa” na kafelku. W programie przycisk o tej samej nazwie otwiera `pomoc/?app=<id>&lang=…&theme=…&embed=1` w oknie programu, a bez internetu pokazuje komunikat.
- Przycisk daje wspólny `paker-theme.js`: wystarczy `<script src="paker-theme.js" data-pomoc="<id>">` i `frame-src https://pakersoft.com` w CSP programu. W programach na Androidzie (WebView) instrukcja otwiera się w przeglądarce, żeby strona z sieci nie miała dostępu do funkcji programu. Programy natywne: `PakerSettings.guide(…)` w Kotlinie, a w pozostałych zwykły przycisk pod wyborem języka, który otwiera ten sam adres bez `embed`.
- Zmiana działania programu opisanego w instrukcji = zmiana instrukcji w tym samym wydaniu. Proste gry instrukcji nie potrzebują.

## Ochrona przed oszustwami (25.12.2026)
Każdy program, w którym ludzie dostają wiadomości albo linki z zewnątrz (poczta, komunikatory, przeglądarka, pomoc zdalna i następne), używa wspólnego filtra z `wspolne/ochrona`:
- `oszustwa.js` ocenia tekst i ma wyjaśnienia w 14 językach, `adresy.js` rozpoznaje podrobione adresy firm, `rozmowy.js` pilnuje rozmów i wpisów na stronach,
- zmiany robimy tylko w tym folderze, sprawdzamy `node wspolne/ochrona/oszustwa.test.cjs` i rozsyłamy `python3 scripts/ochrona.py`,
- treść wiadomości nie wychodzi z urządzenia, nic nie jest kasowane po cichu, ostrzeżenie mówi, co zrobić, ochronę można wyłączyć,
- nie obiecujemy pełnej skuteczności.

## Pilot telewizora

Każdy program na Androida i w przeglądarce ma się dać obsłużyć samym pilotem (strzałki, OK, Wstecz).

- Strony i programy w WebView: `wspolne/paker-pilot.js`, dołączany do `paker-ads.js` przez `python3 scripts/pilot.py`. Strona, która sama używa strzałek (gry), ma `<html data-pilot="after">`; okno, które musi mieć wszystkie klawisze – `data-keys`; program z własną obsługą pilota – `<html class="tv">`.
- Klawiatura na telewizorze: `wspolne/paker-klawiatura.js` (litery od a do z pod strzałkami, jak w Całe Twoje Wideo i Muzyka), rozsyłana razem z pilotem. OK na polu tekstowym ją otwiera, Wstecz zamyka; program dostaje zwykłe `input`, `change` i Enter. Pole wyłącza `data-klawiatura="off"`. Program, który sam słucha `popstate`, pomija zdarzenie, gdy `PakerKlawiatura.busy`. Test: `python3 tests/test_klawiatura.py`.
- Programy natywne: `wspolne/PakerPilot.kt` albo `wspolne/PakerPilot.cs`.
- **Obca strona w oknie programu** (serwis z filmami, muzyką, telewizją): na ekranie bez dotyku pilot steruje pomarańczową kulką jak w Przeglądarce by Paker, zawsze z `wspolne/PakerCursor.kt` (`PakerCursor.tv(this)`, potem `show()` i `page(e, web)`). Bez `paker-pilot.js` na takiej stronie. Na telefonie, tablecie i w radiu z dotykiem kulki nie ma. Używają jej: Przeglądarka, Całe Twoje Wideo i Muzyka (także jako Muzyka na telewizorze), Cała Twoja Muzyka, IPTV.
- Zaznaczony element ma pomarańczową ramkę. Karta z własnymi przyciskami nie może ich zasłaniać przed pilotem.
- Manifest: `LEANBACK_LAUNCHER`, `android:banner` (`scripts/baner_tv.py`), `touchscreen` i `leanback` z `required="false"`.
- Koperta w kółku jest rysunkiem (SVG albo wektor), nie znakiem z czcionki, i leży dokładnie na środku.

## Strona pakersoft.com (30.12.2026)
- Strona główna ma zakładki według urządzenia: Windows, Linux, telefon i tablet, TV i radio samochodowe, dekoder Enigma2, przeglądarka. W każdej jest menedżer dla tego urządzenia (w przeglądarce go nie ma) i tylko te programy, które na nim działają, podzielone na grupy z `sections`. O tym, co gdzie widać, decydują pola wpisu w `apps.json` (`asset`, `downloads.linux`, `android`, `devices`, `enigma2`, `web`).
- Strona główna pokazuje duże kafle: logo, nazwa i jedno zdanie (`tagline`). Pobieranie i opisy są na podstronie programu `programy/<adres>/`, a gry otwierają się od razu.
- Podstrona ma stałe menu z boku i kolejno: Opis, Pobierz (wszystkie systemy, Microsoft Store, starsze Windowsy, GitHub), Jak to działa, Pomoc i uwagi, Podobne programy.
- `pulpit/` to skróty do programów, które działają w przeglądarce.
- Nowy program: wpis w `apps.json`, dłuższy opis w `scripts/opisy.txt` (po polsku i angielsku), potem `python scripts/generate_catalog.py`. Skrypt robi podstrony, pulpit, `strona/dane.js` i mapę strony dla Google. Plików w `programy/` nie poprawiamy ręcznie.
- Raz nadanego adresu w `strona/adresy.json` nie zmieniamy, także po zmianie nazwy programu. Dawne odnośniki `/?app=<id>` prowadzą do podstrony.
- Pozostałe 12 języków dłuższych opisów robi robot `.github/workflows/tlumacz.yml` (`scripts/tlumacz.py`) po każdej zmianie `scripts/opisy.txt`: tłumaczy tylko nowe i zmienione zdania. Angielskie zdania piszemy krótko i jednoznacznie. Ostrzeżenia, od których zależą dane lub pieniądze, sprawdzamy ręcznie w `scripts/opisy/<język>.json`; robot nie nadpisuje poprawionych zdań.

## Menedżer na Linuxa (30.12.2026)
- `Paker-Menedzer-Linux.AppImage` (kod: `PakerMenedzerLinux/` w Paker-Menedzer, Avalonia) wychodzi w tym samym wydaniu co Windows i Android. Pokazuje programy z `downloads.linux`, sprawdza SHA-256, zapisuje je w `~/.local/share/paker` i dodaje do menu, bez hasła administratora.
- Wydanie programu na Linuxa ma mieć `SHA256SUMS.txt`; bez niego Menedżer pyta API GitHuba, które ma limit zapytań.
- Instalacja jednym poleceniem: `linux/install.sh` na stronie.

## Dekodery Enigma2 (30.12.2026)
- Osobny Menedżer aplikacji Paker działa na dekoderach (Zgemma i inne z OpenATV, OpenPLi, OpenViX, Egami, DreamOS). Kod: `PakerMenedzerEnigma2/` w repozytorium Paker-Menedzer, pliki: `enigma2/` na tej stronie.
- Program na dekoder dopisuje się tylko w `apps.json`, w polu `enigma2` (`package`, `folder` oraz `asset` z wydania na GitHubie albo `file` z folderu `enigma2/`). `scripts/enigma2.py` robi z tego `enigma2/catalog.json` z wersją i sumą SHA-256; robot powtarza to co pół godziny.
- Każdy program na dekoder ma od razu polecenie instalacji: `wget -qO- https://pakersoft.com/enigma2/install.sh | sh -s <id>` (kilka nazw po spacji albo `all`; bez nazwy instaluje się menedżer). Na stronie przy menedżerze pokazujemy tylko polecenie samego menedżera; wariantu `all` nie pokazujemy, bo ludzie przez pomyłkę instalowali wszystko. Instalator bierze listę z `enigma2/pakiety.txt` i sprawdza SHA-256.
- Radio, IPTV i Całe Twoje Wideo i Muzyka na dekodery mają wspólny kod: `PakerMenedzerEnigma2/media/`.
- Wymagania dla wtyczek (jeden pakiet .ipk, Python 2.7 i 3, obsługa pilotem, 14 języków): `PakerMenedzerEnigma2/WYMAGANIA-WTYCZKI.md`.
- Na dekoderze nie ma przeglądarki, więc zamiast paska banerowego jest adres pakersoft.com, a „Prześlij uwagi” pokazuje adres strony i e-mail.
