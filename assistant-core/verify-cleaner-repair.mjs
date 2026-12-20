// Developer-only integration test with exact local checkouts of Cleaner and System Repair.
// Usage: node verify-cleaner-repair.mjs /absolute/path/connect-observation.js /absolute/path/connect-preview-peer
// Never run an untrusted executable. This uses synthetic disk measurements, simulated consent,
// and an explicitly built test-only peer, not installed programs or production keys.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {spawn} from 'node:child_process';
import {isAbsolute} from 'node:path';
import {createPipeBroker} from './pipe-broker.mjs';
const [source,peer]=process.argv.slice(2);
if(!source||!peer||!isAbsolute(source)||!isAbsolute(peer)) throw Error('Provide absolute paths to trusted local test modules');
const {classifyDisk}=createRequire(import.meta.url)(source);
const measured=classifyDisk({bavail:1,blocks:100,bsize:1024**3},Date.now());
assert.equal(measured.status,'low-space');
const {source:from,target,...facts}=measured.candidate;
assert.equal(from,'cleaner');assert.equal(target,'system-repair');
let launches=0;
const broker=createPipeBroker({source:from,target,launchPeer:()=>{
  launches++;return spawn(peer,[],{shell:false,stdio:['pipe','pipe','ignore'],windowsHide:true});
}});
try {
  const preview=broker.prepare(facts);
  assert.equal(launches,0);
  assert.equal(preview.count,1);
  assert.equal(preview.kind,'system-issue');
  assert.equal(preview.state,'observed');
  assert.equal(preview.source,'cleaner');
  assert.equal(preview.target,'system-repair');
  broker.cancel();
  await assert.rejects(broker.approve(preview.id));
  assert.equal(launches,0);
  const approved=broker.prepare(facts);
  assert.deepEqual(await broker.approve(approved.id),{id:approved.id,status:'previewed'});
  assert.equal(launches,1);
  await assert.rejects(broker.approve(approved.id));
  assert.equal(launches,1);
  assert.throws(()=>broker.prepare({...facts,observedAt:Date.now()-120000}));
  assert.equal(launches,1);
  assert.equal(classifyDisk({bavail:50,blocks:100,bsize:1024**3},Date.now()).candidate,null);
  assert.equal(classifyDisk(null,Date.now()).candidate,null);
  // A structurally valid but unsupported count is rejected by the narrower Repair test peer.
  const wrong=broker.prepare({...facts,count:2});
  await assert.rejects(broker.approve(wrong.id));
  assert.equal(launches,2);
  console.log('PASS: Cleaner actual policy module -> central broker -> native C++ test peer; cancellation, replay, stale and unsupported count rejected');
} finally {broker.close();}
