"""Ikony banera z aktualnych ikon programów (img/). Uruchom po każdej zmianie ikony; --check tylko sprawdza."""
import json, sys
from pathlib import Path
from PIL import Image, ImageChops

ROOT = Path(__file__).resolve().parents[1]
local = lambda u: u.split("github.io/")[-1].split("pakersoft.com/")[-1].split("?")[0]


def make(source):
    im = Image.open(source).convert("RGBA")
    box = im.getchannel("A").point(lambda a: 255 if a > 12 else 0).getbbox()  # bez pustych marginesów, na środku kwadratu
    im = im.crop(box)
    side = max(im.size)
    out = Image.new("RGBA", (side, side))
    out.paste(im, ((side - im.width) // 2, (side - im.height) // 2))
    return out.resize((96, 96), Image.LANCZOS)


def main():
    apps = {a["id"]: a for a in json.loads((ROOT / "apps.json").read_text("utf-8"))["apps"]}
    stale = []
    for b in json.loads((ROOT / "banners.json").read_text("utf-8"))["banners"]:
        target, source = ROOT / local(b["icon"]), ROOT / local(apps.get(b["id"], {}).get("icon", ""))
        if target.parent.name != "banner" or not source.is_file():
            continue
        new, old = make(source), Image.open(target).convert("RGBA") if target.is_file() else None
        if old is None or old.size != new.size or ImageChops.difference(old, new).getbbox():
            stale.append(b["id"])
            if "--check" not in sys.argv:
                new.save(target)
    print("Nieaktualne ikony banera:" if "--check" in sys.argv else "Odświeżone:", ", ".join(stale) or "brak")
    return 1 if stale and "--check" in sys.argv else 0


if __name__ == "__main__":
    sys.exit(main())
