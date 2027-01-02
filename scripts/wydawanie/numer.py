"""Nowy numer wersji: python scripts/wydawanie/numer.py <repo> <stara wersja>. Zmienia wersję w plikach, kod wersji Androida, sw.js i RELEASE.md (tekst o kolorach trzeba potem zmienić na właściwy)."""
import re,subprocess,sys,os
d=sys.argv[1]; os.chdir(d); ls=[f for f in subprocess.run(['git','ls-files'],capture_output=True,text=True).stdout.split('\n') if f and os.path.isfile(f)]
def rd(f):
    try: return open(f,encoding='utf8',newline='').read()
    except UnicodeDecodeError: return None
old=sys.argv[2] if len(sys.argv)>2 else re.search(r'"version": *"([\d.]+)',rd(next(f for f in ls if f.endswith('package.json'))))[1] if any(f.endswith('package.json') for f in ls) else re.search(r'\d+\.\d+\.\d+',rd('RELEASE.md'))[0]
a=old.split('.'); new='.'.join(a[:2]+[str(int(a[2])+1)])
codes=set()
for f in ls:
    if f.endswith(('.gradle','.gradle.kts','AndroidManifest.xml')):
        for l in rd(f).split('\n'):
            if 'versionCode' in l and '*' not in l: codes|={c for c in re.findall(r'(?<![\d.])\d{1,7}(?![\d.])',l)}
codes={c for c in codes if int(c)>2 and (len(c)>=4 or int(c)<100 or True)}; print('kody',codes)
for f in ls:
    if re.search(r'\.(png|ico|bmp|jar|ttf|woff2?)$|i18n|vendor|node_modules',f): continue
    s=rd(f)
    if s is None: continue
    n=s
    if re.search(r'(package-lock\.json|Cargo\.lock)$',f): # tylko własny wpis
        h=n.split('\n'); n='\n'.join([re.sub(r'("version": ")'+re.escape(old)+'"',r'\g<1>'+new+'"',x) for x in h[:12]]+h[12:]) if f.endswith('json') else n
    elif f!='RELEASE.md' and not re.search(r'CHANGELOG|HISTORY|store-capture|audit|(^|/)docs/',f,re.I): n='\n'.join(x if re.search(r'^\s*(implementation|api|classpath|androidTestImplementation|testImplementation|id)\b|PackageReference',x) else re.sub(r'(?<![\d.])'+re.escape(old)+r'(?![\d]|\.\d)',new,x) for x in n.split('\n')) # biblioteka z tym samym numerem zostaje
    if f.endswith('.rc'): n=re.sub(r'(VERSION\s+)'+old.replace('.',',')+r'(?!\d)',lambda m:m[1]+new.replace('.',','),n) # FILEVERSION 0,1,2,0
    for c in codes:
        if f.endswith(('.gradle','.kts','AndroidManifest.xml')): n=re.sub(r'(versionCode.*?(?<![\d.]))'+c+r'(?![\d.])',lambda m:m[1]+str(int(c)+1),n)
        elif len(c)>=4 and re.search(r'^\.github|(^|/)tests?/',f): n=re.sub(r'(?<![\d.#a-fA-F])'+c+r'(?![\d.a-fA-F])',str(int(c)+1),n)
    if re.search(r'(^|/)sw\.js$',f): n=re.sub(r"(['\"][\w-]*?-?v?)(\d+)(['\"])",lambda m:m[1]+str(int(m[2])+1)+m[3],n,count=1)
    if n!=s:
        open(f,'w',encoding='utf8',newline='').write(n)
        for x,y in zip(s.split('\n'),n.split('\n')):
            if x!=y: print(f,'|',y.strip()[:150])
if 'RELEASE.md' not in ls: print('NOWA',new,'brak RELEASE.md'); sys.exit()
h=rd('RELEASE.md').split('\n')[0]
h=h.replace(old,new) if old in h else '## '+new
open('RELEASE.md','w',encoding='utf8').write(h+'''

Program ma teraz te same kolory co strona PakerSoft.com, Menedżer Paker i Launcher: wspólne tło, karty i pomarańczowe wyróżnienie, w jasnym i ciemnym wyglądzie. Napisy są czytelniejsze.

The program now uses the same colours as PakerSoft.com, Paker Manager and the Launcher: a shared background, cards and orange accent, in both the light and dark look. Text is easier to read.
''')
print('NOWA',new)
