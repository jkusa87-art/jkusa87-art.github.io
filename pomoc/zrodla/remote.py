#!/usr/bin/env python3
"""Buduje pomoc/remote.json. Użycie: python3 pomoc/zrodla/remote.py <folder repozytorium Remote-by-Paker>
Treść: remote.txt, ekrany: ekrany/remote.py (uruchom najpierw)."""
from wspolne import Guide, okno, tel, ph
G = Guide("remote"); step = G.step
P = "Osoba z problemem"
guides = [
 dict(t="Pomóż komuś", steps=[
  step("Osoba, która", okno(P, "help1")),
  step("Wpisz je", okno("Ty", "help2"), okno(P, "help1"), wire=1, play="L:help2"),
  step("Druga osoba", okno("Ty", "help3a"), okno(P, "help3"), wire=1, play="R:help3"),
  step("Widzisz drugi", okno("Ty", "help4"), okno(P, "help4b"), wire=2, back=1)]),
 dict(t="Stały dostęp do swoich komputerów", steps=[
  step("Na pierwszym", okno("Dom", "perm1"), play="L:perm1 L:perm1b"),
  step("Zapisz kod", okno("Dom", "perm2")),
  step("Zaznacz", okno("Dom", "perm3"), play="L:perm3 L:perm3b"),
  step("Na kolejnym", okno("Dom", "perm4"), tel("Telefon", "perm4b"), wire=1, back=1, play="R:perm4b L:perm4"),
  step("Gotowe", tel("Telefon", "perm5"), okno("Sklep", "perm5b"), wire=2, back=1, play="L:perm5 L:perm5c"),
  step("Zgubiony", okno("Dom", "perm6"), play="L:perm6 L:perm6b")]),
 dict(t="Dekoder i router na odległość", steps=[
  step("Połącz się z komputera", okno("Ty", "net1"), okno("Dom", "net1b"), wire=1, play="L:net1"),
  step("Kliknij ikonę", okno("Ty", "net2"), okno("Dom", "net1b"), wire=1, play="L:net2 R:net2b"),
  step("Program sam", okno("Ty", "net3"))]),
 dict(t="Nie daj się oszukać", steps=[
  step("Bank, policja", ph("Oszust", ("x", "🎭")), okno("Ty", "scam1"), wire=1),
  step("Gdy program", okno("Ty", "scam2"), okno("Osoba pomagająca", "scam2b")),
  step("Nie podawaj", okno("Ty", "scam3"), play="L:scam3 L:scam3b")]),
]
G.own.setdefault("Osoba pomagająca", ["Osoba pomagająca", "Helper", "Helfende Person", "Assistant", "Quien ayuda", "Chi aiuta", "Quem ajuda", "Helper", "Pomáhající", "Pomáhajúci", "Помічник", "Помощник", "Yardım eden", "协助者"])
G.own["Terminal"] = ["Terminal"] * 8 + ["Terminál", "Terminál", "Термінал", "Терминал", "Terminal", "终端"]; G.own["FTP"] = ["FTP"] * 14
G.save(guides)
