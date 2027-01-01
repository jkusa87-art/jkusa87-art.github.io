"""Przenosi kolory programu na wspólną paletę Paker (STANDARD.md, „Wspólna paleta ekosystemu”).

python scripts/paleta.py <folder repozytorium> [...]
Zmienia własne style programu (zmienne CSS, kolory w Kotlinie, C# i Javie), okno ustawień (paker-theme, PakerSettings) dostaje te same kolory, pomija testy i cudze biblioteki.
Napisy w kolorze wyróżnienia dostają czytelny odcień (--acct), a napisy na pomarańczowym tle kolor #101828.
Potem uruchom sync.sh programu, obejrzyj jasny i ciemny wygląd i wydaj nową wersję."""
import os,re,subprocess,sys
D=dict(bg='#0b101b',card='#141b2a',card2='#1f283a',line='#263147',ink='#f3f6fb',mut='#b3bfd3',acc='#f97316',acct='#fdba74')
L=dict(bg='#f6f7fa',card='#ffffff',card2='#eef1f7',line='#e1e6ee',ink='#101828',mut='#4b5870',acc='#f97316',acct='#9a3412')
ROLE={'bg':'bg','panel':'card','surface':'card','panel2':'card2','surface-2':'card2','line':'line','border':'line','txt':'ink','text':'ink','ink':'ink','tx':'ink','mut':'mut','muted':'mut','tx2':'mut','dim':'mut',
 'acc':'acc','accent':'acc','brand':'acc','accent-2':'acc2','brand-ink':'acct','accent-ink':'on','on':'on','onacc':'on','accent-text':'on'}
ACC=('acc','accent','brand')
def lum(h):
    h=h.lstrip('#'); h=''.join(c*2 for c in h) if len(h)==3 else h[:6]
    f=lambda c:c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4
    r,g,b=(f(int(h[i:i+2],16)/255) for i in (0,2,4)); return .2126*r+.7152*g+.0722*b
def con(a,b):
    a,b=sorted((lum(a),lum(b)),reverse=True); return (a+.05)/(b+.05)
def css(s):
    names=set(re.findall(r'--([\w-]+)\s*:',s)); acc=next((a for a in ACC if a in names),None); has2='bg2' in names and 'card' in names
    role=dict(ROLE)
    if 'card' in names: role['card']='card'
    if has2: role.update({'bg2':'card','card2':'card2'})
    if 'card2' in names: role['card2']='card2'
    state={'dark':None}; done=set()
    def block(m):
        sel,body=re.sub(r'/\*.*?\*/|^.*\*/','',m.group(1),flags=re.S),m.group(2)
        v=dict(re.findall(r'--([\w-]+)\s*:\s*([^;}]+)',body))
        t=re.search(r'(?:^|[\s,/}])(?::root|html|body)?(?:\[data-theme=["\']?(light|dark)["\']?\]|\.dark)?\s*$',sel.strip()) if re.search(r':root|data-theme|body\.dark|\.dark',sel) else None
        if not t or re.search(r'\]\s*[.#\w]',sel) or not any(k in role for k in v): return m.group(0)
        hx=lambda k: v.get(k,'').strip()
        if 'light' in sel: dark=False
        elif re.search(r'dark',sel): dark=True
        else:
            b=next((hx(k) for k in ('bg','panel','surface') if hx(k).startswith('#')),None); dark=lum(b)<.2 if b else state['dark']
            if dark is None: dark=False
            state['dark']=dark
        P=dict(D if dark else L,acc2='#ea580c',on='#101828'); add=[]
        def one(q):
            k,val=q.group(1),q.group(2)
            if k in role and val.strip().startswith('light-dark'): a,b=dict(L,acc2='#ea580c',on='#101828')[role[k]],dict(D,acc2='#ea580c',on='#101828')[role[k]]; return f'--{k}:'+(a if a==b else f'light-dark({a},{b})')
            if k in role and re.match(r'#|rgba?\(',val.strip()): return f'--{k}:{P[role[k]]}'
            if k in('hover','active') and re.match(r'rgba',val.strip()): return f'--{k}:rgba(249, 115, 22, {(".12" if dark else ".08") if k=="hover" else (".24" if dark else ".16")})'
            return q.group(0)
        nb=re.sub(r'--([\w-]+)\s*:\s*([^;}]+)',one,body)
        if acc and acc in v and 'acct' not in v and 'brand-ink' not in names: nb=re.sub(rf'(--{acc}:#f97316)',rf'\1;--acct:{P["acct"]}',nb,count=1)
        return m.group(1)+'{'+nb+'}'
    s=re.sub(r'([^{}]*)\{([^{}]*--[^{}]*)\}',block,s)
    if not acc: return s,acc
    t='brand-ink' if 'brand-ink' in names else 'acct'
    s=re.sub(rf'(?<![-\w])color\s*:\s*var\(--{acc}\)',f'color:var(--{t})',s)
    # napis na pomarańczowym: zawsze ciemny
    def on(m):
        b=m.group(2)
        if re.search(rf'background(?:-color)?\s*:\s*var\(--{acc}\)',b): b=re.sub(r'(?<![-\w])color\s*:\s*(#[0-9a-fA-F]{3,6}|white)\b','color:#101828',b)
        return m.group(1)+'{'+b+'}'
    fills=[x.strip() for m in re.finditer(r'([^{}]*)\{([^{}]*)\}',s) if re.search(rf'background(?:-color)?\s*:\s*var\(--{acc}\)',m.group(2)) for x in m.group(1).split(',')]
    tails={re.sub(r'.*\s','',x) for x in fills if x}
    def over(m):
        sel,b=m.group(1),m.group(2); xs=[re.sub(r'.*\s','',x.strip()) for x in sel.split(',')]
        if re.fullmatch(r'\s*color\s*:\s*(#fff|#ffffff|white)\s*;?\s*',b) and any(x in tails for x in xs): b='color:#101828'
        return m.group(1)+'{'+b+'}'
    s=re.sub(r'([^{}]*)\{([^{}]*)\}',on,s); s=re.sub(r'([^{}]*)\{([^{}]*)\}',over,s)
    return s,acc
MAP={'0d1526':'0b101b','0f1420':'0b101b','13203a':'141b2a','171e2e':'141b2a','18263f':'141b2a','f3f5f9':'f6f7fa','f1f4fa':'f6f7fa','e8eef8':'f3f6fb','e7ecf6':'f3f6fb','9fb0c8':'b3bfd3','8b97b3':'b3bfd3','14213a':'101828','18202f':'101828','5d6b82':'4b5870','58657f':'4b5870','2a3550':'263147','2a3a57':'263147','d3dbea':'e1e6ee','d9dfe9':'e1e6ee'}
def reszta(s): # te same kolory wpisane poza zmiennymi
    return re.sub(r'(#|0x[fF]{2})('+'|'.join(MAP)+r')(?![0-9a-fA-F])',lambda m:m.group(1)+(MAP[m.group(2).lower()].upper() if m.group(2).isupper() else MAP[m.group(2).lower()]),s,flags=re.I)
def pomarancz(s,css):
    s=re.sub(r'#(f08a24|fb8b24|e07812|f08a2c|d9701a)(?![0-9a-fA-F])',lambda m:'#F97316' if m[1].isupper() else '#f97316',s,flags=re.I)
    s=re.sub(r'240(, ?)138(, ?)36\b',r'249\g<1>115\g<2>22',s)
    if css:
        s=re.sub(r'(outline(?:-color)?\s*:[^;}]*)#3b9eff',r'\1#f97316',s); s=re.sub(r'(--sel\s*:\s*rgba\()59, ?158, ?255',r'\g<1>249,115,22',s)
    return s
WSPOLNE=r'(^|/)(paker-theme\.(js|css)|paker-ads\.(js|css)|PakerSettings\.(kt|cs))$'
def wspolny(s,f): # okno ustawień i pasek są w każdym programie, więc też mają kolory z palety
    s=re.sub(r'#f08a24',lambda m:'#F97316' if m[0].isupper() else '#f97316',s,flags=re.I)
    if 'paker-theme' in f:
        s=re.sub(r'(?<![-\w])color:#3b9eff','color:#c2560c;color:light-dark(#9a3412,#fdba74)',s)
        s=s.replace('#3b9eff','#f97316').replace('rgba(59,158,255,','rgba(249,115,22,').replace("'#14213a'","'#101828'")
        s=re.sub(r'background:Canvas;(?!background)color:CanvasText','background:Canvas;background:light-dark(#fff,#141b2a);color:CanvasText;color:light-dark(#101828,#f3f6fb)',s)
    if 'PakerSettings' in f:
        for a,b in {'#141414':'#141B2A','#F1F1F1':'#F3F6FB','#1A2233':'#101828','#B8B8B8':'#B3BFD3','#5D6B82':'#4B5870','#3A3A3A':'#263147','#D5DAE3':'#E1E6EE','#1C2B3D':'#3A2A20','#E3F0FF':'#FFF1E6','#3B9EFF':'#F97316'}.items(): s=s.replace(a,b)
        s=s.replace('label(name, 15f, blue)','label(name, 15f, Color.parseColor(if (dark) "#FDBA74" else "#9A3412"))').replace('Label(name, 15, blue)','Label(name, 15, Color.ParseColor(dark ? "#FDBA74" : "#9A3412"))')
        s=re.sub(r'\bblue\b','acc',s)
    return s
OWN=r'\.(css|html|kt|java|cs|js|cjs|mjs|xml|py|ps1|h|cpp)$'
SKIP=r'vendor|node_modules|\.min\.|third|pdfjs|paker-theme|paker-ads|paker-pilot|paker-klaw|paker-wersja|PakerPilot|PakerKlaw|PakerSettings|(^|/)tests?/|flag|i18n|jsQR|(^|/)index\.js$|LICENSE'
if __name__=='__main__':
    for d in sys.argv[1:]:
        for f in subprocess.run(['git','-C',d,'ls-files'],capture_output=True,text=True).stdout.split('\n'):
            p=os.path.join(d,f)
            if re.search(WSPOLNE,f) and os.path.isfile(p):
                s=open(p,encoding='utf8',newline='').read(); n=wspolny(s,f)
                if n!=s: open(p,'w',encoding='utf8',newline='').write(n); print('zmiana',p)
                continue
            if not re.search(OWN,f) or re.search(SKIP,f,re.I) or not os.path.isfile(p): continue
            s=open(p,encoding='utf8',newline='').read(); web=f.endswith(('.css','.html')); n=css(s)[0] if web else s
            n=pomarancz(reszta(n),web)
            if n!=s: open(p,'w',encoding='utf8',newline='').write(n); print('zmiana',p)
