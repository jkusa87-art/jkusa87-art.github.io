(function(root,factory){if(typeof module==='object')module.exports=factory();else root.PakerCore=factory()})(typeof globalThis==='object'?globalThis:this,function(){
const names={en:'File Manager AI by Paker',pl:'Menedżer plików AI by Paker',de:'Dateimanager AI by Paker',fr:'Gestionnaire de fichiers AI by Paker',es:'Gestor de archivos AI by Paker',it:'Gestore file AI by Paker',pt:'Gestor de ficheiros AI by Paker',nl:'Bestandsbeheer AI by Paker',cs:'Správce souborů AI by Paker',sk:'Správca súborov AI by Paker',uk:'Файловий менеджер AI by Paker',ru:'Файловый менеджер AI by Paker',tr:'Dosya Yöneticisi AI by Paker',zh:'AI 文件管理器 by Paker'};
const locale=(choice,system)=>Object.hasOwn(names,choice)?choice:(Object.hasOwn(names,String(system).split('-')[0].toLowerCase())?String(system).split('-')[0].toLowerCase():'en');
const filter=(items,q)=>items.filter(i=>i.name.toLocaleLowerCase().includes(String(q).toLocaleLowerCase())).sort((a,b)=>(a.kind==='folder'?0:1)-(b.kind==='folder'?0:1)||a.name.localeCompare(b.name));
// A workspace contains only session-local, already granted opaque references.
const MAX_TABS=8;
function makeTab(id){return {id,stack:[],items:[],selected:null,marked:new Set(),query:'',sort:'name',scanResult:null};}
function workspace(){return {panes:[{tabs:[makeTab(1)],active:1},{tabs:[makeTab(2)],active:2}],active:0,dual:false,nextId:3};}
function activeTab(w,p=w.active){const pane=w.panes[p];return pane.tabs.find(t=>t.id===pane.active);}
function selectTab(w,p,id){if(![0,1].includes(p)||p===1&&!w.dual||!w.panes[p].tabs.some(t=>t.id===id))return false;w.active=p;w.panes[p].active=id;return true;}
function addTab(w,p=w.active){const pane=w.panes[p];if(!pane||p===1&&!w.dual||pane.tabs.length>=MAX_TABS)return false;const t=makeTab(w.nextId++);pane.tabs.push(t);return selectTab(w,p,t.id);}
function closeTab(w,p,id){const pane=w.panes[p];if(!pane||pane.tabs.length===1)return false;const i=pane.tabs.findIndex(t=>t.id===id);if(i<0)return false;pane.tabs.splice(i,1);if(pane.active===id)pane.active=pane.tabs[Math.min(i,pane.tabs.length-1)].id;return true;}
function setDual(w,enabled){w.dual=Boolean(enabled);if(!w.dual)w.active=0;}
function ordered(items,q,mode='name',language='en'){
 const name=(a,b)=>a.name.localeCompare(b.name,language,{numeric:true,sensitivity:'base'})||a.name.localeCompare(b.name);
 const known=(v)=>Number.isFinite(v)&&v>=0;
 const number=(a,b)=>known(a)?known(b)?b-a:-1:known(b)?1:0;
 return items.filter(i=>i.name.toLocaleLowerCase().includes(String(q).toLocaleLowerCase())).sort((a,b)=>{
  const kind=(a.kind==='folder'?0:1)-(b.kind==='folder'?0:1);if(kind)return kind;
  return (a.kind==='folder'?0:mode==='size'?number(a.size,b.size):mode==='date'?number(a.modified,b.modified):0)||name(a,b);
 });
}
const MAX_BATCH=100;
const validName = name => typeof name==='string' && name.trim()===name && name.length>0 && name.length<=180 && !/[\\/:*?"<>|\x00-\x1f]/.test(name) && !/[. ]$/.test(name) && !/^(con|prn|aux|nul|com[0-9¹²³]|lpt[0-9¹²³])(?:\.|$)/i.test(name);
const filenameKey=name=>String(name).normalize('NFC').toUpperCase();
function planRename(files,items,mode,value){
 if(!Array.isArray(files)||files.length<2||files.length>MAX_BATCH||files.some(f=>f.kind!=='file'||typeof f.id!=='string'||typeof f.name!=='string')||new Set(files.map(f=>f.id)).size!==files.length||!['prefix','suffix','number'].includes(mode)||typeof value!=='string')throw Error('invalid rename plan');
 const occupied=new Set(items.map(f=>filenameKey(f.name))),targets=new Map();
 const rows=files.map((f,i)=>{
  const dot=f.name.lastIndexOf('.'),stem=dot>0?f.name.slice(0,dot):f.name,ext=dot>0?f.name.slice(dot):'';
  const name=mode==='prefix'?value+stem+ext:mode==='suffix'?stem+value+ext:value+String(i+1).padStart(Math.max(2,String(files.length).length),'0')+ext;
  const key=filenameKey(name);targets.set(key,(targets.get(key)||0)+1);
  return {id:f.id,from:f.name,name,key};
 });
 for(const r of rows)r.error=!validName(r.name)||!value?'invalid':occupied.has(r.key)||targets.get(r.key)>1?'conflict':null;
 return {rows,valid:rows.every(r=>!r.error)};
}
function chosenFiles(tab){const marked=tab.marked;if(marked.size)return tab.items.filter(f=>f.kind==='file'&&marked.has(f.id)).slice(0,MAX_BATCH);return tab.selected?.kind==='file'?[tab.selected]:[];}
function makeQueue(files,dest){if(!dest?.id||!Array.isArray(files)||files.length<1||files.length>MAX_BATCH||files.some(f=>f.kind!=='file'||!f.id)||new Set(files.map(f=>f.id)).size!==files.length)throw Error('invalid copy queue');return {dest,entries:files.map(file=>({file,status:'pending'})),running:false};}
async function advanceQueue(q,copy,{shouldStop=()=>false,onChange=()=>{}}={}){
 if(q.running)throw Error('queue running');q.running=true;
 try{for(const entry of q.entries){if(entry.status!=='pending')continue;if(shouldStop())break;entry.status='running';onChange();try{const r=await copy(entry.file.id,q.dest.id);if(r?.status!=='success')throw Error('unverified copy');entry.status='done';}catch{entry.status='failed';onChange();break;}onChange();}}finally{q.running=false;onChange();}return q;
}
const SEARCH_LIMITS=Object.freeze({folders:100,entries:5000,depth:12,results:200});
async function searchTree(rootStack,query,list,{shouldStop=()=>false,...options}={}){
 const limits={...SEARCH_LIMITS,...options},matches=[],seen=new Set(),pending=[{stack:[...rootStack],depth:0}];let visited=0,entries=0,errors=0,partial=false,cancelled=false;
 const q=String(query).trim().toLocaleLowerCase();if(!q||!rootStack.length||q.length>180)throw Error('invalid search');
 while(pending.length){if(shouldStop()){partial=cancelled=true;break;}if(visited>=limits.folders||entries>=limits.entries||matches.length>=limits.results){partial=true;break;}
  const {stack,depth}=pending.shift(),id=stack.at(-1).id;if(seen.has(id)){partial=true;continue;}seen.add(id);visited++;let items;try{items=await list(id);if(!Array.isArray(items))throw Error('invalid listing');}catch{errors++;partial=true;continue;}
  for(const f of items){if(shouldStop()){partial=cancelled=true;break;}if(entries>=limits.entries||matches.length>=limits.results){partial=true;break;}entries++;if(!f||typeof f.name!=='string'||typeof f.id!=='string'||!['file','folder'].includes(f.kind)){errors++;partial=true;continue;}if(f.name.toLocaleLowerCase().includes(q))matches.push({file:f,parent:[...stack]});if(f.kind==='folder'){if(depth<limits.depth&&pending.length+visited<limits.folders)pending.push({stack:[...stack,f],depth:depth+1});else partial=true;}}
 }
 return {matches,visited,entries,errors,partial,cancelled};
}
const capabilities=Object.freeze([{id:'files.search',titleKey:'search',descriptionKey:'search',inputSchema:{type:'object',properties:{query:{type:'string',minLength:1,maxLength:180}},required:['query'],additionalProperties:false},risk:'read',supportedModes:['advisor','executor']}]);
function intent(text){const m=String(text).trim().match(/^(?:find|search|znajdź|szukaj)\s+(.+)$/iu);return m&&m[1].length<=180?{actionId:'files.search',parameters:{query:m[1]}}:null;}
function execute(i,items){if(!i||i.actionId!=='files.search'||!i.parameters||Object.keys(i.parameters).length!==1||typeof i.parameters.query!=='string'||!i.parameters.query.trim()||i.parameters.query.length>180)return {status:'needsInput',messageKey:'unsupported',messageArgs:{}};return {status:'success',messageKey:'search',messageArgs:{count:filter(items,i.parameters.query).length},query:i.parameters.query};}
const LIMITS=Object.freeze({maxFileBytes:256*1024*1024,maxBytes:1024*1024*1024,maxHashes:200});
function folderStats(items){
 const files=items.filter(i=>i.kind==='file'),known=files.filter(i=>Number.isSafeInteger(i.size)&&i.size>=0);
 return {files:files.length,folders:items.filter(i=>i.kind==='folder').length,bytes:known.reduce((sum,i)=>sum+i.size,0),unknown:files.length-known.length,largest:known.slice().sort((a,b)=>b.size-a.size).slice(0,5)};
}
async function duplicates(items,hash,opts={}){
 const limits={...LIMITS,...opts}, groups=new Map(), buckets=new Map(),seen=new Set();
 let checked=0,skipped=0,errors=0,bytes=0,cancelled=false;
 for(const f of items){
  if(f.kind!=='file'||seen.has(f.id))continue;seen.add(f.id);
  if(!Number.isSafeInteger(f.size)||f.size<0){skipped++;continue;}
  if(f.size===0)continue;
  const list=buckets.get(f.size)||[];list.push(f);buckets.set(f.size,list);
 }
 for(const [size,list] of buckets){
  if(list.length<2)continue;
  if(size>limits.maxFileBytes){skipped+=list.length;continue;}
  for(const file of list){
   if(typeof opts.shouldStop==='function'&&opts.shouldStop()){cancelled=true;skipped++;continue;}
   if(checked+errors>=limits.maxHashes||bytes+size>limits.maxBytes){skipped++;continue;}
   bytes+=size;
   try{
    const r=await hash(file.id);
    if(!r||r.bytes!==size||typeof r.sha256!=='string'||!/^[0-9a-f]{64}$/.test(r.sha256))throw Error('invalid hash result');
    checked++;
    const key=size+':'+r.sha256,group=groups.get(key)||[];group.push(file);groups.set(key,group);
   }catch{errors++;}
  }
 }
 return {groups:[...groups.values()].filter(g=>g.length>1),checked,skipped,errors,bytes,cancelled};
}
// Read-only bounded preview; never infer a renderable MIME type from file contents.
function previewSpec(name){
 const ext=String(name).toLowerCase().split('.').pop();
 if(!String(name).includes('.'))return null;
 if(/^(txt|log|csv|tsv|md|json|xml|ini|cfg|yaml|yml|html|htm)$/.test(ext))return {kind:'text',limit:262144};
 if(/^(png|jpg|jpeg)$/.test(ext))return {kind:ext==='png'?'png':'jpeg',limit:1048576};
 return null;
}
function decodePreview(name,result){
 const spec=previewSpec(name);
 if(!spec||!result||!Number.isSafeInteger(result.bytes)||result.bytes<0||result.bytes>spec.limit||typeof result.base64!=='string'||result.base64.length!==Math.ceil(result.bytes/3)*4||!/^[A-Za-z0-9+/]*={0,2}$/.test(result.base64))throw Error('invalid preview');
 const raw=atob(result.base64);if(raw.length!==result.bytes||btoa(raw)!==result.base64)throw Error('invalid data');
 const b=Uint8Array.from(raw,c=>c.charCodeAt(0)),v=new DataView(b.buffer);
 if(spec.kind==='text'){
  const value=new TextDecoder('utf-8',{fatal:true}).decode(b);
  if(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(value))throw Error('binary text');
  return {kind:'text',value};
 }
 let width=0,height=0;
 if(spec.kind==='png'){
  if(b.length<33||![137,80,78,71,13,10,26,10].every((x,i)=>b[i]===x)||v.getUint32(8)!==13||raw.slice(12,16)!=='IHDR')throw Error('invalid PNG');
  width=v.getUint32(16);height=v.getUint32(20);
  let p=8,ended=false,hasData=false;
  while(p+12<=b.length){const n=v.getUint32(p),type=raw.slice(p+4,p+8);if(n>b.length-p-12||['acTL','fcTL','fdAT'].includes(type))throw Error('invalid or animated PNG');if(type==='IDAT')hasData=true;p+=12+n;if(type==='IEND'){ended=n===0&&p===b.length;break;}}
  if(!ended||!hasData)throw Error('incomplete PNG');
 }else{
  if(b.length<12||b[0]!==255||b[1]!==216||b.at(-2)!==255||b.at(-1)!==217)throw Error('invalid JPEG');
  let p=2;
  while(p<b.length){if(b[p++]!==255)throw Error('invalid JPEG marker');while(b[p]===255)p++;const marker=b[p++];if(marker===218)break;if(p+2>b.length)throw Error('invalid JPEG');const n=v.getUint16(p);if(n<2||p+n>b.length)throw Error('invalid JPEG segment');
   if(marker===192||marker===194){if(n<8||width||height)throw Error('invalid JPEG dimensions');height=v.getUint16(p+3);width=v.getUint16(p+5);}
   else if(marker>=192&&marker<=207&&![196,200,204].includes(marker))throw Error('unsupported JPEG frame');
   p+=n;
  }
 }
 if(!width||!height||width>4096||height>4096||width*height>8000000)throw Error('image dimensions');
 return {kind:'image',value:'data:image/'+spec.kind+';base64,'+result.base64,width,height};
}
// SDK capability IDs only. The host converts the extension of a deliberately selected file;
// never send paths, filenames, content, identifiers, or history to this adapter.
const fileTypes=Object.freeze({
 pdf:'pdf-read',doc:'documents',docx:'documents',odt:'documents',xls:'documents',xlsx:'documents',ods:'documents',ppt:'documents',pptx:'documents',odp:'documents',
 zip:'archive','7z':'archive',rar:'archive',tar:'archive',gz:'archive',
 jpg:'photo-edit',jpeg:'photo-edit',png:'photo-edit',webp:'photo-edit',heic:'photo-edit'
});
const catalog=typeof module==='object'?require('./catalog.js'):globalThis.PakerCatalog;
const activeProfiles=Object.freeze({
 documents:'office','pdf-read':'office','pdf-edit':'office','photo-edit':'photo',
 archive:'home','disk-health':'service',hardware:'service',partition:'service',
 record:'video','video-play':'video','video-edit':'video','audio-edit':'video',code:'developer',games:'games'
});
const groups=Object.freeze({
 office:['documents','pdf-read','pdf-edit','pdf-print','scan'],
 photo:['photo-edit','scan'],archive:['archive'],
 service:['disk-health','partition','hardware','repair','network','backup','battery'],
 media:['record','video-stream','radio']
});
function profilesFor(capability){
 return typeof capability==='string'&&Object.hasOwn(activeProfiles,capability)?[activeProfiles[capability]]:[];
}
function catalogFor(platform,group='all'){
 if(!['android','windows'].includes(platform)||typeof group!=='string')return [];
 if(group!=='all'&&!Object.hasOwn(groups,group))return [];
 return catalog.filter(a=>a[platform]&&(group==='all'||groups[group].includes(a.capability)));
}
function taskChoices(capability,platform){
 if(typeof capability!=='string'||!Object.values(fileTypes).includes(capability))return {direct:[],related:[]};
 const related=capability==='pdf-read'?'pdf-edit':capability==='documents'?'pdf-print':null;
 const rows=catalogFor(platform);
 return {direct:rows.filter(a=>a.capability===capability).map(a=>a.id),
         related:rows.filter(a=>a.capability===related).map(a=>a.id)};
}
function taskRecommendations(capability,platform='windows'){
 const {direct,related}=taskChoices(capability,platform);
 return direct.concat(related);
}
// Same wire format as Paker.Intelligence.SmartWorkspace.EncodePack.
// Never accept paths, commands, download URLs or any other metadata.
function encodePack(ids,platform){
 const allowed=new Set(catalogFor(platform).map(a=>a.id));
 if(!Array.isArray(ids)||ids.length===0||ids.length>allowed.size||
    new Set(ids).size!==ids.length||Array.from(ids).some(id=>!allowed.has(id)))throw Error('Invalid pack IDs');
 return JSON.stringify({format:1,apps:Array.from(ids)});
}
function validatePack(payload,platform){
 if(typeof payload!=='string'||payload.length>4096)throw Error('Invalid pack size');
 const canonical=encodePack(JSON.parse(payload)?.apps,platform);
 if(payload!==canonical)throw Error('Invalid pack format');
 return canonical;
}
function fileCapability(extension){
 if(typeof extension!=='string'||!/^([a-z0-9]{1,8})$/i.test(extension))return null;
 const key=extension.toLowerCase();return Object.hasOwn(fileTypes,key)?fileTypes[key]:null;
}
function createTaskPreferences(platform='windows'){
 let enabled=false,counts=Object.create(null);
 return Object.freeze({
  get enabled(){return enabled;},
  // Explicit session opt-in. Disable immediately clears the session.
  setEnabled(approved){enabled=approved===true;if(!enabled)counts=Object.create(null);},
  reset(){counts=Object.create(null);},
  record(capability){if(!enabled||!taskRecommendations(capability,platform).length)return false;counts[capability]=Math.min(100,(counts[capability]||0)+1);return true;},
  hints(){return Object.keys(counts).filter(cap=>counts[cap]>=2).sort((a,b)=>counts[b]-counts[a]||a.localeCompare(b,'en')).map(cap=>({capability:cap,requests:counts[cap],apps:taskRecommendations(cap,platform)}));}
 });
}
return {catalogFor,profilesFor,taskChoices,encodePack,validatePack,fileCapability,taskRecommendations,createTaskPreferences,validName,filenameKey,planRename,previewSpec,decodePreview,names,locale,filter,capabilities,intent,execute,folderStats,duplicates,LIMITS,workspace,activeTab,selectTab,addTab,closeTab,setDual,ordered,MAX_TABS,MAX_BATCH,chosenFiles,makeQueue,advanceQueue,searchTree,SEARCH_LIMITS};
});
