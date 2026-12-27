#!/usr/bin/env python3
"""Ekrany „Bezpieczna Poczta”. Użycie: python3 pomoc/zrodla/ekrany/mail.py <repozytorium Mail-by-Paker> [pl,en…]
Interfejs jest prawdziwy, przykładowe są tylko konta i wiadomości."""
import json, pathlib, sys
from aparat import main, app, calm, LANGS
D = pathlib.Path(sys.argv[1]).resolve() / "desktop"
W = {k: v.split("|") for k, v in {
 "parcel": "Dopłata do paczki 1,99|Parcel surcharge 1.99|Paketzuschlag 1,99|Supplément colis 1,99|Recargo del paquete 1,99|Supplemento pacco 1,99|Taxa da encomenda 1,99|Toeslag pakket 1,99|Doplatek za balík 1,99|Doplatok za balík 1,99|Доплата за посилку 1,99|Доплата за посылку 1,99|Paket ek ücreti 1,99|包裹补款 1.99",
 "trip": "Zdjęcia z wycieczki|Photos from the trip|Fotos vom Ausflug|Photos de l’excursion|Fotos de la excursión|Foto della gita|Fotos do passeio|Foto’s van het uitstapje|Fotky z výletu|Fotky z výletu|Фото з поїздки|Фото из поездки|Gezi fotoğrafları|旅行照片",
 "meet": "Spotkanie w piątek|Meeting on Friday|Treffen am Freitag|Réunion vendredi|Reunión el viernes|Riunione venerdì|Reunião na sexta|Afspraak vrijdag|Schůzka v pátek|Stretnutie v piatok|Зустріч у п’ятницю|Встреча в пятницу|Cuma günü toplantı|周五会面",
 "sale": "Rabaty tylko dziś|Discounts today only|Rabatte nur heute|Remises aujourd’hui|Descuentos solo hoy|Sconti solo oggi|Descontos só hoje|Korting alleen vandaag|Slevy jen dnes|Zľavy len dnes|Знижки лише сьогодні|Скидки только сегодня|Bugüne özel indirim|仅限今日折扣",
 "post": "Kurier|Courier|Kurier|Coursier|Mensajería|Corriere|Transportadora|Koerier|Kurýr|Kuriér|Кур’єр|Курьер|Kurye|快递",
 "shop": "Sklep|Shop|Shop|Boutique|Tienda|Negozio|Loja|Winkel|Obchod|Obchod|Магазин|Магазин|Mağaza|商店"}.items()}
assert all(len(v) == 14 for v in W.values())
STUB = r"""(()=>{const W=%W%,ME='anna@mail.example';let on=()=>{};const bar=(w,h=13)=>`<div style="width:${w};height:${h}px;border-radius:6px;background:#e1e6ee;margin:0 0 13px"></div>`,B='data:text/html,'+encodeURIComponent('<body style="margin:22px">'+bar('94%')+bar('88%')+bar('97%')+bar('42%')+bar('38%',38)+bar('90%')+bar('55%')+'</body>');
const t=(d,h)=>Date.UTC(2026,11,d,h,20),A=(name,address)=>({name,address}),M=(id,from,subject,date,o={})=>({key:'a|INBOX|'+id,from,replyTo:from,to:[A('',ME)],cc:[],me:ME,subject,date,seen:true,star:false,clip:false,level:0,spam:false,why:[],files:[],text:'',url:B,remote:false,images:false,messageId:'',references:'',use:'inbox',...o});
const L=[M(1,A(W.post,'info@paczka-doplata.example'),W.parcel,t(27,9),{level:2,seen:false,why:[['brand',W.post],['link','paczka-doplata.example'],['urgent','']]}),M(2,A('Marek','marek@mail.example'),W.trip,t(26,18),{clip:true,seen:false,files:[{i:0,name:'IMG_2041.jpg',size:2400000}]}),M(3,A('Ola','ola@work.example'),W.meet,t(26,11)),M(4,A(W.shop,'news@shop.example'),W.sale,t(25,8),{remote:true})];
const F=['inbox','drafts','sent','junk','trash'].map(u=>({path:u,use:u,name:u})),acc=(id,email)=>({id,email,name:'Anna',state:'ok',folders:F,unread:id==='a'?2:0});
window.__L=L;window.__st=(o)=>on('state',{accounts:[acc('a',ME)],unread:2,sus:1,view:{list:L,more:false},...o});
window.app={on(f){on=f},call:async(c,...a)=>{if(c==='hello')return{cfg:{notify:true,spam:true,images:false},keep:true};if(c==='open')return L.find(m=>m.key===a[0]);if(c==='lookup')return{note:'gmail',imap:{host:'imap.gmail.com',port:993},smtp:{host:'smtp.gmail.com',port:465}};if(c==='view'){setTimeout(()=>window.__st({view:{list:a[0]==='sus'?L.slice(0,1):L,more:false}}),0)}if(c==='pick')return[{id:'1',name:'IMG_2041.jpg',size:2400000}];if(c==='images')return B;return null}};window.paker={openUrl(){}}})();"""
def edit(n, d): return (D / "lib/oszustwa.js").read_bytes() if n.endswith("oszustwa.js") else d
async def run(b, lang, s):
    i = LANGS.index(lang); w = {k: v[i] for k, v in W.items()}
    g = await app(b, lang, D, STUB.replace("%W%", json.dumps(w)), page="ui/index.html")
    await g.wait_for_selector("#read .hero .btn"); await calm(g, 500)
    await s.take(g, "add1", focus=["#read .hero"], tap=["#read .hero .btn"], zoom=1.4); await g.click("#read .hero .btn"); I = "#read .form > label input"
    await g.fill(f"{I} >> nth=0", "anna@mail.example"); await g.fill(f"{I} >> nth=1", "xxxxxxxxxx"); await calm(g); await g.evaluate("()=>document.querySelector('#read .tip').hidden=true"); ok = "#read .form .btns .main"; await s.take(g, "add1b", focus=["#read .form"], tap=[ok], zoom=1.4)
    await g.fill(f"{I} >> nth=0", "anna@gmail.com"); await calm(g, 300); await s.take(g, "add2", focus=["#read .form h1", "#read .tip"], zoom=1.6)
    await g.click("#read .rt .ic"); await g.evaluate("()=>window.__st()"); await calm(g, 300)
    sus = "#side .fo >> nth=1"; await s.take(g, "sus1", focus=["#side .fo >> nth=0", sus], tap=[sus], zoom=1.7); await g.click(sus); await calm(g, 300); await s.take(g, "sus1b", focus=["#list .it"], tap=["#list .it"], zoom=1.6)
    await g.click("#list .it"); await g.wait_for_selector("#read .al"); await calm(g, 400); await s.take(g, "sus2", focus=["#read .al"], zoom=1.6); await s.take(g, "sus3", focus=["#read .al .btn"], tap=["#read .al .btn"], zoom=1.7)
    await g.click("#side .fo >> nth=0"); await calm(g, 300); await g.click("#list .it >> nth=3"); await g.wait_for_selector("#read .note"); await calm(g, 400)
    junk = "#read .rt .ic >> nth=-2"; await s.take(g, "spam1", focus=[junk, "#read .rt .ic >> nth=-1"], tap=[junk], zoom=1.7); await s.take(g, "img1", focus=["#read .note"], tap=["#read .note .btn"], zoom=1.6); await g.click("#read .note .btn"); await calm(g, 300); await s.take(g, "img1b", focus=["#read .rh"], zoom=1.4)
    pen = "#side .btn.main"; await s.take(g, "new1", focus=[pen], tap=[pen], zoom=1.7); await g.click(pen); f = "#read .form > label:not([hidden]) input"
    await g.fill(f"{f} >> nth=0", "marek@mail.example"); await g.fill(f"{f} >> nth=-1", w["trip"]); await calm(g); await s.take(g, "new1b", focus=["#read .form"], zoom=1.3)
    cl = "#read .rt .btn >> nth=1"; await s.take(g, "new2", focus=["#read .rt .btn >> nth=0", cl], tap=[cl], zoom=1.7); await g.click(cl); await calm(g, 300); await s.take(g, "new2b", focus=["#read .rt .btn >> nth=0", "#read .form .at"], tap=["#read .rt .btn >> nth=0"], zoom=1.5); await g.context.close()
main("mail", run)
