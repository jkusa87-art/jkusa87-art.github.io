"""Read-only check of the public distribution contract. Never installs binaries."""
import argparse
from concurrent.futures import ThreadPoolExecutor
import json
import os
from pathlib import Path
import re
from urllib.request import Request, build_opener, HTTPRedirectHandler

REPO = re.compile(r"jkusa87-art/[a-zA-Z0-9][a-zA-Z0-9_.-]{0,99}", re.I)
TAG = re.compile(r"[vV]?[0-9]+\.[0-9]+(?:\.[0-9]+){0,2}")
ASSET = re.compile(r"[a-zA-Z0-9][a-zA-Z0-9_.-]{0,199}")
DIGEST = re.compile(r"sha256:[0-9a-f]{64}", re.I)
EXTENSIONS = {"Windows": ".exe", "Android": ".apk", "linux": ".AppImage", "mac-arm": ".dmg", "mac-x86": ".dmg"}


def targets(catalog):
    if catalog["format"] != 1:
        raise ValueError("Unsupported catalog format")
    ids = set()
    for app in catalog["apps"]:
        ident = app["id"]
        if ident.casefold() in ids:
            raise ValueError(f"Duplicate app ID: {ident}")
        ids.add(ident.casefold())
        repo = app.get("repo")
        entries = [("Windows", repo, app.get("asset"))]
        android = app.get("android")
        if android:
            if not android.get("asset"):
                raise ValueError(f"{ident}: explicit Android asset required")
            entries.append(("Android", android.get("repo") or repo, android["asset"]))
        entries.extend((platform, repo, name) for platform, name in app.get("downloads", {}).items())
        for platform, repo, name in entries:
            if not name:
                continue
            if not isinstance(repo, str) or not REPO.fullmatch(repo):
                raise ValueError(f"{ident}: invalid repository for {platform}")
            ext = EXTENSIONS.get(platform)
            if not ext or not isinstance(name, str) or not ASSET.fullmatch(name.replace("{version}", "1.0.0")) or not name.lower().endswith(ext.lower()):
                raise ValueError(f"{ident}: invalid asset for {platform}")
            yield ident, platform, repo, name


def check_release(repo, template, release):
    tag = release.get("tag_name", "")
    if not TAG.fullmatch(tag) or release.get("draft") is not False or release.get("prerelease") is not False:
        return tag, template, "not a stable release"
    name = template.replace("{version}", tag.lstrip("vV"))
    matching = [a for a in release.get("assets", []) if a.get("name") == name]
    if len(matching) != 1:
        return tag, name, "asset missing or ambiguous"
    asset = matching[0]
    expected_url = f"https://github.com/{repo}/releases/download/{tag}/{name}"
    if asset.get("browser_download_url") != expected_url or asset.get("state") != "uploaded":
        return tag, name, "asset URL/state mismatch"
    size = asset.get("size")
    if type(size) is not int or size <= 0 or not DIGEST.fullmatch(asset.get("digest") or ""):
        return tag, name, "missing size or SHA-256"
    return tag, name, "OK"


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


def latest(repo):
    headers = {"Accept": "application/vnd.github+json", "User-Agent": "Paker-catalog-audit"}
    if os.environ.get("GITHUB_TOKEN"):
        headers["Authorization"] = "Bearer " + os.environ["GITHUB_TOKEN"]
    request = Request(f"https://api.github.com/repos/{repo}/releases/latest", headers=headers)
    with build_opener(NoRedirect()).open(request, timeout=20) as response:
        payload = response.read(4 * 1024 * 1024 + 1)
        if len(payload) > 4 * 1024 * 1024:
            raise ValueError("Release metadata too large")
        return json.loads(payload)


def audit(catalog, fetch=latest):
    checks = list(targets(catalog))
    repos = sorted({entry[2] for entry in checks})
    def get(repo):
        try:
            return repo, fetch(repo), None
        except Exception as exc:
            return repo, None, type(exc).__name__
    with ThreadPoolExecutor(max_workers=4) as executor:
        releases = {repo: (release, error) for repo, release, error in executor.map(get, repos)}
    results = []
    for ident, platform, repo, name in checks:
        release, error = releases[repo]
        tag, asset, status = ("", name, "metadata unavailable: " + error) if error else check_release(repo, name, release)
        results.append({"id": ident, "platform": platform, "repo": repo, "tag": tag, "asset": asset, "status": status})
    return results


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--catalog", type=Path, default=Path("apps.json"))
    parser.add_argument("--json", type=Path)
    args = parser.parse_args()
    results = audit(json.loads(args.catalog.read_text(encoding="utf-8-sig")))
    for result in results:
        print(f"{result['status']:30} {result['id']} {result['platform']} {result['tag']} {result['asset']}")
    if args.json:
        args.json.write_text(json.dumps(results, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    good = sum(r["status"] == "OK" for r in results)
    print(f"Verified metadata: {good}/{len(results)}")
    raise SystemExit(0 if results and good == len(results) else 1)


if __name__ == "__main__":
    main()
