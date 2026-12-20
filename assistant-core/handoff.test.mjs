import test from 'node:test';
import assert from 'node:assert/strict';
import {parseHandoff,createHandoffGate} from './handoff.mjs';
const now=1_000_000;
const context={source:'cleaner',target:'security',now};
const value={version:1,id:'a'.repeat(32),source:'cleaner',target:'security',kind:'suspicious-file',observedAt:now-1000,state:'observed',count:2};
const json=(p={})=>JSON.stringify({...value,...p});
test('allowlisted data-only handoff',()=>{
  const v=parseHandoff(json(),context);
  assert.deepEqual(v,value);assert.ok(Object.isFrozen(v));
  assert.equal(parseHandoff(json({target:'system-repair',kind:'system-issue'}),{...context,target:'system-repair'}).kind,'system-issue');
  assert.equal(parseHandoff(json({state:'incomplete',count:0}),context).state,'incomplete');
});
for (const [name,patch] of Object.entries({
  'wrong version':{version:2},'path':{path:'C:/a.exe'},'command':{command:'run'},'log':{log:'data'},
  'consent':{approved:true},'forged source':{source:'security'},'wrong target':{target:'system-repair'},
  'unknown kind':{kind:'execute'},'prototype route':{kind:'__proto__'},'future':{observedAt:now+1},
  'expired':{observedAt:now-120000},'negative':{count:-1},'fraction':{count:1.2},'large':{count:1000001},
  'empty observation':{count:0},'invalid state':{state:'verified-safe'},'id path':{id:'C:/x'},'type':{count:'2'}
})) test('reject '+name,()=>assert.throws(()=>parseHandoff(json(patch),context)));
test('reject malformed, missing, oversized or non-string input',()=>{
  for(const x of ['{}','null','[]','{',' '.repeat(1025),value]) assert.throws(()=>parseHandoff(x,context));
});
test('reject mismatch with trusted target/source',()=>assert.throws(()=>parseHandoff(json(),{...context,source:'office'})));
test('exact preview approval; deny mutation and replay',()=>{
  const g=createHandoffGate({...context,clock:()=>now});
  assert.throws(()=>g.acceptPreview(json()));
  assert.throws(()=>g.acceptPreview(json({count:3}),json()));
  assert.equal(g.acceptPreview(json(),json()).count,2);
  assert.throws(()=>g.acceptPreview(json(),json()));
});
test('expired approval never yields preview',()=>{
  const g=createHandoffGate({...context,clock:()=>now+120000});
  assert.throws(()=>g.acceptPreview(json(),json()));
});
test('bounded in-memory replay cache fails closed',()=>{
  let t=now; const g=createHandoffGate({...context,clock:()=>t});
  for(let i=0;i<512;i++){const j=json({id:i.toString(16).padStart(32,'0')});g.acceptPreview(j,j);}
  const j=json({id:'f'.repeat(32)});assert.throws(()=>g.acceptPreview(j,j));
  t+=120000;const newer=json({id:'f'.repeat(32),observedAt:t});assert.equal(g.acceptPreview(newer,newer).count,2);
});

test('clock rollback fails closed',()=>{
 let t=now; const g=createHandoffGate({...context,clock:()=>t});g.acceptPreview(json(),json());
 t--;const j=json({id:'b'.repeat(32)});assert.throws(()=>g.acceptPreview(j,j));
});
