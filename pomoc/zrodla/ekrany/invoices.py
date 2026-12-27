#!/usr/bin/env python3
"""Ekrany „Faktury”. Użycie: python3 pomoc/zrodla/ekrany/invoices.py <repozytorium Invoices-by-Paker> pl
Interfejs jest prawdziwy i po polsku. Dane przykładowe: invoices.json (robi je invoices-dane.js silnikiem programu)."""
import json, pathlib, sys
from aparat import main, app, calm
R = pathlib.Path(sys.argv[1]).resolve(); A = R / "app"
X = json.loads((pathlib.Path(__file__).parent / "invoices.json").read_text("utf-8")); V = json.loads((R / "package.json").read_text("utf-8"))["version"]
STUB = r"""(()=>{const X=%X%,c=x=>JSON.parse(JSON.stringify(x));window.etap='bez';
const W={wersja:()=>'%V%',stan:()=>window.etap==='cert'?{...c(X.bez),certyfikaty:c(X.S.certyfikaty)}:window.etap==='przed'?{...c(X.przed),koszty:[]}:c(X[window.etap==='S'?'S':'bez']),nowa:()=>c(X.nowa),nowaKorekta:()=>c(X.korekta),html:i=>X.html[i],raport:()=>c(X.raport),szkic:()=>X.f3,certyfikatTestowy:()=>{window.etap='cert'},sprawdzPolaczenie:()=>'Połączenie z testowym KSeF działa.',wystaw:()=>{window.etap='S';return{stan:'przyjeta'}},pobierzKoszty:()=>{if(!window.etapK)return 0;window.etap='S';return 3},wplata:()=>{const f=X.S.faktury.find(q=>q.id===X.f3);f.platnosci=[{kwota:f.kwoty.brutto,data:X.S.dzis}]}};
window.paker={wolaj:async(n,...a)=>({ok:W[n]?W[n](...a):null})};window.pakerFolder=async()=>null})();"""
async def run(b, lang, s):
    lib = (R / "lib/rachunek.js").read_bytes()
    g = await app(b, lang, A, STUB.replace("%X%", json.dumps(X)).replace("%V%", V), h=760, net=None, edit=lambda n, d: d.replace(b'<script src="rachunek.js"></script>', b"<script>" + lib + b"</script>") if n == "index.html" else d)
    nav = lambda k: f"nav [data-w={k}]"; go = lambda e: g.evaluate("e=>{window.etap=e}", e)
    async def show(k):
        await g.click(nav(k)); await calm(g, 400)
    async def mid(q): await g.locator(q).first.evaluate("e=>e.scrollIntoView({block:'center',behavior:'instant'})"); await calm(g, 150)
    await g.wait_for_selector("#nowa"); await g.add_style_tag(content="#info{display:none!important}"); await calm(g, 500); await show("ustawienia"); B = "#firma button.gl"; await mid("#firma .siatka"); await s.take(g, "set1", focus=["#firma", nav("ustawienia")], tap=[nav("ustawienia"), B], zoom=1.1)
    await mid("#ct"); await s.take(g, "set2", focus=[".karta:has(#ct)"], tap=["#ct"], zoom=1.6); await g.click("#ct"); await calm(g, 500); await mid("#pol"); await s.take(g, "set3", focus=[".karta:has(#pol)"], tap=["#pol"], zoom=1.6)
    await go("przed"); await show("faktury"); await s.take(g, "new1", focus=[".gora", "#lista"], tap=["#nowa"], zoom=1.2); await g.click("#nowa"); await g.wait_for_selector("#wybk"); await calm(g, 300); K = ".karta:has(#nab)"
    await s.take(g, "new2", focus=[K], tap=["#wybk", "#gus"], zoom=1.3); k = await g.locator("#wybk option").nth(2).get_attribute("value"); await g.select_option("#wybk", k); await g.fill("#poz [data-k=nazwa]", "Naprawa laptopa"); await g.fill("#poz [data-k=ilosc]", "2"); await calm(g, 200); await mid("#poz"); await s.take(g, "new3", focus=[".karta:has(#poz)"], zoom=1.3)
    await g.evaluate("()=>{document.getElementById('tresc').scrollTop=0;scrollTo(0,0)}"); await calm(g, 150); await s.take(g, "new4", focus=[".gora >> nth=0"], tap=["#wystaw"], zoom=1.5); await g.click("#wystaw"); await g.wait_for_selector("#tak"); await calm(g, 200); await s.take(g, "new5", focus=["#okno"], tap=["#tak"], zoom=1.6)
    await g.click("#tak"); await g.wait_for_selector("[data-a=korekta]"); await calm(g, 700); await s.take(g, "new6", focus=["#tresc"], zoom=1.1)
    await show("faktury"); T = "#lista tbody tr >> nth=0"; await s.take(g, "pay1", focus=["#lista"], tap=[T], zoom=1.3); await g.click(T); await g.wait_for_selector("[data-a=pdf]"); await calm(g, 700); await s.take(g, "pay2", focus=[".akcje"], tap=["[data-a=pdf]", "[data-a=drukuj]"], zoom=1.6)
    await mid("[data-a=wplata]"); await s.take(g, "pay3", focus=[".karta:has([data-a=wplata])"], tap=["[data-a=wplata]"], zoom=1.6); await g.click("[data-a=wplata]"); await g.wait_for_selector("#kw"); await calm(g, 200); await s.take(g, "pay4", focus=["#okno"], tap=["#okno .gl"], zoom=1.6); await g.click("#okno .gl"); await calm(g, 500); await show("faktury"); await s.take(g, "pay5", focus=["#lista"], zoom=1.3)
    await g.click(T); await g.wait_for_selector("[data-a=korekta]"); await calm(g, 700); await s.take(g, "kor1", focus=[".akcje"], tap=["[data-a=korekta]"], zoom=1.6); await g.click("[data-a=korekta]"); await g.wait_for_selector("#prz"); await g.fill("#prz", "Błędna cena"); await calm(g, 200); await s.take(g, "kor2", focus=[".karta:has(#prz)", ".karta:has(#poz)"], zoom=1.2)
    await go("przed"); await g.click(nav("koszty")); await g.click("#tak"); await g.wait_for_selector("#pob"); await calm(g, 400); await s.take(g, "cost1", focus=[".gora", nav("koszty")], tap=["#pob"], zoom=1.2); await g.evaluate("()=>{window.etapK=1}"); await g.click("#pob"); await g.wait_for_selector("tr[data-id]"); await calm(g, 500); await s.take(g, "cost2", focus=["#tresc .przew"], zoom=1.2)
    await show("raport"); await s.take(g, "rep1", focus=["#tresc"], tap=["#mies", "#eks"], zoom=1.1); await g.context.close()
main("invoices", run)
# program jest tylko po polsku, więc wszystkie języki mają ten sam komplet ekranów (git zapisuje go raz)
if "pl" in sys.argv[2:]:
    import shutil
    from aparat import LANGS, OUT
    for l in LANGS[1:]: shutil.rmtree(OUT / "invoices" / l, ignore_errors=True); shutil.copytree(OUT / "invoices/pl", OUT / "invoices" / l)
