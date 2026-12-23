#!/usr/bin/env python3
"""Kopiuje wersje przeglądarkowe z repozytoriów programów na stronę (PDF Reader, PDF Editor, Drukuj do PDF, HardCheck, Termo).

Użycie: python3 scripts/sync_web.py <folder z pobranymi repozytoriami>
Strona dokłada do nich tylko dane PWA w <head> (manifest, ikony, opis), pwa.js i sw.js z numerem wersji programu.
"""
import json
from pathlib import Path
import re
import shutil
import sys

ROOT = Path(__file__).resolve().parents[1]
SRC = Path(sys.argv[1])
OWN = {"icons", "manifest.webmanifest", "pwa.js", "sw.js", "README.md"}


def version(repo):
    for p in (repo / "desktop" / "package.json", repo / "package.json"):
        if p.exists():
            return json.loads(p.read_text(encoding="utf-8"))["version"]
    for p in repo.rglob("*.csproj"):
        m = re.search(r"<Version>([\d.]+)<", p.read_text(encoding="utf-8-sig"))
        if m:
            return m[1]
    raise SystemExit(f"brak wersji: {repo}")


def copy(src, dst, skip=()):
    for p in sorted(src.rglob("*")):
        rel = p.relative_to(src)
        if p.is_dir() or rel.parts[0] in skip or "__pycache__" in rel.parts:
            continue
        (dst / rel).parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(p, dst / rel)


for name, repo in {"pdf-editor": "PDF-Editor-by-Paker", "pdf-reader": "PDF-Reader-by-Paker", "print-to-pdf": "Print-to-PDF-by-Paker"}.items():
    src, dst = SRC / repo / "web", ROOT / name
    old = (dst / "index.html").read_text(encoding="utf-8")
    extra = [l for l in old.splitlines() if re.match(r'<(meta name="(description|theme-color)"|link rel="(manifest|icon|apple-touch-icon)")', l)]
    copy(src, dst, OWN)
    new = "\n".join(l for l in (src / "index.html").read_text(encoding="utf-8").splitlines() if not re.match(r'<(meta name="(description|theme-color)"|link rel="(manifest|icon|apple-touch-icon)")', l)) + "\n"
    new = re.sub(r"(<title>.*?</title>\n)", lambda m: m[1] + "\n".join(extra) + "\n", new, count=1)
    if (dst / "pwa.js").exists() and 'src="pwa.js"' not in new:
        new = new.replace("</body>", '<script src="pwa.js" type="module"></script>\n</body>', 1)
    (dst / "index.html").write_text(new, encoding="utf-8")
    sw = (dst / "sw.js").read_text(encoding="utf-8")
    sw = re.sub(rf"'{name}-web-[^']+'", f"'{name}-web-{version(SRC / repo)}-{len(new)}'", sw, count=1)
    for js in re.findall(r'<script[^>]+src="([^"?:]+)', new):  # nowy plik programu musi działać też bez internetu
        if f"'{js}'" not in sw:
            sw = sw.replace("'index.html',", f"'index.html', '{js}',", 1)
    (dst / "sw.js").write_text(sw, encoding="utf-8")
copy(SRC / "HardCheck-by-Paker" / "web", ROOT / "hardcheck", {"README.md"})
copy(SRC / "Termo" / "web", ROOT / "termo", {"tests", "generate_data.py"})
print("OK")
