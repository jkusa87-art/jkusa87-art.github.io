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

class Guide:
    def __init__(self, id):
        self.id, self.app = id, pathlib.Path(sys.argv[1])
        self.src = {}
        for f in sorted((self.app / "i18n").glob("strings*.txt")): self.src.update(table(f, False))
        self.common, self.own = table(H / "wspolne.txt"), table(H / f"{id}.txt")
    def step(self, start, L=None, R=None, **k):
        hit = [x for x in self.own if x.startswith(start)]
        if len(hit) != 1: sys.exit(f"Krok „{start}”: {len(hit)} pasujących tekstów")
        return dict(t=hit[0], L=L, R=R, **k)
    def save(self, guides):
        need, t = set(UI), {}
        for g in guides:
            need.add(g["t"])
            for s in g["steps"]:
                v = self.own[s["t"]]; want = sorted(re.findall(r"\{([^}]+)\}", v[0])); need.update([s["t"], *want])
                for c, x in zip(LANGS, v):
                    if sorted(re.findall(r"\{([^}]+)\}", x)) != want: sys.exit(f"Nazwy przycisków nie pasują ({c}): {s['t']}")
                for d in (s["L"], s["R"]):
                    if d: need.add(d["who"]); need.update(u[1] for u in d["ui"] if u[0] not in "cxm")
                for r in s.get("tap", []):
                    if int(r[1:]) >= len(s[r[0]]["ui"]): sys.exit("Kliknięcie poza oknem: " + s["t"])
        for k in sorted(need):
            v = self.own.get(k) or (self.common.get(k) if k in UI else None) or self.src.get(k)
            if not v: sys.exit("Brak tekstu: " + k)
            t[k] = v
        names = json.loads((self.app / "i18n" / "names.json").read_text("utf-8"))
        out = dict(id=self.id, langs=LANGS, names=[names[l] for l in LANGS], guides=guides, t=t)
        (H.parent / f"{self.id}.json").write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")), "utf-8")
        print(f"{self.id}.json: {len(t)} tekstów × {len(LANGS)}")

def dev(kind):
    return lambda who, *ui, **k: dict(dev=kind, who=who, ui=[list(u) for u in ui], **k)
pc, ph, box = dev("pc"), dev("phone"), dev("box")
