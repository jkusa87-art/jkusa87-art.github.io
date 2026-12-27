const { test } = require('node:test'), assert = require('node:assert/strict'), S = require('../suggest.js');
/* odpowiedzi YouTube sprawdzone 27 grudnia 2026: sklejone słowa z literówką nie dają nic, rozdzielone są poprawiane */
const YT = { 'karolk modzelewski': ['karol modzelewski', 'karol mo', 'karol dąbrowski'], 'litlem big': ['little big', 'little big planet', 'little big town'], 'karolmodzelewski': ['karol modzelewski', 'karol modzelewski stand up'], 'karol modz': ['karol modzelewski', 'karol modzelewski stand up'] };
const mk = () => { const asked = []; return { asked, s: S.init({ lang: 'pl', ask: async (q) => { asked.push(q); return YT[q] || []; } }) }; };
test('literówki i sklejone słowa', async () => {
  for (const [q, w] of [['karolkmodzelewski', 'karol modzelewski'], ['litlembig', 'little big'], ['karolmodzelewski', 'karol modzelewski'], ['karolk modzelewski', 'karol modzelewski']]) assert.equal(await mk().s.fix(q), w, q);
});
test('dobry wpis zostaje bez zmian', async () => { const m = mk(); assert.equal(await m.s.fix('karol modz'), ''); assert.equal(await m.s.fix('karol modzelewski'), ''); assert.ok(m.asked.length <= 2); assert.equal(await mk().s.fix('zupełnie nieznane hasło', ['Little Big']), ''); });
test('bez internetu pomagają kanały i historia', async () => { const s = S.init({ lang: 'pl', ask: async () => null }); assert.equal(await s.fix('karolkmodzelewski', ['Nintendo of America', 'KAROL MODZELEWSKI - kanał oficjalny']), 'karol modzelewski'); assert.equal(await s.fix('litlembig', ['Little Big']), 'little big'); });
test('dopasowanie nie jest zbyt luźne', () => { assert.equal(S.fits('kot', 'kod'), null); assert.equal(S.fits('muzyka', 'nintendo'), null); assert.ok(S.fits('nintedno', 'Nintendo of America')); assert.ok(S.starts('modzel', 'KAROL MODZELEWSKI')); assert.ok(S.splits('karolkmodzelewski').length <= 14); });
