const test = require('node:test');
const assert = require('node:assert/strict');
const { report, format, prefill } = require('../feedback/report.js');
const sample = {kind:'bug',app:'Menedżer Paker',version:'1.2.15',platform:'Android',description:'Problem z aktualizacją',steps:'Krok 1\r\nKrok 2'};
test('only explicit allowlisted fields', () => {
  const value = report({...sample,password:'secret',deviceId:'123',file:'/private/file'});
  assert.deepEqual(Object.keys(value), ['schema','kind','app','version','platform','description','steps']);
  assert.equal(value.steps,'Krok 1\nKrok 2');
  assert.equal(JSON.parse(format(sample)).description,sample.description);
});
test('rejects invalid types, required values, controls and limits', () => {
  for(const value of [{kind:'unknown'},{platform:'Unknown'},{app:' '},{description:' '},{app:'a\nb'},{description:'\u0001bad'},{description:'a'.repeat(4001)},{description:123}])
    assert.throws(() => report({...sample,...value}));
});
test('supports Polish and encodes untrusted content as text', () => {
  assert.equal(JSON.parse(format({...sample,description:'<img onerror=alert(1)> łóżko'})).description,'<img onerror=alert(1)> łóżko');
});
test('prefill only allows benign app ID, version and language in fragment', () => {
  assert.deepEqual(prefill('#app=paker-menedzer&version=1.2.15&lang=pl'),{app:'paker-menedzer',version:'1.2.15',lang:'pl'});
  assert.deepEqual(prefill('#app=%3Cimg%3E&version=a%0Ab&lang=de&description=secret'),{app:'',version:'',lang:''});
});
