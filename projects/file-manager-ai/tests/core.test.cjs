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
test('bulk selection cannot include folders or hidden stale IDs and is capped',()=>{const t=C.activeTab(C.workspace());t.items=[{id:'a',kind:'file'},{id:'b',kind:'folder'},{id:'c',kind:'file'}];t.marked=new Set(['a','b','missing','c']);assert.deepEqual(C.chosenFiles(t).map(x=>x.id),['a','c']);t.items=Array.from({length:110},(_,i)=>({id:String(i),kind:'file'}));t.marked=new Set(t.items.map(x=>x.id));assert.equal(C.chosenFiles(t).length,100);});
test('copy queue pause resumes only remaining files and keeps destination fixed',async()=>{const f=['a','b','c'].map(id=>({id,kind:'file'}));const q=C.makeQueue(f,{id:'dest'});let stop=false;const calls=[];const copy=async(a,b)=>{calls.push([a,b]);stop=true;return {status:'success'};};await C.advanceQueue(q,copy,{shouldStop:()=>stop});assert.deepEqual(q.entries.map(x=>x.status),['done','pending','pending']);stop=false;await C.advanceQueue(q,async(a,b)=>{calls.push([a,b]);return {status:'success'};});assert.deepEqual(calls,[['a','dest'],['b','dest'],['c','dest']]);assert.deepEqual(q.entries.map(x=>x.status),['done','done','done']);});
test('failed or unverified copy halts queue; resume never retries failed entry',async()=>{const q=C.makeQueue(['a','b','c'].map(id=>({id,kind:'file'})),{id:'dest'});await C.advanceQueue(q,async()=>({status:'unknown'}));assert.deepEqual(q.entries.map(x=>x.status),['failed','pending','pending']);const calls=[];await C.advanceQueue(q,async(id)=>{calls.push(id);return {status:'success'};});assert.deepEqual(calls,['b','c']);assert.throws(()=>C.makeQueue([{id:'a',kind:'folder'}],{id:'d'}));assert.throws(()=>C.makeQueue([{id:'a',kind:'file'},{id:'a',kind:'file'}],{id:'d'}));});
test('real filesystem copy queue verifies data, refuses conflict, and preserves both originals',async()=>{const dir=await fs.mkdtemp(path.join(os.tmpdir(),'paker-queue-'));try{await fs.mkdir(path.join(dir,'dst'));for(const n of ['a','b','c'])await fs.writeFile(path.join(dir,n),n);await fs.writeFile(path.join(dir,'dst','b'),'existing');const f=new Files(),root=await f.grant(dir),list=await f.list(root.id),dst=list.find(x=>x.name==='dst');const q=C.makeQueue(['a','b','c'].map(n=>list.find(x=>x.name===n)),dst);await C.advanceQueue(q,(a,b)=>f.copy(a,b));assert.deepEqual(q.entries.map(x=>x.status),['done','failed','pending']);assert.equal(await fs.readFile(path.join(dir,'dst','b'),'utf8'),'existing');await C.advanceQueue(q,(a,b)=>f.copy(a,b));assert.equal(await fs.readFile(path.join(dir,'dst','c'),'utf8'),'c');assert.equal(await fs.readFile(path.join(dir,'b'),'utf8'),'b');}finally{await fs.rm(dir,{recursive:true,force:true});}});
test('recursive search stays in granted tree, returns parent handles and skips symlinks',async()=>{const dir=await fs.mkdtemp(path.join(os.tmpdir(),'paker-search-'));try{await fs.mkdir(path.join(dir,'sub'));await fs.writeFile(path.join(dir,'sub','Faktura.txt'),'x');await fs.symlink(os.tmpdir(),path.join(dir,'outside'),'dir');const f=new Files(),root=await f.grant(dir);const r=await C.searchTree([root],'faktura',id=>f.list(id));assert.equal(r.matches.length,1);assert.equal(r.matches[0].parent.at(-1).name,'sub');assert.equal(r.visited,2);assert.equal(r.partial,false);}finally{await fs.rm(dir,{recursive:true,force:true});}});
test('recursive limits, cancellation and unreadable folders report partial results',async()=>{const root={id:'r',name:'root'};const entries=[{id:'sub',name:'folder',kind:'folder'},{id:'bad',name:'bad',kind:'folder'},{id:'x',name:'file',kind:'file'}];let r=await C.searchTree([root],'file',async id=>{if(id==='r')return entries;if(id==='bad')throw Error('denied');return [{id:'y',name:'file2',kind:'file'}];});assert.equal(r.matches.length,2);assert.equal(r.errors,1);assert.equal(r.partial,true);r=await C.searchTree([root],'file',async()=>entries,{entries:1});assert.equal(r.partial,true);assert.equal(r.entries,1);r=await C.searchTree([root],'file',async()=>entries,{shouldStop:()=>true});assert.equal(r.cancelled,true);assert.equal(r.visited,0);});
const enc=b=>({bytes:b.length,base64:b.toString('base64')});
const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRfcAAAAASUVORK5CYII=','base64');
test('preview text is inert literal UTF-8; invalid encodings, controls and types are rejected',()=>{
 const text='<script>alert(1)</script> Zażółć';
 assert.deepEqual(C.decodePreview('test.HTML',enc(Buffer.from(text))),{kind:'text',value:text});
 for(const b of [Buffer.from([0]),Buffer.from([255]),Buffer.alloc(262145)])assert.throws(()=>C.decodePreview('a.txt',enc(b)));
 assert.throws(()=>C.decodePreview('a.svg',enc(Buffer.from('<svg/>'))));
 assert.throws(()=>C.decodePreview('a.txt',{bytes:1,base64:'YQ=A'}));
});
test('image preview enforces type, byte and dimension bounds, rejects animation and missing chunks',()=>{
 const r=C.decodePreview('x.png',enc(png));assert.equal(r.kind,'image');assert.equal(r.width,1);assert.equal(r.height,1);
 assert.throws(()=>C.decodePreview('x.jpg',enc(png)));
 const huge=Buffer.from(png);huge.writeUInt32BE(5000,16);assert.throws(()=>C.decodePreview('x.png',enc(huge)));
 assert.throws(()=>C.decodePreview('x.png',enc(png.subarray(0,33))));
 const animated=Buffer.concat([png.subarray(0,33),Buffer.from('000000006163544c00000000','hex'),png.subarray(33)]);
 assert.throws(()=>C.decodePreview('x.png',enc(animated)));
});
test('native preview returns bounded bytes and refuses unsupported, stale and outside handles',async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'paker-preview-'));
 try{
  await fs.writeFile(path.join(dir,'a.txt'),'hello');await fs.writeFile(path.join(dir,'b.exe'),'hello');await fs.writeFile(path.join(dir,'large.txt'),Buffer.alloc(262145));
  const adapter=new Files(),root=await adapter.grant(dir),list=await adapter.list(root.id),id=n=>list.find(x=>x.name===n).id;
  assert.equal(C.decodePreview('a.txt',await adapter.preview(id('a.txt'))).value,'hello');
  for(const handle of [id('b.exe'),id('large.txt'),root.id,'outside'])await assert.rejects(adapter.preview(handle));
  await fs.writeFile(path.join(dir,'a.txt'),'changed');await assert.rejects(adapter.preview(id('a.txt')));
 }finally{await fs.rm(dir,{recursive:true,force:true});}
});
test('recovery moves one file without loss, restores original bytes, keeps visible empty folder',async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'paker-recover-'));
 try{
  await fs.writeFile(path.join(dir,'important.txt'),'original');
  const f=new Files(),root=await f.grant(dir),src=(await f.list(root.id))[0];
  const r=await f.trash(src.id),entries=await f.trashList();assert.equal(entries.length,1);assert.equal(entries[0].id,r.id);
  const target=path.join(dir,entries[0].folder,'important.txt');assert.equal(await fs.readFile(target,'utf8'),'original');await assert.rejects(fs.stat(path.join(dir,'important.txt')));
  const reopened=new Files(),newRoot=await reopened.grant(dir);assert.deepEqual(await reopened.trashList(),[]);assert.ok((await reopened.list(newRoot.id)).some(x=>x.name===entries[0].folder));
  await f.restoreTrash(r.id);assert.equal(await fs.readFile(path.join(dir,'important.txt'),'utf8'),'original');await assert.rejects(fs.stat(target));assert.deepEqual(await f.trashList(),[]);await assert.rejects(f.restoreTrash(r.id));
 }finally{await fs.rm(dir,{recursive:true,force:true});}
});
test('recovery refuses overwrite, retains entry and original bytes; successful retry after conflict',async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'paker-conflict-'));
 try{
  const name='report.txt',original=path.join(dir,name);await fs.writeFile(original,'original');
  const f=new Files(),root=await f.grant(dir),r=await f.trash((await f.list(root.id))[0].id),[e]=await f.trashList();const saved=path.join(dir,e.folder,name);
  await fs.writeFile(original,'new');await assert.rejects(f.restoreTrash(r.id));assert.equal(await fs.readFile(original,'utf8'),'new');assert.equal(await fs.readFile(saved,'utf8'),'original');assert.equal((await f.trashList()).length,1);
  await fs.unlink(original);await f.restoreTrash(r.id);assert.equal(await fs.readFile(original,'utf8'),'original');
 }finally{await fs.rm(dir,{recursive:true,force:true});}
});
test('recovery rejects unknown handles, directories, changed files, existing hardlinks and changed saved contents',async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'paker-scope-'));
 try{
  await fs.writeFile(path.join(dir,'a.txt'),'x');await fs.writeFile(path.join(dir,'b.txt'),'x');await fs.link(path.join(dir,'b.txt'),path.join(dir,'link.txt'));
  await fs.writeFile(path.join(dir,'c.txt'),'x');
  const f=new Files(),root=await f.grant(dir),list=await f.list(root.id),id=n=>list.find(x=>x.name===n).id;
  await fs.writeFile(path.join(dir,'a.txt'),'changed');
  for(const handle of [root.id,'outside',id('a.txt'),id('b.txt')])await assert.rejects(f.trash(handle));
  assert.equal((await f.trashList()).length,0);
  const r=await f.trash(id('c.txt')),[e]=await f.trashList();const saved=path.join(dir,e.folder,'c.txt');
  await fs.writeFile(saved,'modified');await assert.rejects(f.restoreTrash(r.id));assert.equal(await fs.readFile(saved,'utf8'),'modified');await assert.rejects(fs.stat(path.join(dir,'c.txt')));
 }finally{await fs.rm(dir,{recursive:true,force:true});}
});
test('batch rename plans prefix, suffix and numbering while preserving extensions',()=>{
 const files=[{id:'a',kind:'file',name:'a.txt'},{id:'b',kind:'file',name:'b.tar.gz'},{id:'c',kind:'file',name:'.env'}];
 for(const [mode,value,want] of [['prefix','new-',['new-a.txt','new-b.tar.gz','new-.env']],['suffix','-v2',['a-v2.txt','b.tar-v2.gz','.env-v2']],['number','photo-',['photo-01.txt','photo-02.gz','photo-03']]]){
  const p=C.planRename(files,files,mode,value);assert.equal(p.valid,true);assert.deepEqual(p.rows.map(r=>r.name),want);
 }
 assert.equal(C.planRename(files,files,'prefix','../').valid,false);
 assert.equal(C.planRename(files,files,'prefix','').valid,false);
 assert.equal(C.planRename(files,[...files,{name:'NEW-A.TXT',kind:'folder'}],'prefix','new-').valid,false);
 assert.equal(C.planRename([{...files[0]},{...files[1],name:'A.TXT'}],files,'prefix','x').valid,false);
 assert.throws(()=>C.planRename([files[0],files[0]],files,'prefix','x'));
});
test('native batch renames two files, preserves bytes, rejects existing destinations and stale handles',async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'paker-batch-'));
 try{
  await fs.writeFile(path.join(dir,'a.txt'),'alpha');await fs.writeFile(path.join(dir,'b.txt'),'beta');await fs.mkdir(path.join(dir,'occupied'));
  const f=new Files(),root=await f.grant(dir),list=await f.list(root.id),id=n=>list.find(x=>x.name===n).id;
  const req=(x,y)=>JSON.stringify([{id:id('a.txt'),name:x},{id:id('b.txt'),name:y}]);
  for(const [x,y] of [['new-a.txt','occupied'],['new-a.txt','NEW-A.TXT'],['b.txt','new-b.txt'],['../escape','new-b.txt']])await assert.rejects(f.batchRename(req(x,y)));
  assert.equal(await fs.readFile(path.join(dir,'a.txt'),'utf8'),'alpha');
  const r=await f.batchRename(req('new-a.txt','new-b.txt'));assert.equal(r.status,'success');assert.equal(r.completed.length,2);
  assert.equal(await fs.readFile(path.join(dir,'new-a.txt'),'utf8'),'alpha');assert.equal(await fs.readFile(path.join(dir,'new-b.txt'),'utf8'),'beta');await assert.rejects(fs.stat(path.join(dir,'a.txt')));
  await assert.rejects(f.batchRename(req('next-a.txt','next-b.txt')));await assert.rejects(f.undo());
 }finally{await fs.rm(dir,{recursive:true,force:true});}
});
test('native batch rejects different parents, duplicate handles, changed or multiply linked files before any rename',async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'paker-batch-scope-'));
 try{
  await fs.mkdir(path.join(dir,'sub'));for(const n of ['a','b','c'])await fs.writeFile(path.join(dir,n),'data');
  await fs.writeFile(path.join(dir,'sub','d'),'data');await fs.link(path.join(dir,'c'),path.join(dir,'linked'));
  const f=new Files(),root=await f.grant(dir),list=await f.list(root.id),id=n=>list.find(x=>x.name===n).id,d=(await f.list(id('sub')))[0].id;
  await fs.writeFile(path.join(dir,'b'),'changed');
  for(const other of [d,id('a'),id('b'),id('c'),root.id,'missing'])await assert.rejects(f.batchRename(JSON.stringify([{id:id('a'),name:'new-a'},{id:other,name:'new-b'}])));
  assert.equal(await fs.readFile(path.join(dir,'a'),'utf8'),'data');await assert.rejects(fs.stat(path.join(dir,'new-a')));
 }finally{await fs.rm(dir,{recursive:true,force:true});}
});
test('batch stops after late destination collision and reports verified, failed and unstarted entries',async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'paker-batch-late-'));const originalLink=fs.link;
 try{
  for(const n of ['a','b','c'])await fs.writeFile(path.join(dir,n),n);
  const f=new Files(),root=await f.grant(dir),list=await f.list(root.id);let calls=0;
  fs.link=async(a,b)=>{if(++calls===2)await fs.writeFile(b,'intruder');return originalLink(a,b);};
  const r=await f.batchRename(JSON.stringify(list.map(x=>({id:x.id,name:'new-'+x.name}))));
  assert.equal(r.status,'partial');assert.equal(r.completed.length,1);assert.equal(r.remaining,1);
  assert.equal(await fs.readFile(path.join(dir,r.failed.from),'utf8'),r.failed.from);assert.equal(await fs.readFile(path.join(dir,r.failed.to),'utf8'),'intruder');
  assert.equal(await fs.readFile(path.join(dir,r.completed[0].to),'utf8'),r.completed[0].from);assert.equal(calls,2);
 }finally{fs.link=originalLink;await fs.rm(dir,{recursive:true,force:true});}
});


test('file suggestion adapter accepts only bounded extension and SDK capability IDs',()=>{
 assert.equal(C.fileCapability('PDF'),'pdf-read');
 assert.equal(C.fileCapability('docx'),'documents');
 assert.equal(C.fileCapability('7z'),'archive');
 assert.equal(C.fileCapability('private.pdf'),null);
 assert.equal(C.fileCapability('/tmp/report.pdf'),null);
 assert.equal(C.fileCapability('__proto__'),null);
 assert.equal(C.fileCapability('exe'),null);
 assert.equal(C.fileCapability('mp4'),null); // no verified local video-play match
 assert.deepEqual(C.taskRecommendations('pdf-read'),['pdf-reader','pdf-editor']);
 assert.deepEqual(C.taskRecommendations('private.pdf'),[]);
 assert.deepEqual(C.taskRecommendations('__proto__'),[]);
 const result=C.taskRecommendations('archive');result.push('unknown');
 assert.deepEqual(C.taskRecommendations('archive'),['paker']);
});
test('session learning explicit, bounded, clearable, counts requests not launches',()=>{
 const pref=C.createTaskPreferences();
 assert.equal(pref.record('documents'),false);
 pref.setEnabled('true');assert.equal(pref.enabled,false);
 pref.setEnabled(true);
 assert.equal(pref.record('documents'),true);assert.deepEqual(pref.hints(),[]);
 pref.record('documents');assert.deepEqual(pref.hints(),[{capability:'documents',requests:2,apps:['office','print-to-pdf']}]);
 assert.equal(pref.record('C:/private.docx'),false);
 for(let i=0;i<200;i++)pref.record('documents');
 assert.equal(pref.hints()[0].requests,100);
 pref.reset();assert.deepEqual(pref.hints(),[]);
 pref.record('archive');pref.record('archive');pref.setEnabled(false);pref.setEnabled(true);
 assert.deepEqual(pref.hints(),[]);assert.deepEqual(C.createTaskPreferences().hints(),[]);
});
