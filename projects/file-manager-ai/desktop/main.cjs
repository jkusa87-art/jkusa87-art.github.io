const {app,BrowserWindow,dialog,ipcMain}=require('electron');
const path=require('node:path');
const {Files}=require('./files.cjs');
const files=new Files();
const {savePack}=require('./pack.cjs');
app.whenReady().then(()=>{
 const win=new BrowserWindow({width:1120,height:740,minWidth:360,minHeight:520,webPreferences:{preload:path.join(__dirname,'preload.cjs'),contextIsolation:true,nodeIntegration:false,sandbox:true}});
 win.webContents.setWindowOpenHandler(()=>({action:'deny'}));
 win.webContents.on('will-navigate',e=>e.preventDefault());
 const actions={savePack:payload=>savePack(payload,options=>dialog.showSaveDialog(win,options)),pick:async()=>{const r=await dialog.showOpenDialog(win,{properties:['openDirectory']});return r.canceled?null:files.grant(r.filePaths[0]);},list:id=>files.list(id),mkdir:(id,name)=>files.mkdir(id,name),copy:(id,dst)=>files.copy(id,dst),rename:(id,name)=>files.rename(id,name),move:(id,dst)=>files.move(id,dst),undo:()=>files.undo(),hash:id=>files.hash(id),preview:id=>files.preview(id),trash:id=>files.trash(id),trashList:()=>files.trashList(),restoreTrash:id=>files.restoreTrash(id),batchRename:encoded=>files.batchRename(encoded)};
 const arity={savePack:1,pick:0,list:1,mkdir:2,copy:2,rename:2,move:2,undo:0,hash:1,preview:1,trash:1,trashList:0,restoreTrash:1,batchRename:1};
 let active=false;
 ipcMain.handle('files:request',async(event,method,args)=>{
  if(event.sender!==win.webContents||event.senderFrame!==win.webContents.mainFrame||!Object.hasOwn(actions,method)||!Array.isArray(args)||args.length!==arity[method]||args.some(a=>typeof a!=='string'||a.length>(method==='batchRename'?50000:method==='savePack'?4096:180))||active)throw Error('invalid request');
  active=true;try{return await actions[method](...args);}finally{active=false;}
 });
 win.loadFile(path.join(__dirname,'../shared/index.html'));
});
app.on('window-all-closed',()=>app.quit());
