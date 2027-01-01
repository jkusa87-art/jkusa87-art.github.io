#!/usr/bin/env python3
"""Robot podcastów: raz dziennie pobiera z Podcast Index popularne podcasty w każdym języku i ich ostatnie odcinki do podcasty/<język>.json.

Czyta je Cała Twoja Muzyka by Paker. Klucz jest tylko w sekretach repozytorium (PODCASTINDEX_KEY, PODCASTINDEX_SECRET), nigdy w programie.
Jeden odcinek to jeden wiersz pliku, więc codzienna zmiana jest mała. Gdy któryś język się nie pobierze, zostaje jego poprzedni plik.
Test bez sieci: python3 scripts/podcasty.py --test
"""
import hashlib
import json
import os
from pathlib import Path
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

OUT = Path(__file__).resolve().parents[1] / "podcasty"
API = "https://api.podcastindex.org/api/1.0/"
LANGS = {"pl": "pl,pl-pl", "en": "en,en-us,en-gb,en-ca,en-au", "de": "de,de-de,de-at,de-ch", "fr": "fr,fr-fr,fr-ca,fr-be", "es": "es,es-es,es-mx,es-ar,es-us",
         "it": "it,it-it", "pt": "pt,pt-br,pt-pt", "nl": "nl,nl-nl,nl-be", "cs": "cs,cs-cz", "sk": "sk,sk-sk", "uk": "uk,uk-ua", "ru": "ru,ru-ru", "tr": "tr,tr-tr", "zh": "zh,zh-cn,zh-tw,zh-hans,zh-hant"}
SHOWS, EPISODES, ENOUGH = 48, 15, 3


def text(s, n=200):
    return re.sub(r"\s+", " ", re.sub(r"[\x00-\x1f\x7f]", " ", s)).strip()[:n] if isinstance(s, str) else ""


def https(s):
    return s if isinstance(s, str) and len(s) < 1500 and re.fullmatch(r"https://[^\s\"'<>\\]+", s) else ""


def num(v):
    return int(v) if isinstance(v, (int, float)) and v > 0 else 0


def episode(e):
    """Tylko dźwięk pod bezpiecznym adresem; film i adres http by nie zagrały."""
    if not isinstance(e, dict) or not num(e.get("id")) or not text(e.get("title")) or not https(e.get("enclosureUrl")) or not str(e.get("enclosureType") or "audio/").startswith("audio/"):
        return None
    return {"id": num(e["id"]), "t": text(e["title"]), "d": num(e.get("datePublished")), "s": num(e.get("duration")), "u": e["enclosureUrl"]}


def show(f, items):
    eps, seen = [], set()
    for e in sorted(filter(None, map(episode, items)), key=lambda e: (-e["d"], -e["id"])):
        if e["id"] not in seen and e["u"] not in seen:
            seen |= {e["id"], e["u"]}
            eps.append(e)
    if not eps or not num(f.get("id")) or not text(f.get("title")):
        return None
    return {"id": num(f["id"]), "t": text(f["title"]), "a": text(f.get("author"), 120), "c": https(f.get("artwork")) or https(f.get("image")), "w": https(f.get("link")), "e": eps[:EPISODES]}


def dump(shows):
    j = lambda o: json.dumps(o, ensure_ascii=False, separators=(",", ":"))
    return '{"v":1,"p":[\n' + ",\n".join(j({k: v for k, v in s.items() if k != "e"})[:-1] + ',"e":[\n' + ",\n".join(map(j, s["e"])) + "\n]}" for s in shows) + "\n]}\n"


def get(path, **q):
    key, secret = os.environ["PODCASTINDEX_KEY"].strip(), os.environ["PODCASTINDEX_SECRET"].strip()
    for n in range(4):
        now = str(int(time.time()))
        r = urllib.request.Request(API + path + "?" + urllib.parse.urlencode(q), headers={"User-Agent": "PakerMusic/1.0 (pakersoft.com)", "X-Auth-Date": now, "X-Auth-Key": key,
                                   "Authorization": hashlib.sha1((key + secret + now).encode()).hexdigest()})
        try:
            with urllib.request.urlopen(r, timeout=40) as a:
                return json.load(a)
        except urllib.error.HTTPError as e:
            if e.code in (401, 403):
                sys.exit(f"::error::Podcast Index nie przyjął klucza ({e.code})")
            err = f"HTTP {e.code}"
        except (OSError, ValueError) as e:
            err = type(e).__name__
        time.sleep(4 * (n + 1))
    raise RuntimeError(err)


def main():
    miss = [k for k in ("PODCASTINDEX_KEY", "PODCASTINDEX_SECRET") if not os.environ.get(k, "").strip()]
    if miss:
        sys.exit("::error::Brak sekretu w repozytorium: " + ", ".join(miss))
    OUT.mkdir(exist_ok=True)
    bad = 0
    for lang, codes in LANGS.items():
        try:
            feeds = get("podcasts/trending", max=SHOWS + 30, lang=codes, since=int(time.time()) - 14 * 86400, notcat="Sexuality").get("feeds") or []
            shows = []
            for f in feeds:
                if len(shows) == SHOWS:
                    break
                try:
                    s = show(f, get("episodes/byfeedid", id=f["id"], max=EPISODES + 5).get("items") or [])
                except RuntimeError as e:
                    print(f"  {lang}: pominięty podcast, {e}")
                    continue
                if s:
                    shows.append(s)
                time.sleep(0.15)
        except RuntimeError as e:
            print(f"::warning::{lang}: {e}, zostaje poprzedni plik")
            bad += 1
            continue
        print(f"{lang}: {len(feeds)} popularnych, {len(shows)} w katalogu, odcinki: {sum(len(s['e']) for s in shows)}")
        if len(shows) < ENOUGH:
            print(f"::warning::{lang}: za mało podcastów, zostaje poprzedni plik")
            bad += 1
            continue
        (OUT / f"{lang}.json").write_text(dump(shows), encoding="utf-8")
    if bad > len(LANGS) // 2:
        sys.exit("::error::Większość języków się nie pobrała")


def test():
    e = {"id": 7, "title": " Odcinek\n1 ", "datePublished": 100, "duration": None, "enclosureUrl": "https://a.example/1.mp3", "enclosureType": "audio/mpeg"}
    f = {"id": 5, "title": "Podcast", "author": "Ktoś", "image": "javascript:1", "link": "https://a.example/"}
    s = show(f, [e, e, {**e, "id": 8, "datePublished": 200, "enclosureUrl": "https://a.example/2.mp3"}, {**e, "id": 9, "enclosureUrl": "http://a.example/3.mp3"}, {**e, "id": 10, "enclosureType": "video/mp4", "enclosureUrl": "https://a.example/4.mp4"}, None])
    assert [x["id"] for x in s["e"]] == [8, 7] and s["e"][1]["t"] == "Odcinek 1" and s["e"][1]["s"] == 0 and s["c"] == ""
    assert show(f, []) is None and json.loads(dump([s, s]))["p"][1] == s
    print("OK")


if __name__ == "__main__":
    test() if sys.argv[1:] == ["--test"] else main()
