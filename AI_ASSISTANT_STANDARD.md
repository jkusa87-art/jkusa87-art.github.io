# Asystent AI by Paker — specyfikacja techniczna 0.1

Status: projekt techniczny do wdrożenia pilotażowego. Rozszerza [STANDARD.md](STANDARD.md), rozdział 9. Nie jest deklaracją gotowej funkcjonalności. Zachowuje wymagania 14 języków, bezpłatności, prywatności i dotychczasowych aktualizacji.

## 1. Warstwy

1. **Panel asystenta**: wspólny przycisk 36 px, pole polecenia, mikrofon, zatrzymanie, odpowiedź, stan operacji, wyciszenie i ustawienia. Klawiatura i tekst zawsze dostępne, motyw i język dziedziczone z programu. Panel nie blokuje podstawowych funkcji ani nie zasłania przycisków; dostępna nazwa elementów, widoczny fokus, odpowiednie obszary dotyku.
2. **Assistant Core**: zarządza sesją, rozpoznaje intencje, uzupełnia brakujące informacje, wybiera tryb, weryfikuje możliwości aplikacji i przekazuje propozycje do kontrolera poleceń.
3. **Adaptery mowy**: zamienne interfejsy STT (dźwięk → tekst) i TTS (tekst → dźwięk); każdy raportuje rzeczywiste języki, status i sposób przetwarzania. Brak adaptera nie blokuje tekstu.
4. **Adapter interpretacji**: lokalne reguły i synonimy na start, opcjonalny model lokalny, opcjonalny dostawca online. Model wyłącznie proponuje ustrukturyzowany zamiar, nie dostaje bezpośrednio funkcji systemowych.
5. **Application Adapter**: lista możliwości, minimalny stan, instrukcje, walidacja parametrów, kontroler uprawnień, plan operacji, funkcje wykonawcze i potwierdzony wynik. Korzysta z istniejącej logiki aplikacji zamiast ją dublować.

Schemat: użytkownik → tekst/STT → interpreter → plan → walidacja aplikacji i potwierdzenie (jeżeli wymagane) → wykonanie → zweryfikowany wynik → tekst/TTS.

## 2. Tryby

- Doradca: odpowiada na podstawie lokalnej pomocy i dostępnych możliwości; nie zmienia danych.
- Przewodnik: pokazuje jeden kolejny krok, opcjonalnie wskazuje istniejącą kontrolkę po stabilnym identyfikatorze, reaguje na prawdziwe zmiany stanu. Jeżeli nie da się wykryć stanu, prosi użytkownika o potwierdzenie.
- Wykonawca: wywołuje wyłącznie akcje jawnie zarejestrowane przez aplikację, po sprawdzeniu warunków i uprawnień. Nieudokumentowane funkcje są niedostępne.
- Użytkownik może zmieniać tryb; przejście z doradcy/przewodnika do wykonania wymaga świadomej decyzji.

## 3. Kontrakt między platformami (wersja 1)

Poniższe obiekty definiują format wymiany danych; nie są jeszcze implementacją ani opublikowanym pakietem.

| Obiekt | Pola obowiązkowe |
|---|---|
| Capability | id, titleKey, descriptionKey, inputSchema, risk, supportedModes |
| Context | appId, platform, locale, revision, capabilities, state |
| Intent | requestId, actionId, parameters |
| Plan | planId, requestId, actionId, normalizedParameters, summary, risk, contextRevision, expiresAt |
| Result | requestId, status, messageKey, messageArgs |
| GuideStep | stepId, instructionKey, optionalControlId, completionCondition |

- Identyfikatory poleceń stabilne, niezależne od tłumaczenia, np. qr.generate, archive.test, discs.prepareBurn; nowe identyfikatory mają przestrzenie nazw aplikacji.
- Parametry według jawnego schematu: typy, limity, dozwolone wartości, brak nieznanych pól; zasoby plikowe przez uchwyty/wybór użytkownika, nie dowolne ścieżki podane przez model.
- Status wyniku: success, partial, cancelled, failed, unavailable, needsInput, needsConfirmation. Postęp jest oddzielnym zdarzeniem; sam start nie oznacza sukcesu.
- Kontekst zawiera tylko dane niezbędne do zadania. Nie zawiera kluczy API, haseł, całych dokumentów, schowka ani ukrytych danych systemowych.
- Rejestr możliwości pochodzi z kodu aplikacji i bieżącej platformy. Model nie może go rozszerzać.
- Błędy są kodami i tłumaczonymi komunikatami; szczegóły techniczne dostępne lokalnie po wyborze użytkownika.
- Wersjonowanie kontraktu: zmiany kompatybilne rozszerzają wersję 1; zmiany niekompatybilne wymagają nowej wersji. Biblioteki publikowane w konkretnych wersjach, nie pobierane jako zdalny wykonywalny kod podczas uruchamiania.

## 4. Ryzyko i potwierdzenia

| Poziom | Przykłady | Zasada |
|---|---|---|
| read | informacja o napędzie, pomoc | dozwolone w zakresie danych udostępnionych asystentowi |
| reversible | przygotowanie projektu, zmiana motywu | jawne polecenie wykonania, możliwość cofnięcia lub anulowania |
| consequential | zapis/nadpisanie, wysłanie, usunięcie, nagranie, instalacja, formatowanie, naprawa systemu | wyraźne potwierdzenie konkretnego planu w zaufanym UI aplikacji |

Klasyfikacja należy do kodu aplikacji, nie do modelu. Nieznana akcja lub parametr są odrzucane. Kontroler przed wykonaniem ponownie sprawdza uprawnienia, aktualny stan, parametry i ryzyko. Potwierdzenie jest jednorazowe, powiązane z konkretną wersją planu i wygasa przy zmianie danych, upływie czasu lub anulowaniu. Potwierdzenie nie może pochodzić z pliku, strony, modelu ani samej transkrypcji. Duplikaty żądania nie uruchamiają operacji ponownie. Operacje systemowe zachowują wszystkie oryginalne pytania i mechanizmy bezpieczeństwa; zakaz dowolnej powłoki, obchodzenia Play Protect i samodzielnego podnoszenia uprawnień.

## 5. Prywatność i ustawienia

- Widoczność panelu, aktywacja mikrofonu, odpowiedzi głosowe, wybrany głos, szybkość mówienia, język, preferencja offline, opcjonalny dostawca online. Domyślna obsługa lokalna, mikrofon nieaktywny, brak nasłuchu w tle.
- STT i TTS w trybie lokalnym nie mogą automatycznie przełączać się na usługę sieciową. Jeżeli nie można zagwarantować lokalności, pozostawić tekst i wyjaśnić ograniczenie.
- Nagrywanie wyłącznie od świadomej aktywacji; widoczna sygnalizacja, zatrzymanie, zakończenie przy zamknięciu panelu, odwołaniu zgody lub zawieszeniu aplikacji. Nie słuchać odpowiedzi TTS jako kolejnego polecenia.
- Online wyłącznie opt-in: podać dostawcę, jakie dane opuszczą urządzenie i potencjalne koszty, nie dołączać dokumentu/ekranu/audio domyślnie, wymagać osobnej zgody na przekazanie dodatkowych danych. Brak wspólnego klucza API w kodzie; klucze w pamięci sesji lub odpowiednim systemowym magazynie, bez zapisu w logach. HTTPS z wyjątkiem jawnie skonfigurowanego lokalnego loopback; nie obchodzić walidacji TLS.
- Historia domyślnie w pamięci sesji, możliwość wyczyszczenia. Diagnostyka nie zawiera treści poleceń i danych wrażliwych; eksport logu tylko świadomy.
- Zachować produkcyjny podpis, identyfikator pakietu i adresy aktualizacji. Nowe uprawnienia platformowe wprowadzać wyłącznie w uzasadnionym zakresie, ze zgodą użytkownika, i testować ich odmowę. Odizolowany wariant testowy ma własny identyfikator i podpis testowy.

## 6. Języki i technologie

Interfejs i lokalne komunikaty: en, pl, de, fr, es, it, pt, nl, cs, sk, uk, ru, tr, zh. Tłumaczenia kluczy, poleceń i synonimów osobno. Domyślnie język aplikacji, możliwość zmiany głosu; brak dostępnego głosu → tekst oraz komunikat, bez cichej zmiany języka. Matryca wsparcia STT/TTS per platforma i język musi wynikać z testów.

| Rodzina | Adapter docelowy |
|---|---|
| JavaScript/TypeScript (Web, Electron, WebView/Capacitor) | wspólne typy i rdzeń TS/JS; oddzielne mosty platformowe o wąskim API |
| C# (.NET, Windows, Android, inne) | wspólny kontrakt i biblioteka .NET, adapter istniejących usług |
| Kotlin/Java (Android) | kontrakt JSON i adapter uprawnień/mowy |
| C++ (System Repair) | kontrakt JSON i tylko jawne akcje diagnostyczne |

Kandydaci do późniejszego prototypu: lokalny silnik reguł, whisper.cpp do STT, systemowe TTS lub lokalny silnik TTS, opcjonalny model lokalny. Przed wyborem sprawdzić licencje kodu i wag, możliwość redystrybucji, rozmiar, bezpieczeństwo aktualizacji, dostęp do głosów, pomiary na słabszych urządzeniach i jakość polskiego. Nie narzucać serwera, konta ani płatnego API. Nie pobierać modeli bez decyzji użytkownika; weryfikować integralność i pochodzenie artefaktów.

## 7. Pilotaż i przykładowe scenariusze

Rekomendowany pierwszy pilotaż: QR-by-Paker, ponieważ repozytorium posiada shared/, desktop/, android/, web/ oraz tests/ i udokumentowane przetwarzanie lokalne. Zacząć od pomocy, przełączenia widoku generatora i przygotowania kodu tekstowego; zapis i udostępnienie tylko przez istniejące mechanizmy aplikacji. Nie dodawać uprawnienia INTERNET do Androida tylko na potrzeby asystenta.

Office-by-Paker ma już opcjonalnego asystenta z opt-in dostawcy i kontekstu dokumentu. Zachować te mechanizmy, ocenić kod osobno i dostosować do kontraktu bez regresji. Nie podwajać paneli.

Audio-Discs-by-Paker — kolejny scenariusz: „Chcę nagrać płytę CD”.
1. Wyjaśnij różnicę między Audio CD i płytą z danymi, zapytaj, jeśli niejednoznaczne.
2. Odczytaj rzeczywistą dostępność napędu i nośnika; jeżeli brak, poproś o włożenie płyty.
3. Pozwól wybrać pliki istniejącym selektorem; sprawdź format, pojemność i przygotuj projekt.
4. Pokaż podsumowanie: nośnik, dane, opcje (w tym ewentualne czyszczenie RW). Potwierdzenie użytkownika przed nagraniem.
5. Uruchom przez istniejący mechanizm nagrywania, śledź stan i zwróć wynik weryfikacji. W Android/Web bez obsługi napędu jasno pokaż ograniczenie platformy.

Paker: test integralności archiwum i przygotowanie rozpakowania; nadpisanie chronione.
Menedżer: wyszukanie dostępnego programu, pokazanie aktualizacji, przejście do zweryfikowanego instalatora; bez omijania zgód.
System Repair: początkowo tylko pomoc i diagnostyka bez modyfikacji systemu.

## 8. Kryteria akceptacji

- Test kontraktu: nieznana akcja, dodatkowe parametry, brak wymaganych parametrów, błędny typ, zmiana stanu, powtórzenie i anulowanie żądania.
- Test polityki: plan ryzykowny nie wykona się bez jednorazowego potwierdzenia; stary plan i zmiana parametrów unieważniają zgodę; tekst w dokumencie nie wywołuje akcji.
- Test offline: odłączona sieć, brak modelu, brak głosów, odmowa mikrofonu, brak urządzenia; tekst i dotychczasowa aplikacja działają.
- Test mowy: błędna i częściowa transkrypcja nie uruchamia ryzykownej akcji; anulowanie nagrywania; TTS nie wywołuje STT.
- Test UI: wszystkie 14 języków, 3 motywy, zmiana języka i motywu na żywo, mały ekran, klawiatura, dostępność.
- Testy regresji właściwej aplikacji; test instalacji i aktualizacji z poprzedniego wydania, podpis i zgodność pakietu.
- W pilotażu najpierw polecenia tekstowe, następnie mowa PL/EN na rzeczywistych urządzeniach, rozszerzenie języków, dopiero potem kolejne programy. Nie deklarować pełnej obsługi głosowej bez testów.

## 9. Kolejność prac

1. Przyjąć kontrakt i przykładowe scenariusze.
2. Stworzyć wersjonowany wspólny rdzeń lokalnych poleceń, typy/schematy, testy i wzorzec panelu.
3. Zintegrować QR w trybie testowym, bez nowego wydania produkcyjnego.
4. Dodać lokalne adaptery mowy i zebrać matrycę zgodności urządzeń.
5. Dostosować istniejące AI Office oraz scenariusz Audio i Płyty.
6. Migrować kolejne repozytoria po testach. Aktualizować centralną listę zgodności oddzielnie od wersji aplikacji.

## 10. Standard bezpiecznego pilotażu i odbioru

Każda integracja przechodzi ten sam proces, niezależnie od technologii aplikacji:

| Etap | Warunek przejścia |
|---|---|
| Inwentaryzacja | Sprawdzone istniejące ustawienia, języki, motywy, funkcje, wersje, identyfikatory, podpis i aktualizator. |
| Integracja tekstowa | Osobna gałąź i PR, adapter wyłącznie istniejących kontrolowanych funkcji, zachowany tryb ręczny. |
| Testy automatyczne | Regresja aplikacji, polityka uprawnień, kontrakt, interfejs, wszystkie tłumaczenia, brak niedozwolonego fallbacku online. |
| Pakiet testowy | Tam, gdzie wykonalne, odrębna nazwa i identyfikator, oddzielne dane i eksporty, podpis testowy, SHA-256, automatyczna kontrola uprawnień. Nie korzystać z kanału produkcyjnych aktualizacji. |
| Testy sprzętowe | Instalacja obok stabilnej wersji, mikrofon i TTS PL/EN, brak sieci, odmowa/odwołanie zgody, anulowanie, mały ekran i motywy. Udokumentować wynik i wersję systemu. |
| Odbiór produkcyjny | Wszystkie wymagane testy zakończone, brak regresji, zgodny podpis i identyfikator produkcyjny, aktualizacja z poprzedniego wydania, świadoma decyzja o wydaniu. |

Warianty testowe nie są aktualizacjami. Nie obchodzić zabezpieczeń instalacji. W przypadku braku obsługi mowy, modelu lub API na danej platformie tryb tekstowy pozostaje dostępny; nie deklarować funkcji, których nie potwierdzono.

## 11. Rejestr pierwszego pilotażu (19.12.2026)

- QR: [PR #3](https://github.com/jkusa87-art/QR-by-Paker/pull/3), commit `bc1d1f752e9f95695a6cb0b7be407a6e746e2598`. Lokalny interpreter reguł, nie model generatywny. Wspólny panel i tłumaczenia (14 języków), adapter QR, opcjonalne STT/TTS. Testy JS, Chromium i kompilacja Android zakończone pomyślnie: [przebieg CI](https://github.com/jkusa87-art/QR-by-Paker/actions/runs/50549877516). Zweryfikowany osobny debug APK z podpisem testowym i bez uprawnienia INTERNET. Rzeczywiste STT/TTS na Android/Windows i instalacja obok wydania pozostają do odbioru. Nie wydano produkcyjnej aktualizacji.
- Office: [PR #3](https://github.com/jkusa87-art/Office-by-Paker/pull/3), commit `6f1481d868b0f8b6dae0566cbc3adbc99cf9365c` (20.12.2026). Pierwszy etap adaptacji istniejącego panelu: mikrofon bez automatycznego wysyłania, lokalny STT/TTS, jawnie wybrane API transkrypcji (osobna zgoda sesji), zero automatycznego pobierania kodu, wybór kontekstu i historii per zapytanie. [CI](https://github.com/jkusa87-art/Office-by-Paker/actions/runs/50596984815): typecheck, 208 testów zaliczonych, 8 pominiętych, build OK. Odbiór sprzętowy, 14 języków panelu oraz wspólny kontrakt akcji nadal do wykonania. Bez wydania produkcyjnego.
- Audio i Płyty: [PR #1](https://github.com/jkusa87-art/Audio-Discs-by-Paker/pull/1), commit `fb8b3c041d232a9d224198be44978b2ef77795b5` (20.12.2026). Wspólny lokalny panel, rdzeń, STT/TTS; 14 języków. Przewodnik CD odczytuje aktualny stan napędu i nośnika oraz szacuje pojemność, bez zapisu, czyszczenia i formatowania. Tryb wykonawcy otwiera wyłącznie zakładkę nagrywania. [CI](https://github.com/jkusa87-art/Audio-Discs-by-Paker/actions/runs/50598042473): regresja 516 tekstów × 14 języków, testy logiki i Chromium z atrapą napędu OK. Rzeczywisty Windows, napęd optyczny i mikrofon wymagają odbioru; brak natywnego STT Android. Bez wydania.
- Paker (archiwizator Windows/.NET): [PR #16](https://github.com/jkusa87-art/Paker/pull/16), commit `6d9002475994d8fde913c4748547c648d952c666` (20.12.2026). `PakerCore/AssistantController.cs` i `AssistantWords.cs` stanowią bazę tekstowego rdzenia .NET (zależność od listy języków L; polecenia bez parametrów, nie pełna implementacja kontraktu JSON). `ArchiveAssistant.cs` adapter archiwizatora, natywny panel Windows: 14 języków, pomoc, otwarcie, test, przygotowanie rozpakowania; operacje przekazane istniejącemu UI. Jednorazowe potwierdzenie, rewizja i TTL. [CI](https://github.com/jkusa87-art/Paker/actions/runs/50598372279): testy asystenta i bezpieczeństwa rozpakowania na Windows i Linux, build Windows i PakerShell OK. Bez mowy, testu interfejsu na urządzeniu, Android/iOS i wydania produkcyjnego.
- Menedżer Paker (Windows/.NET): [PR #6](https://github.com/jkusa87-art/Paker-Menedzer/pull/6), commit `b81595f3a71b7c22a15b40c37fed4a8da115a597` (20.12.2026). Adaptacja kontrolera .NET ze wspólną listą języków; 14 języków, lokalna pomoc, wyszukiwanie i znane aktualizacje z kopii stanu katalogu. Wszystkie trzy tryby wyłącznie do odczytu. Brak wywołań instalatora, aktualizatora, sieci, uruchamiania programów i zmian podpisu. [CI](https://github.com/jkusa87-art/Paker-Menedzer/actions/runs/50599650208): 354 kontrole asystenta zaliczone, regresja integralności i kompilacja Windows OK. Android asystenta poza zakresem z powodu niezależnego PR #5 bezpieczeństwa. Odbiór UI Windows, mowa, model i wydanie produkcyjne pozostają poza tym pilotażem.
- System Repair (Windows/WinRE C++): [PR #3](https://github.com/jkusa87-art/System-Repair-by-Paker/pull/3), commit `ea364034ac284292b9896040a87c79dce7c07866` (20.12.2026). Lokalny doradca tekstowy nad skończonym wynikiem istniejącej diagnozy, priorytet błędów i ostrzeżeń, oryginalne zalecenia, limit 30 pozycji, oznaczenie demo i braku danych. Nie uruchamia skanów ani napraw, nie zapisuje raportów i nie komunikuje się z zewnętrznymi usługami. Nowe teksty mają 14 języków; istniejący wybór języka systemowego i natywne kolory bez ręcznego przełącznika. Test C++ lokalny oraz [CI](https://github.com/jkusa87-art/System-Repair-by-Paker/actions/runs/50601011150) kompilacja Windows i instalatora OK; regresja Windows na obrazie WIM i dysku wirtualnym OK; zadanie publikacji pominięte. WinRE, mowa, model i odbiór interfejsu niepotwierdzone. Nie wydano aktualizacji.
- Cleaner Pro (Windows/Electron): [PR #2](https://github.com/jkusa87-art/Cleaner-Pro-by-Paker/pull/2), commit `9f80137941566955c269806c727d5d4498eab387` (20.12.2026). Osobny lokalny doradca tekstowy z 14 językami, istniejącym motywem i odczytowym skanem 21 stałych kategorii. Zasady: zachowaj dane osobiste, diagnostyczne i Office; przy ryzykownych kategoriach ręczne sprawdzenie; cache tylko do rozważenia po zamknięciu aplikacji. Brak automatycznego czyszczenia, zmiany zaznaczeń, przesyłania ścieżek, wywołań modelu i mowy. Skan nie jest antywirusowy; same rozmiary nie są sygnałem zagrożenia ani awarii. Lokalnie 36 testów OK, jeden Windows pominięty; test CRLF poprawiony po pierwszym niepowodzeniu. [CI](https://github.com/jkusa87-art/Cleaner-Pro-by-Paker/actions/runs/50601846073): testy Windows, build programu, instalator i suma kontrolna OK; zadanie publikacji pominięte. Odbiór UI i realnego skanowania na urządzeniu, faktyczna współpraca z Security/System Repair oraz wydanie pozostają otwarte.
- AI Security (desktop Python/Tk): prywatny pakiet źródłowy 0.2.1-alpha (20.12.2026), bez repozytorium i publicznego wydania. Lokalny doradca tekstowy nad rzeczywistymi statusami skanera; 14 nowych zestawów językowych, istniejące motywy. Wyniki AI Lab są niezależne od werdyktu, model syntetyczny niewalidowany dla malware. 71/71 testów Python na Linux, compileall OK; 18/18 kanonicznych wektorów JSON zgodnych z centralnym JS/Python. Walidator podglądu nie jest transportem, nie uwierzytelnia aplikacji, nie uruchamia skanu, nie przekazuje ścieżek i nie nadaje uprawnień. Python celowo ostrzej odrzuca zduplikowane klucze i niekanoniczne typy liczb. Android bez zmian (źródła 0.2.0-alpha), GUI/ClamAV/Windows/Android build, mowa, broker, instalacja oraz walidacja wykrywania pozostają do wykonania. Nie rejestrować w katalogu produkcyjnym.
- Kolejne aplikacje: rozszerzać rejestr na podstawie rzeczywistych testów; nie kopiować statusu QR na inne platformy.

Źródła projektu: [QR](https://github.com/jkusa87-art/QR-by-Paker), [Office](https://github.com/jkusa87-art/Office-by-Paker), [Audio i Płyty](https://github.com/jkusa87-art/Audio-Discs-by-Paker), [Paker](https://github.com/jkusa87-art/Paker), [Menedżer](https://github.com/jkusa87-art/Paker-Menedzer), [System Repair](https://github.com/jkusa87-art/System-Repair-by-Paker).


## 12. Współpraca aplikacji Paker AI — projekt v1 (20.12.2026)

Wspólny asystent ma korzystać z rzeczywistych wyników wyspecjalizowanych silników: Cleaner (skan i klasyfikacja zbędnych plików), Security (sygnały bezpieczeństwa), System Repair (diagnostyka Windows), Menedżer (katalog i aktualizacje), Office i pozostałe domeny. AI może wyjaśnić obserwację, oszacować priorytet i przygotować kontrolowane działanie; nie może wymyślać wyników ani zastępować skanera. Klasyfikator/model musi mieć udokumentowaną wersję, progi, testy jakości, oznaczenie niepewności i tryb bez modelu. Brak wyniku nie oznacza stanu bezpiecznego.

- Pierwsze trasy: Cleaner → Security (podejrzany plik), Cleaner → System Repair (problem systemowy), Security → System Repair, System Repair → Security. Domyślnie lokalnie i tylko na żądanie użytkownika; oddzielna zgoda do przyjęcia danych, oddzielna do działania odbiorcy.
- Zamknięty kontrakt danych `assistant-core/handoff.mjs`, opis [HANDOFF.md](assistant-core/HANDOFF.md), 25 testów Node zaliczonych (w tym odrzucanie nieznanych pól, ścieżek, komend, niezatwierdzonej mutacji, powtórzeń, przedawnienia, cofnięcia zegara i przepełnienia pamięci sesji). Nie ma transportu ani uwierzytelniania aplikacji; nie jest to gotowe połączenie. Następny etap: broker lokalny z uwierzytelnionym nadawcą, natywnym podglądem zgody, kluczami sesji i testami między aplikacjami. Nie używać URI z arbitralnymi parametrami do poleceń wykonawczych.
- Cleaner i Security: pilotaż asystenta najpierw nad rzeczywistymi odczytami, bez automatycznego usuwania plików lub kwarantanny. Modele generatywne i klasyfikacja ML to późniejsze oddzielne zadania, nie deklarować ich na podstawie samych reguł.

## 13. Lokalny broker podglądu — pierwszy etap transportu (20.12.2026)

[PIPE_BROKER.md](assistant-core/PIPE_BROKER.md), `pipe-broker.mjs`, `pipe-peer.mjs` oraz referencyjne procesy Node/Python. Zaufany host generuje identyfikator m.in. dla zatwierdzanej obserwacji Cleaner → Security, utrzymuje niezmienny podgląd, ogranicza czas, odrzuca powtórzenia i nie uruchamia odbiorcy przed akceptacją. Wysyłka wyłącznie zamkniętego kontraktu v1 przez prywatny stdin/stdout uruchomionego procesu, bez komend, plików, ścieżek, uprawnień, portu sieciowego i automatycznych napraw. Potwierdzenie to odebranie podglądu, nie wynik skanowania. Lokalnie 60/60 testów modułów; [CI Windows/Linux](https://github.com/jkusa87-art/jkusa87-art.github.io/actions/runs/50603583107): 60/60 na każdej platformie, weryfikacja katalogu również OK.

Nie jest to uwierzytelnianie podpisanej instalacji, gotowy broker dla niezależnych aplikacji ani natywna zgoda (w testach symulowana). Kolejny etap: zaufany adapter identyfikacji binariów, odporny na podmianę, natywny ekran podglądu zgody, rzeczywiste sygnały aplikacji i testy integracji na urządzeniach. Zachować brak automatycznych akcji i ograniczenia danych. Android wymaga oddzielnego adaptera uprawnień. Dopuszczalny jest tylko jawny wybór współpracy przez użytkownika, nie domyślny monitoring lub wymuszone uprawnienia.

## 14. Menedżer — status Paker Connect i dowód integralności (20.12.2026)

[PR Menedżera #6](https://github.com/jkusa87-art/Paker-Menedzer/pull/6), commit `c88761edae4c8735badf2a9ec1b604a65f8e4ee5`. Asystent Windows pokazuje pozycje Cleaner Pro, System Repair i AI Security w ostatnim stanie katalogu, wykrytą wersję lub brak danych. Nowe teksty w 14 językach. Katalog, również z polem zainstalowanej wersji, NIE dowodzi tożsamości aplikacji; połączenie nadal wyłączone. Brak danych, duplikaty identyfikatorów i brak pozycji nie oznaczają braku instalacji.

Eksperymentalny `Shared/ConnectManifest.cs` sprawdza dowód nad dokładnymi bajtami manifestu JSON (RSA-PSS/SHA-256, publiczny klucz dostarczany przez zaufany host), dopuszczone ID, wersję X.Y.Z, Windows, protokół 1, czas ważności (maks. 30 dni), rozmiar i SHA-256 strumienia pliku (maks. 512 MiB). Odrzuca nieznane lub powtórzone pola, zmienione metadane, obcy klucz i podmienione bajty. Testy używają wyłącznie chwilowego klucza syntetycznego. Brak produkcyjnego klucza, łańcucha zaufanej dystrybucji i dowodu tożsamości działającego procesu; weryfikator nie otwiera plików, nie uruchamia programów, nie jest podłączony do instalatora ani do brokera. Wymagana późniejsza integracja zabezpieczająca przed podmianą po weryfikacji, cofnięciem wersji, odwołaniem klucza i fałszywym procesem.

CI [50604334040](https://github.com/jkusa87-art/Paker-Menedzer/actions/runs/50604334040) dla tego commitu: 215 kontroli integralności, 411 kontroli asystenta katalogu, 26 kontroli manifestu z kluczem testowym zaliczone; kompilacja Windows OK (0 błędów, 1 ostrzeżenie CS8604 w MainForm.cs). Kontrolna kompilacja Android zakończyła się sukcesem (bez klucza produkcyjnego). Android, instalator, aktualizacje, podpisy produkcyjne, PR #5 i wydania poza zakresem. Kolejne kroki: natywna zgoda dla rzeczywistych sygnałów, adapter zaufania i testy między aplikacjami, dopiero potem decyzja o wydaniu.

## 15. Pierwsza obserwacja rzeczywistego rodzaju i odbiornik C++ (20.12.2026)

- Cleaner [PR #2](https://github.com/jkusa87-art/Cleaner-Pro-by-Paker/pull/2), commit `e1f478dff99462128239a3f4741245d825bf4e05`: odczyt wolnego miejsca na zweryfikowanym woluminie Windows przez statfs. Próg produktowy najwyżej 5 GiB **lub** 5%; nie jest to potwierdzenie awarii ani infekcji. Nieznane dane nie są wynikiem pozytywnym. Kandydat Cleaner → System Repair to pojedyncza obserwacja system-issue, data pomiaru, stan observed, bez ścieżki, rozmiaru, nazwy komputera i dowolnych tekstów. Lokalny status w 14 językach, kandydat pozostaje w procesie głównym do końca odczytu, brak wysyłki. Lokalnie 41 zaliczonych, 1 pominięty Windows; [CI](https://github.com/jkusa87-art/Cleaner-Pro-by-Paker/actions/runs/50604760123) testy i build programu OK, instalator w toku przy zapisie.
- System Repair [PR #3](https://github.com/jkusa87-art/System-Repair-by-Paker/pull/3), commit `dfe4ca89aa72d423544adbe95ee8c691d592f340`: testowy odbiornik C++ kanonicznego kontraktu v1 dla tej trasy, tylko count=1 oraz observed, wiek poniżej 120 s. Ścisłe odrzucanie dodatkowych i powtórzonych pól oraz innych formatów. 27 kontroli lokalnych OK, kompilacja testów z -Werror OK. Odbiornik nie jest linkowany do EXE, nie jest instalowany i nie ma dostępu do napraw. [CI](https://github.com/jkusa87-art/System-Repair-by-Paker/actions/runs/50604900561) uruchomione; wynik do odczytu po zakończeniu.
- `assistant-core/verify-cleaner-repair.mjs`: lokalny test na rzeczywistym module klasyfikacji źródłowej, centralnym brokerze oraz skompilowanym testowym odbiorniku C++. Zaliczone: prywatny potok, brak uruchomienia przed akceptacją, anulowanie, prawidłowe ACK, odrzucenie ponowienia, przedawnienia, innej liczby obserwacji, brak kandydata przy normalnym lub nieznanym odczycie. Pomiar syntetyczny, consent symulowany, bez podpisanej instalacji i rzeczywistego Windows UI. Uruchomienie dla dewelopera opisane w `CONNECT_INTEGRATION.md`.
- Brak podstaw do generowania sygnału podejrzenia malware z liczby plików Cleanera lub błędów rozruchu System Repair. Takie połączenia wymagają wiarygodnego czujnika i odrębnego projektu. Nie wprowadzono automatycznych napraw ani czyszczenia.

Weryfikacja centralna [CI 50605086445](https://github.com/jkusa87-art/jkusa87-art.github.io/actions/runs/50605086445): Windows i Linux – testy centralne OK; oddzielne zadanie cross-app-preview na Linux (checkout dwóch przypiętych commitów i kompilacja C++ z -Werror) OK. Pierwsze CI System Repair zakończyło się błędem uprawnień skryptu build.sh (exit 126, bez rozpoczęcia kompilacji); tryb wykonywalny przywrócono w commicie `66eca2943c999a3b72c9f4207be17b6ee081298d`, bez zmian w kodzie odbiornika przypiętym do testu centralnego. [Ponowione CI](https://github.com/jkusa87-art/System-Repair-by-Paker/actions/runs/50605130834) w toku. Nie publikować aktualizacji na podstawie samych testów potoku.

## 16. Wspólny adapter mowy 0.1.1 (20.12.2026)
Kod wydzielony z pilotażu QR, nie nowa konkurencyjna implementacja. `assistant-core/assistant-speech.cjs` rozpoznaje wyłącznie lokalnie (SpeechRecognition.processLocally=true i available lub zaufany most natywny), odczytuje wyłącznie lokalny głos. 14 znaczników języków bez deklaracji dostępności pakietów. Brak automatycznego pobrania pakietów, przełączenia języka lub sieci. Dodatkowe kontrole: odrzucenie nadmiernie długiej transkrypcji (bez obcięcia do innego polecenia), ponowne sprawdzenie trybu offline po odczycie dostępności, anulowanie nawet podczas zmiany stanu. 18/18 testów z atrapami lokalnie; wymagany odbiór urządzeń. Bezpośrednie uruchamianie działań przez transkrypcję niedozwolone; odczyt tekstu nie jest wynikiem wykonania. Pierwsze wdrożenia: QR (STT/TTS), Cleaner (TTS, dopóki brak potwierdzonego STT i obsługi uprawnień Electron).

- Centralny adapter: commit `18cc9a44d1293582798e12573bbccf2dd547acf3`, [CI 50606052234](https://github.com/jkusa87-art/jkusa87-art.github.io/actions/runs/50606052234): Windows/Linux oraz cross-app-preview OK.
- QR [PR #3](https://github.com/jkusa87-art/QR-by-Paker/pull/3), commit `32868f22a31ac7e4fe6cb9939bf483348ddf0368`: cztery identyczne kopie wspólnego skryptu, Kotlin odrzuca zbyt długą transkrypcję zamiast ją obcinać. [CI 50606070674](https://github.com/jkusa87-art/QR-by-Paker/actions/runs/50606070674): testy JS, regresja QR, Chromium, kompilacja i kontrola izolowanego APK debug oraz podpis debug OK; artefakt testowy, brak publikacji produkcyjnej. Realny mikrofon/TTS nadal do odbioru ręcznego.
- Cleaner [PR #2](https://github.com/jkusa87-art/Cleaner-Pro-by-Paker/pull/2), commit `4cabec2a4a1429d0a81dd86906bf5bb1db6402b2`: ręczny odczyt instrukcji, dobrowolne automatyczne odczytanie wyłącznie określonego statusu po analizie, stop i zatrzymanie po zmianie widoku lub utracie fokusu. Nie odczytuje ścieżek czy danych osobowych; nie dodano mikrofonu ani uprawnień, dostępność lokalnego TTS Electron 33/Windows niepotwierdzona na sprzęcie. Lokalnie 63/64 zaliczone (1 test Windows pominięty), składnia JS OK. [CI 50606210981](https://github.com/jkusa87-art/Cleaner-Pro-by-Paker/actions/runs/50606210981) rozpoczęte. Nowe zadanie shared-speech-copies porównuje skrypty bajt w bajt z przypiętych commitów. Bez zmian instalatorów i wydań.
- Wcześniejsza ponowna kompilacja System Repair [50605130834](https://github.com/jkusa87-art/System-Repair-by-Paker/actions/runs/50605130834): build i regresja Windows OK, krok wydania pominięty.
