const test=require('node:test');
const assert=require('node:assert/strict');
const create=require('../paker-sdk/icon-motion.js');
function fixture(){
 const callbacks={}, events={}, imageEvents={}, timers=new Map();let n=0;
 const media={matches:false,addEventListener(_,fn){callbacks.change=fn;}};
 const doc={hidden:false,addEventListener(_,fn){callbacks.visibility=fn;}};
 const host={addEventListener(k,v){events[k]=v;},contains(){return false;}};
 const img={src:'static.png',getAttribute(k){return k==='src'?'static.png':'motion.webp?v=2';},closest(){return host;},addEventListener(k,v){imageEvents[k]=v;}};
 const sdk=create({matchMedia:()=>media,document:doc,setTimeout(fn,ms){assert.equal(ms,1600);timers.set(++n,fn);return n;},clearTimeout(i){timers.delete(i);}});
 const root={querySelectorAll(){return [img];}};
 sdk.attach(root);sdk.attach(root);
 return {media,doc,callbacks,events,imageEvents,img,timers,sdk};
}
test('hover/focus starts the original versioned URL, leave restores static',()=>{const f=fixture();f.events.mouseenter();assert.equal(f.img.src,'motion.webp?v=2');f.events.focusin();assert.equal(f.timers.size,1);f.events.mouseleave();assert.equal(f.img.src,'static.png');assert.equal(f.timers.size,0);});
test('reduced motion preference (including live change)',()=>{const f=fixture();f.media.matches=true;f.events.mouseenter();assert.equal(f.img.src,'static.png');f.media.matches=false;f.events.mouseenter();f.media.matches=true;f.callbacks.change();assert.equal(f.img.src,'static.png');});
test('touch is bounded and backgrounding stops playback',()=>{const f=fixture();f.events.touchstart();[...f.timers.values()][0]();assert.equal(f.img.src,'static.png');f.events.touchstart();f.doc.hidden=true;f.callbacks.visibility();assert.equal(f.img.src,'static.png');});
test('failed animation restores static without retrying on each hover',()=>{const f=fixture();f.events.mouseenter();f.imageEvents.error();assert.equal(f.img.src,'static.png');f.events.mouseenter();assert.equal(f.img.src,'static.png');});
