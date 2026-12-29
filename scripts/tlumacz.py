"""Robot tłumacz: angielskie zdania z scripts/opisy.txt → 12 pozostałych języków, do scripts/opisy/<język>.json ({angielski: tłumaczenie}).

Uruchamia go .github/workflows/tlumacz.yml po zmianie opisów. Tłumaczy tylko zdania, których jeszcze nie ma; poprawione ręcznie zostają.
Model: MADLAD-400 3B (Google, Apache-2.0), działa na maszynie GitHuba, bez konta i opłat. Zdanie, które nie przejdzie kontroli, zostaje po angielsku.
  python3 scripts/tlumacz.py [--sprawdz]   (--sprawdz: tylko pokaż, ile brakuje)"""
import json, re, sys, time
import strona

LANGS = "de fr es it pt nl cs sk uk ru tr zh".split()
OUT = strona.ROOT / "scripts/opisy"
MODEL, REVISION, TOKENS = "santhosh/madlad400-3b-ct2", "c32ad0cf118807ea6258d14be137547155842723", "google/madlad400-3b-mt"
NAMES = re.compile(r"\b(?:[A-Z]{2,}[A-Z0-9/.-]*|[A-Z][a-z]+[A-Z]\w*|Windows|Android|Linux|Excel|Netflix|Spotify|Discord|Telegram|Dropbox|Epson|Canon|Brother|Xbox|Paker|Gmail|Google|Teams|Zoom|Twitch|Microsoft|Defender)\b")
FREE = {"AI", "PDF", "PIN", "USB", "TV", "TVs", "CD", "CDs", "DVD", "DVDs", "GIFs", "SMS", "ID", "SSD", "SSDs", "RAM", "IP", "MB", "GB"}


def sentences(text):
    """Liczba zdań; kropki w liczbach i skrótach (8.1, r.) się nie liczą."""
    return len(re.findall(r"(?:[.?!…][”»\"]?(?=\s+\S)|[。？！](?=\s*[^\s”]))", text.strip())) + 1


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
    if any(out.lower().count(w.lower()) > src.lower().count(w.lower()) for w in set(names) if len(w) > 3):
        return "powtórzona nazwa"
    if sentences(out) != sentences(src):
        return "inna liczba zdań"   # model potrafi dopisać coś od siebie
    if len(out) / len(src) > (.9 if re.search("[\u4e00-\u9fff]", out) else 1.9) and len(src) > 25:
        return "za długie"
    words = out.lower().split()
    if any(words[i] == words[i + 1] == words[i + 2] for i in range(len(words) - 2)):
        return "powtórzenia"
    return ""


def tidy(lang, text):
    if lang == "zh":  # chińska interpunkcja zamiast łacińskiej
        for a, b in ((",", "，"), (";", "；"), (":", "："), ("(", "（"), (")", "）")):
            text = re.sub(rf"(?<=[\u4e00-\u9fff”）])\s*{re.escape(a)}\s*|\s*{re.escape(a)}\s*(?=[\u4e00-\u9fff“])", b, text)
        text = re.sub(r"\s*([、。，；：（）])\s*", r"\1", text)
    return text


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
        folder = snapshot_download(MODEL, revision=REVISION)
        print(folder, flush=True)
        model = ctranslate2.Translator(folder, device="cpu", compute_type="int8", inter_threads=1, intra_threads=4)
    for l in LANGS:
        start, bad = time.time(), 0
        # „</s>” na końcu jest konieczne: bez znaku końca model dopisuje zmyślone zdania; każde zdanie osobno: przy dwóch naraz model potrafi zgubić drugie
        split = {x: re.split(r"(?<=[.?!])\s+(?=[A-Z“])", x) for x in todo[l]}
        parts = list(dict.fromkeys(p for v in split.values() for p in v))
        if parts:
            res = model.translate_batch([sp.encode(f"<2{l}> {p}", out_type=str) + ["</s>"] for p in parts], batch_type="tokens", max_batch_size=1024, beam_size=4, num_hypotheses=4, max_decoding_length=200)
            done = {}
            for p, r in zip(parts, res):  # pierwsza z czterech propozycji, która przechodzi kontrolę
                tries = [tidy(l, sp.decode(h).strip()) for h in r.hypotheses]
                # gdy model dopisał coś po dobrym zdaniu, bierzemy samo pierwsze zdanie
                tries += [re.split(r"(?<=[a-zà-ÿа-яіїєґčďěňřšťůžľĺŕığşçöü)\u4e00-\u9fff][.?!。？！])\s*(?=[^\s.)”»])", x)[0] for x in tries]
                done[p] = next((x for x in tries if not fault(p, x)), tries[0])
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
