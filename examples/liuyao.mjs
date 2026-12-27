// Synthetic, fixed vector. No user database, language model, or document search.
import assert from 'node:assert/strict';
import {reading} from '../readings.mjs';

const input = {
  question: '我和一位老朋友刚恢复联系，该怎么继续沟通？',
  topic: 'ganqing',
  method: 'liuyao',
  coins: [[3,3,3],[2,3,3],[2,3,2],[2,2,2],[3,2,2],[3,3,2]]
};
const at = '2025-06-18T02:30:00Z';
const {facts} = await reading(input, at);
const {throws: totals, mainHexagram, movingLines, changedHexagram,
       interHexagram, engineVersion, rulesetVersion} = facts;
assert.deepEqual(totals, [9,8,7,6,7,8]);
assert.deepEqual([mainHexagram, movingLines, changedHexagram, interHexagram],
                 ['水火既济', [1,4], '泽山咸', '火水未济']);
console.log(JSON.stringify({
  input, at, engineVersion, rulesetVersion, totals,
  mainHexagram, movingLines, changedHexagram, interHexagram
}, null, 2));
