# Ochrona AI by Paker – test na urządzeniach właściciela

**0.20.0-beta.1 — nie jest to stabilny antywirus.** Nie wyłączaj ani nie obchodź Defendera, SmartScreen, Play Protect lub innych zabezpieczeń. W razie ostrzeżenia zatrzymaj test i zapisz dokładny tekst ostrzeżenia. Nie testuj na rzeczywistych danych osobowych, hasłach, SMS-ach, rozmowach, dokumentach klientów lub prawdziwym malware.

## Etap A – dostępny od razu: Windows 11, uruchomienie ze źródeł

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
