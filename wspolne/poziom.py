#!/usr/bin/env python3
"""Standard „telefon trzymany bokiem” dla wszystkich programów Paker.
U góry jedna cienka belka (44 px): logo, nazwa, krótki opis, zakładki, ustawienia. Pod nią ekran w dwóch kolumnach.
Uruchom: python3 poziom.py KATALOG_Z_PROGRAMAMI [program…] – wpisuje blok między znacznikami na końcu arkusza każdego programu."""
import re, sys, os
A = '/* >>> telefon trzymany bokiem – standard Paker, wspolne/poziom.py */'
Z = '/* <<< telefon trzymany bokiem */'
# wspólne: cienka belka
HEAD = '''
  header { height: 44px !important; min-height: 0 !important; padding-top: 0 !important; padding-bottom: 0 !important; padding-left: 10px !important; flex-wrap: nowrap !important; gap: 9px; align-items: center; }
  header img.logo { width: 30px !important; height: 30px !important; flex: none; }
  header h1 { font-size: 15px !important; line-height: 1.2 !important; margin: 0 !important; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  header small, header .brand p { font-size: 11px !important; line-height: 1.2 !important; margin: 0 !important; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  header > div:not(.sp):not(#paker-bar) { min-width: 0; }
  .foot { display: none !important; }
'''
SPLASH = '''
  #splash:not([hidden]):has(.langs) { display: grid !important; grid-template-columns: 220px minmax(0, 1fr); grid-template-rows: 1fr 1fr; column-gap: 24px; row-gap: 4px; padding: 10px 24px !important; overflow-y: auto; }
  #splash:has(.langs) img { grid-row: 1; width: 96px !important; height: 96px !important; align-self: end; justify-self: center; } #splash:has(.langs) h2 { grid-row: 2; align-self: start; margin: 0; font-size: 19px; text-align: center; }
  #splash .langs { grid-column: 2; grid-row: 1 / 3; align-self: center; width: 100% !important; margin: 0; grid-template-columns: repeat(3, minmax(0, 1fr)) !important; gap: 8px; } #splash .langs .lb { min-width: 0; padding-left: 6px; padding-right: 6px; }
'''
# zakładki pod nagłówkiem przechodzą do belki, na prawo od nazwy
def bar(sel, w=300):
    return f'''
  header > div:not(.sp):not(#paker-bar) {{ max-width: {w-60}px; }}
  {sel} {{ position: fixed !important; z-index: 40; top: 0; right: 60px; max-width: calc(100vw - {w+62}px); height: 44px; padding: 0 !important; margin: 0; border: 0 !important; background: none !important; display: flex; flex-wrap: nowrap !important; align-items: center; gap: 4px; overflow-x: auto; scrollbar-width: none; }}
  html:has(#paker-fav) {sel} {{ right: 104px; max-width: calc(100vw - {w+106}px); }}
  {sel} > * {{ flex: none; white-space: nowrap; }}
  {sel} .mtab {{ height: 34px; padding: 0 11px !important; margin: 0 !important; border-radius: 8px !important; border: 1px solid transparent !important; }}
  {sel} .mtab.on {{ background: var(--panel2, var(--card2, rgba(128,128,128,.18))) !important; border-color: var(--line, transparent) !important; }}
  {sel} .mtab::after, {sel} .mtab::before {{ display: none !important; }}
'''
GRID2 = 'display: grid !important; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) !important; gap: 10px !important; padding: 8px 10px !important; align-items: start;'
CARDS = '\n  .card h2 { min-height: 0 !important; padding-top: 6px !important; padding-bottom: 6px !important; }\n  .card .pad { padding: 9px 12px !important; }\n'
P = {
 'Backup-by-Paker/shared/style.css': HEAD + bar('.tabsbar') + CARDS + f'  .page:not([hidden]):has(> .card + .card) {{ {GRID2} }}\n  .drop {{ min-height: 0 !important; padding: 8px !important; }}\n',
 'Books-by-Paker/shared/style.css': HEAD + bar('.tabsbar') + '''  #tabLib:not([hidden]) { display: grid !important; grid-template-columns: 220px minmax(0, 1fr); gap: 12px; padding: 10px; min-height: 0; }
  #tabLib .lbar { flex-direction: column; align-items: stretch; padding: 0; margin: 0; align-self: start; } #tabLib .lbar input { flex: none; width: 100%; } #tabLib .chips { flex-wrap: wrap; }
  #tabLib #bList { padding: 0; margin: 0; height: 100%; } #bList .empty { padding: 4px; } #bList .empty img { width: 60px; height: 60px; }
''',
 'CAD-by-Paker/shared/style.css': HEAD + bar('.cadbar', 240) + '''  #app { height: calc(100dvh - 32px); display: flex; flex-direction: column; overflow: hidden; }
  .cadmain { flex: 1; min-height: 0 !important; height: auto !important; } .cadmain .stage { height: auto !important; min-height: 0 !important; flex: 1; } .cadmain .side { width: 34%; max-width: 300px; height: auto !important; max-height: none !important; }
''',
 'Downloads-by-Paker/shared/style.css': HEAD + '''  #pgList:has(> .addbar):has(> .lbox) { display: grid !important; grid-template-columns: 260px minmax(0, 1fr); grid-auto-rows: min-content; gap: 10px 12px; padding: 10px !important; min-height: 0; overflow: auto; }
  #pgList > * { grid-column: 1; margin: 0 !important; min-width: 0; } #pgList > .lbox { grid-column: 2; grid-row: 1 / 20; height: calc(100dvh - 96px); overflow: auto; }
  #pgList .addbar, #pgList .lhead { flex-wrap: wrap; gap: 8px; } #pgList .addbar textarea { flex: 1 1 100%; } #pgList .addbar .btn { flex: 1 1 auto; } #pgList .lhead .sp { display: none; }
''',
 'Monitor-by-Paker/shared/style.css': HEAD + bar('.tabsbar') + CARDS + '''  .page.one:not([hidden]):has(> .tiles:not([hidden]):not(:empty)) { display: grid !important; grid-template-columns: minmax(180px, .6fr) minmax(0, 1.4fr) !important; gap: 10px; padding: 8px 10px; align-items: start; }
  .page.one > .tiles { grid-template-columns: 1fr !important; gap: 8px; }
''',
 'Notepad-by-Paker/shared/style.css': HEAD + bar('header + .tabsbar') + '''  #pNotes:not([hidden]):has(> .nbar):has(> .ngrid) { display: grid !important; grid-template-columns: 210px minmax(0, 1fr); grid-template-rows: minmax(0, 1fr); } #pNotes > .nbar { flex-direction: column; align-items: stretch; flex-wrap: nowrap; padding: 10px; border-bottom: 0; border-right: 1px solid var(--line); overflow: auto; } #pNotes > .nbar > * { flex: none !important; width: auto !important; min-width: 0; } #pNotes > .nbar .vsay { justify-content: center; } #pNotes .chips { flex-wrap: wrap; }
  #pText:not([hidden]) { display: grid !important; grid-template-columns: 210px minmax(0, 1fr); grid-template-rows: auto minmax(0, 1fr) auto; }
  #pText > .bar { grid-row: 1 / 4; flex-direction: row; align-content: flex-start; overflow: auto; border-right: 1px solid var(--line); border-bottom: 0; padding: 8px; gap: 6px; } #pText > .bar .vsep { display: none; } #pText > .bar .btn { padding: 6px 9px; }
  #pText > :not(.bar) { grid-column: 2; min-width: 0; } #pText > .status { flex-wrap: nowrap; overflow: hidden; white-space: nowrap; }
''',
 'QR-by-Paker/shared/style.css': HEAD + bar('.tabsbar') + CARDS + f'''  .page:not([hidden]) {{ {GRID2} }}
  .vwrap {{ aspect-ratio: auto !important; height: calc(100dvh - 200px) !important; min-height: 130px; }} #vid, #ovl {{ height: 100% !important; }}
  .page .side {{ gap: 10px !important; }}
''',
 'Speedtest-by-Paker/shared/style.css': HEAD + bar('.tabsbar') + '  .page { padding: 8px 10px !important; } .page .pad { padding: 9px 12px !important; } #chart { height: 42px !important; }\n',
 'IMEI-by-Paker/shared/style.css': HEAD + bar('.tabsbar', 330) + CARDS + f'  body {{ overflow: hidden !important; }} #app {{ min-height: 0; height: calc(100dvh - 32px); }} main {{ {GRID2} flex: 1; min-height: 0; align-items: stretch !important; }} main > .card {{ min-height: 0; overflow: auto !important; }}\n',
 'Remote-by-Paker/shared/style.css': HEAD + CARDS + '  .intro { display: grid !important; grid-template-columns: 240px minmax(0, 1fr); column-gap: 24px; row-gap: 8px; align-content: center; justify-content: stretch; padding: 12px 24px !important; overflow-y: auto; } .intro > * { grid-column: 2; justify-self: start; margin: 0 !important; } .intro > img { grid-column: 1; grid-row: 1 / 6; width: 190px !important; align-self: center; justify-self: center; } .intro .fl { text-align: left; }\n' + f'  main#home:not([hidden]) {{ {GRID2} }} #me .big, #me .code, #me .num {{ font-size: 21px !important; white-space: nowrap; }}\n',
 'Schematics-by-Paker/shared/style.css': HEAD + bar('.tools', 240) + '''  #start:not([hidden]) { display: grid; grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr); column-gap: 26px; align-content: center; width: 100%; max-width: 900px; padding: 10px 20px; }
  #start > * { grid-column: 1; } #start > dl { grid-column: 2; grid-row: 1 / 4; align-self: center; margin: 0; border-top: 0; padding: 0; } #start > #recent { grid-column: 1 / -1; } #start h2 { margin: 0; font-size: 20px; } #start p { margin: 8px 0; }
''',
 'HardCheck-by-Paker/web/style.css': HEAD.replace('header {', 'header.top {') + '''  #home:not([hidden]) { display: grid; grid-template-columns: minmax(0, .85fr) minmax(0, 1.15fr); gap: 10px; padding: 0 10px 10px !important; align-items: start; }
  #home > header { grid-column: 1 / -1; margin: 0 -10px !important; position: sticky; top: 0; z-index: 30; background: var(--bg, #0f1420); } #home header .brand { gap: 9px; } #home header .brand img { width: 30px; height: 30px; }
  #home > .hero { position: sticky; top: 54px; margin: 0; padding: 12px; display: block; max-height: calc(100dvh - 96px); overflow: auto; } #home > .hero .shield { display: none; }
  #home > .hero p { font-size: 14px; line-height: 1.4; margin: 8px 0; } #home > .grid { grid-template-columns: 1fr 1fr !important; gap: 10px; margin: 0; } #home > :not(header):not(.hero) { grid-column: 2; }
''',
 'Print-to-PDF-by-Paker/web/app.css': HEAD.replace('header {', 'body > header.top {') + '''  body > header.top .brand h1 .by { font-size: 12px; } #drop .drop-icon { display: none; } #drop h2 { margin: 2px 0; font-size: 1.2rem; } #drop p { margin: 5px 0; }
  main:has(> #drop:not([hidden])) { margin: 0 !important; display: grid; grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr); gap: 14px; align-items: center; padding: 10px 14px !important; min-height: calc(100dvh - 78px); max-width: none; box-sizing: border-box; }
  main > #drop { margin: 0; align-self: stretch; display: flex; flex-direction: column; justify-content: center; align-items: center; } main > #drop .formats { font-size: 12px; } main > .note { margin: 0; }
  body > footer { display: none; }
''',
 'File-Manager-AI-by-Paker/shared/style.css': HEAD + '''  header .brand { gap: 9px !important; } header .logo, header .logo img { width: 30px !important; height: 30px !important; }
  main { display: grid !important; grid-template-columns: 200px minmax(0, 1fr); gap: 0 10px; padding: 8px 10px !important; overflow: hidden !important; grid-auto-rows: min-content; }
  main > * { grid-column: 1; margin: 0 0 8px !important; min-width: 0; } main > .toolbar { display: flex; flex-wrap: wrap; gap: 6px; } main > .toolbar .gap { display: none; } main > #panes { grid-column: 2; grid-row: 1 / 30; height: calc(100dvh - 94px); margin: 0 !important; overflow: auto; }
''',
 'Music-by-Paker/shared/style.css': HEAD + SPLASH + '''  header #tabs { order: 2; flex: 1 1 0 !important; width: auto !important; min-width: 0; margin: 0 !important; flex-wrap: nowrap; overflow-x: auto; scrollbar-width: none; } header .brand { flex: none; } header .brand span { display: block; font-size: 15px; } header .brand img { width: 30px; height: 30px; }
  header #tabs .tab { padding: 7px 9px; }
''',
 'Radio-by-Paker/shared/style.css': HEAD + SPLASH + '''  header .brand { flex: none !important; min-height: 0 !important; padding: 0 !important; margin: 0 !important; order: 0; } header .brand span { display: block; font-size: 15px; white-space: nowrap !important; } header .brand img { width: 30px; height: 30px; }
  header #tabs { order: 1; flex: 0 1 auto !important; width: auto !important; min-width: 0; margin: 0 !important; flex-wrap: nowrap; overflow-x: auto; scrollbar-width: none; } header #tabs .tab { padding: 7px 8px; } header .search { order: 2; flex: 1 1 110px !important; min-width: 90px; width: auto !important; margin: 0 !important; height: 34px; }
''',
 'Photo-by-Paker/shared/style.css': HEAD + SPLASH + '''  header .brand { max-width: 345px !important; flex: none; } header .brand img { width: 30px; height: 30px; } html:has(#empty:not([hidden])) header .brand span { display: block; font-size: 15px; overflow: hidden; text-overflow: ellipsis; } html:has(#empty:not([hidden])) #tools > :disabled, html:has(#empty:not([hidden])) #tools > .off { display: none; }
  #empty .welcome { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 4px 30px; align-items: center; } #empty .welcome > * { grid-column: 1; justify-self: center; margin: 0; } #empty .welcome > .row { grid-column: 2; grid-row: 1 / 4; display: grid; gap: 10px; }
''',
 'Screen-Recorder-by-Paker/shared/style.css': HEAD + SPLASH + '''  header .brand { max-width: 260px !important; flex: 0 1 auto !important; min-height: 0 !important; padding: 0 !important; } header .brand span { display: block !important; font-size: 15px; white-space: nowrap !important; overflow: hidden; text-overflow: ellipsis; } header .brand img { width: 30px; height: 30px; }
  main#main { display: grid !important; grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr) !important; grid-template-rows: minmax(0, 1fr) !important; gap: 10px !important; padding: 8px 10px !important; overflow: hidden; } #left, #right { min-height: 0 !important; height: auto !important; max-height: none !important; overflow: auto; }
''',
 'IPTV-by-Paker/shared/style.css': SPLASH,
 'Audio-Discs-by-Paker/shared/style.css': HEAD + SPLASH + '''  header .brand { flex: none; min-height: 0 !important; padding: 0 !important; margin: 0 !important; } header .brand span { display: block !important; font-size: 15px; white-space: nowrap !important; } header .brand img { width: 30px; height: 30px; }
''',
}
# telefon pionowo: niska belka i niskie zakładki
PION = '''
@media (max-width: 640px) and (min-height: 481px) {
  header { min-height: 0 !important; padding: 5px 12px !important; gap: 10px; }
  header img.logo { width: 32px !important; height: 32px !important; }
  header h1 { font-size: 16px !important; line-height: 1.2 !important; margin: 0 !important; }
  header small, header .brand p { font-size: 11.5px !important; line-height: 1.2 !important; margin: 0 !important; }
  .tabsbar { padding: 4px 10px 0 !important; } .tabsbar .mtab { padding: 6px 10px !important; }
}
'''
TOP = {'HardCheck-by-Paker/web/style.css': 'header.top', 'Print-to-PDF-by-Paker/web/app.css': 'body > header.top'}
OWN = ('IPTV', 'Audio-Discs', 'Music', 'Radio', 'Photo', 'Screen-Recorder')  # mają własny niski nagłówek
def block(f, css):
    books = '  html.paker-bar #paker-bar { top: 4px !important; }\n' if f.startswith('Books') else '  #home { padding-top: 6px !important; }\n' if f.startswith('HardCheck') else ''
    pion = '' if f.startswith(OWN) else PION.replace('  header {', '  ' + TOP.get(f, 'header') + ' {').replace('\n}\n', '\n' + books + '}\n')
    return f'{A}\n{Q}{css}{books}}}{pion}\n{Z}\n'
Q = '@media (orientation: landscape) and (max-height: 480px) and (min-width: 560px) {'
def main():
    root, only = sys.argv[1], sys.argv[2:]
    for f, css in P.items():
        if only and not any(f.startswith(x) for x in only): continue
        p = os.path.join(root, f); s = open(p, encoding='utf-8', newline='').read(); nl = '\r\n' if '\r\n' in s else '\n'
        s = re.sub(r'\s*' + re.escape(A) + r'.*?' + re.escape(Z) + r'\s*', nl, s, flags=re.S).rstrip()
        s += nl + block(f, css).replace('\n', nl)
        open(p, 'w', encoding='utf-8', newline='').write(s)
if __name__ == '__main__': main()
