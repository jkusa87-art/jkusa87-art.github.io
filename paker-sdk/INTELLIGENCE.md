# Paker Intelligence — kontrakt integracji / integration contract

Status: development preview 1.3.9, not a stable distribution or standalone SDK package.
Source reviewed in [Paker-Menedzer, pinned commit 398d6e1](https://github.com/jkusa87-art/Paker-Menedzer/blob/398d6e173c5683fbd48009e56e966f81d50a0ff6/Shared/IntelligenceEngine.cs). It reuses the platform-neutral `Paker.Intelligence` rules and the catalogue ID validator in `Shared/ReleaseIntegrity.cs`. Keep both dependencies pinned and run the [contract regression suite](https://github.com/jkusa87-art/Paker-Menedzer/tree/398d6e173c5683fbd48009e56e966f81d50a0ff6/tests/ReleaseIntegrity) before redistributing. Existing contract version 1 gains additive helpers; no wire-format changes.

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

- Do not persist or transmit the app inventory, process list, window titles, file paths or file contents. No background monitoring. Local opt-in feedback persists only a bounded set of validated catalogue IDs via `SmartFeedback.Normalize`, with reset. Use no-backup application storage on Android.
- Present alternatives separately from missing capabilities. An alternative is optional and never uninstalls or replaces other vendors' software.
- For installation, resolve IDs against the current verified catalogue, recheck hardware/release readiness, present the exact package list and obtain consent. Use the existing verified installer pipeline; never execute commands or URLs from hints or preferences.
- Android preview remains read-only. No APK delivery or new Android permissions under the [release hold](https://github.com/jkusa87-art/Paker-Menedzer/blob/398d6e173c5683fbd48009e56e966f81d50a0ff6/ANDROID_RELEASE_HOLD.md); preserve signing and identity. Windows preview is not latest/stable.
- UI: PakerSoft palette, accessible controls, explicit consent, PL/EN with existing language handling; do not present heuristic scores as calibrated probabilities.
