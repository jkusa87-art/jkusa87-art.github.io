#!/usr/bin/env python3
"""Buduje pomoc/remote.json. Użycie: python3 pomoc/zrodla/remote.py <folder repozytorium Remote-by-Paker>
Treść: remote.txt."""
from wspolne import Guide, pc, ph
G = Guide("remote"); step = G.step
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
G.own.setdefault("Osoba pomagająca", ["Osoba pomagająca", "Helper", "Helfende Person", "Assistant", "Quien ayuda", "Chi aiuta", "Quem ajuda", "Helper", "Pomáhající", "Pomáhajúci", "Помічник", "Помощник", "Yardım eden", "协助者"])
G.own["Terminal"] = ["Terminal"] * 8 + ["Terminál", "Terminál", "Термінал", "Терминал", "Terminal", "终端"]; G.own["FTP"] = ["FTP"] * 14
G.save(guides)
