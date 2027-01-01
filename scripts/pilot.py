"""Wkleja wspolne/paker-klawiatura.js (klawiatura telewizora) wspolne/paker-pilot.js i wspolne/paker-wersja.js (pytanie o nową wersję) i wspolne/paker-zakladki.js (przesuwanie zakładek palcem) na koniec wspolne/paker-ads.js (między znacznikami), a potem rozsyła paker-ads.js do kopii na stronie i w programach.
python3 scripts/pilot.py [--check] [--site]   (--site: tylko strona)"""
import re, subprocess, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]; W = ROOT / "wspolne"; A, B = "/* >>> pilot telewizora (paker-pilot.js) */\n", "/* <<< pilot telewizora */\n"
ads = (W / "paker-ads.js").read_text("utf-8"); body = re.sub(re.escape(A) + ".*?" + re.escape(B), "", ads, flags=re.S).rstrip("\n") + "\n"
both = "".join((W / n).read_text("utf-8").rstrip("\n") + "\n" for n in ("paker-klawiatura.js", "paker-pilot.js")); new = body + A + both + "".join((W / n).read_text("utf-8").rstrip("\n") + "\n" for n in ("paker-wersja.js", "paker-zakladki.js")) + B; bad = 0; check = "--check" in sys.argv
def put(f, data):
    global bad
    if f.read_bytes() == data: return
    bad += 1; print("różni się" if check else "zapisano", f.relative_to(ROOT.parent))
    if not check: f.write_bytes(data)
data = new.encode("utf-8"); put(W / "paker-ads.js", data)
for repo in ([ROOT] if "--site" in sys.argv else sorted(p for p in ROOT.parent.iterdir() if (p / ".git").exists())):
    for n in subprocess.run(["git", "-C", str(repo), "ls-files"], capture_output=True, text=True).stdout.split("\n"):
        if n.endswith("paker-ads.js") and (repo / n).exists(): put(repo / n, data)
        elif n.endswith("paker-pilot.js") and repo != ROOT and (repo / n).exists(): put(repo / n, both.encode("utf-8"))
sys.exit(1 if bad and check else 0)
