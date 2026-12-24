#!/usr/bin/env python3
"""Standard „telefon trzymany bokiem” dla wszystkich programów Paker.
U góry jedna cienka belka (44 px): logo, nazwa z „by Paker”, krótki opis i ustawienia. Pod nią zakładki lub przyciski, niżej ekran w dwóch kolumnach.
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
# zakładki i przyciski: osobny niski rządek POD belką (w belce tylko logo, nazwa, opis i ustawienia)
def bar(sel):
    return f'''
  {sel} {{ height: 40px !important; min-height: 0 !important; box-sizing: border-box; padding: 3px 10px !important; margin: 0 !important; display: flex; flex: none; flex-wrap: nowrap !important; align-items: center; gap: 5px; overflow-x: auto; overflow-y: hidden; scrollbar-width: none; }}
  {sel} > * {{ flex: none; white-space: nowrap; }} {sel} .btn {{ height: 32px; min-height: 0; padding: 0 11px !important; }}
  {sel} .mtab {{ height: 32px; padding: 0 12px !important; margin: 0 !important; border-radius: 8px !important; border: 1px solid transparent !important; }}
  {sel} .mtab.on {{ background: var(--panel2, var(--card2, rgba(128,128,128,.18))) !important; border-color: var(--line, transparent) !important; }}
  {sel} .mtab::after, {sel} .mtab::before {{ display: none !important; }}
'''
# programy z zakładkami w samym nagłówku: nagłówek ma dwa rzędy
def two(sel):
    return f'''  header {{ height: auto !important; flex-wrap: wrap !important; row-gap: 0 !important; padding-right: 10px !important; }} header .brand {{ height: 44px !important; min-height: 0 !important; box-sizing: border-box; flex: 0 0 calc(100% - 120px) !important; max-width: none !important; margin: 0 !important; padding: 0 !important; }} header .brand span {{ display: block !important; font-size: 15px; white-space: nowrap !important; overflow: hidden; text-overflow: ellipsis; }} header .brand img {{ width: 30px; height: 30px; }}
  {sel} {{ order: 5; flex: 1 1 60% !important; height: 38px; min-width: 0; width: auto !important; margin: 0 0 4px !important; justify-content: flex-start !important; align-items: center; flex-wrap: nowrap; overflow-x: auto; scrollbar-width: none; }} {sel} .tab {{ padding: 7px 10px; }}
'''
GRID2 = 'display: grid !important; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) !important; gap: 10px !important; padding: 8px 10px !important; align-items: start;'
CARDS = '\n  .card h2 { min-height: 0 !important; padding-top: 6px !important; padding-bottom: 6px !important; }\n  .card .pad { padding: 9px 12px !important; }\n'
P = {
 'Backup-by-Paker/shared/style.css': HEAD + bar('.tabsbar') + CARDS + f'  .page:not([hidden]):has(> .card + .card) {{ {GRID2} }}\n  .drop {{ min-height: 0 !important; padding: 8px !important; }}\n',
 'Books-by-Paker/shared/style.css': HEAD + bar('.tabsbar') + '''  #tabLib:not([hidden]) { display: grid !important; grid-template-columns: 220px minmax(0, 1fr); gap: 12px; padding: 10px; min-height: 0; }
  #tabLib .lbar { flex-direction: column; align-items: stretch; padding: 0; margin: 0; align-self: start; } #tabLib .lbar input { flex: none; width: 100%; } #tabLib .chips { flex-wrap: wrap; }
  #tabLib #bList { padding: 0; margin: 0; height: 100%; } #bList .empty { padding: 4px; } #bList .empty img { width: 60px; height: 60px; }
''',
 'CAD-by-Paker/shared/style.css': HEAD + bar('.cadbar') + '''  #app { height: calc(100dvh - 32px); display: flex; flex-direction: column; overflow: hidden; }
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
  .vwrap {{ aspect-ratio: auto !important; height: calc(100dvh - 240px) !important; min-height: 120px; }} #vid, #ovl {{ height: 100% !important; }}
  .page .side {{ gap: 10px !important; }}
''',
 'Speedtest-by-Paker/shared/style.css': HEAD + bar('.tabsbar') + '  .page { padding: 8px 10px !important; } .page .pad { padding: 9px 12px !important; } #chart { height: 42px !important; }\n',
 'IMEI-by-Paker/shared/style.css': HEAD + bar('.tabsbar') + CARDS + f'  body {{ overflow: hidden !important; }} #app {{ min-height: 0; height: calc(100dvh - 32px); }} main {{ {GRID2} flex: 1; min-height: 0; align-items: stretch !important; }} main > .card {{ min-height: 0; overflow: auto !important; }}\n',
 'Remote-by-Paker/shared/style.css': HEAD + CARDS + '  .intro { display: grid !important; grid-template-columns: 240px minmax(0, 1fr); column-gap: 24px; row-gap: 8px; align-content: center; justify-content: stretch; padding: 12px 24px !important; overflow-y: auto; } .intro > * { grid-column: 2; justify-self: start; margin: 0 !important; } .intro > img { grid-column: 1; grid-row: 1 / 6; width: 190px !important; align-self: center; justify-self: center; } .intro .fl { text-align: left; }\n' + f'  main#home:not([hidden]) {{ {GRID2} }} #me .big, #me .code, #me .num {{ font-size: 21px !important; white-space: nowrap; }}\n',
 'Schematics-by-Paker/shared/style.css': HEAD + bar('.tools') + '''  #start:not([hidden]) { display: grid; grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr); column-gap: 26px; align-content: center; width: 100%; max-width: 900px; padding: 10px 20px; }
  #start > * { grid-column: 1; } #start > dl { grid-column: 2; grid-row: 1 / 4; align-self: center; margin: 0; border-top: 0; padding: 0; } #start > #recent { grid-column: 1 / -1; } #start h2 { margin: 0; font-size: 20px; } #start p { margin: 8px 0; }
''',
 'HardCheck-by-Paker/web/style.css': HEAD.replace('header {', 'header.top {') + '''  #home:not([hidden]) { display: grid; grid-template-columns: minmax(0, .85fr) minmax(0, 1.15fr); gap: 10px; padding: 0 10px 10px !important; align-items: start; }
  #home > header { grid-column: 1 / -1; margin: 0 -10px !important; position: sticky; top: 0; z-index: 30; background: var(--bg, #0f1420); } #home header .brand { gap: 9px; } #home header .brand img { width: 30px; height: 30px; }
  #home > .hero { position: sticky; top: 54px; margin: 0; padding: 12px; display: block; max-height: calc(100dvh - 96px); overflow: auto; } #home > .hero .shield { display: none; }
  #home > .hero p { font-size: 14px; line-height: 1.4; margin: 8px 0; } #home > .grid { grid-template-columns: 1fr 1fr !important; gap: 10px; margin: 0; } #home > :not(header):not(.hero) { grid-column: 2; }
''',
 'Print-to-PDF-by-Paker/web/app.css': HEAD.replace('header {', 'body > header.top {') + '''  #drop .drop-icon { display: none; } #drop h2 { margin: 2px 0; font-size: 1.2rem; } #drop p { margin: 5px 0; }
  main:has(> #drop:not([hidden])) { margin: 0 !important; display: grid; grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr); gap: 14px; align-items: center; padding: 10px 14px !important; min-height: calc(100dvh - 78px); max-width: none; box-sizing: border-box; }
  main > #drop { margin: 0; align-self: stretch; display: flex; flex-direction: column; justify-content: center; align-items: center; } main > #drop .formats { font-size: 12px; } main > .note { margin: 0; }
  main:has(> .printer:not([hidden])) { grid-template-rows: auto auto; align-content: center; } main:has(> .printer:not([hidden])) > #drop { grid-column: 2; grid-row: 1 / 3; } main > .printer { margin: 0; flex-direction: column; align-items: flex-start; gap: 8px; } main > .printer .ghost { width: 100%; }
  body > footer { display: none; }
''',
 'Music-by-Paker/shared/style.css': HEAD + SPLASH + two('header #tabs'),
 'Radio-by-Paker/shared/style.css': HEAD + SPLASH + two('header #tabs') + '  header .search { order: 6; flex: 0 1 230px !important; min-width: 120px; width: auto !important; margin: 0 0 4px !important; height: 34px; }\n',
 'Photo-by-Paker/shared/style.css': HEAD + SPLASH + two('header #tools') + '''  html:has(#empty:not([hidden])) #tools > :disabled, html:has(#empty:not([hidden])) #tools > .off { display: none; }
  #empty .welcome { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 4px 30px; align-items: center; } #empty .welcome > * { grid-column: 1; justify-self: center; margin: 0; } #empty .welcome > .row { grid-column: 2; grid-row: 1 / 4; display: grid; gap: 10px; }
''',
 'Screen-Recorder-by-Paker/shared/style.css': HEAD + SPLASH + '''  header .brand { max-width: 260px !important; flex: 0 1 auto !important; min-height: 0 !important; padding: 0 !important; } header .brand span { display: block !important; font-size: 15px; white-space: nowrap !important; overflow: hidden; text-overflow: ellipsis; } header .brand img { width: 30px; height: 30px; }
  main#main { display: grid !important; grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr) !important; grid-template-rows: minmax(0, 1fr) !important; gap: 10px !important; padding: 8px 10px !important; overflow: hidden; } #left, #right { min-height: 0 !important; height: auto !important; max-height: none !important; overflow: auto; }
''',
 'IPTV-by-Paker/shared/style.css': SPLASH,
 'Audio-Discs-by-Paker/shared/style.css': HEAD + SPLASH + two('header #tabs'),
}
# JEDNA górna belka we wszystkich programach: H wysokość, I logo, N nazwa, T opis (piksele)
def belka(f, H, I, N, T):
    h = TOP.get(f, 'header').replace('body > ', ''); two_rows = f.startswith(('Music', 'Radio', 'Audio-Discs', 'Photo'))
    row = f'html body {h} .brand' if two_rows else f'html body {h}'
    return f'''  {row} {{ min-height: {H}px !important; {'height: ' + str(H) + 'px !important; ' if not f.startswith('IPTV') else ''}padding-top: 0 !important; padding-bottom: 0 !important; padding-left: 12px !important; gap: 10px !important; box-sizing: border-box; align-items: center !important; }}
  {'html body ' + h + ' { padding-left: 0 !important; padding-right: 0 !important; padding-top: 0 !important; } html.paker-bar body #app > header { padding-right: 0 !important; } html body ' + h + ' .brand { flex: 1 0 calc(100% - 64px) !important; max-width: calc(100% - 64px) !important; text-align: left; justify-content: flex-start !important; } html body ' + h + ' > nav { padding: 0 10px !important; box-sizing: border-box; }' if two_rows else ''}
  html body {h} :is(img.logo, .logo, .brand img) {{ width: {I}px !important; height: {I}px !important; flex: none; }}
  html body {h} > div:not(.sp):not(#paker-bar) {{ min-width: 0; overflow: hidden; }}
  html body {h} :is(h1, .brand > span) {{ font-size: {N}px !important; font-weight: 700 !important; line-height: 1.25 !important; margin: 0 !important; display: block !important; white-space: nowrap !important; overflow: hidden; text-overflow: ellipsis; min-width: 0; }}
  html body {h} :is(small, .brand p), html body {h} [data-tag]::after {{ content: attr(data-tag); display: block !important; font-size: {T}px !important; font-weight: 400 !important; line-height: 1.25 !important; margin: 0 !important; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; opacity: .75; }}
'''
TOP = {'IPTV-by-Paker/shared/style.css': 'header.top', 'HardCheck-by-Paker/web/style.css': 'header.top', 'Print-to-PDF-by-Paker/web/app.css': 'body > header.top'}
def block(f, css):
    extra = EXTRA.get(f.split('/')[0], ('', ''))
    pion = two('header #tools') if f.startswith('Photo') else '  .tabsbar { padding: 4px 10px 0 !important; } .tabsbar .mtab { padding: 6px 10px !important; }\n'
    return f'{A}\n{Q}{css}{belka(f, 44, 30, 15, 11)}{extra[0]}}}\n{QP}\n{pion}{belka(f, 52, 32, 16, 12)}{extra[1]}}}\n{Z}\n'
BOOKS = '  html.paker-bar #paker-bar { top: %dpx !important; }\n'
HC = '  #home { padding-top: 0 !important; } #home > header.top { margin: 0 -16px 10px !important; background: var(--card); border-bottom: 1px solid var(--line); }\n'
REC = '  .android #tools { display: none; } #status:empty { display: none; } .recrow { flex-wrap: nowrap !important; gap: 8px !important; } #timer { font-size: 20px !important; } .recrow #bLib { margin-left: auto; padding: 8px 12px; flex: none; display: inline-flex; align-items: center; gap: 7px; } .recrow #bLib svg { width: 20px; height: 20px; }\n'
# drobne poprawki programów: (bokiem, pionowo)
EXTRA = {
 'Books-by-Paker': (BOOKS % 4, BOOKS % 8), 'HardCheck-by-Paker': ('  #home > header.top { background: var(--card) !important; border-bottom: 1px solid var(--line); }\n', HC),
 'Speedtest-by-Paker': ('  .gauge { padding: 4px 12px !important; gap: 0 6px !important; display: grid; grid-template-columns: auto 1fr; align-items: baseline; } .gauge .gl { grid-column: 1 / -1; } .gauge .v { font-size: 21px !important; }\n', ''),
 'Photo-by-Paker': ('  #tools .sep { display: none; }\n', ''),
 'Screen-Recorder-by-Paker': (REC, REC),
}
QP = '@media (max-width: 700px) and (min-height: 481px) {'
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
