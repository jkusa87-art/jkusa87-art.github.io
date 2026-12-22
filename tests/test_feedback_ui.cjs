/* Regression tests for local feedback workflow; no network or private input. */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const api = require('../feedback/report.js');
const root = path.join(__dirname,'..','feedback');
const html = fs.readFileSync(path.join(root,'index.html'),'utf8');
const ui = fs.readFileSync(path.join(root,'ui.js'),'utf8');
const sample = {app:'paker',version:'1.2.3',kind:'bug',platform:'Windows',description:'Synthetic feedback',steps:'',diagnostics:''};
assert.equal(api.fieldIssue(sample),null);
assert.deepEqual(api.fieldIssue({...sample,app:'  '}),{field:'app',code:'required'});
assert.deepEqual(api.fieldIssue({...sample,version:'a'.repeat(51)}),{field:'version',code:'invalid'});
assert.deepEqual(api.fieldIssue({...sample,description:'\u0000'}),{field:'description',code:'invalid'});
assert.deepEqual(api.fieldIssue({...sample,platform:'unknown'}),{field:'platform',code:'required'});
assert.deepEqual(api.fieldIssue({...sample,diagnostics:'{}'}),{field:'diagnostics',code:'invalidDiagnostics'});
assert.deepEqual(api.safetyHints(sample),[]);
const suspicious = {...sample,description:'example@example.invalid password=fake C:\\Users\\Example\\file \u202e'};
assert.deepEqual(api.safetyHints(suspicious),['safetyEmail','safetySecret','safetyPath','safetyDirection']);
assert.equal(api.report(suspicious).description,suspicious.description);

class Element {
  constructor(name = '') {
    this.name = name;
    this.value = ''; this.checked = false; this.hidden = false;
    this.textContent = ''; this.children = []; this.events = {}; this.attrs = {};
  }
  addEventListener(type, cb) { (this.events[type] ??= []).push(cb); }
  async emit(type) {
    const event = {prevented:false, preventDefault() { this.prevented = true; }};
    for (const fn of this.events[type] || []) await fn(event);
    return event;
  }
  setAttribute(name,value) { this.attrs[name] = value; }
  removeAttribute(name) { delete this.attrs[name]; }
  replaceChildren(...items) { this.children = items; }
  closest(name) { assert.equal(name,'details'); return details; }
  focus() { focused = this.name; }
  select() {}
  reset() { for (const key of Object.keys(sample)) nodes[key].value = key === 'kind' ? 'bug' : ''; }
  appendChild(node) { this.children.push(node); }
  click() { downloads.push(this.download); }
  remove() {}
}
const nodes = Object.fromEntries([...html.matchAll(/\bid="([^"]+)"/g)].map(m=>[m[1],new Element(m[1])]));
nodes.kind.value = 'bug';
for(const [id,max] of Object.entries({description:4000,steps:2000,diagnostics:100000})) nodes[id].maxLength = max;
for(const name of ['result','safety-notice','share-actions','copy-address','clear-report','clear-diagnostics']) nodes[name].hidden = true;
const translatable = [...html.matchAll(/\bdata-text="([^"]+)"/g)].map(m=>Object.assign(new Element(),{dataset:{text:m[1]}}));
let focused = '', confirm = true;
const details = {open:false};
const written = [], downloads = [], storage = new Map();
const context = {
  PakerFeedback:api, location:{hash:'#app=paker&version=1.2.3&platform=Windows&lang=pl'},
  document:{getElementById:name=>{assert.ok(nodes[name],name);return nodes[name];},documentElement:{},querySelectorAll:()=>translatable,createElement:name=>new Element(name),body:new Element('body'),title:''},
  navigator:{language:'en',clipboard:{writeText:async value=>written.push(value)}},
  localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},
  window:{confirm:()=>confirm}, URL:{createObjectURL:()=> 'blob:synthetic',revokeObjectURL:()=>{}},
  Blob, setTimeout:fn=>fn()
};
vm.runInNewContext(ui,context);
(async()=>{
  assert.equal(context.document.documentElement.lang,'pl');
  assert.equal(nodes.app.value,'paker');
  assert.equal(nodes.version.value,'1.2.3');
  assert.equal(nodes.platform.value,'Windows');
  assert.ok(translatable.every(n=>typeof n.textContent==='string' && n.textContent.length));
  assert.equal(nodes.form.noValidate,true);
  await nodes.form.emit('submit');
  assert.equal(focused,'description'); assert.equal(nodes.description.attrs['aria-invalid'],'true');
  nodes.description.value = suspicious.description;
  await nodes.form.emit('input');
  assert.equal(nodes['description-count'].textContent,suspicious.description.length+' / 4000');
  await nodes.form.emit('submit');
  assert.equal(nodes.result.hidden,false); assert.equal(nodes['share-actions'].hidden,true);
  assert.equal(nodes['safety-notice'].hidden,false); assert.equal(nodes['safety-list'].children.length,4);
  assert.equal(JSON.parse(nodes.output.value).description,suspicious.description);
  assert.equal((await nodes.email.emit('click')).prevented,true); assert.equal((await nodes.gmail.emit('click')).prevented,true);
  await nodes.copy.emit('click'); await nodes.download.emit('click');
  assert.deepEqual(written,[]); assert.deepEqual(downloads,[]);
  nodes.reviewed.checked = true; await nodes.reviewed.emit('change');
  assert.equal(nodes['share-actions'].hidden,false);
  assert.equal((await nodes.email.emit('click')).prevented,false); assert.equal((await nodes.gmail.emit('click')).prevented,false);
  assert.match(decodeURIComponent(nodes.email.href),/^mailto:pakersoft@gmail\.com\?/); assert.match(decodeURIComponent(nodes.gmail.href),/password=fake/);
  await nodes.copy.emit('click'); await nodes.download.emit('click');
  assert.deepEqual(written,[nodes.output.value]); assert.deepEqual(downloads,['paker-feedback.json']);
  nodes.description.value = 'Revised synthetic report'; await nodes.form.emit('input');
  assert.equal(nodes.reviewed.checked,false); assert.equal(nodes.result.hidden,true); assert.equal(nodes.output.value,'');
  assert.equal(nodes.gmail.href,'mailto:pakersoft@gmail.com');
  nodes.diagnostics.value = '{}'; await nodes.form.emit('input'); await nodes.form.emit('submit');
  assert.equal(details.open,true); assert.equal(focused,'diagnostics');
  await nodes['clear-diagnostics'].emit('click'); assert.equal(nodes.diagnostics.value,'');
  await nodes.form.emit('submit'); assert.equal(nodes['safety-notice'].hidden,true);
  nodes.lang.value='en'; await nodes.lang.emit('change');
  assert.equal(context.document.documentElement.lang,'en'); assert.equal(context.document.title,'PakerSoft — Feedback Center');
  assert.ok(translatable.every(n=>typeof n.textContent==='string' && n.textContent.length));
  assert.deepEqual([...storage],[['pakerFeedbackLang','en']]);
  await nodes['copy-address'].emit('click'); assert.equal(written.at(-1),'pakersoft@gmail.com');
  confirm = false; await nodes['clear-report'].emit('click'); assert.ok(nodes.description.value);
  confirm = true; await nodes['clear-report'].emit('click'); assert.equal(nodes.description.value,''); assert.equal(nodes.result.hidden,true);
  assert.equal(nodes.app.value,''); assert.equal(nodes['description-count'].textContent,'0 / 4000');
  assert.match(html,/connect-src 'none'/); assert.match(html,/form-action 'none'/);
  console.log('Feedback workflow regression tests passed');
})().catch(err=>{console.error(err);process.exitCode=1;});
