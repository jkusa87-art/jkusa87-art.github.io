#!/usr/bin/env python3
"""Robot podcastów na udawanych odpowiedziach: wybór odcinków, pamięć starych podcastów, brak klucza w plikach."""
import json, os, pathlib, sys, tempfile
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1] / "scripts"))
import podcasty as P
os.environ.update(PODCASTINDEX_KEY="KLUCZ", PODCASTINDEX_SECRET="TAJNE")
ep = lambda i, **k: {"id": i, "title": f"Odcinek {i}", "enclosureUrl": f"https://a.example/{i}.mp3", "enclosureType": "audio/mpeg", "duration": 60, "datePublished": i, **k}
def fake(path, **q):
    if "trending" in path: return {"feeds": [{"id": 1, "title": " Pierwszy  podcast ", "author": "Ktoś", "image": "http://x/a.jpg", "artwork": "https://x/b.jpg"}, {"id": 2, "title": ""}, {"id": 4, "title": "Bez odcinków"}]}
    return {1: {"items": [ep(5), ep(9, duration=None), ep(6, enclosureUrl="http://a.example/6.mp3"), ep(7, enclosureType="video/mp4")]}, 3: {}, 4: {"items": []}}[q["id"]]
P.get = fake
old = [{"i": 3, "t": "Stary", "a": "", "c": "", "e": [{"i": 30, "t": "s", "u": "https://a.example/30.mp3", "d": 1, "s": 1}]}]
with tempfile.TemporaryDirectory() as d:
    a, b = pathlib.Path(d, "a"), pathlib.Path(d, "b"); a.mkdir(); (a / "pl.json").write_text(json.dumps({"feeds": old}), "utf-8")
    sys.argv = ["x", str(b), str(a)]; P.main(); o = json.loads((b / "pl.json").read_text("utf-8"))
    assert [f["i"] for f in o["feeds"]] == [1, 3], o
    assert o["feeds"][0] == {"i": 1, "t": "Pierwszy podcast", "a": "Ktoś", "c": "https://x/b.jpg", "e": [{"i": 9, "t": "Odcinek 9", "u": "https://a.example/9.mp3", "d": 0, "s": 9}, {"i": 5, "t": "Odcinek 5", "u": "https://a.example/5.mp3", "d": 60, "s": 5}]}, o
    assert len(list(b.glob("*.json"))) == 14 and not any("KLUCZ" in f.read_text() or "TAJNE" in f.read_text() for f in b.glob("*"))
print("Robot podcastów: OK")
