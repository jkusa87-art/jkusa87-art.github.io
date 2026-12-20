// Experimental local preview transport. Node host only; never expose to an AI or renderer.
// No named endpoint, socket, shell, action dispatch, scan, file access or privilege elevation.
import {randomBytes} from 'node:crypto';
import {parseHandoff,createHandoffGate} from './handoff.mjs';
const MAX_RESPONSE=512;
const fail=()=>{throw Error('Rejected preview');};

// A trusted host supplies a launcher that creates exactly one verified peer process with private pipes.
// This function does not verify installed binaries or authorize a process. It cannot grant permissions.
async function sendPreviewOverPipes(launchPeer, envelope, {timeoutMs=5000}={}) {
  if(typeof launchPeer!=='function' || !Number.isInteger(timeoutMs) || timeoutMs<1 || timeoutMs>30000) fail();
  const wire=JSON.stringify(envelope);
  if(wire.length>1024 || !/^[0-9a-f]{32}$/.test(envelope.id)) fail();
  const child=launchPeer();
  if(!child?.stdin || !child.stdout || typeof child.kill!=='function') {
    child?.kill?.(); fail();
  }
  return new Promise((resolve,reject)=>{
    let settled=false, size=0, chunks=[];
    const timer=setTimeout(()=>finish(false),timeoutMs);
    function finish(ok,value) {
      if(settled)return;
      settled=true;clearTimeout(timer);
      if(!ok){try{child.kill();}catch{};reject(Error('Peer did not confirm preview'));}
      else resolve(Object.freeze(value));
    }
    child.on('error',()=>finish(false));
    child.stdin.on('error',()=>finish(false));
    child.stdout.on('error',()=>finish(false));
    child.stdout.on('data',chunk=>{
      if(settled)return;
      const b=Buffer.from(chunk);
      size+=b.length;
      if(size>MAX_RESPONSE){finish(false);return;}
      chunks.push(b);
    });
    child.on('close',(code,signal)=>{
      if(settled)return;
      if(code!==0 || signal){finish(false);return;}
      // Strict canonical ACK avoids duplicate keys, extra text, or forged fields.
      const expected=JSON.stringify({id:envelope.id,status:'previewed'});
      const actual=Buffer.concat(chunks).toString('utf8');
      if(actual!==expected){finish(false);return;}
      finish(true,{id:envelope.id,status:'previewed'});
    });
    try{child.stdin.end(wire,'utf8');}catch{finish(false);}
  });
}

// One controller per trusted host session and route. Host generates IDs; user approves exact
// frozen preview in native UI via approve(id). AI is not given this object or either method.
export function createPipeBroker({source,target,launchPeer,clock=()=>Date.now(),timeoutMs=5000}) {
  const gate=createHandoffGate({source,target,clock});
  let pending=null,inFlight=false,closed=false,lastNow=-1;
  function tick(){
    const t=clock();
    if(!Number.isSafeInteger(t)||t<0||t<lastNow){closed=true;pending=null;fail();}
    lastNow=t;return t;
  }
  function prepare(input){
    if(closed||inFlight)fail();
    pending=null;
    if(!input || typeof input!=='object' || Object.keys(input).length!==4 || !['kind','state','count','observedAt'].every(k=>Object.hasOwn(input,k)))fail();
    const {kind,state,count,observedAt}=input;
    const now=tick();
    const env=parseHandoff(JSON.stringify({version:1,id:randomBytes(16).toString('hex'),source,target,kind,observedAt,state,count}),{source,target,now});
    pending={env,expires:Math.min(now+60000,observedAt+120000)};
    return env;
  }
  async function approve(id){
    if(closed||inFlight||!pending||pending.env.id!==id)fail();
    const p=pending;pending=null;
    if(tick()>=p.expires)fail();
    const wire=JSON.stringify(p.env);
    const approved=gate.acceptPreview(wire,wire);
    inFlight=true;
    try{return await sendPreviewOverPipes(launchPeer,approved,{timeoutMs});}
    finally{inFlight=false;}
  }
  return Object.freeze({prepare,approve,cancel(){pending=null;},close(){pending=null;closed=true;}});
}
