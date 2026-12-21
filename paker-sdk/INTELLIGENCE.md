# Paker Intelligence — kontrakt integracji / integration contract

Status: stable-base integration candidate (Manager PR #30); not a stable distribution or standalone SDK package. Windows preview 1.3.11 is gated on separate upgrade tests.
Source reviewed in [Paker-Menedzer, pinned commit 2179953](https://github.com/jkusa87-art/Paker-Menedzer/blob/2179953debf9ceb801b1b13ef994ebed4c09b6e8/Shared/IntelligenceEngine.cs). It reuses the platform-neutral `Paker.Intelligence` rules and the catalogue ID validator in `Shared/ReleaseIntegrity.cs`. Keep both dependencies pinned and run the [contract regression suite](https://github.com/jkusa87-art/Paker-Menedzer/tree/2179953debf9ceb801b1b13ef994ebed4c09b6e8/tests/ReleaseIntegrity) before redistributing. Existing contract version 1 gains additive helpers; no wire-format changes.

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

File Manager integration should pass only an approved capability/profile signal from an explicitly user-initiated file action, never the filename, path or content. There is no separate File Manager repository available in the linked account at review time; this is an integration contract, not a deployed File Manager feature.

## Zasady / guardrails

- Do not persist or transmit the app inventory, process list, window titles, file paths or file contents. No monitoring by default. Windows Smart Usage is a separate, explicit session-only opt-in (see below); Android has no usage-access request. Local opt-in feedback persists only a bounded set of validated catalogue IDs via `SmartFeedback.Normalize`, with reset. Use no-backup application storage on Android.
- Present alternatives separately from missing capabilities. An alternative is optional and never uninstalls or replaces other vendors' software.
- For installation, resolve IDs against the current verified catalogue, recheck hardware/release readiness, present the exact package list and obtain consent. Use the existing verified installer pipeline; never execute commands or URLs from hints or preferences.
- New Android Intelligence surfaces remain read-only. No new APK delivery path or permissions under the [release hold](https://github.com/jkusa87-art/Paker-Menedzer/blob/2179953debf9ceb801b1b13ef994ebed4c09b6e8/ANDROID_RELEASE_HOLD.md); preserve signing and identity. Windows preview is not latest/stable.
- UI: PakerSoft palette, accessible controls, explicit consent, PL/EN with existing language handling; do not present heuristic scores as calibrated probabilities.


## Smart Usage v1 — Windows / lokalne preferencje

The reviewed [SmartUsage.cs](https://github.com/jkusa87-art/Paker-Menedzer/blob/2179953debf9ceb801b1b13ef994ebed4c09b6e8/Shared/SmartUsage.cs) and [Windows consent UI](https://github.com/jkusa87-art/Paker-Menedzer/blob/2179953debf9ceb801b1b13ef994ebed4c09b6e8/PakerMenedzer/SmartUsageUi.cs) add optional, approximate capability totals. This is not a history of application launches or a general application tracker. No raw executables, window names, file names, content, identifiers of external apps or exact event times are stored.

- Default off; deliberate, session-scoped consent, prominently visible active indicator, Stop and Delete. Never restart on launch. Stop on close. Only a recognized foreground capability while the current session is active, with recent input; do not infer occupation or identity.
- DateOnly UTC day + allowlisted capability ID + approximate seconds + sample count. Local file only; 90-day normalization window and 256 KiB cap. Read/use the aggregates in recommendations only after separate permission. Reports display 7/30/90-day estimated duration and active days, not exact use.
- SDK integrations must not start a parallel watcher, export the history, use it for ads, or request Android usage access. Ask before sharing a local capability snapshot with a local assistant. Declining must not impede file management or catalogue installation.
- File Manager integration: only after an explicit user action, convert an approved type/operation into a capability signal, with no path or filename. User confirms profile before recommendations; use verified catalogue IDs for install. No implementation claim for inaccessible File Manager source.

```csharp
// Optional aggregate use: make this call only after separate consent.
var proposedProfiles = SmartUsage.SuggestProfiles(localValidatedDailyRows, DateOnly.FromDateTime(DateTime.UtcNow));
// Display editable suggestions; do not install automatically.
```

Tests: [Manager integration CI](https://github.com/jkusa87-art/Paker-Menedzer/actions/runs/50755751652) completed successfully, including 493 integrity checks, 423 assistant checks, Windows repair path tests and Android debug compile. This verifies the referenced source, not a production APK or physical Play Protect acceptance.
