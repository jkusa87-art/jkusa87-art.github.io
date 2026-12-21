# Beta.1: physical Windows startup and display correction

- The user's Windows 11 screenshot confirms the previous unsigned EXE candidate installed and launched without requiring an external Python launcher. It also exposed a clipped sidebar footer; it does not prove a full security scan or production signature.
- Conservative work-area sizing and a safer minimum width on compact screens are implemented in `Ochrona-AI-beta1-release-candidate-v5.diff`. The experimental scroll wrapper was rejected because normal-window Tk 9 visual checks timed out. It is not in this candidate.
- Exact build commit `05d77b8e455aa80216d29d3135576e10e3f8e8e7`, source tree SHA-256 `505cdb40025f6bb65c691aa28ec075577b1fb6a8e37a9b20939cd233434fc8b0`, diff SHA-256 `5c0d618076809b46de58cd1e7c7b833b75e9590130d5026522e808bf4e1e4781`.
- [Completed run 50774556167](https://github.com/jkusa87-art/jkusa87-art.github.io/actions/runs/50774556167): both jobs success, 435 tests executed (428 passed, 7 skipped). Source startup, visible scan, work-area containment on Windows/Tk 9, all 14 language and 3 theme checks, screenshots, unsigned test installer build, installed scan, same-channel reinstall and non-destructive uninstall, MSIX integrity validation passed.
- [Windows x64 test-only setup artifact](https://github.com/jkusa87-art/jkusa87-art.github.io/actions/runs/50774556167/artifacts/17426610922); ZIP hash `5b0cf65de1f05f4986664f9593f1f1ace148fc66b7600877796e55e3cfa4696b`. Still unsigned, not a production release.
- The compact work-area calculations were verified for a 1280x720 logical full-HD/150% simulation. Actual DPI behavior on the user's display remains to be confirmed after installing this exact candidate. Very small work areas may still require further UI adaptations.
- Version remains 0.20.0-beta.1. No changes to scan logic, other engines, Android, existing i18n or public catalog. No production signature, stable release or Store submission.

## Physical device follow-up

- A follow-up screenshot of beta.1 shows the complete application window, including sidebar footer and results table, above the Windows taskbar.
- Folder scan reached a final partial status: 369 result entries, 366 files with SHA-256, 366 unknown, 3 incomplete/skipped, 0 detections, 0 flagged for review. The visible coverage warning correctly states that unknown is not a safety verdict.
- This confirms practical folder scanning and presentation on a physical Windows machine. The exact executable hash, enabled engines, signature database freshness and the reason for the three partial entries were not independently verified. Evidence is aggregate only; no file paths, screenshots, hashes of user files or personal contents were uploaded.
- Next gate: inspect the Engines and databases view; verify an actual active engine with current signatures and use non-sensitive local test fixtures. Keep existing protection enabled. No stable release or detection-efficacy claim.
