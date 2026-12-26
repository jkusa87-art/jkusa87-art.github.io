import hashlib, json, os, re, subprocess, tempfile
from pathlib import Path
p=next(x for x in json.loads(Path(__file__).with_name('first-wave.json').read_text()) if x['id']==os.environ['PRODUCT_ID'])
root=Path(os.environ['ANDROID_HOME'])/'build-tools'
tools=sorted([x for x in root.iterdir() if (x/'apksigner').exists() and (x/'aapt').exists()],reverse=True)
assert tools,'Android build-tools unavailable'
def verify(asset,path):
    assert asset['url'].startswith(f"https://github.com/{p['repo']}/releases/download/")
    assert re.fullmatch(r'sha256:[a-f0-9]{64}',asset['digest'])
    subprocess.run(['curl','--fail','--silent','--show-error','--location','--proto','=https','--proto-redir','=https','--connect-timeout','20','--max-time','180','-o',str(path),asset['url']],check=True)
    assert path.stat().st_size==asset['size'],'size mismatch'
    assert 'sha256:'+hashlib.sha256(path.read_bytes()).hexdigest()==asset['digest'],'SHA256 mismatch'
    cert=subprocess.check_output([str(tools[0]/'apksigner'),'verify','--print-certs',str(path)],text=True)
    digests=re.findall(r'certificate SHA-256 digest:\s*([a-fA-F0-9]+)',cert)
    assert digests,'no certificate fingerprint'
    aapt=subprocess.check_output([str(tools[0]/'aapt'),'dump','badging',str(path)],text=True)
    package=re.search(r"^package: name='([^']+)' versionCode='([^']+)' versionName='([^']+)'",aapt,re.M)
    assert package and package.group(1)==p['package'],'unexpected package'
    print(f"Verified {asset['name']}: {package.group(1)} {package.group(3)} code={package.group(2)}, SHA256={asset['digest']}, signing certificates={digests}")
    return sorted(digests), int(package.group(2)), package.group(3)
with tempfile.TemporaryDirectory() as d:
    old=verify(p['old_apk'],Path(d)/'previous.apk')
    new=verify(p['apk'],Path(d)/'current.apk')
    assert old[0]==new[0],'signing certificate changed'
    assert new[1]>old[1],'version code did not increase'
    assert new[2]==p['tag'],'version name differs from release tag'
    print(f"PASS: {p['id']} APK package/signature/version continuity; no emulator or Play Protect claim")
