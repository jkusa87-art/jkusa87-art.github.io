# Test Sprzętu (HardCheck) – test sprzętu przed zakupem (MVP, PWA)

Aplikacja webowa bez zależności i bez budowania. Czysty HTML/CSS/JS, działa na telefonie i komputerze, daje się zainstalować jako PWA (także offline).

## Uruchomienie lokalne
```
cd hardcheck
python3 -m http.server 8000      # albo: npx serve
# otwórz http://localhost:8000
```
Kamera i mikrofon wymagają HTTPS albo localhost.

## Wdrożenie (GitHub Pages)
Wrzuć zawartość folderu do repozytorium, włącz Settings → Pages → Deploy from branch. Strona dostanie HTTPS, więc kamera, mikrofon i instalacja PWA zadziałają.

## Moduły (13)
Info o sprzęcie · Matryca · Dotyk · Klawiatura · Kamera · Mikrofon · Głośniki · Bateria · Czujniki/wibracja/GPS · CPU (throttling) · GPU (obciążenie, artefakty) · Szybkość zapisu · Internet.

Kreator „Testuj cały sprzęt” przechodzi przez zaznaczone testy, a na końcu pokazuje raport (kopiuj / JSON / drukuj do PDF).

## Czego przeglądarka NIE widzi (plan na wersję natywną)
SMART dysku, temperatury i wentylatory, zdrowie baterii (cykle, pojemność), porty USB i HDMI, prawdziwy test RAM/VRAM, pełna specyfikacja płyty i BIOS-u.
Plan: Capacitor (APK) + Tauri z modułem Rust (desktop), ten sam interfejs.

## Pliki
- `index.html`, `style.css` – interfejs
- `helpers.js` – narzędzia (wykresy, info o GPU, pomiar Hz)
- `modules.js` – wszystkie testy (każdy to obiekt `{id, title, support(), run(ctx)}`; nowy test = nowy obiekt)
- `app.js` – ekran główny, scena testu, kreator, raport
- `sw.js`, `manifest.webmanifest`, ikony – PWA
