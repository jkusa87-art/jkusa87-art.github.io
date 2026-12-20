import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {createPipeBroker} from './pipe-broker.mjs';
const nodePeer=fileURLToPath(new URL('./test-peers/node-preview.mjs',import.meta.url));
const pythonPeer=fileURLToPath(new URL('./test-peers/python-preview.py',import.meta.url));
const stdio=['pipe','pipe','ignore'];
const launchNode=()=>spawn(process.execPath,[nodePeer],{stdio,shell:false,windowsHide:true});
const launchCode=code=>()=>spawn(process.execPath,['-e',code],{stdio,shell:false,windowsHide:true});
const make=(launchPeer=launchNode,options={})=>createPipeBroker({source:'cleaner',target:'security',launchPeer,...options});
const observation=()=>({kind:'suspicious-file',state:'observed',count:2,observedAt:Date.now()});
test('real Node child, no launch until trusted host approval, immutable preview',async()=>{
 let launches=0;
 const b=make(()=>{launches++;return launchNode();});
 const p=b.prepare(observation());assert.ok(Object.isFrozen(p));assert.equal(launches,0);
 await assert.rejects(b.approve('forged'));assert.equal(launches,0);
 const ack=await b.approve(p.id);assert.deepEqual(ack,{id:p.id,status:'previewed'});
 assert.equal(launches,1);await assert.rejects(b.approve(p.id));assert.equal(launches,1);
});
test('real Python child over private pipes',async()=>{
 const b=make(()=>spawn(process.env.PAKER_TEST_PYTHON||'python3',[pythonPeer],{stdio,shell:false,windowsHide:true}));
 const p=b.prepare(observation());assert.deepEqual(await b.approve(p.id),{id:p.id,status:'previewed'});
});
test('cancel, replace, closed sessions cannot launch',async()=>{
 let n=0;const b=make(()=>{n++;return launchNode();});
 const p=b.prepare(observation());b.cancel();await assert.rejects(b.approve(p.id));
 const a=b.prepare(observation());const c=b.prepare(observation());await assert.rejects(b.approve(a.id));
 b.close();await assert.rejects(b.approve(c.id));assert.equal(n,0);
 assert.throws(()=>b.prepare(observation()));
});
test('expired and clock rollback fail closed',async()=>{
 let time=Date.now(),n=0;const b=make(()=>{n++;return launchNode();},{clock:()=>time});
 let p=b.prepare({...observation(),observedAt:time});time+=60000;
 await assert.rejects(b.approve(p.id));
 p=b.prepare({...observation(),observedAt:time});time--;
 await assert.rejects(b.approve(p.id));assert.equal(n,0);
});
test('partial and zero observation accepted only as incomplete',async()=>{
 const b=make();assert.throws(()=>b.prepare({...observation(),count:0}));
 const p=b.prepare({...observation(),count:0,state:'incomplete'});assert.equal((await b.approve(p.id)).status,'previewed');
});
test('wrong route and unmeasured input rejected before launch',()=>{
 let n=0;const b=make(()=>{n++;return launchNode();});
 assert.throws(()=>b.prepare({...observation(),kind:'execute'}));assert.throws(()=>b.prepare({...observation(),path:'C:/a'}));assert.throws(()=>b.prepare({...observation(),count:-1}));assert.equal(n,0);
});
for(const [name,code] of Object.entries({
 'extra output':"process.stdin.resume(); process.stdin.on('end',()=>process.stdout.write('unexpected'))",
 'oversized output':"process.stdin.resume(); process.stdin.on('end',()=>process.stdout.write('x'.repeat(513)))",
 'nonzero exit':"process.stdin.resume(); process.stdin.on('end',()=>process.exit(3))",
 'wrong identity':"process.stdin.resume(); process.stdin.on('end',()=>process.stdout.write(JSON.stringify({id:'a'.repeat(32),status:'previewed'})))",
 'extra field':"let s='';process.stdin.on('data',d=>s+=d);process.stdin.on('end',()=>process.stdout.write(JSON.stringify({id:JSON.parse(s).id,status:'previewed',action:'scan'})))",
 'no response':"process.stdin.resume();setInterval(()=>{},1000)"
})) test(name+' fails closed, no retry',async()=>{
 const b=make(launchCode(code),{timeoutMs:800});
 const p=b.prepare(observation());await assert.rejects(b.approve(p.id));await assert.rejects(b.approve(p.id));
});
test('only one in flight',async()=>{
 const b=make();const p=b.prepare(observation());const task=b.approve(p.id);
 assert.throws(()=>b.prepare(observation()));await assert.rejects(b.approve(p.id));await task;
});
