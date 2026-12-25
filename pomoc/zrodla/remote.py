#!/usr/bin/env python3
"""Buduje pomoc/remote.json. Użycie: python3 pomoc/zrodla/remote.py <folder repozytorium Remote-by-Paker>
Nazwy przycisków pochodzą z tłumaczeń programu, więc instrukcja zawsze zgadza się z tym, co widać na ekranie."""
import json, re, sys, pathlib
H = pathlib.Path(__file__).resolve().parent; APP = pathlib.Path(sys.argv[1])
LANGS = "pl en de fr es it pt nl cs sk uk ru tr zh".split()
src = {}
for f in sorted((APP / "i18n").glob("strings*.txt")):
    for l in f.read_text("utf-8").splitlines():
        p = l.split("|")
        if len(p) == 14: src[p[0]] = p
own = {}
for l in (H / "remote.txt").read_text("utf-8").splitlines():
    if not l or l.startswith("#"): continue
    p = l.split("|"); assert len(p) == 14, (len(p), l[:60]); own[p[0]] = p
def S(start): return next(k for k in own if k.startswith(start))
pc = lambda who, *ui, **k: dict(dev="pc", who=who, ui=[list(u) for u in ui], **k)
ph = lambda who, *ui, **k: dict(dev="phone", who=who, ui=[list(u) for u in ui], **k)
step = lambda t, L=None, R=None, **k: dict(t=S(t), L=L, R=R, **k)
ID, PW = "318 452 706", "k7fm3x"; P = "Osoba z problemem"; SCR = ("x", "🖥️")
guides = [
 dict(t="Pomóż komuś", steps=[
  step("Osoba, która", None, pc(P, ("h", "To urządzenie"), ("f", "Twoje ID", ID), ("f", "Hasło jednorazowe", PW))),
  step("Wpisz je", pc("Ty", ("f", "ID drugiego urządzenia", ID), ("f", "Hasło", PW), ("b", "Sterowanie"), ("b", "Połącz", "p")), pc(P, ("f", "Twoje ID", ID), ("f", "Hasło jednorazowe", PW)), tap=["L2", "L3"], wire=1),
  step("Druga osoba", pc("Ty", ("h", "Łączenie…")), pc(P, ("h", "Prośba o połączenie"), ("k", "Sterowanie", 1), ("b", "Odrzuć", "d"), ("b", "Akceptuj", "p")), tap=["R3"], wire=1),
  step("Widzisz drugi", pc("Ty", SCR, ("h", P), ("b", "Rozłącz", "d"), mirror=1), pc(P, SCR, ("b", "Rozłącz", "d")), wire=2, back=1)]),
 dict(t="Stały dostęp do swoich komputerów", steps=[
  step("Na pierwszym", pc("Dom", ("b", "Moje komputery – zaloguj się przez Google"), ("c", "ABC-DEF-GHI"), ("b", "Otwórz stronę Google", "p")), None, tap=["L0", "L2"]),
  step("Zapisz kod", pc("Dom", ("h", "Kod awaryjny"), ("c", "SXW2-P4QX-23FH PF4A-F63H-GY3M"), ("x", "✍️")), None),
  step("Zaznacz", pc("Dom", ("h", "Konto i stały dostęp"), ("k", "Stały dostęp do tego komputera z moich urządzeń, bez potwierdzania"), ("b", "Zapisz", "p")), None, tap=["L1", "L2"]),
  step("Na kolejnym", ph("Telefon", ("h", "Nowe urządzenie prosi o dostęp"), ("c", "LB8M-6NWT MWJY"), ("b", "Dodaj urządzenie", "p")), pc("Sklep", ("h", "Potwierdź na zaufanym urządzeniu"), ("c", "LB8M-6NWT-MWJY")), wire=1, back=1, tap=["L2"]),
  step("Gotowe", ph("Telefon", ("h", "Moje komputery"), ("r", "Dom"), ("r", "Sklep")), pc("Sklep", SCR), wire=2, back=1, tap=["L2"]),
  step("Zgubiony", pc("Dom", ("h", "Zaufane urządzenia"), ("r", "Sklep"), ("r", "Telefon", 1), ("b", "Usuń", "d")), None, tap=["L3"])]),
 dict(t="Dekoder i router na odległość", steps=[
  step("Połącz się z komputera", pc("Ty", ("f", "ID drugiego urządzenia", ID), ("b", "Pełny dostęp"), ("b", "Połącz", "p")), ph("Telefon", ("f", "Twoje ID", ID)), wire=1, tap=["L1", "L2"]),
  step("Kliknij ikonę", pc("Ty", ("h", "Urządzenia w sieci"), ("x", "🖧")), ph("Telefon", ("h", "Dostęp do urządzeń w Twojej sieci"), ("b", "Zgadzam się", "p")), wire=1, tap=["L1", "R1"]),
  step("Program sam", pc("Ty", ("h", "Urządzenia w sieci"), ("r", "Dekoder"), ("b", "Panel WWW", "p"), ("b", "Terminal"), ("b", "FTP")), dict(dev="box", who="Dekoder", ui=[["r", "włączony"]]), wire=2, tap=["L2"])]),
 dict(t="Nie daj się oszukać", steps=[
  step("Bank, policja", ph("Oszust", ("x", "🎭")), pc("Ty", ("h", "Prośba o połączenie"), ("b", "Akceptuj"), ("b", "Odrzuć", "d")), wire=1, tap=["R2"]),
  step("Gdy program", pc("Ty", ("x", "🏦"), ("h", "Bank"), ("w", "Strona finansowa – ochrona włączona")), pc("Osoba pomagająca", ("x", "🛡️"), ("h", "Obraz i sterowanie są wstrzymane"))),
  step("Nie podawaj", pc("Ty", ("w", "Czat"), ("x", "🤫"), ("b", "Rozłącz", "d")), ph("Oszust", ("c", "SMS ?")), wire=1, back=1, tap=["L2"])]),
]
own.setdefault("Osoba pomagająca", ["Osoba pomagająca", "Helper", "Helfende Person", "Assistant", "Quien ayuda", "Chi aiuta", "Quem ajuda", "Helper", "Pomáhající", "Pomáhajúci", "Помічник", "Помощник", "Yardım eden", "协助者"])
own["Terminal"] = ["Terminal"] * 8 + ["Terminál", "Terminál", "Термінал", "Терминал", "Terminal", "终端"]; own["FTP"] = ["FTP"] * 14
t, need = {}, set(k for k in ["Jak to działa", "Obejrzyj", "Czytaj", "Odtwórz", "Wstrzymaj", "Poprzedni krok", "Następny krok"])
for g in guides:
    need.add(g["t"])
    for s in g["steps"]:
        need.add(s["t"]); [need.add(x) for v in own[s["t"]] for x in re.findall(r"\{([^}]+)\}", v)]
        for d in (s["L"], s["R"]):
            if d: need.add(d["who"]); [need.add(u[1]) for u in d["ui"] if u[0] not in "cx"]
        for r in s.get("tap", []): assert len(s[r[0]]["ui"]) > int(r[1:]), s["t"]
for k in sorted(need):
    v = own.get(k) or src.get(k)
    if not v: sys.exit("Brak tekstu: " + k)
    t[k] = v
names = json.loads((APP / "i18n" / "names.json").read_text("utf-8"))
out = dict(id="remote", langs=LANGS, names=[names[l] for l in LANGS], guides=guides, t=t)
(H.parent / "remote.json").write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")), "utf-8"); print("remote.json:", len(t), "tekstów ×", len(LANGS))
