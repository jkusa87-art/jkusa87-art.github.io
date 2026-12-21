const test=require('node:test');
const assert=require('node:assert/strict');
const {signingConfig}=require('../installer/windows-signing-config.cjs');
const base={FILE_MANAGER_WINDOWS_PROVIDER:'pfx',FILE_MANAGER_WINDOWS_PUBLISHER_SUBJECT:'CN=Fixture only',WIN_CSC_LINK:'fixture-secret',WIN_CSC_KEY_PASSWORD:'fixture-password'};
test('no credentials or publisher means no signing config',()=>{
 for(const env of [{},{...base,WIN_CSC_LINK:''},{...base,WIN_CSC_KEY_PASSWORD:''},{...base,FILE_MANAGER_WINDOWS_PUBLISHER_SUBJECT:''}])assert.throws(()=>signingConfig(env));
});
test('PFX config requires signing of main and extra PE files and never serializes credentials',()=>{
 const c=signingConfig(base);
 assert.equal(c.appId,'io.github.jkusa87art.filemanager');
 assert.equal(c.win.forceCodeSigning,true);
 assert.deepEqual(c.win.signExts,['.dll','.node']);
 assert.equal(c.win.sign.type,'signtool');
 assert.ok(!JSON.stringify(c).includes('fixture-secret'));
 assert.ok(!JSON.stringify(c).includes('fixture-password'));
});
test('Azure config delegates to restricted endpoint and omits service principal credentials',()=>{
 const env={FILE_MANAGER_WINDOWS_PROVIDER:'azure',FILE_MANAGER_WINDOWS_PUBLISHER_SUBJECT:'CN=Fixture only',AZURE_TENANT_ID:'fixture-tenant',AZURE_CLIENT_ID:'fixture-client',AZURE_CLIENT_SECRET:'fixture-secret',FILE_MANAGER_AZURE_ENDPOINT:'https://wus.codesigning.azure.net',FILE_MANAGER_AZURE_ACCOUNT:'fixture-account',FILE_MANAGER_AZURE_PROFILE:'fixture-profile'};
 const c=signingConfig(env);
 assert.equal(c.win.sign.type,'azure');
 assert.ok(!JSON.stringify(c).includes('fixture-secret'));
 assert.throws(()=>signingConfig({...env,FILE_MANAGER_AZURE_ENDPOINT:'https://codesigning.azure.net.evil.example'}));
 assert.throws(()=>signingConfig({...env,AZURE_CLIENT_SECRET:''}));
});
