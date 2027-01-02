/* pakersoft.com: strona główna, podstrony programów (programy/…) i pulpit. Dane: apps.json, versions.json, pomoc/ oraz strona/dane.js (robi je scripts/strona.py). */
(function(){
'use strict';
var NAMES=['Polski','English','Deutsch','Français','Español','Italiano','Português','Nederlands','Čeština','Slovenčina','Українська','Русский','Türkçe','中文'];
var here=document.currentScript.src.replace(/strona\/strona\.js.*$/,''), GH='https://github.com/', page=document.body.dataset.page, q=new URLSearchParams(location.search);
function store(k,v){ try{ if(v===undefined) return localStorage.getItem(k); localStorage.setItem(k,v); }catch(e){ return null; } }
var lang=(page==='doc'?[q.get('lang'),new URLSearchParams(location.hash.slice(1)).get('lang'),store('lang'),store('paker-lang')]:[store('lang')]).concat(navigator.languages||[navigator.language]).map(function(x){return String(x||'').slice(0,2).toLowerCase();}).find(function(x){return CODES.indexOf(x)>=0;})||'en';
var root=document.documentElement, $=function(s){return document.querySelector(s);};
function t(k){ var a=UI[k]; return a[CODES.indexOf(lang)]||a[1]; }
function tx(o){ return !o?'':typeof o==='string'?o:o[lang]||o.en||o.pl||''; }
function el(tag,cls,kids){ var e=document.createElement(tag); if(cls) e.className=cls; [].concat(kids==null?[]:kids).forEach(function(k){ e.append(k); }); return e; }
function link(href,cls,kids){ var a=el('a',cls,kids); a.href=href; return a; }
function local(u){ return u&&u.replace(/^https:\/\/(pakersoft\.com|jkusa87-art\.github\.io)\//,here); }
var P={tv:'M3 6h18v12H3zM8 21h8M8 2l4 4 4-4',enigma2:'M2 9h20v9H2zM5 18v2M19 18v2M6 13.5h5M15 13.5h.01M18 13.5h.01M12 9V4M8 4h8',windows:'M3 4h18v12H3zM9 20h6M12 16v4',android:'M7 2.5h10v19H7zM11 18.5h2',linux:'M3 4h18v16H3zM7 9l3 3-3 3M12.5 15H17',web:'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18zM3 12h18M12 3c5 5 5 13 0 18M12 3c-5 5-5 13 0 18',store:'M4 8h16l-1 13H5zM8 8a4 4 0 0 1 8 0',back:'M15 5l-7 7 7 7',theme:'M12 3a9 9 0 1 0 0 18zM12 3a9 9 0 0 1 0 18',down:'M12 4v11M7 11l5 5 5-5M5 20h14',box:'M12 2 22 7v10l-10 5-10-5V7zM2 7l10 5 10-5M12 12v10M7 4.5l10 5'};
function ic(k,cls){ var n='http://www.w3.org/2000/svg', s=document.createElementNS(n,'svg'), p=document.createElementNS(n,'path'); s.setAttribute('viewBox','0 0 24 24'); s.setAttribute('class','ic'); s.setAttribute('aria-hidden','true'); p.setAttribute('d',P[k]); s.append(p); return s; }
function named(app){ var n=tx(app.names)||app.name, m=/^(.+) by Paker$/.exec(n); return m&&m[1]!=='Paker'?[m[1]+' ',el('span','by','by Paker')]:[n.replace(/^Paker by Paker$/,'Paker')]; }
function short(app){ return (tx(app.names)||app.name).replace(/ by Paker$/,''); }
function href(app){ var s=SITE_DATA.slug[app.id]; return s?here+'programy/'+s+'/':local(app.web); }
function icon(app,host){ var i=el('img'); i.src=local(app.icon); i.alt=''; i.loading='lazy';
  if(app.anim&&host&&!matchMedia('(prefers-reduced-motion: reduce)').matches){ var still=i.src; host.addEventListener('mouseenter',function(){ i.src=local(app.anim)+'?t='+Date.now(); }); host.addEventListener('mouseleave',function(){ i.src=still; }); i.addEventListener('error',function(){ if(i.src!==still) i.src=still; }); }
  return i; }
function tile(app,sys){ var smart=sys==='lg-samsung', enigma=sys==='enigma2'&&!!app.enigma2, a=link(smart?here+SMART[app.id]:href(app)+(sys&&SITE_DATA.slug[app.id]?'?system='+sys:''),'tile'); a.style.setProperty('--h',SITE_DATA.hue[app.id]||25); a.append(icon(app,a),el('div','',[el('strong','',named(app)),el('span','tag',enigma&&app.enigma2.description?tx(app.enigma2.description).split(/[:：.。]/)[0]:smart?'LG webOS · Samsung Tizen':tx(app.tagline))])); return a; }
function os(){ var u=navigator.userAgent; return /android/i.test(u)?'android':/iphone|ipad/i.test(u)?'apple':/windows/i.test(u)?'windows':/mac os x/i.test(u)?'apple':/linux|cros/i.test(u)?'linux':''; }
function files(app,ver){
  var o=[], d=app.downloads||{}, v=(ver.apps||ver)[app.id]||{}, u=function(repo,n,k){ if(n.indexOf('{version}')<0) return GH+repo+'/releases/latest/download/'+n; var want=n.replace('{version}',v.version||''), x=(v.files||{})[k]||''; return v.version&&x.indexOf(GH+repo+'/releases/download/')===0&&x.split('/').pop()===want?x:GH+repo+'/releases/latest'; };
  if(app.asset) o.push(['windows','Windows','10 / 11',u(app.repo,app.asset,'windows')]);
  if(app.android&&(app.android.repo||app.repo)){ var r=app.android.repo||app.repo; o.push(['android',/^TVs/.test((app.platforms||{}).en||'')?'Android TV':'Android','APK',app.android.asset?u(r,app.android.asset,'android'):GH+r+'/releases/latest']); }
  if(app.sitePage&&!o.length&&/windows/i.test((app.platforms||{}).en||'')) o.push(['windows','Windows','10 / 11',local(app.web)]);   // plik i opis na osobnej stronie programu
  if(app.enigma2) o.push(['enigma2',t('sysEnigma'),'IPK',app.enigma2.file?here+'enigma2/'+app.enigma2.file:u(app.repo,app.enigma2.asset)]);
  if(d.linux) o.push(['linux','Linux','AppImage',u(app.repo,d.linux)]);
  var old=[['windows-old',/-Windows7\.exe$/.test(d['windows-old']||'')?'Windows 7, 8, 8.1':'Windows XP, 7, 8',/-Windows7\.exe$/.test(d['windows-old']||'')?'+ 32-bit':''],['windows-portable','Windows 10 / 11','Portable'],['windows-old-portable','Windows XP, 7, 8','Portable']].filter(function(x){return d[x[0]];}).map(function(x){ return ['windows',x[1],x[2],u(app.repo,d[x[0]]),x[0]]; });
  return {now:o,old:old,version:v.version};
}
function oldWindows(){ var u=navigator.userAgent||''; return /Windows NT [56]\./.test(u)||/Windows NT 10/.test(u)&&!/Win64|WOW64|ARM/i.test(u); }
var TVICO=here+'img/systemy/lg-samsung.png?v=3';
function row(f,mine){ var pic=ic(f[0]); if(f[4]){ pic=el('img','rico'); pic.src=f[4]; pic.alt=''; pic.loading='lazy'; } return link(f[3],mine?'mine':'',[pic,el('span','',[el('b','',f[1]),el('small','',f[2])])]); }

function frame(){
  root.lang=lang;
  var th=el('button','',ic('theme')); th.id='theme'; th.title=t('dark'); th.setAttribute('aria-label',t('dark')); th.onclick=function(){ var m=root.classList.contains('dark')?'light':'dark'; pakerMotyw(m); var f=$('iframe'); if(f) f.src=f.src.replace(/theme=\w+/,'theme='+mode()); };
  var s=el('select','',CODES.map(function(c,i){ var o=el('option','',NAMES[i]); o.value=c; return o; })); s.value=lang; s.setAttribute('aria-label',t('language')); s.onchange=function(){ lang=s.value; store('lang',lang); draw(); };
  $('.top').replaceChildren(el('div','wrap',[link(here,'brand',[ic('box'),'PakerSoft']),el('div','tools',[th,s])]));
  var f=$('footer'); if(f) f.replaceChildren(el('div','wrap',[el('strong','','PakerSoft'),link(here+'#manager','',t('mgr')),link(here+'ostrzezenie/','',t('installWarn')),link(here+'release-status/','',t('releaseStatus')),link(here+'feedback/index.html#lang='+lang,'',t('help')),link(here+'#help','',t('privacy')),link(GH+'jkusa87-art?tab=repositories','','GitHub')]));
}
function mode(){ return root.classList.contains('dark')?'dark':'light'; }

function tabOf(id){ return id==='biuro'?'biurowe':id; }   // stary adres kategorii
/* zakładki według urządzenia: każda ma swój menedżer i tylko te programy, które na nim działają */
/* grafika główna programu: ekran z zawartością, a nie pusty ekran startowy; nazwy z pomoc/ekrany/<id>/<język>/ekrany.json */
var COVER={"backup":"zip1b","books":"add2","cad":"open1b","cleaner-pro":"clean1","clouds":"disk1","downloads":"tor2","disk-tools":"sur2","file-recovery":"find2","gamepad-calibration":"con2","imei":"tel2","invoices":"new6","ip-scanner":"scan2","iptv":"epg1","launcher":"au1","mail":"sus2","messengers":"add1b","music":"own3b","notepad":"lst2","office":"tab4","paker":"ex1","pdf-editor":"text1c","pdf-reader":"save1","phone-backup":"cp3","phone-link":"cam1b","photo":"adj1b","print-to-pdf":"poz","qr":"look3","scan":"multi2","schematics":"find1","speedtest":"spd2","taskbar":"dzien","termo-s0-40":"op2"};
var SYSTEMS=['windows','linux','android','tv','lg-samsung','enigma2','web'];
/* programy na telewizory bez Androida mają własne strony z plikami i instrukcją dla LG (webOS) i Samsunga (Tizen) */
var SMART={radio:'radio-tv/',iptv:'iptv-tv/',video:'wideo-tv/'};
/* te same kody co na pakersoft.com/tv (scripts/strona_tv.py) */
var CODES_TV=[['','9702075'],['iptv','6846118'],['radio','6408992'],['video','6526891']];
function systemName(s){ return {windows:'Windows',linux:'Linux',android:t('sysPhone'),tv:t('sysTv'),'lg-samsung':t('sysSmart'),enigma2:t('sysEnigma'),web:t('sysWeb')}[s]; }
/* ikona systemu; animacja rusza po najechaniu, zaznaczeniu pilotem albo klawiaturą i po wybraniu */
function systemIcon(s,host){ var i=el('img'), still=here+'img/systemy/'+s+'.png?v=3', stop=function(){ if(i.src!==still) i.src=still; }, go=function(){ i.src=here+'img/systemy/'+s+'-anim.webp?v=3'; };
  i.src=still; i.alt='';
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches){ host.addEventListener('mouseenter',go); host.addEventListener('mouseleave',stop); host.addEventListener('focus',go); host.addEventListener('blur',stop); i.addEventListener('error',stop); }
  return i; }
function runs(D,app,s){
  var v=D.devices||{}, has=function(k){ return (v[k]||[]).indexOf(app.id)>=0; };
  if(app.game) return s!=='enigma2'&&s!=='lg-samsung';
  if(s==='windows') return !!app.asset||!!app.sitePage&&/windows/i.test((app.platforms||{}).en||'');
  if(s==='linux') return !!(app.downloads||{}).linux;
  if(s==='android') return !!app.android&&!has('notPhone');
  if(s==='tv') return has('tv')||has('car');
  if(s==='lg-samsung') return !!SMART[app.id];
  if(s==='enigma2') return !!app.enigma2;
  return !!app.web&&app.id!=='tv-samsung-lg';
}
function mySystem(){ var u=navigator.userAgent, o=os(); return /tizen|web0s|vidaa/i.test(u)?'lg-samsung':/android tv|google tv|bravia|\baft[a-z]|smart-?tv/i.test(u)?'tv':o==='apple'||!o?'web':o; }
function command(cmd){   // polecenie do terminala z przyciskiem „Kopiuj”
  var c=el('button','btn',t('copy'));
  c.onclick=function(){ navigator.clipboard.writeText(cmd).then(function(){ c.textContent=t('copied'); setTimeout(function(){ c.textContent=t('copy'); },2000); }); };
  return el('div','cmd',[el('code','',cmd),c]);
}
var ENIGMA='wget -qO- https://pakersoft.com/enigma2/install.sh | sh';
function codes(D){   // kody do programu Downloader na telewizorze z Androidem
  return el('section','codes',[el('h2','',t('dlTitle')),el('p','',t('dlHow')),el('div','codelist',CODES_TV.map(function(c){
    var app=D.apps.find(function(a){ return a.id===c[0]; }), pic=el('img'), a=link(app?href(app):here+'tv/',''); pic.alt=''; pic.src=app?local(app.icon):here+'img/menedzer.png';
    a.append(pic,el('span','',[el('small','',app?short(app):t('dlAll')),el('b','',c[1])])); return a; }))]);
}
/* telewizory bez Androida: najpierw wybór telewizora, a jego programy i instrukcja są na tv-samsung-lg/ (scripts/telewizory.py) */
function tvChoice(){
  return el('section','tvpick',[el('h2','',t('pickTv')),el('nav','tvs',[['samsung','Samsung','Tizen'],['lg','LG','webOS'],['hisense','Hisense','VIDAA']].map(function(x){
    var a=link(here+'tv-samsung-lg/#'+x[0],''), i=el('img'); i.src=here+'img/systemy/tv-'+x[0]+(matchMedia('(prefers-reduced-motion: reduce)').matches?'.png':'-anim.webp')+'?v=1'; i.alt=''; i.width=246; i.height=168; a.append(i,el('strong','',x[1]),el('span','',x[2])); return a; }))]);
}
function managerCard(s,D){
  var M=GH+'jkusa87-art/Paker-Menedzer/releases/latest/download/Paker-Menedzer-', pic=el('img'), box=el('div','mgr'), text=t('mgrTag')+': '+[t('mgr1'),t('mgr2'),t('mgr3')].join(' '), name=t('mgr'), acts=[];
  pic.src=here+'img/menedzer.png'; pic.alt=''; box.id='manager';
  if(s==='windows') acts=[link(M+(oldWindows()?'Windows7.exe':'Windows.exe'),'btn primary',[ic('down'),t('download')])];
  if(s==='linux'){ text=t('mgrLinux'); acts=[link(M+'Linux.AppImage','btn primary',[ic('down'),t('download')])]; }
  if(s==='android') acts=[link(M+'Android.apk','btn primary',[ic('down'),t('download')])];
  if(s==='tv'){ text=t('mgrTv'); acts=[link(M+'Android.apk','btn primary',[ic('down'),t('download')]),link(here+'tv/','btn',t('tvPage'))]; }
  if(s==='enigma2'){ text=t('mgrEnigma'); acts=[link(here+'enigma2/Paker-Menedzer-Enigma2.ipk','btn primary',[ic('down'),t('eManagerOnly')+' · IPK'])]; }
  if(s==='web'){ name=t('webFree'); text=t('webFree2'); acts=[link(here+'pulpit/','btn',t('desk'))]; }
  box.append(pic,el('div','',[el('h2','',name),el('p','',text)]));
  if(acts.length) box.append(el('div','acts',acts));
  if(s==='enigma2'){
    var install=el('details','how',[el('summary','',t('howInstall')),el('p','',t('eStep1')),
      el('h3','',t('eManagerOnly')),command(ENIGMA),
      el('p','',t('eSeparate')),el('p','',t('eStep2')),el('p','',t('eStep3'))]);
    install.open=true; box.append(install);
  } else if(s==='linux'){
    box.append(el('details','how',[el('summary','',t('howInstall')),el('ul','',[el('li','',[t('lStep1'),command('wget -qO- https://pakersoft.com/linux/install.sh | sh')]),el('li','',t('lStep2'))])]));
  }
  return box;
}
function home(D){
  var main=$('main'), sys=el('nav','systems'), tabs=el('nav','tabs'), list=el('div','groups'), none=el('p','',t('empty')), inp=el('input'), card=el('div'); none.hidden=true;
  sys.setAttribute('aria-label',t('systems')); tabs.setAttribute('aria-label',t('cats')); inp.id='q'; inp.type='search'; inp.placeholder=t('search'); inp.setAttribute('aria-label',t('search'));
  document.title=t('title');
  var norm=function(x){ return x.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ł/g,'l'); };
  var hash=function(){ return location.hash.slice(1); }, known=function(x){ return SYSTEMS.indexOf(x)>=0?x:null; };
  var cur=known(hash())||known(home.cur)||mySystem();   // bez pamiętania ostatniej zakładki: wejście na stronę zaczyna od systemu tego urządzenia
  /* menu z lewej zostaje na ekranie i pokazuje, przy której grupie jesteśmy */
  var held=0;
  function mark(l){ if(l) held=Date.now()+900; else if(Date.now()<held) return; else { var a=Array.from(tabs.children), end=innerHeight+scrollY>=root.scrollHeight-4; l=a[0]; a.forEach(function(x){ var g=x.group.getBoundingClientRect(); if(g.top<Math.min(260,innerHeight/3)||end&&g.top<innerHeight*.6) l=x; }); }
    Array.from(tabs.children).forEach(function(x){ var on=x===l; if(on===(x.getAttribute('aria-current')==='true')) return; x.setAttribute('aria-current',on); if(on&&tabs.scrollWidth>tabs.clientWidth) tabs.scrollTo({left:x.offsetLeft-tabs.clientWidth/2+x.offsetWidth/2}); }); }
  addEventListener('scroll',function(){ mark(); },{passive:true});
  function show(){
    var w=norm(inp.value.trim()), out=[];
    home.cur=cur; var pick=cur==='lg-samsung'; card.replaceChildren(pick?tvChoice():managerCard(cur,D)); if(cur==='tv') card.append(codes(D)); card.hidden=!!w; tabs.replaceChildren();
    if(w){ var a=D.apps.filter(function(x){ return norm([tx(x.names),x.name,tx(x.tagline),tx(x.description),tx(x.about)].join(' ')).indexOf(w)>=0; }); if(a.length) out.push(el('div','tiles',a.map(function(x){ return tile(x,runs(D,x,cur)&&cur); }))); }
    else if(!pick) D.sections.forEach(function(s){
      var a=D.apps.filter(function(x){ return x.section===s.id&&runs(D,x,cur); }); if(!a.length) return;
      var g=el('section','',[el('h2','',tx(s.name)),el('div','tiles'+(s.id==='rozrywka'?' small':''),a.map(function(x){ return tile(x,cur); }))]); g.id='grupa-'+s.id; out.push(g);
      var l=link('#'+tabOf(s.id),'',tx(s.name)); l.group=g; l.onclick=function(e){ e.preventDefault(); history.replaceState(null,'',l.hash); g.scrollIntoView(); mark(l); }; tabs.append(l);
    });
    list.replaceChildren.apply(list,out); none.hidden=!!out.length||pick&&!w; tabs.hidden=!!w||tabs.children.length<2; mark();
    Array.from(sys.children).forEach(function(x){ x.setAttribute('aria-current',!w&&x.hash==='#'+cur); });
  }
  SYSTEMS.forEach(function(s){ var a=link('#'+s,''); a.append(el('span','pic',systemIcon(s,a)),el('span','',systemName(s))); a.onclick=function(e){ e.preventDefault(); inp.value=''; cur=s; history.replaceState(null,'',a.hash); show(); }; sys.append(a); });
  inp.oninput=show;
  var priv=el('details','',[el('summary','',t('privacy')),el('div','privs',[link(here+'feedback/privacy.html','link','PakerSoft')].concat(D.apps.filter(function(a){return a.privacy;}).sort(function(a,b){return short(a).localeCompare(short(b),lang);}).map(function(a){ return link(a.privacy,'link',short(a)); })))]); priv.id='help';
  var info=el('div','info',[el('section','',[el('h2','',t('about')),el('p','',t('intro')),priv]),el('section','',[el('h2','',t('contact')),el('p','',t('contactIntro')),el('div','acts',[link(here+'feedback/index.html#lang='+lang,'btn',t('contactVoice')),link('mailto:pakersoft@gmail.com','btn','pakersoft@gmail.com')])])]); info.firstChild.id='about'; info.lastChild.id='contact';
  main.replaceChildren(el('div','intro',[el('h1','',t('sub')),el('p','',t('lead'))]),sys,card,el('div','shelf',[el('div','menu',[inp,tabs]),el('div','',[list,none])]),info); show();
  function jump(){ var g=D.sections.find(function(s){ return tabOf(s.id)===hash()||s.id===hash(); }); g=g&&document.getElementById('grupa-'+g.id); if(g){ g.scrollIntoView(); return; }
    var e=/^#(manager|about|contact|help|catalog)$/.test(location.hash)&&document.getElementById(location.hash.slice(1)==='catalog'?'q':location.hash.slice(1)); if(!e) return; if(e===priv) e.open=true; e.scrollIntoView(); }
  window.onhashchange=function(){ var k=known(hash()); if(k&&k!==cur){ cur=k; show(); } jump(); }; jump();
}

function program(D,V){
  var app=D.apps.find(function(a){return a.id===document.body.dataset.app;}); if(!app) return;
  var main=$('main'), F=files(app,V), me=os(), first=me==='windows'&&oldWindows()&&F.old.find(function(f){return /old/.test(f[4]);})||F.now.find(function(f){return f[0]===me;}), web=local(app.web), plain=tx(app.names)||app.name;
  /* wejście z zakładki systemu (?system=linux): przyciski, pliki i opis instalacji tylko dla niego */
  var S=q.get('system'), file={windows:'windows',linux:'linux',android:'android',tv:'android',enigma2:'enigma2'}[S];
  if(SYSTEMS.indexOf(S)<0||S==='lg-samsung'||!runs(D,app,S)||S!=='web'&&!F.now.some(function(f){ return f[0]===file; })) S=null;
  var mine=function(k){ return !S||k===file; };
  if(S){ F.now=F.now.filter(function(f){ return mine(f[0]); }); if(S==='tv') F.now.forEach(function(f){ f[1]='Android TV'; }); if(S!=='windows') F.old=[];
    first=S==='windows'&&oldWindows()&&F.old.find(function(f){ return /old/.test(f[4]); })||F.now[0]; if(S==='enigma2') web=''; if(S==='web') first=null; }
  document.title=plain+' – '+tx(app.tagline);
  var acts=el('div','acts'); 
  if(first) acts.append(link(first[3],'btn primary',[ic('down'),t('download')+' · '+(S==='enigma2'?'IPK (Enigma2)':first[1])])); else if(F.now.length&&!(me==='apple'&&web)) acts.append(link('#pobierz','btn primary',[ic('down'),t('download')]));
  if(S==='enigma2') acts.append(link('#dekoder','btn',t('howInstall')));
  var webName=app.id==='tv-samsung-lg'?t('howTo'):t('openWeb');
  if(web) acts.append(link(web,'btn'+(acts.firstChild?'':' primary'),[ic('web'),webName]));
  var top=el('div','head'); top.style.setProperty('--h',SITE_DATA.hue[app.id]||25);
  top.append(icon(app,top),el('div','',[el('h1','',named(app)),el('p','',tx(app.tagline)),acts,el('small','',[F.version&&S!=='enigma2'?t('ver')+' '+F.version:'',S?systemName(S):tx(app.platforms)].filter(Boolean).join(' · '))]));
  var side=el('nav','side'), body=el('div'), secs=[];
  function sec(id,title,kids,at){ var s=el('section','',[el('h2','',title)].concat(kids)); s.id=id; var a=link('#'+id,'',title); if(at){ body.insertBefore(s,at); side.insertBefore(a,side.querySelector('[href="#'+at.id+'"]')); } else { body.append(s); side.append(a); } var pair=[s,a]; a.onclick=function(){ picked=pair; }; secs.push(pair); return s; }
  /* opis */
  var d=tx(app.description), ab=tx(app.about), E2=S==='enigma2', desc=sec('opis',t('desc'),[el('p','lead',E2&&app.enigma2.description?tx(app.enigma2.description):d)].concat(ab&&ab!==d&&!E2?[el('p','',ab)]:[]));
  var I=window.PROGRAM_INFO&&(PROGRAM_INFO[lang]||PROGRAM_INFO.en);   // dłuższy opis z scripts/opisy.txt
  if(I&&!E2){ if(I.can.length) desc.append(el('h3','',t('can')),el('ul','feats',I.can.map(function(x){return el('li','',x);}))); if(I.know.length) desc.append(el('h3','',t('know')),el('ul','know',I.know.map(function(x){return el('li','',x);}))); }
  /* pobieranie */
  var kids=[], get=el('div','get'); F.now.forEach(function(f){ get.append(row(f,f===first)); });
  if(app.id==='tv-samsung-lg') [['samsung','Samsung','Tizen'],['lg','LG','webOS'],['hisense','Hisense','VIDAA']].forEach(function(x){ get.append(row(['web',x[1],x[2],here+'tv-samsung-lg/#'+x[0],here+'img/systemy/tv-'+x[0]+'.png?v=1'])); });   // najpierw telewizor, w środku programy i instrukcja
  else if(web) get.append(row(['web',webName,t('noInst'),web],!F.now.length||me==='apple'));
  if(!S&&/^(radio|iptv|video)$/.test(app.id)) get.append(row(['web','Samsung · LG','TV',here+(app.id==='video'?'wideo':app.id)+'-tv/',TVICO]),row(['web','Hisense · VIDAA','TV',here+'vidaa/',TVICO]));
  if(app.store&&mine('windows')) get.append(row(['store','Microsoft Store','Windows 10 / 11',app.store]));
  kids.push(get);
  if(F.old.length){ var ol=el('div','get'); F.old.forEach(function(f){ ol.append(row(f)); }); kids.push(el('details','',[el('summary','',t('older')),el('div','',ol)])); }
  var more=el('div','list'); if(app.repo) more.append(link(GH+app.repo+'/releases','link',t('gh')));
  if(mine('android')&&app.android&&/^jkusa87-art\/[\w.-]+$/i.test(app.repo||'')&&/^v\d+\.\d+(\.\d+){0,2}$/.test(app.legacyAndroidTag||'')) more.append(link(GH+app.repo+'/releases/tag/'+app.legacyAndroidTag,'link',t('legacyAndroid').replace('{tag}',app.legacyAndroidTag)));
  if(F.now.length&&!E2) more.append(link(here+'ostrzezenie/','link',t('installWarn')));
  if(S) more.append(link(location.pathname+'#pobierz','link',t('otherSys')));
  kids.push(more); if(!E2) sec('pobierz',t('download'),kids);
  /* dekoder: polecenie i plik IPK w jednym miejscu; tu prowadzą kafelki z zakładki „Dekoder Enigma2” */
  if(app.enigma2&&mine('enigma2')){
    var ipk=F.now.find(function(f){ return f[0]==='enigma2'; }), ek=[el('p','',app.enigma2.description?tx(app.enigma2.description):d),el('p','',t('eOne')),command(ENIGMA+' -s '+app.id),el('div','acts',[link(ipk[3],E2?'btn primary':'btn',[ic('down'),t('download')+' · IPK'])])];
    if(app.id==='iptv') ek.push(el('p','',t('iptvConfig')),command('/etc/enigma2/pakeriptv/playlists.txt'));
    if(E2){ ek.shift(); ek.push(more); }
    sec('dekoder',E2?t('download'):t('sysEnigma'),ek);
  }
  /* pomoc */
  var fb=link(here+'feedback/index.html#app='+app.id+'&lang='+lang,'btn primary',t('reportApp')), hl=el('div','list',[fb]);
  if(app.privacy) hl.append(link(app.privacy,'link',t('privacy')));
  var help=sec('pomoc',t('help'),[el('p','',t('feedbackHint')+'.'),hl]);
  var sim=el('div','tiles small'); D.apps.filter(function(a){return a.section===app.section&&a!==app&&!a.game&&(!S||runs(D,a,S));}).slice(0,6).forEach(function(a){ sim.append(tile(a,S)); });
  if(sim.firstChild) sec('podobne',t('more'),[sim]);
  main.replaceChildren(link(here+(app.game?'':'#'+tabOf(app.section)),'back',[ic('back'),t('all')]),top,el('div','cols',[side,body]));
  var picked=null;   // po kliknięciu w menu zaznaczenie zostaje na wybranym punkcie
  function spy(){ var y=innerWidth<=820?150:120, cur=secs[0]; secs.slice().sort(function(a,b){return a[0].offsetTop-b[0].offsetTop;}).forEach(function(s){ if(s[0].getBoundingClientRect().top<=y) cur=s; });
    if(innerHeight+scrollY>=root.scrollHeight-4) cur=secs.slice().sort(function(a,b){return b[0].offsetTop-a[0].offsetTop;})[0];
    if(picked) cur=picked;
    secs.forEach(function(s){ var on=s===cur; if(s[1].getAttribute('aria-current')!==String(on)){ s[1].setAttribute('aria-current',on); if(on&&innerWidth<=820) side.scrollTo({left:s[1].offsetLeft-40,behavior:'smooth'}); } }); }
  window.onwheel=window.ontouchmove=window.onkeydown=function(){ picked=null; };
  window.onscroll=spy; spy();
  if(location.hash==='#dekoder'&&$('#dekoder')) $('#dekoder').scrollIntoView();
  /* instrukcje: ta sama treść i te same ekrany, co w pomoc/ */
  var token=program.now={}, base=here+'pomoc/';
  if(app.guide&&!E2) fetch(base+app.id+'.json').then(function(r){return r.json();}).then(function(G){
    var li=Math.max(0,G.langs.indexOf(lang)), dir=base+'ekrany/'+app.id+'/'+G.langs[li]+'/';
    return (G.ekrany?fetch(dir+'ekrany.json?v='+G.ekrany).then(function(r){return r.json();}).catch(function(){return {};}):Promise.resolve({})).then(function(E){
      if(program.now!==token) return;
      var T=function(k){ var v=G.t[k]; return v?v[li]:k; }, txt=function(k){ return T(k).replace(/\{([^}]+)\}/g,function(m,x){ return (li?'“':'„')+T(x)+'”'; }); };
      function shot(n,lazy){ var m=E[n], i=el('img','shot'+(m.r<1?' tall':'')); if(lazy) i.loading='lazy'; i.alt=''; i.width=m.w; i.height=Math.round(m.w/m.r); i.src=dir+m.s+'.webp'; return i; }
      var fr=el('iframe'); fr.loading='lazy'; fr.title=t('howTo'); fr.src=base+'?app='+app.id+'&lang='+lang+'&embed=1&theme='+mode();
      var parts=[fr,el('h3','',t('steps'))], cover;
      G.guides.forEach(function(g){ var o=el('ol'), used={}; g.steps.forEach(function(s){ var l=el('li','',txt(s.t)); ['L','R'].forEach(function(k){ var n=s[k]&&s[k].shot; if(n&&E[n]&&!used[E[n].s]){ used[E[n].s]=1; l.append(shot(n,true)); if(!cover||(E[cover].r<1&&E[n].r>=1)) cover=n; } }); o.append(l); }); parts.push(el('details','',[el('summary','',T(g.t)),o])); });
      if(E[COVER[app.id]]) cover=COVER[app.id];
      if(cover) desc.append(shot(cover));
      if(app.id==='iptv') desc.append(el('small','credit','Big Buck Bunny © Blender Foundation, CC BY 3.0'));
      sec('jak',t('howTo'),parts,help); spy();
      if(location.hash.length>1){ var h=document.getElementById(location.hash.slice(1)); if(h) h.scrollIntoView(); }
    });
  }).catch(function(){});
}

function fit(box,n){ var w=box.clientWidth-28, h=box.clientHeight-28, best=[0,1]; for(var c=2,top=w<700?Math.max(4,Math.ceil(n/9)):14;c<=top;c++){ var r=Math.ceil(n/c), s=Math.min(w/c-14,h/r-(w<700?54:58)); if(s>best[0]) best=[s,c]; } box.style.setProperty('--c',best[1]); box.style.setProperty('--s',Math.max(26,Math.min(96,best[0]))+'px'); box.style.setProperty('--f',w<700?'11.5px':'14px'); }
function desktop(D){
  document.title=t('desk')+' – PakerSoft';
  var main=$('main'), games=D.apps.filter(function(a){return a.game;}), web=D.apps.filter(function(a){return !a.game&&a.web;});
  function ico(a){ var x=link(local(a.web)); x.title=tx(a.names)||a.name; x.append(icon(a,x),el('span','',short(a))); return x; }
  var f=el('button'), box=el('i','folder',games.slice(0,4).map(function(g){return icon(g);})); f.append(box,el('span','',t('games')));
  var dl=el('dialog'), gi=el('div','icons',games.map(ico)), x=el('button','btn',t('close')); x.onclick=function(){dl.close();}; dl.append(el('header','',[el('h2','',t('games')),x]),gi); dl.onclick=function(e){ if(e.target===dl) dl.close(); };
  f.onclick=function(){ dl.showModal(); fit(gi,games.length); };
  main.className='icons'; main.replaceChildren.apply(main,web.map(ico).concat(f)); document.querySelectorAll('dialog').forEach(function(z){z.remove();}); document.body.append(dl);
  (window.onresize=function(){ fit(main,web.length+1); if(dl.open) fit(gi,games.length); })();
}

/* pobranie instalatora: od razu mówimy, że system może ostrzec przed nieznanym wydawcą */
document.addEventListener('click',function(e){ var a=e.target.closest&&e.target.closest('a[href]'); if(!a||!/\.(exe|msi|apk)(\?|$)/i.test(a.href)) return; var n=$('#dlnote'); if(n) n.remove(); var x=el('button','','×'); x.setAttribute('aria-label',t('close')); n=el('div','',[link(here+'ostrzezenie/','',t('dlNote')),x]); n.id='dlnote'; n.setAttribute('role','status'); x.onclick=function(){ n.remove(); }; document.body.append(n); });

var DATA;
/* podstrony informacyjne same tłumaczą treść (zdarzenie „jezyk”); te tylko po polsku i angielsku mają ukryty wybór #lang albo przyciski #pl i #en */
function doc(){ document.dispatchEvent(new CustomEvent('jezyk',{detail:lang})); var two=lang==='pl'?'pl':'en', old=$('main #lang'), b=$('main button#'+two); if(old&&old.value!==two){ old.value=two; old.dispatchEvent(new Event('change')); } if(b) b.click(); }
function draw(){ frame(); if(page==='doc') document.readyState==='loading'?document.addEventListener('DOMContentLoaded',doc,{once:true}):doc(); else if(DATA) (page==='home'?home:page==='desk'?desktop:program)(DATA[0],DATA[1]); }
draw();
if(page!=='doc') Promise.all([fetch(here+'apps.json',{cache:'no-cache'}).then(function(r){return r.json();}),fetch(here+'versions.json',{cache:'no-cache'}).then(function(r){return r.json();}).catch(function(){return {};})]).then(function(x){ DATA=x; draw(); }).catch(function(){ root.classList.remove('js'); });   // bez danych zostaje zwykły opis z pliku
})();
