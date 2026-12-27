import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateBazi, calculateXiaoliuren } from './index.mjs';

const invalid = fn => assert.throws(fn, e => e instanceof RangeError && e.status === 400);

test('八字与易命的年月日时、十神及表层五行口径一致', () => {
  const chart = calculateBazi({date:'1990-01-01',time:'12:00'});
  assert.deepEqual(chart.result.pillars, {year:'己巳',month:'丙子',day:'丙寅',hour:'甲午'});
  assert.deepEqual(chart.result.tenGods,{year:'伤官',month:'比肩',hour:'偏印'});
  assert.deepEqual(chart.result.wuxing,{木:2,火:4,土:1,金:0,水:1});
  assert.equal(chart.result.dayMaster,'丙');
  assert.equal(chart.result.birthMoment.resolvedUtc,'1990-01-01T04:00:00.000Z');
  assert.equal(chart.result.policy.trueSolarTime,false);
  assert.equal(chart.policyVersion,'bazi-chart-v1');
  assert.deepEqual(JSON.parse(JSON.stringify(chart)),chart);
});

test('八字在 23:00 换日柱，而不是在 00:00', () => {
  const at = (date,time) => calculateBazi({date,time}).result.pillars;
  assert.equal(at('2000-01-07','22:59').day,'甲子');
  assert.equal(at('2000-01-07','23:00').day,'乙丑');
  assert.equal(at('2000-01-07','23:30').day,at('2000-01-08','00:00').day);
});

test('公历越界、时分缺失、未来出生及夏令时错位不会生成八字', () => {
  assert.equal(calculateBazi({date:'2000-02-29',time:'00:00'}).method,'bazi');
  for (const [date, time] of [
    ['1900-02-29','00:00'],['2024-04-31','07:00'],['2000-04-21',undefined],
    ['2000-01-01','未知'],['2000-01-01','4:30'],['2000-01-01','24:00'],
    ['1991-04-14','02:30'],['1991-09-15','01:30'],['2399-01-01','00:00'],
  ]) invalid(()=>calculateBazi({date,time}));
  assert.equal(calculateBazi({date:'1991-07-01',time:'08:00'}).result.birthMoment.utcOffsetMinutes,540);
});

test('小六壬固定上海民用时间，取闰月原月数', () => {
  const a=calculateXiaoliuren({at:'2025-07-25T00:00:00Z'});
  assert.deepEqual(a,calculateXiaoliuren({at:'2025-07-25T08:00:00+08:00'}));
  assert.deepEqual(a.result,{
    type:'xiaoliuren', lunarMonth:6,lunarDay:1,isLeapMonth:true,
    hourBranch:'辰',hourNumber:5,monthPalace:'空亡',dayPalace:'空亡',
    finalPalace:'赤口',localDate:'2025-07-25',localTime:'08:00:00',
    at:'2025-07-25T00:00:00.000Z',timezoneId:'Asia/Shanghai',
  });
  assert.deepEqual(JSON.parse(JSON.stringify(a)),a);
});

test('小六壬从本位开始数，23 点进入子时，0 点才换农历日', () => {
  const at=ts=>calculateXiaoliuren({at:ts}).result;
  const morning=at('2024-04-13T00:00:00Z');
  assert.deepEqual([morning.monthPalace,morning.dayPalace,morning.finalPalace],['速喜','大安','小吉']);
  const before=at('2024-04-13T14:59:59Z'),lateZi=at('2024-04-13T15:00:00Z'),midnight=at('2024-04-13T16:00:00Z');
  assert.equal(before.hourBranch,'亥');
  assert.equal(lateZi.hourBranch,'子');
  assert.equal(before.lunarDay,lateZi.lunarDay);
  assert.equal(lateZi.lunarDay,5);
  assert.equal(midnight.lunarDay,6);
  assert.equal(lateZi.finalPalace,'大安');
  assert.equal(midnight.finalPalace,'留连');
});

test('小六壬默认读取本机时钟，指定 ISO 时拒绝时间归一化、无时区或非法日期', () => {
  const start=Date.now();
  const stamp=Date.parse(calculateXiaoliuren().result.at);
  assert.ok(stamp>=start && stamp<=Date.now());
  for(const at of [null,'','yesterday','2024-04-31T00:00:00Z','2024-04-13T05:00','2024-04-13T24:00:00Z','2024-04-13T04:29:60Z']) {
    invalid(()=>calculateXiaoliuren({at}));
  }
});

test('小六壬按北京时间跨日，不同偏移写法得到相同结果', () => {
  const midnight = calculateXiaoliuren({at:'2024-04-14T00:00:00+08:00'});
  for (const at of ['2024-04-13T16:00:00Z', '2024-04-13T12:00:00-04:00']) {
    assert.deepEqual(calculateXiaoliuren({at}), midnight);
  }
  assert.equal(midnight.result.localDate, '2024-04-14');
  assert.equal(midnight.result.localTime, '00:00:00');
  assert.equal(midnight.result.hourBranch, '子');

  const before = calculateXiaoliuren({at:'2024-04-13T15:59:59Z'}).result;
  assert.equal(before.localDate, '2024-04-13');
  assert.equal(before.localTime, '23:59:59');
  assert.equal(before.hourBranch, '子');
  assert.equal(midnight.result.lunarDay, before.lunarDay + 1);
});
