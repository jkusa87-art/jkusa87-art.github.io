const fs = require('node:fs/promises');
const {constants}=require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const {previewSpec,validName,filenameKey,MAX_BATCH}=require('../shared/core.js');
const sameIdentity=(a,b)=>a.dev===b.dev&&a.ino===b.ino;
const sameData=(a,b)=>sameIdentity(a,b)&&a.size===b.size&&a.mtimeMs===b.mtimeMs;
const sameSnapshot=(a,b)=>sameData(a,b)&&a.ctimeMs===b.ctimeMs;
async function digest(p,expected){
 const handle=await fs.open(p,constants.O_RDONLY|(constants.O_NOFOLLOW||0));
 try{
  const before=await handle.stat();
  if(!before.isFile()||!sameSnapshot(before,expected))throw Error('file changed before read');
  const hash=crypto.createHash('sha256');
  for await(const buf of handle.createReadStream({autoClose:false}))hash.update(buf);
  if(!sameSnapshot(await handle.stat(),before))throw Error('file changed during read');
  return hash.digest('hex');
 }finally{await handle.close();}
}
class Files {
  #handles=new Map();
  #undo=null;
  #recovery=new Map();
  #id(p,root,kind,s,rootS){const id=crypto.randomUUID();this.#handles.set(id,{p,root,kind,s,rootS});return id;}
  async grant(p){const real=await fs.realpath(p);const s=await fs.lstat(real);if(!s.isDirectory())throw Error('not a folder');return {id:this.#id(real,real,'folder',s,s),name:path.basename(real)||real};}
  async #validate(h){
    if(!h)throw Error('invalid handle');
    const real=await fs.realpath(h.p);if(real!==h.p)throw Error('redirected path');
    const rel=path.relative(h.root,real);
    if(rel==='..'||rel.startsWith('..'+path.sep)||path.isAbsolute(rel))throw Error('outside selection');
    if(!sameIdentity(await fs.lstat(h.root),h.rootS))throw Error('root changed');
    const s=await fs.lstat(real);if(s.isSymbolicLink()||!(h.kind==='folder'?s.isDirectory():s.isFile())||!sameIdentity(s,h.s))throw Error('invalid or stale handle');
    if(h.kind==='file'&&!sameSnapshot(s,h.s))throw Error('file changed');
    return {...h,s};
  }
  async #resolve(id,kind){
    const h=this.#handles.get(id);if(!h||kind&&h.kind!==kind)throw Error('invalid handle');
    return this.#validate(h);
  }
  async list(id){
    const h=await this.#resolve(id,'folder');const result=[];
    for(const entry of await fs.readdir(h.p,{withFileTypes:true})){
      if(entry.isSymbolicLink()||!entry.isDirectory()&&!entry.isFile())continue;
      try{const p=path.join(h.p,entry.name);if(await fs.realpath(p)!==p)continue;const s=await fs.lstat(p);if(s.isSymbolicLink())continue;const kind=s.isDirectory()?'folder':s.isFile()?'file':null;if(!kind)continue;result.push({id:this.#id(p,h.root,kind,s,h.rootS),name:entry.name,kind,size:kind==='file'?s.size:0,modified:s.mtimeMs});}catch{}
    }
    return result;
  }
  async mkdir(id,name){if(!validName(name))throw Error('invalid name');const h=await this.#resolve(id,'folder');await fs.mkdir(path.join(h.p,name));return true;}
  async copy(fileId,folderId){
    const a=await this.#resolve(fileId,'file');const b=await this.#resolve(folderId,'folder');const name=path.basename(a.p);
    if(!validName(name))throw Error('invalid name');const target=path.join(b.p,name);
    const expected=await digest(a.p,a.s);await this.#validate(a);await this.#validate(b);
    await fs.copyFile(a.p,target,constants.COPYFILE_EXCL);
    // If validation fails retain the copy for inspection; never delete a potentially replaced path.
    const dest=await fs.lstat(target);
    if(!dest.isFile()||dest.isSymbolicLink()||dest.size!==a.s.size||await digest(target,dest)!==expected)throw Error('copy unverified; inspect destination');
    await this.#validate(a);
    return {status:'success',sha256:expected};
  }
  async preview(id){
    const a=await this.#resolve(id,'file'),spec=previewSpec(path.basename(a.p));
    if(!spec||a.s.size>spec.limit)throw Error('preview limit or type');
    const h=await fs.open(a.p,constants.O_RDONLY|(constants.O_NOFOLLOW||0));
    try{
      if(!sameSnapshot(await h.stat(),a.s))throw Error('file changed before preview');
      const buf=Buffer.alloc(a.s.size+1);let offset=0;
      while(offset<buf.length){const {bytesRead}=await h.read(buf,offset,buf.length-offset,offset);if(!bytesRead)break;offset+=bytesRead;}
      if(offset!==a.s.size||!sameSnapshot(await h.stat(),a.s))throw Error('file changed during preview');
      await this.#validate(a);
      return {bytes:offset,base64:buf.subarray(0,offset).toString('base64')};
    }finally{await h.close();}
  }
  async hash(id){
    const a=await this.#resolve(id,'file');
    if(a.s.size>256*1024*1024)throw Error('hash limit');
    const sha256=await digest(a.p,a.s);await this.#validate(a);
    return {sha256,bytes:a.s.size};
  }
  async #parent(h){
    const p=path.dirname(h.p), s=await fs.lstat(p);
    return this.#validate({p,root:h.root,kind:'folder',s,rootS:h.rootS});
  }
  async #relocate(source,dest,name){
    if(!validName(name))throw Error('invalid name');
    const a=await this.#validate(source), b=await this.#validate(dest);
    const target=path.join(b.p,name);
    if(a.s.dev!==b.s.dev)throw Error('different volume, use copy');
    if(a.s.nlink!==1)throw Error('existing hardlinks not supported');
    if(path.resolve(a.p)===path.resolve(target))throw Error('same path');
    const originalParent=await this.#parent(a);
    await this.#validate(a);await this.#validate(b);
    // Hard link is exclusive: it fails rather than replacing an existing name.
    // Once linked, both names refer to the identical file until unlink succeeds.
    await fs.link(a.p,target);
    try{
      const old=await fs.lstat(a.p), linked=await fs.lstat(target);
      if(!sameData(old,a.s)||!sameData(linked,a.s)||old.nlink!==2||linked.nlink!==2)throw Error('source or destination changed');
      await this.#validate(originalParent);await this.#validate(b);
      await fs.unlink(a.p);
    }catch{throw Error('move incomplete; check both paths, no automatic cleanup');}
    const moved=await fs.lstat(target);
    if(!sameData(moved,a.s)||moved.nlink!==1)throw Error('move unverified; inspect both paths');
    return {moved:{p:target,root:b.root,kind:'file',s:moved,rootS:b.rootS},originalParent,originalName:path.basename(a.p)};
  }
  // Recovery is adjacent to the source, not a system-wide recycle bin.
  // A unique visible folder preserves manual recovery even after the session ends.
  async trash(fileId){
    if(this.#recovery.size>=100)throw Error('recovery session limit');
    const a=await this.#resolve(fileId,'file'),parent=await this.#parent(a);
    if(!validName(path.basename(a.p))||a.s.nlink!==1||a.p.split(path.sep).some(n=>n.startsWith('Paker-Recovery-')))throw Error('unsupported recovery source');
    await this.#validate(a);await this.#validate(parent);
    const dir=await fs.mkdtemp(path.join(parent.p,'Paker-Recovery-'));
    const folder=await this.#validate({p:dir,root:parent.root,kind:'folder',s:await fs.lstat(dir),rootS:parent.rootS});
    const entry=await this.#relocate(a,folder,path.basename(a.p));
    const id=crypto.randomUUID();
    this.#recovery.set(id,{...entry,folder:path.basename(dir),created:Date.now()});
    return {status:'success',id};
  }
  async trashList(){
    return [...this.#recovery].map(([id,e])=>({id,name:e.originalName,folder:e.folder,
      origin:path.join(path.basename(e.originalParent.root)||e.originalParent.root,path.relative(e.originalParent.root,e.originalParent.p)),
      size:e.moved.s.size,created:e.created}));
  }
  async restoreTrash(id){
    const e=this.#recovery.get(id);if(!e)throw Error('unknown recovery entry');
    // Keep the entry on failure so a conflict can be resolved and retried.
    await this.#relocate(e.moved,e.originalParent,e.originalName);
    this.#recovery.delete(id);
    return {status:'success'};
  }
  async move(fileId,folderId){
    const a=await this.#resolve(fileId,'file'), b=await this.#resolve(folderId,'folder');
    this.#undo=null;this.#undo=await this.#relocate(a,b,path.basename(a.p));return {status:'success',undo:true};
  }
  async batchRename(encoded){
    if(typeof encoded!=='string'||encoded.length>50000)throw Error('invalid batch');
    const requests=JSON.parse(encoded);
    if(!Array.isArray(requests)||requests.length<2||requests.length>MAX_BATCH||requests.some(r=>!r||Object.keys(r).length!==2||typeof r.id!=='string'||r.id.length>180||!validName(r.name))||new Set(requests.map(r=>r.id)).size!==requests.length)throw Error('invalid batch');
    const jobs=[];
    for(const r of requests){
      const a=await this.#resolve(r.id,'file'),parent=await this.#parent(a);
      if(a.s.nlink!==1||jobs.some(j=>j.a.p===a.p)||jobs.length&&(parent.p!==jobs[0].parent.p||!sameIdentity(parent.s,jobs[0].parent.s)))throw Error('invalid batch scope');
      jobs.push({a,parent,name:r.name});
    }
    const parent=jobs[0].parent;
    await this.#validate(parent);
    const existing=new Set((await fs.readdir(parent.p)).map(filenameKey)),targets=new Set();
    for(const j of jobs){
      const key=filenameKey(j.name);
      if(existing.has(key)||targets.has(key))throw Error('batch name conflict');
      targets.add(key);await this.#validate(j.a);
    }
    this.#undo=null;
    const completed=[];
    for(const j of jobs){
      try{
        await this.#relocate(j.a,j.parent,j.name);
        completed.push({from:path.basename(j.a.p),to:j.name});
      }catch{
        return {status:'partial',completed,failed:{from:path.basename(j.a.p),to:j.name},remaining:jobs.length-completed.length-1};
      }
    }
    return {status:'success',completed,remaining:0};
  }
  async rename(fileId,name){
    const a=await this.#resolve(fileId,'file'), b=await this.#parent(a);
    this.#undo=null;this.#undo=await this.#relocate(a,b,name);return {status:'success',undo:true};
  }
  async undo(){
    if(!this.#undo)throw Error('no undo');
    const last=this.#undo;this.#undo=null;
    await this.#relocate(last.moved,last.originalParent,last.originalName);
    return {status:'success',undo:false};
  }
}
module.exports={Files,validName};
