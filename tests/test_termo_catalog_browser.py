"""Actual browser regression with isolated release metadata, no live publication claims."""
import copy
import json
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
html = (root / "index.html").read_text()
manifest = json.loads((root / "apps.json").read_text())
termo = next(a for a in manifest["apps"] if a["id"] == "termo-s0-40")
assert termo["android"] == {"package":"io.github.jkusa87art.termos040", "asset":"TermoS040-Paker-{version}.apk"}
assert (termo["asset"], termo["uninstallKey"], termo["exe"]) == ("Termo-Windows.exe", "PakerTermo", "TermoS040.exe")
assert "downloads" not in termo
repo = "https://github.com/jkusa87-art/termo-s0-40/releases"
legacy = repo + "/tag/v0.5"
new = repo + "/download/v0.7/TermoS040-Paker-0.7.apk"
old_version = repo + "/download/v0.5/TermoS040-0.5.apk"
fixture_name = "TermoS040-Paker-0.7.apk"
release = {"tag_name":"v0.7", "draft":False,"prerelease":False,
           "assets":[{"name":fixture_name,"state":"uploaded","size":1000,
                      "digest":"sha256:"+"a"*64,"browser_download_url":new}]}
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.getenv("CHROMIUM_BIN"), args=["--no-sandbox"])
    context = browser.new_context(user_agent="Mozilla/5.0 (Linux; Android 15; Pixel 7) AppleWebKit/537.36 Chrome/130.0.0.0 Mobile Safari/537.36",
                                  viewPort=None) if False else browser.new_context(user_agent="Mozilla/5.0 (Linux; Android 15; Pixel 7) AppleWebKit/537.36 Chrome/130.0.0.0 Mobile Safari/537.36",viewport={"width":390,"height":844},is_mobile=True,has_touch=True)
    page = context.new_page()
    active = copy.deepcopy(manifest)
    def route(request):
        url = request.request.url
        if url.startswith("https://fixture.test/?"):
            request.fulfill(status=200,content_type="text/html",body=html)
        elif url.startswith("https://fixture.test/apps.json"):
            request.fulfill(status=200,content_type="application/json",body=json.dumps(active))
        elif url == "https://api.github.com/repos/jkusa87-art/termo-s0-40/releases/latest":
            request.fulfill(status=200,content_type="application/json",body=json.dumps(release),headers={"access-control-allow-origin":"*"})
        else:
            request.fulfill(status=404,body="")
    context.route("**/*",route)
    def load():
        page.goto("https://fixture.test/?app=termo-s0-40#narzedzia")
        card = page.locator("article.app").filter(has=page.get_by_role("heading",name="Termo S0-40 by Paker",exact=True))
        card.wait_for(state="visible")
        return card
    card = load()
    for lang in termo["description"]:
        page.locator("#lang").select_option(lang)
        card.locator("a[href='"+new+"'][download]").wait_for()
        link = card.locator("a[href='"+legacy+"']")
        assert link.count() == 1
        assert "v0.5" in link.inner_text()
        assert card.locator("p").first.inner_text() == termo["description"][lang]
    # Cached old catalog must not select the new differently signed APK.
    act = next(a for a in active["apps"] if a["id"] == termo["id"])
    act["android"] = {"package":"pl.termo.s040","asset":"TermoS040-{version}.apk"}
    act.pop("legacyAndroidTag")
    page.close()
    page=context.new_page()
    with page.expect_response("https://api.github.com/repos/jkusa87-art/termo-s0-40/releases/latest") as pending:
        card=load()
    assert pending.value.json()["tag_name"] == "v0.7"
    page.evaluate("new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))")
    assert card.locator("a[href='"+repo+"/latest']").count() == 2
    assert card.locator("a[data-os=android][download]").count() == 0
    assert card.locator("a[data-os=windows][href='"+repo+"/latest/download/Termo-Windows.exe']").count() == 1
    assert card.locator("a[href='"+new+"']").count() == 0
    assert card.locator("a[href='"+old_version+"']").count() == 0
    print("Actual Chromium: all 14 translated migration descriptions, exact new Android download and pinned legacy link; cached old catalog rejects mismatched APK.")
    browser.close()
