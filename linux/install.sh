#!/bin/sh
# Menedżer aplikacji Paker na Linuxa – instalacja jednym poleceniem, bez hasła administratora:
#   wget -qO- https://pakersoft.com/linux/install.sh | sh
set -e
[ "$(uname -m)" = x86_64 ] || { echo "Potrzebny komputer 64-bitowy x86. / A 64-bit x86 computer is required."; exit 1; }
d="${XDG_DATA_HOME:-$HOME/.local/share}/paker"
f="$d/Paker-Menedzer-Linux.AppImage"
u=https://github.com/jkusa87-art/Paker-Menedzer/releases/latest/download
get() { if command -v curl >/dev/null 2>&1; then curl -fsSL -o "$1" "$2"; else wget -qO "$1" "$2"; fi; }
mkdir -p "$d"
t="$(mktemp -d "$d/.instalacja-XXXXXX")"
trap 'rm -rf "$t"' EXIT
echo "Pobieram Menedzera aplikacji Paker… / Downloading Paker App Manager…"
get "$t/SHA256SUMS.txt" "$u/SHA256SUMS.txt"
get "$t/Paker-Menedzer-Linux.AppImage" "$u/Paker-Menedzer-Linux.AppImage"
(cd "$t" && grep ' [ *]Paker-Menedzer-Linux\.AppImage$' SHA256SUMS.txt > suma && sha256sum -c suma >/dev/null) || { echo "Plik jest uszkodzony, sprobuj ponownie. / The file is damaged, please try again."; exit 1; }
chmod 755 "$t/Paker-Menedzer-Linux.AppImage"
mv -f "$t/Paker-Menedzer-Linux.AppImage" "$f"
echo "Gotowe. Menedzer sam doda sie do menu programow. / Done. The manager adds itself to the app menu."
if [ -n "$DISPLAY$WAYLAND_DISPLAY" ]; then nohup "$f" >/dev/null 2>&1 & fi
