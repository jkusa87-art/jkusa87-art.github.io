const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { test } = require('node:test');
const sdk = require('../paker-sdk/release-diagnostics.js');
const {catalogRows, releaseResult, inspect, rowState, recordsFor, makeReport} = sdk;
const repo='jkusa87-art/Paker-Menedzer', tag='v1.2.20';
const file={repo,name:'PakerMenedzer-Setup-{version}.exe'};
const name='PakerMenedzer-Setup-1.2.20.exe';
const asset={name,state:'uploaded',size:10,digest:'sha256:'+'a'.repeat(64),browser_download_url:'https://github.com/'+repo+'/releases/download/'+tag+'/'+name};
const release=assets=>releaseResult(200,{tag_name:tag,draft:false,prerelease:false,assets});
test('all four required Manager files',()=>{
 const rows=catalogRows({format:1,apps:[]});
 assert.equal(rows[0].files.windows.length,3);
 assert.equal(rows[0].files.android.length,1);
 assert.equal(rows[0].files.windows[2].name,'SHA256SUMS.txt');
});
test('keeps both setup and portable downloads',()=>{
 const rows=catalogRows({format:1,apps:[{id:'one',repo:'jkusa87-art/Tool',asset:'Tool.exe',downloads:{windows:'Tool-windows.zip'},android:{asset:'Tool.apk'}}]});
 assert.equal(rows[1].files.windows.length,2);
 assert.equal(rows[1].files.android.length,1);
});
test('exact tag and metadata',()=>assert.equal(inspect(file,release([asset])).kind,'ok'));
test('missing and duplicate asset cannot be OK',()=>{
 assert.equal(inspect(file,release([])).kind,'missing');
 assert.equal(inspect(file,release([asset,asset])).kind,'missing');
});
test('invalid metadata cannot be OK',()=>{
 for(const bad of [{digest:null},{digest:'sha256:abc'},{size:0},{size:4*1024**3+1},{size:1.5},{browser_download_url:'https://example.com/file.exe'},{state:'new'}])
   assert.equal(inspect(file,release([{...asset,...bad}])).kind,'unknown');
});
test('previews and nonnumeric stable tags are unverified',()=>{
 for(const bad of [{prerelease:true},{draft:true},{tag_name:'v1.2.20-preview.1'}])
   assert.equal(releaseResult(200,{tag_name:tag,draft:false,prerelease:false,assets:[asset],...bad}).kind,'unknown');
});
test('unknown metadata and absent files stay distinct',()=>{
 assert.equal(inspect(file,releaseResult(403,null)).kind,'unknown');
 assert.equal(inspect(file,releaseResult(404,null)).kind,'missing');
 assert.equal(rowState([{kind:'ok'},{kind:'unknown'}]),'unknown');
 assert.equal(rowState([{kind:'ok'},{kind:'missing'}]),'missing');
});

test('live catalog exposes every distribution target',()=>{
 const data=JSON.parse(fs.readFileSync('apps.json','utf8').replace(/^\uFEFF/,''));
 const expected=new Set();
 for(const a of data.apps){
   if(a.asset)expected.add(a.repo+'|'+a.asset);
   if(a.android)expected.add((a.android.repo||a.repo)+'|'+a.android.asset);
   for(const n of Object.values(a.downloads||{}))expected.add(a.repo+'|'+n);
 }
 const rows=catalogRows(data);
 const actual=new Set(rows.slice(1).flatMap(r=>Object.values(r.files).flat().map(f=>f.repo+'|'+f.name)));
 assert.deepEqual([...actual].sort(),[...expected].sort());
});

test('invalid caller result is never trusted',()=>{
 assert.equal(inspect(file,{kind:'release',tag:'../bad',assets:[]}).kind,'unknown');
 assert.equal(inspect(file,{kind:'release',tag,assets:null}).kind,'unknown');
 assert.equal(inspect(file,{kind:'unexpected'}).kind,'unknown');
});
test('report counts all targets, including unverified and missing, with no raw release or client fields',()=>{
 const rows=catalogRows({format:1,apps:[]});
 const outcomes=new Map([[repo,release([{...asset,secret:'never publish this value'}])]]);
 const report=makeReport(rows,outcomes);
 assert.equal(report.format,1);
 assert.equal(report.kind,'paker-release-metadata');
 assert.deepEqual(report.totals,{ok:1,missing:3,unknown:0});
 assert.equal(report.targets.length,4);
 assert.equal(report.targets.find(t=>t.status==='ok').tag,tag);
 assert.ok(!JSON.stringify(report).includes('never publish'));
 assert.ok(report.targets.every(t=>!('digest' in t)&&!('browser_download_url' in t)));
 assert.deepEqual(makeReport(rows,new Map()).totals,{ok:0,missing:0,unknown:4});
 assert.equal(recordsFor(rows,outcomes)[0].state,'missing');
});
test('report omits arbitrary untrusted strings and unsafe file templates',()=>{
 const rows=[{repo:'x',files:{windows:[{repo:'https://example.com/private',name:'secret/path.exe'}]}}];
 const report=makeReport(rows,new Map());
 assert.equal(report.targets[0].repository,null);
 assert.equal(report.targets[0].assetTemplate,null);
 assert.equal(report.targets[0].status,'unknown');
 assert.ok(!JSON.stringify(report).includes('secret/path'));
});
test('SDK browser export and panel script load without syntax errors',()=>{
 const ctx=vm.createContext({window:{}});
 vm.runInContext(fs.readFileSync('paker-sdk/release-diagnostics.js','utf8'),ctx);
 assert.equal(ctx.window.PakerReleaseDiagnostics.version,1);
 const html=fs.readFileSync('release-status/index.html','utf8');
 assert.ok(html.includes('src="../paker-sdk/release-diagnostics.js"'));
 assert.ok(html.includes('id="export"'));
 assert.ok(html.includes('window.PakerReleaseDiagnostics'));
 new vm.Script(html.match(/<script>([\s\S]*?)<\/script>/)[1]);
});
