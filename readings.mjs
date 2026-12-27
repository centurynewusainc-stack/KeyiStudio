import { randomUUID } from 'node:crypto';
import { calculateLiuyao } from './engines/liuyao/index.mjs';
import { calculateBazi, calculateXiaoliuren } from './engines/calendar/index.mjs';
import { drawTarot } from './engines/tarot/index.mjs';

export function fail(message, status=400) {
  throw Object.assign(new Error(message), { status });
}

export function text(value, max=180) {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > max) fail('请填写 1 至 '+max+' 个字符。');
  return value.trim();
}

import { methods, topics, theme } from './public/catalog.js';
export { theme } from './public/catalog.js';

export async function reading(input, at=new Date().toISOString()){
  const question=text(input.question);
  const topic=input.topic ?? theme(question);
  const method=input.method;
  if (typeof topic!=='string'|| !Object.hasOwn(topics,topic) || typeof method!=='string'|| !Object.hasOwn(methods,method)) fail('请确认主题和方法。');
  let facts;
  if (method==='liuyao') {
    const {coins}=input;
    if (!Array.isArray(coins)||coins.length!==6||coins.some(c=>!Array.isArray(c)||c.length!==3||c.some(x=>![2,3].includes(x)))) fail('请从初爻起完成六轮掷钱。');
    facts=await calculateLiuyao({topic,at,coins,throws:coins.map(([a,b,c])=>a+b+c)});
    facts.coins=coins;
  } else if (method==='bazi') {
    if(typeof input.date!=='string'||typeof input.time!=='string') fail('八字需提供公历日期和北京时间。');
    facts=calculateBazi({date:input.date,time:input.time});
  } else if (method==='xiaoliuren') {
    facts=calculateXiaoliuren({at});
  } else {
    if (![1,3].includes(input.count)|| !Array.isArray(input.choices)||input.choices.length!==input.count ||
        new Set(input.choices).size!==input.count || input.choices.some(i=>!Number.isInteger(i)||i<0||i>=78)) fail('请选足不重复的牌位。');
    facts=drawTarot({count:input.count,choices:input.choices});
    facts.summary=facts.cards.map(c=>c.name+'（'+(c.reversed?'逆':'正')+'）').join(' · ');
  }
  return {id:randomUUID(),question,at,method,topic,facts};
}
