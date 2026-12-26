const t = require('node:test'), assert = require('node:assert/strict'), { parse } = require('../voice.js');
const L = { list: true }, V = { watch: true }, H = {};
t('polskie polecenia', () => {
  assert.deepEqual(parse('Włącz Little Big Skibidi', 'pl', L), { do: 'first', q: 'Little Big Skibidi' }); assert.deepEqual(parse('szukaj kolędy polskie', 'pl', L), { do: 'search', q: 'kolędy polskie' });
  assert.deepEqual(parse('Sanah', 'pl', V), { do: 'search', q: 'Sanah' });
  for (const [s, n] of [['drugi', 2], ['włącz trzeci', 3], ['numer 4', 4], ['numer pięć', 5], ['Wybierz pierwszy film', 1], ['7', 7], ['wybierz szósty', 6]]) assert.deepEqual(parse(s, 'pl', L), { do: 'pick', n }, s);
  assert.deepEqual(parse('następna piosenka', 'pl', V), { do: 'next' }); assert.deepEqual(parse('włącz następny', 'pl', V), { do: 'next' }); assert.deepEqual(parse('Pauza.', 'pl', V), { do: 'pause' }); assert.deepEqual(parse('wróć', 'pl', V), { do: 'back' });
  assert.equal(parse('drugi', 'pl', H).do, 'search'); assert.equal(parse('drugie dno', 'pl', L).do, 'search'); assert.equal(parse('trzeci wymiar', 'pl', L).do, 'search'); assert.equal(parse('  ', 'pl', L), null);
});
t('inne języki', () => {
  assert.deepEqual(parse('play the Beatles', 'en', L), { do: 'first', q: 'the Beatles' }); assert.deepEqual(parse('play second', 'en', L), { do: 'pick', n: 2 }); assert.deepEqual(parse('nächstes', 'de', V), { do: 'next' });
  assert.deepEqual(parse('включи номер 2', 'ru', L), { do: 'pick', n: 2 }); assert.deepEqual(parse('播放 周杰伦', 'zh', L), { do: 'first', q: '周杰伦' });
  for (const l of ['pl', 'en', 'de', 'fr', 'es', 'it', 'pt', 'nl', 'cs', 'sk', 'uk', 'ru', 'tr', 'zh']) assert.deepEqual(parse('3', l, L), { do: 'pick', n: 3 }, l);
});
