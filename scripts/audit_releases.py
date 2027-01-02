"""Read-only check of the public distribution contract. Never installs binaries."""
import argparse
from concurrent.futures import ThreadPoolExecutor
from functools import lru_cache
import json
import os
from pathlib import Path
import re
from urllib.request import Request, build_opener, HTTPRedirectHandler
from urllib.error import HTTPError

REPO = re.compile(r"jkusa87-art/[a-zA-Z0-9][a-zA-Z0-9_.-]{0,99}", re.I)
TAG = re.compile(r"[vV]?[0-9]+\.[0-9]+(?:\.[0-9]+){0,2}")
ASSET = re.compile(r"[a-zA-Z0-9][a-zA-Z0-9_.-]{0,199}")
DIGEST = re.compile(r"sha256:[0-9a-f]{64}", re.I)
EXTENSIONS = {"Windows": ".exe", "windows": ".zip", "Android": ".apk", "linux": ".AppImage", "windows-portable": ".zip", "windows-old": ".exe", "windows-old-portable": ".zip"}
MANAGER_REPO = "jkusa87-art/Paker-Menedzer"
SELF_TARGETS = (
    ("manager-self", "Windows", MANAGER_REPO, "Paker-Menedzer-Windows.exe"),
    ("manager-self", "Android", MANAGER_REPO, "Paker-Menedzer-Android.apk"),
    ("manager-self", "Windows setup", MANAGER_REPO, "PakerMenedzer-Setup-{version}.exe"),
    ("manager-self", "SHA-256 manifest", MANAGER_REPO, "SHA256SUMS.txt"),
)
# Programy połączone z innymi: ich repozytoria mają własne wydania, ale celowo nie mają osobnej pozycji w katalogu.
# repozytorium -> id pozycji, która je zastępuje (gdy ta pozycja zniknie z katalogu, audyt znów zgłosi repozytorium)
MERGED = {
    "jkusa87-art/taskbar-by-paker": "start-menu",
    "jkusa87-art/parental-control-by-paker": "security",
    "jkusa87-art/music-by-paker": "video",
}
MAX_ASSET_SIZE = 4 * 1024**3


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
    if type(size) is not int or not 0 < size <= MAX_ASSET_SIZE or not DIGEST.fullmatch(asset.get("digest") or ""):
        return tag, name, "missing size or SHA-256"
    return tag, name, "OK"


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


def github_json(url):
    headers = {"Accept": "application/vnd.github+json", "User-Agent": "Paker-catalog-audit"}
    if os.environ.get("GITHUB_TOKEN"):
        headers["Authorization"] = "Bearer " + os.environ["GITHUB_TOKEN"]
    request = Request(url, headers=headers)
    with build_opener(NoRedirect()).open(request, timeout=20) as response:
        payload = response.read(4 * 1024 * 1024 + 1)
        if len(payload) > 4 * 1024 * 1024:
            raise ValueError("Release metadata too large")
        return json.loads(payload)


def latest(repo):
    if not REPO.fullmatch(repo):
        raise ValueError("Invalid repository")
    return github_json(f"https://api.github.com/repos/{repo}/releases/latest")


def public_repositories():
    # Only public owner repositories; never expose or auto-enrol private projects.
    for page in range(1, 21):
        repos = github_json(f"https://api.github.com/users/jkusa87-art/repos?type=owner&per_page=100&page={page}")
        for repo in repos:
            if repo.get("private") is False and not repo.get("archived") and not repo.get("fork"):
                name = repo.get("full_name", "")
                if REPO.fullmatch(name):
                    yield name
        if len(repos) < 100:
            return
    raise ValueError("Repository discovery pagination limit reached")


def is_distribution_asset(name):
    """Recognize installer formats and explicitly named portable ZIPs, not source ZIPs."""
    n = name.casefold()
    return n.endswith((".exe", ".msi", ".apk", ".appimage", ".dmg")) or (
        n.endswith(".zip") and re.search(r"(?:^|[-_.])(?:windows|win-x64|win64|portable|przenosny)(?:[-_.]|$)", n) is not None
    )


def distribution_platform(name):
    """Match supported platforms, ignoring source archives and alternate installers."""
    if not isinstance(name, str) or not ASSET.fullmatch(name) or not is_distribution_asset(name):
        return None
    n = name.casefold()
    if n.endswith((".exe", ".msi", ".zip")):
        return "windows"
    if n.endswith(".apk"):
        return "android"
    if n.endswith(".appimage"):
        return "linux"
    return None  # .dmg: wersji na Maca już nie robimy, stare pliki w wydaniach zostają


def discover(catalog, repositories, fetch=latest):
    registered = {}
    for _, platform, repo, _ in targets(catalog):
        registered.setdefault(repo.casefold(), set()).add(platform.casefold())
    ids = {app["id"].casefold() for app in catalog["apps"]}
    merged = {repo for repo, ident in MERGED.items() if ident in ids}
    # Manager uses its separate self-update flow, not a catalog tile.
    candidates = sorted({r for r in repositories if REPO.fullmatch(r) and r.casefold() != MANAGER_REPO.casefold() and r.casefold() not in merged})
    def check(repo):
        platforms = registered.get(repo.casefold())
        try:
            release = fetch(repo)
        except HTTPError as exc:
            if exc.code == 404 or platforms is not None:
                return []
            return [{"repo": repo, "status": "metadata unavailable"}]
        except Exception:
            return [] if platforms is not None else [{"repo": repo, "status": "metadata unavailable"}]
        findings = {}
        for asset in release.get("assets", []):
            name = asset.get("name", "")
            platform = distribution_platform(name)
            if not platform:
                continue
            tag, _, status = check_release(repo, name, release)
            if status != "OK":
                continue
            if platforms is None:
                return [{"repo": repo, "tag": tag, "status": "unregistered public installer"}]
            if platform in platforms:
                continue
            findings.setdefault(platform, {"repo": repo, "tag": tag, "platform": platform,
                                            "asset": name, "status": "unregistered public platform"})
        return list(findings.values())
    with ThreadPoolExecutor(max_workers=4) as executor:
        return [finding for group in executor.map(check, candidates) for finding in group]


def audit(catalog, fetch=latest, include_self=False):
    checks = list(targets(catalog))
    if include_self:
        checks.extend(SELF_TARGETS)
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
    parser.add_argument("--discover", action="store_true")
    parser.add_argument("--include-self", action="store_true", help="Also audit the Manager self-update installers")
    args = parser.parse_args()
    catalog = json.loads(args.catalog.read_text(encoding="utf-8-sig"))
    fetch = lru_cache(maxsize=256)(latest)
    results = audit(catalog, fetch=fetch, include_self=args.include_self)
    discoveries = discover(catalog, public_repositories(), fetch=fetch) if args.discover else []
    for item in discoveries:
        print(f"{item['status']}: {item['repo']} {item.get('tag', '')} {item.get('platform', '')} {item.get('asset', '')}")
    for result in results:
        print(f"{result['status']:30} {result['id']} {result['platform']} {result['tag']} {result['asset']}")
    if args.json:
        args.json.write_text(json.dumps({"targets": results, "discovery": discoveries} if args.discover else results, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    good = sum(r["status"] == "OK" for r in results)
    print(f"Verified metadata: {good}/{len(results)}")
    raise SystemExit(0 if results and good == len(results) and not discoveries else 1)


if __name__ == "__main__":
    main()

