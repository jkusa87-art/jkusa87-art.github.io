// Builds a transient config; no credentials are written into the file.
const fs=require('node:fs');
const path=require('node:path');
const pkg=require('../package.json');
function signingConfig(env){
 const provider=env.FILE_MANAGER_WINDOWS_PROVIDER;
 if(!env.FILE_MANAGER_WINDOWS_PUBLISHER_SUBJECT?.trim())throw Error('Missing expected publisher subject');
 const requireText=(key)=>{const v=env[key];if(typeof v!=='string'||!v.trim())throw Error('Missing '+key);return v;};
 const win={...pkg.build.win,forceCodeSigning:true,signExts:['.dll','.node']};
 if(provider==='pfx'){
  requireText('WIN_CSC_LINK');requireText('WIN_CSC_KEY_PASSWORD');
  win.sign={type:'signtool'};
 }else if(provider==='azure'){
  requireText('AZURE_TENANT_ID');requireText('AZURE_CLIENT_ID');requireText('AZURE_CLIENT_SECRET');
  const endpoint=requireText('FILE_MANAGER_AZURE_ENDPOINT');
  const url=new URL(endpoint);
  if(url.protocol!=='https:'||url.port||url.username||url.password||url.search||url.hash||url.pathname!=='/'||!url.hostname.endsWith('.codesigning.azure.net'))throw Error('Invalid Azure signing endpoint');
  win.sign={type:'azure',endpoint,codeSigningAccountName:requireText('FILE_MANAGER_AZURE_ACCOUNT'),certificateProfileName:requireText('FILE_MANAGER_AZURE_PROFILE'),publisherName:env.FILE_MANAGER_WINDOWS_PUBLISHER_SUBJECT};
 }else throw Error('Unsupported or missing Windows signing provider');
 return {...pkg.build,win};
}
module.exports={signingConfig};
if(require.main===module){
 const out=process.argv[2];if(!out)throw Error('Missing config output');
 fs.writeFileSync(path.resolve(out),JSON.stringify(signingConfig(process.env),null,2),{flag:'wx'});
}
