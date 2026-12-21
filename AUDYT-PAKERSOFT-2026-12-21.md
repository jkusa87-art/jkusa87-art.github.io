# Zgodność aplikacji PakerSoft z wymaganiami Paker

21 grudnia 2026 · [Standard](https://pakersoft.com/STANDARD.md) · [Katalog](https://pakersoft.com/apps.json)

## Najważniejsze wyniki

- **79 pozycji** ma niepuste nazwy w 14 językach oraz poprawnie odczytane ikony z kanałem alfa. To potwierdza kompletność pól. Jakość tłumaczeń w oknach aplikacji wymaga osobnej oceny.
- **43 animacje** mają po kilka klatek. Wszystkie 34 programy i 9 gier wskazują animację w katalogu. Pozostałe 36 gier nie ma pola anim. W pierwszej kolejności warto porównać w ruchu ikony Pomocy Zdalnej i IPTV. W ich pierwszych klatkach zmienia się rysunek urządzenia.
- **95 odwołań do plików** w 34 stabilnych wydaniach pasowało do nazwy, adresu GitHub, dodatniego rozmiaru, stanu uploaded i formatu SHA-256. Wliczono aliasy prowadzące do tego samego pliku. Kontrola metadanych nie potwierdza podpisu ani działania każdego instalatora.
- **32 repozytoria z NSIS** zawierają deklaracje 14 języków. W archiwizatorze Paker wykryto jeden plik NSIS bez BOM. W HardCheck i IMEI trzeba sprawdzić, czy grafika powitania powstaje w trakcie budowania.
- **CAD** przy 390 px zajmował o 300 px więcej niż ekran. Należy sprawdzić szerokość paska narzędzi i obszaru roboczego. W 12 z 14 aplikacji, w których uruchomił się axe, wykryto problemy kontrastu. W pozostałych 11 wykonano osobny pomiar stylów CSS. Łącznie 23 z 25 programów WWW wymagają weryfikacji kontrastu. W pierwszej kolejności sprawdzić HardCheck, Debloat Pro i Office.
- **26 adresów WWW** zwróciło HTTP 200. Chrome otworzył 25 programów w dwóch rozmiarach i 45 adresów poszczególnych gier. Nie zaobserwowano nieobsłużonych wyjątków JavaScript ani uszkodzonych widocznych obrazów podczas startu.

## Menedżer 1.2.25 po zmianach

[Wydanie](https://github.com/jkusa87-art/Paker-Menedzer/releases/tag/v1.2.25) jest dostępne na obu platformach. Testy integralności i filtrowania zakończyły się wynikiem 369/369. Weryfikacja podpisu APK potwierdziła zgodność z sześcioma wcześniejszymi wydaniami. Synchronizacja wykazu Androida potwierdziła wersję 1.2.25.

[Windows](https://github.com/jkusa87-art/Paker-Menedzer/actions/runs/50700896950) · test formularza z katalogiem bez instalowania pakietów. Sprawdzono okno 960 px oraz zasymulowano szerokości listy 1346 i 1900 px. Otrzymano 2, 3 i 4 kolumny oraz stałą wysokość 250 px. Wyszukiwanie, brak wyników i czyszczenie filtra przeszły test.

![Okno testowe Windows](audyt-125/SCREEN64.jpg)

[Android 14](https://github.com/jkusa87-art/Paker-Menedzer/actions/runs/50702498899) · emulator x86_64, 720 × 1520 px, 320 dpi. Zainstalowano opublikowany plik APK po sprawdzeniu SHA-256. Sprawdzono start, dwa motywy i wyniki dla PDF. Zrzuty przedstawiają angielski interfejs na czystym urządzeniu. Nie odtworzono stanu ośmiu oczekujących aktualizacji z telefonu.

| Jasny | Ciemny |
|---|---|
| ![Android jasny](audyt-125/PHONEno.jpg) | ![Android ciemny](audyt-125/PHONEyes.jpg) |

## Nazwy, banery i platformy

- Wszystkie 17 wpisów w `banners.json` ma tytuły i teksty w 14 językach. W 16 przypadkach tytuł jest identyczny z katalogiem we wszystkich językach. W banerze IMEI we wszystkich 14 językach pominięto numer seryjny. Polska wersja brzmi „Sprawdź IMEI by Paker”, a w katalogu „Sprawdź IMEI i numer seryjny by Paker”.
- Termo S0-40 nie ma końcówki „by Paker”. Przed zmianą trzeba potwierdzić zasady nazewnictwa dla tej dystrybucji. Techniczne identyfikatory powinny pozostać bez zmian.
- 26 z 34 programów ma wpis Androida. Nie mają go narzędzia dysków i partycji, Skaner IP, Czyszczenie Pro, Naprawa systemu, Debloat Pro, Kalibracja pada i skaner dokumentów. Funkcje wymagające dostępu do systemu Windows należy oceniać oddzielnie. Kopia telefonu nie ma instalatora Windows w katalogu, a Debloat Pro udostępniono w przeglądarce.

## Programy i wydania

Wersje i skróty commitów dotyczą chwili pobierania danych. Kontrola Menedżera objęła wersję 1.2.24 przed odświeżeniem interfejsu. 26 identyfikatorów pakietu i 31 kluczy deinstalacji porównano z tekstem źródeł. Nie wykryto rozbieżności dla wpisów zawierających te pola.

Kolumna „Do sprawdzenia” wskazuje brak rozpoznanej implementacji w badanych plikach lub wyjątek dystrybucyjny. Brak własnego kodu Wstecz może oznaczać poprawne użycie systemowego zachowania Androida. Kreska oznacza brak sygnału w tej kontroli.

| Program | Kod | Wydanie | Odwołania | Klatki WWW | Do sprawdzenia |
|---|---|---|---:|---:|---|
| Paker by Paker | [4dd520d](https://github.com/jkusa87-art/Paker/commit/4dd520d) | v1.8.16 | 5 | 11 | BOM |
| Czytnik PDF by Paker | [9c0bd13](https://github.com/jkusa87-art/PDF-Reader-by-Paker/commit/9c0bd13) | v0.11.8 | 3 | 11 | — |
| Office by Paker | [884679d](https://github.com/jkusa87-art/Office-by-Paker/commit/884679d) | v0.65.29 | 3 | 12 | nawigacja Androida |
| Edytor PDF by Paker | [83507f2](https://github.com/jkusa87-art/PDF-Editor-by-Paker/commit/83507f2) | v0.20.11 | 5 | 5 | — |
| Drukuj do PDF by Paker | [98e838d](https://github.com/jkusa87-art/Print-to-PDF-by-Paker/commit/98e838d) | v0.10.5 | 2 | 11 | — |
| Skaner Wi-Fi by Paker | [779f2a5](https://github.com/jkusa87-art/WiFi-Scanner-by-Paker/commit/779f2a5) | v1.1.15 | 3 | 13 | Wstecz |
| Narzędzia dysków by Paker | [e4f5c15](https://github.com/jkusa87-art/Disk-Tools-by-Paker/commit/e4f5c15) | v0.2.22 | 2 | 8 | — |
| Narzędzia partycji by Paker | [8d714ca](https://github.com/jkusa87-art/Partition-Tools-by-Paker/commit/8d714ca) | v0.3.19 | 1 | 8 | — |
| QR Skaner i Generator by Paker | [492d592](https://github.com/jkusa87-art/QR-by-Paker/commit/492d592) | v1.1.11 | 3 | 6 | Wstecz |
| Skaner IP by Paker | [3416cf9](https://github.com/jkusa87-art/IP-Scanner-by-Paker/commit/3416cf9) | v0.3.6 | 1 | 6 | — |
| Pomoc Zdalna by Paker | [2084c1e](https://github.com/jkusa87-art/Remote-by-Paker/commit/2084c1e) | v1.3.8 | 5 | 24 | Wstecz |
| Czyszczenie Pro by Paker | [2ea0908](https://github.com/jkusa87-art/Cleaner-Pro-by-Paker/commit/2ea0908) | v1.2.6 | 1 | 4 | — |
| Naprawa systemu by Paker | [9993a08](https://github.com/jkusa87-art/System-Repair-by-Paker/commit/9993a08) | v0.3.6 | 1 | 20 | motyw |
| Bateria i zasilanie by Paker | [8aacd6d](https://github.com/jkusa87-art/Battery-Info-by-Paker/commit/8aacd6d) | v0.6.14 | 2 | 6 | Wstecz |
| HardCheck by Paker | [ea5b836](https://github.com/jkusa87-art/HardCheck-by-Paker/commit/ea5b836) | v0.1.17 | 2 | 17 | grafika powitania |
| Debloat Pro na Androida by Paker | [c1d0920](https://github.com/jkusa87-art/debloat-pro/commit/c1d0920) | — | — | 20 | wersja WWW |
| Kopia telefonu by Paker | [ce19ed7](https://github.com/jkusa87-art/phone-backup/commit/ce19ed7) | v1.10.5 | 1 | 20 | Wstecz |
| Kalibracja pada by Paker | [8ddd98a](https://github.com/jkusa87-art/Gamepad-Calibration-by-Paker/commit/8ddd98a) | v0.4.14 | 1 | 20 | — |
| Prosty Skaner Dokumentów by Paker | [34a9aa2](https://github.com/jkusa87-art/Scan-by-Paker/commit/34a9aa2) | v0.3.12 | 1 | 5 | baner |
| IPTV by Paker | [afe20e0](https://github.com/jkusa87-art/IPTV-by-Paker/commit/afe20e0) | v2.1.1 | 5 | 24 | — |
| Radio by Paker | [fbe0e0a](https://github.com/jkusa87-art/Radio-by-Paker/commit/fbe0e0a) | v1.9.1 | 5 | 24 | — |
| Wideo by Paker | [bec206a](https://github.com/jkusa87-art/Video-by-Paker/commit/bec206a) | v1.11.1 | 3 | 16 | baner |
| Audio i Płyty by Paker | [be35271](https://github.com/jkusa87-art/Audio-Discs-by-Paker/commit/be35271) | v1.7.0 | 2 | 32 | — |
| Przeglądarka i Edytor Zdjęć by Paker | [6c4ef63](https://github.com/jkusa87-art/Photo-by-Paker/commit/6c4ef63) | v2.0.0 | 5 | 24 | Wstecz |
| Nagrywanie ekranu by Paker | [7d6ba04](https://github.com/jkusa87-art/Screen-Recorder-by-Paker/commit/7d6ba04) | v1.0.1 | 5 | 24 | Wstecz |
| Sprawdź IMEI i numer seryjny by Paker | [1fbcaaa](https://github.com/jkusa87-art/IMEI-by-Paker/commit/1fbcaaa) | v1.2.4 | 3 | 20 | grafika powitania |
| Termo S0-40 | [8b21990](https://github.com/jkusa87-art/termo-s0-40/commit/8b21990) | v0.5 | 2 | 5 | baner, Wstecz, ZIP portable |
| Notatnik by Paker | [67190ab](https://github.com/jkusa87-art/Notepad-by-Paker/commit/67190ab) | v0.1.1 | 3 | 5 | — |
| Backup by Paker | [6e44ada](https://github.com/jkusa87-art/Backup-by-Paker/commit/6e44ada) | v0.1.2 | 3 | 5 | — |
| Speedtest by Paker | [afa1465](https://github.com/jkusa87-art/Speedtest-by-Paker/commit/afa1465) | v0.1.2 | 3 | 5 | Wstecz |
| Książki by Paker | [b5be88a](https://github.com/jkusa87-art/Books-by-Paker/commit/b5be88a) | v0.1.2 | 3 | 5 | — |
| Monitor by Paker | [819fdf3](https://github.com/jkusa87-art/Monitor-by-Paker/commit/819fdf3) | v0.1.1 | 3 | 5 | — |
| Pobieranie by Paker | [d0c9ed2](https://github.com/jkusa87-art/Downloads-by-Paker/commit/d0c9ed2) | v0.1.2 | 3 | 5 | — |
| CAD by Paker | [c57e6d3](https://github.com/jkusa87-art/CAD-by-Paker/commit/c57e6d3) | v0.1.2 | 3 | 5 | — |
| Paker-Menedzer | [60c18b4](https://github.com/jkusa87-art/Paker-Menedzer/commit/60c18b4) | v1.2.24 | 2 | — | — |
| paker-safe | [898b75f](https://github.com/jkusa87-art/paker-safe/commit/898b75f) | — | — | — | motyw, lokalizacja, baner, wersja alfa |

## Wersje przeglądarkowe

Liczby w kolumnie axe oznaczają liczbę elementów ze zgłoszeniem kontrastu na ekranie startowym przy 390 px w motywie ciemnym i 1366 px w jasnym. Znak – wskazuje, że zasady bezpieczeństwa strony nie pozwoliły załadować biblioteki testowej. Druga kontrola porównuje kolory tekstu i jednolitego tła w obu motywach przy szerokościach 390–391 i 1365–1366 px. Pomija obrazy, gradienty i częściowo przezroczyste warstwy. Podano najniższy wykryty podejrzany wynik. Należy go potwierdzić na ekranie, uwzględniając wielkość tekstu i stan kontrolki.

| Aplikacja | axe telefon / komputer | Przykład kontrastu do weryfikacji | Nadmiar szerokości |
|---|---:|---|---:|
| Paker by Paker | 2 / 4 | 2.55∶1 · 1366 px · ZIP · RAR · 7z · TAR · GZ | 0 px |
| Czytnik PDF by Paker | 1 / 0 | 3.33∶1 · 390 px · Otwórz plik PDF | 0 px |
| Office by Paker | 6 / 6 | 3.39∶1 · 390 px · pokaże wszystko | 0 px |
| Edytor PDF by Paker | 1 / 0 | 3.33∶1 · 390 px · Otwórz plik PDF | 0 px |
| Drukuj do PDF by Paker | 1 / 3 | 2.63∶1 · 1366 px · Drukuj do PDF by Paker | 0 px |
| Skaner Wi-Fi by Paker | – / – | 4.27∶1 · 1366 px · Wczytaj wynik skanowania | 0 px |
| QR Skaner i Generator by Paker | – / – | 3.58∶1 · 1366 px · Kamera jest wyłączona. Na | 0 px |
| Pomoc Zdalna by Paker | 0 / 2 | 4.27∶1 · 1366 px · Sterowanie | 0 px |
| Bateria i zasilanie by Paker | – / – | 3.88∶1 · 390 px · NAŁADOWANA | 0 px |
| HardCheck by Paker | 8 / 16 | — | 0 px |
| Debloat Pro na Androida by Paker | 9 / 10 | 2.21∶1 · 390 px · Telefon (USB) | 0 px |
| Kopia telefonu by Paker | 0 / 5 | 3.00∶1 · 390 px · 1 | 0 px |
| Kalibracja pada by Paker | 0 / 0 | — | 0 px |
| IPTV by Paker | 0 / 0 | — | 0 px |
| Radio by Paker | – / – | 2.51∶1 · 390 px · Polska | 0 px |
| Wideo by Paker | 1 / 3 | 2.61∶1 · 390 px · Wszystkie | 0 px |
| Audio i Płyty by Paker | 1 / 2 | 2.51∶1 · 390 px · Dodaj pliki | 0 px |
| Przeglądarka i Edytor Zdjęć by Paker | 1 / 1 | 2.51∶1 · 390 px · Otwórz zdjęcie | 0 px |
| Sprawdź IMEI i numer seryjny by Paker | – / – | 3.34∶1 · 1366 px · Sprawdź | 0 px |
| Notatnik by Paker | – / – | 3.88∶1 · 1366 px · Program z rodziny Paker | 0 px |
| Backup by Paker | – / – | 3.88∶1 · 1366 px · Archiwum ZIP | 0 px |
| Speedtest by Paker | – / – | 3.88∶1 · 1366 px · Test | 0 px |
| Książki by Paker | – / – | 3.88∶1 · 1366 px · Program z rodziny Paker | 0 px |
| Monitor by Paker | – / – | 3.88∶1 · 1366 px · Czujniki | 0 px |
| CAD by Paker | – / – | 3.88∶1 · 1366 px · Program z rodziny Paker | 300 px |

## Gry

Kontrola startu przy 390 px obejmuje odrębny adres każdej gry i tytuł dokumentu. Nie obejmuje przechodzenia poziomów, reguł gry ani obsługi wszystkich urządzeń wejściowych.

| Gra | Klatki w katalogu | Start WWW |
|---|---:|---|
| Pasjans | 6 | 200 |
| Pająk | 6 | 200 |
| FreeCell | 6 | 200 |
| Kierki | 6 | 200 |
| Piramida | 6 | 200 |
| TriPeaks | 6 | 200 |
| Oko | brak | 200 |
| Wojna | brak | 200 |
| Kółko i krzyżyk | brak | 200 |
| Czwórki | brak | 200 |
| Statki | brak | 200 |
| Warcaby | brak | 200 |
| Szachy | brak | 200 |
| Saper | 6 | 200 |
| Sudoku | 6 | 200 |
| Mahjong | 6 | 200 |
| 2048 | brak | 200 |
| Wieże Hanoi | brak | 200 |
| Lights Out | brak | 200 |
| Nonogram | brak | 200 |
| Kakuro | brak | 200 |
| Memory | brak | 200 |
| Pętla | brak | 200 |
| Mastermind | brak | 200 |
| Wisielec | brak | 200 |
| Wordle po polsku | brak | 200 |
| Krzyżówka | brak | 200 |
| Wyszukiwanie słów | brak | 200 |
| Wąż | brak | 200 |
| Tetris | brak | 200 |
| Arkanoid | brak | 200 |
| Pong | brak | 200 |
| Kosmiczni najeźdźcy | brak | 200 |
| Latający ptak | brak | 200 |
| Skoczek | brak | 200 |
| Tanki | brak | 200 |
| Labirynt 3D | brak | 200 |
| Przygoda czarownicy | brak | 200 |
| Galaktyka | brak | 200 |
| Wyścig | brak | 200 |
| Komando | brak | 200 |
| Lochy | brak | 200 |
| Bomby | brak | 200 |
| Wieże | brak | 200 |
| Lot na miotle | brak | 200 |

## Zakres i dalsze testy

Analiza objęła 36 repozytoriów programów, katalog strony i trasy gier. Paker Safe jest eksperymentalną wersją źródłową. Demo AI Security spoza katalogu nie jest stabilnym programem. Pominięto infrastrukturę pomocy, fork winget i integrację Home Assistant.

Do pełnej akceptacji każdego wydania potrzebne są próby instalacji, aktualizacji, odinstalowania, zmiany motywu i języka na żywo, obsługi gestów, zachowania danych przy wyjściu, zgód i działania funkcji asystenta. Nie potwierdzono zgodności wszystkich aplikacji na podstawie samych nazw w kodzie.

[Kontrola kodu i plików](https://github.com/jkusa87-art/jkusa87-art.github.io/actions/runs/50700061925) · [Trasy WWW i obrazy](https://github.com/jkusa87-art/jkusa87-art.github.io/actions/runs/50700238124) · [Chrome i axe](https://github.com/jkusa87-art/jkusa87-art.github.io/actions/runs/50700560799) · [Kolory CSS](https://github.com/jkusa87-art/jkusa87-art.github.io/actions/runs/50700806420)
