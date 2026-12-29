"""Actual browser regression with isolated release metadata, no live publication claims."""
import copy
import json
import os
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
manifest = json.loads((root / "apps.json").read_text())
termo = next(a for a in manifest["apps"] if a["id"] == "termo-s0-40")
assert termo["android"] == {"package":"io.github.jkusa87art.termos040", "asset":"TermoS040-Paker-{version}.apk"}
assert (termo["asset"], termo["uninstallKey"], termo["exe"]) == ("Termo-Windows.exe", "PakerTermo", "TermoS040.exe")
assert "downloads" not in termo
repo = "https://github.com/jkusa87-art/termo-s0-40/releases"
legacy = repo + "/tag/v0.5"
new = repo + "/download/v0.7/TermoS040-Paker-0.7.apk"
versions = {"format":1,"apps":{"termo-s0-40":{"version":"0.7","files":{"android":new}}}}
types = {".html":"text/html",".js":"text/javascript",".css":"text/css",".json":"application/json",".png":"image/png",".webp":"image/webp"}
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.getenv("CHROMIUM_BIN"), args=["--no-sandbox"])
    context = browser.new_context(user_agent="Mozilla/5.0 (Linux; Android 15; Pixel 7) AppleWebKit/537.36 Chrome/130.0.0.0 Mobile Safari/537.36",viewport={"width":390,"height":844},is_mobile=True,has_touch=True)
    active = copy.deepcopy(manifest)
    def route(request):
        path = urlsplit(request.request.url).path
        file = root / (path.lstrip("/") + ("index.html" if path.endswith("/") else ""))
        if not request.request.url.startswith("https://fixture.test/"):
            request.fulfill(status=404,body="")
        elif path == "/apps.json":
            request.fulfill(status=200,content_type="application/json",body=json.dumps(active))
        elif path == "/versions.json":
            request.fulfill(status=200,content_type="application/json",body=json.dumps(versions))
        elif file.is_file():
            request.fulfill(status=200,content_type=types.get(file.suffix,"application/octet-stream"),body=file.read_bytes())
        else:
            request.fulfill(status=404,body="")
    context.route("**/*",route)
    page = context.new_page()
    def load():
        page.goto("https://fixture.test/?app=termo-s0-40#narzedzia")   # dawny odnośnik prowadzi do podstrony programu
        page.wait_for_url("https://fixture.test/programy/termo-s0-40/")
        page.locator("#pobierz").wait_for()
        return page.locator("#pobierz")
    load()
    for lang in termo["description"]:
        page.locator(".tools select").select_option(lang)
        card = page.locator("#pobierz")
        assert card.locator("a[href='"+new+"']").count() == 1
        link = card.locator("a[href='"+legacy+"']")
        assert link.count() == 1 and "v0.5" in link.inner_text()
        assert page.locator("#opis .lead").inner_text() == termo["description"][lang]
    # Cached old catalog must not select the new differently signed APK.
    act = next(a for a in active["apps"] if a["id"] == termo["id"])
    act["android"] = {"package":"pl.termo.s040","asset":"TermoS040-{version}.apk"}
    act.pop("legacyAndroidTag")
    card = load()
    assert page.locator("a[href='"+new+"']").count() == 0
    assert card.locator("a[href='"+legacy+"']").count() == 0
    assert card.locator("a[href='"+repo+"/latest']").count() == 1
    assert card.locator("a[href='"+repo+"/latest/download/Termo-Windows.exe']").count() == 1
    print("Podstrona Termo: 14 języków, właściwy plik na Androida i stare wydanie; stary katalog nie wybiera APK z innym podpisem.")
    browser.close()
