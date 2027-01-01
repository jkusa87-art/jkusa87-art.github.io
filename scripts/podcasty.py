#!/usr/bin/env python3
"""Katalog podcastów dla „Cała Twoja Muzyka”: popularne podcasty z Podcast Index w 14 językach.

  PODCASTINDEX_KEY=… PODCASTINDEX_SECRET=… python3 scripts/podcasty.py <folder wynikowy> [folder z poprzednim katalogiem]

Zapisuje <język>.json. Podcast raz dodany zostaje (do LIMIT na język), żeby nie znikał słuchaczom z dnia na dzień.
Klucz i hasło są tylko w sekretach GitHuba; nigdy nie trafiają do plików ani do dziennika."""
import hashlib, json, os, pathlib, re, sys, time, urllib.error, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor

LANGS = {"pl": "pl,pl-pl", "en": "en,en-us,en-gb,en-ca,en-au", "de": "de,de-de,de-at,de-ch", "fr": "fr,fr-fr,fr-ca", "es": "es,es-es,es-mx,es-ar", "it": "it,it-it", "pt": "pt,pt-br,pt-pt", "nl": "nl,nl-nl,nl-be",
         "cs": "cs,cs-cz", "sk": "sk,sk-sk", "uk": "uk,uk-ua", "ru": "ru,ru-ru", "tr": "tr,tr-tr", "zh": "zh,zh-cn,zh-tw,zh-hk"}
API, TOP, LIMIT, EPISODES = "https://api.podcastindex.org/api/1.0", 150, 300, 15

def get(path, **q):
    key, secret = os.environ["PODCASTINDEX_KEY"], os.environ["PODCASTINDEX_SECRET"]
    for n in range(4):
        now = str(int(time.time()))
        r = urllib.request.Request(f"{API}{path}?{urllib.parse.urlencode(q)}", headers={"User-Agent": "PakerMusic/1.0 (https://pakersoft.com)", "X-Auth-Key": key, "X-Auth-Date": now, "Authorization": hashlib.sha1((key + secret + now).encode()).hexdigest()})
        try:
            with urllib.request.urlopen(r, timeout=40) as f: return json.load(f)
        except urllib.error.HTTPError as e:
            if e.code in (401, 403): raise SystemExit(f"::error::Podcast Index nie przyjął klucza ({e.code}). Sprawdź sekrety PODCASTINDEX_KEY i PODCASTINDEX_SECRET.")
            err = e.code
        except (OSError, ValueError) as e: err = type(e).__name__
        time.sleep(2 ** n * 2)
    print(f"pominięto {path}: {err}", flush=True); return {}

def text(s, n=200): return re.sub(r"\s+", " ", s).strip()[:n] if isinstance(s, str) else ""
def https(s): return s if isinstance(s, str) and len(s) < 1500 and re.fullmatch(r"https://[^\s\"'<>]+", s) else ""

def feed(f):
    """Opis podcastu z odpowiedzi; None, gdy nie ma czego pokazać."""
    if not isinstance(f.get("id"), int) or not text(f.get("title")): return None
    return dict(i=f["id"], t=text(f["title"]), a=text(f.get("author"), 120), c=https(f.get("artwork")) or https(f.get("image")))

def episodes(o):
    out = []
    for e in o.get("items") or []:
        # strona działa po https, więc pliki tylko po https; film to nie podcast do słuchania
        u = https(e.get("enclosureUrl")); kind = e.get("enclosureType") or "audio/"
        if u and isinstance(e.get("id"), int) and text(e.get("title")) and kind.startswith("audio/"):
            out.append(dict(i=e["id"], t=text(e["title"]), u=u, d=int(e.get("duration") or 0), s=int(e.get("datePublished") or 0)))
    return sorted(out, key=lambda e: -e["s"])[:EPISODES]

def catalog(lang, codes, old):
    since = int(time.time()) - 30 * 86400
    new = [x for x in map(feed, get("/podcasts/trending", max=TOP, lang=codes, since=since).get("feeds") or []) if x]
    before = {f["i"]: f for f in old}; seen = {f["i"] for f in new}
    todo = (new + [f for f in old if f["i"] not in seen])[:LIMIT]
    def fill(f):
        e = episodes(get("/episodes/byfeedid", id=f["i"], max=EPISODES)) or before.get(f["i"], {}).get("e")
        return dict(f, e=e) if e else None
    with ThreadPoolExecutor(4) as p: return [f for f in p.map(fill, todo) if f], len(new)

def main():
    out = pathlib.Path(sys.argv[1]); prev = pathlib.Path(sys.argv[2]) if len(sys.argv) > 2 else None; out.mkdir(parents=True, exist_ok=True); full = 0
    for lang, codes in LANGS.items():
        try: old = json.loads((prev / f"{lang}.json").read_text("utf-8"))["feeds"] if prev else []
        except (OSError, ValueError, KeyError): old = []
        feeds, n = catalog(lang, codes, old); feeds = feeds or old; full += bool(n)
        (out / f"{lang}.json").write_text(json.dumps(dict(v=1, date=time.strftime("%Y-%m-%d"), feeds=feeds), ensure_ascii=False, separators=(",", ":")), "utf-8")
        print(lang, len(feeds), "podcastów, popularnych teraz:", n, flush=True)
    if not full: raise SystemExit("::error::Podcast Index nie oddał żadnej listy")

if __name__ == "__main__": main()
