(function(root,factory){if(typeof module==='object')module.exports=factory();else root.PakerCore=factory()})(typeof globalThis==='object'?globalThis:this,function(){
const names={en:'File Manager AI by Paker',pl:'Menedżer plików AI by Paker',de:'Dateimanager AI by Paker',fr:'Gestionnaire de fichiers AI by Paker',es:'Gestor de archivos AI by Paker',it:'Gestore file AI by Paker',pt:'Gestor de ficheiros AI by Paker',nl:'Bestandsbeheer AI by Paker',cs:'Správce souborů AI by Paker',sk:'Správca súborov AI by Paker',uk:'Файловий менеджер AI by Paker',ru:'Файловый менеджер AI by Paker',tr:'Dosya Yöneticisi AI by Paker',zh:'AI 文件管理器 by Paker'};
const locale=(choice,system)=>Object.hasOwn(names,choice)?choice:(Object.hasOwn(names,String(system).split('-')[0].toLowerCase())?String(system).split('-')[0].toLowerCase():'en');
const filter=(items,q)=>items.filter(i=>i.name.toLocaleLowerCase().includes(String(q).toLocaleLowerCase())).sort((a,b)=>(a.kind==='folder'?0:1)-(b.kind==='folder'?0:1)||a.name.localeCompare(b.name));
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
return {names,locale,filter,capabilities,intent,execute,folderStats,duplicates,LIMITS};
});
