# Lokalny broker podglądu Paker — etap eksperymentalny (20.12.2026)

## Co faktycznie działa
`pipe-broker.mjs` to kontroler w zaufanym hoście Node. Przygotowuje niezmienny podgląd obserwacji v1 z losowym ID, odrzuca nieprawidłowe trasy i dodatkowe pola, wymaga wywołania `approve(id)` przez zaufany kontroler UI. Zastąpienie lub anulowanie podglądu unieważnia stary ID. Maks. 60 s na akceptację, maks. 120 s od obserwacji; cofnięcie zegara zamyka sesję. Jedno żądanie w toku, bez automatycznych ponowień. Zamknięcie/anulowanie przed wysyłką unieważnia podgląd; już przekazanych danych nie da się cofnąć.

Po zatwierdzeniu host uruchamia zaufany proces odbiorcy poprzez własny, stały adapter. Dane idą prywatnym stdin, odpowiedź przez stdout, bez publicznego portu, nazwanego gniazda, chmury, dowolnej ścieżki ani powłoki. Odbiorca czyta maks. 1024 bajty, waliduje trasę i świeżość, zwraca kanoniczne potwierdzenie ID i `previewed`. Host odrzuca dodatkowe dane, odpowiedź >512 bajtów, inny ID, błąd procesu lub timeout. Potwierdzenie oznacza wyłącznie odebrany podgląd; nie jest potwierdzeniem skanu, bezpieczeństwa ani naprawy.

`test-peers/` zawiera minimalne procesy demonstracyjne Node i Python, uruchamiane przez testy, nie przez zainstalowane programy. Oba otrzymują dokładnie syntetyczną obserwację Cleaner → Security. Nie uruchamiają skanerów i nie pokazują GUI. `pipe-peer.mjs` zawiera ograniczony czytnik odbiorcy. Python referencyjny jest celowo rygorystyczny — odrzuca duplikaty kluczy i niekanoniczne typy liczb.

## Granice zaufania
- Prywatne potoki odziedziczone przez proces identyfikują sesję komunikacji z wybranym dzieckiem, **nie podpis cyfrowy aplikacji**. `launchPeer` musi pochodzić wyłącznie z zaufanego hosta i korzystać z konfiguracji sprawdzonej instalacji, bez komend, ścieżek czy argumentów z modelu. Produkcyjny adapter wymaga potwierdzenia tożsamości i integralności zainstalowanych binariów, zabezpieczeń przed podmianą w trakcie, zgodności wersji, uruchamiania bez podnoszenia uprawnień i testów na realnych systemach. Nie przyjmować połączeń z dowolnego procesu.
- `approve(id)` jest wyłącznie funkcją zaufanego hosta, która wymaga świadomego zatwierdzenia dokładnie pokazanego podglądu w natywnym UI. Testy wywołują ją symulacyjnie. Nie wystawiać tego interfejsu modelowi, rendererowi, wtyczce ani niezweryfikowanej stronie. To nie jest natywne okno zgody.
- Jednorazowe ID są generowane w kontrolerze, a stare zatwierdzenia nie są przyjmowane po zamknięciu sesji. Pamięć sesji jest ograniczona w `handoff.mjs`. Osobne procesy i potwierdzenie nie chronią przed złośliwym hostem lub procesem, który został błędnie uznany za zaufany.
- Żadnych automatycznych skanów, napraw, usunięć, kwarantanny, przekazywania plików, hashy, nazw użytkowników czy historii rozmów. Nie ma połączenia z już działającymi niezależnymi aplikacjami, usługą systemową ani Androidem.

## Testy i dalsza integracja
`PAKER_TEST_PYTHON=python node --test assistant-core/core.test.mjs assistant-core/handoff.test.mjs assistant-core/pipe-broker.test.mjs`
W Linux lokalnie 60/60 testów wszystkich trzech modułów; w tym rzeczywisty proces Node i Python, brak uruchomienia przed zatwierdzeniem, anulowanie, zamiana, limit czasu, błędna odpowiedź, odrzucenie pól i równoległego wywołania. CI Linux/Windows dodane do PR. Przed produkcją: adapter podpisanej instalacji, natywny podgląd zgody, integracja z rzeczywistymi obserwacjami skanera, procesy rzeczywistych aplikacji, testy bezpieczeństwa Windows i aktualizacji. Nie publikować jako w pełni działającej współpracy Paker.
