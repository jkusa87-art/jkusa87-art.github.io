#!/usr/bin/env python3
"""Ekrany „Klawiatura i Dyktowanie”. Użycie: python3 pomoc/zrodla/ekrany/keyboard.py <repozytorium Keyboard-by-Paker> [pl,en…]
Okno ustawień jest prawdziwe; stan, który w telefonie podaje Android, jest udawany."""
import json, pathlib, sys
from aparat import main, app, calm, LANGS
APP = pathlib.Path(sys.argv[1]).resolve() / "shared"
ADR = "ul. Długa 5, Kraków|5 Long Street, London|Lange Str. 5, Berlin|5 rue Longue, Paris|Calle Larga 5, Madrid|Via Lunga 5, Roma|Rua Longa 5, Lisboa|Langestraat 5, Utrecht|Dlouhá 5, Praha|Dlhá 5, Bratislava|вул. Довга 5, Київ|ул. Длинная 5|Uzun Sok. 5, Ankara|长街 5 号".split("|")
KOD = "adr|adr|adr|adr|dir|ind|mor|adr|adr|adr|адр|адр|adr|dz".split("|")
NAMES = [["pl", "Polski"], ["en", "English"], ["de", "Deutsch"], ["fr", "Français"], ["es", "Español"], ["it", "Italiano"], ["pt", "Português"], ["nl", "Nederlands"], ["cs", "Čeština"], ["sk", "Slovenčina"], ["uk", "Українська"], ["ru", "Русский"], ["tr", "Türkçe"]]
STUB = r"""localStorage.setItem('keys-intro','1');(()=>{const S=window.__S={enabled:false,chosen:false,mic:true,wide:false,langs:[%A%],all:%N%,active:%A%,voiceLangs:[%A%],voice:'system',model:{s:'none',size:672e6,strong:true},short:[],p:{fix:1,size:1,hand:0,both:true,glide:true,suggest:true,caps:true,dots:true,learn:true,clip:true,scam:true,numbers:true,preview:true,hints:true,haptic:true,sound:false}};
const up=()=>window.PakerKeys.state(JSON.parse(JSON.stringify(S)));window.__up=up;window.PakerAndroid={state:()=>JSON.stringify(S),setLang(){},setTheme(){},learned:()=>'[]',openUrl(){},cmd(n,a){if(n==='enable')S.enabled=true;if(n==='choose')S.chosen=true;if(n==='langs')S.langs=a.split(',');if(n==='voice')S.voice=a;if(n==='model')S.model={s:'load',size:672e6,got:231e6,strong:true};if(n==='short')S.short=JSON.parse(a);if(n==='int'||n==='bool'){const[k,v]=a.split(':');S.p[k]=n==='int'?+v:v==='1'}setTimeout(up,0)}}})();"""
async def run(b, lang, s):
    i = LANGS.index(lang); a = lang if lang != "zh" else "en"; o = "en" if a != "en" else "de"
    g = await app(b, lang, APP, STUB.replace("%A%", json.dumps(a)).replace("%N%", json.dumps(NAMES)), w=390, h=780); await g.wait_for_selector(".step"); await calm(g, 500)
    t = lambda n: f"nav [role=tab] >> nth={n}"
    async def tab(n): await g.click(t(n)); await calm(g, 300)
    b1 = ".step .btn >> nth=0"; await s.take(g, "on1", focus=[".step >> nth=0"], tap=[b1], zoom=1.3); await g.click(b1); await calm(g, 300); await s.take(g, "on2", focus=[".step >> nth=1"], tap=[b1], zoom=1.3); await g.click(b1); await calm(g, 300); await s.take(g, "on2b", zoom=1)
    await s.take(g, "lang1", focus=[t(1)], tap=[t(1)], zoom=1.3); await tab(1); await g.select_option("select.s", o); await calm(g, 300); await s.take(g, "lang1b", focus=[".card >> nth=0"], tap=["select.s"], zoom=1.2); await s.take(g, "fix1", focus=[".card >> nth=1"], tap=[".card >> nth=1 >> .seg .btn >> nth=2"], zoom=1.2)
    await s.take(g, "big1", focus=[t(2)], tap=[t(2)], zoom=1.3); await tab(2); x = ".card >> nth=0 >> .seg .btn >> nth=3"; await g.click(x); await calm(g, 300); await s.take(g, "big1b", focus=[".card >> nth=0"], tap=[x], zoom=1.2)
    await s.take(g, "dic1", focus=[t(3)], tap=[t(3)], zoom=1.3); await tab(3); x = ".card >> nth=0 >> .seg .btn >> nth=1"; await g.click(x); await calm(g, 300); await s.take(g, "dic1b", focus=[".card >> nth=0"], tap=[x], zoom=1.2)
    x = ".card >> nth=1 >> .btn.pri"; await g.locator(x).scroll_into_view_if_needed(); await calm(g, 200); await s.take(g, "dic2", focus=[x], tap=[x], zoom=1.2); await g.click(x); await g.wait_for_selector(".dlg"); await calm(g, 200); await s.take(g, "dic2b", focus=[".dlg"], tap=[".dlg .two .btn.pri >> nth=0"], zoom=1.2); await g.keyboard.press("Escape")
    await s.take(g, "abc1", focus=[t(4)], tap=[t(4)], zoom=1.3); await tab(4); await g.fill(".card >> nth=0 >> input", KOD[i]); await g.fill(".card >> nth=0 >> textarea", ADR[i]); await calm(g, 200); x = ".card >> nth=0 >> .row .btn"
    await s.take(g, "abc1b", focus=[".card >> nth=0 >> input", ".card >> nth=0 >> textarea"], zoom=1.2); await s.take(g, "abc2", focus=[x], tap=[x], zoom=1.3); await g.click(x); await g.wait_for_selector(".list li"); await calm(g, 300); await s.take(g, "abc2b", focus=[".list"], zoom=1.2); await g.context.close()
main("keyboard", run)
