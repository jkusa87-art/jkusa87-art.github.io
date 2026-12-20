# Test report (2026-12-20)
Version 0.3.0-alpha.1, Node v24.24.0, Linux environment.
19 tests passed: 13 previous tests, plus folder summary, duplicate grouping using SHA-256, budget/invalid hash handling, real desktop hashing, cancellation, real identical-content file grouping without deletion.
JS syntax checks passed.
Not executed: Electron/Windows installer build, Android build, interactive UI, Android SAF hashing, signature/install verification, actual GitHub workflow (repository missing).
Test workflow has no publishing or production signing steps. Known desktop relocation and SAF limitations remain; not for important data until device tests.
