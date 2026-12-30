#!/bin/sh
# Menedżer aplikacji Paker na dekodery Enigma2 – instalacja jednym poleceniem:
#   wget -qO- https://pakersoft.com/enigma2/install.sh | sh
set -e
f=/tmp/paker-manager.ipk
if [ ! -d /usr/lib/enigma2/python/Plugins/Extensions ]; then
	echo "To nie jest dekoder z Enigma2. / This is not an Enigma2 receiver."
	exit 1
fi
wget -qO "$f" https://pakersoft.com/enigma2/Paker-Menedzer-Enigma2.ipk || { echo "Nie udalo sie pobrac pliku. / Download failed."; rm -f "$f"; exit 1; }
if command -v opkg >/dev/null 2>&1; then opkg install --force-reinstall "$f"; else dpkg -i "$f"; fi
rm -f "$f"
echo
echo "Gotowe. Uruchom ponownie interfejs dekodera, potem Menu > Wtyczki > Menedzer aplikacji Paker."
echo "Done. Restart the receiver's GUI, then Menu > Plugins > Paker App Manager."
