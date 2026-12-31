"""Wspólna rama podstron informacyjnych: nagłówek, menu, język, motyw i stopka jak na stronie głównej. Wersje plików (?v=) wpisuje scripts/strona.py."""
CSS = '<link rel="stylesheet" href="/strona/strona.css?v="><link rel="stylesheet" href="/strona/podstrona.css?v=">'
HEAD = '<link rel="icon" href="/favicon.ico?v=4">' + CSS + '<script src="/strona/motyw.js?v="></script>'
TOP = '<header class="top"><div class="wrap"><a class="brand" href="/">PakerSoft</a></div></header>'
FOOT = '<footer></footer>\n<script src="/strona/teksty.js?v="></script><script src="/strona/strona.js?v="></script><script src="/wspolne/paker-pilot.js" defer></script>'
# tłumaczenie elementów data-t po wczytaniu i po zmianie języka w nagłówku; T: klucz -> 14 tekstów w kolejności CODES
WORDS = '''document.addEventListener('jezyk',function(ev){var i=CODES.indexOf(ev.detail);document.title=T.title[i]+(document.body.dataset.title||'');document.querySelectorAll('[data-t]').forEach(function(e){e.innerHTML=T[e.dataset.t][i].replace(/\\{(\\w+)\\}/g,function(m,k){return K[k];});});});'''
