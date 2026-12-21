# Paker Intelligence — kontrakt integracji / integration contract

Status: SDK 0.1.0-preview.1 integrated (Manager PR #31), published as a verified local NuGet package alongside [Manager Windows 1.3.12 technical preview](https://github.com/jkusa87-art/Paker-Menedzer/releases/tag/v1.3.12-preview.1). Both Manager projects consume the same platform-neutral .NET 8 library. This is not a stable distribution or a public NuGet feed.
Source reviewed in [Paker-Menedzer, pinned commit 7ee4d69](https://github.com/jkusa87-art/Paker-Menedzer/blob/7ee4d695039a86e0e2db26d6a6326e6fc2fb318b/Shared/IntelligenceEngine.cs). It reuses the platform-neutral `Paker.Intelligence` rules and the catalogue ID validator in `Shared/ReleaseIntegrity.cs`. Keep both dependencies pinned and run the [contract regression suite](https://github.com/jkusa87-art/Paker-Menedzer/tree/7ee4d695039a86e0e2db26d6a6326e6fc2fb318b/tests/ReleaseIntegrity) before redistributing. Existing contract version 1 gains additive helpers; no wire-format changes.

## Dane wejściowe / inputs

- `SmartApp`: current validated catalogue ID, translated title, actual installed state, verified release readiness, update state and allowlisted capability IDs.
- `SmartHardwareFacts`: local diagnostics; missing requirements remain unknown rather than guaranteed compatible.
- `ExternalCapabilities`: opt-in inventory signals. On Android only visible package IDs; not usage history.
- `RunningCapabilities`: exact allowlist of open Windows tool process names in the current user session, obtained once after consent. Never treat process names as authenticated identities, usage duration, or executable instructions.
- `InferActiveProfiles`: suggested work-area IDs, editable by the user. Profiles are not claims about occupation or sensitive attributes.

## Integracja / integration

```csharp
// All input is local, with explicit consent and validated platform catalogue.
var active = IntelligenceEngine.RunningCapabilities(openToolNames);
var external = IntelligenceEngine.ExternalCapabilities(installedNames, android: false);
external.UnionWith(active);
var suggested = IntelligenceEngine.Infer(apps, external)
    .Concat(IntelligenceEngine.InferActiveProfiles(active)).Distinct();
// Let the user confirm/edit profiles before using them.
var candidates = SmartFeedback.Filter(apps, hiddenCatalogueIds);
var gaps = IntelligenceEngine.Recommend(candidates, confirmedProfiles, external);
var alternatives = IntelligenceEngine.PakerAlternatives(candidates, confirmedProfiles, external);
```

[File Manager 0.9.0-rc.2](https://github.com/jkusa87-art/jkusa87-art.github.io/tree/d42d63334016d381cd350744c13b9fe64b54c5bb/projects/file-manager-ai) uses consented extension categories and optional session request counts. The user can build a pack manually with no folder access or learning. There is no second process watcher. App launch observations remain in the Manager.

## Zasady / guardrails

- Do not persist or transmit the app inventory, process list, window titles, file paths or file contents. No monitoring by default. Windows Smart Usage is a separate, explicit session-only opt-in (see below); Android has no usage-access request. Local opt-in feedback persists only a bounded set of validated catalogue IDs via `SmartFeedback.Normalize`, with reset. Use no-backup application storage on Android.
- Present alternatives separately from missing capabilities. An alternative is optional and never uninstalls or replaces other vendors' software.
- For installation, resolve IDs against the current verified catalogue, recheck hardware/release readiness, present the exact package list and obtain consent. Use the existing verified installer pipeline; never execute commands or URLs from hints or preferences.
- New Android Intelligence surfaces remain read-only. No new APK delivery path or permissions under the [release hold](https://github.com/jkusa87-art/Paker-Menedzer/issues/4); preserve signing and identity. Windows preview is not latest/stable.
- UI: PakerSoft palette, accessible controls, explicit consent, PL/EN with existing language handling; do not present heuristic scores as calibrated probabilities.


## Smart Usage v1 — Windows / lokalne preferencje

The reviewed [SmartUsage.cs](https://github.com/jkusa87-art/Paker-Menedzer/blob/7ee4d695039a86e0e2db26d6a6326e6fc2fb318b/Shared/SmartUsage.cs) and [Windows consent UI](https://github.com/jkusa87-art/Paker-Menedzer/blob/7ee4d695039a86e0e2db26d6a6326e6fc2fb318b/PakerMenedzer/SmartUsageUi.cs) add optional, approximate capability totals. This is not a history of application launches or a general application tracker. No raw executables, window names, file names, content, identifiers of external apps or exact event times are stored.

- Default off; deliberate, session-scoped consent, prominently visible active indicator, Stop and Delete. Never restart on launch. Stop on close. Only a recognized foreground capability while the current session is active, with recent input; do not infer occupation or identity.
- DateOnly UTC day + allowlisted capability ID + approximate seconds + sample count. Local file only; 90-day normalization window and 256 KiB cap. Read/use the aggregates in recommendations only after separate permission. Reports display 7/30/90-day estimated duration and active days, not exact use.
- SDK integrations must not start a parallel watcher, export the history, use it for ads, or request Android usage access. Ask before sharing a local capability snapshot with a local assistant. Declining must not impede file management or catalogue installation.
- File Manager integration: only after an explicit user action, convert an approved type/operation into a capability signal, with no path or filename. User confirms profile before recommendations; use verified catalogue IDs for install. The RC2 source exports only reviewed IDs. Stable publication remains separate.

```csharp
// Optional aggregate use: make this call only after separate consent.
var evidence = SmartUsage.Preferences(localValidatedDailyRows, DateOnly.FromDateTime(DateTime.UtcNow));
var proposedProfiles = evidence.Select(e => e.ProfileId);
// Display editable suggestions; do not install automatically.
```

Tests: [Manager integration CI](https://github.com/jkusa87-art/Paker-Menedzer/actions/runs/50757009285) completed successfully, including 501 integrity checks, 423 assistant checks, Windows repair path tests and Android debug compile. This verifies the referenced source, not a production APK or physical Play Protect acceptance.


## SDK preview package / pakiet programistyczny

Source: [Paker.Sdk.csproj](https://github.com/jkusa87-art/Paker-Menedzer/blob/7ee4d695039a86e0e2db26d6a6326e6fc2fb318b/sdk/Paker.Sdk/Paker.Sdk.csproj). Build using `dotnet pack sdk/Paker.Sdk/Paker.Sdk.csproj -c Release`. Use a project reference or a verified local copy of `PakerSoft.Intelligence.0.1.0-preview.1.nupkg`, not an unverified remote feed. No background collection or automatic installation comes with this reference.

`SmartUsage.Preferences` ranks local evidence by distinct days and recent time; it requires repeated activity (two distinct days, at least 60 seconds total and recent activity) or 300 seconds in the most recent seven days. It returns evidence rather than occupation, identity or a probability. The host displays reasons and asks for agreement before preselecting editable profiles. Invalid daily sums over 24 hours and impossible per-sample durations are discarded. No change to the on-disk format.


### File Manager 0.9.0-alpha.2 test evidence

[CI run 50761115461](https://github.com/jkusa87-art/jkusa87-art.github.io/actions/runs/50761115461) succeeded on the pinned File Manager preview source. The build replaced Electron Builder 26.18.1 with pinned pre-release 27.0.0-alpha.18, retained Electron 45.8.2, and the generated npm lockfile reports zero findings in npm audit at the time of this run. 39 unit/integration tests and both local-consent UI simulations passed. The hosted Windows machine installed alpha.1, upgraded to alpha.2, preserved registry identity, directory and synthetic app data, then uninstalled without deleting its synthetic data. Android debug APK identity and permission checks passed. Test artifacts only: Windows is unsigned and Android uses a debug key; no public stable installer or Play Protect acceptance is claimed. npm audit is not an exhaustive audit of the Electron/Chromium runtime.

## Pakiety aplikacji Paker / SmartWorkspace format 1

Zestaw zawiera dokładnie dwa pola. Pole `format` ma wartość 1, a `apps` zawiera identyfikatory zatwierdzone przez użytkownika. Nie dodawaj ścieżek, danych statystycznych, komend ani adresów instalatorów. Do zapisu stosuj rozszerzenie `.pakerpack.json`. Nie zaznaczaj żadnej aplikacji bez decyzji użytkownika.

```js
// Pass rows from the host's validated catalogue for the target platform.
const pack = PakerSmartPack.encodePack(['office', 'pdf-reader'], catalogRows);
// Save only via an explicit system picker. The SDK performs no I/O.
```

The [JavaScript pack helper](smart-pack.js) emits only the version and selected IDs. Source catalogue rows may contain translated names and other metadata. Only the ID allowlist is used. Import with the existing .NET SDK after the user picks a document.

```csharp
var ids = SmartWorkspace.DecodePack(SmartWorkspace.ReadPack(stream));
var review = SmartWorkspace.ResolvePack(ids, currentVerifiedApps);
// Apply hardware and local exclusion rules. Revalidate at confirmation.
```

The [Windows Smart Migration review](https://github.com/jkusa87-art/Paker-Menedzer/pull/36) filters hidden recommendations, checks availability and requires the user to choose packages. A second check runs before installation. The [Android review](https://github.com/jkusa87-art/Paker-Menedzer/pull/34) supports a session-only list with no APK action. [Provider read limits](https://github.com/jkusa87-art/Paker-Menedzer/pull/35) prevent concurrent reads if a document provider stops responding. Android changes are in source only and respect the release hold.

[Cross-platform checks](https://github.com/jkusa87-art/jkusa87-art.github.io/actions/runs/50773838519) used the published .NET package and verified 20 application mappings, 23 signals and 12 packs. [Android instrumentation](https://github.com/jkusa87-art/jkusa87-art.github.io/actions/runs/50773838557) checked a debug RC1 to RC2 upgrade and checked rapid Back/reopen and compared a pack created by the native system picker with the expected SDK bytes. This is separate from production signing, a physical device test and Play Protect verification.

## Dynamiczny katalog i zestawy offline

Wpis w `apps.json` może zawierać `smartCapabilities`. Każda wartość musi odpowiadać zastosowaniu obsługiwanemu przez SDK. Wpisy Monitor (`hardware`), Speedtest (`network`) i IPTV (`video-stream`) rozszerzają katalog na Windows i Androidzie. Gdy inne narzędzie zaspokaja daną potrzebę, pokaż propozycję tylko jako opcjonalną alternatywę. Odfiltruj ukryte pozycje przed utworzeniem listy, przed importem zestawu i przed instalacją. Dostępność instalatora zależy od weryfikacji wydania dla bieżącej platformy.

[Menedżer plików](https://github.com/jkusa87-art/File-Manager-AI-by-Paker/tree/3765e275fa9610c6a4f0298b415b62b6e5c45828) dostarcza ograniczony katalog offline. [Test zgodności z SDK](https://github.com/jkusa87-art/File-Manager-AI-by-Paker/actions/runs/50777536502) obejmuje 23 aplikacje, 23 sygnały i 12 zestawów. Kompilacja weryfikuje sumę SHA-256 źródła i porównuje lokalne pozycje z katalogiem. Interfejs pozostaje offline. Plik M3U wskazuje na IPTV. Program nie musi czytać adresów kanałów.

The [Windows 1.3.13 preview](https://github.com/jkusa87-art/Paker-Menedzer/releases/tag/v1.3.13-preview.1) imports reviewed sets. [Both direct upgrade tests](https://github.com/jkusa87-art/Paker-Menedzer/actions/runs/50776838521) used the published installer and the stable 1.2.25 baseline. The preview has no production Authenticode signature. Android import remains a source-only review feature. A pack contains no release URL and cannot authorize installation.
