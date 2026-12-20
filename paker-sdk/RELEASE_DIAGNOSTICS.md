# Paker SDK — Release Diagnostics v1

Moduł JavaScript dla kontroli metadanych publicznych wydań. Nie wykonuje połączeń z siecią, nie instaluje plików i nie odczytuje danych urządzenia. Panel `/release-status/` jest pierwszym klientem.

## API (format 1)

- `catalogRows(catalog)`: lista aplikacji i wymaganych plików, z kompletem czterech plików Menedżera.
- `releaseResult(httpStatus, publicReleaseJson)`: stabilne wydanie, niedostępne metadane lub brak wydania.
- `inspect(file, release)`: `ok` (poprawne metadane), `missing`, `unknown`, `na`.
- `recordsFor(rows, outcomes)`: wyniki grupowane według aplikacji i platformy.
- `makeReport(rows, outcomes)`: lokalny raport JSON z wersją schematu, czasem sprawdzenia, licznikami i listą wymaganych plików. `outcomes` jest mapą repozytorium → wynik `releaseResult`. Raport nie zawiera surowych odpowiedzi API, danych urządzenia, kont ani ścieżek lokalnych.

Przykład Node:

```js
const sdk = require('./release-diagnostics.js');
const rows = sdk.catalogRows(catalog);
const outcomes = new Map();
// Wstaw wyłącznie wyniki jawnie wykonanych zapytań do publicznych wydań.
const report = sdk.makeReport(rows, outcomes);
```

W przeglądarce dołącz lokalny plik `release-diagnostics.js` i używaj `window.PakerReleaseDiagnostics`. Nie traktuj wyniku `ok` jako potwierdzenia integralności binariów, podpisu, bezpieczeństwa kodu ani akceptacji przez Play Protect. Nie uruchamiaj instalacji na podstawie samego raportu. Integracje natywne Windows/Android wymagają osobnych adapterów i testów.

## Testy

`node --test tests/release-status.test.cjs` (z katalogu głównego repozytorium). Testy obejmują kontrakt SDK i pełny katalog w CI.
