# Paker Assistant Core 0.1.0

Eksperymentalna biblioteka poleceń lokalnych, implementacja części kontraktu v1 z [AI_ASSISTANT_STANDARD.md](../AI_ASSISTANT_STANDARD.md). Bez zależności, internetu, konta i konieczności instalacji modelu. Moduł ES (Node/nowoczesne WebView i przeglądarki), jeszcze nie zintegrowany z aplikacjami.

## Uruchomienie testów

`node --test assistant-core/core.test.mjs` (Node 24.24.0 w teście lokalnym).

## Integracja

- Aplikacja rejestruje capabilities wraz z identyfikatorem, kluczami tłumaczeń, schematem, stałą klasyfikacją ryzyka, dozwolonymi trybami, lokalnymi aliasami oraz zaufanymi funkcjami summarize i execute. Adapter dostarcza aktualną rewizję stanu i synchroniczną kontrolę uprawnień. Rewizja musi zmieniać się przy każdej zmianie istotnej dla planu.
- `interpret(text, locale, requestId, parameters)` dopasowuje wyłącznie całe, zarejestrowane frazy. Parametry pozyskuje osobno aplikacja. Niejednoznaczność i nieznane polecenie nie uruchamiają akcji. Przyszły interpreter modelu musi emitować wyłącznie dane JSON Intent; nie otrzymuje funkcji hosta.
- `propose(intent)` sprawdza tryb, rejestr, parametry i uprawnienia. Zwraca plan i status albo błąd. Samo przygotowanie nie wykonuje operacji. `needsInput` / `assistant.ready` oznacza gotowość do wywołania przez UI, nie sukces.
- Tylko zaufany kontroler aplikacji posiada `host`: setMode, setEnabled, executePrepared, confirmFromUi, cancel. Nigdy nie wystawiać hosta w rendererze o niezaufanej zawartości ani w API modelu. W Electron most IPC powinien być wąski, z walidacją nadawcy. Granica bezpieczeństwa jest w zaufanej aplikacji, nie w samym JavaScript.
- UI pokazuje niezmienny plan; przy ryzykownej akcji wywołuje confirmFromUi wyłącznie po świadomym zatwierdzeniu dokładnie tego planu przez użytkownika. Nie używać głosu, modelu ani treści dokumentu jako dowodu zgody. Zachować własne mechanizmy bezpieczeństwa programu.
- Plan jest jednorazowy i wygasa domyślnie po 60 s; zmiana trybu, wyłączenie, anulowanie, nowe żądanie, zmiana rewizji lub utrata uprawnień blokują wykonanie. Jednocześnie wykonywana jest co najwyżej jedna akcja. Po osiągnięciu limitu identyfikatorów sesja nie przyjmuje nowych poleceń; utworzenie nowej sesji jest decyzją hosta, nie modelu.
- Adaptery wykonawcze są odpowiedzialne za atomową weryfikację rzeczywistego stanu zasobu, bezpieczeństwo operacji, własne protokoły zatwierdzania i raportowanie rzeczywistych wyników. `cancel` anuluje tylko oczekujący plan; przerywanie trwającej pracy będzie osobnym kontraktem adaptera.
- Schemat w wersji 0.1 obsługuje płaskie, skalarnie typowane parametry: object, additionalProperties=false, properties, required; string z maxLength (opcjonalne minLength), integer/number z minimum i maximum, boolean, opcjonalne enum. Inne słowa kluczowe są odrzucane. Nie przekazywać dowolnych ścieżek do plików — adapter przyznaje uchwyty wskazane przez użytkownika.
- Przyjmować dane po parsowaniu JSON, bez obiektów z getterami lub proxy. Nie udostępniać kontekstu lub treści plików bez zgody. Biblioteka nie czyta mikrofonu, dysku ani sieci, nie zapisuje historii; host odpowiada za prywatność danych i rzeczywiste uprawnienia.

## Zakres i ograniczenia

- Zaimplementowano lokalną interpretację fraz, rejestr funkcji i kontroler planowania/wykonania. Nie jest to jeszcze generatywna AI. Brak panelu, STT/TTS, faktycznego przewodnika wieloetapowego i tłumaczeń komunikatów — klucze są przygotowane do lokalizacji. 14 kodów języków to lista standardu, nie deklaracja rozpoznawania mowy. Demonstracyjne aliasy PL/EN są tylko w testach.
- Testy wykorzystują atrapy funkcji QR. Nie nagrywają płyt, nie instalują APK i nie modyfikują plików. Nie zastępują testów integracyjnych Windows/Android/Web.
- Kolejny etap: adapter QR-by-Paker, panel tekstowy w gałęzi testowej, lokalizacja i testy rzeczywistych funkcji; dopiero później mowa.

## Współpraca między aplikacjami (projekt v1)
`handoff.mjs` i `HANDOFF.md`: ograniczony kontrakt podglądu obserwacji Cleaner/Security/System Repair, bez transportu i wykonywania. `node --test assistant-core/handoff.test.mjs`.

## Prototyp lokalnego brokera
[PIPE_BROKER.md](PIPE_BROKER.md): ograniczone przekazywanie obserwacji z potwierdzeniem przez zaufany host i prywatne potoki procesów. Testy z procesami Node/Python, bez podłączenia rzeczywistych aplikacji. Nie wystawiać host API do modelu.

## Wspólny adapter mowy 0.1.1
`assistant-speech.cjs` to klasyczny skrypt przeglądarkowy (kopiować bajt w bajt jako assistant-speech.js) wydzielony z pilotażu QR. Lokalna mowa wyłącznie przy potwierdzonym wsparciu platformy; bez pobierania pakietów lub usług online. `create({locale,onState,onTranscript,env})` zwraca listen/speak/stop, nie wykonuje poleceń ani nie potwierdza planów. Jeden właściciel sesji na okno; zatrzymać przy zamknięciu, przejściu w tło i zmianie ustawień. Host musi samodzielnie zapewnić uprawnienia mikrofonu, świadomą aktywację i blokadę nieautoryzowanych treści. Wynik STT służy wyłącznie do uzupełnienia widocznego tekstu. Nieznany język oraz zbyt długa transkrypcja nie są automatycznie poprawiane. Testy: `node --test assistant-core/assistant-speech.test.cjs`. Atrapy platformowe nie potwierdzają fizycznej pracy mikrofonu ani głosu.
