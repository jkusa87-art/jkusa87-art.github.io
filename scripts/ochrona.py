"""Rozsyła wspólny filtr oszustw (wspolne/ochrona) do kopii w programach: python3 scripts/ochrona.py [folder z repozytoriami] [--check]"""
import sys
from pathlib import Path
SRC = Path(__file__).resolve().parents[1] / "wspolne/ochrona"; args = [a for a in sys.argv[1:] if a != "--check"]; BASE = Path(args[0]) if args else SRC.parents[2]
MAP = {"oszustwa.js": ["Mail-by-Paker/desktop/lib/oszustwa.js", "Web-Browser-by-Paker/desktop/lib/oszustwa.js", "Komunikatory-by-Paker/src/ochrona/oszustwa.js", "Remote-by-Paker/shared/oszustwa.js"],
       "adresy.js": ["Mail-by-Paker/desktop/lib/guard.js", "Web-Browser-by-Paker/desktop/lib/guard.js", "Komunikatory-by-Paker/src/ochrona/adresy.js"],
       "rozmowy.js": ["Web-Browser-by-Paker/desktop/lib/social.js", "Komunikatory-by-Paker/src/ochrona/rozmowy.js"]}
bad = 0
for name, targets in MAP.items():
    data = (SRC / name).read_bytes()
    for t in targets:
        f = BASE / t
        if not f.parent.is_dir() or (f.exists() and f.read_bytes() == data): continue
        bad += 1; print("różni się" if "--check" in sys.argv else "zapisano", t)
        if "--check" not in sys.argv: f.write_bytes(data)
sys.exit(1 if bad and "--check" in sys.argv else 0)
