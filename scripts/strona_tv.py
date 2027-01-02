"""Strona pakersoft.com/tv dla programu Downloader na telewizorze: zwykłe duże odnośniki do APK, bez skryptów. python3 scripts/strona_tv.py [kod]"""
import html, json, re, sys
from pathlib import Path
from rama import FOOT, HEAD, TOP
R = Path(__file__).resolve().parents[1]; d = json.loads((R / "apps.json").read_text("utf-8")); apps = {a["id"]: a for a in (d["apps"] if isinstance(d, dict) else d)}
out = R / "tv" / "index.html"; old = re.search(r'data-kod="(\d*)"', out.read_text("utf-8")) if out.exists() else None; kod = sys.argv[1] if len(sys.argv) > 1 else old[1] if old else ""
FIRST = ["video", "music", "iptv", "radio", "web-browser", "file-manager-ai", "paker", "photo"]
ids = FIRST + [i for i, a in apps.items() if a.get("android") and i not in FIRST and "{" not in a["android"]["asset"]]
KODY = {"iptv": "6846118", "radio": "6408992", "video": "6526891"}  # go.aftvnews.com: od razu plik APK z najnowszego wydania
def tile(name, img, url, big="", code=""): return f'<a class="k{big}" href="{html.escape(url)}"><img src="{img}" alt="" width="72" height="72"><b>{html.escape(name)}</b>{f"""<span class="kod">{code}</span>""" if code else ""}</a>'
def app(i, code=""):
    a = apps[i]; img = f"/img/{i}.png"; img = img if (R / img[1:]).exists() else a["icon"]
    return tile(a["name"].replace(" by Paker", ""), img, f'https://github.com/{a["repo"]}/releases/latest/download/{a["android"]["asset"]}', code=code)
page = f'''<!doctype html>
<html lang="pl" data-kod="{kod}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Paker na telewizor</title><meta name="description" content="Programy Paker na Android TV: wpisz kod w programie Downloader i zainstaluj pilotem.">{HEAD}
<style>body{{font-size:18px}}.k{{min-height:140px}}.g{{grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:14px}}.trzy{{grid-template-columns:repeat(auto-fit,minmax(200px,1fr));max-width:900px}}.big{{flex-direction:row;min-height:110px;background:var(--brand);border-color:var(--brand);color:#160c03}}.big b{{font-size:24px}}.k .kod,.kod{{color:var(--accent);font-size:30px;font-weight:700;letter-spacing:.03em}}main h2{{margin-top:26px!important}}main a:focus{{outline:5px solid var(--brand);outline-offset:3px}}</style></head><body data-page="doc">{TOP}<main>
<h1>Paker na telewizor <small>/ Paker for TV</small></h1>
{f'<p>Kod do tej strony w programie Downloader / Downloader code for this page: <span class="kod">{kod}</span></p>' if kod else ''}
<h2>Kod od razu do programu / Code straight to the app</h2>
<div class="g trzy">
{chr(10).join(app(i, k) for i, k in KODY.items())}
</div>
<h2>Wszystkie programy / All apps</h2>
<p>Najwygodniej zainstalować Menedżer aplikacji: z niego zainstalujesz i zaktualizujesz całą resztę. / Install the App Manager first: it installs and updates all the others.</p>
{tile("Menedżer aplikacji / App Manager", "/img/menedzer.png", "https://github.com/jkusa87-art/Paker-Menedzer/releases/latest/download/Paker-Menedzer-Android.apk", " big")}
<p>Telewizor Samsung albo LG (bez Androida)? / Samsung or LG TV (not Android)? <a href="/radio-tv/">Radio</a> · <a href="/iptv-tv/">IPTV</a> · <a href="/wideo-tv/">Całe Twoje Wideo i Muzyka</a><br>Telewizor Hisense albo inny z systemem VIDAA? / Hisense or another VIDAA TV? <a href="/vidaa/">pakersoft.com/vidaa</a></p>
<h2>Albo od razu program / Or pick an app</h2>
<div class="g">
{chr(10).join(app(i) for i in ids)}
</div></main>
{FOOT}
</body></html>
'''
out.parent.mkdir(exist_ok=True); out.write_text(page, "utf-8"); print(len(ids), "programów, kod:", kod or "brak")
