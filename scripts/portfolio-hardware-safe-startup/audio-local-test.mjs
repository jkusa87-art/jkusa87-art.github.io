import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
const dir=path.resolve(process.argv[2]||'');
assert.ok(dir.startsWith(path.resolve(process.env.RUNNER_TEMP)+path.sep));
const fixture=path.join(dir,'synthetic.wav'), outDir=path.join(dir,'synthetic-output'), out=path.join(outDir,'synthetic.flac');
await fs.mkdir(outDir);
const samples=8000, buf=Buffer.alloc(44+samples*2);
buf.write('RIFF',0);buf.writeUInt32LE(buf.length-8,4);buf.write('WAVEfmt ',8);buf.writeUInt32LE(16,16);buf.writeUInt16LE(1,20);buf.writeUInt16LE(1,22);buf.writeUInt32LE(8000,24);buf.writeUInt32LE(16000,28);buf.writeUInt16LE(2,32);buf.writeUInt16LE(16,34);buf.write('data',36);buf.writeUInt32LE(samples*2,40);
// Deterministic non-musical impulse test signal; no third-party media.
for(let i=0;i<samples;i+=101)buf.writeInt16LE(i%2?-5000:5000,44+i*2);
await fs.writeFile(fixture,buf,{flag:'wx'});
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const original=hash(buf);
const targets=await (await fetch('http://127.0.0.1:9333/json/list',{signal:AbortSignal.timeout(8000)})).json();
const matches=targets.filter(t=>t.type==='page' && String(t.url).startsWith('file:') && /\/app\/index\.html(?:[?#].*)?$/.test(t.url));
assert.equal(matches.length,1,'expected exactly one installed app renderer');
const url=new URL(matches[0].webSocketDebuggerUrl);
assert.ok(['127.0.0.1','localhost','[::1]'].includes(url.hostname));assert.equal(url.port,'9333');
const ws=new WebSocket(url.href);
try{
  await new Promise((ok,no)=>{const t=setTimeout(()=>no(Error('debug socket timeout')),6000);ws.addEventListener('open',()=>{clearTimeout(t);ok()},{once:true});ws.addEventListener('error',()=>{clearTimeout(t);no(Error('debug socket error'))},{once:true})});
  const data={fixture,outDir,out};
  const expr='('+ (async function({fixture,outDir,out}){
    const P=window.paker;if(!P||typeof P.jobStart!=='function')throw Error('missing installed IPC');
    const before=await P.probe([fixture]);if(!Array.isArray(before)||before.length!==1||before[0].dur<0.9||before[0].dur>1.1)throw Error('synthetic WAV probe failed');
    const events=[];P.onJob(ev=>events.push(ev));
    const id=await P.jobStart({type:'convert',title:'Synthetic file conversion',files:[{path:fixture,dur:1}],outDir,format:'flac',quality:'5',keepTags:false,normalize:false,overwrite:false});
    for(let i=0;i<60;i++){
      const end=events.find(e=>e.id===id&&['done','error','cancelled'].includes(e.state));
      if(end){if(end.state!=='done'||!end.result?.files?.includes(out))throw Error('conversion did not complete');const after=await P.probe([out]);if(!Array.isArray(after)||after.length!==1||after[0].dur<0.9||after[0].dur>1.1)throw Error('FLAC probe failed');return {done:true};}
      await new Promise(r=>setTimeout(r,500));
    }
    throw Error('conversion timeout');
  }).toString()+')('+JSON.stringify(data)+')';
  const answer=await new Promise((ok,no)=>{const t=setTimeout(()=>no(Error('CDP timeout')),40000);ws.addEventListener('message',e=>{const v=JSON.parse(e.data);if(v.id===1){clearTimeout(t);ok(v)}});ws.send(JSON.stringify({id:1,method:'Runtime.evaluate',params:{expression:expr,awaitPromise:true,returnByValue:true}}))});
  assert.equal(answer.result?.result?.value?.done,true,JSON.stringify(answer.result?.exceptionDetails||answer.error||'no done'));
  const flac=await fs.readFile(out);assert.equal(flac.subarray(0,4).toString(),'fLaC');assert.equal(hash(await fs.readFile(fixture)),original);assert.deepEqual(await fs.readdir(outDir),['synthetic.flac']);
  console.log('RESULT: audio-discs LOCAL_FILE_CONVERSION PASS; app IPC WAV to FLAC, input unchanged, one output, no physical media');
}finally{ws.close()}
