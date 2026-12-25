#!/usr/bin/env python3
"""Buduje pomoc/audio-discs.json. Użycie: python3 pomoc/zrodla/audio-discs.py <folder repozytorium Audio-Discs-by-Paker>
Treść: audio-discs.txt. Kolejność instrukcji jest używana w programie (przycisk „Jak to działa” otwiera tę z bieżącej zakładki)."""
from wspolne import Guide, pc, box
G = Guide("audio-discs"); step = G.step
X = lambda s: ("x", s); C = "Komputer"; D = "Napęd"
guides = [
 dict(t="Zgraj płytę CD", steps=[
  step("Włóż płytę z muzyką", pc(C, ("h", "Zgrywanie CD"), ("k", "Tytuł", 1), ("k", "Wykonawca", 1), ("k", "Okładka", 1)), box(D, X("💿")), wire=2, back=1),
  step("Wybierz format, na", pc(C, ("f", "Format", "MP3 · 320 kbps"), ("b", "Zgraj zaznaczone", "p"), ("p", "czytam płytę")), box(D, X("💿")), wire=2, back=1, tap=["L0", "L1"]),
  step("Zielony znaczek", pc(C, ("o", "Utwór", "1"), ("o", "Utwór", "2"), ("o", "Utwór", "3"), ("b", "Pokaż pliki")), None, tap=["L3"])]),
 dict(t="Zamień na MP3", steps=[
  step("Przeciągnij pliki muzyczne", pc(C, ("h", "Konwersja"), X("🎵 🎬"), ("w", "Przeciągnij tutaj pliki audio")), None, tap=["L1"]),
  step("Wybierz format i kliknij", pc(C, ("f", "Na jaki format", "MP3"), ("b", "Konwertuj", "p"), ("p", "konwertuję")), None, tap=["L0", "L1"])]),
 dict(t="Nagraj dane lub muzykę", steps=[
  step("W zakładce {Nagrywanie} wybierz rodzaj", pc(C, ("h", "Nagrywanie"), ("b", "Płyta z danymi"), ("b", "Audio CD"), ("b", "MP3 do auta")), box("Radio w aucie", X("🚗 🎶")), tap=["L1", "L3"]),
  step("Przeciągnij pliki i sprawdź", pc(C, X("📁 🎵"), ("h", "Miejsce na płycie"), ("p", "Audio CD", "62 / 80 min")), None, tap=["L0"]),
  step("Włóż czystą płytę i kliknij", pc(C, ("b", "Nagraj płytę", "p"), ("p", "nagrywam")), box("Nagrywarka", X("💿 🔥")), wire=2, tap=["L0"])]),
 dict(t="Filmy na DVD", steps=[
  step("W zakładce {Nagrywanie} wybierz {DVD", pc(C, ("h", "Nagrywanie"), ("b", "DVD-Video"), X("📱 🎬")), None, tap=["L1", "L2"]),
  step("Zobacz na pasku", pc(C, ("h", "Miejsce na płycie"), X("🎬 🎬 🎬"), ("p", "Jakość", "2:05:00")), None),
  step("Włóż czystą płytę DVD", pc(C, ("b", "Nagraj płytę", "p"), ("p", "nagrywam")), box("Odtwarzacz DVD", X("📀 📺")), wire=2, tap=["L0"])]),
 dict(t="Kopiuj płytę", steps=[
  step("Włóż oryginał", pc(C, ("h", "Kopiuj płytę"), ("b", "Kopiuj", "p"), ("p", "czytam płytę")), box(D, X("💿")), wire=2, back=1, tap=["L1"]),
  step("Gdy program poprosi", pc(C, ("h", "Włóż czystą płytę"), ("b", "Dalej", "p"), ("p", "nagrywam")), box(D, X("💿 ⇄ 💿")), wire=2, tap=["L1"])]),
 dict(t="Pendrive startowy", steps=[
  step("Włóż pendrive. W", pc(C, ("h", "Pendrive startowy z ISO"), ("f", "Plik ISO", "Windows.iso"), ("f", "Pendrive", "E: 32 GB")), box("Pendrive", X("🔌 💾")), wire=1, tap=["L1", "L2"]),
  step("Uwaga: wszystko", pc(C, ("h", "Usunąć wszystko z pendrive’a?"), ("f", "Pendrive", "E: 32 GB"), ("b", "Anuluj"), ("b", "Usuń i zapisz", "d")), box("Pendrive", X("⚠️ 🗑️")), tap=["L1"]),
  step("Windows zapyta", pc(C, X("🛡️"), ("p", "zapisuję na pendrive")), box("Pendrive", X("💾")), wire=2),
  step("Włóż pendrive do drugiego", box("Pendrive", X("💾")), pc("Drugi komputer", ("c", "F12 · F11 · F8 · Esc"), X("⌨️")), wire=2)]),
 dict(t="Uratuj stare płyty", steps=[
  step("W zakładce {Narzędzia}", pc(C, ("b", "Sprawdź płytę", "p"), ("m", "000000010000000112210000000100000000000000000000")), box(D, X("💿 🔍")), wire=2, back=1, tap=["L0"]),
  step("Płyta zaczyna", pc(C, ("f", "Gdzie zapisać", "D:\\"), ("b", "Ratuj pliki", "p"), ("p", "ratuję pliki")), box(D, X("💿 🛟")), wire=2, back=1, tap=["L0", "L1"]),
  step("Raport pokaże", pc(C, ("h", "Raport odzysku plików"), ("o", "Odzyskane w całości"), ("e", "nieczytelne")), None)]),
]
G.save(guides)
