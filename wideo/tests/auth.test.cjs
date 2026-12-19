'use strict';
const assert = require('node:assert/strict');
const {webcrypto} = require('node:crypto');
const A = require('../auth-policy.js');
const now=123456;
for (const mode of ['web','desktop','android']) {
  const attempt = A.start(mode,now,webcrypto);
  assert.match(attempt.state,new RegExp('^'+mode+'\\.[0-9a-f]{64}$'));
  assert.notEqual(attempt.state,A.start(mode,now,webcrypto).state);
  const q = new URLSearchParams({state:attempt.state,access_token:'dummy-token',expires_in:'3600'}).toString();
  assert.deepEqual(A.verify(q,attempt,mode,now+1),{token:'dummy-token',exp:now+1+3600000});
  assert(!A.verify(q,null,mode,now+1));
  assert(!A.verify(q,attempt,mode,now+A.TTL+1));
  assert(!A.verify(q,attempt,mode,now-1));
  assert(!A.verify(q,A.start(mode,now,webcrypto),mode,now+1));
  assert(!A.verify(q,attempt,mode==='web'?'android':'web',now+1));
  for (const bad of [q+'&state='+attempt.state,q.replace('3600','0'),q.replace('3600','999999'),q.replace('dummy-token','bad%20token'),q+'&error=denied']) assert(!A.verify(bad,attempt,mode,now+1));
}
assert.throws(()=>A.start('unknown',now,webcrypto));
console.log('Web OAuth tests passed');
