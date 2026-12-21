# 0.2.0-alpha.1 (source only)
- Verified-copy implementation using SHA-256 in both adapters.
- Stable identity checks for desktop selected file/folder handles.
- Desktop single-file same-volume rename and move, exclusive destination and last-operation undo.
- Localized confirmation dialog and clipboard status; Android back closes the dialog before navigating.
- Android move/rename/undo deliberately disabled until provider testing.
- 13 Node/Linux tests passed; not a native build or distribution release.

# 0.3.0-alpha.1 (source only)
- Read-only folder analysis with known total bytes and largest files.
- Bounded SHA-256 duplicate scan with partial results and cancellation between files.
- Narrow hash operation in both platform adapters; original files never removed.
- Localized analysis interface in 14 languages; planned catalog section Pliki.
- Test-build workflow for Node, Windows test installer, and Android debug APK; no stable release or signing secrets.
- 19 local Node/Linux tests; native builds remain unverified.

# 0.3.0-alpha.2 (preview)
- Electron 45.8.2 and tar 8.0.2; reproducible npm dependency lock. High-severity npm audit gate remains enabled. Moderate build-tool advisories remain and need review before a stable release.
- GitHub Actions preview builds in an isolated branch; no production signing or automatic release.

# 0.4.0-alpha.1 (preview)
- Dwa niezależne panele, karty folderów (maks. 8 na panel), filtrowanie i sortowanie według nazwy, rozmiaru oraz daty modyfikacji.
- Menu operacji na pliku (prawy przycisk lub ⋯), jawne przełączanie panelu docelowego, czyszczenie schowka; stan kart tylko w sesji.
- Układ mobilny z przełącznikiem dwóch paneli i 14 zestawów etykiet. Testy izolacji stanu oraz opcjonalny test UI z rzeczywistymi plikami, symulacją mostu Android i szerokością 320 px.

# 0.5.0-alpha.1 (preview)
- Zaznaczanie wielu plików i widocznych pozycji (maks. 100), kolejka kopiowania z potwierdzeniem weryfikacji każdego pliku, pauza między plikami, wznowienie oczekujących bez automatycznego ponawiania błędów.
- Ograniczone wyszukiwanie nazw w podfolderach w obrębie wybranego folderu z oznaczeniem wyników częściowych i nawigacją do folderu zawierającego.
- 14 zestawów nowych etykiet, testy konfliktów, rzeczywistych plików, limitów, zatrzymania i interfejsu w wersji mobilnej.

# 0.6.0-alpha.1 (test preview)
- Read-only details and bounded UTF-8, PNG and JPEG preview in both adapters.
- Plain-text rendering, file identity and byte limits, image dimension limits, no SVG or animated PNG.
- Optional SHA-256, localized labels, system Back closes preview; no additional permissions.
- No production release or native runtime validation.

# 0.7.0-alpha.1 (test preview)
- Desktop only: recoverable move of one file into a unique adjacent visible folder, with explicit confirmation and a bounded session list.
- Restore original name/location without overwrite; failed entries remain available. No permanent deletion or automatic cleanup.
- Manual recovery remains possible after restart. Android destructive operations remain disabled.
- Localized recovery interface in 14 languages; retains previous preview and queue features.

# 0.8.0-alpha.1 (test preview)
- Desktop batch rename (2–100 files): prefix, suffix and numbered name, extension preservation and live preview.
- Shared filename validation and independent native directory preflight, case-insensitive conflict screening and exclusive hardlink relocation.
- Stop on failure; report verified, failed and not-started entries, no automatic rollback.
- Android action stays hidden until safe provider validation; 14 localized interfaces.


# 0.9.0-alpha.1 (test preview)
- Read-only file-type app suggestions by recognized extension, explicitly confirmed, no file reads or installation.
- Optional in-memory session learning from repeated suggestion requests. Off by default, Stop clears, Reset available; no app usage monitoring in File Manager. PL/EN labels, English fallback for new text; no changes to native permissions or identity.
- Existing Windows test-only / Android debug-only build gate, not a stable distribution.


# 0.9.0-alpha.2 (test preview)
- Replace vulnerable Electron Builder dependency tree with pinned 27.0.0-alpha.18, retaining Electron 45.8.2 and application identity. Generated lockfile: 0 findings in local npm audit at time of review.
- CI rejects all reported audit findings, requires npm ci, and verifies upgrade from the previous test-only Windows installer, preserving application data and registry identity. The builder is itself pre-release; no production signing or public stable release implied.


# 0.9.0-rc.1 (signing readiness; not a public release)
- Isolated candidate branch, same application identity and runtime. Fail-closed authenticated Windows installer and pinned Android signing certificate verification. Signed candidate artifacts require explicitly configured, dedicated signing environments. No automatic public release or catalogue registration.

# 0.9.0-rc.2
- Editable Paker pack export on Windows and Android, using the system file picker. Exports only approved application IDs.
- Local selection of 20 catalogue entries, scoped to the current platform. Separate direct recommendations from related actions. Pack UI in 14 languages.
- Hardware, installed app detection, availability and installation approval remain with Paker Manager. No installation from File Manager.
- Verify export against published PakerSoft.Intelligence 0.1.0-preview.1 and the pinned PakerSoft catalogue. Android versionCode 13.
