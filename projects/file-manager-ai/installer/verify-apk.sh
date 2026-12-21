#!/usr/bin/env bash
set -euo pipefail
apk="$1"
expected_version="$2"
expected_code="$3"
expected_fingerprint="$4"
tools="$5"
[[ "$expected_fingerprint" =~ ^[0-9a-fA-F]{64}$ ]]
[[ "$expected_code" =~ ^[1-9][0-9]*$ ]]
[[ -s "$apk" ]]
# aapt returns actual manifest metadata; no filename-derived identities.
badging="$("$tools/aapt" dump badging "$apk")"
first="$(printf '%s\n' "$badging" | head -n 1)"
[[ "$first" == "package: name='io.github.jkusa87art.filemanager' versionCode='$expected_code' versionName='$expected_version'"* ]]
permissions="$("$tools/aapt" dump permissions "$apk")"
# No requested permissions; skip aapt's package and optional declared-permission lines.
if printf '%s\n' "$permissions" | grep -Eq '^[[:space:]]*uses-permission'; then
  printf '%s\n' 'Unexpected requested permission' >&2
  exit 1
fi
certs="$("$tools/apksigner" verify --verbose --print-certs "$apk")"
mapfile -t hashes < <(printf '%s\n' "$certs" | sed -n 's/^Signer #[0-9]* certificate SHA-256 digest: //p')
[[ "${#hashes[@]}" -eq 1 ]]
[[ "${hashes[0],,}" == "${expected_fingerprint,,}" ]]
if printf '%s\n' "$certs" | grep -qi 'Android Debug'; then
  printf '%s\n' 'Debug certificate refused' >&2
  exit 1
fi
python3 - "$apk" <<'PY'
import sys, zipfile
with zipfile.ZipFile(sys.argv[1]) as z:
    for f in ["index.html","app.js","core.js","style.css"]:
        assert z.read("assets/"+f), f
PY
printf '%s\n' 'PASS: expected package, exact version, no requested permissions and pinned non-debug certificate'
