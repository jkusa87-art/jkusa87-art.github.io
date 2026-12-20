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
