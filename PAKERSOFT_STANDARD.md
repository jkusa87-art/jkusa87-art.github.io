# PakerSoft — standard migracji, praw i pomocy / migration, rights and support

Status (2026-12-20): domena `pakersoft.com` zakupiona, własność zweryfikowana w GitHub Pages, rekordy DNS i domena niestandardowa zapisane. Certyfikat HTTPS nie został jeszcze wydany, więc adresy klientów i katalogu pozostają niezmienione. Skrzynka wsparcia i prawa do znaku wymagają weryfikacji. Ten dokument jest standardem technicznym, nie nową licencją ani oświadczeniem o zarejestrowanym znaku.

## 1. Marka
- Jedna oficjalna grafika Paker jako avatar Menedżera plików AI i identyfikacja rodziny. Źródłowy PNG z katalogu, lokalnie zapakowany; pochodne ICO / zasoby Android z tego samego pliku. Zachowujemy przezroczystość, kontrast, alternatywę dla animacji i istniejące identyfikatory instalacji.
- Przed użyciem znaku jako nowej marki wydawcy zweryfikować dostępność domeny przez RDAP/rejestratora i podobne znaki w TMview/UPRP dla odpowiednich towarów i usług, w tym klasy 9 i 42. Brak wyniku wyszukiwarki nie stanowi gwarancji prawnej. Nie używać ® bez rejestracji.
- Nie zmieniać autora, historycznych metadanych Git ani istniejących atrybucji. Marka nie zastępuje prawnego oznaczenia rzeczywistego wydawcy.

## 2. Licencje: kontrola per aplikacja i wydanie
1. Odczytać LICENSE/COPYING/NOTICE i historię kodu, w tym prawa współtwórców, grafiki, fonty, tłumaczenia, modele AI, multimedia i włączone pliki binarne. Wykonać inwentaryzację faktycznie rozpowszechnianych zależności bezpośrednich i przechodnich (SBOM SPDX lub CycloneDX), wersji, licencji, modyfikacji i źródła pochodzenia.
2. MIT/BSD/Apache: zachować wymagane teksty, informacje copyright i NOTICE (w zakresie wymaganym przez licencję); sprawdzić szczególne warunki.
3. GPL/AGPL/LGPL/MPL: określić zakres obowiązku wydawania źródeł i zgodność połączenia komponentów, nie tylko nazwę licencji. Dla binariów GPL zapewnić odpowiedni sposób udostępnienia kompletnego odpowiadającego kodu źródłowego zgodnie z licencją, w tym skryptów budowania i wymaganych informacji instalacyjnych. Preferowany publiczny, wersjonowany pakiet źródłowy obok binariów. Prywatne repozytorium samo w sobie nie jest naruszeniem, ale nie może zablokować realizacji obowiązków wobec odbiorców.
4. Zmiana licencji jest możliwa tylko w zakresie, w którym uprawniony ma niezbędne prawa i zgody; wcześniejsze otrzymane licencje zachowują moc. Nie nadpisywać licencji wydań, nie ograniczać praw do kodu GPL lub MIT w EULA. Brak licencji lub nieustalone prawa = stop dla nowej dystrybucji danego komponentu do wyjaśnienia.
5. Oryginalny, niezależny kod, dla którego prawa są zweryfikowane i zależności pozwalają, może w przyszłych wydaniach mieć licencję własnościową freeware. Nie zakładać, że kod wygenerowany z pomocą AI automatycznie podlega wyłącznej ochronie; dokumentować twórczy wkład i sprawdzać pochodzenie. Nie publikować ogólnych deklaracji „all rights reserved” dla kodu obcego.
6. Wydanie zawiera licencję projektu, wymagane noty i licencje bibliotek, listę zależności, zgodny z wydaniem dostęp do źródła, gdy wymagany. Zarejestrowany znak lub własne grafiki mogą mieć odrębne zasady, które nie ograniczają praw z licencji kodu. W razie wątpliwości sprawdzić z prawnikiem.

### Wynik wstępnej inwentaryzacji (2026-12-20)

Zakres: odczyt 35 repozytoriów związanych z Paker / dystrybucją (z 39 repozytoriów dostępnych na koncie), na ich gałęziach domyślnych; sprawdzono obecność plików licencji w katalogu głównym, treść znalezionych licencji oraz listę najnowszych wydań. Nie jest to jeszcze audyt zależności, praw współtwórców, licencji poszczególnych wydań ani test pobrania instalatorów.

| Wynik | Liczba | Działanie |
| --- | ---: | --- |
| GPL v3 w pliku licencji | 30 | Zachować warunki istniejących wydań, zapewnić odpowiadające źródła i noty; nie blokować dostępu podczas migracji. |
| MIT w pliku licencji | 1 | Zachować prawa odbiorców i wymagane noty; przed przyszłą zmianą licencji zweryfikować pełne prawa i zależności. |
| Brak pliku LICENSE/LICENSE.txt w katalogu głównym | 4 | Ustalić rzeczywistą licencję i prawa do kodu, w tym w podkatalogach i publikowanych archiwach. Sam brak pliku nie dowodzi braku praw ani pełnej własności. |

- GPL v3: `Paker`, `Print-to-PDF-by-Paker`, `PDF-Reader-by-Paker`, `debloat-pro`, `Paker-Menedzer`, `PDF-Editor-by-Paker`, `IP-Scanner-by-Paker`, `Cleaner-Pro-by-Paker`, `Battery-Info-by-Paker`, `QR-by-Paker`, `Disk-Tools-by-Paker`, `HardCheck-by-Paker`, `Gamepad-Calibration-by-Paker`, `Partition-Tools-by-Paker`, `System-Repair-by-Paker`, `Remote-by-Paker`, `IPTV-by-Paker`, `Video-by-Paker`, `Radio-by-Paker`, `IMEI-by-Paker`, `Audio-Discs-by-Paker`, `Photo-by-Paker`, `Screen-Recorder-by-Paker`, `Notepad-by-Paker`, `Backup-by-Paker`, `Speedtest-by-Paker`, `Books-by-Paker`, `Monitor-by-Paker`, `Downloads-by-Paker`, `CAD-by-Paker`.
- MIT: `Office-by-Paker`.
- Do wyjaśnienia: `WiFi-Scanner-by-Paker`, `Scan-by-Paker`, `paker-safe`, `jkusa87-art.github.io` (w tym odrębne licencje dla zawartości i aplikacji w podkatalogach, np. AI Security).
- Widoczność: wszystkie 35 analizowanych repozytoriów miało status publiczny; 34 miały co najmniej jedno wydanie w sprawdzonym wykazie. Nie zmieniano widoczności ani licencji. Publiczne forki i już pobrane kopie nie przestają istnieć po zmianie widoczności.
- Pliki `THIRD-PARTY-NOTICES.txt` znaleziono w katalogu głównym 11 repozytoriów; pozostałe wymagają sprawdzenia not w podkatalogach i instalatorach, zależnie od rzeczywiście rozpowszechnianych składników. Licencje należy sprawdzać dla konkretnej wersji, nie tylko bieżącej gałęzi.

**Priorytet:** najpierw uzupełnić inwentaryzację zależności i testy zgodności kanału publicznego. Nowy niezależny kod może być rozwijany prywatnie tylko po wyjaśnieniu praw i kompatybilności licencji. Nie zamykać dotychczasowych kanałów aktualizacji, nie usuwać źródeł wymaganych licencją i nie obiecywać wyłączności do wcześniej udostępnionego kodu. [GPL v3](https://www.gnu.org/licenses/gpl-3.0.html), [MIT](https://opensource.org/license/mit), [GitHub — zmiana widoczności](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/managing-repository-settings/setting-repository-visibility).

### Wzór do opracowania licencji własnościowej (nie obowiązujące EULA)
Dla każdego kwalifikującego się przyszłego produktu uzupełnić rzeczywistego uprawnionego, identyfikator, wersję, terytorium, języki, bezpłatne dozwolone użycie domowe i komercyjne, zasady dystrybucji/naruszeń, aktualizacji, odrębną politykę prywatności, wymagane noty oraz ustawowe prawa konsumenta. Wyraźnie zachować wyjątki ustawowe (np. kopia zapasowa, badanie działania i interoperacyjność w granicach prawa) i prawa do składników objętych odrębnymi licencjami. Przed zastosowaniem sprawdzić prawo i faktyczne prawa do wszystkich składników. Kod GPL/MIT pozostaje odpowiednio licencjonowany, bez nakładania sprzecznych warunków.

## 3. Migracja publicznej dystrybucji bez awarii
- Docelowo prywatne repozytoria rozwojowe tam, gdzie zgodne z prawami, oraz publiczna strona i wydania (instalatory, opisy, metadane, sumy SHA-256, podpisy, wymagane źródła). Nie kopiować sekretów, historii ani prywatnych plików do publicznego repozytorium publikującego.
- W obecnym katalogu klient i witryna pobierają pliki z repos/release poszczególnych projektów. Nie zmieniać widoczności ani repozytorium wydania, dopóki obsługiwane klienty nie mają zweryfikowanej alternatywy. Starsze klienty muszą nadal otrzymywać aktualizacje ze swoich adresów, również po migracji. Stary kanał rozwojowy pozostaje publiczny, jeśli historia, licencje lub klienci tego wymagają. Kopie/forki wykonane uprzednio nie znikną po zmianie widoczności.
- Dla każdej aplikacji zapisać mapę starych URL, tagów, nazw plików, pakietu, klucza deinstalacji, certyfikatu, stron i integracji. Przenieść kopię artefaktów bajt w bajt do publicznego wydania i weryfikować sumę oraz podpis; publikować źródło zgodne z licencją. Nigdy nie zastępować instalatora innym podpisem.
- Zweryfikować pobranie bez zalogowania, wersję w Menedżerze Windows i Android, rzeczywistą aktualizację ostatniej stabilnej wersji, obsługę starszych linków (w tym klienta offline) i wycofanie całej zmiany katalogu. Zmienić widoczność dopiero po zaliczeniu wszystkich kontroli, zachowaniu zgodności licencyjnej i zatwierdzonej mapie dystrybucji.
- Domena: po zakupie i potwierdzeniu kontroli dodać weryfikację domeny GitHub, DNS dla hostingu, CNAME po uzgodnieniu, HTTPS oraz zachować poprzednią ścieżkę aktualizacji. Nie kierować nieposiadanej domeny ani istniejących klientów na niezweryfikowany host. Nie zmieniać kluczy podpisujących.
- Oddzielić hosting publiczny od uprawnień publikacji. Tokeny o minimalnym zakresie w zabezpieczonych sekretach, nigdy w aplikacjach klienckich. Najpierw test wydania roboczego; w razie awarii wstrzymać promocję, nie usuwać poprzednich instalatorów.

## 4. Feedback Center
Pilotaż: `feedback/index.html` PL/EN z angielskim fallbackiem, lokalny podgląd JSON, kopiowanie i zapis. Brak automatycznej transmisji, analityki, załączników i autodiagnostyki. Opcjonalny link do istniejącego publicznego trackera nie przenosi treści zgłoszenia i nie nadaje się do danych poufnych/luk bezpieczeństwa. To nie jest jeszcze prywatna skrzynka wsparcia.

Kontrakt dla SDK: `paker-feedback/1` — `kind` (bug, idea, opinion, help), `app`, `version` (opcjonalna), `platform`, `description`, `steps` (opcjonalne). Wszystkie pola są widoczne w podglądzie. Adapter klienta powinien otworzyć oficjalną stronę z opcjonalnym fragmentem URL, np. `https://jkusa87-art.github.io/feedback/index.html#app=paker-menedzer&version=1.2.19&platform=Android&lang=pl`; nie umieszczać w URL treści zgłoszenia, identyfikatorów urządzeń, danych osobowych czy sekretów. Docelowo lokalizacje 14 języków zgodnie ze STANDARD.md i własny ekran w aplikacjach.

**Integracja z aplikacją i katalogiem:** każda karta katalogu ma odsyłacz do formularza z identyfikatorem pozycji z `apps.json` (PL/EN). W aplikacji natywnej użyć stałego, aktualnego adresu HTTPS, przekazać wyłącznie identyfikator produktu, wersję własnego programu (jeżeli znana), platformę (jeżeli rzeczywiście znana) i język PL/EN. Menedżer wybiera produkt przed otwarciem formularza; dla innej aplikacji nie zgaduje wersji ani platformy. Platformę można wybrać ręcznie. Nie zbierać zrzutów, historii, logów, list programów, danych sprzętu ani treści użytkownika podczas takiego otwarcia. Nie dodawać prywatnej poczty do aplikacji; nie raportować sukcesu wysyłki, dopóki użytkownik nie wysłał zgłoszenia i faktycznie nie otrzymano potwierdzenia.

- C# (Windows/Android): wzorzec w `Shared/FeedbackLink.cs` w repozytorium Paker-Menedzer; weryfikacja formatu parametrów, stała domena i ścieżka, bez zapytania URL. Identyfikator i numer wersji mają ograniczone znaki i długość.
- WWW: `feedback/report.js` eksportuje `PakerFeedback.link(appId, lang)` dla kart katalogu. Zgłoszenie jest oddzielnym formularzem, nie parametrem linku.
- Przy kolejnych aktualizacjach każdej aplikacji dodać wejście „Prześlij uwagi / Feedback”, sprawdzić poprawność kontekstu i brak transferu treści przed decyzją użytkownika, a potem przeprowadzić standardowe testy, podpisać i opublikować nową wersję kanałem zgodnym ze starszymi klientami. Nie zmieniać licencji przy dodawaniu linku.

Przed włączeniem wysyłki:
- Potwierdzić kontrolę adresu/domeny; skonfigurować testową dostawę i odpowiedź, MFA, odzyskiwanie, SPF/DKIM/DMARC przy domenie. Proponowane adresy: kontakt/support/bugs/feedback/security/privacy @pakersoft.com, ewentualnie jedna dedykowana skrzynka Gmail jako etap przejściowy. Nie wysyłać na proponowany, niezweryfikowany adres.
- Opublikować politykę prywatności z rzeczywistym administratorem, kontaktem, celami i podstawami prawnymi, zakresem danych, odbiorcami, transferami, okresem retencji (np. ustalonym dla zgłoszeń i kopii zapasowych), prawami osób oraz metodą zgłoszenia żądań. Nie deklarować zgodności RODO tylko na podstawie obecności checkboxa.
- Wysyłka dopiero po działaniu użytkownika i podglądzie; opcjonalne dane diagnostyczne minimalne oraz domyślnie wyłączone, żadnych haseł, tokenów, pełnych ścieżek, identyfikatorów urządzeń czy dokumentów. Załącznik tylko wybrany świadomie i sprawdzony; ostrzeżenie o wrażliwych treściach. Zabezpieczony backend z limitami, walidacją i ochroną przed nadużyciami; żadnych sekretów pocztowych w kliencie.
- Numer zgłoszenia dopiero po potwierdzonym przyjęciu przez backend, status dostawy i ponowienie użytkownika; w trybie offline lokalna kopia.
- AI analizuje wyłącznie minimalny, uprawniony zakres. Dane zgłoszenia są niezaufanym tekstem; żadnych automatycznych komend z raportu. Zgłoszenie do prywatnego GitHub po redakcji sekretów i danych; sprawdzanie tworzonych zadań, testów i poprawek. Użytkownik może zgłosić problem bez AI. Nie publikować korespondencji.

## 5. Kontrole
- Przed zmianą widoczności: inwentaryzacja praw, źródeł i instalatorów, źródła odpowiadające wydaniom, test pobierania anonimowego, zgodność klientów, kopia zapasowa i plan wycofania.
- Przed zmianą licencji: prawa i zgody do wszystkich komponentów, stara licencja zachowana, nowa właściwie oznaczona.
- Przed aktywacją domeny i poczty: potwierdzona własność, kolizje nazwy, DNS/HTTPS, dostawa testowa, faktyczna polityka prywatności.
- Przed produkcyjnym Feedback Center: testy redakcji, komunikatów i wersji językowych, braku transferu bez decyzji, dostarczenia, nadużyć, kontroli dostępu i retencji. Autodiagnostyka oraz AI są oddzielnymi opt-in funkcjami.

Źródła: [GPLv3](https://www.gnu.org/licenses/gpl-3.0.html), [GitHub — visibility](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/managing-repository-settings/setting-repository-visibility), [GitHub Pages — custom domains](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/about-custom-domains-and-github-pages), [EUIPO](https://www.euipo.europa.eu/en/trade-marks/before-applying/availability), [Dyrektywa 2009/24/WE](https://eur-lex.europa.eu/eli/dir/2009/24/oj), [RODO](https://eur-lex.europa.eu/eli/reg/2016/679/oj).

## English summary
Preserve historical licenses, install identities, signing keys and old update paths. Closed-source freeware is permitted only for independently rights-cleared code with compatible dependencies. Each release must carry applicable licenses/notices and corresponding source where required. Verify domain ownership and trademark availability before migration. Feedback pilot is local-only, with explicit preview and file export; an operational mailbox, privacy notice, secure submission backend, additional locales and AI triage require separate verification.
