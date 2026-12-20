# Paker SDK 0.1.0 — pilot
Centralne miejsce wspólnych modułów, bez dublowania istniejącego Assistant Core i Paker Connect. Przypinać konkretne wersje/commity, nie pobierać wykonywalnego kodu w czasie działania. SDK nie jest jeszcze opublikowanym pakietem.

| Moduł | Status |
| --- | --- |
| Settings | 0.1.0 — język i motyw, eksport/import profilu, adapter istniejących kluczy |
| AI Core | eksperymentalny [assistant-core](../assistant-core/README.md), lokalne reguły i mowa |
| Connect | testowy broker obserwacji, brak zaufanych produkcyjnych instalacji |
| Design | istniejący standard wyglądu i przełączniki, przyszła wersjonowana biblioteka |
| Security | przyszłe wspólne mechanizmy zaufania i kopii zapasowych |
| Sync | przyszły opt-in, bez automatycznego przesyłania danych |
| Automation | przyszłe jawne harmonogramy, bez dowolnych poleceń lub uprawnień |

## Settings v1
`settings.cjs` to interoperacyjny kod Node i skrypt klasyczny przeglądarkowy (kopiować bajt w bajt jako paker-settings-sdk.js). Zasady: 14 języków + system, 3 motywy, domyślnie system, fallback języka systemowego do en. Nie zmieniamy istniejących kluczy `paker-lang` i `paker-theme`; odczyt nic nie zapisuje. Nie migrujemy w ciemno osobnych historycznych kluczy innych aplikacji. Inne platformy implementują ten sam kontrakt przy zachowaniu istniejących ustawień.

Profil przenośny: kanoniczny JSON v1, dokładnie kolejność schemaVersion, kind, language, theme; dowolne białe znaki JSON do 512 znaków. Przykład:
```json
{"schemaVersion":1,"kind":"paker-appearance","language":"pl","theme":"dark"}
```
`appearance-profile.schema.json` opisuje dozwolone wartości; parser dodatkowo egzekwuje kanoniczną kolejność i brak duplikatów. Nieznana wersja pozostaje nieobsługiwana i NIE resetuje ustawień. Profil nie zawiera identyfikatora urządzenia, wersji zainstalowanego programu, haseł, ścieżek, danych, historii, uprawnień, ustawień głosowych, zgód online, włączenia wykonawcy ani harmonogramów. Skalowanie tekstu i inne preferencje wymagają odrębnego sprawdzonego kontraktu.

Wyłącznie jawny import: `prepareImport(text)` tworzy niezmienny podgląd; `applyFromUi(plan)` wyłącznie po kliknięciu użytkownika na zaufanym ekranie, jednorazowo, do 120 s, po kontroli niezmienności poprzednich danych. W razie błędu próba cofnięcia zapisów i weryfikacja: applied / stale / unavailable / failed-restored / rollback-failed. localStorage nie jest transakcją; awaria procesu lub równoległe zmiany nie dają atomowej gwarancji; w razie rollback-failed nie odświeżać automatycznie i pokazać błąd. Host nie udostępnia funkcji apply modelowi, dokumentom lub stronom zewnętrznym. Nie używać jako mechanizmu synchronizacji lub bezpiecznego magazynu.

`node --test paker-sdk/settings.test.cjs` — testy zgodności i odporności na błędy. Test rzeczywistej aplikacji i zachowanie innych ustawień wymagane przed wydaniem.

## Wspólny panel profilu
`settings-profile-ui.js` i `settings-profile.css`: 14 tłumaczeń, eksport do pola tekstowego (ręczne kopiowanie), wklejanie profilu, podgląd przed importem, anulowanie, zastosowanie jawnie i odświeżenie widoku przez hosta. Brak uprawnień schowka lub zapisu plików. `mount` integruje się z istniejącą zębatką, otrzymuje lokalny storage, formatter języka/motywu i callback po zweryfikowanym zapisie. Zwrócone dispose trzeba wywołać przy zamknięciu. Test Chromium: `CHROMIUM=/path/to/chrome node paker-sdk/settings-profile-ui.browser.cjs` (izolowany profil testowy). Nie zastępuje testu kompletnej aplikacji Electron.

## Rejestr pierwszego pilotażu
20.12.2026: centralne 13/13 testów SDK lokalnie; [CI 50607154020](https://github.com/jkusa87-art/jkusa87-art.github.io/actions/runs/50607154020) — testy SDK i regresja asystenta na Windows/Linux, rzeczywisty Chromium w izolowanym profilu (eksport, podgląd, anulowanie, edycja, zastosowanie, odmowa duplikatu i niepoprawnego profilu) oraz test Connect i identyczności modułów mowy OK. Gałąź pilotażu połączona z aktualnym main bez publikacji ani zmiany głównej gałęzi; zachowano nowsze reguły dystrybucji i Android Back.

Cleaner [PR #2](https://github.com/jkusa87-art/Cleaner-Pro-by-Paker/pull/2), commit `11852bef89b7f5e5bbcd486caa80a42393d01f58`, poprawka testu CRLF `e4cc47a83c44e213f02aa742025b854304f66bde`: profil w istniejącej zębatce, 14 języków. 78 testów lokalnie zaliczone, 1 pominięty Windows; [pierwsze CI 50606994149](https://github.com/jkusa87-art/Cleaner-Pro-by-Paker/actions/runs/50606994149) wykryło błąd testu tłumaczeń z końcówkami CRLF (nie błąd działania profilu), poprawiono i uruchomiono [ponowne CI 50607202857](https://github.com/jkusa87-art/Cleaner-Pro-by-Paker/actions/runs/50607202857). Centralna kontrola porówna kopie trzech plików i uruchomi testy integracji z przypiętego commitu. Nie opublikowano nowej wersji. Do wykonania: test pełnej aplikacji Electron na Windows, adapter kolejnej aplikacji (QR ma osobny historyczny klucz języka, wymaga świadomej migracji), przeniesienie profilu między dwiema instalacjami, rozszerzenie kontraktu i natywne adaptery. Nie deklarować gotowej synchronizacji.

## Kolejne wdrożenia (20.12.2026)
- Cleaner PR #2, commit e4cc47a83c44e213f02aa742025b854304f66bde: [CI 50607202857](https://github.com/jkusa87-art/Cleaner-Pro-by-Paker/actions/runs/50607202857) testy, build, instalator i suma kontrolna OK; release pominięty. Centralny [CI 50607266363](https://github.com/jkusa87-art/jkusa87-art.github.io/actions/runs/50607266363) zaliczony.
- WiFi Scanner [PR #2](https://github.com/jkusa87-art/WiFi-Scanner-by-Paker/pull/2), commit 3460d3f436d03ec913241eed23ae3e5b953c306a: desktop i instalowane web/PWA, tylko gdy istniejąca zębatka jest dostępna; Android natywny bez zmian. 17/17 lokalnie; [CI SDK 50607737631](https://github.com/jkusa87-art/WiFi-Scanner-by-Paker/actions/runs/50607737631) Windows/Linux OK, pełny [build 50607737585](https://github.com/jkusa87-art/WiFi-Scanner-by-Paker/actions/runs/50607737585) w toku przy zapisie.
- HardCheck [PR #2](https://github.com/jkusa87-art/HardCheck-by-Paker/pull/2), commit a3523e14ab7268a92f8dcdae77699e1bde7af024: wspólna warstwa WebView/Tauri i instalowane web/PWA; 16/16 lokalnie; [CI SDK 50607739174](https://github.com/jkusa87-art/HardCheck-by-Paker/actions/runs/50607739174) Windows/Linux OK, pełny [build 50607739136](https://github.com/jkusa87-art/HardCheck-by-Paker/actions/runs/50607739136) w toku przy zapisie. Na urządzeniach dostępność zębatki i odświeżenie widoku wymagają odbioru.
- Test `verify-settings-transfer.mjs`: 270 transferów języka i motywu (15 preferencji języka x 3 motywy x 6 kierunków) pomiędzy rzeczywistymi kopiami modułów trzech aplikacji, z odizolowaną pamięcią zastępczą i symulowaną świadomą akceptacją. Lokalnie 270/270. Nie jest to jeszcze test zainstalowanych aplikacji ani synchronizacja online.
- QR: szeroki konflikt gałęzi asystenta z nowszym głównym kodem, w tym Android, WebView, manifesty i synchronizacja plików. Nie nadpisano aktualnej aplikacji; potrzebne kontrolowane przeniesienie profilu do nowego kodu.

## Rejestr wdrożeń
`rollout.json` zawiera wyłącznie zapisane dowody dla Settings, `node paker-sdk/coverage.mjs` zestawia je z aktualnym katalogiem. Brak wpisu oznacza pending, nie brak funkcji i nie gotowość. CI odrzuca zduplikowane/nieznane pozycje, błędne dowody i deklarowanie produkcji na podstawie samych testów. Zakres w rekordzie oznacza zaplanowaną warstwę pilotażową, nie potwierdzenie wszystkich platform fizycznych. Raport JSON w artefaktach CI nie zawiera danych użytkowników.

## Paker Diagnostics 0.1.0
`diagnostics.cjs` to mały moduł prototypowy, który przyjmuje wyłącznie zamknięte identyfikatory modułów, stan i przyczynę, tworzy niezmienny lokalny raport. Nie czyta sprzętu, plików, dzienników, urządzeń, systemu ani sieci. Brakujące moduły mają not-integrated, nie available. Nie przyjmuje dowolnych komunikatów, ścieżek, sekretów ani telemetrii. Aplikacja musi dostarczyć wiarygodny rzeczywisty stan; biblioteka nie dowodzi jego prawdziwości. 4 testy diagnostyki + 5 rejestru zaliczone lokalnie. Podłączenie do UI i eksport za świadomym działaniem to kolejny etap.

## QR: niezależny pilot ustawień (20.12.2026)
[QR PR #4](https://github.com/jkusa87-art/QR-by-Paker/pull/4), commit `6519c1e2467d72b78ecc2e73a8e8bdeef10136b6`: adapter istniejącego JSON `paker-qr-lang` bez migracji i bez zmiany historii, skanów, uprawnień, natywnego podpisu. Dodano jawny wybór języka systemowego. Działa w warstwie WebView, desktop i instalowanej PWA z zębatką. [CI 50608735219](https://github.com/jkusa87-art/QR-by-Paker/actions/runs/50608735219) Windows/Linux i rzeczywisty Chromium: 19/19 testów SDK i adaptera, regresja QR, podgląd i zastosowanie z odświeżeniem, potwierdzony język/motyw. PR #3 mowy nadal wymaga uzgodnienia z main; PR #4 nie nadpisuje go. Wymagany odbiór urządzeń i pełny build przed produkcją.
Cross-transfer obecnie obejmuje cztery aplikacje, w tym rzeczywisty adapter QR (540/540 lokalnie: 12 kierunków x 45 kombinacji). To symulacja storage i akceptacji, nie synchronizacja online. WiFi Scanner pełne kompilacje Windows i Linux OK, Android zatrzymany przy weryfikacji aktualizacji APK; HardCheck Windows OK, Android zatrzymany przy weryfikacji poprzedniego podpisu/wersji. Żaden release nie został opublikowany.

## Paker Update Policy 0.1.0 (Android, prototyp)
`update-policy.cjs` porównuje ustrukturyzowane metadane dwóch APK już zweryfikowanych przez zaufane narzędzia wydania. Nie czyta i nie podpisuje APK, nie sprawdza kryptograficznie podpisu, nie pobiera ani nie instaluje plików. Status `metadata-compatible` nie oznacza gotowości do wydania. Brak poprzednich metadanych, niepoprawne pola, brak potwierdzenia podpisu, inny identyfikator pakietu, inny zestaw signerów lub nierosnący (wymagany ściśle większy) versionCode blokują aktualizację. Rotacja kluczy wymaga niezależnie zweryfikowanej procedury, nie ma obejścia. Raport zwraca jedynie zamknięte kody przyczyn, bez ścieżek, certyfikatów i danych prywatnych. Jest to testowany kontrakt do przyszłej integracji z istniejącymi kontrolami wydania; nie zastępuje apksigner, aapt, Play Protect ani testów instalacji. 10/10 testów lokalnych. Centralny [CI 50608915857](https://github.com/jkusa87-art/jkusa87-art.github.io/actions/runs/50608915857) potwierdził test 540 transferów czterech aplikacji przed dodaniem modułu Update.
