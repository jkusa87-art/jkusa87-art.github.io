"""Strona pakersoft.com/vidaa: Radio, IPTV i Wideo na telewizory Hisense i inne z systemem VIDAA, w 14 językach. python3 scripts/vidaa.py [folder z repozytoriami]
Programy to strony: vidaa/iptv i vidaa/radio powstają w repozytoriach programów (tv/build.js → tv/out/vidaa), a Wideo to wideo-tv/app z adresem ?tv=1&vidaa=1.
Z podanym folderem skrypt przenosi też świeżo zbudowane programy."""
import json, re, shutil, sys
from pathlib import Path
from rama import FOOT, HEAD, TOP, WORDS
import vidaa_test
from vidaa_instrukcja import IMG, shot, steps, texts
R = Path(__file__).resolve().parents[1]; L = "pl en de fr es it pt nl cs sk uk ru tr zh".split()
T = {
"title": ["Programy na telewizory Hisense i VIDAA","Apps for Hisense and VIDAA TVs","Apps für Hisense- und VIDAA-Fernseher","Applications pour téléviseurs Hisense et VIDAA","Aplicaciones para televisores Hisense y VIDAA","App per TV Hisense e VIDAA","Aplicações para televisores Hisense e VIDAA","Apps voor Hisense- en VIDAA-tv’s","Programy pro televizory Hisense a VIDAA","Programy pre televízory Hisense a VIDAA","Програми для телевізорів Hisense і VIDAA","Программы для телевизоров Hisense и VIDAA","Hisense ve VIDAA televizyonlar için programlar","适用于海信和 VIDAA 电视的应用"],
"badge": ["Wersja testowa","Test version","Testversion","Version de test","Versión de prueba","Versione di prova","Versão de teste","Testversie","Testovací verze","Testovacia verzia","Тестова версія","Тестовая версия","Test sürümü","测试版"],
"intro": ["Otwórz tę stronę w przeglądarce telewizora i wybierz program pilotem. Nic nie trzeba instalować. Nie sprawdziliśmy jeszcze tych wersji na prawdziwym telewizorze, więc napisz, czy u Ciebie działają.","Open this page in the TV’s browser and pick an app with the remote. Nothing to install. We have not tested these versions on an actual TV yet, so let us know if they work on yours.","Öffnen Sie diese Seite im Browser des Fernsehers und wählen Sie mit der Fernbedienung eine App. Es muss nichts installiert werden. Auf einem echten Fernseher haben wir diese Versionen noch nicht getestet. Schreiben Sie uns, ob sie bei Ihnen laufen.","Ouvrez cette page dans le navigateur du téléviseur et choisissez une application avec la télécommande. Rien à installer. Ces versions n’ont pas encore été testées sur un vrai téléviseur : dites-nous si elles fonctionnent chez vous.","Abre esta página en el navegador del televisor y elige una aplicación con el mando. No hay que instalar nada. Aún no hemos probado estas versiones en un televisor real: cuéntanos si te funcionan.","Apri questa pagina nel browser del TV e scegli un’app con il telecomando. Non c’è nulla da installare. Non abbiamo ancora provato queste versioni su un TV vero: facci sapere se sul tuo funzionano.","Abra esta página no navegador do televisor e escolha uma aplicação com o comando. Não é preciso instalar nada. Ainda não testámos estas versões num televisor real: diga-nos se funcionam no seu.","Open deze pagina in de browser van de tv en kies een app met de afstandsbediening. U hoeft niets te installeren. We hebben deze versies nog niet op een echte tv getest. Laat ons weten of ze bij u werken.","Otevřete tuto stránku v prohlížeči televizoru a ovladačem vyberte program. Nic se neinstaluje. Na skutečném televizoru jsme tyto verze zatím nezkoušeli, napište nám, jestli vám fungují.","Otvorte túto stránku v prehliadači televízora a ovládačom vyberte program. Nič sa neinštaluje. Na skutočnom televízore sme tieto verzie zatiaľ neskúšali, napíšte nám, či vám fungujú.","Відкрийте цю сторінку в браузері телевізора і виберіть програму пультом. Нічого встановлювати не треба. На справжньому телевізорі ми ці версії ще не перевіряли, тож напишіть, чи працюють вони у вас.","Откройте эту страницу в браузере телевизора и выберите программу пультом. Ничего устанавливать не нужно. На настоящем телевизоре мы эти версии ещё не проверяли, поэтому напишите, работают ли они у вас.","Bu sayfayı televizyonun tarayıcısında açın ve kumandayla bir program seçin. Kurulum gerekmez. Bu sürümleri henüz gerçek bir televizyonda denemedik; sizde çalışıp çalışmadığını yazın.","在电视浏览器中打开本页，用遥控器选择应用，无需安装。这些版本尚未在真实电视上测试，请告诉我们能否正常使用。"],
"v": ["YouTube na telewizorze","YouTube on your TV","YouTube auf dem Fernseher","YouTube sur le téléviseur","YouTube en el televisor","YouTube sul televisore","YouTube na televisão","YouTube op de tv","YouTube na televizoru","YouTube na televízore","YouTube на телевізорі","YouTube на телевизоре","Televizyonda YouTube","电视上的 YouTube"],
"how": ["Jak wgrać i uruchomić","How to install and start","Installieren und starten","Installer et démarrer","Cómo instalar e iniciar","Come installare e avviare","Como instalar e iniciar","Installeren en starten","Jak nahrát a spustit","Ako nahrať a spustiť","Як установити й запустити","Как установить и запустить","Kurulum ve başlatma","如何安装和启动"],
"tell": ["Napisz, czy działa","Tell us if it works","Schreiben Sie uns","Dites-nous si ça marche","Cuéntanos si funciona","Dicci se funziona","Diga-nos se funciona","Laat weten of het werkt","Napište, jestli funguje","Napíšte, či funguje","Напишіть, чи працює","Напишите, работает ли","Çalışıyor mu, yazın","告诉我们是否可用"],
}
for k, v in T.items(): assert len(v) == 14, (k, len(v))
if len(sys.argv) > 1:
    for name, repo in (("iptv", "iptv-by-paker"), ("radio", "radio-by-paker")):
        shutil.rmtree(R / "vidaa" / name, ignore_errors=True); shutil.copytree(Path(sys.argv[1]) / repo / "tv/out/vidaa", R / "vidaa" / name)
A_ = {a["id"]: a for a in json.loads((R / "apps.json").read_text("utf-8"))["apps"]}
VID = "/wideo-tv/app/index.html?tv=1&vidaa=1"
TILES = [("iptv", "iptv/index.html?menu=1"), ("radio", "radio/index.html?menu=1"), ("video", VID + "&menu=1")]
X = dict(T)
for i, _ in TILES:
    X["n-" + i] = [A_[i]["names"].get(l, A_[i]["names"]["en"]) for l in L]
    X["t-" + i] = T["v"] if i == "video" else [A_[i]["tagline"].get(l, A_[i]["tagline"]["en"]) for l in L]
del X["v"]; X["check"] = vidaa_test.S["title"]
IDS = ["iptv", "radio", "video"]; VT, K = texts(IDS); X.update(VT)
pl = lambda k: re.sub(r"\{(\w+)\}", lambda m: K[m[1]], X[k][0])
p = lambda k, tag="p": f'<{tag} data-t="{k}">{pl(k)}</{tag}>'
cards = "".join(f'<a class="k" href="{h.replace("&", "&amp;")}"><img src="/img/{i}.png" alt="" width="88" height="88">{p("n-" + i, "b")}{p("t-" + i, "span")}</a>' for i, h in TILES)
page = f'''<!doctype html>
<html lang="pl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{X["title"][0]}</title><meta name="description" content="Radio, IPTV oraz Całe Twoje Wideo i Muzyka na telewizory Hisense i inne z systemem VIDAA, prosto z przeglądarki telewizora. Wersje testowe."><link rel="canonical" href="https://pakersoft.com/vidaa/">{HEAD}
<style>main a:focus{{outline:5px solid var(--brand);outline-offset:3px}}</style></head>
<body data-page="doc">{TOP}<main>{p("badge").replace("<p ", '<span class="badge" ').replace("</p>", "</span>")}{p("title", "h1")}{p("intro")}<div class="g">{cards}</div><p><a href="/vidaa/test/" data-t="check">{pl("check")}</a></p>
<section>{p("how", "h2")}{steps(IDS, VT, K, "xtream")}<a href="../feedback/index.html" data-t="tell">{pl("tell")}</a></section></main>
<script>var T={json.dumps(X, ensure_ascii=False)},K={json.dumps(K)};{WORDS}{IMG}</script>
{FOOT}</body></html>
'''
(R / "vidaa/wideo").mkdir(parents=True, exist_ok=True); (R / "vidaa/index.html").write_text(page, "utf-8")
(R / "vidaa/wideo/index.html").write_text(f'<!doctype html><html lang="pl"><head><meta charset="utf-8"><title>Całe Twoje Wideo i Muzyka by Paker</title><meta name="robots" content="noindex"><script>location.replace("{VID}")</script></head><body></body></html>\n', "utf-8")
(R / "vidaa/test/index.html").write_text(vidaa_test.page(), "utf-8")
print("vidaa", len(page))
