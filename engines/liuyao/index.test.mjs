import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { calculateLiuyao as cast } from './index.mjs';

const source = {throws:[9,8,7,6,7,8], topic:'ganqing', at:'2025-06-18T02:30:00Z'};
test('Dart source matches the candidate and its attribution',async()=>{
  const read=(name)=>readFile(new URL(name,import.meta.url));
  const m=JSON.parse(await read('provenance.json'));
  assert.equal(createHash('sha256').update(await read('lib/liuyao_engine.dart')).digest('hex'),m.keyiSource.sha256);
  assert.equal(m.sourceFiles.length,8);
  assert.match(String(await read('THIRD_PARTY_NOTICES.md')),/Copyright \(c\) 2025 mingyu/);
});

test('reference vector, ordered coin input and topic handling',async()=>{
  const q = await cast(source);
  assert.deepEqual([q.mainHexagram,q.changedHexagram,q.interHexagram,q.palace,q.palaceStage],['水火既济','泽山咸','火水未济','坎','三世']);
  assert.deepEqual(q.movingLines,[1,4]);
  assert.deepEqual(q.lines.map(x=>x.isYang),[true,false,true,false,true,false]);
  assert.deepEqual(q.lines.map(x=>x.rawValue),source.throws);
  const coins=[[3,3,3],[2,3,3],[2,3,2],[2,2,2],[3,2,2],[3,3,2]];
  const raw=await cast({...source,coins});
  assert.deepEqual(raw.coins,coins);
  assert.equal(q.factsHash,raw.factsHash);
  assert.equal(q.evidenceHash,raw.evidenceHash);
  const hidden=await cast({...source,topic:'caifu'});
  assert.equal(hidden.factsHash,q.factsHash);
  assert.equal(hidden.evidence.selectedFactKey,'evidence.yongshen.hidden.3.妻财');
  assert.notEqual(hidden.evidenceHash,q.evidenceHash);
  assert.equal(hidden.highlights.length,3);
});

test('candidate iOS vector and no-change case',async()=>{
  const q=await cast({...source,topic:'general',throws:[9,7,6,8,7,6]});
  assert.equal(q.mainHexagram,'水泽节');
  assert.equal(q.changedHexagram,'巽为风');
  assert.deepEqual(q.movingLines,[1,3,6]);
  const c=await cast({...source,topic:'shiye',throws:[7,7,7,7,7,7]});
  assert.equal(c.mainHexagram,'乾为天');
  assert.equal(c.changedHexagram,c.mainHexagram);
  assert.deepEqual(c.movingLines,[]);
  assert.match(c.summary,/六爻皆静/);
});

test('UTC+08:00 month and 23:00 day boundaries',async()=>{
  assert.equal((await cast({...source,at:'2025-03-05T09:00:00Z'})).monthBranch,'卯');
  const early=await cast({...source,at:'2025-06-18T14:59:59Z'});
  const late=await cast({...source,at:'2025-06-18T15:00:00Z'});
  assert.equal(early.dayGanzhi,'戊午');
  assert.equal(late.dayGanzhi,'己未');
  assert.equal(late.castMetadata.localWallTime,'2025-06-18T23:00:00');
});

test('invalid totals, throws, times and topics refuse to cast',async()=>{
  for (const fields of [
    {throws:[6,7,8,9,7]}, {throws:[0,6,7,8,9,7]}, {throws:[7,7,7,7,7.1,7]},
    {at:'2026-02-29T13:01:00Z'}, {at:'2026-02-28T25:01:00Z'}, {at:'today'},
    {topic:'unknown'}, {coins:Array(6).fill([2,2,2])}, {coins:Array(6).fill([3,3,4])}
  ]) await assert.rejects(cast({...source,...fields}),TypeError);
});
