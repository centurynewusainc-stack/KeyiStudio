import { randomInt } from 'node:crypto';
import { readFileSync } from 'node:fs';

const deck = JSON.parse(readFileSync(new URL('./deck.json', import.meta.url), 'utf8'));
const cards = deck.cards;
const positions = [['past','过去'],['present','现在'],['future','未来']];
if (cards.length !== 78 || new Set(cards.map(c=>c.id)).size !== 78 ||
    cards.some((c,i) => c.image !== String(i + 1).padStart(3,'0') + '-' + c.id + '.png' ||
      !/^[a-z0-9-]+$/.test(c.id) || !c.upright?.length || !c.reversed?.length)) {
  throw new Error('塔罗牌目录不完整，请核对 deck.json。');
}

function identity(index) {
  const {id, nameZh, nameEn, image} = cards[index];
  return {index, deckIndex: index + 1, id, name: nameZh, nameZh, nameEn, image: '/tarot/' + image};
}

export function listDeck() {
  return cards.map((_, i) => identity(i));
}

function checkedPositions(values, count) {
  if (!Array.isArray(values) || values.length !== count || new Set(values).size !== count ||
      [...values].some(i => !Number.isInteger(i) || i < 0 || i >= cards.length)) {
    throw new RangeError('请选择对应数量的不同牌位，位置从 0 到 77。');
  }
  return values;
}

// Draws without replacement. An explicit selection addresses positions in a
// freshly shuffled deck, whereas replay uses the stored, resolved card indices.
function resolve(count, choices) {
  const remaining = Array.from({length: cards.length}, (_, i) => i);
  if (choices === undefined) {
    return Array.from({length: count}, () => remaining.splice(randomInt(remaining.length), 1)[0]);
  }
  checkedPositions(choices, count);
  for (let i = remaining.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [remaining[i], remaining[j]] = [remaining[j], remaining[i]];
  }
  return choices.map(slot => remaining[slot]);
}

export function drawTarot({ count = 3, indices, choices, orientations } = {}) {
  if (count !== 1 && count !== 3) throw new RangeError('支持一张或三张牌。');
  if (indices !== undefined && choices !== undefined) throw new TypeError('手选牌位与指定牌面只能传一种。');
  if (orientations !== undefined && (!Array.isArray(orientations) ||
      orientations.length !== count || [...orientations].some(o => !['upright','reversed'].includes(o)))) {
    throw new RangeError('请为每张牌指定 upright 或 reversed。');
  }
  const resolved = indices === undefined ? resolve(count, choices) : checkedPositions(indices, count);
  const spread = resolved.map((index, i) => {
    const orientation = orientations?.[i] ?? (randomInt(2) === 0 ? 'upright' : 'reversed');
    const [slot, position] = count === 1 ? positions[1] : positions[i];
    return {
      ...identity(index), slot, position, orientation, reversed: orientation === 'reversed',
      keywords: [...cards[index][orientation]]
    };
  });
  return {
    method: 'tarot', methodLabel: '塔罗',
    deckVersion: deck.deckVersion, keywordVersion: deck.keywordVersion,
    meaningAuthority: 'provisional', policyVersion: 'keyi-rws-v1',
    cards: spread,
    signals: spread.map(c => c.position + ' · ' + c.name + (c.reversed ? '（逆位）' : '（正位）') + ' · ' + c.keywords.join('、')),
    replay: {count, indices: [...resolved], orientations: spread.map(c=>c.orientation)}
  };
}
