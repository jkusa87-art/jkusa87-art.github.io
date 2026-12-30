"""Animacje ikon dla Menedżerów: img/ruch/<id>.png i pole „motion” w apps.json.

Strona odtwarza animowany plik WebP z pola „anim”, a programy na Windows i Androida potrzebują zwykłych obrazków.
Skrypt niczego nie rysuje: układa klatki istniejącej animacji obok siebie w jednym pliku PNG i zapisuje ich czasy.
Programy z polem „animFrames” mają już własne klatki, więc je pomija. Uruchom po zmianie animacji: python scripts/ruch.py"""
import json, re
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
SIDE = 200


def main():
    file = ROOT / "apps.json"
    data = json.loads(file.read_text("utf-8"))
    (ROOT / "img/ruch").mkdir(exist_ok=True)
    kept = set()
    for app in data["apps"]:
        app.pop("motion", None)
        if app.get("game") or app.get("animFrames") or not app.get("anim"):
            continue
        source = Image.open(ROOT / re.sub(r"^https://[^/]+/|\?.*$", "", app["anim"]))
        cells, times = [], []
        for i in range(getattr(source, "n_frames", 1)):
            source.seek(i)
            frame = source.convert("RGBA")
            times.append(source.info.get("duration") or 100)
            frame.thumbnail((SIDE, SIDE), Image.LANCZOS)
            cells.append(frame)
        if not 2 <= len(cells) <= 24:
            raise ValueError(f"{app['id']}: {len(cells)} klatek, a może być od 2 do 24")
        strip = Image.new("RGBA", (SIDE * len(cells), SIDE))
        for i, frame in enumerate(cells):
            strip.paste(frame, (i * SIDE + (SIDE - frame.width) // 2, (SIDE - frame.height) // 2))
        name = f"img/ruch/{app['id']}.png"
        strip.save(ROOT / name, optimize=True)
        kept.add(ROOT / name)
        app["motion"] = {"url": f"https://pakersoft.com/{name}", "ms": times}
    for old in set((ROOT / "img/ruch").glob("*.png")) - kept:
        old.unlink()
    file.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
