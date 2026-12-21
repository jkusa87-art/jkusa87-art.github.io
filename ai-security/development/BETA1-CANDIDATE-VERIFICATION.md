# Ochrona AI by Paker – beta.1, candidate verification

Status: technical Windows test candidate, **not approved for stable release or automatic distribution**.

- Version unchanged: `0.20.0-beta.1`.
- Exact GitHub build commit: `7d9da0d92c1c73e36c3831b4f92f1c04240ed741`.
- [Completed GitHub Actions run 50765717043](https://github.com/jkusa87-art/jkusa87-art.github.io/actions/runs/50765717043): both jobs success.
- Base archive SHA-256: `ff29b502fd379c71996a8855c7cb43435833eb1343a4bc12f7bb87363987e53a`.
- Candidate patch: `Ochrona-AI-beta1-release-candidate-v2.diff`, SHA-256 `11a5818930e6eea4d2e0837f02c9a473d22a8571968e5597ae4cacf0db3260a7`.
- Verified tree (229 files): `d3a4eb93298155023262dfe7f3200567ad9f899c4895f9a65d60de3d9a1c1bd1`.
- Source ZIP SHA-256 (deterministic ZIP_STORED): `1cd54b9b9732feaecb52f1947c69240f047bb0fcfcdd08ef541e08180c173038`.

## Windows gate
- 431 tests executed; 424 passed, 7 skipped.
- Source on Windows Python 3.15.3/Tk 9: startup, real harmless GUI file scan, coverage status, all 14 language/3 theme checks and screenshots passed.
- Bundled YARA, vault and ClamAV synthetic tests; installed app smoke; same-channel reinstall and non-destructive uninstall passed.
- NSIS and MSIX test packages built; MakeAppx and exact MSIX content validation passed. Artifacts remain unsigned test-only.
- No new live FreshClam attempt; prior live attempt and physical offline database test remain separate evidence.
- This is not an independent malware detection efficacy assessment.

## Remaining release gates
1. Windows: genuine Partner Center product identity and publisher (or verified trusted production code signing for EXE), signed package/Store installation and physical Windows 11 check with the exact candidate.
2. Android: production certificate continuity, physical device install/update, Play Protect and consent/privacy handling. Earlier emulator/debug checks are not equivalent to a physical signed build.
3. Review security, privacy, licensing and actual effectiveness; keep current system protection enabled. Publish only verified platform-specific artifacts with accurate beta description. Do not populate automatic Paker Manager downloads with the test-only artifacts.

Core scan implementation, Android source and existing i18n data unchanged by this UI candidate. The redesigned UI adds its own presentation copy. No release, Store submission or production signature was created during this run.
