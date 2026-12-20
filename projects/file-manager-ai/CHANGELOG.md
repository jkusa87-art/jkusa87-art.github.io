# 0.2.0-alpha.1 (source only)
- Verified-copy implementation using SHA-256 in both adapters.
- Stable identity checks for desktop selected file/folder handles.
- Desktop single-file same-volume rename and move, exclusive destination and last-operation undo.
- Localized confirmation dialog and clipboard status; Android back closes the dialog before navigating.
- Android move/rename/undo deliberately disabled until provider testing.
- 13 Node/Linux tests passed; not a native build or distribution release.

# 0.3.0-alpha.1 (source only)
- Read-only folder analysis with known total bytes and largest files.
- Bounded SHA-256 duplicate scan with partial results and cancellation between files.
- Narrow hash operation in both platform adapters; original files never removed.
- Localized analysis interface in 14 languages; planned catalog section Pliki.
- Test-build workflow for Node, Windows test installer, and Android debug APK; no stable release or signing secrets.
- 19 local Node/Linux tests; native builds remain unverified.
