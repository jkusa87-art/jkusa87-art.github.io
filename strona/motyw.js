/* Jeden motyw na całej pakersoft.com, ustawiany, zanim cokolwiek się narysuje. Wybór ze strony (localStorage „theme”; bez wyboru – jak w systemie)
   trafia do pamięci programów w przeglądarce, bo są pod tym samym adresem. Zmiana zrobiona w programie wraca na stronę. */
(function(){
var r=document.documentElement,q=new URLSearchParams(location.search),mq=matchMedia('(prefers-color-scheme: dark)');
function get(k){try{return localStorage.getItem(k);}catch(e){return null;}}
function put(k,v){try{if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v);}catch(e){}}
function json(k){try{var o=JSON.parse(get(k));return o&&typeof o==='object'?o:{};}catch(e){return {};}}
function ok(v){return v==='light'||v==='dark'?v:'system';}
function real(v){return v==='system'?(mq.matches?'dark':'light'):v;}
function field(key,name,toApp,fromApp){return {id:key,read:function(){return fromApp(json(key)[name]);},write:function(v){var o=json(key);o[name]=toApp(v);put(key,JSON.stringify(o));}};}
function pdf(v){return v==='system'?'auto':v;}
var apps=[
  {id:'paker-theme',read:function(){return ok(get('paker-theme'));},write:function(v){put('paker-theme',v);}},   // większość programów: wspolne/paker-theme.js
  field('paker.reader.settings','theme',pdf,ok),field('paker.editor.settings','theme',pdf,ok),
  field('paker-battery-settings','dark',function(v){return real(v)==='dark';},function(v){return v?'dark':'light';})
];
function share(){var v=ok(get('theme')),last={};apps.forEach(function(a){if(a.read()!==v)a.write(v);last[a.id]=a.read();});put('theme-sync',JSON.stringify(last));}
function show(){r.classList.toggle('dark',real(ok(get('theme')))==='dark');}
r.classList.add('js');
if(q.get('embed')){r.classList.add('embed');r.classList.toggle('dark',q.get('theme')==='dark');return;}   // w okienku programu motyw podaje program
var last=json('theme-sync');
apps.forEach(function(a){var v=a.read();if(last[a.id]&&v!==last[a.id])put('theme',v==='system'?null:v);});
share();show();
mq.addEventListener&&mq.addEventListener('change',function(){share();show();});
addEventListener('storage',function(e){if(e.key==='theme'){show();}});
addEventListener('pageshow',function(e){if(e.persisted)show();});
window.pakerMotyw=function(v){put('theme',v);share();show();};
})();
