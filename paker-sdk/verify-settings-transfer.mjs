// Developer-only cross-application contract test with pinned checkout paths.
import {createRequire} from 'node:module';
import {isAbsolute} from 'node:path';
import assert from 'node:assert/strict';
const paths=process.argv.slice(2);
if(paths.length!==3||!paths.every(isAbsolute))throw Error('Provide exactly three absolute local SDK paths');
const req=createRequire(import.meta.url),sdks=paths.map(p=>req(p));
const scopes=['Cleaner','WiFi Scanner','HardCheck'];
let count=0;
function fixture(appearance,sdk){
 const data=new Map([['paker-lang',appearance.language],['paker-theme',appearance.theme],['private-app-data','keep']]);
 let writes=0;
 const store=sdk.createLegacyStore({getItem:k=>data.has(k)?data.get(k):null,setItem:(k,v)=>{writes++;data.set(k,v);},removeItem:k=>{writes++;data.delete(k);}});
 return {store,data,writes:()=>writes};
}
for(let i=0;i<sdks.length;i++)for(let j=0;j<sdks.length;j++){
 if(i===j)continue;
 const source=sdks[i],target=sdks[j];
 for(const language of [...source.LOCALES,'system'])for(const theme of source.THEMES){
  const from=fixture({language,theme},source),to=fixture({language:'en',theme:'light'},target);
  const profile=source.exportProfile(from.store.read().appearance);
  const p=to.store.prepareImport(profile);
  assert.deepEqual(p.after,{language,theme});
  assert.equal(to.writes(),0);
  assert.equal(to.store.applyFromUi(p),'applied');
  assert.deepEqual(to.store.read().appearance,{language,theme});
  assert.equal(to.data.get('private-app-data'),'keep');
  assert.equal(from.writes(),0);
  assert.equal(to.store.applyFromUi(p),'stale');
  count++;
 }
 console.log('PASS: '+scopes[i]+' -> '+scopes[j]);
}
console.log('PASS: '+count+' cross-application profile transfers with isolated in-memory storage');
