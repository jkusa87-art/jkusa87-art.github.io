"""enigma2/catalog.json: lista programów dla Menedżera aplikacji Paker na dekodery Enigma2, robiona z apps.json.

Program na dekoder to pole „enigma2” we wpisie w apps.json: package, folder oraz
  asset – plik .ipk w najnowszym wydaniu na GitHubie programu, albo
  file  – plik .ipk leżący w folderze enigma2/ tej strony;
description (14 języków) tylko wtedy, gdy opis na dekoder ma być inny niż na stronie.
Wersję, rozmiar i sumę SHA-256 skrypt odczytuje z samego pakietu. Wymaga biblioteki Pillow (ikony).
Uruchamia go też co pół godziny .github/workflows/versions.yml, więc nowe wydania trafiają na listę same."""
import base64, gzip, hashlib, io, json, re, sys, tarfile, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DIR = ROOT / "enigma2"
OUT = DIR / "catalog.json"
SITE = "https://pakersoft.com/enigma2/"
MANAGER = {"id": "manager", "package": "enigma2-plugin-extensions-paker-manager", "folder": "PakerManager", "file": "Paker-Menedzer-Enigma2.ipk"}
LANGUAGES = ("pl", "en", "de", "fr", "es", "it", "pt", "nl", "cs", "sk", "uk", "ru", "tr", "zh")


def control(ipk):
    """Pola pliku control z pakietu .ipk (archiwum ar)."""
    at = 8
    if ipk[:8] != b"!<arch>\n":
        raise ValueError("to nie jest pakiet .ipk")
    while at < len(ipk):
        name, size = ipk[at:at + 16].decode().strip().rstrip("/"), int(ipk[at + 48:at + 58])
        body = ipk[at + 60:at + 60 + size]
        at += 60 + size + size % 2
        if name == "control.tar.gz":
            with tarfile.open(fileobj=io.BytesIO(gzip.decompress(body))) as t:
                member = next(m for m in t.getmembers() if m.name.lstrip("./") == "control")
                return dict(re.findall(r"^(\w[\w-]*): *(.*?)\s*$", t.extractfile(member).read().decode(), re.M))
    raise ValueError("brak control.tar.gz")


def released(repo, asset):
    """Stały adres pliku w najnowszym wydaniu (z numerem), bez pobierania samego pliku."""
    class Stop(urllib.request.HTTPRedirectHandler):
        def redirect_request(self, *a):
            return None
    try:
        urllib.request.build_opener(Stop).open(f"https://github.com/{repo}/releases/latest/download/{asset}", timeout=30)
    except urllib.error.HTTPError as e:
        url = e.headers.get("Location", "")
        if e.code in (301, 302) and re.fullmatch(rf"https://github\.com/{re.escape(repo)}/releases/download/v?\d[\w.]*/{re.escape(asset)}", url, re.I):
            return url
    raise ValueError(f"{repo}: brak pliku {asset} w najnowszym wydaniu")


PANEL = (0x18, 0x26, 0x36, 255)   # tło listy w menedżerze (shared/paker.py)


def solid(image):
    """Każdy punkt w pełni kryjący albo pusty. Część dekoderów (np. HiSilicon) przepisuje półprzezroczyste punkty wprost
    na ekran i w tych miejscach prześwituje telewizja."""
    from PIL import Image
    mask = image.getchannel("A").point(lambda a: 255 if a >= 128 else 0)
    out = Image.new("RGBA", image.size)
    out.paste(Image.alpha_composite(Image.new("RGBA", image.size, PANEL), image), (0, 0), mask)
    return out


def icons(app):
    """SD, HD i Full HD: stare dekodery nie skalują obrazków na liście."""
    from PIL import Image
    path = ROOT / re.sub(r"^https://[^/]+/", "", app["icon"]).split("?")[0]
    image, out = Image.open(path).convert("RGBA"), {}
    for size in (32, 56, 84):
        raw = io.BytesIO()
        solid(image.resize((size, size), Image.LANCZOS)).save(raw, "PNG", optimize=True)
        out[str(size)] = base64.b64encode(raw.getvalue()).decode()
    return out


def manager_app():
    """Nazwa i opis menedżera z tekstów strony."""
    text = (ROOT / "strona/teksty.js").read_text("utf-8")
    pick = lambda k: dict(zip(LANGUAGES, json.loads(re.search(rf"^  {k}:(\[.*\]),?$", text, re.M)[1])))
    return {"id": "manager", "names": pick("mgrName"), "description": pick("mgrEnigma"), "icon": "https://pakersoft.com/img/menedzer.png", "enigma2": MANAGER}


def group(app):
    """Dział i barwa kafelka, takie same jak na stronie i w menedżerze na telefon."""
    names = {s["id"]: s["name"] for s in json.loads((ROOT / "apps.json").read_text("utf-8")).get("sections", [])}.get(app.get("section"))
    return {**({"section": app["section"], "group": names} if names else {}), **({"hue": app["hue"]} if isinstance(app.get("hue"), int) else {})}


def entry(app, old):
    e = app["enigma2"]
    url = released(app["repo"], e["asset"]) if "asset" in e else SITE + e["file"]
    known = old.get(app["id"], {})
    if "asset" in e and known.get("url") == url:
        facts = {k: known[k] for k in ("version", "size", "sha256")}
    else:
        data = urllib.request.urlopen(url, timeout=120).read() if "asset" in e else (DIR / e["file"]).read_bytes()
        c = control(data)
        if c["Package"] != e["package"]:
            raise ValueError(f"{app['id']}: w pakiecie jest {c['Package']}, a w apps.json {e['package']}")
        facts = {"version": c["Version"], "size": len(data), "sha256": hashlib.sha256(data).hexdigest()}
    if "file" in e:
        url += "?v=" + facts["version"] + "-" + facts["sha256"][:8]   # pamięć podręczna nie podsunie starego pliku
    pic = known.get("icons") if known.get("icon") == app["icon"] else None
    return {"id": app["id"], "package": e["package"], "folder": e["folder"], "names": app["names"], "desc": e.get("description") or app["description"],
            "url": url, **facts, **group(app), "icon": app["icon"], "icons": pic or icons(app)}


def main():
    old = {a["id"]: a for a in json.loads(OUT.read_text("utf-8"))["apps"]} if OUT.exists() else {}
    apps = [a for a in json.loads((ROOT / "apps.json").read_text("utf-8"))["apps"] if "enigma2" in a]
    new = []
    for app in ([] if "--bez-menedzera" in sys.argv else [manager_app()]) + apps:
        try:
            new.append(entry(app, old))
        except (OSError, ValueError) as error:   # chwilowy brak sieci albo wydania: zostaje poprzedni wpis
            print("bez zmian:", app["id"], error, file=sys.stderr)
            if app["id"] not in old:
                raise
            new.append(old[app["id"]])
    text = json.dumps({"format": 1, "apps": new}, ensure_ascii=False, indent=1) + "\n"
    if not OUT.exists() or OUT.read_text("utf-8") != text:
        OUT.write_text(text, "utf-8")
    # prosta lista dla install.sh (w powłoce dekodera nie ma czym czytać JSON): nazwa, adres, suma
    (DIR / "pakiety.txt").write_text("".join(f"{a['id']} {a['url']} {a['sha256']}\n" for a in new), "utf-8")
    print(", ".join(f"{a['id']} {a['version']}" for a in new))


if __name__ == "__main__":
    main()
