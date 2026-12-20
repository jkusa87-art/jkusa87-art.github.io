const test=require('node:test');
const assert=require('node:assert/strict');
const C=require('../shared/core.js');
const {Files,validName}=require('../desktop/files.cjs');
const fs=require('node:fs/promises');
const os=require('node:os');const path=require('node:path');
test('14 names, system/manual selection and English fallback',()=>{assert.equal(Object.keys(C.names).length,14);assert.equal(C.locale(null,'pl-PL'),'pl');assert.equal(C.locale('de','pl'),'de');assert.equal(C.locale(null,'ja-JP'),'en');assert.equal(C.locale('__proto__','ja'),'en');});
test('read-only assistant searches current listing',()=>{const r=C.execute(C.intent('znajdź raport'),[{name:'Raport.pdf',kind:'file'},{name:'foto.jpg',kind:'file'}]);assert.equal(r.status,'success');assert.equal(r.messageArgs.count,1);});
test('assistant denies arbitrary commands and extra parameters',()=>{for(const i of [C.intent('delete all'),{actionId:'files.delete',parameters:{}},{actionId:'files.search',parameters:{query:'a',path:'C:'}},{actionId:'files.search',parameters:{query:77}}])assert.equal(C.execute(i,[]).status,'needsInput');});
test('name validation blocks traversal and Windows device names',()=>{for(const n of ['..','../x','x/y','x\\y','CON.txt','NUL','COM1.doc','a:stream',' a','a.','a\0'])assert.equal(validName(n),false,n);assert.equal(validName('Zażółć.pdf'),true);});
test('real filesystem: list, grant, mkdir and exclusive file copy',async()=>{const dir=await fs.mkdtemp(path.join(os.tmpdir(),'paker-'));try{await fs.writeFile(path.join(dir,'Raport.txt'),'ok');const f=new Files(),root=await f.grant(dir);let list=await f.list(root.id);const src=list.find(x=>x.name==='Raport.txt');assert.equal(src.size,2);await f.mkdir(root.id,'Cel');list=await f.list(root.id);const dst=list.find(x=>x.name==='Cel');await f.copy(src.id,dst.id);assert.equal(await fs.readFile(path.join(dir,'Cel','Raport.txt'),'utf8'),'ok');await assert.rejects(f.copy(src.id,dst.id));await assert.rejects(f.mkdir(root.id,'../escape'));await assert.rejects(f.list('C:\\'));}finally{await fs.rm(dir,{recursive:true,force:true});}});
test('rejects symlinks and replaced directory handles',async()=>{const dir=await fs.mkdtemp(path.join(os.tmpdir(),'paker-link-'));try{await fs.mkdir(path.join(dir,'sub'));await fs.symlink(os.tmpdir(),path.join(dir,'external'),'dir');const f=new Files(),root=await f.grant(dir);const list=await f.list(root.id);assert.equal(list.some(x=>x.name==='external'),false);const sub=list.find(x=>x.name==='sub');await fs.rmdir(path.join(dir,'sub'));await fs.symlink(os.tmpdir(),path.join(dir,'sub'),'dir');await assert.rejects(f.list(sub.id));}finally{await fs.rm(dir,{recursive:true,force:true});}});
test('rename preserves contents and undo restores original name',async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'paker-rename-'));
 try{
  await fs.writeFile(path.join(dir,'original.txt'),'content');
  const f=new Files(),root=await f.grant(dir),src=(await f.list(root.id))[0];
  const r=await f.rename(src.id,'new.txt');
  assert.equal(r.undo,true);
  await assert.rejects(fs.stat(path.join(dir,'original.txt')));
  assert.equal(await fs.readFile(path.join(dir,'new.txt'),'utf8'),'content');
  await f.undo();
  assert.equal(await fs.readFile(path.join(dir,'original.txt'),'utf8'),'content');
  await assert.rejects(fs.stat(path.join(dir,'new.txt')));
  await assert.rejects(f.undo());
 }finally{await fs.rm(dir,{recursive:true,force:true});}
});
test('move and undo between independently selected folders',async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'paker-move-'));
 try{
  const left=path.join(dir,'left'),right=path.join(dir,'right');await fs.mkdir(left);await fs.mkdir(right);
  await fs.writeFile(path.join(left,'a.txt'),'payload');
  const f=new Files(),a=await f.grant(left),b=await f.grant(right);
  await f.move((await f.list(a.id))[0].id,b.id);
  assert.equal(await fs.readFile(path.join(right,'a.txt'),'utf8'),'payload');
  await assert.rejects(fs.stat(path.join(left,'a.txt')));
  await f.undo();
  assert.equal(await fs.readFile(path.join(left,'a.txt'),'utf8'),'payload');
  await assert.rejects(fs.stat(path.join(right,'a.txt')));
 }finally{await fs.rm(dir,{recursive:true,force:true});}
});
test('rename/move collision and unsafe names preserve original and destination',async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'paker-collision-'));
 try{
  await fs.writeFile(path.join(dir,'a'),'source');await fs.writeFile(path.join(dir,'b'),'destination');
  await fs.mkdir(path.join(dir,'dest'));await fs.writeFile(path.join(dir,'dest','a'),'other');
  const f=new Files(),root=await f.grant(dir),list=await f.list(root.id),src=list.find(x=>x.name==='a'),dst=list.find(x=>x.name==='dest');
  await assert.rejects(f.rename(src.id,'b'));await assert.rejects(f.rename(src.id,'../escape'));await assert.rejects(f.move(src.id,dst.id));
  assert.equal(await fs.readFile(path.join(dir,'a'),'utf8'),'source');assert.equal(await fs.readFile(path.join(dir,'b'),'utf8'),'destination');assert.equal(await fs.readFile(path.join(dir,'dest','a'),'utf8'),'other');
 }finally{await fs.rm(dir,{recursive:true,force:true});}
});
test('undo refuses conflict, and preserves both files',async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'paker-undo-'));
 try{
  await fs.writeFile(path.join(dir,'a'),'source');
  const f=new Files(),root=await f.grant(dir);
  await f.rename((await f.list(root.id))[0].id,'b');
  await fs.writeFile(path.join(dir,'a'),'new file');
  await assert.rejects(f.undo());
  assert.equal(await fs.readFile(path.join(dir,'a'),'utf8'),'new file');assert.equal(await fs.readFile(path.join(dir,'b'),'utf8'),'source');
 }finally{await fs.rm(dir,{recursive:true,force:true});}
});
test('modified/stale handles and changed renamed file are rejected',async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'paker-stale-'));
 try{
  await fs.writeFile(path.join(dir,'a'),'source');
  const f=new Files(),root=await f.grant(dir),src=(await f.list(root.id))[0];
  await fs.writeFile(path.join(dir,'a'),'changed size!');
  await assert.rejects(f.rename(src.id,'b'));await assert.rejects(f.copy(src.id,root.id));
  await f.rename((await f.list(root.id))[0].id,'b');
  await fs.writeFile(path.join(dir,'b'),'new changed content');
  await assert.rejects(f.undo());assert.equal(await fs.readFile(path.join(dir,'b'),'utf8'),'new changed content');
 }finally{await fs.rm(dir,{recursive:true,force:true});}
});
test('copy verifies SHA-256 on a real binary file',async()=>{
 const crypto=require('node:crypto'),dir=await fs.mkdtemp(path.join(os.tmpdir(),'paker-hash-'));
 try{
  const data=crypto.randomBytes(1024*1024+31);await fs.writeFile(path.join(dir,'source.bin'),data);await fs.mkdir(path.join(dir,'dest'));
  const f=new Files(),root=await f.grant(dir),list=await f.list(root.id);
  const r=await f.copy(list.find(x=>x.kind==='file').id,list.find(x=>x.kind==='folder').id);
  assert.equal(r.sha256,crypto.createHash('sha256').update(data).digest('hex'));
  assert.deepEqual(await fs.readFile(path.join(dir,'dest','source.bin')),data);
 }finally{await fs.rm(dir,{recursive:true,force:true});}
});
test('refuse move of multiply linked files',async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'paker-hardlink-'));
 try{
  await fs.writeFile(path.join(dir,'a'),'source');await fs.link(path.join(dir,'a'),path.join(dir,'b'));
  const f=new Files(),root=await f.grant(dir);await assert.rejects(f.rename((await f.list(root.id)).find(x=>x.name==='a').id,'c'));
  assert.equal(await fs.readFile(path.join(dir,'a'),'utf8'),'source');assert.equal(await fs.readFile(path.join(dir,'b'),'utf8'),'source');
 }finally{await fs.rm(dir,{recursive:true,force:true});}
});
test('folder summary counts only known sizes and ranks largest files',()=>{
 const list=[{id:'a',kind:'file',size:5},{id:'b',kind:'file',size:8},{id:'c',kind:'file',size:-1},{id:'d',kind:'folder',size:99}];
 const stats=C.folderStats(list);assert.equal(stats.bytes,13);assert.equal(stats.files,3);assert.equal(stats.folders,1);assert.equal(stats.unknown,1);assert.equal(stats.largest[0].id,'b');
});
test('duplicates require same positive byte count and hash, not same names or sizes alone',async()=>{
 const A='a'.repeat(64),B='b'.repeat(64);const list=[{id:'a',kind:'file',name:'one',size:5},{id:'b',kind:'file',name:'two',size:5},{id:'c',kind:'file',name:'one',size:5},{id:'d',kind:'file',size:6},{id:'z',kind:'file',size:0}];let calls=[];
 const r=await C.duplicates(list,async id=>{calls.push(id);return {sha256:id==='c'?B:A,bytes:5};});
 assert.deepEqual(calls,['a','b','c']);assert.deepEqual(r.groups.map(g=>g.map(x=>x.id)),[['a','b']]);assert.equal(r.checked,3);
});
test('duplicate scan handles unreadable, invalid and over-budget files without false matches',async()=>{
 const list=Array.from({length:5},(_,i)=>({id:String(i),kind:'file',size:10}));const r=await C.duplicates(list,async id=>{if(id==='0')throw Error('unreadable');if(id==='1')return {sha256:'bad',bytes:10};return {sha256:'a'.repeat(64),bytes:10};},{maxHashes:3,maxBytes:30,maxFileBytes:20});assert.equal(r.errors,2);assert.equal(r.checked,1);assert.equal(r.skipped,2);assert.equal(r.groups.length,0);
});
test('desktop hashing verifies content and rejects stale handles',async()=>{
 const crypto=require('node:crypto'),dir=await fs.mkdtemp(path.join(os.tmpdir(),'paker-hash-only-'));
 try{await fs.writeFile(path.join(dir,'a'),'content');const f=new Files(),root=await f.grant(dir),src=(await f.list(root.id))[0];const r=await f.hash(src.id);assert.equal(r.sha256,crypto.createHash('sha256').update('content').digest('hex'));assert.equal(r.bytes,7);await fs.writeFile(path.join(dir,'a'),'different');await assert.rejects(f.hash(src.id));}finally{await fs.rm(dir,{recursive:true,force:true});}
});
test('duplicate cancellation stops after current file and indicates partial results',async()=>{
 let stop=false;let calls=0;
 const list=Array.from({length:3},(_,i)=>({id:String(i),kind:'file',size:10}));
 const r=await C.duplicates(list,async()=>{calls++;stop=true;return {sha256:'a'.repeat(64),bytes:10};},{shouldStop:()=>stop});
 assert.equal(calls,1);assert.equal(r.cancelled,true);assert.equal(r.skipped,2);assert.equal(r.groups.length,0);
});
test('real files: identical bytes are grouped while different same-size bytes are not',async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'paker-duplicates-'));
 try{
  await fs.writeFile(path.join(dir,'a.bin'),'ABCD');await fs.writeFile(path.join(dir,'b.bin'),'ABCD');await fs.writeFile(path.join(dir,'c.bin'),'DCBA');
  const f=new Files(),root=await f.grant(dir),list=await f.list(root.id);
  const r=await C.duplicates(list,id=>f.hash(id));
  assert.equal(r.groups.length,1);assert.deepEqual(r.groups[0].map(x=>x.name).sort(),['a.bin','b.bin']);assert.equal(r.checked,3);
  assert.deepEqual((await fs.readdir(dir)).sort(),['a.bin','b.bin','c.bin']);
 }finally{await fs.rm(dir,{recursive:true,force:true});}
});
test('workspace isolates tabs and panes, caps tabs and preserves hidden right pane',()=>{
 const w=C.workspace();C.activeTab(w).stack=[{id:'a',name:'A'}];C.activeTab(w).query='report';
 assert.equal(C.addTab(w,1),false);C.setDual(w,true);assert.equal(C.selectTab(w,1,2),true);assert.deepEqual(C.activeTab(w).stack,[]);C.activeTab(w).stack=[{id:'b',name:'B'}];
 assert.equal(C.addTab(w),true);assert.equal(C.activeTab(w).stack.length,0);assert.equal(C.closeTab(w,1,C.activeTab(w).id),true);assert.equal(C.activeTab(w).stack[0].id,'b');assert.equal(C.closeTab(w,1,2),false);
 C.setDual(w,false);assert.equal(w.active,0);assert.equal(C.activeTab(w).query,'report');C.setDual(w,true);assert.equal(C.activeTab(w,1).stack[0].id,'b');
 for(let i=1;i<C.MAX_TABS;i++)assert.equal(C.addTab(w,0),true);assert.equal(C.addTab(w,0),false);assert.equal(C.selectTab(w,0,999),false);
});
test('sorting preserves folder-first ordering, unknown sizes last and numeric names',()=>{
 const items=[{name:'file10',kind:'file',size:10,modified:20},{name:'file2',kind:'file',size:2,modified:30},{name:'folder',kind:'folder',size:0,modified:0},{name:'unknown',kind:'file',size:-1,modified:-1}];
 assert.deepEqual(C.ordered(items,'','name').map(i=>i.name),['folder','file2','file10','unknown']);
 assert.deepEqual(C.ordered(items,'','size').map(i=>i.name),['folder','file10','file2','unknown']);
 assert.deepEqual(C.ordered(items,'','date').map(i=>i.name),['folder','file2','file10','unknown']);assert.deepEqual(C.ordered(items,'file','size').map(i=>i.name),['file10','file2']);
});
