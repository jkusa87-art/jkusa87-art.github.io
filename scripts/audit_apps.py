#!/usr/bin/env python3
"""Zgodność programów Paker ze STANDARD.md. Tylko odczyt.

Użycie: python3 scripts/audit_apps.py <folder z pobranymi repozytoriami> [id programu ...]
"""
import hashlib
import json
from pathlib import Path
import re
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
LANGS = "en pl de fr es it pt nl cs sk uk ru tr zh".split()
CODE = r"\.(js|cjs|mjs|ts|tsx|html|cs|kt|java|cpp|h|inc)$"
DOCS = ("README.md", "README.en.md", "LICENSE.txt", "PRIVACY.md", "NOTICE.md", "wpis-do-apps.json")
SHARED = ("paker-ads.js", "paker-theme.js", "langpage.nsh", "skroty.nsh")
# Program nie ma instalatora NSIS albo strony, więc te punkty go nie dotyczą.
EXCEPTIONS = {"phone-backup": {"instalator"}}


def check(app, repo):
    names = subprocess.run(["git", "-C", str(repo), "ls-files"], capture_output=True, text=True, check=True).stdout.splitlines()
    cache = {}

    def read(name):
        if name not in cache:
            try:
                cache[name] = (repo / name).read_text(encoding="utf-8", errors="ignore")
            except OSError:
                cache[name] = ""
        return cache[name]

    def select(pattern):
        return [n for n in names if re.search(pattern, n) and "node_modules/" not in n and not re.search(r"(^|/)tests?/", n)]

    def contains(regex, pattern=CODE):
        return any(re.search(regex, read(n)) for n in select(pattern))

    missing = []
    skip = EXCEPTIONS.get(app["id"], set())
    if any(lang not in (app.get("names") or {}) for lang in LANGS):
        missing.append("nazwa w 14 językach")
    if not app.get("anim"):
        missing.append("animacja ikony")
    if "instalator" not in skip:
        scripts = [n for n in select(r"\.nsi$") if "MUI_LANGUAGE" in read(n)]
        if not scripts:
            missing.append("instalator NSIS")
        for name in scripts:
            text = read(name)
            found = re.findall(r'MUI_LANGUAGE\s+"?([A-Za-z]+)', text)
            if "langpage.nsh" not in text and len(set(found)) < 14:
                missing.append("14 języków instalatora")
            if found and found[0] != "English":
                missing.append("English jako pierwszy język instalatora")
            if "PakerUsunSkroty" not in text:
                missing.append("usuwanie skrótów przy odinstalowaniu")
    if not (select(r"paker-theme\.js$") or contains(r"FlagButtons|AppsUseLightTheme|MODE_NIGHT_FOLLOW_SYSTEM|prefers-color-scheme")):
        missing.append("motyw jasny/ciemny/systemowy")
    if not (select(r"paker-ads\.js$|PakerAds\.kt$") or contains(r"banners\.json")):
        missing.append("dolny pasek")
    if not contains(r"paker-fb|/feedback/index\.html|(?i:pakersoft@gmail\.com)"):
        missing.append("przycisk Prześlij uwagi")
    if contains(r"github\.com/jkusa87-art/[^\"'`\s]+/issues/new|j\.kusa87@"):
        missing.append("ZŁY ADRES uwag (GitHub albo prywatny)")
    missing += [f"plik {d}" for d in DOCS if d not in names]
    for shared in SHARED:
        master = ROOT / "wspolne" / shared
        if master.exists():
            want = hashlib.sha256(master.read_bytes()).hexdigest()
            if any(hashlib.sha256((repo / n).read_bytes()).hexdigest() != want for n in select(rf"(^|/){re.escape(shared)}$")):
                missing.append(f"{shared} inny niż wzorcowy")
    return missing


def main(argv):
    if len(argv) < 2:
        print(__doc__)
        return 2
    base, wanted, bad = Path(argv[1]), set(argv[2:]), 0
    for app in json.loads((ROOT / "apps.json").read_text(encoding="utf-8"))["apps"]:
        name = (app.get("repo") or "").split("/")[-1]
        if not name or (wanted and app["id"] not in wanted):
            continue
        if not (base / name).is_dir():
            print(f"{app['id']}: brak pobranego repozytorium {name}")
            continue
        missing = list(dict.fromkeys(check(app, base / name)))
        bad += bool(missing)
        print(f"{app['id']}: {'zgodny' if not missing else '; '.join(missing)}")
    return 1 if bad else 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv))
