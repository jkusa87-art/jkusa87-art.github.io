#!/usr/bin/env python3
"""Ekrany „Książki”. Użycie: python3 pomoc/zrodla/ekrany/books.py <repozytorium Books-by-Paker> [pl,en…]  (najpierw ./sync.sh)
Interfejs jest prawdziwy; książki są wymyślone, a audiobook to cisza."""
import html, io, pathlib, sys, zipfile
from aparat import main, app, calm
APP = pathlib.Path(sys.argv[1]).resolve() / "desktop" / "app"
L = "pl en de fr es it pt nl cs sk uk ru tr zh".split()
W = {k: dict(zip(L, v.split("|"))) for k, v in {
 "t1": "Mała latarnia|The Little Lighthouse|Der kleine Leuchtturm|Le petit phare|El pequeño faro|Il piccolo faro|O pequeno farol|De kleine vuurtoren|Malý maják|Malý maják|Маленький маяк|Маленький маяк|Küçük Deniz Feneri|小灯塔",
 "t2": "Morze i wiatr|Sea and Wind|Meer und Wind|La mer et le vent|Mar y viento|Mare e vento|Mar e vento|Zee en wind|Moře a vítr|More a vietor|Море і вітер|Море и ветер|Deniz ve Rüzgâr|海与风",
 "t3": "Kuchnia babci|Grandma’s Kitchen|Omas Küche|La cuisine de mamie|La cocina de la abuela|La cucina della nonna|A cozinha da avó|Oma’s keuken|Babiččina kuchyně|Babičkina kuchyňa|Бабусина кухня|Бабушкина кухня|Ninemin Mutfağı|奶奶的厨房",
 "t4": "Spokojna noc|A Quiet Night|Eine ruhige Nacht|Une nuit calme|Una noche tranquila|Una notte tranquilla|Uma noite calma|Een rustige nacht|Klidná noc|Pokojná noc|Спокійна ніч|Спокойная ночь|Sakin Bir Gece|宁静的夜晚",
 "c": "Światło|The Light|Das Licht|La lumière|La luz|La luce|A luz|Het licht|Světlo|Svetlo|Світло|Свет|Işık|灯光;Burza|The Storm|Der Sturm|La tempête|La tormenta|La tempesta|A tempestade|De storm|Bouře|Búrka|Буря|Буря|Fırtına|暴风雨;Poranek|The Morning|Der Morgen|Le matin|La mañana|Il mattino|A manhã|De ochtend|Ráno|Ráno|Ранок|Утро|Sabah|清晨",
}.items() if k != "c"}
CH = [dict(zip(L, x.split("|"))) for x in "Światło|The Light|Das Licht|La lumière|La luz|La luce|A luz|Het licht|Světlo|Svetlo|Світло|Свет|Işık|灯光;Burza|The Storm|Der Sturm|La tempête|La tormenta|La tempesta|A tempestade|De storm|Bouře|Búrka|Буря|Буря|Fırtına|暴风雨;Poranek|The Morning|Der Morgen|Le matin|La mañana|Il mattino|A manhã|De ochtend|Ráno|Ráno|Ранок|Утро|Sabah|清晨".split(";")]
TXT = dict(zip(L, """Na końcu wyspy stała mała latarnia. Co wieczór Ola wchodziła po schodach i zapalała lampę.|Statki mijały skały i płynęły spokojnie do portu. Czasem ktoś z pokładu machał jej ręką.|„Dopóki świeci światło, nikt się nie zgubi” – mówił dziadek, a Ola wierzyła mu bez pytania.
At the end of the island stood a little lighthouse. Every evening Ola climbed the stairs and lit the lamp.|Ships passed the rocks and sailed calmly into port. Sometimes someone on deck waved to her.|“As long as the light shines, no one gets lost,” said Grandpa, and Ola believed him.
Am Ende der Insel stand ein kleiner Leuchtturm. Jeden Abend stieg Ola die Treppe hinauf und zündete die Lampe an.|Schiffe fuhren an den Felsen vorbei ruhig in den Hafen. Manchmal winkte ihr jemand vom Deck zu.|„Solange das Licht brennt, geht niemand verloren“, sagte Opa, und Ola glaubte ihm.
Au bout de l’île se dressait un petit phare. Chaque soir, Ola montait l’escalier et allumait la lampe.|Les bateaux passaient les rochers et entraient tranquillement au port. Parfois, quelqu’un la saluait depuis le pont.|« Tant que la lumière brille, personne ne se perd », disait grand-père, et Ola le croyait.
Al final de la isla había un pequeño faro. Cada tarde Ola subía la escalera y encendía la lámpara.|Los barcos pasaban junto a las rocas y entraban tranquilos en el puerto. A veces alguien la saludaba desde cubierta.|«Mientras brille la luz, nadie se pierde», decía el abuelo, y Ola le creía.
In fondo all’isola c’era un piccolo faro. Ogni sera Ola saliva le scale e accendeva la lampada.|Le navi superavano gli scogli ed entravano tranquille in porto. A volte qualcuno la salutava dal ponte.|«Finché la luce splende, nessuno si perde», diceva il nonno, e Ola gli credeva.
No fim da ilha havia um pequeno farol. Todas as noites a Ola subia a escada e acendia a lâmpada.|Os navios passavam as rochas e entravam calmos no porto. Às vezes alguém lhe acenava do convés.|“Enquanto a luz brilhar, ninguém se perde”, dizia o avô, e a Ola acreditava.
Aan het eind van het eiland stond een kleine vuurtoren. Elke avond klom Ola de trap op en stak de lamp aan.|Schepen voeren langs de rotsen rustig de haven in. Soms zwaaide er iemand vanaf het dek.|‘Zolang het licht brandt, verdwaalt er niemand’, zei opa, en Ola geloofde hem.
Na konci ostrova stál malý maják. Každý večer Ola vyšla po schodech a rozsvítila lampu.|Lodě míjely skály a klidně pluly do přístavu. Občas jí někdo z paluby zamával.|„Dokud svítí světlo, nikdo se neztratí,“ říkal děda a Ola mu věřila.
Na konci ostrova stál malý maják. Každý večer Ola vyšla po schodoch a zažala lampu.|Lode míňali skaly a pokojne plávali do prístavu. Občas jej niekto z paluby zakýval.|„Kým svieti svetlo, nikto sa nestratí,“ hovoril dedko a Ola mu verila.
На краю острова стояв маленький маяк. Щовечора Оля піднімалася сходами й запалювала лампу.|Кораблі минали скелі та спокійно пливли до порту. Часом хтось махав їй рукою з палуби.|«Поки горить світло, ніхто не заблукає», – казав дідусь, і Оля йому вірила.
На краю острова стоял маленький маяк. Каждый вечер Оля поднималась по лестнице и зажигала лампу.|Корабли проходили мимо скал и спокойно плыли в порт. Иногда кто-то махал ей рукой с палубы.|«Пока горит свет, никто не потеряется», – говорил дедушка, и Оля ему верила.
Adanın ucunda küçük bir deniz feneri vardı. Ola her akşam merdivenleri çıkıp lambayı yakardı.|Gemiler kayaları geçip sakince limana girerdi. Bazen güverteden biri ona el sallardı.|“Işık yandıkça kimse kaybolmaz” derdi dedesi, Ola da ona inanırdı.
岛的尽头有一座小灯塔。每天傍晚，奥拉都会爬上楼梯点亮灯。|船只绕过礁石，平静地驶入港口。有时甲板上有人向她挥手。|“只要灯亮着，就没有人会迷路。”爷爷说，奥拉相信他。""".split("\n")))
def epub(title, author, chaps, paras):
    e = html.escape; o = io.BytesIO(); z = zipfile.ZipFile(o, "w", zipfile.ZIP_DEFLATED)
    z.writestr("META-INF/container.xml", '<?xml version="1.0"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="c.opf" media-type="application/oebps-package+xml"/></rootfiles></container>')
    n = range(len(chaps)); X = 'xmlns="http://www.w3.org/1999/xhtml"'
    z.writestr("c.opf", f'<?xml version="1.0"?><package xmlns="http://www.idpf.org/2007/opf" version="3.0"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>{e(title)}</dc:title><dc:creator>{e(author)}</dc:creator></metadata><manifest><item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>' + "".join(f'<item id="c{i}" href="c{i}.xhtml" media-type="application/xhtml+xml"/>' for i in n) + "</manifest><spine>" + "".join(f'<itemref idref="c{i}"/>' for i in n) + "</spine></package>")
    z.writestr("nav.xhtml", f'<html {X} xmlns:epub="http://www.idpf.org/2007/ops"><body><nav epub:type="toc"><ol>' + "".join(f'<li><a href="c{i}.xhtml">{e(c)}</a></li>' for i, c in enumerate(chaps)) + "</ol></nav></body></html>")
    for i, c in enumerate(chaps): z.writestr(f"c{i}.xhtml", f"<html {X}><head><title>{e(c)}</title></head><body><h1>{e(c)}</h1>" + "".join(f"<p>{e(p)}</p>" for p in paras) + "</body></html>")
    z.close(); return o.getvalue()
def mp3(title, artist, album, sec):
    f = lambda k, v: (lambda d: k + len(d).to_bytes(4, "big") + b"\0\0" + d)(b"\x01" + v.encode("utf-16")); t = f(b"TIT2", title) + f(b"TPE1", artist) + f(b"TALB", album); n = len(t)
    return b"ID3\3\0\0" + bytes([n >> 21 & 127, n >> 14 & 127, n >> 7 & 127, n & 127]) + t + (b"\xff\xf3\x18\xc4" + b"\0" * 32) * int(sec / .036)
STUB = r"""localStorage.setItem('paker-books-lang','"%L%"');window.confirm=()=>true;Object.defineProperty(navigator,'storage',{value:{persist:async()=>true,estimate:async()=>({})}});
(()=>{const d={name:'Books',items:[],pos:{}};window.paker={libPick:async()=>d,libScan:async()=>null,libSave(){},libOff:async()=>{},svcOpen:async()=>false,svcPlace(){},svcNav(){},onSvc(){},onBook(){}}})();"""
async def run(b, lang, s):
    w = {k: v[lang] for k, v in W.items()}; c = [x[lang] for x in CH]; p = TXT[lang].split("|")
    g = await app(b, lang, APP, STUB); await g.wait_for_selector(".empty"); await calm(g, 600)
    await s.take(g, "add1", focus=["#bAdd"], tap=["#bAdd"], zoom=1.7)
    E = "application/epub+zip"; await g.set_input_files("#bFile", [dict(name=f"{k}.epub", mimeType=E, buffer=epub(w[k], a, c, p)) for k, a in (("t3", "Maria Costa"), ("t2", "Leo Martin"), ("t1", "Anna Lind"))] + [dict(name=f"{x}.mp3", mimeType="audio/mpeg", buffer=mp3(x, "Tom Weber", w["t4"], 640 + 95 * i)) for i, x in enumerate(c)])
    await g.wait_for_function("()=>document.querySelectorAll('.book').length===4"); await g.wait_for_timeout(500); await calm(g, 300); bk = lambda t: f".book:has(.bi b[title=\"{t}\"])"
    A, B = bk(w["t4"]), bk(w["t1"]); await s.take(g, "add2", focus=["#bList .book >> nth=0", "#bList .book >> nth=3"], zoom=1.4)
    await s.take(g, "red1", focus=[B], tap=[B + " .cov"], zoom=1.6); await g.click(B + " .cov"); await g.wait_for_selector("#rBody h1"); await calm(g, 300); await s.take(g, "red1b", focus=["#rBody h1", "#rTitle"], zoom=1.4)
    await s.take(g, "red2", focus=["#rTools", "#rTheme"], tap=["#rPlus"], zoom=1.7); await g.click("#rPlus"); await g.click("#rPlus"); await g.select_option("#rTheme", "sepia"); await calm(g, 300); await s.take(g, "red2b", focus=["#rTools", "#rTheme"], tap=["#rTheme"], zoom=1.4)
    await s.take(g, "toc1", focus=["#rToc"], tap=["#rToc"], zoom=1.7); await g.click("#rToc"); await calm(g); await s.take(g, "toc1b", focus=["#rPanel .toc"], tap=["#rPanel .lnk >> nth=1"], zoom=1.6); await g.click("#rPanel .lnk >> nth=1"); await calm(g, 300)
    await s.take(g, "mar1", focus=["#rMarks"], tap=["#rMarks"], zoom=1.7); await g.click("#rMarks"); await calm(g); await s.take(g, "mar1b", focus=["#rPanelB"], tap=["#mAdd"], zoom=1.6); await g.click("#mAdd"); await calm(g, 300); await s.take(g, "mar2", focus=["#rPanelB .toc"], tap=["#rPanelB .lnk"], zoom=1.6); await g.click("#rBack"); await calm(g, 400)
    await s.take(g, "aud1", focus=[A], tap=[A + " .cov"], zoom=1.6); await g.click(A + " .cov"); await g.wait_for_function("()=>document.querySelector('#aEl').duration>100"); await g.evaluate("()=>{document.querySelector('#aEl').currentTime=214}"); await g.wait_for_timeout(500); await calm(g, 300); await s.take(g, "aud2", focus=[".actl"], tap=["#aBk", "#aFw"], zoom=1.5); await s.take(g, "aud2b", focus=["#aRate"], tap=["#aRate"], zoom=1.6)
    await g.select_option("#aSleep", "30"); await calm(g, 300); await s.take(g, "aud3", focus=["#aSleep"], tap=["#aSleep"], zoom=1.6); await g.click("#aBack"); await calm(g, 300)
    await s.take(g, "dir1", focus=["#bDir"], tap=["#bDir"], zoom=1.7); await g.click("#bDir"); await g.wait_for_selector("#dirInfo:not([hidden])"); await calm(g, 300); await s.take(g, "dir2", focus=["#dirInfo"], tap=["#dirRe"], zoom=1.7)
    t = "[data-tab=svc]"; await s.take(g, "svc1", focus=[t], tap=[t], zoom=1.7); await g.click(t); await calm(g, 300); await s.take(g, "svc1b", focus=[".tilesk >> nth=0"], tap=[".tilek >> nth=1"], zoom=1.4); await s.take(g, "svc2", focus=[".tilesk >> nth=1"], zoom=1.3); await g.context.close()
main("books", run)
