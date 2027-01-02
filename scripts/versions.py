"""versions.json: najnowsze wydanie każdego programu i pliki dla systemów. Czytają to programy pytające „Aktualizuj / Pomiń”.
„windows7” to osobne wydanie dla starszych Windows (w apps.json: downloads → windows-old).
Wydanie bez pliku dla systemu nie pojawia się dla niego, więc nikt nie dostaje pytania, zanim plik jest gotowy."""
import json, os, re, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent; OUT = ROOT / "versions.json"
def get(repo):
    q = urllib.request.Request(f"https://api.github.com/repos/{repo}/releases/latest", headers={"Accept": "application/vnd.github+json", **({"Authorization": "Bearer " + os.environ["GH_TOKEN"]} if os.environ.get("GH_TOKEN") else {})})
    with urllib.request.urlopen(q, timeout=30) as r: return json.load(r)
def pick(names, *rules):
    """Pierwszy pasujący plik; nazwa bez numeru wersji ma pierwszeństwo."""
    for rule in rules:
        found = sorted((n for n in names if re.search(rule, n, re.I)), key=lambda n: (bool(re.search(r"\d+\.\d+\.\d+", n)), len(n)))
        if found: return found[0]
def files(rel, asset="", old=""):
    names = {a["name"]: a["browser_download_url"] for a in rel["assets"] if a.get("state", "uploaded") == "uploaded"}
    found = {"windows7": old if old in names else None, "windows": pick(names, r"-Windows\.exe$", r"^(?!.*(arm64|portable|x86|32|Windows7)).*\.exe$", r"(?<!-Windows7)\.exe$", r"\.msi$"), "android": asset if asset in names else pick(names, r"\.apk$"), "linux": pick(names, r"\.AppImage$", r"\.deb$")}
    return {k: names[v] for k, v in found.items() if v}
# część innego programu z własnymi wydaniami: bez wpisu w katalogu, ale zainstalowane kopie nadal pytają o nową wersję
PARTS = {"parental-control": "jkusa87-art/Parental-Control-by-Paker", "music": "jkusa87-art/Music-by-Paker"}   # music: 0.7.3 oddaje listy programowi Całe Twoje Wideo i Muzyka
def main():
    old = json.loads(OUT.read_text("utf-8"))["apps"] if OUT.exists() else {}
    apps = [a for a in json.loads((ROOT / "apps.json").read_text("utf-8-sig"))["apps"] if a.get("repo", "").startswith("jkusa87-art/") and not a.get("game")]
    apps += [{"id": i, "repo": r} for i, r in PARTS.items()]
    def one(a):
        try: rel = get(a["repo"])
        except Exception as e: print("bez zmian:", a["id"], e, file=sys.stderr); return a["id"], old.get(a["id"])
        m = re.match(r"v?(\d+\.\d+\.\d+)$", rel["tag_name"]); f = files(rel, (a.get("android") or {}).get("asset") or "", (a.get("downloads") or {}).get("windows-old") or "")
        return a["id"], {"version": m[1], "files": f} if m and f else old.get(a["id"])
    with ThreadPoolExecutor(6) as pool: new = {k: v for k, v in pool.map(one, apps) if v}
    for a in apps:   # program połączony z innym: dawne wydania pytają pod starym id i dostają plik nowego (tylko Windows 0.10.0+ w Menu Start)
        for i in a.get("replaces", []):
            if a["id"] in new and i not in PARTS: new[i] = new[a["id"]]
    text = json.dumps({"format": 1, "apps": dict(sorted(new.items()))}, ensure_ascii=False, indent=1) + "\n"
    if not OUT.exists() or OUT.read_text("utf-8") != text: OUT.write_text(text, "utf-8"); print("zmiany")
    print(len(new), "programów")
if __name__ == "__main__": main()
