"""Podstrony programów (programy/<adres>/), pulpit/, strona/dane.js i sitemap.xml z apps.json, scripts/opisy.txt i strona/adresy.json.

Uruchamia to scripts/generate_catalog.py. Nowy program: wpis w apps.json i opis w scripts/opisy.txt; adres i barwę kafla skrypt dopisze sam (barwa z ikony wymaga biblioteki Pillow, a scripts/barwy.py pilnuje, żeby obok siebie nie stały podobne tła).
Raz nadanego adresu w strona/adresy.json nie zmieniamy, bo prowadzą do niego odnośniki i Google."""
import colorsys, hashlib, html, json, re
from pathlib import Path
import barwy

ROOT = Path(__file__).resolve().parents[1]
SITE = "https://pakersoft.com/"
e = lambda s: html.escape(s, quote=True)


def local(url):
    return re.sub(r"^https://(pakersoft\.com|jkusa87-art\.github\.io)/", "/", url or "")


def hue(app):
    """Główna barwa ikony; pomarańcz jest na każdej, więc wygrywa tylko, gdy nie ma innej."""
    from PIL import Image
    h = [0] * 36
    image = Image.open(ROOT / local(app["icon"]).lstrip("/").split("?")[0]).convert("RGBA").resize((64, 64)).load()
    for r, g, b, a in (image[x, y] for x in range(64) for y in range(64)):
        t, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
        if a >= 128 and s > .35 and v > .25:
            h[int(t * 36) % 36] += s * v
    near = lambda t, i: t[i] + t[i - 1] + t[(i + 1) % 36]
    best = max(range(36), key=lambda i: near(h, i))
    if best in (1, 2, 3, 4):
        rest = [0 if i < 6 else x for i, x in enumerate(h)]
        other = max(range(36), key=lambda i: near(rest, i))
        best = other if near(rest, other) > .12 * (sum(h) or 1) else best
    return best * 10 + 5


def addresses(data, check=False):
    apps = data["apps"]
    known = json.loads((ROOT / "strona/adresy.json").read_text("utf-8"))
    for app in apps:
        if app["id"] in known:
            continue
        item = {} if app.get("game") else {"slug": re.sub(r"[^a-z0-9]+", "-", re.sub(r" by Paker$", "", app["names"]["pl"]).lower().translate(str.maketrans("ąćęłńóśźż", "acelnoszz"))).strip("-")}
        item["icon"] = hue(app)   # barwa ikony; „hue” to barwa kafla
        known[app["id"]] = item
    slugs = [x["slug"] for x in known.values() if "slug" in x]
    if len(slugs) != len(set(slugs)):
        raise ValueError("Dwa programy mają ten sam adres w strona/adresy.json")
    ids = [a["id"] for a in apps]
    if check:
        return known
    hues = barwy.assign(data, {i: known[i]["hue"] for i in ids if "hue" in known[i]}, {i: known[i]["icon"] for i in ids})
    for i in ids:
        known[i]["hue"] = hues[i]
    for item in known.values():
        item.setdefault("hue", item["icon"])   # programy zdjęte z katalogu
    return known


def details():
    out, item = {}, None
    for number, line in enumerate((ROOT / "scripts/opisy.txt").read_text("utf-8").splitlines(), 1):
        if line.startswith("## "):
            item = out[line[3:].strip()] = {l: {"can": [], "know": []} for l in ("pl", "en")}
        elif line[:2] in ("+ ", "! "):
            parts = line[2:].split(" | ")
            if len(parts) != 2:
                raise ValueError(f"scripts/opisy.txt:{number}: ma być „po polsku | po angielsku”")
            for l, text in zip(("pl", "en"), parts):
                item[l]["can" if line[0] == "+" else "know"].append(text.strip())
        elif line.strip() and not line.startswith("#"):
            raise ValueError(f"scripts/opisy.txt:{number}: nieznany początek wiersza")
    return out


def translated(info):
    """Pozostałe języki z scripts/opisy/<język>.json ({angielskie zdanie: tłumaczenie}); brakujące albo zmienione zdanie jest po angielsku."""
    for file in sorted((ROOT / "scripts/opisy").glob("*.json")):
        words = json.loads(file.read_text("utf-8"))
        for item in info.values():
            item[file.stem] = {k: [words.get(x, x) for x in item["en"][k]] for k in ("can", "know")}
    return info


def page(kind, title, description, path, body, versions, image="img/paker.png", extra="", attrs="", data=None):
    script = lambda f: f'<script src="/strona/{f}?v={versions[f]}"></script>'
    ld = f'\n<script type="application/ld+json">{json.dumps(data, ensure_ascii=False).replace("<", chr(92) + "u003c")}</script>' if data else ""
    return f"""<!DOCTYPE html>
<html lang="pl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">{extra}
<title>{e(title)}</title><meta name="description" content="{e(description)}">
<link rel="canonical" href="{SITE}{path}"><meta property="og:type" content="website"><meta property="og:title" content="{e(title)}"><meta property="og:description" content="{e(description)}"><meta property="og:url" content="{SITE}{path}"><meta property="og:image" content="{SITE}{image}">
<link rel="icon" href="/favicon.ico?v=4" sizes="any"><link rel="icon" type="image/png" sizes="32x32" href="/favicon.png?v=4"><link rel="apple-touch-icon" href="/apple-touch-icon.png?v=4">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&amp;display=swap"><link rel="stylesheet" href="/strona/strona.css?v={versions['strona.css']}">
<script>document.documentElement.classList.add('js');try{{var s=localStorage.getItem('theme');document.documentElement.classList.toggle('dark',s==='dark'||(!s&&matchMedia('(prefers-color-scheme: dark)').matches));}}catch(e){{}}</script>
{script('dane.js')}{ld}
</head><body data-page="{kind}"{attrs}>
<header class="top"></header>
{body}
{script('teksty.js')}{script('strona.js')}<script src="/wspolne/paker-pilot.js" defer></script>
</body></html>
"""


def program(app, info, address, versions):
    """Treść po polsku od razu w pliku (Google, brak JavaScriptu); strona.js podmienia ją na pełną, w języku użytkownika."""
    name, short, about = app["names"]["pl"], app["description"]["pl"], (app.get("about") or {}).get("pl", "")
    links = [f'<a class="link" href="https://github.com/{e(app["repo"])}/releases/latest">Pobierz</a>'] if app.get("repo") else []
    if app.get("web"):
        links.append(f'<a class="link" href="{e(local(app["web"]))}">Otwórz w przeglądarce</a>')
    if app.get("guide"):
        links.append(f'<a class="link" href="{e(local(app["guide"]))}">Jak to działa</a>')
    lists = "".join(f"<h2>{t}</h2><ul>{''.join(f'<li>{e(x)}</li>' for x in info['pl'][k])}</ul>" for t, k in (("Co potrafi", "can"), ("Warto wiedzieć", "know")) if info and info["pl"][k])
    body = f"""<main class="wrap"><div class="static"><p><a class="link" href="/">Wszystkie programy</a></p><img src="{e(local(app['icon']))}" width="128" height="128" alt=""><h1>{e(name)}</h1><p>{e(short)}</p>{f'<p>{e(about)}</p>' if about and about != short else ''}<p>{' · '.join(links)}</p>{lists}</div></main><footer></footer>"""
    if info:
        body += f"\n<script>var PROGRAM_INFO={json.dumps(info, ensure_ascii=False)};</script>"
    tag = app["tagline"]["pl"]
    data = {"@context": "https://schema.org", "@type": "SoftwareApplication", "name": name, "alternateName": app["names"]["en"], "description": short, "url": f"{SITE}programy/{address['slug']}/", "image": SITE + local(app["icon"]).lstrip("/"),
            "applicationCategory": "UtilitiesApplication", "operatingSystem": (app.get("platforms") or {}).get("en", "").replace(" · ", ", "), "offers": {"@type": "Offer", "price": "0", "priceCurrency": "PLN"}, "publisher": {"@type": "Organization", "name": "PakerSoft", "url": SITE}}
    return page("program", f"{name} – {tag}", short, f"programy/{address['slug']}/", body, versions, local(app["icon"]).lstrip("/"), attrs=f' data-app="{e(app["id"])}"', data=data)


def build(data, check=False):
    """→ {ścieżka: treść} wszystkich tworzonych plików."""
    apps, known, info, out = data["apps"], addresses(data, check), translated(details()), {}
    programs = [a for a in apps if not a.get("game")]
    unknown = set(info) - {a["id"] for a in programs}
    if unknown:
        raise ValueError(f"scripts/opisy.txt: nie ma takich programów: {sorted(unknown)}")
    ids = {a["id"] for a in apps}
    out["strona/adresy.json"] = "{\n" + ",\n".join(f"{json.dumps(k)}: {json.dumps(v, ensure_ascii=False)}" for k, v in known.items()) + "\n}\n"
    out["strona/dane.js"] = "/* robi scripts/strona.py */\nvar SITE_DATA=" + json.dumps({"slug": {**{k: v["slug"] for k, v in known.items() if "slug" in v and k in ids}, **{i: known[a["id"]]["slug"] for a in programs for i in a.get("replaces", [])}}, "hue": {k: v["hue"] for k, v in known.items()}}, separators=(",", ":")) + ";\n"
    text = lambda f: out.get(f"strona/{f}") or (ROOT / "strona" / f).read_text("utf-8")
    versions = {f: hashlib.sha256(text(f).encode()).hexdigest()[:8] for f in ("dane.js", "teksty.js", "strona.js", "strona.css", "motyw.js", "podstrona.css")}
    for app in programs:
        out[f"programy/{known[app['id']]['slug']}/index.html"] = program(app, info.get(app["id"]), known[app["id"]], versions)
        for i in app.get("replaces", []):   # dawny adres programu połączonego z tym
            to = f"{SITE}programy/{known[app['id']]['slug']}/"
            out[f"programy/{known[i]['slug']}/index.html"] = f'<!DOCTYPE html><meta charset="utf-8"><meta name="robots" content="noindex"><title>PakerSoft</title><link rel="canonical" href="{to}"><meta http-equiv="refresh" content="0;url={to}">\n'
    out["programy/index.html"] = '<!DOCTYPE html><meta charset="utf-8"><meta name="robots" content="noindex"><title>PakerSoft</title><link rel="canonical" href="https://pakersoft.com/"><meta http-equiv="refresh" content="0;url=/"><a href="/">PakerSoft</a>\n'
    web = "".join(f'<li><a href="{e(local(a["web"]))}">{e(a["names"]["pl"])}</a></li>' for a in apps if a.get("web"))
    out["pulpit/index.html"] = page("desk", "Pulpit Paker – programy i gry w przeglądarce", "Programy i gry Paker, które otworzysz od razu w przeglądarce, bez instalowania.", "pulpit/", f'<main><ul class="static">{web}</ul></main>', versions, attrs=' class="desk"')
    for file in sorted(ROOT.glob("*/*.html")):   # podstrony informacyjne ze wspólną ramą (scripts/rama.py)
        if "/strona/motyw.js" in (old := file.read_text("utf-8")):
            out[file.relative_to(ROOT).as_posix()] = home(old, versions)
    sitemap = (ROOT / "sitemap.xml").read_text("utf-8")
    sitemap = re.sub(r"  <url>\s*<loc>https://pakersoft\.com/(programy/[^<]*|pulpit/)</loc>\s*</url>\n", "", sitemap)
    ours = "".join(f"  <url>\n    <loc>{SITE}{p}</loc>\n  </url>\n" for p in ["pulpit/"] + [f"programy/{known[a['id']]['slug']}/" for a in programs])
    out["sitemap.xml"] = sitemap.replace("</urlset>", ours + "</urlset>")
    return out, versions


def home(index, versions):
    """Wersje plików w index.html, żeby przeglądarki nie trzymały starych."""
    return re.sub(r"(/strona/([a-z]+\.(?:js|css)))\?v=\w*", lambda m: f"{m[1]}?v={versions[m[2]]}", index)
