"""Jednakowe README w repozytoriach programów: baner w stylu strony, licznik pobrań, opis, pobieranie, odnośniki do pakersoft.com.

  python3 scripts/readme.py <folder z repozytoriami> [repo…]

Podmienia tylko część między znacznikami PAKER:START i PAKER:KONIEC; reszta (dokumentacja programu) zostaje.
Pliki do pobrania czyta z najnowszego wydania (gh api). Baner rysuje przeglądarka z playwright (istniejące zostają przy BEZ_BANEROW=1; inna przeglądarka niż /usr/bin/google-chrome: zmienna CHROMIUM_PATH)."""
import base64, html, json, os, re, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OWNER, SITE = "jkusa87-art", "https://pakersoft.com/"
START, END = "<!-- PAKER:START -->", "<!-- PAKER:KONIEC -->"
apps = {a["repo"].split("/")[1]: a for a in json.loads((ROOT / "apps.json").read_text("utf-8"))["apps"][::-1] if a.get("repo") and not a.get("game")}  # dwa programy w jednym repozytorium (launchery): liczy się pierwszy
EXTRA = {
    "Paker-Menedzer": dict(id="menedzer", names=dict(pl="Menedżer aplikacji Paker", en="Paker App Manager"), tagline=dict(pl="wszystkie programy Paker w jednym miejscu", en="all Paker programs in one place"),
        about=dict(pl="Instaluje, aktualizuje i odinstalowuje programy z rodziny Paker jednym kliknięciem. Sam pilnuje nowych wersji. Działa na Windows i Androidzie, jest darmowy i nie wymaga konta.",
                   en="Installs, updates and removes programs from the Paker family with one click and keeps them up to date. Runs on Windows and Android, free and without an account."), icon="img/menedzer.png"),
}
SYSTEMS = [("windows", r"\.(exe|msi)$|windows|(?<!linux-)portable\.zip$", "Windows 10 i 11", "Windows 10 and 11"), ("android", r"\.apk$", "Android", "Android"), ("linux", r"\.(appimage|deb|rpm)$|linux", "Linux", "Linux")]
OLD = re.compile("old-windows|windows7", re.I)
SHOW = ["paker", "pdf-reader", "pdf-editor", "office", "print-to-pdf", "photo", "video", "music", "radio", "iptv", "wifi-scanner", "remote", "cleaner-pro", "hardcheck", "qr", "notepad"]


def gh(path):
    r = subprocess.run(["gh", "api", path], capture_output=True, text=True)
    try:
        return json.loads(r.stdout) if r.returncode == 0 else None
    except ValueError:
        return None


def files(repo):
    """Najnowsze wydanie → [(system, nazwa, odnośnik)]; wersja instalatora z numerem w nazwie tylko wtedy, gdy nie ma stałej."""
    rel = gh(f"repos/{OWNER}/{repo}/releases/latest") or {}
    out, names = [], [a["name"] for a in rel.get("assets", []) if not re.search(r"sha256|\.(txt|json|sig|msix|ipa|dmg|blockmap|yml|aab)$", a["name"], re.I)]
    for key, rule, pl, en in SYSTEMS:
        mine = [n for n in names if re.search(rule, n, re.I) and not any(re.search(r, n, re.I) for k, r, *_ in SYSTEMS if k != key and SYSTEMS.index((k, r, *_)) < [s[0] for s in SYSTEMS].index(key))]
        fixed = [n for n in mine if not re.search(r"\d+\.\d+", n)]
        # najpierw zwykły instalator, potem wersja przenośna, na końcu wydania dla starszych Windowsów
        for n in sorted(fixed or mine, key=lambda n: (bool(OLD.search(n)), bool(re.search("portable|przenosn", n, re.I)), n))[:4]:
            link = f"https://github.com/{OWNER}/{repo}/releases/" + (f"latest/download/{n}" if n in fixed else "latest")
            a, b = ("Windows 7, 8 i 8.1", "Windows 7, 8 and 8.1") if OLD.search(n) else (pl, en)
            if n.endswith("-Windows7.exe"):  # osobne wydanie 32-bitowe
                a, b = "Windows 7, 8.1 i komputery 32-bitowe (wersja testowa)", "Windows 7, 8.1 and 32-bit computers (test version)"
            more = re.search("portable|przenosn", n, re.I)
            out.append((key, a + (", bez instalowania" if more else ""), b + (", no installation" if more else ""), n, link))
    return out, any(a["name"].upper().startswith("SHA256SUMS") for a in rel.get("assets", []))


def guides(ident, lang):
    """Tytuły instrukcji z pomoc/<id>.json w języku strony."""
    d = json.loads((ROOT / "pomoc" / f"{ident}.json").read_text("utf-8"))
    return [g["t"] if lang == d["langs"][0] else d["t"][g["t"]][d["langs"].index(lang)] for g in d["guides"]]


def shield(label, message, color):
    q = lambda s: s.replace("-", "--").replace("_", "__").replace(" ", "%20").replace("|", "%7C")
    return f"https://img.shields.io/badge/{q(label)}-{q(message)}-{color}?style=for-the-badge"


def warning(lang, android):
    """Uczciwa informacja o ostrzeżeniach przy instalacji i odnośnik do strony, która je wyjaśnia."""
    pl = lang == "pl"
    o = ""
    if android:
        o = ("Android (Google Play Protect) też może ostrzec, bo ten plik pobierasz spoza sklepu Google Play. " if pl
             else "Android (Google Play Protect) may also show a warning, because this file does not come from the Google Play store. ")
    return o + (f"Jeśli komunikat mówi wprost o wirusie, nie instaluj programu i napisz do nas. **[Masz ostrzeżenie albo problem? Zajrzyj tutaj]({SITE}ostrzezenie/)**." if pl
                else f"If the message clearly says it is a virus, do not install the program and write to us. **[Got a warning or a problem? Look here]({SITE}ostrzezenie/?lang=en)**.")


def block(repo, app, lang, down, folder, sums):
    has = lambda f: (folder / f).is_file()
    lic = "LICENSE" if has("LICENSE") else "LICENSE.txt"
    gpl = has(lic) and "GNU GENERAL PUBLIC LICENSE" in (folder / lic).read_text("utf-8", "replace")[:3000]
    mit = not gpl and has(lic) and re.search(r"licencji MIT|MIT License", (folder / lic).read_text("utf-8", "replace")[:3000])
    pl, T = lang == "pl", (lambda a, b: a if lang == "pl" else b)
    title = lambda a: "Paker" if a["id"] == "paker" else a["names"][lang]
    name, tag = title(app), app["tagline"][lang]
    about = (app.get("about") or app.get("description"))[lang]
    page = f"{SITE}?app={app['id']}" if app["id"] != "menedzer" else SITE
    if app["id"] == "menedzer":
        page = app.get("web", SITE)
    rel = f"https://github.com/{OWNER}/{repo}/releases"
    systems = " | ".join(dict.fromkeys(next(s[2] if pl else s[3] for s in SYSTEMS if s[0] == d[0]) for d in down)) or (app.get("platforms") or {}).get(lang, "").replace(" · ", " | ")
    systems = systems.replace("Windows 10 i 11", "Windows").replace("Windows 10 and 11", "Windows")
    o = [START, f'<p align="center"><a href="{page}"><img src=".github/readme/baner-{lang}.png" width="100%" alt="{html.escape(name)} – {html.escape(tag)}"></a></p>', "",
         '<p align="center">' + ('<b>🇵🇱 Polski</b> &nbsp;|&nbsp; <a href="README.en.md">🇬🇧 English</a>' if pl else '<a href="README.md">🇵🇱 Polski</a> &nbsp;|&nbsp; <b>🇬🇧 English</b>') + "</p>", "", '<p align="center">']
    if down:
        o += [f'  <a href="{rel}/latest"><img src="https://img.shields.io/github/v/release/{OWNER}/{repo}?label={T("pobierz", "download")}&style=for-the-badge&color=f08a24" alt="{T("Najnowsza wersja", "Latest version")}"></a>',
              f'  <a href="{rel}"><img src="https://img.shields.io/github/downloads/{OWNER}/{repo}/total?label={T("pobrania", "downloads")}&style=for-the-badge" alt="{T("Liczba pobrań", "Downloads")}"></a>']
    if gpl:
        o += [f'  <a href="{lic}"><img src="{shield(T("licencja", "license"), "GPL v3", "green")}" alt="GPL v3"></a>']
    if mit:
        o += [f'  <a href="{lic}"><img src="{shield(T("licencja", "license"), "MIT", "green")}" alt="MIT"></a>']
    if systems:
        o += [f'  <img src="{shield(T("działa na", "platform"), systems, "blue")}" alt="{html.escape(systems)}">']
    if app.get("guide"):
        o += [f'  <a href="{app["guide"]}&lang={lang}"><img src="{shield(T("instrukcja", "guide"), T("jak to działa", "how it works"), "7c3aed")}" alt="{T("Instrukcja: jak to działa", "Guide: how it works")}"></a>']
    o += [f'  <a href="{page}"><img src="{shield(T("strona", "website"), "pakersoft.com", "c2410c")}" alt="pakersoft.com"></a>', "</p>", "", f"# {name}", "", f"**{tag[0].upper() + tag[1:]}.**", "", about, ""]
    o += [f"## 📥 {T('Pobierz', 'Download')}", ""]
    if not down and app.get("web"):
        o += [T("To strona, więc nic nie pobierasz ani nie instalujesz.", "This is a web page, so there is nothing to download.")]
    elif down:
        o += [T("Zawsze najnowsza wersja. Za darmo i bez konta.", "Always the latest version. Free, no account needed."), "", T("| System | Plik |", "| System | File |"), "|---|---|"]
        o += [f"| **{a if pl else b}** | [`{n}`]({u}) |" for _, a, b, n, u in down]
        if any(d[0] == "windows" for d in down):
            o += ["", T("Windows może pokazać ostrzeżenie SmartScreen, bo pliki nie mają płatnego podpisu cyfrowego." + (" Sumy kontrolne są w pliku `SHA256SUMS.txt` przy wydaniu." if sums else ""), "Windows may show a SmartScreen warning because the files have no paid digital signature." + (" Checksums are in `SHA256SUMS.txt` next to the release." if sums else ""))]
        o += ["", warning(lang, any(d[0] == "android" for d in down))]
    else:
        o += [T("Nie ma jeszcze gotowego wydania.", "There is no finished release yet.")]
    if app.get("web"):
        web = app["web"].replace("https://jkusa87-art.github.io/", SITE)
        o += ["", T(f"Bez instalowania: **[otwórz w przeglądarce]({web})**.", f"No installation: **[open in the browser]({web})**.") if down else T(f"**[Otwórz w przeglądarce]({web})**", f"**[Open in the browser]({web})**")]
    if app["id"] != "menedzer":
        o += ["", T(f"Wszystkie programy zainstalujesz i zaktualizujesz jednym kliknięciem w **[Menedżerze Paker](https://github.com/{OWNER}/Paker-Menedzer)**.", f"Install and update every program with one click in **[Paker App Manager](https://github.com/{OWNER}/Paker-Menedzer)**.")]
    all_apps = {a["id"]: a for a in apps.values()}
    row = "\n".join(f'  <a href="{SITE}?app={i}"><img src="{SITE}banner/{i}.png" width="48" height="48" alt="{html.escape(title(all_apps[i]))}" title="{html.escape(title(all_apps[i]))}"></a>' for i in SHOW if i in all_apps and i != app["id"] and (ROOT / "banner" / f"{i}.png").is_file())
    if app.get("guide"):  # „Jak to działa”: animowane instrukcje ze strony
        o += ["", f"## 🎬 {T('Jak to działa', 'How it works')}", "",
              T(f"Krótkie animowane instrukcje krok po kroku, do obejrzenia albo przeczytania: **[zobacz wszystkie]({app['guide']}&lang=pl)**.", f"Short animated step-by-step guides to watch or read: **[see them all]({app['guide']}&lang=en)**."), ""]
        o += [f"- [{name}]({app['guide']}&lang={lang}&g={i})" for i, name in enumerate(guides(app["id"], lang))]
    o += ["", f"## 💬 {T('Uwagi i pomysły', 'Feedback and ideas')}", "",
          T(f"Coś nie działa albo czegoś brakuje? **[Napisz albo nagraj wiadomość głosową]({SITE}feedback/index.html#app={app['id']}&lang=pl)**. Możesz też pisać na pakersoft@gmail.com.", f"Something not working or missing? **[Write or record a voice message]({SITE}feedback/index.html#app={app['id']}&lang=en)**, or email pakersoft@gmail.com."),
          "", " · ".join(f"[{t}]({f})" for t, f in ((T("Prywatność", "Privacy"), "PRIVACY.md"), (T("Bezpieczeństwo", "Security"), "SECURITY.md"), (T("Licencja", "License") + (" GNU GPL v3" if gpl else " MIT" if mit else ""), lic), (T("Składniki", "Components"), "NOTICE.md")) if has(f) or f == "SECURITY.md"), "",
          f"## 🧰 {T('Inne programy Paker', 'More Paker programs')}", "", '<p align="center">', row, "</p>", f'<p align="center"><a href="{SITE}"><b>{T("Zobacz wszystkie na pakersoft.com", "See them all at pakersoft.com")}</b></a></p>', "", END]
    return "\n".join(o)


def merge(old, new, lang):
    if START in old:
        return old[:old.index(START)] + new + old[old.index(END) + len(END):]
    body = old.replace("\r\n", "\n").lstrip("\ufeff").strip("\n").split("\n")
    if body and body[0].startswith("# "):  # tytuł i odnośniki do języków są już w nowej części
        body = body[1:]
    text = "\n".join(body)
    logo = re.match(r'<p align="center"><img src="[^"]*icon\.png"[^>]*></p>\s*# .*\n', text)
    text = text[logo.end():] if logo else text
    for old_part in (r"^.*🇵🇱 Polski.*\|.*🇬🇧 English.*$", r"^(Pobierz|Download): .*$", r"^Windows może pokazać ostrzeżenie SmartScreen.*$", r"^Windows may show a SmartScreen.*$",
                     r"^© 2026 PakerSoft.*$", r"^\[(Prywatność|Privacy)\]\(PRIVACY\.md\) · .*$", r"^\| System \| (Plik|File) \|\n(\|.*\n)+", r"^## Uwagi\n\[Napisz albo nagraj.*$", r"^Feedback: \[form\].*$"):
        text = re.sub("(?m)" + old_part + r"\n?", "", text)
    text = re.sub(r" \[(English|Polski)\]\(README(\.en)?\.md\)", "", text)
    text = re.sub(r"\n{3,}", "\n\n", text)
    text = re.sub(r"\A\s*\*\*[^*\n]+\.\*\* ", "", text)  # hasło programu też jest już wyżej
    text = re.sub(r"(?m)^\[(English|Polski)\]\(README(\.en)?\.md\)\s*$\n?", "", text)
    if lang == "en":  # dawne angielskie opisy powtarzały pobieranie, prywatność i adres
        text = re.sub(r"(?ms)^## (Download|Privacy and licence)\n.*?(?=^## |\Z)", "", text)
        text = re.sub(r"(?m)^A free program from the Paker family\..*\n?|^\*[^*\n]+\*\s*$\n?", "", text)
    text = text.strip()
    return new + ("\n\n---\n\n" + text if text else "") + "\n"


def banner(app, lang, browser, target):
    picture = ""
    if app["icon"]:  # program bez własnej ikony ma baner z samą nazwą
        icon = ROOT / (app["icon"].split("github.io/")[-1].split("pakersoft.com/")[-1].split("?")[0])
        picture = f'<img src="data:image/png;base64,{base64.b64encode(icon.read_bytes()).decode()}">'
    name = app["names"][lang].replace(" by Paker", ' <i>by Paker</i>') if app["id"] != "paker" else "Paker"
    free = "darmowy · bez konta" if lang == "pl" else "free · no account"
    p = browser.new_page(viewport={"width": 1200, "height": 320})
    p.set_content(f"""<meta charset=utf-8><style>*{{box-sizing:border-box}}body{{margin:0;width:1200px;height:320px;display:flex;align-items:center;gap:52px;padding:0 64px;background:radial-gradient(700px 420px at 12% 50%,#f9731633,transparent 70%),linear-gradient(120deg,#0b1120,#16203a);color:#fff;font-family:Inter,'Segoe UI',sans-serif;border-bottom:6px solid #f97316}}
      img{{width:216px;height:216px;object-fit:contain;filter:drop-shadow(0 14px 26px #0009)}}h1{{margin:0;font-size:60px;line-height:1.08;letter-spacing:-1px}}h1 i{{font-style:normal;white-space:nowrap;font-weight:500;color:#fb923c}}p{{text-wrap:balance;margin:14px 0 0;font-size:29px;color:#cbd5e1}}small{{display:inline-block;margin-top:22px;font-size:20px;color:#94a3b8}}b{{color:#fdba74}}</style>
      {picture}<div><h1 id=h>{name}</h1><p>{html.escape(app['tagline'][lang])}</p><small>{free} · <b>pakersoft.com</b></small></div>
      <script>const h=document.getElementById('h');let s=60;while((h.offsetHeight>s*2.3||h.scrollWidth>h.clientWidth)&&s>34)h.style.fontSize=(--s)+'px'</script>""")
    p.wait_for_timeout(80)
    target.parent.mkdir(parents=True, exist_ok=True)
    p.screenshot(path=str(target))
    p.close()
    from PIL import Image
    Image.open(target).convert("RGB").quantize(200, dither=Image.Dither.FLOYDSTEINBERG).save(target, optimize=True)


SECURITY = """# Bezpieczeństwo / Security

**PL.** Lukę bezpieczeństwa zgłoś prywatnie na pakersoft@gmail.com albo przez zakładkę Security → Report a vulnerability. Podaj nazwę i wersję programu oraz kroki, które pokazują problem. Nie publikuj szczegółów w Issues, dopóki nie wydamy poprawki. Poprawki trafiają do najnowszej wersji, więc aktualizuj program. Pobieraj go tylko z wydań w tym repozytorium, z Menedżera Paker albo z [pakersoft.com](https://pakersoft.com/).

**EN.** Report a vulnerability privately to pakersoft@gmail.com or through Security → Report a vulnerability. Include the program name and version and the steps that show the problem. Please don’t post details in Issues before a fix is released. Fixes go into the latest version, so keep the program up to date. Download it only from this repository’s releases, Paker App Manager or [pakersoft.com](https://pakersoft.com/).
"""


def main():
    from playwright.sync_api import sync_playwright
    base, only = Path(sys.argv[1]), sys.argv[2:]
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH", "/usr/bin/google-chrome"), args=["--no-sandbox"])
        for repo in only:
            app = apps.get(repo) or EXTRA.get(repo)
            folder = base / ("Termo" if repo == "termo-s0-40" else repo)
            if not app or not folder.is_dir():
                print("pominięte:", repo)
                continue
            down, sums = files(repo)
            for lang, file in (("pl", "README.md"), ("en", "README.en.md")):
                path = folder / file
                old = path.read_text("utf-8-sig") if path.is_file() else ""
                path.write_text(merge(old, block(repo, app, lang, down, folder, sums), lang), "utf-8", newline="\n")
                target = folder / ".github" / "readme" / f"baner-{lang}.png"
                if not target.is_file() or not os.environ.get("BEZ_BANEROW"):
                    banner(app, lang, browser, target)
            if not (folder / "SECURITY.md").is_file():
                (folder / "SECURITY.md").write_text(SECURITY, "utf-8", newline="\n")
            print(repo, [d[3] for d in down])
        browser.close()


if __name__ == "__main__":
    main()
