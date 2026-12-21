# File Manager AI by Paker
Release candidate 0.9.0-rc.2. Stable installers are pending. Shared HTML/CSS/JS, Electron filesystem adapter and Android Storage Access Framework adapter. Folder browsing, name filtering, folder creation and single-file copying. Local PL/EN rule-based search assistant only. See README.md for build instructions, security limitations and outstanding release gates. No network or broad storage permissions.

Desktop prototype adds same-volume single-file move/rename and session-only undo; checked on Linux, not Windows. Android move/rename remains disabled. Copy checksum verification is implemented in both adapters; See tests/RESULTS.md for Windows upgrade and Android emulator coverage.

Read-only current-folder statistics and bounded duplicate scanning via SHA-256 added (no deletion). Limits: 256 MiB per file, 1 GiB per scan, up to 200 attempts. Test-only CI workflow builds a debug APK and Windows test installer without release publishing.

Choose Create app pack in the assistant to review platform-specific suggestions. Nothing is selected initially. Save a new .pakerpack.json file using the system picker. The format is compatible with PakerSoft.Intelligence 0.1.0-preview.1 and carries only catalogue IDs. Availability is resolved in Paker Manager. File Manager never downloads or installs a package.
