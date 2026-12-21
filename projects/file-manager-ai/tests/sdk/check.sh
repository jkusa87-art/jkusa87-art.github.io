#!/usr/bin/env bash
# Run from the File Manager project root. Only public, immutable inputs are read.
set -euo pipefail
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
mkdir "$tmp/feed"
pkg=PakerSoft.Intelligence.0.1.0-preview.1.nupkg
fetch() {
  local url="$1" file="$2" sha="$3"
  curl --proto '=https' --proto-redir '=https' --max-redirs 5 --connect-timeout 15 --max-time 90 --retry 2 --fail --location --silent --show-error --output "$file" "$url"
  printf '%s  %s\n' "$sha" "$file" | sha256sum --check -
}
fetch "https://github.com/jkusa87-art/Paker-Menedzer/releases/download/v1.3.12-preview.1/$pkg" \
      "$tmp/feed/$pkg" 60ca9032290996a49068d1d7673a30ac0c421046ac98dc0393c27d0bd6905f93
fetch https://raw.githubusercontent.com/jkusa87-art/jkusa87-art.github.io/6874a94bd13dd5f0805c769ab0403072627feb55/apps.json \
      "$tmp/catalog.json" 4b18d4d246e79dc62aa279869f17a6f8b4e44257247ff7e03e6917c3d03092c3
node tests/export-contract.cjs > "$tmp/contract.json"
cp tests/sdk/SdkInterop.csproj tests/sdk/Program.cs "$tmp/"
cd "$tmp"
# Isolated cache and a single local feed containing the verified release asset.
export DOTNET_CLI_TELEMETRY_OPTOUT=1 NUGET_PACKAGES="$tmp/packages"
printf '%s\n' '{"sdk":{"version":"8.0.100","rollForward":"latestFeature"}}' > global.json
dotnet restore SdkInterop.csproj --source "$tmp/feed"
dotnet run --project SdkInterop.csproj --configuration Release --no-restore -- contract.json catalog.json
