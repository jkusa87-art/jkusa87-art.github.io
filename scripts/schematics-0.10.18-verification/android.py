import hashlib, json, os, re, subprocess, tempfile
from pathlib import Path
products={p['id']:p for p in json.loads(Path(__file__).with_name('manifest.json').read_text())['products']}
root=Path(os.environ['ANDROID_HOME'])/'build-tools'
tools=sorted([x for x in root.iterdir() if (x/'apksigner').exists() and (x/'aapt').exists()],reverse=True)
assert tools,'Android build-tools unavailable'
def verify(p,asset,path):
    assert asset['url'].startswith(f"https://github.com/{p['repo']}/releases/download/"),'Unexpected URL'
    assert re.fullmatch(r'sha256:[a-f0-9]{64}',asset['digest']),'Missing SHA'
    subprocess.run(['curl','--fail','--silent','--show-error','--location','--proto','=https','--proto-redir','=https','--connect-timeout','20','--max-time','240','-o',str(path),asset['url']],check=True)
    assert path.stat().st_size==asset['size'],'size mismatch'
    with path.open('rb') as f:
        assert 'sha256:'+hashlib.file_digest(f,'sha256').hexdigest()==asset['digest'],'SHA256 mismatch'
    cert=subprocess.check_output([str(tools[0]/'apksigner'),'verify','--print-certs',str(path)],text=True)
    digest=re.findall(r'certificate SHA-256 digest:\s*([a-fA-F0-9]+)',cert)
    assert digest,'no certificate fingerprint'
    aapt=subprocess.check_output([str(tools[0]/'aapt'),'dump','badging',str(path)],text=True)
    package=re.search(r"^package: name='([^']+)' versionCode='([^']+)' versionName='([^']+)'",aapt,re.M)
    assert package,'package metadata not found'
    print(f"{p['id']} verified {asset['name']}: {package.group(1)} {package.group(3)}, code={package.group(2)}, SHA256={asset['digest']}, signing certificates={digest}",flush=True)
    return package.group(1), sorted(digest), int(package.group(2)), package.group(3)
failed=[]
for id in os.environ['PRODUCT_IDS'].split(','):
    p=products[id]
    try:
        with tempfile.TemporaryDirectory() as d:
            new=verify(p,p['apk'],Path(d)/'current.apk')
            old=verify(p,p['old_apk'],Path(d)/'previous.apk')
            assert p['package'] and new[0]==p['package'],'unexpected package compared to catalogue/source'
            assert old[0]==new[0],'package changed: controlled migration review required'
            assert old[1]==new[1],'signing certificate changed: controlled migration review required'
            assert new[2]>old[2],'version code did not increase'
            assert new[3]==p['tag'],'version name differs from release tag'
            print(f'RESULT: {id} APK_STATIC PASS (no emulator or Play Protect claim)',flush=True)
    except Exception as e:
        print(f'RESULT: {id} APK_STATIC FAIL: {type(e).__name__}: {e}',flush=True)
        failed.append(id)
if failed: raise SystemExit('APK checks failed: '+', '.join(failed))
