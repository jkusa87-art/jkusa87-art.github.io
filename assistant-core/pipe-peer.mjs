// Reference receiver for integration tests only. A real installed peer must be verified by the host.
import {parseHandoff} from './handoff.mjs';
export async function readPreview(input,{source,target,now=Date.now()}){
  const chunks=[];let size=0;
  for await(const chunk of input) {
    const b=Buffer.from(chunk);size+=b.length;
    if(size>1024)throw Error('Rejected preview');
    chunks.push(b);
  }
  // Reject invalid UTF-8 rather than decoding replacement characters.
  const text=new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(chunks));
  return parseHandoff(text,{source,target,now});
}
