#!/bin/sh
# Programy Paker na dekodery Enigma2 – instalacja jednym poleceniem:
#   wget -qO- https://pakersoft.com/enigma2/install.sh | sh                  menedżer aplikacji
#   wget -qO- https://pakersoft.com/enigma2/install.sh | sh -s radio iptv    wybrane programy
#   wget -qO- https://pakersoft.com/enigma2/install.sh | sh -s all           wszystko
# Nazwy: manager radio iptv video ip-scanner wifi-scanner remote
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
get() { wget -O "$1" "$2" && [ -s "$1" ] || { command -v curl >/dev/null 2>&1 && curl -fsSL -o "$1" "$2" && [ -s "$1" ]; }; }
# On older images opkg can defer postinst. Ensure IPTV's editable file
# exists after the package manager reports success, without replacing playlists.
ensure_iptv_config() (
	d='/etc/enigma2/pakeriptv'
	old='/etc/enigma2/Iptv by Paker/playlists.txt'
	[ -f "$old" ] || old='/etc/Iptv by Paker/playlists.txt'
	f="$d/playlists.txt"
	umask 077
	mkdir -p "$d" || exit 1
	if [ ! -f "$f" ]; then
		[ ! -e "$f" ] && [ ! -L "$f" ] || exit 1
		if [ -f "$old" ]; then
			(set -C; cat "$old" > "$f") || exit 1
		else
			(set -C; printf '%s\n' '# IPTV by Paker: one M3U URL per line, or paste a complete M3U playlist.' > "$f") || [ -f "$f" ] || exit 1
		fi
	fi
	[ -f "$f" ] || exit 1
	printf 'Listy IPTV / IPTV playlists: %s\n' "$f"
)
# A fresh catalog avoids stale package versions in HTTP caches.
if ! get "$t/lista" "$site/pakiety.txt?t=$(date +%s)"; then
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
	echo "== $id ($url)"
	if ! get "$t/program.ipk" "$url"; then echo "Nie udalo sie pobrac. / Download failed."; bad="$bad $id"; continue; fi
	if command -v sha256sum >/dev/null 2>&1; then have=$(sha256sum "$t/program.ipk" | cut -d' ' -f1)
	else for p in python3 python; do command -v $p >/dev/null 2>&1 && have=$($p -c 'import hashlib,sys;print(hashlib.sha256(open(sys.argv[1],"rb").read()).hexdigest())' "$t/program.ipk") && break; done; fi
	if [ "$have" != "$sum" ]; then echo "Plik jest uszkodzony, pomijam. / Damaged file, skipped."; bad="$bad $id"; continue; fi
	if command -v opkg >/dev/null 2>&1; then opkg install --force-reinstall "$t/program.ipk"; else dpkg -i "$t/program.ipk"; fi
	if [ $? -ne 0 ]; then bad="$bad $id"; continue; fi
	if [ "$id" = iptv ]; then
		settings="$ext/PakerIPTV/settings.py"
		version=$(sed -n "s/^VERSION = '\([^']*\)'$/\1/p" "$settings" 2>/dev/null)
		case "$url" in
			*'?v='*)
				expected=${url##*'?v='}; expected=${expected%-*}
				if [ "$version" != "$expected" ]; then
					echo "Nie potwierdzono aktualizacji IPTV do $expected (wersja: ${version:-?}). / IPTV version mismatch."
					bad="$bad $id"; continue
				fi
				;;
		esac
		[ -z "$version" ] || printf 'IPTV by Paker %s\n' "$version"
		if ! ensure_iptv_config; then
			echo "Nie udalo sie utworzyc pliku list IPTV. / Could not create the IPTV playlist file."
			bad="$bad $id"; continue
		fi
	fi
	ok="$ok $id"
done
echo
if [ -n "$ok" ]; then
	echo "Zainstalowano:$ok"
	echo "Installed:$ok"
fi
[ -z "$bad" ] || echo "Nie zainstalowano / Not installed:$bad"
restart_gui() {
	if command -v systemctl >/dev/null 2>&1 && systemctl cat enigma2 >/dev/null 2>&1; then systemctl restart enigma2
	else killall -9 enigma2 2>/dev/null || kill -9 $(pidof enigma2) 2>/dev/null; fi
}
if [ -n "$ok" ]; then
	# the script itself comes through stdin, so the answer is read from the terminal
	odp=
	if (: < /dev/tty) 2>/dev/null; then
		echo
		echo "=== RESTART GUI ==="
		while :; do
			printf 'Czy chcesz teraz zrestartowac GUI Enigma2? / Restart the GUI now? [t/n]: '
			read -r odp < /dev/tty || { odp=; echo; break; }
			case "$odp" in [TtYy]*|[Nn]*) break;; esac
		done
	fi
	case "$odp" in
		[TtYy]*)
			echo "Restartowanie GUI... / Restarting the GUI..."
			if restart_gui; then echo "GUI zrestartowane. / GUI restarted."
			else echo "Nie udalo sie, zrestartuj GUI w menu dekodera. / Failed, restart the GUI from the receiver's menu."; fi
			;;
		*)
			echo "Uruchom ponownie interfejs dekodera (Restart GUI), potem Menu > Wtyczki."
			echo "Restart the receiver's GUI, then Menu > Plugins."
			;;
	esac
fi
[ -z "$bad" ]
