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
Wersja 1.0 wdraża moduł na głównej stronie, 43 nowe animacje katalogowe i testy jednostkowe. Natywne integracje i testy urządzeń pozostają kolejnym etapem. Nie zmieniono wersji instalatorów. / Native rollout remains pending.

## Natywny podgląd ikon / Native icon previews (1.1)

- `animGif` jest opcjonalnym, pochodnym zasobem katalogowym z tej samej animacji WebP; oryginalne `anim` pozostaje bez zmian. 78 zasobów GIF: maks. 128×128, 10 klatek, 256 KiB i 1600 ms. Dłuższe animacje mają skrócony podgląd, bez zmiany oryginału.
- Windows: natywne PictureBox/GIF; Android API 28+: ImageDecoder. Starszy Android i awaria zawsze korzystają z statycznej ikony. Klient nie pobiera animacji bez interakcji. Paker SDK waliduje host, format, rozmiar, płótno i klatki, respektuje ograniczenie ruchu oraz stan okna. Bez dodatkowych uprawnień, zależności i zmian instalacji.
- Windows/Android: runtime integration tracked in Paker-Menedzer issue #20; binary availability requires verified build and device checks.
