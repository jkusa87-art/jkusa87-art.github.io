import json, hashlib, subprocess, tempfile, re
from pathlib import Path
p=json.loads(Path(__file__).with_name('manifest.json').read_text())['products'][0]
assets=p['assets']
assert len(assets)==7
with tempfile.TemporaryDirectory() as d:
    d=Path(d)
    verified={}
    for asset in assets:
        name=asset['name']
        assert re.fullmatch(r'[A-Za-z0-9_.-]+', name)
        assert asset['url'].startswith(f"https://github.com/{p['repo']}/releases/download/v{p['tag']}/")
        assert re.fullmatch(r'sha256:[a-f0-9]{64}',asset['digest'])
        path=d/name
        subprocess.run(['curl','--fail','--silent','--show-error','--location','--proto','=https','--proto-redir','=https','--connect-timeout','20','--max-time','240','-o',str(path),asset['url']],check=True)
        assert path.stat().st_size==asset['size'], f'Size mismatch: {name}'
        with path.open('rb') as f: digest=hashlib.file_digest(f,'sha256').hexdigest()
        assert 'sha256:'+digest==asset['digest'], f'SHA mismatch: {name}'
        verified[name]=digest
        print(f'PASS download/size/SHA256: {name}',flush=True)
    checksum_file=d/'SHA256SUMS.txt'
    listed={}
    for line in checksum_file.read_text().splitlines():
        if not line.strip(): continue
        m=re.fullmatch(r'([a-fA-F0-9]{64})\s+\*?([^\s]+)',line.strip())
        assert m,'Unexpected checksum format'
        digest,name=m.groups()
        assert name not in listed,'Duplicate checksum entry'
        listed[name]=digest.lower()
    assert listed=={n:h for n,h in verified.items() if n!='SHA256SUMS.txt'},'Published checksum list mismatch'
    print('RESULT: all public release files and SHA256SUMS.txt verified; no macOS or Linux execution claim')
