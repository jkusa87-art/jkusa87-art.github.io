import unittest
from scripts.audit_releases import audit, check_release, targets, discover, SELF_TARGETS, MANAGER_REPO, is_distribution_asset, MAX_ASSET_SIZE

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
    def test_discovery_merged_programs(self):
        repo = "jkusa87-art/Taskbar-by-Paker"; release = {**RELEASE, "assets": [{**RELEASE["assets"][0], "browser_download_url": RELEASE["assets"][0]["browser_download_url"].replace(REPO, repo)}]}
        self.assertEqual(discover({"format":1,"apps":[{"id":"start-menu"}]},[repo],lambda _:release),[])
        self.assertEqual(discover({"format":1,"apps":[]},[repo],lambda _:release)[0]["status"],"unregistered public installer")
    def test_discovery_no_prerelease(self):
        repo="jkusa87-art/New-by-Paker"
        self.assertEqual(discover({"format":1,"apps":[]},[repo],lambda _:{**RELEASE,"prerelease":True}),[])

    def test_portable_windows_zip(self):
        c={"format":1,"apps":[{"id":"termo","repo":"jkusa87-art/termo-s0-40","downloads":{"windows":"TermoS040-{version}-windows.zip"}}]}
        self.assertEqual(list(targets(c)),[("termo","windows","jkusa87-art/termo-s0-40","TermoS040-{version}-windows.zip")])

    def test_self_update_both_platforms(self):
        assets = []
        for _, _, _, template in SELF_TARGETS:
            name = template.replace("{version}", "1.0.1")
            assets.append({**ASSET, "name": name, "browser_download_url": f"https://github.com/{MANAGER_REPO}/releases/download/v1.0.1/{name}"})
        seen = []
        def fetch(repo):
            seen.append(repo)
            return {**RELEASE, "assets": assets}
        results = audit({"format":1,"apps":[]}, fetch, include_self=True)
        self.assertEqual(seen,[MANAGER_REPO])
        self.assertEqual([(r["platform"],r["status"]) for r in results],[("Windows","OK"),("Android","OK"),("Windows setup","OK"),("SHA-256 manifest","OK")])

    def test_self_update_missing_platform(self):
        name = SELF_TARGETS[0][3]
        asset = {**ASSET, "name":name, "browser_download_url":f"https://github.com/{MANAGER_REPO}/releases/download/v1.0.1/{name}"}
        results = audit({"format":1,"apps":[]}, lambda _: {**RELEASE, "assets":[asset]}, include_self=True)
        self.assertEqual(results[0]["status"],"OK")
        self.assertNotEqual(results[1]["status"],"OK")

    def test_discovery_supported_packages(self):
        for name in ("Tool.msi", "Tool.AppImage", "Tool.dmg", "Tool-0.1-windows.zip", "Tool-portable.zip"):
            self.assertTrue(is_distribution_asset(name))
        self.assertFalse(is_distribution_asset("source.zip"))

    def test_discovery_portable_only(self):
        repo="jkusa87-art/New-by-Paker"
        name="New-1.0.1-windows.zip"
        release={**RELEASE,"assets":[{**ASSET,"name":name,"browser_download_url":f"https://github.com/{repo}/releases/download/v1.0.1/{name}"}]}
        self.assertEqual(discover({"format":1,"apps":[]},[repo],lambda _:release)[0]["status"],"unregistered public installer")

    def test_size_cap(self):
        self.assertNotEqual(check_release(REPO, ASSET["name"], {**RELEASE,"assets":[{**ASSET,"size":MAX_ASSET_SIZE+1}]})[2],"OK")

    def test_self_update_missing_distribution_manifest(self):
        tag = "v1.2.18"
        assets = []
        for _, _, _, template in SELF_TARGETS[:-1]:
            name = template.replace("{version}", tag[1:])
            assets.append({**ASSET, "name": name, "browser_download_url": f"https://github.com/{MANAGER_REPO}/releases/download/{tag}/{name}"})
        results = audit({"format":1,"apps":[]}, lambda _: {**RELEASE, "tag_name": tag, "assets":assets}, include_self=True)
        self.assertTrue(all(r["status"] == "OK" for r in results[:-1]))
        self.assertEqual(results[-1]["status"], "asset missing or ambiguous")


    def test_discovery_new_platform_in_existing_repository(self):
        c = {"format":1,"apps":[{"id":"one","repo":REPO,"asset":"Paker-{version}.exe"}]}
        def asset(name):
            return {**ASSET,"name":name,"browser_download_url":f"https://github.com/{REPO}/releases/download/v1.0.1/{name}"}
        release = {**RELEASE,"assets":[ASSET,asset("Paker-Setup.exe"),asset("Paker-portable.zip"),
                    asset("Paker-Android.apk"),asset("Paker-1.0.1.apk"),asset("source.zip")]}
        found = discover(c,[REPO],lambda _:release)
        self.assertEqual(len(found),1)
        self.assertEqual((found[0]["platform"],found[0]["asset"],found[0]["status"]),
                         ("android","Paker-Android.apk","unregistered public platform"))

    def test_discovery_ignores_old_mac_files(self):
        c = {"format":1,"apps":[{"id":"one","repo":REPO,"asset":"Paker-{version}.exe"}]}
        names = ["Paker-arm64.dmg","Paker-Intel.dmg","Paker.dmg"]
        assets = [{**ASSET,"name":n,"browser_download_url":f"https://github.com/{REPO}/releases/download/v1.0.1/{n}"} for n in names]
        found = discover(c,[REPO],lambda _:{**RELEASE,"assets":assets})
        self.assertEqual(found,[])

    def test_discovery_new_platform_not_stable_or_valid(self):
        c = {"format":1,"apps":[{"id":"one","repo":REPO,"asset":"Paker-{version}.exe"}]}
        asset = {**ASSET,"name":"Paker-Android.apk","browser_download_url":f"https://github.com/{REPO}/releases/download/v1.0.1/Paker-Android.apk"}
        for release in ({**RELEASE,"assets":[asset],"prerelease":True},
                        {**RELEASE,"assets":[{**asset,"digest":None}]}):
            self.assertEqual(discover(c,[REPO],lambda _:release),[])
