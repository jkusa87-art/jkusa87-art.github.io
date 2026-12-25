/* Paker SDK: release diagnostics v1 — pure metadata validation, no networking or installation. */
(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory();
  else root.PakerReleaseDiagnostics=factory();
})(typeof window==='undefined'?globalThis:window,function(){
'use strict';
const OWNER='jkusa87-art', GH='https://github.com/', API='https://api.github.com/repos/';
const PLATFORMS=Object.freeze(['windows','android','linux','mac-arm','mac-x86']);
const validRepo=r=>typeof r==='string' && /^jkusa87-art\/[A-Za-z0-9][A-Za-z0-9._-]{0,99}$/i.test(r);
const validTag=t=>typeof t==='string' && /^[vV]?[0-9]+\.[0-9]+(?:\.[0-9]+){0,2}$/.test(t);
const validAsset=n=>typeof n==='string' && /^[A-Za-z0-9][A-Za-z0-9_.-]{0,199}$/.test(n);
const MAX_ASSET_SIZE=4*1024**3;
function catalogRows(data){
  if(!data||data.format!==1||!Array.isArray(data.apps))throw Error('catalog');
  const manager=OWNER+'/Paker-Menedzer';
  const res=[{name:'Menedżer Paker',nameEn:'Paker Manager',repo:manager,files:{
    windows:[{repo:manager,name:'Paker-Menedzer-Windows.exe'},{repo:manager,name:'PakerMenedzer-Setup-{version}.exe'},{repo:manager,name:'SHA256SUMS.txt'}],
    android:[{repo:manager,name:'Paker-Menedzer-Android.apk'}]}}];
  for(const a of data.apps){
    if(!a||a.game||!validRepo(a.repo))continue;
    const files={};
    const add=(p,repo,name)=>{
      if(!files[p])files[p]=[];
      if(!files[p].some(f=>f.repo===repo&&f.name===name))files[p].push({repo,name});
    };
    if(typeof a.asset==='string'&&a.asset)add('windows',a.repo,a.asset);
    for(const p of PLATFORMS){if(typeof a.downloads?.[p]==='string'&&a.downloads[p])add(p,a.repo,a.downloads[p]);}
    for(const p of ['windows-portable','windows-old','windows-old-portable']){if(typeof a.downloads?.[p]==='string'&&a.downloads[p])add('windows',a.repo,a.downloads[p]);} // dodatkowe pliki dla Windows w tej samej kolumnie
    if(a.android&&validRepo(a.android.repo||a.repo))add('android',a.android.repo||a.repo,a.android.asset||null);
    if(!Object.keys(files).length)continue;
    res.push({name:a.names?.pl||a.name||a.repo.split('/')[1],nameEn:a.names?.en||a.nameEn||a.name||a.repo.split('/')[1],repo:a.repo,files});
  }
  return res;
}
function releaseResult(status,data){
  if(status===404)return {kind:'none'};
  if(status!==200)return {kind:'unknown',reason:Number.isInteger(status)&&status>=100&&status<=599?'HTTP '+status:'Invalid release response'};
  if(!data||data.draft!==false||data.prerelease!==false||!validTag(data.tag_name)||!Array.isArray(data.assets))return {kind:'unknown',reason:'Invalid release response'};
  return {kind:'release',tag:data.tag_name,assets:data.assets,at:data.published_at};
}
function inspect(file,result){
  if(!file)return {kind:'na'};
  if(!result||result.kind==='unknown')return {kind:'unknown',detail:result?.reason||''};
  if(result.kind==='none')return {kind:'missing',detail:'noRelease'};
  if(result.kind!=='release'||!validTag(result.tag)||!Array.isArray(result.assets))return {kind:'unknown',detail:'Invalid release response'};
  const version=result.tag.replace(/^v/i,'');
  const name=typeof file.name==='string'?file.name.replaceAll('{version}',version):'';
  if(!validAsset(name)||!validRepo(file.repo))return {kind:'unknown',detail:'noAssetName',tag:result.tag};
  const matches=result.assets.filter(a=>a&&a.name===name);
  if(matches.length!==1)return {kind:'missing',detail:name,tag:result.tag};
  const match=matches[0];
  const expected=GH+file.repo+'/releases/download/'+result.tag+'/'+name;
  if(match.state!=='uploaded'||match.browser_download_url!==expected||!Number.isSafeInteger(match.size)||match.size<=0||match.size>MAX_ASSET_SIZE||typeof match.digest!=='string'||!/^sha256:[0-9a-f]{64}$/i.test(match.digest))
    return {kind:'unknown',detail:name,reason:'invalidMetadata',tag:result.tag};
  return {kind:'ok',detail:name,tag:result.tag};
}
function rowState(cells){
  if(cells.some(c=>c.kind==='missing'))return 'missing';
  if(cells.some(c=>c.kind==='unknown'))return 'unknown';
  return 'ok';
}

function recordsFor(rows,outcomes){
  return rows.map(row=>{
    const cells=PLATFORMS.map(p=>row.files[p]?.map(f=>inspect(f,outcomes.get(f.repo)))||[{kind:'na'}]);
    return {row,cells,state:rowState(cells.flat())};
  });
}
function makeReport(rows,outcomes){
  const targets=[];
  const totals={ok:0,missing:0,unknown:0};
  for(const row of rows){
    for(const platform of PLATFORMS){
      for(const file of row.files[platform]||[]){
        const result=inspect(file,outcomes.get(file.repo));
        const status=result.kind==='ok'||result.kind==='missing'?result.kind:'unknown';
        const template=typeof file.name==='string'&&validAsset(file.name.replaceAll('{version}','1.0.0'))?file.name:null;
        const reason=result.reason||result.detail;
        const issue=['noRelease','noAssetName','invalidMetadata','Invalid release response','Network / timeout','API rate limit / access'].includes(reason)||(/^HTTP [1-5][0-9]{2}$/.test(reason||''))?reason:null;
        targets.push({repository:validRepo(file.repo)?file.repo:null,platform,assetTemplate:template,tag:validTag(result.tag)?result.tag:null,status,issue});
        totals[status]++;
      }
    }
  }
  return {format:1,kind:'paker-release-metadata',checkedAt:new Date().toISOString(),totals,targets};
}
return Object.freeze({version:1,OWNER,GH,API,PLATFORMS,catalogRows,releaseResult,inspect,rowState,recordsFor,makeReport});
});
