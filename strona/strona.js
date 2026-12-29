/* pakersoft.com: strona główna, podstrony programów (programy/…) i pulpit. Dane: apps.json, versions.json, pomoc/ oraz strona/dane.js (robi je scripts/strona.py). */
(function(){
'use strict';
var NAMES=['Polski','English','Deutsch','Français','Español','Italiano','Português','Nederlands','Čeština','Slovenčina','Українська','Русский','Türkçe','中文'];
var here=document.currentScript.src.replace(/strona\/strona\.js.*$/,''), GH='https://github.com/', page=document.body.dataset.page, q=new URLSearchParams(location.search);
function store(k,v){ try{ if(v===undefined) return localStorage.getItem(k); localStorage.setItem(k,v); }catch(e){ return null; } }
var lang=[store('lang')].concat(navigator.languages||[navigator.language]).map(function(x){return String(x||'').slice(0,2).toLowerCase();}).find(function(x){return CODES.indexOf(x)>=0;})||'en';
var root=document.documentElement, $=function(s){return document.querySelector(s);};
function t(k){ var a=UI[k]; return a[CODES.indexOf(lang)]||a[1]; }
function tx(o){ return !o?'':typeof o==='string'?o:o[lang]||o.en||o.pl||''; }
function el(tag,cls,kids){ var e=document.createElement(tag); if(cls) e.className=cls; [].concat(kids==null?[]:kids).forEach(function(k){ e.append(k); }); return e; }
function link(href,cls,kids){ var a=el('a',cls,kids); a.href=href; return a; }
function local(u){ return u&&u.replace(/^https:\/\/(pakersoft\.com|jkusa87-art\.github\.io)\//,here); }
var P={windows:'M3 4h18v12H3zM9 20h6M12 16v4',android:'M7 2.5h10v19H7zM11 18.5h2',linux:'M3 4h18v16H3zM7 9l3 3-3 3M12.5 15H17',mac:'M5 5h14v10H5zM2 19h20',web:'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18zM3 12h18M12 3c5 5 5 13 0 18M12 3c-5 5-5 13 0 18',store:'M4 8h16l-1 13H5zM8 8a4 4 0 0 1 8 0',back:'M15 5l-7 7 7 7',theme:'M12 3a9 9 0 1 0 0 18zM12 3a9 9 0 0 1 0 18',down:'M12 4v11M7 11l5 5 5-5M5 20h14',box:'M12 2 22 7v10l-10 5-10-5V7zM2 7l10 5 10-5M12 12v10M7 4.5l10 5'};
function ic(k,cls){ var n='http://www.w3.org/2000/svg', s=document.createElementNS(n,'svg'), p=document.createElementNS(n,'path'); s.setAttribute('viewBox','0 0 24 24'); s.setAttribute('class','ic'); s.setAttribute('aria-hidden','true'); p.setAttribute('d',P[k]); s.append(p); return s; }
function named(app){ var n=tx(app.names)||app.name, m=/^(.+) by Paker$/.exec(n); return m&&m[1]!=='Paker'?[m[1]+' ',el('span','by','by Paker')]:[n.replace(/^Paker by Paker$/,'Paker')]; }
function short(app){ return (tx(app.names)||app.name).replace(/ by Paker$/,''); }
function href(app){ var s=SITE_DATA.slug[app.id]; return s?here+'programy/'+s+'/':local(app.web); }
function icon(app,host){ var i=el('img'); i.src=local(app.icon); i.alt=''; i.loading='lazy';
  if(app.anim&&host&&!matchMedia('(prefers-reduced-motion: reduce)').matches){ var still=i.src; host.addEventListener('mouseenter',function(){ i.src=local(app.anim)+'?t='+Date.now(); }); host.addEventListener('mouseleave',function(){ i.src=still; }); i.addEventListener('error',function(){ if(i.src!==still) i.src=still; }); }
  return i; }
function tile(app){ var a=link(href(app),'tile'); a.style.setProperty('--h',SITE_DATA.hue[app.id]||25); a.append(icon(app,a),el('div','',[el('strong','',named(app)),el('span','tag',tx(app.tagline))])); return a; }
function os(){ var u=navigator.userAgent; return /android/i.test(u)?'android':/iphone|ipad/i.test(u)?'':/windows/i.test(u)?'windows':/mac os x/i.test(u)?'mac':/linux|cros/i.test(u)?'linux':''; }
function files(app,ver){
  var o=[], d=app.downloads||{}, v=(ver.apps||ver)[app.id]||{}, u=function(repo,n,k){ if(n.indexOf('{version}')<0) return GH+repo+'/releases/latest/download/'+n; var want=n.replace('{version}',v.version||''), x=(v.files||{})[k]||''; return v.version&&x.indexOf(GH+repo+'/releases/download/')===0&&x.split('/').pop()===want?x:GH+repo+'/releases/latest'; };
  if(app.asset) o.push(['windows','Windows','10 / 11',u(app.repo,app.asset,'windows')]);
  if(app.android&&(app.android.repo||app.repo)){ var r=app.android.repo||app.repo; o.push(['android',/^TVs/.test((app.platforms||{}).en||'')?'Android TV':'Android','APK',app.android.asset?u(r,app.android.asset,'android'):GH+r+'/releases/latest']); }
  if(app.sitePage&&!o.length&&/windows/i.test((app.platforms||{}).en||'')) o.push(['windows','Windows','10 / 11',local(app.web)]);   // plik i opis na osobnej stronie programu
  if(d.linux) o.push(['linux','Linux','AppImage',u(app.repo,d.linux)]);
  if(d['mac-arm']) o.push(['mac','macOS','Apple M1, M2…',u(app.repo,d['mac-arm'])]);
  if(d['mac-x86']) o.push(['mac','macOS','Intel',u(app.repo,d['mac-x86'])]);
  var old=[['windows-old',/-Windows7\.exe$/.test(d['windows-old']||'')?'Windows 7, 8, 8.1':'Windows XP, 7, 8',/-Windows7\.exe$/.test(d['windows-old']||'')?'+ 32-bit':''],['windows-portable','Windows 10 / 11','Portable'],['windows-old-portable','Windows XP, 7, 8','Portable']].filter(function(x){return d[x[0]];}).map(function(x){ return ['windows',x[1],x[2],u(app.repo,d[x[0]]),x[0]]; });
  return {now:o,old:old,version:v.version};
}
function oldWindows(){ var u=navigator.userAgent||''; return /Windows NT [56]\./.test(u)||/Windows NT 10/.test(u)&&!/Win64|WOW64|ARM/i.test(u); }
function row(f,mine){ return link(f[3],mine?'mine':'',[ic(f[0]),el('span','',[el('b','',f[1]),el('small','',f[2])])]); }

function frame(){
  root.lang=lang;
  var menu=[['','apps','home'],['pulpit/','desk','desk'],['tv/','tvPage'],['#contact','contact']].map(function(x){ var a=link(here+x[0],'',t(x[1])); if(page===x[2]) a.setAttribute('aria-current','page'); return a; });
  var th=el('button','',ic('theme')); th.id='theme'; th.title=t('dark'); th.setAttribute('aria-label',t('dark')); th.onclick=function(){ store('theme',root.classList.toggle('dark')?'dark':'light'); var f=$('iframe'); if(f) f.src=f.src.replace(/theme=\w+/,'theme='+mode()); };
  var s=el('select','',CODES.map(function(c,i){ var o=el('option','',NAMES[i]); o.value=c; return o; })); s.value=lang; s.setAttribute('aria-label',t('language')); s.onchange=function(){ lang=s.value; store('lang',lang); draw(); };
  $('.top').replaceChildren(el('div','wrap',[link(here,'brand',[ic('box'),'PakerSoft']),el('nav','',menu),el('div','tools',[th,s])]));
  var f=$('footer'); if(f) f.replaceChildren(el('div','wrap',[el('strong','','PakerSoft'),link(here+'#manager','',t('mgr')),link(here+'ostrzezenie/','',t('installWarn')),link(here+'release-status/','',t('releaseStatus')),link(here+'feedback/index.html#lang='+lang,'',t('help')),link(here+'#help','',t('privacy')),link(GH+'jkusa87-art?tab=repositories','','GitHub')]));
}
function mode(){ return root.classList.contains('dark')?'dark':'light'; }

function tabOf(id){ return id==='biuro'?'biurowe':id; }   // stary adres zakładki
function home(D){
  var main=$('main'), tabs=el('nav','tabs'), grid=el('div','tiles'), none=el('p','',t('empty')), inp=el('input'); none.hidden=true;
  tabs.setAttribute('aria-label',t('cats')); inp.id='q'; inp.type='search'; inp.placeholder=t('search'); inp.setAttribute('aria-label',t('search'));
  document.title=t('title');
  var norm=function(x){ return x.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ł/g,'l'); };
  var asked=D.apps.find(function(x){return x.id===q.get('app');}), cur=home.cur||(asked||D.sections.find(Boolean)).section||D.sections[0].id;
  function show(){
    var w=norm(inp.value.trim()), h=location.hash.slice(1), s=D.sections.find(function(s){return tabOf(s.id)===h||s.id===h;}); if(s) cur=s.id; var id=cur;
    var a=D.apps.filter(function(x){ return w?norm([tx(x.names),x.name,tx(x.tagline),tx(x.description),tx(x.about)].join(' ')).indexOf(w)>=0:x.section===id; });
    grid.replaceChildren.apply(grid,a.map(tile)); grid.classList.toggle('small',!w&&id==='rozrywka'); none.hidden=!!a.length; home.cur=cur;
    Array.from(tabs.children).forEach(function(x){ x.setAttribute('aria-current',!w&&x.hash==='#'+tabOf(id)); });
  }
  D.sections.forEach(function(s){ var a=link('#'+tabOf(s.id),'',tx(s.name)); a.onclick=function(e){ e.preventDefault(); inp.value=''; history.replaceState(null,'',a.hash); show(); }; tabs.append(a); });
  inp.oninput=show;
  var x0,y0; grid.ontouchstart=function(e){ x0=e.touches[0].clientX; y0=e.touches[0].clientY; }; grid.ontouchend=function(e){ var dx=e.changedTouches[0].clientX-x0, dy=e.changedTouches[0].clientY-y0; if(inp.value||Math.abs(dx)<70||Math.abs(dx)<2*Math.abs(dy)) return; var b=Array.from(tabs.children), n=b.findIndex(function(z){return z.getAttribute('aria-current')==='true';})+(dx<0?1:-1); if(b[n]){ b[n].click(); tabs.scrollTo({left:b[n].offsetLeft-60,behavior:'smooth'}); } };   // palcem w bok: następna kategoria
  var mg=el('div','mgr'), pic=el('img'); pic.src=here+'img/menedzer.png'; pic.alt='';
  mg.id='manager'; mg.append(pic,el('div','',[el('h2','',t('mgr')),el('p','',t('mgrTag')+': '+[t('mgr1'),t('mgr2'),t('mgr3')].join(' '))]),el('div','acts',[['windows','Windows',oldWindows()?'Windows7.exe':'Windows.exe'],['android','Android','Android.apk']].map(function(x){ return link(GH+'jkusa87-art/Paker-Menedzer/releases/latest/download/Paker-Menedzer-'+x[2],'btn'+((os()==='android')===(x[0]==='android')?' primary':''),[ic(x[0]),x[1]]); })));
  var priv=el('details','',[el('summary','',t('privacy')),el('div','privs',[link(here+'feedback/privacy.html','link','PakerSoft')].concat(D.apps.filter(function(a){return a.privacy;}).sort(function(a,b){return short(a).localeCompare(short(b),lang);}).map(function(a){ return link(a.privacy,'link',short(a)); })))]); priv.id='help';
  var info=el('div','info',[el('section','',[el('h2','',t('about')),el('p','',t('intro')),priv]),el('section','',[el('h2','',t('contact')),el('p','',t('contactIntro')),el('div','acts',[link(here+'feedback/index.html#lang='+lang,'btn',t('contactVoice')),link('mailto:pakersoft@gmail.com','btn','pakersoft@gmail.com')])])]); info.firstChild.id='about'; info.lastChild.id='contact';
  main.replaceChildren(el('div','intro',[el('h1','',t('sub')),el('p','',t('lead'))]),el('div','find',[tabs,inp]),grid,none,mg,info); show();
  function jump(){ var e=/^#(manager|about|contact|help|catalog)$/.test(location.hash)&&document.getElementById(location.hash.slice(1)==='catalog'?'q':location.hash.slice(1)); if(!e) return; if(e===priv) e.open=true; e.scrollIntoView(); }
  window.onhashchange=function(){ show(); jump(); }; jump();
}

function program(D,V){
  var app=D.apps.find(function(a){return a.id===document.body.dataset.app;}); if(!app) return;
  var main=$('main'), F=files(app,V), me=os(), first=me==='windows'&&oldWindows()&&F.old.find(function(f){return /old/.test(f[4]);})||F.now.find(function(f){return f[0]===me;}), web=local(app.web), plain=tx(app.names)||app.name;
  document.title=plain+' – '+tx(app.tagline);
  var acts=el('div','acts'); 
  if(first&&!(me==='mac')) acts.append(link(first[3],'btn primary',[ic('down'),t('download')+' · '+first[1]])); else if(F.now.length) acts.append(link('#pobierz','btn primary',[ic('down'),t('download')]));
  var webName=app.id==='tv-samsung-lg'?t('howTo'):t('openWeb');
  if(web) acts.append(link(web,'btn'+(acts.firstChild?'':' primary'),[ic('web'),webName]));
  var top=el('div','head'); top.style.setProperty('--h',SITE_DATA.hue[app.id]||25);
  top.append(icon(app,top),el('div','',[el('h1','',named(app)),el('p','',tx(app.tagline)),acts,el('small','',[F.version?t('ver')+' '+F.version:'',tx(app.platforms)].filter(Boolean).join(' · '))]));
  var side=el('nav','side'), body=el('div'), secs=[];
  function sec(id,title,kids,at){ var s=el('section','',[el('h2','',title)].concat(kids)); s.id=id; var a=link('#'+id,'',title); if(at){ body.insertBefore(s,at); side.insertBefore(a,side.querySelector('[href="#'+at.id+'"]')); } else { body.append(s); side.append(a); } var pair=[s,a]; a.onclick=function(){ picked=pair; }; secs.push(pair); return s; }
  /* opis */
  var d=tx(app.description), ab=tx(app.about), desc=sec('opis',t('desc'),[el('p','lead',d)].concat(ab&&ab!==d?[el('p','',ab)]:[]));
  var I=window.PROGRAM_INFO&&(PROGRAM_INFO[lang]||PROGRAM_INFO.en);   // dłuższy opis z scripts/opisy.txt
  if(I){ if(I.can.length) desc.append(el('h3','',t('can')),el('ul','feats',I.can.map(function(x){return el('li','',x);}))); if(I.know.length) desc.append(el('h3','',t('know')),el('ul','know',I.know.map(function(x){return el('li','',x);}))); }
  /* pobieranie */
  var kids=[], get=el('div','get'); F.now.forEach(function(f){ get.append(row(f,f===first&&me!=='mac')); });
  if(web) get.append(row(['web',webName,app.id==='tv-samsung-lg'?'Samsung · LG':t('noInst'),web],!F.now.length));
  if(/^(radio|iptv|video)$/.test(app.id)) get.append(row(['web','Samsung · LG','TV',here+(app.id==='video'?'wideo':app.id)+'-tv/']));
  if(app.store) get.append(row(['store','Microsoft Store','Windows 10 / 11',app.store]));
  kids.push(get);
  if(F.old.length){ var ol=el('div','get'); F.old.forEach(function(f){ ol.append(row(f)); }); kids.push(el('details','',[el('summary','',t('older')),el('div','',ol)])); }
  var more=el('div','list'); if(app.repo) more.append(link(GH+app.repo+'/releases','link',t('gh')));
  if(app.android&&/^jkusa87-art\/[\w.-]+$/i.test(app.repo||'')&&/^v\d+\.\d+(\.\d+){0,2}$/.test(app.legacyAndroidTag||'')) more.append(link(GH+app.repo+'/releases/tag/'+app.legacyAndroidTag,'link',t('legacyAndroid').replace('{tag}',app.legacyAndroidTag)));
  if(F.now.length) more.append(link(here+'ostrzezenie/','link',t('installWarn')));
  kids.push(more); sec('pobierz',t('download'),kids);
  /* pomoc */
  var fb=link(here+'feedback/index.html#app='+app.id+'&lang='+lang,'btn primary',t('reportApp')), hl=el('div','list',[fb]);
  if(app.privacy) hl.append(link(app.privacy,'link',t('privacy')));
  var help=sec('pomoc',t('help'),[el('p','',t('feedbackHint')+'.'),hl]);
  var sim=el('div','tiles small'); D.apps.filter(function(a){return a.section===app.section&&a!==app&&!a.game;}).slice(0,6).forEach(function(a){ sim.append(tile(a)); });
  if(sim.firstChild) sec('podobne',t('more'),[sim]);
  main.replaceChildren(link(here+'#'+tabOf(app.section),'back',[ic('back'),t('all')]),top,el('div','cols',[side,body]));
  var picked=null;   // po kliknięciu w menu zaznaczenie zostaje na wybranym punkcie
  if(app.id==='tv-samsung-lg'){ var tv=el('div','get'); [['radio','radio-tv/'],['iptv','iptv-tv/'],['video','wideo-tv/']].forEach(function(x){ var a=D.apps.find(function(z){return z.id===x[0];}); if(a) tv.append(row(['web',short(a),'Samsung · LG',here+x[1]])); }); sec('jak',t('howTo'),[tv],help); }   // każda ma własną instrukcję instalacji
  function spy(){ var y=innerWidth<=820?150:120, cur=secs[0]; secs.slice().sort(function(a,b){return a[0].offsetTop-b[0].offsetTop;}).forEach(function(s){ if(s[0].getBoundingClientRect().top<=y) cur=s; });
    if(innerHeight+scrollY>=root.scrollHeight-4) cur=secs.slice().sort(function(a,b){return b[0].offsetTop-a[0].offsetTop;})[0];
    if(picked) cur=picked;
    secs.forEach(function(s){ var on=s===cur; if(s[1].getAttribute('aria-current')!==String(on)){ s[1].setAttribute('aria-current',on); if(on&&innerWidth<=820) side.scrollTo({left:s[1].offsetLeft-40,behavior:'smooth'}); } }); }
  window.onwheel=window.ontouchmove=window.onkeydown=function(){ picked=null; };
  window.onscroll=spy; spy();
  /* instrukcje: ta sama treść i te same ekrany, co w pomoc/ */
  var token=program.now={}, base=here+'pomoc/';
  if(app.guide) fetch(base+app.id+'.json').then(function(r){return r.json();}).then(function(G){
    var li=Math.max(0,G.langs.indexOf(lang)), dir=base+'ekrany/'+app.id+'/'+G.langs[li]+'/';
    return (G.ekrany?fetch(dir+'ekrany.json?v='+G.ekrany).then(function(r){return r.json();}).catch(function(){return {};}):Promise.resolve({})).then(function(E){
      if(program.now!==token) return;
      var T=function(k){ var v=G.t[k]; return v?v[li]:k; }, txt=function(k){ return T(k).replace(/\{([^}]+)\}/g,function(m,x){ return (li?'“':'„')+T(x)+'”'; }); };
      function shot(n,lazy){ var m=E[n], i=el('img','shot'+(m.r<1?' tall':'')); if(lazy) i.loading='lazy'; i.alt=''; i.width=m.w; i.height=Math.round(m.w/m.r); i.src=dir+m.s+'.webp'; return i; }
      var fr=el('iframe'); fr.loading='lazy'; fr.title=t('howTo'); fr.src=base+'?app='+app.id+'&lang='+lang+'&embed=1&theme='+mode();
      var parts=[fr,el('h3','',t('steps'))], cover;
      G.guides.forEach(function(g){ var o=el('ol'), used={}; g.steps.forEach(function(s){ var l=el('li','',txt(s.t)); ['L','R'].forEach(function(k){ var n=s[k]&&s[k].shot; if(n&&E[n]&&!used[E[n].s]){ used[E[n].s]=1; l.append(shot(n,true)); if(!cover||(E[cover].r<1&&E[n].r>=1)) cover=n; } }); o.append(l); }); parts.push(el('details','',[el('summary','',T(g.t)),o])); });
      if(cover) desc.append(shot(cover));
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
function draw(){ frame(); if(DATA) (page==='home'?home:page==='desk'?desktop:program)(DATA[0],DATA[1]); }
draw();
Promise.all([fetch(here+'apps.json',{cache:'no-cache'}).then(function(r){return r.json();}),fetch(here+'versions.json',{cache:'no-cache'}).then(function(r){return r.json();}).catch(function(){return {};})]).then(function(x){ DATA=x; draw(); }).catch(function(){ root.classList.remove('js'); });   // bez danych zostaje zwykły opis z pliku
})();
