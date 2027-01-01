#!/usr/bin/env python3
"""Buduje pomoc/iptv.json. Użycie: python3 pomoc/zrodla/iptv.py <folder repozytorium IPTV-by-Paker>
Treść: iptv.txt, ekrany: ekrany/iptv.py (uruchom najpierw). Kolejność instrukcji jest używana w programie (przycisk „Jak to działa” otwiera tę, która pasuje do ekranu)."""
from wspolne import Guide, okno
G = Guide("iptv"); step = G.step
K = lambda n: okno("Komputer", n); V = lambda n: okno("Telewizor", n)
guides = [
 dict(t="Dodaj swoją listę", steps=[
  step("W programie nie ma", K("add1"), play="L:add1 L:add1b"),
  step("Wpisz dane od", K("add2")),
  step("Gotowe, kanały", K("add3"), play="L:add3 L:add3b")]),
 dict(t="Kanały i archiwum", steps=[
  step("Kliknij kanał, a obraz", K("tv1"), play="L:tv1 L:tv1b L:tv1c"),
  step("Strzałki nad", K("epg1"), play="L:epg1 L:epg1b L:epg1c"),
  step("Spóźniłeś", K("arch1"), play="L:arch1 L:arch1b L:arch1c")]),
 dict(t="Ulubione i porządek", steps=[
  step("Kliknij kanał prawym", K("fav1"), play="L:fav1 L:fav1b L:fav1c"),
  step("Tak samo kliknij", K("hide1")),
  step("Kliknij {Szukaj}", K("find1"), play="L:find1 L:find1b")]),
 dict(t="Filmy i seriale", steps=[
  step("Filmy i seriale z", K("vod1"), play="L:vod1 L:vod1b"),
  step("Przerwałeś", K("vod2"), play="L:vod2 L:vod2b"),
  step("Język i napisy", K("vod3"), play="L:vod3 L:vod3b")]),
 dict(t="Oglądanie z pilotem", steps=[
  step("Na pełnym ekranie", V("rem1"), play="L:rem1 L:rem1b"),
  step("Przytrzymaj OK", V("rem2"), play="L:rem2 L:rem2a L:rem2b"),
  step("Wolisz inaczej", V("rem3"))]),
 dict(t="Blokada dla dzieci", steps=[
  step("Kliknij zębatkę", K("lock0"), play="L:lock0 L:lock0b L:lock1"),
  step("Włącz pierwszy", K("lock1b"), play="L:lock1b L:lock1c"),
  step("Kliknij grupę prawym", K("lock2")),
  step("Grupa ma teraz", K("lock3"), play="L:lock3 L:lock3b")]),
 dict(t="Przenieś na inne urządzenie", steps=[
  step("W ustawieniach programu otwórz {Ogólne}", K("copy1"), play="L:copy1 L:copy1b"),
  step("Przenieś plik", okno("Drugie urządzenie", "copy2"))]),
 dict(t="Z komputera na Hisense", steps=[
  step("Telewizor Hisense nie", K("his1"), play="L:his1 L:his1b"),
  step("Pojawi się adres", K("his2")),
  step("Na telewizorze otworzy", V("his3"))]),
]
G.save(guides)
