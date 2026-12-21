# Menedżer plików — kandydat 0.9.0-rc.1

Gałąź file-manager-ai-signing uruchamia testy bez kluczy produkcyjnych. Nie publikuje instalatorów. Osobna gałąź file-manager-ai-candidate-* uruchamia podpisywanie po udanych testach. Ogranicz deployment branches obu środowisk GitHub do uzgodnionych gałęzi kandydackich i wymagaj autoryzacji wydawcy. Nie przechowuj kluczy w repozytorium lub w czacie.

## Windows: environment file-manager-windows-signing
- Variables: FILE_MANAGER_SIGNING_ENABLED=true, FILE_MANAGER_WINDOWS_PROVIDER=pfx albo azure, FILE_MANAGER_WINDOWS_PUBLISHER_SUBJECT (dokładne Subject z certyfikatu).
- PFX: secrets WIN_CSC_LINK (base64 chronionego PFX), WIN_CSC_KEY_PASSWORD. PFX musi nadawać się do zaufanego podpisywania kodu; samo posiadanie PFX nie oznacza zaufania.
- Azure: variables FILE_MANAGER_AZURE_ENDPOINT, FILE_MANAGER_AZURE_ACCOUNT, FILE_MANAGER_AZURE_PROFILE; secrets AZURE_TENANT_ID, AZURE_CLIENT_ID, AZURE_CLIENT_SECRET. Azure wymaga zatwierdzonego profilu publicznego zaufania. 
- Wymagana weryfikacja Authenticode instalatora, głównego EXE i deinstalatora, timestamp i zgodność wydawcy; pozostałe PE muszą mieć zaufane podpisy.

## Android: environment file-manager-android-signing
- Variables: FILE_MANAGER_SIGNING_ENABLED=true, FILE_MANAGER_ANDROID_ALIAS, FILE_MANAGER_ANDROID_CERT_SHA256 (64 cyfry hex, bez dwukropków; z niezależnie zweryfikowanego produkcyjnego certyfikatu).
- Secrets: FILE_MANAGER_ANDROID_KEYSTORE_BASE64, FILE_MANAGER_ANDROID_STORE_PASSWORD, FILE_MANAGER_ANDROID_KEY_PASSWORD.
- Zachowujemy applicationId i podpis przez cały cykl aktualizacji. Debug/testowy podpis nie jest produkcyjny. Weryfikujemy package, versionCode, versionName, certyfikat, manifest i pliki interfejsu.

Artefakty podpisane są tylko kandydatami CI, nie publicznym kanałem Menedżera Paker. Przed stabilnym wydaniem należy potwierdzić standard NSIS i języki PakerSoft, test aktualizacji na rzeczywistych urządzeniach, Google Play Protect bez obchodzenia ochrony, aktualizować wersjonowany katalog i zarejestrować właściwe źródło dystrybucji. Nie deklarujemy certyfikacji na podstawie testu fixture.
