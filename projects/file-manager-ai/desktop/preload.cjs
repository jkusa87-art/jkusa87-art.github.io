const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('desktopFiles',{request:(method,...args)=>ipcRenderer.invoke('files:request',method,args)});
