const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const os=require('node:os');
const path=require('node:path');
const C=require('../shared/core.js');
const catalog=require('../shared/catalog.js');
const {savePack}=require('../desktop/pack.cjs');

test('catalog, capability and platform filters do not conflate related tools',()=>{
 assert.deepEqual(C.taskChoices('pdf-read','android'),{direct:['pdf-reader'],related:['pdf-editor']});
 assert.deepEqual(C.taskChoices('documents','windows'),{direct:['office'],related:['print-to-pdf']});
 assert.deepEqual(C.taskChoices('archive','android'),{direct:['paker'],related:[]});
 assert.deepEqual(C.taskChoices('__proto__','windows'),{direct:[],related:[]});
 assert.deepEqual(C.catalogFor('ios'),[]);
 assert.deepEqual(C.catalogFor('windows','constructor'),[]);
 assert.equal(new Set(catalog.map(a=>a.id)).size,catalog.length);
 for(const app of catalog)for(const lang of Object.keys(C.names))assert.ok(app.names[lang]?.trim());
 for(const platform of ['windows','android']){
  const ids=C.catalogFor(platform,'service').map(a=>a.id);
  assert.equal(ids.includes('partition-tools'),platform==='windows');
  assert.equal(ids.includes('phone-backup'),platform==='android');
  assert.ok(ids.includes('hardcheck'));
 }
 assert.deepEqual(C.profilesFor('pdf-read'),['office']);
 assert.deepEqual(C.profilesFor('partition'),['service']);
 assert.deepEqual(C.profilesFor('archive'),['home']);
 assert.deepEqual(C.profilesFor('video-edit'),['video']);
 assert.deepEqual(C.profilesFor('unknown'),[]);
});
test('pack wire format is canonical and cannot carry filenames, URLs, history or commands',()=>{
 const data=C.encodePack(['office','paker'],'windows');
 assert.equal(data,'{"format":1,"apps":["office","paker"]}');
 assert.equal(C.validatePack(data,'android'),data);
 for(const ids of [[],['office','office'],['Office'],['../x'],['C:/private.docx'],['https://example.org'],['__proto__'],['constructor'],['unknown'],null,42,[{}],['partition-tools'],['office',null],new Array(1)])
  assert.throws(()=>C.encodePack(ids,'android'));
 for(const text of ['{}',null,'xxx',' '.repeat(4097),data.replace('1','2'),data.replace('1','1,"format":1'),data+' ',data.replace('1','1,"path":"private"'),data.replace('1','1,"url":"x"')])
  assert.throws(()=>C.validatePack(text,'windows'));
});
test('Windows native pack writer requires a chosen new destination and preserves existing files',async()=>{
 const folder=await fs.mkdtemp(path.join(os.tmpdir(),'paker-pack-'));
 const filePath=path.join(folder,'workspace.pakerpack.json');
 const data=C.encodePack(['pdf-reader','office'],'windows');
 try{
  let calls=0;
  const choose=async()=>{calls++;return {canceled:false,filePath}};
  await assert.rejects(savePack('{"format":1,"apps":["phone-backup"]}',choose));
  assert.equal(calls,0);
  assert.deepEqual(await savePack(data,async()=>({canceled:true})),{status:'cancelled'});
  await assert.rejects(savePack(data,async()=>({canceled:false,filePath:filePath+'.exe'})));
  assert.deepEqual(await fs.readdir(folder),[]);
  assert.deepEqual(await savePack(data,choose),{status:'saved'});
  await assert.rejects(savePack(C.encodePack(['paker'],'windows'),choose));
  assert.equal(await fs.readFile(filePath,'utf8'),data);
 }finally{await fs.rm(folder,{recursive:true,force:true})}
});
test('Android native allowlist matches SDK platform IDs and export has no new permissions',async()=>{
 const root=path.join(__dirname,'../android/app/src/main');
 const src=await fs.readFile(path.join(root,'java/io/github/jkusa87art/filemanager/MainActivity.java'),'utf8');
 const block=src.split('PACK_APPS=')[1].split(')));')[0];
 assert.deepEqual([...block.matchAll(/"([a-z0-9-]+)"/g)].map(m=>m[1]).sort(),C.catalogFor('android').map(a=>a.id).sort());
 assert.match(src,/Intent.ACTION_CREATE_DOCUMENT/);
 assert.doesNotMatch(await fs.readFile(path.join(root,'AndroidManifest.xml'),'utf8'),/uses-permission/);
});
test('Android pack export requests local storage, handles duplicate names and preserves the picker on rotation',async()=>{
 const root=path.join(__dirname,'../android/app/src/main');
 const src=await fs.readFile(path.join(root,'java/io/github/jkusa87art/filemanager/MainActivity.java'),'utf8');
 assert.match(src,/Intent.EXTRA_LOCAL_ONLY,true/);
 const rule=src.split('displayName(dest).toLowerCase(Locale.ROOT).matches(')[1].split('))throw')[0];
 const re=new RegExp('^'+JSON.parse(rule)+'$');
 for(const name of ['paker.pakerpack.json','paker.pakerpack(1).json','paker.pakerpack (12).json'])assert.ok(re.test(name));
 for(const name of ['paker.json','paker.pakerpack.json.exe','paker.pakerpack(x).json'])assert.ok(!re.test(name));
 const manifest=await fs.readFile(path.join(root,'AndroidManifest.xml'),'utf8');
 assert.match(manifest,/configChanges="[^"]*orientation\|screenSize/);
});
