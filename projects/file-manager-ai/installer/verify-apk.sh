#!/usr/bin/env bash
set -euo pipefail
apk="$1"
expected_version="$2"
expected_code="$3"
expected_fingerprint="$4"
tools="$5"
[[ "$expected_fingerprint" =~ ^[0-9a-fA-F]{64}$ ]] || { echo "Invalid expected SHA-256 fingerprint" >&2; exit 1; }
[[ "$expected_code" =~ ^[1-9][0-9]*$ ]] || { echo "Invalid expected versionCode" >&2; exit 1; }
[[ -s "$apk" ]] || { echo "Missing APK" >&2; exit 1; }
# aapt returns actual manifest metadata; no filename-derived identities.
badging="$("$tools/aapt" dump badging "$apk")"
first="$(printf '%s\n' "$badging" | grep '^package: ')"
[[ "$first" == "package: name='io.github.jkusa87art.filemanager' versionCode='$expected_code' versionName='$expected_version'"* ]] || { echo "Unexpected package or version: $first" >&2; exit 1; }
permissions="$("$tools/aapt" dump permissions "$apk")"
# No requested permissions; skip aapt's package and optional declared-permission lines.
if printf '%s\n' "$permissions" | grep -Eq '^[[:space:]]*uses-permission'; then
  printf '%s\n' 'Unexpected requested permission' >&2
  exit 1
fi
certs="$("$tools/apksigner" verify --verbose --print-certs "$apk")"
# New apksigner versions prefix v3 fingerprints with "V3.0 Signer:".
[[ "$(printf '%s\n' "$certs" | grep -Fx 'Number of signers: 1')" == 'Number of signers: 1' ]] || { echo "Expected exactly one signer" >&2; exit 1; }
mapfile -t hashes < <(printf '%s\n' "$certs" | sed -nE 's/^(Signer #[0-9]+ |V[0-9]+\.[0-9]+ Signer: )certificate SHA-256 digest: ([[:xdigit:]]{64})$/\2/p' | tr '[:upper:]' '[:lower:]' | sort -u)
[[ "${#hashes[@]}" -eq 1 ]] || { echo "Expected exactly one SHA-256 certificate fingerprint" >&2; printf "%s\n" "$certs" >&2; exit 1; }
[[ "${hashes[0],,}" == "${expected_fingerprint,,}" ]] || { echo "Certificate SHA-256 mismatch" >&2; exit 1; }
if printf '%s\n' "$certs" | grep -qi 'Android Debug'; then
  printf '%s\n' 'Debug certificate refused' >&2
  exit 1
fi
python3 - "$apk" <<'PY'
import sys, zipfile
with zipfile.ZipFile(sys.argv[1]) as z:
    for f in ["index.html","catalog.js","app.js","core.js","style.css"]:
        assert z.read("assets/"+f), f
PY
printf '%s\n' 'PASS: expected package, exact version, no requested permissions and pinned non-debug certificate'
