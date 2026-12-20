#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p packaged
for id in "$@"; do
 d="frames/$id"
 if [ "$(find "$d" -name '*.png' | wc -l)" -ne 6 ]; then echo "Missing frames: $id"; exit 1; fi
 # Preserve the rendered geometry and transparency; optimize web and native formats.
 magick "$d/00.png" -strip -define png:compression-level=9 "packaged/$id-premium.png"
 magick -delay 20 "$d"/{00,01,02,03,04,05}.png -loop 1 -define webp:method=4 -quality 76 "packaged/$id-premium-anim.webp"
 magick -delay 20 "$d"/{00,01,02,03,04,05}.png -resize 128x128 -alpha on -colors 128 -loop 1 "packaged/$id-premium-anim.gif"
done
