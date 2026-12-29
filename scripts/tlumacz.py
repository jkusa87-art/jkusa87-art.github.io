"""Robot tłumacz: angielskie zdania z scripts/opisy.txt → 12 pozostałych języków, do scripts/opisy/<język>.json ({angielski: tłumaczenie}).

Uruchamia go .github/workflows/tlumacz.yml po zmianie opisów. Tłumaczy tylko zdania, których jeszcze nie ma; poprawione ręcznie zostają.
Model: MADLAD-400 3B (Google, Apache-2.0), działa na maszynie GitHuba, bez konta i opłat. Zdanie, które nie przejdzie kontroli, zostaje po angielsku.
  python3 scripts/tlumacz.py [--sprawdz]   (--sprawdz: tylko pokaż, ile brakuje)"""
import json, re, sys, time
import strona

LANGS = "de fr es it pt nl cs sk uk ru tr zh".split()
OUT = strona.ROOT / "scripts/opisy"
MODEL, TOKENS = "santhosh/madlad400-3b-ct2", "google/madlad400-3b-mt"
NAMES = re.compile(r"\b(?:[A-Z]{2,}[A-Z0-9/.-]*|[A-Z][a-z]+[A-Z]\w*|Windows|Android|Linux|Excel|Netflix|Spotify|Discord|Telegram|Dropbox|Epson|Canon|Brother|Xbox|Paker|Gmail|Google|Teams|Zoom|Twitch|Microsoft|Defender)\b")
FREE = {"AI", "PDF", "PIN", "USB", "TV", "TVs", "CD", "CDs", "DVD", "DVDs", "GIFs", "SMS", "ID", "SSD", "SSDs", "RAM", "IP"}


def fault(src, out):
    """Powód odrzucenia albo ''."""
    if not out or out.strip() == src:
        return "puste lub bez zmian"
    digits = lambda s: sorted(re.findall(r"\d+", s))
    if digits(src) != digits(out):
        return "inne liczby"
    if not .2 < len(out) / len(src) < 2.4:
        return "dziwna długość"
    names = [w for w in NAMES.findall(src) if w not in FREE]
    lost = [w for w in names if w.lower().rstrip(".") not in out.lower()]
    if len(lost) > 1:
        return "zgubione nazwy: " + ", ".join(lost)
    words = out.lower().split()
    if any(words[i] == words[i + 1] == words[i + 2] for i in range(len(words) - 2)):
        return "powtórzenia"
    return ""


def main():
    lines = list(dict.fromkeys(x for app in strona.details().values() for k in ("can", "know") for x in app["en"][k]))
    OUT.mkdir(exist_ok=True)
    have = {l: json.loads((OUT / f"{l}.json").read_text("utf-8")) if (OUT / f"{l}.json").is_file() else {} for l in LANGS}
    todo = {l: [x for x in lines if x not in have[l]] for l in LANGS}
    print({l: len(v) for l, v in todo.items()}, flush=True)
    if "--sprawdz" in sys.argv:
        return
    if any(todo.values()):
        import ctranslate2, sentencepiece
        from huggingface_hub import hf_hub_download, snapshot_download
        sp = sentencepiece.SentencePieceProcessor(hf_hub_download(TOKENS, "spiece.model"))
        folder = snapshot_download(MODEL)
        print(folder, flush=True)
        model = ctranslate2.Translator(folder, device="cpu", compute_type="int8", inter_threads=1, intra_threads=4)
    for l in LANGS:
        start, bad = time.time(), 0
        # każde zdanie osobno: przy dwóch naraz model potrafi zgubić drugie
        split = {x: re.split(r"(?<=[.?!])\s+(?=[A-Z“])", x) for x in todo[l]}
        parts = list(dict.fromkeys(p for v in split.values() for p in v))
        if parts:
            res = model.translate_batch([sp.encode(f"<2{l}> {p}", out_type=str) for p in parts], batch_type="tokens", max_batch_size=1024, beam_size=4, repetition_penalty=1.1, max_decoding_length=200)
            done = {p: sp.decode(r.hypotheses[0]).strip() for p, r in zip(parts, res)}
            for x, v in split.items():
                out = ("" if l == "zh" else " ").join(done[p] for p in v)
                why = fault(x, out)
                if why:
                    bad += 1
                    print(f"  {l}: {why}: {x} → {out}")
                else:
                    have[l][x] = out
        (OUT / f"{l}.json").write_text(json.dumps({x: have[l][x] for x in lines if x in have[l]}, ensure_ascii=False, indent=0) + "\n", "utf-8")
        print(l, len(todo[l]), "opisów, odrzucone:", bad, round(time.time() - start), "s", flush=True)


if __name__ == "__main__":
    main()
