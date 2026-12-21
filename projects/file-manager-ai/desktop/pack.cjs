const fs=require('node:fs/promises');
const path=require('node:path');
const {validatePack}=require('../shared/core.js');

async function savePack(payload,choose){
 const data=validatePack(payload,'windows');
 const result=await choose({
  defaultPath:'Paker.pakerpack.json',
  filters:[{name:'Paker pack',extensions:['json']}]
 });
 if(result.canceled)return {status:'cancelled'};
 const target=result.filePath;
 if(!path.isAbsolute(target)||!target.toLowerCase().endsWith('.pakerpack.json')||
    path.basename(target).includes(':'))throw Error('Invalid pack file');
 const file=await fs.open(target,'wx',0o600);
 try{await file.writeFile(data,'utf8');await file.sync();}finally{await file.close();}
 return {status:'saved'};
}
module.exports={savePack};
