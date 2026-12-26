import hashlib, json, os, re, subprocess, tempfile
from pathlib import Path
p=json.loads(Path(__file__).with_name('manifest.json').read_text())['products'][0]
assert p['repo']=='jkusa87-art/HardCheck-by-Paker' and p['tag']=='0.1.34'
assert len(p['assets'])==3
with tempfile.TemporaryDirectory() as d:
    for a in p['assets']:
        assert re.fullmatch(r'sha256:[0-9a-f]{64}',a['digest'])
        assert a['url'].startswith('https://github.com/'+p['repo']+'/releases/download/v'+p['tag']+'/')
        f=Path(d)/'asset'
        subprocess.run(['curl','--fail','--silent','--show-error','--location','--proto','=https','--proto-redir','=https','--connect-timeout','20','--max-time','240','-o',str(f),a['url']],check=True)
        assert f.stat().st_size==a['size'],a['name']
        with f.open('rb') as inp: assert 'sha256:'+hashlib.file_digest(inp,'sha256').hexdigest()==a['digest'],a['name']
        print('VERIFIED',a['name'],a['size'],flush=True)
        f.unlink()
print('RESULT: hardcheck ALL_PUBLIC_ASSETS PASS; integrity only, no execution outside Windows smoke')
