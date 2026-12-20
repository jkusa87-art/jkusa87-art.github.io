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

Archive SHA-256: e4abafd9fb8470014f8e19a82fe7abd87306207e4e050b66c8247b998ee4a2c7
