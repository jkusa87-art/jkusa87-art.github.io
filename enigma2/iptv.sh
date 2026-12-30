#!/bin/sh
# Dedicated IPTV installer. The shared installer checks the package checksum.
# Usage: wget -O- https://pakersoft.com/enigma2/iptv.sh | sh
set -e
url=https://pakersoft.com/enigma2/install.sh
tmp=$(mktemp -d /tmp/paker-iptv.XXXXXX) || exit 1
trap 'rm -rf "${tmp:?}"' 0
trap 'exit 1' 1 2 15
file="$tmp/install.sh"
if ! { wget -O "$file" "$url" && [ -s "$file" ]; }; then
    if ! { command -v curl >/dev/null 2>&1 && curl -fsSL -o "$file" "$url" && [ -s "$file" ]; }; then
        echo 'Nie udalo sie pobrac instalatora IPTV. / Could not download the IPTV installer.'
        exit 1
    fi
fi
sh "$file" iptv
