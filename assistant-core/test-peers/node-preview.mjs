// Synthetic peer only; no installed application or scanner.
import {readPreview} from '../pipe-peer.mjs';
try {
  const v=await readPreview(process.stdin,{source:'cleaner',target:'security'});
  process.stdout.write(JSON.stringify({id:v.id,status:'previewed'}));
}catch{process.exitCode=2;}
