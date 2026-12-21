# AI Security — development only

Base released version: 0.19.0-alpha. This branch is not a new release. No installers, stable catalog, release tag or site links are created here. Changes accumulate for a later tested release.

- Explicit local Windows process review (names, PID, creation time, executable path; bounded snapshots).
- Explainable review hints for remote-support names, default Downloads, temporary paths and system-like names outside expected directories.
- Optional additional caution during explicit anti-scam message analysis from fresh opted-in observations, with no assertion of a connection.
- Session-only data; no launch blocking, memory read, command-line collection, automatic process termination or upload.

## Next development batch (10 improvements)

1. Rotating process query budget.
2. Conservative new-process identity tracking with partial metadata.
3. Default Startup directory review hints.
4. Executable names resembling documents.
5. Up to 50 transient review events (no paths in timeline).
6. Search and filter by name, PID or status; sort by name/PID.
7. Clear stale observation indication.
8. User-confirmed single fixed-drive executable scan with PID/time/path revalidation before and after the read; no process memory or process control.
9. More remote-support scam terms and combined credential-request patterns.
10. Dedicated PL/EN actionable remote-access guidance on Windows, Android and web.

Local source suite: 375 tests, 367 passed, 8 environment-dependent skips; web UI and Java/JS/Python parity checks passed. Windows-native source checks run on GitHub Actions. No new release or installation package.

## 50-change development batch

# AI Security by Paker — 50 unreleased development changes

Base release remains 0.19.0-alpha. These are development changes, not a new
installer or an independently certified antivirus. All message reviews are
explicit and local; no new Android permission, live surveillance, remote
control, file execution or automatic removal/blocking has been added.

## Contextual scam indicators (1–20)

Each scenario has two independently matched phrase groups, an action/pressure
signal for stronger alerts, PL/EN explanations, its own practical caution,
and affirmative PL/EN plus ordinary-message test examples. Their presence
indicates a request worth checking, not confirmed fraud.

1. Marketplace payment collection (OLX, Vinted, etc.).
2. Transfer to an alleged safe account.
3. Tax refund and request for data.
4. Threatened utility disconnection.
5. Alleged fine payment.
6. Subscription expiry/failed payment.
7. Upfront recruitment fee.
8. Prize with a requested fee.
9. Loan with a requested advance fee.
10. Fund recovery for a fee.
11. Gift-card code request.
12. Changed supplier invoice payment details.
13. Payment instruction allegedly from a boss.
14. Unexpected login approval request.
15. SIM/eSIM activation-code request.
16. QR-based payment request.
17. Emotional relationship language combined with money request.
18. Alleged medical fee.
19. Alleged customs fee.
20. Unexpected security/banking app from an unverified source.

## Windows/Linux file-review indicators (21–30)

21. More document/media extensions recognized.
22. More active/disk-image extensions considered in document-name combinations.
23. Specific invisible formatting characters in document/active filenames.
24. Space-padded document suffix before an active suffix.
25. Active suffix followed by trailing spaces/dots.
26. Fullwidth dot in a visually document-then-active suffix.
27. Binary Shell Link header in an apparent document/media file.
28. Internet shortcut header (UTF-8/BOM or UTF-16) in an apparent document.
29. Known script interpreter shebang in a document-like file.
30. Bounded ZIP-like header in a file named as a normally non-ZIP format.

The scanner checks only its existing bounded header; it does not unzip,
execute, access embedded URLs, or delete files. A recognized hint is
review evidence, not malware detection.

## Manual message engine and user experience (31–45)

31. Broadened PL/EN request/action verbs.
32. Retain additional distinct precautions in messages with several patterns.
33. Dedicated advice for standalone requests for credentials.
34. Dedicated advice for coercive payments.
35. Compile Java regex patterns once, instead of per message.
36. Android shows exact UTF-16 input length.
37. Android prevents checking oversized input, without silently truncating it.
38. Android clear-review button (including larger senior-mode control).
39. Android clears stale results when the input changes.
40. Android clears the current input and result when the screen stops.
41. Web shows input length and prevents checking oversized input.
42. Web clears stale result if input changes.
43. Web retranslates the last sanitized result when switching PL/EN.
44. Web supports explicit Ctrl/Command+Enter to check a valid-length input.
45. Web clears session text/results/checklist when leaving the page.

## Desktop workflow and process monitoring (46–50)

46. Replaced the single-line entry with a multiline local message dialog.
47. Desktop UTF-16 length validation; no automatic truncation.
48. Scrollable read-only result dialog with localized long-form guidance.
49. Process review timeline suppresses repeat events for the same identity and
    hints after temporary metadata loss (bounded to the existing session history).
50. After the user's file-scan confirmation, the selected process identity and
    path must still appear in the fresh snapshot, before worker revalidation.

Additional minor corrections: reject negative/out-of-range row identifiers;
only correlate a fresh process observation with a matched remote-access
message rule, rather than unrelated keyword presence.

## Verification and limitations

Run the full Python unittest suite, Java/JavaScript parity, the web UI contract
and Windows source checks. Android source compilation and debug-resource
processing are separate development checks; they do not produce a published
APK. Rule fixtures are synthetic and not a real-world detection benchmark.
Multiple phrases may be from unrelated parts of a message. The heuristics
cannot confirm the origin or safety of a message or running process. No
automated reading of Messenger, WhatsApp, SMS or call audio.


Local validation: 394 Python unittest cases, 386 passed, 8 environment-dependent skips. Synthetic Java/JavaScript parity and web UI tests passed; generated artifacts verified deterministic. Windows source and Android compile checks run in development CI.

Archive SHA-256: e8ca79aa2ede488b6ea4aec40d0377bf2710926f68f1c8bfc217ef0a9d9e0602

## 0.20.0-beta.1 — Paker family / beta readiness candidate

Local: 401 tests, 393 passed, 8 environment-dependent skips; web UI contract passed; synthetic corpus 160 ordinary files, 10 review fixtures, 7 sample scam messages. First run 50690146437: Windows setup/YARA and ClamAV integration + CERT live check passed; Android compile failed because SeniorActivity duplicated base dp with weaker access. Removed duplicate; added true system-night selection, consistent safe-area insets, development-only web link. Second run 50690381754: Android compiled, lint identified API 27 resources in API 26 base. Fixed through values-v27 resources, without disabling lint or raising minimum SDK. Final candidate rerun required. No stable release or public catalog update.

Candidate archive SHA-256: 4131bdd421e7fd7f960ec6df7d8fcd4fed210be4dc5c1f8996858403e781fd01

# Ochrona AI by Paker – 0.20.0-beta.1 (kandydat rozwojowy)

**Nie jest to wydanie produkcyjne ani zamiennik działającego antywirusa.**
Ta wersja jest gromadzona w gałęzi ai-security-development; stabilny katalog,
strona, aktualizacje i podpisy produkcyjne pozostają nienaruszone.

| Kontrola | Realizacja / warunek przed wydaniem |
|---|---|
| 1. ClamAV | Adapter uruchamia jawnie wybrany silnik. CI pobiera oficjalne przypięte wydanie 1.5.5 i sprawdza nieszkodliwą sygnaturę oraz ostrożny wynik bez aktualnej bazy. |
| 2. YARA | Przypięty yara-python, kontrolowany lokalny silnik z limitami i testem faktycznego dopasowania w spakowanej aplikacji. Reguła CI nie jest produkcyjną bazą malware. |
| 3. Aktualizacje | Obsługa FreshClam, sprawdzanie lokalnej bazy, zgoda na publiczną listę CERT i testy podpisanych danych. Poprzedni realny test CDN nie powiódł się (50680074399); nie ponawiamy natychmiast. Brak produkcyjnego podpisanego kanału danych. |
| 4. Detekcja | dev/beta_quality.py: 160 zwykłych i 10 podejrzanych syntetycznych nazw plików oraz przykłady wiadomości. Wymagana niezależna ocena skuteczności i fałszywych alarmów. |
| 5. Wydajność | Pomiar lokalnego skanowania syntetycznego, ograniczenia rozmiaru/czasu, lżejsze odświeżanie GUI. Wymagane pomiary z prawdziwymi silnikami i na słabszych urządzeniach. |
| 6. Windows | CI Windows Server 2022 x64: źródła, GUI 14 języków × 3 motywy, spakowane silniki, instalacja, ponowna instalacja i bezpieczna dezinstalacja NSIS. Wymagane osobne Win10/11. |
| 7. Android | Zachowana tożsamość pakietu; CI kompilacja, lint, testowy podpis i emulator, aktualizacja z poprzedniego debug APK. Nie zastępuje testu na fizycznym telefonie ani sprawdzenia Play Protect. |
| 8. Prywatność | Bez wysyłania plików lub wiadomości; Android tylko INTERNET, brak dostępu do SMS, mikrofonu, powiadomień i Accessibility. Wyraźny wybór przy pobraniu publicznej listy. Bez automatycznego alarmu rodzinnego. Przegląd kodu i testy nie są niezależnym audytem. |
| 9. Instalacja | NSIS MUI2, 14 języków, instalacja per-user, odrębna tożsamość testowa, zachowanie cudzych plików, SHA256, plik wykazu zależności. Produkcyjne klucze i zgodność podpisów niezweryfikowane. |
| 10. Dystrybucja | wpis-do-apps.json jest wyłącznie szkicem (bez platform i pobrań). Publiczna publikacja jest zablokowana do przejścia kontroli. |

## Zgodność rodzinnego wyglądu
Nazwy PL/EN i 12 pozostałych języków, tryby systemowy/jasny/ciemny,
wspólne sterowanie językiem/motywem/ustawieniami i odnośniki do katalogu i
zgłoszeń. Na Androidzie przyciski 36dp, na Windows natywne kontrolki Tk,
w wersji WWW rodzinny skrypt motywu. Nie zmieniano ikon innych aplikacji;
brak zatwierdzonej ikony/animacji security. Strona analizatora nie pobiera
dynamicznych bannerów – sieć pozostaje zablokowana, linki otwierane jawnie.
Nazwy i nawigacja są lokalizowane; niektóre specjalistyczne komunikaty
korzystają z istniejącego fallbacku EN.

## Warunki blokujące
Zaliczenie wszystkich testów kandydata, testy Win10/11 i fizycznego Androida,
sprawne legalne źródło produkcyjnych sygnatur, zweryfikowany kanał podpisanych
aktualizacji, niezależna ocena detekcji i prywatności, zatwierdzone grafiki,
produkcyjne podpisy oraz kompatybilność instalacji. Nie wyłączać Play Protect,
Defendera ani innych zabezpieczeń. Nie deklarować automatycznego monitorowania
komunikatorów lub rozmów, blokowania aplikacji zdalnych ani pełnej ochrony
w czasie rzeczywistym, zanim takie moduły nie zostaną rzeczywiście wdrożone.

Run 50690635108 on exact candidate source: Windows setup and CERT live passed. Android compile, lint, unsigned release build, debug certificate and package metadata, and prior debug baseline build succeeded. Emulator test failed before adb invocation because adb was absent from PATH; workflow now adds installed SDK platform-tools to PATH and checks adb version. Candidate archive is unchanged. Android physical-device and production signing gates remain open.

## Owner-provided artwork

# Grafika Ochrona AI by Paker

Zestaw dostarczony przez właściciela: ai_security_by_paker_5klatek.zip.
Pięć niezmienionych oryginalnych klatek PNG 1024 × 1024 z kanałem alfa
pozostaje w oryginalnym archiwum. Zasoby aplikacji utworzono przez skalowanie
i kodowanie, bez przerysowywania ani usuwania tła.

- web/security.png: klatka 01, PNG 256 × 256, przezroczystość zachowana.
- web/security-anim.webp: pięć klatek w kolejności 01–05, 160 ms na każdą
  z pierwszych czterech i 400 ms na ostatnią; płótno 256 × 256, pętla.
  Animacja jest wyłącznie grafiką katalogową, nie wynikiem skanowania.
- shared/assets/security.ico: ikona Windows, 16–256 px.
- shared/assets/security-48.png: ikona nagłówka i okna.
- Android: mipmap-*/ic_launcher.png (48–192 px), drawable-nodpi/paker_mark.png.
- Katalog: img/security.png oraz img/security-anim.webp, bez aktywowania wpisu
  aplikacji przed zatwierdzeniem wydania.


New candidate archive SHA-256: f18d6ecfbe6376aaff20261643349fd96268b9c311408fa39b2ddb005b1c3799. Asset contract passed (PNG alpha/size, ICO sizes, 5 WebP frame durations). Public catalog remains untouched. CI must retest exact source including icons. Prior run 50690924088 Windows and CERT succeeded; Android emulator pending when assets were prepared.

## Physical-device pilot — 2026-12-21 (PL)

[Bezpieczna procedura testu Windows 11 / Android](FIELD-TEST-PL.md). Owner has both devices. Source archive unchanged. Windows source-only smoke is available immediately without an unsigned EXE installer; Android waits for verified production signature/test channel. Run 50690924088 failed because the created emulator AVD could not be found; workflow now points avdmanager and emulator to the same explicit directory and checks config files and early process failure. A separate limited workflow checks only availability and public fingerprint of existing Paker signing credentials in this repository; no APK signing, no credentials in artifacts. Publication remains blocked.

## Wyniki pilota — 2026-12-21

Run [50692560797](https://github.com/jkusa87-art/jkusa87-art.github.io/actions/runs/50692560797) succeeded for exact candidate source: Windows 402 tests (395 passed, 7 environment skips), real ClamAV/YARA synthetic controls, NSIS installation/reinstallation/uninstall; CERT HTTPS; Android compile/lint and Android 35 emulator installation of prior debug version, in-place debug update to 0.20.0-beta.1, launch and uninstall. Production signing credentials were not configured in the site repository (run 50692560837). The owner-authorized isolated pilot signer used the existing Paker key without copying it between repositories; the Screen Recorder main branch and releases remain unchanged. [Signing workflow 50692877258](https://github.com/jkusa87-art/Screen-Recorder-by-Paker/actions/runs/50692877258) built the exact immutable candidate, signed it in a separate runner, verified v2/v3 and SHA-256 family certificate 41cfeca5c189ed0f0ecea3f90f7b012234dab2f45ddd4f7878f026061ae8f03e. [Signed APK pilot artifact (ZIP, expires with Actions retention)](https://github.com/jkusa87-art/Screen-Recorder-by-Paker/actions/runs/50692877258/artifacts/17392837592). Archive digest sha256:90c1f921afa103c4e2bb37cc79f558557030d51758a0e7fa946aaa10f1e2b290. No production release or manager listing. Physical device test, Windows trusted installer signing, actual production signature feeds, independent security/efficacy review remain open.

## Physical Windows 11 / Python 3.15.3 regression

Owner's actual first startup reached FeedStore and failed at removed pathlib.Path.is_reserved in scanner.normal_path. The same obsolete method was present in the ClamAV worker. Replaced both with centralized conservative Windows component validation using ntpath.isreserved where available and independent fallback rules, while retaining UNC/device/ADS and reparse protections. Validate before normalization too. Added tests for modern/legacy runtime behavior, Windows scanner/ClamAV path checks, and dedicated Windows Python 3.15 source GUI startup and harmless scan CI. Local 405 tests (396 passed, 9 environment-dependent skips); exact Windows runtime CI pending. Desktop-only fix; earlier signed Android pilot is unchanged and remains test-only, not a release of this archive. Candidate source SHA-256: 8aab9fa69e74f6ab017bd7d978040806767ac45e67ab7829394f63405b2eb0f9.


## Physical launch successful; isolated source worker correction

Owner screenshot confirms the desktop GUI started successfully on physical Windows 11 under Python 3.15.3 (PL, dark theme, ready; no scan results yet). Windows Python 3.15 source startup and harmless scan passed in run 50693594307; Windows x64 setup job failed at source CLI ClamAV synthetic coverage assertion after packaged ClamAV controls passed. Root cause: source launch uses Python -I and the standalone worker could not import the new relative path-validation helper. Load the fixed sibling helper only in standalone mode; normal packaged imports and path protections remain unchanged. Added regression test using the real isolated subprocess command. Direct isolated worker startup now returns its expected invalid-argument exit code 2, without traceback. Full local suite: 406 tests, 397 passed, 9 environment-dependent skips. ZIP contents differ from previous candidate only in worker and its test. Candidate Windows CI rerun required; physical file scan still pending. No new public release, no change to Android source. Candidate source SHA-256: 9de8a6c7278ebbfee8c26cc28b470cf37539d5d9b7b98c883ab9791b77135354.


## Physical Windows 11 folder scan and coverage UX

Owner's physical Windows screenshot: 10,000 files hashed, 10,000 unknown results, zero reported detections or review flags, one incomplete result, 10,001 result rows. This matches the bounded single-scan file/result limit; it does not demonstrate malware efficacy or a safety verdict. No paths or documents recorded here. Prior exact candidate run [50694052468](https://github.com/jkusa87-art/jkusa87-art.github.io/actions/runs/50694052468) passed all four jobs: Windows x64 setup/ClamAV, Windows Python 3.15, Android debug emulator and CERT live HTTPS. New desktop-only development corrections keep the existing limit, surface the reason and smaller-folder advice, explain unknown outcomes, move results and scrollable details into the scan tab (no empty pane above the table; paths hidden on other tabs), clear idle progress, and correct the alpha/beta label. PL/EN text with existing English fallback for other languages. Local suite: 408 cases, 399 passed, 9 environment-dependent skips. Updated Windows Python 3.15 smoke checks actual mapped scan panel and a harmless GUI scan, as well as tab visibility. Visual layout at the owner's Windows DPI still requires confirmation. Next physical step: engine/database status. New archive SHA-256: 13e0ba1bc017703d98c49e6737f509499989c5ec45ab73a84a1891cde559fb6a. No public release or catalog update.


## Physical Windows 11 automated pilot — 2026-12-21 (PL)

Owner ran verified standalone pilot a78a3a687e9a2c0c328e0e1095f35ad1e89cbfd3 against archive 13e0ba1bc017703d98c49e6737f509499989c5ec45ab73a84a1891cde559fb6a and pinned ClamAV 1.5.5. Outcome screenshot: 9 OK, 0 failed assertions, 3 skipped/unconfirmed. Actual ClamAV synthetic signature positive and conservative incomplete nonmatch, FreshClam local probe, password generator, GUI/scanning and CERT fetch (130956 domains, local match) passed. YARA and vault were absent from the isolated user Python runtime. Live FreshClam update returned wrapper code 74 (worker_failed) after ~20 s; not verified and no retry. Exact cause unknown; requested read-only listing of app-owned cache plus Python versions, no private paths copied. Do not remove freshclam.dat, cooldown state or security controls. New development fix propagates only allowlisted phase/reason diagnostic tokens from wrapper, never raw subprocess output or exception paths, to PL/EN UI. No claim that root cause is fixed. Local suite 409 cases: 400 passed, 9 environment-dependent skips. Previous run 50694504997: Windows x64, Windows Python 3.15 physical regression, CERT passed; Android compile blocked by Maven HTTP 429 before compilation (prior Android-only source unchanged). Candidate SHA-256: 252afe2909762a1da529ef5373546623ced5789b47b9cbe3b54ee48db1bde9ab. No public release.


## Physical pilot root cause — versioned ClamAV 1.5 detached signatures

Owner's read-only cache listing confirmed main.cvd, daily.cvd (28217 detached signature version), bytecode.cvd, freshclam.dat and the three versioned detached signatures main-63.cvd.sign, daily-28217.cvd.sign, bytecode-339.cvd.sign (all 9078 bytes). Previous fixed allowlist rejected these expected official 1.5.x names after FreshClam downloaded the files, explaining code 74. Actual load and scan still need field confirmation. Accept only the fixed main/daily/bytecode positive numeric CVD detached signature names (bounded decimal version, ASCII, size <=128 KiB and nonempty); keep existing entry count, local fixed-drive, regular file, reparse and hardlink checks. Official ClamAV remains responsible for authentication. Added pure allowlist regression and Windows simulated successful update, exact seven-file structure and unchanged cooldown, refusal of oversized/unexpected sidecars. 411 local tests: 401 passed, 10 environment-dependent skips. New dev/physical_db_recheck.py verifies the previously downloaded ClamAV ZIP and tests the existing managed cache and harmless file offline, no second network request, no deletion or reset of retry state. Physical verification pending; no public release. Source SHA-256: 92a4d3e03729cb6c9cd4ffff9c78ce3031335042bbf815a0ed71db1a6eed7073.


## Physical offline ClamAV recheck passed

Owner's screenshot of exact archive 92a4d3e03729cb6c9cd4ffff9c78ce3031335042bbf815a0ed71db1a6eed7073 on actual Windows 11/Python 3.15.3 shows accepted managed cache, recent header, daily version 28217, durable cooldown intact, correct engine ZIP revalidation, and `no_detections / engine_no_match` for the synthetic ordinary document using the downloaded public database. No new download or cooldown reset. This confirms compatibility and a controlled real-engine scan, not a real-world efficacy benchmark. Python 3.12 x64 also installed. Next: isolated 3.12 virtual environment with exact Windows CI wheels and PyPI SHA-256 lock, test YARA and vault on synthetic fixtures. No release or catalog update.


## Physical YARA and password vault test (Windows 11 x64)

Owner's isolated Python 3.12 environment installed hash-pinned yara-python 4.5.4, cryptography 50.0.0, cffi 2.1.1 and pycparser 3.12. Targeted results: 50 tests, 47 passed, two skipped (symlink creation unavailable), one CLI test failed with exit code 1 rather than 2. Real YARA backend and synthetic match, authenticated encrypted vault roundtrip, wrong-password and tamper rejection passed. Reproduced the CLI failure locally: child process launched outside project cannot import shared, whereas project cwd correctly returns 2 with separate-mode error. Corrected cwd in six test files, with no change to application or assertions weakened; full suite launched from outside project now passes 411 cases (401 passed, 10 environment-dependent skips). Owner asked to rerun the complete suite in existing venv from project directory, no downloads or security settings changes required. Previous candidate run [50695946455](https://github.com/jkusa87-art/jkusa87-art.github.io/actions/runs/50695946455) completed successfully in all four jobs: Windows x64 setup, Windows Python 3.15 source GUI, CERT HTTPS, Android compile/lint/emulator. Physical full suite, physical Android, trusted Windows installer signing and production readiness remain open. No new public release or catalog update. New test-only candidate archive SHA-256: cf54eb780cfbc7b18f25bfd4c783defeac85bcd0f1a66f59fcc66f2588d4274b.


## Physical Windows 11 full source suite — passed (2026-12-21 PL)

Owner's full report from the existing Python 3.12 x64 venv on the prior runtime-identical candidate 92a4d3e03729cb6c9cd4ffff9c78ce3031335042bbf815a0ed71db1a6eed7073, launched from project directory: 411 tests in 8.130 seconds; 394 passed, 0 failed, 17 skipped. Previously failing YARA separate CLI mode now passes without changing the app. Skip breakdown: seven platform-specific fixtures/branches (POSIX or non-Windows), eight symlink tests (Windows environment not permitting symlink creation), two Java parity tests (Java unavailable). Node parity, actual YARA backend, vault encryption and Windows path regression passed. No request to change OS restrictions; Linux/Java/emulator CI supplies complementary coverage. Prior source run 50695946455 all four jobs passed; test-only archive run 50696612886 in progress at recording. This is source-level validation, not a physical signed-installer test or independent malware detection benchmark. Android signed pilot run 50692877258 rechecked: both isolated build and signing jobs completed successfully, artifact 17392837592 confirmed available (expires 2026-12-27 23:11 UTC). Signed pilot is test-only, with Android source from the earlier beta; since then fixes have been desktop/test-only. Next: physical Android test using the signed artifact, retaining Play Protect, then trusted Windows installer and release readiness. No production publication.


## Windows Microsoft Store packaging track (unreleased)

Physical Android postponed by owner until tomorrow. Prior candidate [50696612886](https://github.com/jkusa87-art/jkusa87-art.github.io/actions/runs/50696612886) completed successfully in all four CI jobs. Added isolated unsigned MSIX pilot using the same tested x64 PyInstaller payload after the existing NSIS smoke. New explicit development package identity (not a Partner Center product), derived owner icon assets, no services/autostart/extra extensions, only runFullTrust required for the existing desktop application. MakeAppx and exact file SHA-256 comparison, separate test-only artifact, no installation/security setting changes or Store submission. 14 additional portable tests passed for manifest/identity/asset validation, complete payload, refusal of symlinks, altered/missing/extra files/path traversal. Full local suite 425: 415 passed, 10 environment-dependent skips. Actual MakeAppx compilation remains to be verified on Windows CI; MSIX app-installed runtime and data migration remain open. No app runtime/Android changes, no published version. Microsoft Store signs MSIX after certification; direct EXE/MSI continues to require trusted code signing. [MSIX readiness/limitations](MSIX_PREVIEW.md). New packaging-only candidate SHA-256: 33a53eebe8abf57597a86711e877a87667875eee626401467f1ce0a34c5fb534.


## PakerSoft desktop visual review, no new version

Owner requested real running desktop UI aligned with the updated PakerSoft website. Matched current main 4b166162ea6a385aaf15ec3d1f4e1a85746694c9 CSS design tokens: orange #f97316, slate light/dark, owner icon, dashboard with real scan state/count cards, grouped scrollable engine and protection cards, clearer disabled actions, retained PL/EN and existing fourteen-language navigation. No changes to scanner engines, Android source or permission model. Local suite 428 cases (418 passed, 10 environment skips), plus added canonical encoded MSIX member collision test passed separately. MSIX previous run 50697276868 MakeAppx succeeded but exact ZIP member verifier rejected unexpected part; now permit only canonical encoded aliases of known existing files with exact hashes and duplicate detection, diagnose unexpected part. Actual Windows check pending; not claiming fix until CI. Dedicated visual review workflow runs actual Polish desktop UI in isolated temporary profile, captures four synthetic client screenshots and exercises all language/theme combinations; no real user data, release or catalog publication. [Design note](DESKTOP_VISUAL_REVIEW.md). New candidate SHA-256: a0ad98f52840d3391eacd6b55fe423f6ffc9dc2b165341cf73f41c69eac57cd6.


Visual run 50753700732 opened the actual Windows app but failed the existing minimum table-height assertion. Moved detail panel beside the result tree, reduced vertical padding; added actual client sizing diagnostics and capture before layout assertion; test still enforces the original minimum. Full pre-layout-fix source suite: 429 cases (419 passed, 10 environment skips). New source SHA-256 d5c8489b4c788757a0fe943748f109874e214511478a1988d708c2f224ca32ac. Windows visual retest pending. No new release.


Visual run 50753974862 PASSED: actual Windows client captures in PL dark/light, engines/tools; real synthetic source scan; all fourteen locale and three theme combinations. Result tree 727x189 at observed 1028x749 client (29px rows). Manual screenshot inspection detected clipping at right/bottom from small CI desktop and last table column truncated. Fit initial window to available screen, size actual columns on resize and use clear secondary button borders. Capture verifies all client corners are the expected app background and emits all four synthetic shots for review. New candidate SHA-256 ff29b502fd379c71996a8855c7cb43435833eb1343a4bc12f7bb87363987e53a; retest pending. Runtime scanner/Android unchanged.
