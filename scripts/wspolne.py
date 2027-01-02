"""Wspólne menu ustawień we wszystkich programach.

python scripts/wspolne.py                          robi wspolne/paker-theme.css z paker-theme.js
python scripts/wspolne.py <folder repozytorium> …  wkłada aktualne menu do programu (wszystkie jego kopie)
python scripts/wspolne.py --sprawdz                porównuje programy na GitHubie ze wspólnym plikiem (tylko odczyt)
"""
import json, os, re, subprocess, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]; W = ROOT / 'wspolne'; KONTO = 'jkusa87-art'
NAZWY = ('paker-theme.js', 'paker-theme.css')
def css():
    s = (W / 'paker-theme.js').read_text(encoding='utf8')
    t = s[s.index('  var css = ') + 12:s.index("  if (!document.querySelector('link[href$=\"paker-theme.css\"]'))")].rstrip().rstrip(';')
    out = subprocess.run(['node', '-e', 'process.stdout.write(eval(require("fs").readFileSync(0,"utf8")))'], input=t, capture_output=True, text=True, encoding='utf8', check=True).stdout
    return '/* Ten sam styl co w paker-theme.js, dla programów z CSP bez stylów w kodzie. Robi go scripts/wspolne.py, nie zmieniaj ręcznie. */\n' + out.replace('}', '}\n').replace('}\n}\n', '}}\n')
def wloz(repo):
    n = 0
    for f in subprocess.run(['git', '-C', repo, 'ls-files'], capture_output=True, text=True, check=True).stdout.splitlines():
        if os.path.basename(f) in NAZWY and not f.startswith('wspolne/'): (Path(repo) / f).write_bytes((W / os.path.basename(f)).read_bytes()); n += 1
    print(repo, n)
def pobierz(u):
    h = {'User-Agent': 'paker'}; t = os.environ.get('GH_TOKEN')
    if t and 'api.github.com' in u: h['Authorization'] = 'Bearer ' + t
    return urllib.request.urlopen(urllib.request.Request(u, headers=h), timeout=60).read()
def jeden(repo):
    drzewo = json.loads(pobierz(f'https://api.github.com/repos/{KONTO}/{repo}/git/trees/main?recursive=1'))['tree']
    import hashlib
    sumy = {n: hashlib.sha1(b'blob %d\0' % len(b) + b).hexdigest() for n in NAZWY for b in [(W / n).read_bytes()]}
    return [f"{repo}/{x['path']}" for x in drzewo if os.path.basename(x['path']) in NAZWY and x['sha'] != sumy[os.path.basename(x['path'])]]
if __name__ == '__main__':
    if '--sprawdz' in sys.argv:
        assert (W / 'paker-theme.css').read_text(encoding='utf8') == css(), 'paker-theme.css nieaktualny: uruchom scripts/wspolne.py'
        repo = sorted({re.sub(r'.*/', '', a['repo']) for a in json.loads((ROOT / 'apps.json').read_text(encoding='utf8'))['apps'] if a.get('repo')})
        zle = [x for l in ThreadPoolExecutor(6).map(jeden, repo) for x in l]
        print(len(repo), 'programów;', 'wszędzie to samo menu' if not zle else 'inna wersja menu:\n' + '\n'.join(zle)); sys.exit(bool(zle))
    (W / 'paker-theme.css').write_text(css(), encoding='utf8', newline='\n')
    for r in sys.argv[1:]: wloz(r)
