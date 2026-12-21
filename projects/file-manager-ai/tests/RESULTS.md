# Test report (2026-12-20)
Version 0.3.0-alpha.1, Node v24.24.0, Linux environment.
19 tests passed: 13 previous tests, plus folder summary, duplicate grouping using SHA-256, budget/invalid hash handling, real desktop hashing, cancellation, real identical-content file grouping without deletion.
JS syntax checks passed.
Not executed: Electron/Windows installer build, Android build, interactive UI, Android SAF hashing, signature/install verification, actual GitHub workflow (repository missing).
Test workflow has no publishing or production signing steps. Known desktop relocation and SAF limitations remain; not for important data until device tests.

## Preview alpha.1 on GitHub Actions (run 50605491490)
Core tests and Android debug build, APK identity, signature and prohibited-permission checks passed. Windows stopped at npm audit (3 high and 12 moderate findings). No Windows installer was created. Android debug APK is not a production release.

## Alpha.2 dependency correction
Electron 45.8.2; tar 8.0.2 override; package-lock.json committed. Local npm audit --audit-level=high exited 0 with 12 moderate findings, no high/critical findings. Windows packaging and device interaction still require verification. The tar major-version override needs build compatibility testing.

## Alpha.2 (GitHub Actions 50605780941)
Core, Windows test build and Android debug build passed, including audit gate, SHA-256, Android identity/signature/permissions checks. No device-install tests or production signing.

## Alpha 0.4.0-alpha.1
21 Node tests passed. Chromium smoke test using actual filesystem adapter and simulated Android bridge: panel switching, copy integrity, menu, independent tabs, numeric sorting, search, folder navigation, system back handler, English/Polish, dark/light and 320 px width. Not a real Android SAF or Electron/Windows runtime test.

## Alpha 0.5.0-alpha.1
27 Node tests passed, including multiselect cap, pinned queue destination, pause/resume, failure stops, exclusive copy and recursive scope, limits, cancellation. Chromium UI smoke with real filesystem adapter and simulated Android bridge passed on both viewports: multiselect, queue pause/resume, copy content, recursive search and navigate to parent, preceding regression scenarios, 320 px layout. Native Windows installer runtime and Android SAF device interaction remain untested. No production signing or release.

## Alpha 0.6.0-alpha.1
30 Node/Linux tests passed, including strict UTF-8/preview bounds, PNG dimension and animation rejection, native bounded reads and invalid/stale handles. Chromium smoke passed with real filesystem adapter and simulated Android bridge on desktop/mobile: literal HTML source rendered as text, JPEG preview, SHA-256, system Back and close cleanup, previous regressions and 320 px layout. JS syntax and Git diff checks passed. Real Android SAF and Windows runtime remain untested.

## Alpha 0.7.0-alpha.1
33 Node/Linux tests passed: adjacent recovery folder, original bytes and name restoration, manual recovery after restart, collision protection and retry, invalid/stale handles, unsupported hardlinks, modified recovered files. Chromium smoke passed desktop and simulated Android bridge: cancellation, confirmed trash and restore, Android action hidden and previous regressions. JS syntax and Git diff checks passed. No native Windows/Android runtime test.

## Alpha 0.8.0-alpha.1
37 Node/Linux tests passed: prefix/suffix/numbering, extensions, invalid names, conservative collisions, native preflight, same-parent enforcement, stale and multiply linked files, preserved bytes, injected late collision and partial execution reporting. Chromium smoke passed desktop and simulated Android bridge: live preview, conflict disables apply, Back cancels without writes, confirmed suffix rename, Android action hidden and prior regressions. JS syntax and Git diff checks passed. No native Windows/Android runtime test.

## 0.9.0-rc.2
- [SDK and platforms](https://github.com/jkusa87-art/jkusa87-art.github.io/actions/runs/50771379682) at 52af9f9. The published PakerSoft.Intelligence package accepted 20 app IDs, 23 capability mappings and 12 packs under contract 1. Windows alpha.2 to RC2 preserved user-data markers and HKCU registration. App and uninstaller lifecycle verified. The unsigned installer was rejected by the production validator.
- [Android 15 debug instrumentation](https://github.com/jkusa87-art/jkusa87-art.github.io/actions/runs/50771919365) at addf6d1. Same ephemeral debug key for RC1 and RC2. The app retained its private marker after update. The WebView opened the pack dialog with no default choices, handled Back and saved exactly the expected office pack via the system picker. This does not test Play Protect or a production signing certificate.
- Local Node suite covers 47 checks including native export constraints, duplicate names and package privacy. Browser smoke covers a real local filesystem adapter and a simulated Android bridge. Use the workflow on the final revision for current results.
