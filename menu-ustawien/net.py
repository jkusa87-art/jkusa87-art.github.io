# net.py <repo> : numer pakietu Androida w .NET i opis wydania zapisany w workflow
import sys,re,glob
d=sys.argv[1]
for p in glob.glob(d+'/**/*.csproj',recursive=True):
    s=open(p,encoding='utf-8-sig',newline='').read(); raw=open(p,'rb').read(); m=re.search(r'<ApplicationVersion>(\d+)<',s)
    if m: n=s.replace(m[0],f'<ApplicationVersion>{int(m[1])+1}<'); open(p,'wb').write((b'\xef\xbb\xbf' if raw[:3]==b'\xef\xbb\xbf' else b'')+n.encode()); print(p,int(m[1])+1)
PL='Nowe, mniejsze menu ustawień pod kołem zębatym, takie samo we wszystkich programach Paker: wygląd zmienia jeden przycisk (automatyczny, jasny, ciemny), język jest domyślnie taki jak w systemie, a ustawienia programu i instrukcja są w tym samym miejscu.'
EN="A new, smaller settings menu under the gear, the same in every Paker program: one button changes the look (automatic, light, dark), the language follows your system by default, and the program's settings and guide are in the same place."
p=d+'/.github/workflows/wydanie.yml'
s=open(p,encoding='utf8').read(); m=re.search(r'(          \} > release-body\.md\n          \{\n)(.*?)(          \} >> release-body\.md)',s,re.S)
if m: s=s[:m.start(2)]+f'            echo "{PL}"\n            echo\n            echo "{EN}"\n            echo\n'+s[m.end(2):]; open(p,'w',encoding='utf8').write(s); print('opis wydania')
