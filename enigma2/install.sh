#!/bin/sh
# Programy Paker na dekodery Enigma2 – instalacja jednym poleceniem:
#   wget -qO- https://pakersoft.com/enigma2/install.sh | sh                  menedżer aplikacji
#   wget -qO- https://pakersoft.com/enigma2/install.sh | sh -s radio iptv    wybrane programy
#   wget -qO- https://pakersoft.com/enigma2/install.sh | sh -s all           wszystko
# Nazwy: manager radio iptv video ip-scanner remote
site=https://pakersoft.com/enigma2
ext=/usr/lib/enigma2/python/Plugins/Extensions
if [ ! -d $ext ]; then
	echo "To nie jest dekoder z Enigma2. / This is not an Enigma2 receiver."
	exit 1
fi
t=/tmp/paker-instalacja.$$
mkdir "$t" || exit 1
trap 'rm -rf "${t:?}"' 0
trap 'exit 1' 1 2 15
get() { wget -qO "$1" "$2" && [ -s "$1" ] || { command -v curl >/dev/null 2>&1 && curl -fsSL -o "$1" "$2"; }; }
if ! get "$t/lista" "$site/pakiety.txt"; then
	echo "Brak polaczenia z pakersoft.com. Sprawdz internet i date w dekoderze."
	echo "Cannot reach pakersoft.com. Check the internet connection and the receiver's date."
	exit 1
fi
[ $# -gt 0 ] || set -- manager
[ "$1" = all ] && set -- $(cut -d' ' -f1 "$t/lista")
ok=; bad=
for id in "$@"; do
	line=$(grep "^$id " "$t/lista" | head -n 1)
	url=$(echo "$line" | cut -d' ' -f2); sum=$(echo "$line" | cut -d' ' -f3); have=
	if [ -z "$line" ]; then echo "Nieznany program / Unknown program: $id"; bad="$bad $id"; continue; fi
	echo "== $id"
	if ! get "$t/program.ipk" "$url"; then echo "Nie udalo sie pobrac. / Download failed."; bad="$bad $id"; continue; fi
	if command -v sha256sum >/dev/null 2>&1; then have=$(sha256sum "$t/program.ipk" | cut -d' ' -f1)
	else for p in python3 python; do command -v $p >/dev/null 2>&1 && have=$($p -c 'import hashlib,sys;print(hashlib.sha256(open(sys.argv[1],"rb").read()).hexdigest())' "$t/program.ipk") && break; done; fi
	if [ "$have" != "$sum" ]; then echo "Plik jest uszkodzony, pomijam. / Damaged file, skipped."; bad="$bad $id"; continue; fi
	if command -v opkg >/dev/null 2>&1; then opkg install --force-reinstall "$t/program.ipk"; else dpkg -i "$t/program.ipk"; fi
	if [ $? -eq 0 ]; then ok="$ok $id"; else bad="$bad $id"; fi
done
echo
if [ -n "$ok" ]; then
	echo "Zainstalowano:$ok"
	echo "Uruchom ponownie interfejs dekodera (Restart GUI), potem Menu > Wtyczki."
	echo "Installed:$ok. Restart the receiver's GUI, then Menu > Plugins."
fi
if [ -n "$bad" ]; then echo "Nie zainstalowano / Not installed:$bad"; exit 1; fi
