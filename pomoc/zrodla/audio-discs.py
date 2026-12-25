#!/usr/bin/env python3
"""Buduje pomoc/audio-discs.json. Użycie: python3 pomoc/zrodla/audio-discs.py <folder repozytorium Audio-Discs-by-Paker>
Treść: audio-discs.txt, ekrany: ekrany/audio-discs.py (uruchom najpierw). Kolejność instrukcji jest używana w programie (przycisk „Jak to działa” otwiera tę z bieżącej zakładki)."""
from wspolne import Guide, okno, pc, box
G = Guide("audio-discs"); step = G.step
X = lambda s: ("x", s); D = "Napęd"; K = lambda n: okno("Komputer", n)
guides = [
 dict(t="Zgraj płytę CD", steps=[
  step("Włóż płytę z muzyką", K("rip1"), box(D, X("💿")), wire=2, back=1),
  step("Wybierz format, na", K("rip2"), play="L:rip2 L:rip2b"),
  step("Zielony znaczek", K("rip3"))]),
 dict(t="Zamień na MP3", steps=[
  step("Przeciągnij pliki muzyczne", K("conv1"), play="L:conv1 L:conv1b"),
  step("Wybierz format i kliknij", K("conv2"), play="L:conv2 L:conv2b")]),
 dict(t="Nagraj dane lub muzykę", steps=[
  step("W zakładce {Nagrywanie} wybierz rodzaj", K("burn1")),
  step("Przeciągnij pliki i sprawdź", K("burn2"), play="L:burn2 L:burn2b"),
  step("Włóż czystą płytę i kliknij", K("burn3"), play="L:burn3 L:burn3b L:burn3c")]),
 dict(t="Filmy na DVD", steps=[
  step("W zakładce {Nagrywanie} wybierz {DVD", K("dvd1"), play="L:dvd1 L:dvd1b"),
  step("Zobacz na pasku", K("dvd2")),
  step("Włóż czystą płytę DVD", K("dvd3"), box("Odtwarzacz DVD", X("📀 📺")), wire=2, play="L:dvd3 L:dvd3b")]),
 dict(t="Kopiuj płytę", steps=[
  step("Włóż oryginał", K("copy1"), play="L:copy1 L:copy1b"),
  step("Gdy program poprosi", K("copy2"), box(D, X("💿 ⇄ 💿")), play="L:copy2 L:copy2b")]),
 dict(t="Pendrive startowy", steps=[
  step("Włóż pendrive. W", K("usb1"), play="L:usb1 L:usb1b"),
  step("Uwaga: wszystko", K("usb2"), play="L:usb2 L:usb2b"),
  step("Windows zapyta", K("usb3")),
  step("Włóż pendrive do drugiego", box("Pendrive", X("💾")), pc("Drugi komputer", ("c", "F12 · F11 · F8 · Esc"), X("⌨️")), wire=2)]),
 dict(t="Uratuj stare płyty", steps=[
  step("W zakładce {Narzędzia}", K("rescue1"), play="L:rescue1 L:rescue1b"),
  step("Płyta zaczyna", K("rescue2"), play="L:rescue2 L:rescue2b L:rescue2c"),
  step("Raport pokaże", K("rescue3"))]),
]
G.save(guides)
