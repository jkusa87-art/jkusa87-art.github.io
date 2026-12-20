# Paker AI — przekazywanie obserwacji v1 (projekt)
Mikro-kontrakt do lokalnej współpracy Cleaner ↔ Security ↔ System Repair. To nie RPC ani mechanizm automatycznych napraw. Aplikacja A wykrywa obserwację istniejącym skanerem; użytkownik widzi propozycję przekazania samych danych do aplikacji B. Odbiorca może pokazać podgląd, ale uruchomienie skanowania lub naprawy wymaga osobnego świadomego działania i własnych kontroli odbiorcy.

## Kontrakt
Pola obowiązkowe i zamknięte: version=1, id (32 małe znaki hex, wygenerowane kryptograficznie przez hosta), source, target, kind (kombinacja z listy `handoff.mjs`), observedAt (ms UTC, maksymalny wiek 120 s), state (observed / incomplete), count (liczba obserwacji, nie potwierdzonych infekcji). Bez tekstu dowolnego, ścieżek, hashy, nazw plików, dokumentów, raportów, numerów seryjnych, poświadczeń, poleceń, parametrów wykonania czy zgód dla działań. W stanie incomplete liczba 0 nie oznacza braku zagrożeń.

Przykład: Cleaner zgłasza 2 podejrzane pliki, Security pokazuje informację „2 obserwacje z Cleanera – niezweryfikowane”. Użytkownik sam wybiera plik w Security. Nie ma automatycznego skanowania, usunięcia ani kwarantanny. Przekazywanie uchwytu do konkretnego pliku wymaga osobnego projektu bezpiecznego brokera z tożsamością pliku i ochroną przed zmianą w trakcie, z wyraźną zgodą użytkownika.

## Granice zaufania
- `parseHandoff` sprawdza zamknięty typ, trasę, czas i wielkość. Oczekiwane tożsamości nadawcy i odbiorcy pochodzą ze zweryfikowanego kanału hosta, nie z JSON. Walidator nie uwierzytelnia aplikacji.
- `createHandoffGate` pilnuje dokładnej zgodności zatwierdzonego podglądu, limitu i jednorazowości w danej sesji. Zatwierdzony JSON przekazuje wyłącznie zaufany kontroler po akcji użytkownika; nie może pochodzić z modelu. Po restarcie broker nie może przyjmować starych sesji; mechanizm sesji i uwierzytelnianie są do wykonania.
- Brak sieci, IPC, URI, serwera, telemetrii, zapisu historii, operacji na plikach oraz uprawnień systemowych w tym module. Nie wystawiać modelowi funkcji hosta. Brak automatycznej komunikacji, dopóki rzeczywisty transport, weryfikacja tożsamości, natywna zgoda i testy między aplikacjami nie będą gotowe.
- Testy: `node --test assistant-core/handoff.test.mjs`.

## Eksperymentalny transport
Zobacz [PIPE_BROKER.md](PIPE_BROKER.md): oddzielny moduł przesyłania podglądu w prywatnych potokach z dwoma referencyjnymi procesami. Sam walidator pozostaje bez transportu. Nie ma jeszcze uwierzytelnienia zainstalowanych aplikacji ani natywnego okna potwierdzenia.
