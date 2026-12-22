const test = require('node:test');
const assert = require('node:assert/strict');
const { report, format, prefill, link, diagnostics, emailText, emailDraft } = require('../feedback/report.js');
const sample = {kind:'bug',app:'Menedżer Paker',version:'1.2.15',platform:'Android',description:'Problem z aktualizacją',steps:'Krok 1\r\nKrok 2'};
test('only explicit allowlisted fields', () => {
  const value = report({...sample,password:'secret',deviceId:'123',file:'/private/file'});
  assert.deepEqual(Object.keys(value), ['schema','kind','app','version','platform','description','steps']);
  assert.equal(value.steps,'Krok 1\nKrok 2');
  assert.equal(JSON.parse(format(sample)).description,sample.description);
});
test('rejects invalid types, required values, controls and limits', () => {
  for(const value of [{kind:'unknown'},{platform:'Unknown'},{app:' '},{description:' '},{app:'a\nb'},{description:'\u0001bad'},{description:'a'.repeat(4001)},{description:123}])
    assert.throws(() => report({...sample,...value}));
});
test('supports Polish and encodes untrusted content as text', () => {
  assert.equal(JSON.parse(format({...sample,description:'<img onerror=alert(1)> łóżko'})).description,'<img onerror=alert(1)> łóżko');
});
test('prefill only allows benign app ID, version and language in fragment', () => {
  assert.deepEqual(prefill('#app=paker-menedzer&version=1.2.15&lang=pl'),{app:'paker-menedzer',version:'1.2.15',platform:'',lang:'pl'});
  assert.deepEqual(prefill('#app=%3Cimg%3E&version=a%0Ab&lang=de&description=secret'),{app:'',version:'',platform:'',lang:''});
});

test('native prefill validates platform without accepting arbitrary telemetry', () => {
  assert.deepEqual(prefill('#app=paker-menedzer&version=1.2.19&platform=Android&lang=pl&device=private'),{app:'paker-menedzer',version:'1.2.19',platform:'Android',lang:'pl'});
  assert.equal(prefill('#platform=secret').platform,'');
});
test('catalog links stay local, contain only app ID and language, and require platform selection', () => {
  const catalogue = require('../apps.json');
  for (const app of catalogue.apps) {
    const u = new URL(link(app.id,'pl'),'https://jkusa87-art.github.io/');
    assert.equal(u.pathname,'/feedback/index.html');
    assert.equal(u.search,'');
    assert.deepEqual(prefill(u.hash),{app:app.id,version:'',platform:'',lang:'pl'});
  }
  assert.equal(link('x&description=secret','invalid'),'feedback/index.html#lang=en');
});

const sdk = require('../paker-sdk/release-diagnostics.js');
const diag = () => sdk.makeReport(sdk.catalogRows({format:1,apps:[]}),new Map());
test('optional release report preserves v1 when absent and uses v2 when attached',()=>{
  assert.equal(report(sample).schema,'paker-feedback/1');
  assert.equal(report({...sample,diagnostics:''}).schema,'paker-feedback/1');
  const value=report({...sample,diagnostics:JSON.stringify(diag())});
  assert.equal(value.schema,'paker-feedback/2');
  assert.equal(value.releaseDiagnostics.targets.length,4);
  assert.deepEqual(value.releaseDiagnostics.totals,{ok:0,missing:0,unknown:4});
});
test('diagnostic report strictly projects public fields and excludes arbitrary data',()=>{
  const data=diag();
  data.device='private device';data.raw='C:/Users/private';
  data.targets[0].token='secret';data.targets[0].log='raw private log';
  const value=diagnostics(JSON.stringify(data));
  assert.deepEqual(Object.keys(value),['format','kind','totals','targets']);
  assert.deepEqual(Object.keys(value.targets[0]),['repository','platform','assetTemplate','tag','status','issue']);
  for(const secret of ['private','secret','checkedAt'])assert.ok(!JSON.stringify(value).includes(secret));
});
test('rejects invalid counts, oversized content, unknown schema and unsafe diagnostic fields',()=>{
  const bad=[
    {...diag(),format:2},
    {...diag(),targets:[]},
    {...diag(),totals:{ok:1,missing:0,unknown:3}},
    {...diag(),targets:Array(301).fill(diag().targets[0])}
  ];
  for(const change of [{repository:'other/private'},{assetTemplate:'../private.txt'},{tag:'v1.0-preview'},{status:'safe'},{issue:'private device'},{platform:'Other'}]){
    const data=diag();data.targets[0]={...data.targets[0],...change};bad.push(data);
  }
  for(const value of bad)assert.throws(()=>diagnostics(JSON.stringify(value)));
  for(const text of ['raw crash log','x'.repeat(100001),'null'])assert.throws(()=>diagnostics(text));
});
test('complete live catalogue report round-trips',()=>{
  const catalogue=require('../apps.json');
  const original=sdk.makeReport(sdk.catalogRows(catalogue),new Map());
  const output=report({...sample,diagnostics:JSON.stringify(original)});
  assert.equal(output.releaseDiagnostics.targets.length,original.targets.length);
});

test('feedback browser preview supports valid diagnostics and rejects malformed JSON',()=>{
  const fs=require('node:fs'),vm=require('node:vm');
  const html=fs.readFileSync('feedback/index.html','utf8');
  const elements=new Map();
  function element(key){
    if(!elements.has(key))elements.set(key,{value:'',textContent:'',hidden:true,checked:false,maxLength:({description:4000,steps:2000,diagnostics:100000})[key],events:{},attributes:{},children:[],focus(){},select(){},replaceChildren(...nodes){this.children=nodes;},setAttribute(k,v){this.attributes[k]=v;},removeAttribute(k){delete this.attributes[k];},closest(){return element('diagnostics-section');},addEventListener(k,f){this.events[k]=f;}});
    return elements.get(key);
  }
  const translations=[...html.matchAll(/data-text="([^"]+)"/g)].map(m=>({dataset:{text:m[1]},textContent:''}));
  const context=vm.createContext({PakerFeedback:require('../feedback/report.js'),location:{hash:'#lang=pl'},navigator:{language:'pl'},localStorage:{getItem(){return '';}},document:{getElementById:element,documentElement:{},createElement(){return {textContent:''};},querySelectorAll(){return translations;}}});
  vm.runInContext(fs.readFileSync('feedback/ui.js','utf8'),context);
  assert.ok(translations.every(n=>typeof n.textContent==='string'&&n.textContent.length));
  for(const [k,v] of Object.entries(sample))element(k).value=v;
  element('diagnostics').value=JSON.stringify(diag());
  const submit=()=>element('form').events.submit({preventDefault(){}});
  submit();
  assert.equal(element('result').hidden,false);
  assert.equal(JSON.parse(element('output').value).schema,'paker-feedback/2');
  assert.equal(element('share-actions').hidden,true);
  element('reviewed').checked=true; element('reviewed').events.change();
  assert.equal(element('share-actions').hidden,false);
  element('diagnostics').value='{oops';
  element('form').events.input();
  assert.equal(element('result').hidden,true);
  submit();
  assert.equal(element('output').value,'');
  assert.match(element('status').textContent,/JSON/);
  assert.equal(element('diagnostics-section').open,true);
  assert.equal(element('diagnostics').attributes['aria-invalid'],'true');
  assert.equal(element('reviewed').checked,false);
  element('lang').value='en';element('lang').events.change();
  assert.ok(translations.every(n=>typeof n.textContent==='string'&&n.textContent.length));
});

test('email drafts contain the whole short report and only the fixed recipient',()=>{
  const evil={...sample,description:'łóżko & 100%\r\nBcc: other@example.com?&to=other@example.com'};
  for(const lang of ['pl','en'])for(const service of ['mailto','gmail']){
    const draft=emailDraft(evil,lang,service),u=new URL(draft.href);
    assert.equal(draft.complete,true);
    assert.equal(service==='gmail'?u.searchParams.get('to'):u.pathname,'pakersoft@gmail.com');
    assert.deepEqual([...u.searchParams.keys()],service==='gmail'?['view','fs','to','su','body']:['subject','body']);
    assert.equal(u.searchParams.get('body').replace(/\r\n/g,'\n'),emailText(evil,lang));
    assert.ok(emailText(evil,lang).includes('Bcc: other@example.com'));
  }
  assert.throws(()=>emailDraft(sample,'pl','other'));
  assert.throws(()=>emailDraft({...sample,kind:'unknown'},'pl','mailto'));
});
test('long email drafts stay within limits and tell the user to paste the full text',()=>{
  for(const text of ['ż'.repeat(4000),'😀'.repeat(2000),'\ud800'.repeat(4000),'a\n'.repeat(2000)])for(const [service,max] of [['mailto',1900],['gmail',7000]]){
    const draft=emailDraft({...sample,description:text},'pl',service);
    assert.equal(draft.complete,false); assert.ok(draft.href.length<=max,service+draft.href.length);
    assert.match(decodeURIComponent(draft.href),/schowku/);
  }
});
