import copy
import unittest
from scripts.generate_catalog import LANGUAGES, validate_localization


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
