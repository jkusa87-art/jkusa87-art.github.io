const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const sdk=require('../paker-sdk/smart-pack.js');
const rows=[{id:'paker',url:'https://example.invalid/',name:'Private name'},{id:'office'},{id:'pdf-reader'}];

test('format 1 saves only chosen IDs in review order',()=>{
  const text=sdk.encodePack(['office','paker'],rows);
  assert.equal(text,'{"format":1,"apps":["office","paker"]}');
  assert.equal(Buffer.byteLength(text,'utf8'),text.length);
});
test('rejects duplicate, unknown and unsafe IDs from either side',()=>{
  for(const ids of [null,[],['not-present'],['office','office'],[null],['office',''],Array(1),[{}],['__proto__']])
    assert.throws(()=>sdk.encodePack(ids,rows));
  for(const id of ['../doc','C:/x','a\n','a\u0000b','https://example.invalid/x','ż','-abc','a'.repeat(101),null,{}])
    assert.throws(()=>sdk.encodePack([id],[{id}]));
  assert.throws(()=>sdk.encodePack(['office'],[...rows,rows[0]]));
});
test('same limits as Paker.Intelligence.SmartWorkspace',()=>{
  const list=Array.from({length:201},(_,i)=>({id:String(i).padStart(100,'0')}));
  const ids=list.map(a=>a.id);
  assert.equal(JSON.parse(sdk.encodePack(ids.slice(0,200),list)).apps.length,200);
  assert.throws(()=>sdk.encodePack(ids,list));
});
test('browser global works without a network or storage interface',()=>{
  const context={};
  vm.runInNewContext(fs.readFileSync(path.resolve(__dirname,'../paker-sdk/smart-pack.js'),'utf8'),context);
  assert.equal(context.PakerSmartPack.encodePack(['office'],rows),sdk.encodePack(['office'],rows));
});
