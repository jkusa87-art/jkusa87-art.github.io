#!/usr/bin/env python3
"""Ekrany „Notatnik”. Użycie: python3 pomoc/zrodla/ekrany/notepad.py <repozytorium Notepad-by-Paker> [pl,en…]  (najpierw ./sync.sh)
Interfejs jest prawdziwy, przykładowe są tylko notatki, plik tekstowy i rozpoznana mowa."""
import base64, json, pathlib, sys
from aparat import main, app, calm
APP = pathlib.Path(sys.argv[1]).resolve() / "desktop" / "app"
L = "pl en de fr es it pt nl cs sk uk ru tr zh".split()
W = {k: dict(zip(L, v.split("|"))) for k, v in {
 "milk": "mleko|milk|Milch|lait|leche|latte|leite|melk|mléko|mlieko|молоко|молоко|süt|牛奶", "bread": "chleb|bread|Brot|pain|pan|pane|pão|brood|chléb|chlieb|хліб|хлеб|ekmek|面包",
 "butter": "masło|butter|Butter|beurre|mantequilla|burro|manteiga|boter|máslo|maslo|масло|масло|tereyağı|黄油", "apples": "jabłka|apples|Äpfel|pommes|manzanas|mele|maçãs|appels|jablka|jablká|яблука|яблоки|elma|苹果",
 "guest": "Wi-Fi dla gości|Guest Wi-Fi|WLAN für Gäste|Wi-Fi invités|Wi-Fi de invitados|Wi-Fi ospiti|Wi-Fi para visitas|Wifi voor gasten|Wi-Fi pro hosty|Wi-Fi pre hostí|Wi-Fi для гостей|Wi-Fi для гостей|Misafir Wi-Fi|访客 Wi-Fi",
 "pass": "Hasło jest na routerze.|The password is on the router.|Das Passwort steht am Router.|Le mot de passe est sur la box.|La contraseña está en el router.|La password è sul router.|A palavra-passe está no router.|Het wachtwoord staat op de router.|Heslo je na routeru.|Heslo je na routeri.|Пароль на роутері.|Пароль на роутере.|Parola modemin üstünde.|密码在路由器上。",
 "dent": "Dentysta|Dentist|Zahnarzt|Dentiste|Dentista|Dentista|Dentista|Tandarts|Zubař|Zubár|Стоматолог|Стоматолог|Diş hekimi|牙医",
 "bring": "Zabrać zdjęcie zęba.|Bring the X-ray.|Röntgenbild mitnehmen.|Apporter la radio.|Llevar la radiografía.|Portare la radiografia.|Levar a radiografia.|Röntgenfoto meenemen.|Vzít rentgen.|Vziať röntgen.|Взяти знімок зуба.|Взять снимок зуба.|Röntgeni götür.|带上 X 光片。",
 "text": "Kot śpi na fotelu.\nKot lubi mleko.\nRano kot wychodzi do ogrodu.|The cat sleeps on the chair.\nThe cat likes milk.\nIn the morning the cat goes out.|Die Katze schläft im Sessel.\nDie Katze mag Milch.\nMorgens geht die Katze hinaus.|Le chat dort sur le fauteuil.\nLe chat aime le lait.\nLe matin, le chat sort.|El gato duerme en el sillón.\nAl gato le gusta la leche.\nPor la mañana el gato sale.|Il gatto dorme in poltrona.\nIl gatto ama il latte.\nAl mattino il gatto esce.|O gato dorme na poltrona.\nO gato gosta de leite.\nDe manhã o gato sai.|De kat slaapt in de stoel.\nDe kat houdt van melk.\n’s Ochtends gaat de kat naar buiten.|Kočka spí v křesle.\nTa kočka má ráda mléko.\nRáno jde kočka ven.|Mačka spí v kresle.\nTá mačka má rada mlieko.\nRáno ide mačka von.|Кіт спить у кріслі.\nКіт любить молоко.\nВранці кіт виходить.|Кот спит в кресле.\nКот любит молоко.\nУтром кот выходит.|Kedi koltukta uyuyor.\nKedi süt sever.\nSabah kedi dışarı çıkar.|猫在椅子上睡觉。\n猫喜欢牛奶。\n早上猫出门。",
 "cat": "kot|cat|Katze|chat|gato|gatto|gato|kat|kočka|mačka|кіт|кот|kedi|猫", "dog": "pies|dog|Hündin|chien|perro|cane|cão|hond|fenka|sučka|пес|пёс|köpek|狗", "file": "zwierzaki|pets|haustiere|animaux|mascotas|animali|animais|dieren|mazlicci|milacikovia|tvaryny|pitomtsy|hayvanlar|pets",
}.items()}
STUB = r"""localStorage.setItem('paker-notepad-lang','"%L%"');localStorage.setItem('paker-notepad-mode','"notes"');
(()=>{const W=%W%,id=n=>'n'+n,N=[],it=(t,i,d)=>({id:'i'+i,t:t[0].toLocaleUpperCase()+t.slice(1),done:!!d,u:1}),T=Date.now();let fn=()=>{},pins={},ve=()=>{};
const S=()=>({notes:N,pins,sync:{on:false,at:0,err:''}});window.__n=(o)=>{N.push(Object.assign({title:'',body:'',list:false,items:[],color:'blue',top:false,due:0,rep:'',dom:0,c:T-9e5,u:T-9e5},o));fn(S())};
N.push({id:id(1),title:W.guest,body:W.pass,list:false,items:[],color:'green',top:false,due:0,rep:'',dom:0,c:T-9e6,u:T-9e6});
window.paker={notes:{all:async()=>S(),put:async l=>{for(const n of l){const k=N.findIndex(x=>x.id===n.id);if(k<0)N.push(n);else N[k]=n}},pin:async(i,on)=>{pins=Object.assign({},pins,{[i]:on});return pins},onTop(){},show(){},snooze(){},background(){},options:async()=>({startup:true,tray:true}),sync:async()=>({on:false}),onChange(f){fn=f},onOpen(){}},
voice:{engine:true,state:async()=>({ready:true}),begin:async()=>{},append:async()=>{},end:async()=>{},length:async()=>63,url:async()=>'',remove:async()=>{},sweep:async()=>{},save(){},run(){},onEvent(f){ve=f}},
open:async()=>[{name:W.file+'.txt',token:'t',data:btoa(unescape(encodeURIComponent(W.text)))}],write:async()=>true,saveAs:async()=>({name:W.file+'.txt',token:'t'})};
const A=()=>({connect(){},disconnect(){}});navigator.mediaDevices.getUserMedia=async()=>({getTracks:()=>[{stop(){}}]});window.AudioContext=function(){return{state:'running',destination:{},createMediaStreamSource:A,createScriptProcessor:A,resume:async()=>{},close(){}}}})();"""
async def run(b, lang, s):
    w = {k: v[lang] for k, v in W.items()}; cap = lambda t: t[0].upper() + t[1:]
    g = await app(b, lang, APP, STUB.replace("%W%", json.dumps(w))); await g.wait_for_selector(".ncard"); await calm(g, 700)
    NEW, LIST = ".nbar > .btn >> nth=1", ".nbar > .btn >> nth=2"; X = ".nmodal .nh .ib"
    await s.take(g, "not1", focus=[NEW], tap=[NEW], zoom=1.7); await g.click(NEW); await g.fill(".ntitle", w["dent"]); await g.fill(".narea", w["bring"]); await calm(g); await s.take(g, "not1b", focus=[".nbox"], tap=[".ncol >> nth=2"], zoom=1.5)
    await g.click(".ncol >> nth=2"); await calm(g); r = ".nrem .btn"; n = await g.locator(r).count(); await s.take(g, "rem1", focus=[".nrem"], tap=[f"{r} >> nth={n-1}"], zoom=1.6); await g.click(f"{r} >> nth={n-1}"); await calm(g); await s.take(g, "rem2", focus=[".nrem"], tap=[".nrem select"], zoom=1.6)
    await g.click(X); await calm(g); await s.take(g, "not2", focus=[".ncard >> nth=0"], tap=[".ncard >> nth=0"], zoom=1.7)
    await s.take(g, "lst1", focus=[LIST], tap=[LIST], zoom=1.7); await g.click(LIST); await g.fill(".ntitle", await g.evaluate("()=>PakerI18n.translator(document.documentElement.lang)('Lista zakupów')"))
    for k in ("milk", "bread", "butter", "apples"): await g.fill(".nadd", cap(w[k])); await g.press(".nadd", "Enter")
    await calm(g); await s.take(g, "lst1b", focus=[".nbox .nlist"], tap=[".nadd"], zoom=1.6); await g.click(X); await calm(g)
    c = ".ncard:has(.nitem)"; await s.take(g, "lst2", focus=[c], tap=[c + " .nitem input >> nth=0"], zoom=1.7); await g.click(c + " .nitem input >> nth=0"); await calm(g); await s.take(g, "lst2b", focus=[c], zoom=1.7)
    await g.hover(c); P = c + " .nact .ib >> nth=1"; await s.take(g, "pin1", focus=[c], tap=[P], zoom=1.8); await g.click(P); await calm(g); await s.take(g, "pin1b", focus=[c], zoom=1.7)
    await s.take(g, "say1", focus=[".vsay"], tap=[".vsay"], zoom=1.7); await g.click(".vsay")
    if lang in ("tr", "zh"): await calm(g); await g.click(".vtabs .chip >> nth=1")  # rozpoznawanie mowy nie zna tych języków, zostaje dyktafon
    else: await g.wait_for_selector(".vmic.on")
    await calm(g); await s.take(g, "say1b", focus=[".vbox"], tap=[".vmic"], zoom=1.5)
    await g.click(X); await calm(g); await g.click(".vsay"); await calm(g); await g.click(".vtabs .chip >> nth=2"); await calm(g); await s.take(g, "say2", focus=[".vbox"], tap=[".vtabs .chip >> nth=2", ".vmic"], zoom=1.5); await g.click(X); await calm(g)
    await s.take(g, "txt1", focus=["#mText"], tap=["#mText"], zoom=1.7); await g.click("#mText"); await calm(g); await s.take(g, "txt1b", focus=["#bOpen"], tap=["#bOpen"], zoom=1.7); await g.click("#bOpen"); await g.wait_for_function("()=>document.querySelector('#ed').value.length>10"); await calm(g)
    await s.take(g, "txt2", focus=["#bFind"], tap=["#bFind"], zoom=1.7); await g.click("#bFind"); await g.fill("#fQ", w["cat"]); await g.fill("#fR", w["dog"]); await calm(g); await s.take(g, "txt2b", focus=["#find"], tap=["#fRepAll"], zoom=1.4); await g.click("#fRepAll"); await calm(g); await s.take(g, "txt2c", focus=["#fQ"], zoom=1.7)
    await s.take(g, "txt3", focus=["#bSave", "#bSaveAs"], tap=["#bSave"], zoom=1.7); await g.context.close()
main("notepad", run)
