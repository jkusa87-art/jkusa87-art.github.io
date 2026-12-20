# Ochrona AI by Paker – test na urządzeniach właściciela

**0.20.0-beta.1 — nie jest to stabilny antywirus.** Nie wyłączaj ani nie obchodź Defendera, SmartScreen, Play Protect lub innych zabezpieczeń. W razie ostrzeżenia zatrzymaj test i zapisz dokładny tekst ostrzeżenia. Nie testuj na rzeczywistych danych osobowych, hasłach, SMS-ach, rozmowach, dokumentach klientów lub prawdziwym malware.

## Etap A – wykonany: Windows 11, uruchomienie ze źródeł (pierwotna procedura)

To alternatywa dla niepodpisanego instalatora EXE (nie jest to test instalatora). Wymagany jest oficjalny Python 3.11+ z Tcl/Tk, już zainstalowany lub pobrany z python.org. Nie uruchamiaj niezweryfikowanego EXE ani nie zmieniaj zasad bezpieczeństwa.

1. Na Windowsie otwórz PowerShell i sprawdź `py -3 --version`; następnie `py -3 -m tkinter` (pojawi się okno testowe, zamknij je). Jeśli Python lub Tk nie są dostępne, zgłoś to.
2. Pobierz [dokładnie tę paczkę źródłową](https://github.com/jkusa87-art/jkusa87-art.github.io/raw/8780a3d6efaa3c7122a544ae0ba9d2794ba22809/ai-security/development/AI-Security-by-Paker-development-source.zip) do Pobranych.
3. W PowerShell sprawdź SHA-256 pobranego pliku:
   ```powershell
   Get-FileHash "$env:USERPROFILE\Downloads\AI-Security-by-Paker-development-source.zip" -Algorithm SHA256
   ```
   Oczekiwany: `F18D6ECFBE6376AAFF20261643349FD96268B9C311408FA39B2DDB005B1C3799`. Jeżeli jest inny, nie uruchamiaj.
4. Rozpakuj ZIP do nowego folderu testowego; otwórz znajdujący się w nim folder `AI-Security-by-Paker`, kliknij dwukrotnie `run-windows.cmd`. Jeżeli system zablokuje uruchomienie, nie obchodź ostrzeżenia.
5. Utwórz odrębny folder z dwoma własnymi nieszkodliwymi plikami tekstowymi, np. `notatka.txt` z napisem „Przykładowy dokument testowy 123” i `przyklad.txt` z napisem „Kolejny test programu”. Wybierz wyłącznie ten folder do skanowania. Bez aktualnej bazy i silnika komunikat „Nieznany” jest prawidłowy; brak alarmu nie oznacza potwierdzenia bezpieczeństwa.
6. Zatrzymaj skanowanie, sprawdź polski/angielski, jasny/ciemny/systemowy motyw, 14 nazw języków, polską nazwę i ikonę Paker. Zgłoś problemy z układem lub zamknięciem okna.
7. W Narzędziach wybierz „Sprawdź podejrzaną wiadomość” i wpisz WYŁĄCZNIE fikcyjne zdanie: „Hej, pożycz mi BLIK, muszę szybko zapłacić, oddam wieczorem”. Oczekuj wskazówek do weryfikacji, nie pewnego wyroku. Dla zwykłego „Hej, wrócę jutro o 17” nie powinien powstać silny alarm.
8. Wygeneruj przykładowe hasło (nie używaj go w realnych kontach), sprawdź link `https://example.com/` bez otwierania go w przeglądarce z aplikacji, sprawdź powrót z modułów. Eksport raportu tylko na nieszkodliwych plikach testowych. Prześlij jedynie zanonimizowane wyniki i ewentualne zrzuty bez prywatnych danych.
9. Zamknij aplikację. Ten etap nie instaluje systemowej ochrony, nie zmienia domyślnego antywirusa i nie potwierdza działania instalatora.

## Etap B – po zatwierdzeniu podpisanych pakietów

Windows: sprawdzić poprawność podpisu (Get-AuthenticodeSignature, Status Valid), SHA-256, instalację per-user, uruchomienie, ponowną instalację i odinstalowanie. Dopuścić do testu tylko artefakt zatwierdzony z właściwym wydawcą i działającymi zabezpieczeniami. Nie instalować certyfikatu samopodpisanego w magazynie zaufanych głównych urzędów.

Android: po udostępnieniu podpisanej wersji testowej z zatwierdzonym certyfikatem Paker lub dystrybucją przez Play Console, zainstalować bez obchodzenia Play Protect. Nie deinstalować wcześniejszej aplikacji testowej, jeśli dane nie są zabezpieczone; stare debug APK mogą mieć inny certyfikat. Sprawdzić start, tłumaczenia/motyw, systemowy Wstecz, wybór nieszkodliwych plików przez selektor, wiadomości fikcyjne, generator haseł, tryb Seniora oraz zgodę na listę CERT. Nie włączać niepotrzebnych uprawnień, nie przesyłać prawdziwych wiadomości ani haseł.

## Wynik do przekazania

| Pole | Wynik |
|---|---|
| System i wersja | Windows 11 / Android, bez numerów seryjnych |
| Start i wygląd | OK / problem |
| Skanowanie przykładowych plików | OK / problem |
| Analiza fikcyjnej wiadomości | OK / problem |
| Język, motyw, Wstecz/zamknięcie | OK / problem |
| Wydajność | czas startu/skanu, odczuwalne problemy |
| Ostrzeżenia platformy | dokładny tekst, bez obchodzenia |
| Uwagi | tylko zanonimizowane informacje |

Test fizyczny nie zastępuje niezależnej oceny skuteczności detekcji ani testów produkcyjnych baz i aktualizacji. Nie deklaruj automatycznego dostępu do komunikatorów i rozmów, którego aktualna wersja nie ma.


## Aktualny etap – test fizyczny Androida (21.12.2026)

Windows 11: 411 testów źródłowych, 394 zaliczone, 17 pominiętych z przyczyn środowiskowych, bez błędów. Test instalatora z zaufanym podpisem pozostaje otwarty.

1. Pobierz [podpisany ZIP pilota Androida](https://github.com/jkusa87-art/Screen-Recorder-by-Paker/actions/runs/50692877258/artifacts/17392837592) z zakończonego sukcesem workflow; może być wymagane zalogowanie na GitHub. Nie pobieraj niepodpisanego artefaktu pośredniego. Dostępność do 28.12.2026, 00:11 czasu polskiego. SHA-256 ZIP: `90c1f921afa103c4e2bb37cc79f558557030d51758a0e7fa946aaa10f1e2b290`.
2. Rozpakuj ZIP. APK: `AI-Security-by-Paker-0.20.0-beta.1-SIGNED-PILOT-TEST-ONLY.apk`. W archiwum są też SHA256SUMS.txt i informacje o certyfikacie. Nie instaluj przy niezgodności skrótu lub ostrzeżeniu systemu. Nie wyłączaj Play Protect; jeśli instalacja nie jest dozwolona, zgłoś komunikat i zakończ ten etap.
3. Uruchom aplikację, sprawdź ikonę, ekran startowy, PL/EN, motyw i Wstecz. Zeskanuj jeden własny fikcyjny plik tekstowy. Przetestuj moduł „Ochrona przed oszustwami” zdaniem „Hej, pożycz mi BLIK, muszę szybko zapłacić, oddam wieczorem” i zwykłym „Hej, wrócę jutro o 17”.
4. W „Ochrona rodziny — Tryb Seniora” przejdź kontrolne pytania o rozmowę. Sprawdź generator przykładowego hasła. Nie wpisuj prawdziwych danych, kodów, numerów ani haseł. Nie wysyłaj wiadomości ani nie dzwoń w ramach testu.
5. Opcjonalnie włącz publiczną listę CERT i sprawdź liczbę domen oraz lokalne działanie, bez klikania podejrzanych adresów. Zgłoś tylko zanonimizowane wyniki i ostrzeżenia.

APK jest wersją testową, nie nowym wydaniem produkcyjnym. Na Androidzie nie ma automatycznego czytania komunikatorów, nagrywania rozmów, sejfu ani pełnej ochrony antywirusowej w tle. Jeżeli istnieje wcześniejsza wersja z innym podpisem, nie usuwaj jej i nie wymuszaj aktualizacji. Użyj testowego kanału po zapewnieniu zgodności.
