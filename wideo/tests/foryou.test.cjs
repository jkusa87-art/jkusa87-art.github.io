const test = require('node:test'), assert = require('node:assert/strict'), F = require('../foryou.js');
const now = Date.parse('2026-12-27T12:00:00Z'), v = (id, ch, cat, days, views) => ({ kind: 'video', id, title: id, chId: ch, cat, date: new Date(now - days * 864e5).toISOString(), views: views || 1000 });
const history = [...Array(6)].map((_, i) => ({ id: 'h' + i, chId: 'rock' })).concat([{ id: 'x1', chId: 'gry' }]), subs = [{ id: 'rock' }, { id: 'news' }];
test('najpierw kanały, które ktoś naprawdę ogląda, i różnorodnie', () => {
  const taste = F.tastes({ subs, history, liked: [] }), pool = []; for (const [ch, cat] of [['rock', '10'], ['gry', '20'], ['news', '25']]) for (let i = 0; i < 8; i++) pool.push(v(ch + i, ch, cat, i * 2));
  const r = F.rank({ taste, pool: pool.concat(v('h0', 'rock', '10', 0)), popular: [v('p1', 'obcy', '10', 1, 9e6), v('p2', 'obcy2', '99', 1, 9e6)], history, now, slot: 1 });
  assert.equal(r[0].chId, 'rock'); assert.ok(!r.some((x) => x.id === 'h0'), 'obejrzany film wraca'); assert.equal(new Set(r.map((x) => x.id)).size, r.length); assert.ok(new Set(r.slice(0, 6).map((x) => x.chId)).size >= 3);
  assert.ok(r.findIndex((x) => x.id === 'p1') < r.findIndex((x) => x.id === 'p2'), 'popularne z lubianej kategorii mają być wyżej');
  assert.ok(F.rank({ taste, pool, history, now, slot: 1, cat: '10' }).every((x) => x.cat === '10')); assert.ok(!F.rank({ taste, pool, history, now, slot: 1, no: new Set(['rock']) }).some((x) => x.chId === 'rock')); assert.equal(F.topCats(taste, pool)[0], '10');
});
test('limit YouTube: najwyżej 22 kanały, reszta na zmianę', () => {
  const taste = F.tastes({ subs: [...Array(200)].map((_, i) => ({ id: 'c' + i })), history: [], liked: [] }), a = F.channels(taste, 1), b = F.channels(taste, 2); assert.equal(a.length, 22); assert.equal(new Set(a).size, 22); assert.notDeepEqual(a, b);
});
test('duża pula układa się szybko', () => { const taste = F.tastes({ subs: [...Array(22)].map((_, i) => ({ id: 'c' + i })), history: [], liked: [] }), pool = [...Array(280)].map((_, i) => v('v' + i, 'c' + i % 22, '10', i % 30)), t = Date.now(); assert.equal(F.rank({ taste, pool, popular: [], history: [], now, slot: 3 }).length, 160); assert.ok(Date.now() - t < 150); });
