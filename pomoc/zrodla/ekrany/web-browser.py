#!/usr/bin/env python3
"""Ekrany „Safe Browser”. Użycie: python3 pomoc/zrodla/ekrany/web-browser.py <repozytorium Web-Browser-by-Paker> [pl,en…]
Interfejs jest prawdziwy, przykładowe są tylko strony, zakładki, hasła i lista zakupów (nikt ich nie używa).
W panelu bocznym działa prawdziwy Notatnik z pakersoft.com, z folderu Notepad-by-Paker obok repozytorium (najpierw tam ./sync.sh) albo z internetu (curl)."""
import asyncio, functools, json, pathlib, subprocess, sys
from aparat import main, LANGS
APP = pathlib.Path(sys.argv[1]).resolve() / "desktop" / "ui"
TYPES = {".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".webp": "image/webp"}
W = {k: v.split("|") for k, v in {
 "news": "Wiadomości|News|Nachrichten|Actualités|Noticias|Notizie|Notícias|Nieuws|Zprávy|Správy|Новини|Новости|Haberler|新闻",
 "shop": "Sklep|Shop|Shop|Boutique|Tienda|Negozio|Loja|Winkel|Obchod|Obchod|Магазин|Магазин|Mağaza|商店",
 "mail": "Poczta|Mail|E-Mail|Courriel|Correo|Posta|E-mail|E-mail|Pošta|Pošta|Пошта|Почта|E-posta|邮箱",
 "milk": "Mleko|Milk|Milch|Lait|Leche|Latte|Leite|Melk|Mléko|Mlieko|Молоко|Молоко|Süt|牛奶", "bread": "Chleb|Bread|Brot|Pain|Pan|Pane|Pão|Brood|Chléb|Chlieb|Хліб|Хлеб|Ekmek|面包",
 "butter": "Masło|Butter|Butter|Beurre|Mantequilla|Burro|Manteiga|Boter|Máslo|Maslo|Масло|Масло|Tereyağı|黄油", "apples": "Jabłka|Apples|Äpfel|Pommes|Manzanas|Mele|Maçãs|Appels|Jablka|Jablká|Яблука|Яблоки|Elma|苹果",
 "forum": "Forum|Forum|Forum|Forum|Foro|Forum|Fórum|Forum|Fórum|Fórum|Форум|Форум|Forum|论坛"}.items()}
assert all(len(v) == 14 for v in W.values())

SITE = "https://pakersoft.com/"
@functools.lru_cache(None)
def net(u):
    p = u[len(SITE):].split("?")[0]; f = APP.parents[2] / (p.replace("Notepad-by-Paker", "Notepad-by-Paker/web", 1) + ("index.html" if p.endswith("/") else ""))
    if p.startswith("Notepad-by-Paker") and f.is_file(): return dict(status=200, body=f.read_bytes(), content_type=TYPES.get(f.suffix, "text/plain"))
    x = subprocess.run(["curl", "-sL", "--max-time", "60", "-w", "%{stderr}%{http_code} %{content_type}", u], capture_output=True); c, _, t = x.stderr.decode().partition(" ")
    return dict(status=int(c or 0) or 502, body=x.stdout, content_type=t or "text/plain")
STUB = r"""(()=>{localStorage.setItem('paker-lang','%L%');localStorage.setItem('paker-theme','light');localStorage.setItem('paker-notepad-lang','"%L%"');localStorage.setItem('paker-notepad-mode','"notes"');if(location.host!=='app')return;
const W=%W%,U=(h)=>'https://'+h+'.example/',S=window.__s={locked:true,marks:['shop','mail','forum']};let on=()=>{};
const cfg={engine:'google',adblock:true,consent:'reject',restore:true,off:[],perms:[],lists:Date.UTC(2026,11,27),guard:true,social:true,socialAds:true,socialBar:false,marksBar:true,sleep:'auto',fbBox:true,cookies3:true,dns:'quad9',passwords:true,vault:false,family:false,familyAllow:[]};
const list=[['1','news','anna'],['2','shop','anna@mail.example'],['3','mail','anna@mail.example'],['4','forum','ania88']].map(([id,k,user])=>({id,user,url:U(k),site:k+'.example',title:W[k],icon:''}));
const tab=(o)=>({id:1,url:'',title:'',icon:'',page:'',error:null,loading:false,audible:false,muted:false,blocked:0,back:true,forward:false,zoom:100,off:false,danger:false,priv:false,marked:false,login:false,...o});
const mi=(k)=>({url:U(k),title:W[k],icon:''});
S.state=(o)=>{document.querySelector('#__web')?.remove();const t=tab(o);t.marked=S.marks.some((k)=>U(k)===t.url);if(!t.page&&!t.error){const d=document.createElement('div');d.id='__web';d.style.cssText='position:absolute;inset:0;background:#fff;color:#223;padding:34px 60px;font:15px sans-serif;overflow:hidden';const bar=(w,h=12,c='#e4e8ee')=>`<div style="width:${w};height:${h}px;border-radius:6px;background:${c};margin:0 0 14px"></div>`;d.innerHTML=`<h1 style="margin:0 0 24px;font-size:30px">${t.title}</h1><div style="display:flex;gap:40px"><div style="flex:1.7">${bar('100%',190,'#cfe0f2')+bar('96%')+bar('90%')+bar('98%')+bar('60%')}</div><div style="flex:1">${bar('100%',110,'#dcebdc')+bar('88%')+bar('70%')+bar('100%',110,'#f2e3cf')+bar('80%')}</div></div>`;document.getElementById('view').append(d)}
on('state',{side:S.side||null,tabs:[t],active:1,full:false,blocked:2418,adblock:true,canReopen:false})};S.emit=(n,d)=>on(n,d);
window.app={on:(f)=>{on=f},call:async(c,...a)=>{if(c==='hello'){setTimeout(()=>S.state({page:'home'}),0);return{engines:{google:'Google',duckduckgo:'DuckDuckGo',bing:'Bing'},cfg,downloads:[],update:''}}
if(c==='bookmarks')return S.marks.map((k,i)=>({...mi(k),i,f:'',b:true,d:[]}));if(c==='home')return{marks:S.marks.map(mi),pins:['news','shop','mail','forum'].map(mi),wall:'',top:[],blocked:2418};if(c==='pwAll')return S.locked?{locked:true,exists:false}:{list};if(c==='pwCheck')return{marks:{'2':['leaked'],'4':['weak']}};if(c==='keys')return{list:[{id:'2',user:'anna@mail.example',site:'shop.example',near:false}],pass:true};if(['cfg','site','guard','family','vault'].includes(c))return cfg;return null}};
window.paker={openUrl(){}}})();"""
async def run(b, lang, s):
    i = LANGS.index(lang); w = {k: v[i] for k, v in W.items()}; H = lambda k: f"https://{k}.example/"
    cx = await b.new_context(viewport=dict(width=1100, height=720), device_scale_factor=1.5, locale=lang, timezone_id="Europe/Warsaw", color_scheme="light", bypass_csp=True)
    async def serve(r):
        u = r.request.url.split("#")[0]
        if u.startswith(SITE) and r.request.method == "GET" and "/sw.js" not in u: return await r.fulfill(**await asyncio.to_thread(net, u))
        if not u.startswith("https://app/"): return await r.abort()
        f = APP / (u[12:].split("?")[0] or "index.html")
        await (r.fulfill(body=f.read_bytes(), content_type=TYPES.get(f.suffix, "text/plain")) if f.is_file() else r.fulfill(status=404, body=""))
    await cx.route("**/*", serve); await cx.add_init_script(STUB.replace("%L%", lang).replace("%W%", json.dumps(w)))
    g = await cx.new_page(); await g.goto("https://app/"); await g.wait_for_selector("#marks .mk"); await g.wait_for_selector(".pin"); await g.wait_for_timeout(500)
    async def st(**o): await g.evaluate("(o)=>{window.__s.state(o)}", o); await g.wait_for_timeout(120)
    calm = lambda: g.evaluate("()=>{document.activeElement&&document.activeElement.blur();document.getElementById('toast').hidden=true}")
    async def settings():
        await g.click("#paker-settings"); await g.locator("#paker-set .ps-t").nth(1).click(); await g.wait_for_timeout(150); await calm()
    close = lambda: g.click("#paker-set .ps-x")
    sw = lambda t: g.evaluate("(t)=>{const x=[...document.querySelectorAll('#paker-set .set>label,#paker-set .set .btn')].find(e=>e.textContent.includes(T(t)));x.id='x'+(window.__n=(window.__n||0)+1);x.scrollIntoView({block:'center'});return '#'+x.id}", t)
    item = lambda t: g.evaluate("(t)=>{const x=[...document.querySelectorAll('#pop .mi')].find(e=>e.children[1].textContent===T(t));x.id='x'+(window.__n=(window.__n||0)+1);return '#'+x.id}", t)
    news = dict(url=H("news"), title=w["news"], blocked=14)
    await st(**news); await s.take(g, "ads1", focus=["#addr"], tap=["#shield"], zoom=1.6); await g.click("#shield"); await calm(); await s.take(g, "ads1b", focus=["#pop"], tap=["#pop label.sw"], zoom=1.7); await g.keyboard.press("Escape")
    await st(page="home"); await s.take(g, "ads2", focus=["#paker-settings", "#dl"], tap=["#paker-settings"], zoom=1.6); await settings(); x = await sw("Okienka o plikach cookie"); await s.take(g, "ads2b", focus=[x], tap=[x], zoom=1.8); await close()
    await st(url="https://bank-logowanie.example/", title="bank-logowanie.example", danger=True, error=dict(kind="danger", why="list", name="", code="", url="https://bank-logowanie.example/")); await s.take(g, "scam1", focus=[".er"], tap=[".er .btn.main"], zoom=1.6)
    await st(page="home"); await settings(); x = await sw("Ochrona przed oszustwami"); await s.take(g, "scam2", focus=[x], tap=[x], zoom=1.8); await close()
    await g.click("#menu"); await calm(); x = await item("Hasła"); await s.take(g, "pass1", focus=["#menu", x], tap=[x], zoom=1.7); await g.keyboard.press("Escape"); await st(page="passwords"); await g.wait_for_selector(".lock"); await s.take(g, "pass1b", focus=[".lock"], tap=[".lock .btn.main"], zoom=1.7)
    await g.evaluate("()=>{window.__s.locked=false;window.__s.emit('passwords')}"); await g.wait_for_selector("#page .row"); await calm(); await s.take(g, "pass2", focus=["#page .lh"], tap=["#page .lh .btn >> nth=0", "#page .lh .btn >> nth=2"], zoom=1.5); await s.take(g, "pass3", focus=["#page .lh"], tap=["#page .lh .btn >> nth=1"], zoom=1.5); await g.locator("#page .lh .btn").nth(1).click(); await g.wait_for_selector(".row .tag"); await g.wait_for_timeout(100); await calm(); await s.take(g, "pass3b", focus=["#page .row >> nth=0", "#page .row >> nth=3"], zoom=1.5)
    await st(url=H("shop"), title=w["shop"], blocked=3, login=True); await s.take(g, "pass4", focus=["#addr"], tap=["#key"], zoom=1.6); await g.click("#key"); await g.wait_for_selector("#pop .mi"); await calm(); await s.take(g, "pass4b", focus=["#pop"], tap=["#pop .mi >> nth=0"], zoom=1.7); await g.keyboard.press("Escape")
    await st(page="home"); await g.click("#menu"); await calm(); x = await item("Okno prywatne"); await s.take(g, "priv1", focus=["#menu", x], tap=[x], zoom=1.7); await g.keyboard.press("Escape")
    await settings(); x = await sw("Tryb rodzinny (hasło rodzica)"); await s.take(g, "fam1", focus=[x], tap=[x], zoom=1.8); await close()
    await g.evaluate("()=>{window.__s.emit('ask',{id:1,text:T('Ustal hasło rodzica. Tryb rodzinny blokuje pornografię, drastyczne nagrania i hazard, włącza bezpieczne wyszukiwanie i ograniczony YouTube oraz wyłącza okna prywatne i pobieranie programów. Żaden filtr nie zatrzyma wszystkiego.'),secret:true,twice:true,min:4,yes:T('OK'),no:T('Anuluj')})}"); await g.wait_for_selector("#ask form"); await calm(); await s.take(g, "fam1b", focus=["#ask form"], tap=["#ask input >> nth=0"], zoom=1.7); await g.keyboard.press("Escape")
    await st(url="https://casino.example/", title="casino.example", danger=True, error=dict(kind="danger", why="family", name="", code="", url="https://casino.example/")); await s.take(g, "fam2", focus=[".er"], tap=[".er .btn >> nth=0"], zoom=1.6)
    await st(page="home"); await settings(); x = await sw("Ustaw jako domyślną przeglądarkę"); await s.take(g, "def1", focus=[x], tap=[x], zoom=1.8); await close()
    await st(**news); await s.take(g, "def2", focus=["#addr"], tap=["#star"], zoom=1.6); await g.evaluate("()=>{window.__s.marks.push('news');window.__s.emit('lists')}"); await g.wait_for_function("()=>document.querySelectorAll('#marks .mr .mk').length===4"); await st(**news); await s.take(g, "def2b", focus=["#addr", "#marks .mr .mk >> nth=0", "#marks .mr .mk >> nth=3"], tap=["#marks .mr .mk >> nth=3"], zoom=1.6)
    # programy Paker: siatka, menu kafelka i panel boczny
    await st(**news); await s.take(g, "apps1", focus=["#apps", "#shield"], tap=["#apps"], zoom=1.7); await g.click("#apps"); await g.wait_for_selector("#pop .at"); await calm(); await g.wait_for_timeout(500); await s.take(g, "apps1b", focus=["#pop"], tap=["#pop .at >> nth=1"], zoom=1.4)
    await g.hover("#pop .aw >> nth=1"); await s.take(g, "apps2", focus=["#pop .aw >> nth=0", "#pop .aw >> nth=7"], tap=["#pop .aw >> nth=1 >> .am"], zoom=1.9); await g.mouse.move(300, 500); await g.keyboard.press("Escape")
    await st(**news); await s.take(g, "side1", focus=["#panel", "#shield"], tap=["#panel"], zoom=1.7)
    await g.evaluate("()=>{const a=Programy.list().find(x=>x.id==='notepad');window.__s.side={id:a.id,url:a.url,name:a.name,icon:a.img,error:''}}"); await st(**news); await g.wait_for_selector("#sname img")
    await g.evaluate("()=>{const f=document.createElement('iframe');f.src=window.__s.side.url;f.style.cssText='position:absolute;inset:0;width:100%;height:100%;border:0';document.getElementById('sview').append(f)}")
    n = g.frame_locator("#sview iframe"); await n.locator(".nbar > .btn").nth(2).wait_for(timeout=90000); await n.locator(".nbar > .btn").nth(2).click()
    await n.locator(".ntitle").fill(await n.locator("body").evaluate("()=>PakerI18n.translator(document.documentElement.lang)('Lista zakupów')"))
    for k in ("milk", "bread", "butter", "apples"): await n.locator(".nadd").fill(w[k]); await n.locator(".nadd").press("Enter")
    await n.locator(".nmodal .nh .ib").first.click(); await n.locator(".ncard .nitem input").first.click(); await g.wait_for_timeout(700); await calm(); await g.mouse.move(300, 500)
    await s.take(g, "side1b", focus=["#side"], tap=["#panel"], zoom=1.3); await s.take(g, "side2", focus=["#shead"], tap=["#sname"], zoom=1.9); await g.click("#sname"); await g.wait_for_selector("#pop .at"); await calm(); await g.wait_for_timeout(500); await s.take(g, "side2b", focus=["#pop"], tap=["#pop .at >> nth=2"], zoom=1.4); await g.keyboard.press("Escape")
    await g.close(); g = await cx.new_page(); await g.goto("https://app/?private=1"); await g.wait_for_selector(".pm"); await g.wait_for_timeout(400); await s.take(g, "priv1b", focus=[".home .logo", ".home h1"], zoom=1.6); await cx.close()
main("web-browser", run)
