import unittest
from scripts.audit_releases import audit, check_release, targets

REPO = "jkusa87-art/Paker"
ASSET = {"name":"Paker-1.0.1.exe", "state":"uploaded", "size":1,
         "digest":"sha256:" + "a"*64, "browser_download_url":f"https://github.com/{REPO}/releases/download/v1.0.1/Paker-1.0.1.exe"}
RELEASE = {"tag_name":"v1.0.1", "draft":False, "prerelease":False, "assets":[ASSET]}


class AuditTests(unittest.TestCase):
    def test_exact_template(self):
        self.assertEqual(check_release(REPO, "Paker-{version}.exe", RELEASE)[2], "OK")
    def test_missing(self):
        self.assertNotEqual(check_release(REPO, "Other.exe", RELEASE)[2], "OK")
    def test_wrong_digest(self):
        self.assertNotEqual(check_release(REPO, ASSET["name"], {**RELEASE, "assets":[{**ASSET,"digest":None}]})[2], "OK")
    def test_wrong_origin(self):
        self.assertNotEqual(check_release(REPO, ASSET["name"], {**RELEASE, "assets":[{**ASSET,"browser_download_url":"https://example.com/file.exe"}]})[2], "OK")
    def test_prerelease(self):
        self.assertNotEqual(check_release(REPO, ASSET["name"], {**RELEASE,"prerelease":True})[2], "OK")
    def test_foreign_repo(self):
        with self.assertRaises(ValueError):
            list(targets({"format":1,"apps":[{"id":"one","repo":"someone/else","asset":"A.exe"}]}))
    def test_unavailable_metadata(self):
        c={"format":1,"apps":[{"id":"one","repo":REPO,"asset":"A.exe"}]}
        def failed(_): raise TimeoutError()
        self.assertIn("unavailable", audit(c, failed)[0]["status"])
