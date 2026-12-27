import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, lstatSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { drawTarot, listDeck } from './index.mjs';

test('all 78 original faces are local and have the recorded identity and hash', () => {
  const deck = listDeck();
  const {cards} = JSON.parse(readFileSync(new URL('./deck.json', import.meta.url)));
  assert.equal(deck.length, 78);
  assert.equal(new Set(deck.map(x => x.id)).size, 78);
  assert.equal(new Set(deck.map(x => x.image)).size, 78);
  assert.equal(readdirSync(new URL('./cards/', import.meta.url)).length, 78);
  deck.forEach(({ id, name, nameEn, index, deckIndex, image }, i) => {
    assert.equal(index, i);
    assert.equal(deckIndex, i + 1);
    assert.equal(name, cards[i].nameZh);
    assert.equal(nameEn, cards[i].nameEn);
    assert.equal(image, '/tarot/' + String(i + 1).padStart(3, '0') + '-' + id + '.png');
    const file = new URL('./cards/' + image.split('/').pop(), import.meta.url);
    assert.ok(lstatSync(file).isFile());
    assert.equal(createHash('sha256').update(readFileSync(file)).digest('hex'), cards[i].sha256);
    for (const orientation of ['upright', 'reversed']) {
      const card = drawTarot({ count: 1, indices: [i], orientations: [orientation] }).cards[0];
      assert.equal(card.id, id);
      assert.equal(card.reversed, orientation === 'reversed');
      assert.deepEqual(card.keywords, cards[i][orientation]);
      assert.ok(card.keywords.length > 0);
    }
  });
});

test('three cards have fixed positions and the stored draw can be reconstructed', () => {
  const shot = drawTarot({indices: [0, 1, 77], orientations: ['upright','reversed','upright']});
  assert.deepEqual(shot.cards.map(c => c.position), ['过去','现在','未来']);
  assert.deepEqual(shot.cards.map(c => c.name), ['愚者','魔术师','星币国王']);
  assert.deepEqual(shot.cards[1].keywords, ['欺骗操控','浪费潜力','缺乏专注']);
  assert.deepEqual(drawTarot(shot.replay).cards, shot.cards);
  assert.deepEqual(JSON.parse(JSON.stringify(shot)), shot);
});

test('choices use unique slots, one-card and three-card draws both work', () => {
  for (let i=0; i<32; i++) {
    for (const opts of [{}, {choices: [1, 28, 77]}, {count:1, choices:[0]}]) {
      const x=drawTarot(opts);
      assert.equal(new Set(x.cards.map(c=>c.index)).size,opts.count ?? 3);
      assert.deepEqual(drawTarot(x.replay).cards,x.cards);
    }
  }
});

test('reject ambiguities, duplicates, invalid positions, and unsupported spreads', () => {
  for (const opts of [
    {count: 2}, {count: 0}, {count: '3'}, {indices: [1,1,2]}, {indices: [0,1,78]},
    {choices: [-1,1,2]}, {indices:[1,2]}, {choices:['0',1,2]}, {choices:[1.5,1,2]},
    {indices: [0,1,2],choices: [0,1,2]}, {orientations: ['bad','upright','upright']},
    {indices: Array(3)}, {orientations: Array(3)}, {choices: null}
  ]) assert.throws(()=>drawTarot(opts));
});

test('consumers cannot mutate the shared catalogue', () => {
  const cards=listDeck();
  cards[0].name='test';
  const shot=drawTarot({count:1,indices:[0],orientations:['upright']});
  assert.equal(shot.cards[0].name,'愚者');
  shot.cards[0].keywords[0]='test';
  assert.equal(drawTarot(shot.replay).cards[0].keywords[0],'新开始');
});
