// Read-only rollout inventory. Unlisted catalogue items are pending, never assumed implemented.
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
const STATES=['pilot','blocked','released'];
const SCOPES=['desktop-renderer','installed-web','shared-webview','native-windows','native-android','ordinary-web','native-linux','native-macos'];
const CHECKS=['not-tested','local-tests','ci-tests','ci-build','device-acceptance'];
const REASONS=['parallel-branch-conflict','missing-repository','platform-adapter-needed','device-test-needed'];
const fail=()=>{throw Error('Invalid SDK rollout inventory');};
const idOk=s=>typeof s==='string'&&/^[a-z0-9][a-z0-9-]{0,80}$/.test(s);
export function createCoverage(catalog,registry){
  if(!Array.isArray(catalog)||!registry||registry.schemaVersion!==1||registry.module!=='settings'||!Array.isArray(registry.entries))fail();
  const byId=new Map();
  for(const item of catalog){if(!item||!idOk(item.id)||byId.has(item.id))fail();byId.set(item.id,item);}
  const rows=new Map();
  for(const e of registry.entries){
    if(!e||!byId.has(e.id)||rows.has(e.id)||!STATES.includes(e.state)
      ||typeof e.repo!=='string'||e.repo!==byId.get(e.id).repo||!/^jkusa87-art\/[A-Za-z0-9._-]+$/.test(e.repo)
      ||typeof e.commit!=='string'||!/^[a-f0-9]{40}$/.test(e.commit)||!Number.isSafeInteger(e.pr)||e.pr<1
      ||!Array.isArray(e.scope)||e.scope.some(s=>!SCOPES.includes(s))||new Set(e.scope).size!==e.scope.length
      ||!CHECKS.includes(e.verification)||Object.keys(e).some(k=>!['id','state','repo','commit','pr','scope','verification','reason'].includes(k)))fail();
    if(e.state==='blocked'&&(!REASONS.includes(e.reason)||e.scope.length!==0||e.verification!=='not-tested'))fail();
    if(e.state!=='blocked'&&(!e.scope.length||e.verification==='not-tested'||e.reason!==undefined))fail();
    // Release requires separately recorded device acceptance; this inventory never infers it from CI.
    if(e.state==='released'&&e.verification!=='device-acceptance')fail();
    rows.set(e.id,Object.freeze({...e,scope:Object.freeze([...e.scope])}));
  }
  const items=Object.freeze(catalog.map(x=>rows.get(x.id)||Object.freeze({id:x.id,state:'pending',scope:Object.freeze([])})));
  const counts=Object.freeze(Object.fromEntries(['pending',...STATES].map(s=>[s,items.filter(x=>x.state===s).length])));
  return Object.freeze({module:'settings',total:items.length,counts,items});
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const catalog=JSON.parse(readFileSync(new URL('../apps.json',import.meta.url),'utf8'));
  const registry=JSON.parse(readFileSync(new URL('./rollout.json',import.meta.url),'utf8'));
  const report=createCoverage(Array.isArray(catalog)?catalog:catalog.apps,registry);
  process.stdout.write(JSON.stringify(report,null,2)+'\n');
}
