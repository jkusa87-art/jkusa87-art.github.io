// Developer-only cross-application contract test with pinned checkout paths.
import {createRequire} from 'node:module';
import {isAbsolute} from 'node:path';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInThisContext} from 'node:vm';
const paths=process.argv.slice(2);
if(paths.length!==8||!paths.every(isAbsolute))throw Error('Provide seven absolute SDK paths and the absolute QR adapter path');
const req=createRequire(import.meta.url),sdks=paths.slice(0,7).map((p,i)=>{if(i!==6)return req(p);const mod={exports:{}};runInThisContext('(function(module){'+readFileSync(p,'utf8')+'\n})')(mod);return mod.exports;}),qrAdapter=req(paths[7]);
const scopes=['Cleaner','WiFi Scanner','HardCheck','QR','IMEI','Audio Discs','Office'];
let count=0;
function fixture(appearance,sdk,index){
 const data=new Map([[index===3?'paker-qr-lang':'paker-lang',index===3?JSON.stringify(appearance.language):appearance.language],['paker-theme',appearance.theme],['private-app-data','keep']]);
 let writes=0;
 const raw={getItem:k=>data.has(k)?data.get(k):null,setItem:(k,v)=>{writes++;data.set(k,v);},removeItem:k=>{writes++;data.delete(k);}};
 const store=sdk.createLegacyStore(index===3?qrAdapter.createStorage(raw):raw);
 return {store,data,writes:()=>writes};
}
for(let i=0;i<sdks.length;i++)for(let j=0;j<sdks.length;j++){
 if(i===j)continue;
 const source=sdks[i],target=sdks[j];
 for(const language of [...source.LOCALES,'system'])for(const theme of source.THEMES){
  const from=fixture({language,theme},source,i),to=fixture({language:'en',theme:'light'},target,j);
  const profile=source.exportProfile(from.store.read().appearance);
  const p=to.store.prepareImport(profile);
  assert.deepEqual(p.after,{language,theme});
  assert.equal(to.writes(),0);
  assert.equal(to.store.applyFromUi(p),'applied');
  assert.deepEqual(to.store.read().appearance,{language,theme});
  assert.equal(to.data.get('private-app-data'),'keep');
  if(j===3)assert.equal(JSON.parse(to.data.get('paker-qr-lang')),language);
  assert.equal(from.writes(),0);
  assert.equal(to.store.applyFromUi(p),'stale');
  count++;
 }
 console.log('PASS: '+scopes[i]+' -> '+scopes[j]);
}
console.log('PASS: '+count+' cross-application profile transfers with isolated in-memory storage');
