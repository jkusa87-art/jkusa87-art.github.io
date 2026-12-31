import copy
import unittest
from scripts.generate_catalog import LANGUAGES, validate_devices, validate_localization, render, safe_url


def sample():
    text = {lang: f"Text {lang}" for lang in LANGUAGES}
    return {"categories": [{"id":"tools","name":text}],
            "apps": [{"id":"app","names":text.copy(),"tagline":text.copy(),"description":text.copy()}]}


class DeviceListTests(unittest.TestCase):
    def test_lists(self):
        apps = [{"id": "a", "android": {"package": "x"}}, {"id": "b"}]
        validate_devices({"apps": apps})
        validate_devices({"apps": apps, "devices": {"tv": ["a"], "car": ["a"], "notPhone": ["a"]}})
        for bad in ({"tv": ["b"]}, {"tv": ["brak"]}, {"car": ["a", "a"]}, {"zegarek": ["a"]}):
            with self.assertRaises(ValueError):
                validate_devices({"apps": apps, "devices": bad})


class LocalizedCatalogTests(unittest.TestCase):
    def test_complete(self):
        validate_localization(sample())

    def test_missing_language(self):
        data = sample()
        del data["apps"][0]["description"]["en"]
        with self.assertRaisesRegex(ValueError, "app.description.*en"):
            validate_localization(data)

    def test_whitespace(self):
        data = sample()
        data["apps"][0]["names"]["pl"] = "  "
        with self.assertRaisesRegex(ValueError, "app.names.*pl"):
            validate_localization(data)

    def test_optional_details(self):
        data = sample()
        data["apps"][0]["about"] = {"pl": "Text"}
        with self.assertRaisesRegex(ValueError, "app.about"):
            validate_localization(data)

    def test_categories(self):
        data = sample()
        data["categories"][0]["name"]["zh"] = None
        with self.assertRaisesRegex(ValueError, "category tools.name.*zh"):
            validate_localization(data)

    def test_detailed_sections(self):
        data = sample()
        data["apps"][0]["category"] = "tools"
        data["apps"][0]["section"] = "files"
        data["sections"] = [{"id":"files","name":{lang:"Files" for lang in LANGUAGES}}]
        self.assertIn("<h3>Files</h3>", render(data))
        self.assertNotIn("<h3>Text pl</h3>", render(data))

    def test_unknown_detailed_section(self):
        data = sample()
        data["apps"][0]["category"] = "tools"
        data["apps"][0]["section"] = "bad"
        data["sections"] = [{"id":"files","name":{lang:"Files" for lang in LANGUAGES}}]
        with self.assertRaisesRegex(ValueError, "detailed sections"):
            render(data)

    def test_legacy_catalog(self):
        data = sample()
        data["apps"][0]["category"] = "tools"
        self.assertIn("<h3>Text pl</h3>", render(data))

    def test_domain_migration_preserves_path_query_and_fragment(self):
        expected = "https://pakersoft.com/gry/?v=2#szachy"
        self.assertEqual(expected, safe_url("https://jkusa87-art.github.io/gry/?v=2#szachy"))
        self.assertEqual(expected, safe_url(expected))
        self.assertIsNone(safe_url("http://pakersoft.com/gry/"))
        self.assertIsNone(safe_url("https://pakersoft.com.evil.example/gry/"))
        self.assertIsNone(safe_url("https://pakersoft.com:443/gry/"))
        self.assertIsNone(safe_url("https://user@pakersoft.com/gry/"))

    def test_legacy_web_link_uses_new_domain(self):
        data = sample()
        data["apps"][0]["category"] = "tools"
        data["apps"][0]["web"] = "https://jkusa87-art.github.io/gry/#szachy"
        self.assertIn('href="https://pakersoft.com/gry/#szachy"', render(data))

    def test_pinned_legacy_android_release(self):
        data = sample()
        app = data["apps"][0]
        app.update(category="tools", repo="jkusa87-art/termo-s0-40",
                   android={"package":"io.github.jkusa87art.termos040"}, legacyAndroidTag="v0.5")
        self.assertIn('href="https://github.com/jkusa87-art/termo-s0-40/releases/tag/v0.5"', render(data))
        for value in ("../latest", "v0.5?redirect=x", "https://evil.example", None):
            if value is None:
                continue
            with self.subTest(value=value), self.assertRaisesRegex(ValueError, "legacy Android release"):
                app["legacyAndroidTag"] = value
                render(data)

    def test_owner_supplied_png_animations(self):
        import json
        import struct
        from pathlib import Path
        root = Path(__file__).resolve().parents[1]
        data = json.loads((root / "apps.json").read_text(encoding="utf-8"))
        allowed = {"backup", "speedtest", "monitor", "downloads", "cad", "notepad", "books", "termo-s0-40",
                   "audio-discs", "music", "video", "iptv", "tv-samsung-lg", "radio", "photo", "recorder",
                   "security", "phone-backup", "imei",
                   "mail", "web-browser", "messengers", "phone-link"}
        self.assertEqual(allowed, {app["id"] for app in data["apps"] if app.get("animFrames")})
        for app in data["apps"]:
            if app["id"] not in allowed:
                continue
            prefix = f'https://pakersoft.com/img/{app["id"]}-original-'
            frames = [f"{prefix}f{n:02}.png" for n in range(1, 6)]
            self.assertEqual(frames, app["animFrames"])
            self.assertEqual(frames[0], app["icon"])
            self.assertEqual(prefix + "anim.webp", app["anim"])
            for url in frames:
                payload = (root / "img" / url.rsplit("/", 1)[-1]).read_bytes()
                self.assertLessEqual(len(payload), 512 * 1024)
                self.assertEqual(payload[:8], b"\x89PNG\r\n\x1a\n")
                self.assertEqual(struct.unpack_from(">II", payload, 16), (384, 384))
                self.assertEqual(payload[25], 6)  # RGBA, never flattened onto a background

    def test_original_catalog_art_no_generated_previews(self):
        import json
        from pathlib import Path
        root = Path(__file__).resolve().parents[1]
        data = json.loads((root / "apps.json").read_text(encoding="utf-8"))
        for app in data["apps"]:
            self.assertNotIn("animGif", app, app["id"])
            for field in ("icon", "anim"):
                self.assertNotIn("-premium", app.get(field) or "", app["id"])

    def test_feedback_email_drafts_use_only_fixed_address(self):
        import subprocess
        from pathlib import Path
        root = Path(__file__).resolve().parents[1]
        subprocess.run(["node", "-e", """
const assert = require('node:assert/strict');
const api = require('./feedback/report.js');
for (const kind of api.kinds) for (const service of ['mailto', 'gmail']) {
    const link = new URL(api.emailDraft({kind,app:'sample',platform:'Windows',description:'x\\r\\nBcc: other@example.com&to=other@example.com'}, 'en', service).href);
    assert.equal(service === 'gmail' ? link.searchParams.get('to') : link.pathname, 'pakersoft@gmail.com');
    assert.equal(link.searchParams.getAll('to').length, service === 'gmail' ? 1 : 0);
    assert.ok(!link.searchParams.has('bcc'));
}
assert.throws(() => api.emailDraft({kind:'unknown',app:'sample',platform:'Windows',description:'x'}, 'en', 'mailto'));
"""], cwd=root, check=True)
        page = (root / "feedback" / "index.html").read_text(encoding="utf-8")
        self.assertIn("connect-src 'none'", page)
        self.assertIn("form-action 'none'", page)
        self.assertIn('href="mailto:pakersoft@gmail.com"', page)

    def test_feedback_privacy_notice(self):
        from pathlib import Path
        root = Path(__file__).resolve().parents[1] / "feedback"
        page = (root / "index.html").read_text(encoding="utf-8")
        ui = (root / "ui.js").read_text(encoding="utf-8")
        notice = (root / "privacy.html").read_text(encoding="utf-8")
        self.assertIn('href="privacy.html" data-text="privacyLink"', page)
        self.assertEqual(2, ui.count("privacyLink:"))
        self.assertIn('lang="pl"', notice)
        self.assertIn('lang="en"', notice)
        self.assertIn("JADWIGA KUSA ELEKTROKOM", notice)
        self.assertIn('href="mailto:pakersoft@gmail.com"', notice)
        self.assertIn("connect-src 'none'", notice)
        # Wspolny wyglad strony (motyw, jezyk) wymaga skryptow, ale tylko wlasnych, z /strona/, bez kodu w tresci.
        import re
        self.assertIn("script-src 'self';", notice)
        scripts = re.findall(r"<script\b([^>]*)>(.*?)</script>", notice, re.S)
        self.assertEqual(notice.count("<script"), len(scripts))
        for attrs, body in scripts:
            self.assertRegex(attrs, r'^ src="/strona/[a-z]+\.js\?v=[0-9a-f]+"$')
            self.assertEqual("", body)
        self.assertNotIn("<form", notice)


    def test_feedback_ui_workflow(self):
        import subprocess
        from pathlib import Path
        root = Path(__file__).resolve().parents[1]
        subprocess.run(["node", str(root / "tests" / "test_feedback_ui.cjs")], cwd=root, check=True)

    def test_feedback_sitemap_and_canonical(self):
        from pathlib import Path
        from xml.etree import ElementTree
        root = Path(__file__).resolve().parents[1]
        urls = [e.text for e in ElementTree.parse(root / "sitemap.xml").findall(".//{http://www.sitemaps.org/schemas/sitemap/0.9}loc")]
        for file, url in [("index.html", "https://pakersoft.com/feedback/"), ("privacy.html", "https://pakersoft.com/feedback/privacy.html")]:
            self.assertEqual(1, urls.count(url))
            self.assertIn(f'<link rel="canonical" href="{url}">', (root / "feedback" / file).read_text(encoding="utf-8"))


def catalog_identity_errors(catalog):
    """Reject ambiguous update identities before the manifest is published."""
    import re
    errors = []
    seen = {}
    for app in catalog["apps"]:
        ident = app["id"]
        android = app.get("android") or {}
        for namespace, value, required, pattern in (
            ("id", ident, True, r"[a-z0-9][a-z0-9-]*"),
            ("uninstallKey", app.get("uninstallKey"), bool(app.get("asset")), r"[A-Za-z0-9_. {}-]+"),
            ("android.package", android.get("package"), bool(app.get("android")), r"[A-Za-z][A-Za-z0-9_]*(?:\.[A-Za-z][A-Za-z0-9_]*)+"),
        ):
            if not isinstance(value, str) or not re.fullmatch(pattern, value) or value != value.strip():
                if required or value is not None:
                    errors.append(f"{ident}: invalid or missing {namespace}")
                continue
            key = (namespace, value.casefold())
            if key in seen:
                errors.append(f"{ident}: duplicate {namespace} with {seen[key]}")
            else:
                seen[key] = ident
    return errors


def catalog_media_errors(catalog, root):
    """Check catalog media locally; no network or third-party decoder needed."""
    import re
    from urllib.parse import urlsplit
    errors = []
    for app in catalog["apps"]:
        ident = app["id"]
        for field, suffix in (("icon", "png"), ("anim", "webp"), ("animGif", "gif")):
            url = app.get(field)
            if not url:
                # The separately branded Termo S0-40 is currently iconless.
                if field == "icon" and ident != "termo-s0-40":
                    errors.append(f"{ident}: missing icon")
                elif field == "anim" and app.get("animGif"):
                    errors.append(f"{ident}: missing {field}")
                continue
            try:
                if not isinstance(url, str):
                    raise ValueError("unapproved media URL")
                parsed = urlsplit(url)
                valid = (parsed.scheme == "https"
                         and parsed.netloc in ("pakersoft.com", "jkusa87-art.github.io")
                         and not parsed.fragment
                         and re.fullmatch(r"/(?:gry/)?img/[a-z0-9-]+\." + suffix, parsed.path))
                if not valid:
                    raise ValueError("unapproved media URL")
                path = root / parsed.path.lstrip("/")
                if not path.is_file() or not path.resolve().is_relative_to(root.resolve()):
                    raise ValueError("missing or non-local file")
                with path.open("rb") as media:
                    header = media.read(24)
                size = path.stat().st_size
                valid_header = (
                    suffix == "png" and header[:8] == b"\x89PNG\r\n\x1a\n"
                    and header[12:16] == b"IHDR" and size > 24
                    or suffix == "webp" and header[:4] == b"RIFF"
                    and header[8:12] == b"WEBP"
                    and int.from_bytes(header[4:8], "little") + 8 == size and size > 24
                    or suffix == "gif" and header[:6] in (b"GIF87a", b"GIF89a") and size > 13
                )
                if not valid_header:
                    raise ValueError("invalid media header or size")
            except (TypeError, ValueError, OSError) as exc:
                errors.append(f"{ident}: {field}: {exc}")
    return errors


class CatalogContractTests(unittest.TestCase):
    def test_published_manifest_identities_and_media(self):
        import json
        from pathlib import Path
        root = Path(__file__).resolve().parents[1]
        catalog = json.loads((root / "apps.json").read_text(encoding="utf-8-sig"))
        errors = catalog_identity_errors(catalog) + catalog_media_errors(catalog, root)
        self.assertEqual([], errors, "\n".join(errors))

    def test_duplicate_identity_and_missing_package(self):
        catalog = {"apps": [
            {"id": "one", "asset": "One.exe", "uninstallKey": "PakerOne",
             "android": {"package": "pl.paker.one"}},
            {"id": "two", "asset": "Two.exe", "uninstallKey": "pakerone",
             "android": {"package": "pl.paker.one"}},
            {"id": "three", "asset": "Three.exe", "android": {"asset": "Three.apk"}},
        ]}
        errors = catalog_identity_errors(catalog)
        self.assertEqual(4, len(errors))
        self.assertTrue(any("duplicate uninstallKey" in e for e in errors))
        self.assertTrue(any("duplicate android.package" in e for e in errors))
        self.assertTrue(any("three: invalid or missing uninstallKey" == e for e in errors))
        self.assertTrue(any("three: invalid or missing android.package" == e for e in errors))

    def test_rejects_missing_external_and_malformed_media(self):
        import tempfile
        from pathlib import Path
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            (root / "img").mkdir()
            (root / "img" / "bad.png").write_bytes(b"not an image")
            catalog = {"apps": [
                {"id": "missing", "icon": "https://pakersoft.com/img/missing.png"},
                {"id": "external", "icon": "https://pakersoft.com.evil.example/img/ok.png"},
                {"id": "malformed", "icon": "https://pakersoft.com/img/bad.png"},
                {"id": "traversal", "icon": "https://pakersoft.com/img/../img/bad.png"},
            ]}
            errors = catalog_media_errors(catalog, root)
            self.assertEqual(4, len(errors))
            self.assertTrue(any("missing or non-local file" in e for e in errors))
            self.assertTrue(any("invalid media header" in e for e in errors))
            self.assertEqual(2, sum("unapproved media URL" in e for e in errors))


    def test_valid_local_media_with_legacy_domain_and_cache_query(self):
        import tempfile
        from pathlib import Path
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            (root / "img").mkdir()
            (root / "img" / "ok.png").write_bytes(b"\x89PNG\r\n\x1a\n" + b"\0" * 4 + b"IHDR" + b"\0" * 12)
            body = b"WEBP" + b"\0" * 20
            (root / "img" / "ok-anim.webp").write_bytes(b"RIFF" + len(body).to_bytes(4, "little") + body)
            (root / "img" / "ok-anim.gif").write_bytes(b"GIF89a" + b"\0" * 10)
            catalog = {"apps": [{"id": "ok",
                "icon": "https://jkusa87-art.github.io/img/ok.png?v=2",
                "anim": "https://pakersoft.com/img/ok-anim.webp",
                "animGif": "https://pakersoft.com/img/ok-anim.gif"}]}
            self.assertEqual([], catalog_media_errors(catalog, root))


def catalog_name_errors(data):
    """Enforce a single display name per app and locale, including legacy aliases."""
    import unicodedata
    errors = []
    seen = {lang: {} for lang in LANGUAGES}
    for app in data["apps"]:
        ident = app["id"]
        names = app.get("names")
        if not isinstance(names, dict) or set(names) != set(LANGUAGES):
            errors.append(f"{ident}: names must contain exactly the 14 supported languages")
            if not isinstance(names, dict):
                continue
        for alias, lang in (("name", "pl"), ("nameEn", "en")):
            if app.get(alias) != names.get(lang) or not isinstance(app.get(alias), str):
                errors.append(f"{ident}: {alias} differs from names.{lang}")
        for lang in LANGUAGES:
            name = names.get(lang)
            if not isinstance(name, str) or not name.strip() or name != name.strip():
                errors.append(f"{ident}: invalid names.{lang}")
                continue
            key = unicodedata.normalize("NFC", name).casefold()
            if key in seen[lang]:
                errors.append(f"{ident}: duplicate names.{lang} with {seen[lang][key]}")
            else:
                seen[lang][key] = ident
    return errors


class CatalogNameConsistencyTests(unittest.TestCase):
    def test_published_catalog_names(self):
        import json
        from pathlib import Path
        root = Path(__file__).resolve().parents[1]
        data = json.loads((root / "apps.json").read_text(encoding="utf-8"))
        self.assertEqual([], catalog_name_errors(data))

    def test_detects_name_alias_missing_locale_and_duplicate(self):
        names = {lang: f"App {lang}" for lang in LANGUAGES}
        first = {"id": "one", "names": names.copy(), "name": names["pl"], "nameEn": names["en"]}
        second = {"id": "two", "names": {lang: f"Other {lang}" for lang in LANGUAGES},
                  "name": "Incorrect", "nameEn": "Other en"}
        del second["names"]["zh"]
        second["names"]["fr"] = names["fr"].upper()
        second["names"]["de"] = " "
        errors = catalog_name_errors({"apps": [first, second]})
        self.assertTrue(any("exactly the 14" in e for e in errors))
        self.assertTrue(any("name differs" in e for e in errors))
        self.assertTrue(any("duplicate names.fr" in e for e in errors))
        self.assertTrue(any("invalid names.de" in e for e in errors))
