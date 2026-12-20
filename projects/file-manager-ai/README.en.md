# File Manager AI by Paker
Source alpha 0.5.0-alpha.1, not a verified installation release. Shared HTML/CSS/JS, Electron filesystem adapter and Android Storage Access Framework adapter. Folder browsing, name filtering, folder creation and single-file copying. Local PL/EN rule-based search assistant only. See README.md for build instructions, security limitations and outstanding release gates. No network or broad storage permissions.

Desktop prototype adds same-volume single-file move/rename and session-only undo; checked on Linux, not Windows. Android move/rename remains disabled. Copy checksum verification is implemented in both adapters; Android has not been built or tested.

Read-only current-folder statistics and bounded duplicate scanning via SHA-256 added (no deletion). Limits: 256 MiB per file, 1 GiB per scan, up to 200 attempts. Test-only CI workflow builds a debug APK and Windows test installer without release publishing.
