'use strict';
// Developer-only isolated Chromium smoke test. No network, application data or persistent browser profile.
const {mkdtempSync,writeFileSync,copyFileSync,rmSync}=require('node:fs');
const {tmpdir}=require('node:os');const {join}=require('node:path');
const {pathToFileURL}=require('node:url');const {spawnSync}=require('node:child_process');
const assert=require('node:assert/strict');
const base=mkdtempSync(join(tmpdir(),'paker-profile-test-'));
const chromium=process.env.CHROMIUM||'chromium';
try{
  copyFileSync(join(__dirname,'settings.cjs'),join(base,'settings.js'));
  copyFileSync(join(__dirname,'settings-profile-ui.js'),join(base,'ui.js'));
  writeFileSync(join(base,'index.html'),'<!doctype html><meta charset="utf-8"><div id="mount"></div><pre id="result">NOT RUN</pre><script src="settings.js"></script><script src="ui.js"></script><script src="test.js"></script>');
  writeFileSync(join(base,'test.js'),`(()=>{
    const result=document.getElementById('result');
    try{
      const assert=(ok,msg)=>{if(!ok)throw Error(msg);};
      const data=new Map([['paker-lang','en'],['paker-theme','light'],['unrelated','keep']]);
      const storage={getItem:k=>data.has(k)?data.get(k):null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};
      let applied=0;
      const dispose=PakerProfileUI.mount({container:document.getElementById('mount'),locale:'pl',storage,format:a=>a.language+'/'+a.theme,onApplied:()=>applied++});
      const get=id=>document.getElementById('paker-profile-'+id);
      const text=get('text'), apply=get('apply');
      assert(apply.disabled,'initially disabled');
      get('export').click();
      assert(JSON.parse(text.value).language==='en','export');
      assert(data.get('paker-theme')==='light','export did not write');
      text.value=PakerSettings.exportProfile({language:'pl',theme:'dark'});
      get('preview').click();
      assert(!apply.disabled&&get('status').textContent.includes('en/light → pl/dark'),'visible preview');
      assert(data.get('paker-lang')==='en','preview no write');
      get('cancel').click();assert(apply.disabled,'cancel');
      get('preview').click();text.dispatchEvent(new Event('input'));
      assert(apply.disabled,'edit invalidates');
      get('preview').click();apply.click();
      assert(applied===1&&data.get('paker-lang')==='pl'&&data.get('paker-theme')==='dark','explicit apply');
      assert(data.get('unrelated')==='keep','unrelated preserved');
      apply.click();assert(applied===1,'no repeat');
      text.value='{"schemaVersion":2}';get('preview').click();assert(apply.disabled,'invalid rejected');
      dispose();assert(!document.getElementById('paker-profile'),'cleanup');
      result.textContent='PASS: profile UI export, preview, cancel, edit, apply, replay and invalid import';
    }catch(e){result.textContent='FAIL: '+e.message;}
  })();`);
  const p=spawnSync(chromium,['--headless','--no-sandbox','--disable-gpu','--disable-background-networking','--no-first-run','--disable-sync','--user-data-dir='+join(base,'browser'),'--dump-dom',pathToFileURL(join(base,'index.html')).href],{encoding:'utf8',timeout:30000,maxBuffer:2**20});
  if(p.error)throw p.error;
  assert.equal(p.status,0,p.stderr);
  assert.match(p.stdout,/<pre id="result">PASS: profile UI export, preview, cancel, edit, apply, replay and invalid import<\/pre>/);
  console.log('PASS: real Chromium profile UI smoke test');
}finally{rmSync(base,{recursive:true,force:true});}
