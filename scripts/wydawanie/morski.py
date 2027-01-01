import re,sys
L={'#eceff1':'#eef1f7','#cfd8dc':'#e1e6ee','#e0e6e9':'#eef1f7','#f1f3f4':'#e1e6ee','#b0bec5':'#c3cbd9','#455a64':'#4b5870','#37474f':'#4b5870','#263238':'#141b2a','#e6ecef':'#eef1f7','#e3f2fd':'#eef1f7','#0d47a1':'#101828','#bbdefb':'#e1e6ee','#1565c0':'#f97316','#e0f2f1':'#fff1e6','#eef7f6':'#fff7f0','#b2dfdb':'#fdba74','#dceef6':'#eef1f7','#d7f1ec':'#ffe8d6','#007f78':'#f97316','#536a74':'#4b5870','#4d626a':'#4b5870','#f3f6fc':'#f6f7fa','#e3e8ea':'#eef1f7','#90a4ae':'#8b97ad'}
K={'#222a2e':'#141b2a','#1d2427':'#0b101b','#2c363b':'#263147','#171c1f':'#1f283a','#37474f':'#263147','#273238':'#1f283a','#263238':'#141b2a','#455a64':'#263147','#cfd8dc':'#f3f6fb','#607d8b':'#b3bfd3','#14283c':'#1f283a','#90caf9':'#f3f6fb','#12304f':'#263147','#2b6f66':'#9a3412','#164a46':'#3a2a20','#263a3a':'#1f283a','#17403b':'#3a2a20','#a7b8bf':'#b3bfd3','#b6c4ca':'#b3bfd3','#c5f5ee':'#fdba74','#141b2b':'#141b2a'}
def go(s):
    def one(m):
        sel,b=m[1],m[2]; dark='data-theme="dark"' in sel
        for a,c in (K if dark else L).items(): b=re.sub(a+r'(?![0-9a-f])',c,b,flags=re.I)
        b=re.sub(r'rgba\(0, ?166, ?146','rgba(249,115,22',b).replace('rgba(120,144,156','rgba(100,116,145')
        q=re.sub(r'/\*.*?\*/','',sel,flags=re.S).strip()
        if re.fullmatch(r':root(\[data-theme="dark"\])?',q):
            b=re.sub(r'--teal:\s*#\w+','--teal: #f97316',b); b=re.sub(r'--teal-dark:\s*#\w+','--teal-dark: #f97316',b); b=re.sub(r'--act:\s*#\w+','--act: #f97316',b)
            b=re.sub(r'--head:\s*#\w+','--head: '+('#141b2a' if dark else '#fff')+'; --card2: '+('#1f283a' if dark else '#eef1f7')+'; --linia: '+('#263147' if dark else '#e1e6ee')+'; --acct: '+('#fdba74' if dark else '#9a3412'),b)
            return m[1]+'{'+b+'}'
        fill=re.search(r'background:\s*(var\(--(teal|teal-dark|act)\)|#f97316)',b)
        if fill: b=re.sub(r'(?<![-\w])color:\s*(#fff|white)\b','color: #101828',b)
        # napis i ikona w kolorze wyróżnienia
        b=re.sub(r'(?<![-\w])color:\s*var\(--(teal|teal-dark|act)\)','color: var(--acct)',b)
        if re.search(r'(^|,)\s*(:root\[data-theme="dark"\] )?header\b',q) or q.startswith('header'):
            b=re.sub(r'rgba\(255, ?255, ?255, ?\.(14|16)\)','var(--card2)',b); b=re.sub(r'rgba\(255, ?255, ?255, ?\.(26|28)\)','var(--linia)',b); b=re.sub(r'border-color:\s*rgba\(255, ?255, ?255[^)]*\)','border-color: var(--linia)',b)
            if 'option' not in q: b=re.sub(r'(?<![-\w])color:\s*#fff\b','color: var(--ink)',b)
            if q=='header': b=b.rstrip()+' border-bottom: 1px solid var(--linia); '
        b=b.replace('color: var(--head)','color: var(--ink)')
        return m[1]+'{'+b+'}'
    s=re.sub(r'([^{}]*)\{([^{}]*)\}',one,s)
    return s
for p in sys.argv[1:]:
    s=open(p,encoding='utf8',newline='').read()
    n=go(s) if p.endswith('.css') else re.sub(r'#00a692|#00bfa5','#f97316',s,flags=re.I)
    open(p,'w',encoding='utf8',newline='').write(n)
