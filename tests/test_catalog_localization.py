import copy
import unittest
from scripts.generate_catalog import LANGUAGES, validate_localization, render, safe_url


def sample():
    text = {lang: f"Text {lang}" for lang in LANGUAGES}
    return {"categories": [{"id":"tools","name":text}],
            "apps": [{"id":"app","names":text.copy(),"tagline":text.copy(),"description":text.copy()}]}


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

    def test_native_preview_assets(self):
        import json
        import struct
        from pathlib import Path
        from urllib.parse import urlparse
        root = Path(__file__).resolve().parents[1]
        data = json.loads((root / "apps.json").read_text(encoding="utf-8"))
        for app in data["apps"]:
            if not app.get("anim"):
                self.assertFalse(app.get("animGif"))
                continue
            url = app.get("animGif")
            self.assertIsNotNone(url, app["id"])
            self.assertEqual(url, app["anim"].replace(".webp", ".gif"))
            path = urlparse(url).path
            self.assertRegex(path, r"^/(?:gry/)?img/[a-z0-9-]+-anim\.gif$")
            payload = (root / path.lstrip("/")).read_bytes()
            self.assertLessEqual(len(payload), 256 * 1024)
            self.assertIn(payload[:6], (b"GIF87a", b"GIF89a"))
            width, height = struct.unpack_from("<HH", payload, 6)
            self.assertTrue(1 <= width <= 128 and 1 <= height <= 128)
            self.assertEqual(payload[-1], 0x3B)
