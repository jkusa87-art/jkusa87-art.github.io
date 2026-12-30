"""Generate fallback HTML from the same manifest used by Paker Manager."""
import argparse
import html
import json
from pathlib import Path
import re
from urllib.parse import urlsplit, urlunsplit

ROOT = Path(__file__).resolve().parents[1]
START, END = "<!-- CATALOG:START -->", "<!-- CATALOG:END -->"


LANGUAGES = ("pl", "en", "de", "fr", "es", "it", "pt", "nl", "cs", "sk", "uk", "ru", "tr", "zh")


def validate_localization(data):
    """Check all display text without inventing optional content for games."""
    errors = []

    def localized(value, label):
        if not isinstance(value, dict):
            errors.append(f"{label}: missing translations")
            return
        missing = [lang for lang in LANGUAGES if not isinstance(value.get(lang), str) or not value[lang].strip()]
        if missing:
            errors.append(f"{label}: missing or empty language(s): {', '.join(missing)}")

    for category in data["categories"]:
        localized(category.get("name"), f"category {category['id']}.name")
    for section in data.get("sections", []):
        localized(section.get("name"), f"section {section['id']}.name")
    for app in data["apps"]:
        ident = app["id"]
        for field in ("names", "tagline", "description"):
            localized(app.get(field), f"{ident}.{field}")
        for field in ("about", "platforms"):
            if field in app:
                localized(app[field], f"{ident}.{field}")
    if errors:
        raise ValueError("Incomplete localization:\n" + "\n".join(errors))


def pl(value):
    return str(value.get("pl") or value.get("en") or "") if isinstance(value, dict) else str(value or "")


def safe_url(url):
    if not isinstance(url, str):
        return None
    try:
        p = urlsplit(url)
        if (p.scheme == "https" and p.netloc.lower() in {"jkusa87-art.github.io", "pakersoft.com"}
                and not p.username and not p.password and not p.port):
            return urlunsplit(("https", "pakersoft.com", p.path or "/", p.query, p.fragment))
    except ValueError:
        pass
    return None


def legacy_android_url(app):
    tag = app.get("legacyAndroidTag")
    if tag is None:
        return None
    repo = app.get("repo")
    if (not app.get("android") or not isinstance(repo, str)
            or not re.fullmatch(r"jkusa87-art/[a-zA-Z0-9_.-]+", repo, flags=re.I)
            or not isinstance(tag, str) or not re.fullmatch(r"v[0-9]+\.[0-9]+(?:\.[0-9]+){0,2}", tag)):
        raise ValueError(f"Invalid legacy Android release identity: {app['id']}")
    return f"https://github.com/{repo}/releases/tag/{tag}"


def render(data):
    validate_localization(data)
    cats = data["categories"]
    apps = data["apps"]
    ids = set()
    category_ids = {c["id"] for c in cats}
    for app in apps:
        if app["id"] in ids or app["category"] not in category_ids:
            raise ValueError(f"Duplicate ID or unknown category: {app['id']}")
        ids.add(app["id"])
    key = "category"
    if "sections" in data:
        sections = data["sections"]
        section_ids = {s["id"] for s in sections}
        if not sections or len(section_ids) != len(sections) or any(a.get("section") not in section_ids for a in apps):
            raise ValueError("Invalid or incomplete detailed sections")
        cats, key = sections, "section"
    slugs = json.loads((ROOT / "strona/adresy.json").read_text(encoding="utf-8"))
    lines = ['  <section class="fallback-catalog" aria-label="Katalog programów">', '    <h2>Programy i gry</h2>']
    for category in cats:
        entries = [a for a in apps if a[key] == category["id"]]
        if not entries:
            continue
        lines += [f'    <h3>{html.escape(pl(category["name"]))}</h3>', '    <ul>']
        for app in entries:
            name = html.escape(pl(app.get("names")) or app["name"])
            description = html.escape(pl(app.get("description")))
            slug = slugs.get(app["id"], {}).get("slug")
            links = [f'<a href="/programy/{slug}/">Strona programu</a>'] if slug else []
            repo = app.get("repo")
            if isinstance(repo, str) and re.fullmatch(r"jkusa87-art/[a-zA-Z0-9_.-]+", repo, flags=re.I):
                links.append(f'<a href="https://github.com/{repo}/releases/latest">Wydania</a>')
            legacy = legacy_android_url(app)
            if legacy:
                links.append(f'<a href="{html.escape(legacy, quote=True)}">Starsza wersja Android {html.escape(app["legacyAndroidTag"])}</a>')
            web = safe_url(app.get("web"))
            if web:
                links.append(f'<a href="{html.escape(web, quote=True)}">Otwórz wersję web</a>')
            suffix = " · " + " · ".join(links) if links else ""
            lines.append(f'      <li><strong>{name}</strong> <span class="description">{description}</span>{suffix}</li>')
        lines.append('    </ul>')
    lines.append('  </section>')
    return "\n".join(lines)


def sync_banner_links(apps, check):
    """Derive each destination from the advertised app, regardless of the host app."""
    file = ROOT / "banners.json"
    data = json.loads(file.read_text(encoding="utf-8"))
    sections = {app["id"]: app["section"] for app in apps}
    changed = []
    for banner in data["banners"]:
        app_id = banner["id"]
        if app_id not in sections or not re.fullmatch(r"[a-z0-9-]+", app_id):
            raise ValueError(f"Unknown banner application {app_id}")
        section = sections[app_id]
        tab = "biurowe" if section == "biuro" else section
        url = f"https://pakersoft.com/?app={app_id}#{tab}"
        if banner.get("url") != url:
            changed.append(app_id)
            banner["url"] = url
    if changed:
        if check:
            raise SystemExit(f"Run python scripts/generate_catalog.py to update banners {changed}")
        file.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def sync_hues(data, check):
    """Barwa kafla: strona trzyma ją w strona/adresy.json, Menedżery czytają pole „hue” z apps.json."""
    known = json.loads((ROOT / "strona/adresy.json").read_text(encoding="utf-8"))
    changed = [a["id"] for a in data["apps"] if a["id"] in known and a.get("hue") != known[a["id"]]["hue"]]
    if not changed:
        return
    if check:
        raise SystemExit(f"Run python scripts/generate_catalog.py to update hues {changed}")
    for app in data["apps"]:
        if app["id"] in known:
            app["hue"] = known[app["id"]]["hue"]
    (ROOT / "apps.json").write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def validate_devices(data):
    """Krótkie listy Menedżera na telewizorze i w radiu: tylko znane programy, które mają plik na Androida."""
    apps = {a["id"]: a for a in data["apps"]}
    for kind, ids in data.get("devices", {}).items():
        if kind not in ("tv", "car", "notPhone"):
            raise ValueError(f"Unknown device list {kind}")
        bad = [i for i in ids if not apps.get(i, {}).get("android")]
        if bad or len(ids) != len(set(ids)):
            raise ValueError(f"Device list {kind}: unknown, repeated or without an Android package {bad}")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    file = ROOT / "index.html"
    original = file.read_text(encoding="utf-8")
    if original.count(START) != 1 or original.count(END) != 1:
        raise ValueError("Missing or repeated catalog markers")
    prefix, rest = original.split(START)
    _, suffix = rest.split(END)
    data = json.loads((ROOT / "apps.json").read_text(encoding="utf-8"))
    sync_banner_links(data["apps"], args.check)
    validate_devices(data)
    import strona
    files, versions = strona.build(data)
    sync_hues(data, args.check)
    generated = strona.home(prefix + START + "\n" + render(data) + "\n  " + END + suffix, versions)
    old = [p for p in files if not (ROOT / p).is_file() or (ROOT / p).read_text(encoding="utf-8") != files[p]]
    extra = [p for p in (ROOT / "programy").glob("*/index.html") if p.relative_to(ROOT).as_posix() not in files]
    if args.check and (old or extra):
        raise SystemExit(f"Podstrony programów są nieaktualne {old[:5]} {[str(p) for p in extra]}. Uruchom python scripts/generate_catalog.py.")
    for p in old:
        (ROOT / p).parent.mkdir(parents=True, exist_ok=True)
        (ROOT / p).write_text(files[p], encoding="utf-8")
    if args.check:
        if original != generated:
            raise SystemExit("Static catalog out of date. Run python scripts/generate_catalog.py.")
    else:
        file.write_text(generated, encoding="utf-8")


if __name__ == "__main__":
    main()
