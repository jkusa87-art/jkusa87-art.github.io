# Test integracji Cleaner → Paker Connect → System Repair
Wymagane: Node 22+, C++17, zaufane lokalne kopie repozytoriów dla następujących commitów:
- Cleaner: e1f478dff99462128239a3f4741245d825bf4e05
- System Repair: dfe4ca89aa72d423544adbe95ee8c691d592f340

W katalogu System Repair skompiluj wyłącznie testowy proces:
```sh
g++ -std=c++17 -Wall -Wextra -Werror src/connect_preview.cpp test/connect_preview_peer.cpp -o connect-preview-peer
```
Z katalogu repozytorium centralnego uruchom z **bezwzględnymi** ścieżkami do wyników zaufanego checkoutu:
```sh
node assistant-core/verify-cleaner-repair.mjs /path/to/cleaner/src/lib/connect-observation.js /path/to/repair/connect-preview-peer
```
Na Windows wskaż kompilowany lokalnie plik .exe. Skrypt testowy jawnie uruchamia podany proces, dlatego nigdy nie należy podawać ścieżki do niezaufanego pliku. Test nie jest instalatorem, narzędziem produkcyjnym ani potwierdzeniem tożsamości procesu. Dane statfs są syntetyczne. Test wykonuje symulowaną aprobatę, nie odbiór natywnego GUI. System Repair testuje celowo podzbiór kanonicznego kontraktu v1. Nie używać procesu testowego jako endpointu zainstalowanych aplikacji.
