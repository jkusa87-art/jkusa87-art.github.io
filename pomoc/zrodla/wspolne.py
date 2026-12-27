"""Wspólna część instrukcji „Jak to działa”: czyta teksty, sprawdza je i zapisuje pomoc/<id>.json.
Nazwy przycisków pochodzą z tłumaczeń programu (i18n/strings*.txt), więc instrukcja zgadza się z tym, co widać na ekranie."""
import json, re, sys, pathlib
H = pathlib.Path(__file__).resolve().parent
LANGS = "pl en de fr es it pt nl cs sk uk ru tr zh".split()
UI = ["Jak to działa", "Obejrzyj", "Czytaj", "Odtwórz", "Wstrzymaj", "Poprzedni krok", "Następny krok"]

def table(f, strict=True):
    out = {}
    for l in f.read_text("utf-8").splitlines():
        if not l or l.startswith("#"): continue
        p = l.split("|")
        if len(p) == 14: out[p[0]] = p
        elif strict: sys.exit(f"{f.name}: {len(p)} kolumn zamiast 14: {l[:60]}")
    return out

def i18n(path):
    """Teksty i nazwa programu z jego pliku i18n.js (kluczem jest tekst polski)."""
    import subprocess
    r = json.loads(subprocess.check_output(["node", H / "pakeri18n.mjs", pathlib.Path(sys.argv[1]).resolve() / path]))
    return r["src"], r["names"]

def raw(id, *paths):
    """To samo dla programów tłumaczonych w oknie (RAW = "pl|en|…" w i18n.js); nazwa programu z katalogu strony."""
    import subprocess
    js = """const s=require('fs').readFileSync(process.argv[1],'utf8'),a=s.search(/var RAW\\b/),b=s.indexOf('var KEY');console.log(JSON.stringify(Function(s.slice(a,b)+';return RAW')()))"""
    src = {}
    for path in paths:
        for l in json.loads(subprocess.check_output(["node", "-e", js, pathlib.Path(sys.argv[1]).resolve() / path])).split("\n"):
            f = l.split("|")
            if len(f) >= 14: src[f[0]] = f[:14]
    return src, catalog(id)

def wiersz(id, path):
    """To samo dla i18n.js, w którym wszystkie teksty są w jednym wierszu: var RAW = "…";"""
    s = (pathlib.Path(sys.argv[1]) / path).read_text("utf-8"); v = json.loads(re.search(r'^\s*var RAW = (".*");\s*$', s, re.M)[1])
    return {f[0]: f for f in (l.split("|") for l in v.split("\n")) if len(f) == 14}, catalog(id)

def ui18n(path="desktop/ui/i18n.js"):
    """Teksty i nazwa programów z desktop/ui/i18n.js (przeglądarka, poczta, chmury): D = {polski: [13 języków]}, APP = nazwy."""
    import subprocess
    r = json.loads(subprocess.check_output(["node", "-e", "const I=require(process.argv[1]);console.log(JSON.stringify({src:Object.fromEntries(Object.entries(I.D).map(([k,v])=>[k,[k,...v]])),names:I.APP}))", str(pathlib.Path(sys.argv[1]).resolve() / path)]))
    return r["src"], [r["names"][l] for l in LANGS]

def catalog(id):
    a = next(x for x in json.loads((H.parents[1] / "apps.json").read_text("utf-8"))["apps"] if x["id"] == id)
    return [a["names"].get(l) or a["names"]["en"] for l in LANGS]

class Guide:
    def __init__(self, id, src=None, names=None):
        """src – teksty programu {klucz: [14 języków]}, gdy nie leżą w i18n/strings*.txt; names – nazwa programu w 14 językach."""
        self.id, self.app, self.names = id, pathlib.Path(sys.argv[1]), names
        self.src = dict(src or {})
        for f in sorted((self.app / "i18n").glob("strings*.txt")): self.src.update(table(f, False))
        self.common, self.own = table(H / "wspolne.txt"), table(H / f"{id}.txt")
    def step(self, start, L=None, R=None, **k):
        hit = [x for x in self.own if x.startswith(start)]
        if len(hit) != 1: sys.exit(f"Krok „{start}”: {len(hit)} pasujących tekstów")
        if "play" in k: k["play"] = [x.split(":") for x in k["play"].split()]
        return dict(t=hit[0], L=L, R=R, **k)
    def save(self, guides):
        need, t, used = set(UI), {}, set()
        for g in guides:
            need.add(g["t"])
            for s in g["steps"]:
                v = self.own[s["t"]]; want = sorted(re.findall(r"\{([^}]+)\}", v[0])); need.update([s["t"], *want])
                for c, x in zip(LANGS, v):
                    if sorted(re.findall(r"\{([^}]+)\}", x)) != want: sys.exit(f"Nazwy przycisków nie pasują ({c}): {s['t']}")
                for d in (s["L"], s["R"]):
                    if d: need.add(d["who"]); need.update(u[1] for u in d.get("ui", []) if u[0] not in "cxm")
                for x in [d.get("shot") for d in (s["L"], s["R"]) if d] + [x[1] for x in s.get("play", [])]:
                    if x: used.add(x)
                for r in s.get("tap", []):
                    if int(r[1:]) >= len(s[r[0]]["ui"]): sys.exit("Kliknięcie poza oknem: " + s["t"])
        for k in sorted(need):
            v = self.own.get(k) or (self.common.get(k) if k in UI else None) or self.src.get(k)
            if not v: sys.exit("Brak tekstu: " + k)
            t[k] = v
        names = dict(zip(LANGS, self.names)) if self.names else json.loads((self.app / "i18n" / "names.json").read_text("utf-8"))
        extra = {}
        if used:  # każdy język musi mieć wszystkie ekrany
            import hashlib
            raw = b""
            for l in LANGS:
                f = H.parent / "ekrany" / self.id / l / "ekrany.json"; b = f.read_bytes(); raw += b
                miss = used - set(json.loads(b))
                if miss: sys.exit(f"Brak ekranów ({l}): {', '.join(sorted(miss))}")
            extra = dict(ekrany=hashlib.sha256(raw).hexdigest()[:8])
        out = dict(id=self.id, **extra, langs=LANGS, names=[names[l] for l in LANGS], guides=guides, t=t)
        (H.parent / f"{self.id}.json").write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")), "utf-8")
        print(f"{self.id}.json: {len(t)} tekstów × {len(LANGS)}")

def dev(kind):
    return lambda who, *ui, **k: dict(dev=kind, who=who, ui=[list(u) for u in ui], **k)
def shot(kind):
    return lambda who, name: dict(dev=kind, who=who, shot=name)
okno, tel = shot("pc"), shot("phone")  # prawdziwe ekrany z ekrany/<id>.py
pc, ph, box = dev("pc"), dev("phone"), dev("box")
