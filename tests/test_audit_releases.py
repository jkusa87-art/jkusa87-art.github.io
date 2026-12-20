import unittest
from scripts.audit_releases import audit, check_release, targets, discover, MANAGER_REPO, MANAGER_TARGETS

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

    def test_discovery_excludes_registered_and_self(self):
        c={"format":1,"apps":[{"id":"one","repo":REPO,"asset":"A.exe"}]}
        self.assertEqual(discover(c,[REPO,"jkusa87-art/Paker-Menedzer"],lambda _: RELEASE),[])
    def test_discovery_unregistered_installer(self):
        repo="jkusa87-art/New-by-Paker"
        release={**RELEASE,"assets":[{**ASSET,"browser_download_url":ASSET["browser_download_url"].replace(REPO,repo)}]}
        self.assertEqual(discover({"format":1,"apps":[]},[repo],lambda _:release)[0]["status"],"unregistered public installer")
    def test_discovery_no_prerelease(self):
        repo="jkusa87-art/New-by-Paker"
        self.assertEqual(discover({"format":1,"apps":[]},[repo],lambda _:{**RELEASE,"prerelease":True}),[])

    def test_portable_windows_zip(self):
        c={"format":1,"apps":[{"id":"termo","repo":"jkusa87-art/termo-s0-40","downloads":{"windows":"TermoS040-{version}-windows.zip"}}]}
        self.assertEqual(list(targets(c)),[("termo","windows","jkusa87-art/termo-s0-40","TermoS040-{version}-windows.zip")])

    def test_manager_self_update_audited_separately(self):
        tag = "v1.2.18"
        assets = []
        for _, _, _, template in MANAGER_TARGETS:
            name = template.replace("{version}", tag[1:])
            assets.append({**ASSET, "name": name, "browser_download_url": f"https://github.com/{MANAGER_REPO}/releases/download/{tag}/{name}"})
        release = {**RELEASE, "tag_name": tag, "assets": assets}
        catalog = {"format": 1, "apps": []}
        self.assertEqual(audit(catalog, lambda _: release), [])
        results = audit(catalog, lambda _: release, include_manager=True)
        self.assertEqual(len(results), 4)
        self.assertTrue(all(r["status"] == "OK" for r in results))
        incomplete = {**release, "assets": assets[:-1]}
        self.assertEqual(audit(catalog, lambda _: incomplete, include_manager=True)[-1]["status"], "asset missing or ambiguous")
        preview = {**release, "prerelease": True}
        self.assertTrue(all(r["status"] != "OK" for r in audit(catalog, lambda _: preview, include_manager=True)))
