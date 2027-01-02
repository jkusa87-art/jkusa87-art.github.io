# PakerSoft — zasoby graficzne

Modernizacja Paker Design System 1.0–1.3 została wycofana na życzenie właściciela. Oryginalne zasoby PNG i WebP oraz przypisania katalogu sprzed audytu (`30c4907be777`) są wersją obowiązującą. Nie generować nowych ikon, zamienników GIF, animacji ani podglądów bez osobnej zgody właściciela. Nie zmieniać niezależnych funkcji i zabezpieczeń.

## Grafiki przekazane przez właściciela (20.12.2026)
Backup, Speedtest, Monitor, Pobieranie i CAD: pięć klatek PNG na program z dostarczonego archiwum. Bez retuszu, zachowana przezroczystość; 384 × 384, WebP lossless z 5 klatek po 200 ms, pojedynczy przebieg. `animFrames` wskazuje dokładnie 5 zatwierdzonych PNG; obsługa natywna ma wykorzystywać te klatki, nie GIF. Pozostałe grafiki bez zmian. Oryginały 1024 × 1024 pozostają w archiwum właściciela.

Dodatkowo właściciel przekazał Notatnik i Książki. Trzecie klatki były zamienione nazwami w archiwum, przypisano je zgodnie z rzeczywistym obrazem. Pozostałe klatki w oryginalnej kolejności, identyczny format i przezroczystość. Łącznie 7 zatwierdzonych zestawów, żadnej zmiany pozostałych zasobów.

Termo S0-40: kolejny zestaw pięciu oryginalnych klatek przekazanych przez właściciela, w tej samej kolejności, 384 × 384 RGBA, animacja WebP lossless 5 × 200 ms. Łącznie 8 zatwierdzonych zestawów; pozostawiono pozostałe grafiki bez zmian.

Multimedia: Audio i Płyty, Cała Twoja Muzyka, Całe Twoje Wideo i Muzyka, IPTV, Programy na TV Samsung i LG oraz Radio — sześć zestawów dostarczonych przez właściciela, pięć klatek 384 × 384 RGBA, WebP lossless 5 × 200 ms, jeden przebieg. Pierwsza klatka jest ikoną; `animFrames` wskazuje pięć klatek w kolejności. Zachowano dawne adresy grafik dla kompatybilności.

Mapowanie wizualne dostarczonych folderów: audio_i_plyty → TV Samsung/LG, cala_twoja_muzyka → Audio i Płyty, cale_twoje_wideo → Wideo, iptv → Radio, programy_na_tv_samsung_i_lg → IPTV, radio → Muzyka. Zweryfikowano wygląd ikon i podpisy banerów; nazwy folderów nie były zgodne z zawartością.

Zdjęcia i nagrywanie ekranu: dwa zestawy właściciela, poprawne mapowanie wizualne, 5 klatek PNG 384 × 384 RGBA, animacja WebP lossless 5 × 200 ms, jeden przebieg. Pierwsza klatka jako ikona; zachowano poprzednie adresy grafik.

Ochrona AI, Kopia telefonu oraz Sprawdź IMEI i numer seryjny (30.12.2026): trzy zestawy właściciela, nazwy folderów zgodne z zawartością, bez retuszu. 5 klatek PNG 384 × 384 RGBA, WebP lossless 5 × 200 ms, jeden przebieg; pierwsza klatka jako ikona, dawne adresy grafik też pokazują nowe ikony.

Bezpieczna Poczta, Bezpieczna Przeglądarka, Bezpieczne Komunikatory, Telefon jako Pendrive, Kamera i Mikrofon oraz nowe wersje grafik Pobieranie i Torrent i Speedtest (30.12.2026): sześć zestawów właściciela, bez retuszu, w tym samym formacie co wyżej. Dawne adresy grafik też pokazują nowe ikony.

Poprawka multimediów (30.12.2026, zgłoszenie właściciela): klatki 2–5 sześciu zestawów multimedialnych były pomieszane między programami. Przypisano każdą klatkę do właściwego programu według obrazu, bez retuszu i bez zmiany numeru klatki; animacje WebP złożono ponownie (lossless 5 × 200 ms, jeden przebieg).

Animacje w Menedżerach: programy bez `animFrames` mają pole `motion` i plik `img/ruch/<id>.png` (klatki istniejącej animacji WebP obok siebie). Tworzy je `python scripts/ruch.py`; uruchom po każdej zmianie animacji takiego programu.
