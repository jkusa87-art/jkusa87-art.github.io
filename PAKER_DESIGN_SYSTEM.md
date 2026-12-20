# Paker Design System 1.0 — standard graficzny / visual standard

Rozszerzenie [STANDARD.md](STANDARD.md) i Paker SDK, nie zmiana marki ani mechanizmu aktualizacji. / Extension to the existing standard and SDK.

## Zasoby / Assets
- Jedyne źródło produkcyjnej grafiki: istniejący wpis `apps.json` i wskazane PNG/WebP. Zachowujemy dobre ikony, artystów, licencje, podpisy aplikacji i identyfikatory instalacji.
- Zachowujemy charakterystyczny pomarańczowy akcent, ciemne neutralne panele i funkcjonalny symbol. Kolor nie może być jedyną informacją o stanie. Nowe grafiki bez tekstu; czytelne w 24/48/96 px i w obu motywach. Nie wymuszamy jednego stylu na istniejących ilustracjach.
- Nowe animacje zastępcze w katalogu: 256×256, przezroczysta klatka, 5 klatek, 800 ms, pojedynczy przebieg, maks. 200 kB. Łagodne skalowanie istniejącej ikony (100–92–100%), bez błysków. Są przejściowym uzupełnieniem, nie zastępują dedykowanych animacji.
- Windows ICO i Android adaptive icon generujemy z zatwierdzonego PNG przy kolejnym wydaniu, z zachowaniem obszaru bezpiecznego i podpisów. Android i instalator wymagają testu na rzeczywistym urządzeniu/systemie; nie zmieniamy binariów jedynie przez zmianę katalogu.
- Use the existing original artwork, no new paid service; use a static PNG as fallback in every client.

## Motion / Ruch
- Uruchom po najechaniu, fokusie lub dotknięciu, maksymalnie 1600 ms. Zatrzymaj po opuszczeniu/focus-out, anulowaniu dotyku, ukryciu aplikacji, błędzie zasobu albo zmianie ustawienia ograniczenia ruchu. Przy ograniczonym ruchu pokazuj statyczną ikonę; bez transformacji CSS.
- Zachowaj istniejący URL (łącznie z parametrami wersji); nie dopisuj losowych parametrów cache. Brak pliku lub błąd dekodowania nie blokuje działania aplikacji.
- Referencyjny moduł web/Electron: `paker-sdk/icon-motion.js`, lokalna kopia przy integracji (no remote executable code). `PakerIconMotion.attach(document)` po renderowaniu elementów `img[data-anim]`. Wywołanie idempotentne. `stopAll()` przy przejściu widoku; natywne platformy implementują te same zasady. Nie wprowadzamy zależności sieciowej do istniejącego Settings SDK.
- Ograniczony ruch / reduced motion: system preference takes precedence; static fallback never contains functional information unavailable elsewhere.
- Wydanie: test katalogu, kontrola grafiki jasny/ciemny, rozmiary i dostępność, aktualizacja na poprzednim podpisanym pakiecie oraz rzeczywista dostępność instalatora. Nie oznaczamy aplikacji jako zaktualizowanej bez testów i działającego instalatora.

## Status
Wersja 1.0 wdraża moduł na głównej stronie, 43 nowe animacje katalogowe i testy jednostkowe. Etap 1.0 nie zmieniał instalatorów; etap 1.1 opisano poniżej. Testy fizycznych urządzeń nadal wymagają osobnej weryfikacji.

## Natywny podgląd ikon / Native icon previews (1.1)

- `animGif` jest opcjonalnym, pochodnym zasobem katalogowym z tej samej animacji WebP; oryginalne `anim` pozostaje bez zmian. 78 zasobów GIF: maks. 128×128, 10 klatek, 256 KiB i 1600 ms. Dłuższe animacje mają skrócony podgląd, bez zmiany oryginału.
- Windows: natywne PictureBox/GIF; Android API 28+: ImageDecoder. Starszy Android i awaria zawsze korzystają z statycznej ikony. Klient nie pobiera animacji bez interakcji. Paker SDK waliduje host, format, rozmiar, płótno i klatki, respektuje ograniczenie ruchu oraz stan okna. Bez dodatkowych uprawnień, zależności i zmian instalacji.
- Windows/Android: opublikowano [Menedżer Paker 1.2.20](https://github.com/jkusa87-art/Paker-Menedzer/releases/tag/v1.2.20) po pozytywnych kontrolach CI i podpisu pakietu. [Issue #20](https://github.com/jkusa87-art/Paker-Menedzer/issues/20) pozostaje miejscem weryfikacji na fizycznych urządzeniach.

## Instalator / Installer motion

- Windows NSIS: jedna krótka animacja powitalna (np. 6 kroków co 200 ms, około 1200 ms); zatrzymać timer po cyklu i przy zmianie strony. Nie odtwarzać w pętli. Jeśli system wyłączy animacje obszaru klienta (`SPI_GETCLIENTAREAANIMATION`, 0x1042) lub odczyt zwróci błąd, zostawić statyczny ekran powitalny. Nie dodawać uprawnień, zależności ani sieci.
- Ekran aplikacji: lokalny oryginał PNG jako stan domyślny; animacja po interakcji, maks. 1600 ms. W trybie ograniczonego ruchu także skanery i wskaźniki postępu pozostają czytelne bez pulsowania.
- Zachować wszystkie tłumaczenia, podpisy, klatki źródłowe i mechanizmy aktualizacji. Weryfikacja obejmuje istniejące testy, kompilację NSIS i pakietów, kontrolę zgodności wersji oraz test na rzeczywistym systemie; sama kompilacja nie jest testem wyglądu.

Pilotaże: [IMEI #5](https://github.com/jkusa87-art/IMEI-by-Paker/pull/5) i [QR #7](https://github.com/jkusa87-art/QR-by-Paker/pull/7). Nie oznaczać ich jako wydane, zanim produkcyjny workflow nie opublikuje kompletnych artefaktów.

## Premium 3D — wave 1 (1.2)

Rebuilt eight catalog icon families from original 3D geometry with graphite ceramic, titanium and copper materials: Backup, Speedtest, Monitor, Downloads, CAD, Notepad, Books and Termo S0-40. Each has a transparent 256×256 PNG, a 1.2-second WebP animation (256×256 canvas, 5–6 frames) and a native GIF preview (128×128, 6 frames). The functional movement is specific to the app (backup transfer, gauge needle, live monitor, download arrow, drafting cursor, pen, bookmark, thermal scan). Existing assets remain unchanged at their previous paths; versioned filenames invalidate cached graphics. The manifest now supplies all three asset types for 79/79 current entries. This wave replaces catalog art only, not Android launcher icons or installer artwork. Remaining art and device tests are pending. Blender source and packaging script are under `scripts/paker-design/`.

## Premium 3D — wave 2 (1.3)

Rebuilt ten catalog game icon families: Labirynt, Wyścig, Galaktyka, Tanki, Bomby, Wieże, Lochy, Przygoda, Komando and Miotła. The original illustrations and old URLs remain available; the catalog points to new versioned PNG/WebP/GIF names. The new art uses original modeled 3D scenes and app-specific motion, without commercial assets. All 30 new files were decoded and verified locally: alpha, dimensions, nonidentical frames, single 1200 ms cycle, size limits. No game code or executable modified. Existing higher-quality artwork retained; some legacy animations remain scaling previews, rather than individually modeled effects. Physical Windows/Android display checks still pending.

## Functional motion — wave 3 (1.4)

Preserved the eight original, reviewed 3D game PNGs (Kółko i krzyżyk, Pong, 2048, Mastermind, Lights, Hanoi, Nonogram and Szachy). The previous 5-frame/800 ms animations changed the whole icon scale. The replacement uses gameplay-specific highlights: a winning diagonal, a ball trajectory, converging tile outlines, code-peg highlights, switch selection, a disk-transfer trace, puzzle-grid scan and a knight-move trace. These are illustrative visual cues, not simulated game state. Each new WebP/GIF uses ten 120 ms frames, a single playback and the unchanged original icon as static fallback. Original animation paths remain available; only the 16 animation URLs in apps.json changed. No game code, installation, signing or permissions changed.

Source: `scripts/paker-design/functional_motion.py` complements the Blender source `render.py`. The rendering job generated and decoded all 16 assets, then verified sizes, dimensions, alpha, frame count, duration and nonidentical frames; the catalog CI also validates these assets with Pillow. Physical client display and subjective motion review remain separate checks. Do not equate complete catalog coverage with completion of the visual audit.
