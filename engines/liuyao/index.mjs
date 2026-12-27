import {execFile} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const path = fileURLToPath(new URL('./bin/liuyao-' + process.platform + '-' + process.arch, import.meta.url));
const topics = new Set(['general','ganqing','shiye','caifu']);

function validated(input) {
  if (!input || typeof input !== 'object') throw new TypeError('请先完成六次起卦。');
  const {throws: totals, topic='general', coins, at=new Date().toISOString()}=input;
  if (!Array.isArray(totals) || totals.length!==6 ||
      !Array.from(totals).every(v=>Number.isInteger(v) && v>=6 && v<=9)) {
    throw new TypeError('请从初爻到上爻输入六个数，每个为 6、7、8 或 9。');
  }
  if (!topics.has(topic)) throw new TypeError('请确认问事类型。');
  if (typeof at!=='string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,3})?Z$/.test(at)
      || !Number.isFinite(Date.parse(at)) || new Date(at).toISOString().slice(0,19)!==at.slice(0,19)) {
    throw new TypeError('请提供有效的 UTC 起卦时间。');
  }
  if (coins!==undefined && (!Array.isArray(coins) || coins.length!==6 ||
       !Array.from(coins).every((line,i)=>Array.isArray(line) && line.length===3 &&
         Array.from(line).every(x=>x===2 || x===3) && line[0]+line[1]+line[2]===totals[i]))) {
    throw new TypeError('六次的三枚钱值必须各为 2 或 3，且与每爻合计相符。');
  }
  return {topic, at:new Date(at).toISOString(), throws:[...totals], ...(coins?{coins:coins.map(line=>[...line])}:{})};
}

function calculate(input) {
  return new Promise((resolve,reject)=>{
    const p=execFile(path,[],{encoding:'utf8',timeout:4500,maxBuffer:128*1024,windowsHide:true},
      (error,stdout)=>{
        if(error) {
          reject(new Error(['ENOENT','EACCES'].includes(error.code)
            ?'当前系统缺少六爻计算程序，请在六爻模块目录执行 ./build.sh。'
            :'六爻计算未完成，未写入历史。'));
          return;
        }
        try { resolve(JSON.parse(stdout)); }
        catch { reject(new Error('无法读取六爻结果。')); }
      });
    // Only the timestamp, topic and six line values enter the calculator.
    p.stdin?.on('error',()=>{});
    p.stdin?.end(JSON.stringify(input));
  });
}

export async function calculateLiuyao(input) {
  const fields=validated(input);
  const {facts,evidence,factsHash,evidenceHash}=await calculate(fields);
  const lines=facts.lines.map(l=>({...l,isYang:l.rawValue===7||l.rawValue===9}));
  const shi=lines.find(l=>l.isWorld);
  const ying=lines.find(l=>l.isResponse);
  const position=l=>'第'+l.position+'爻（'+l.sixRelative+'、'+l.branch+l.element+'）';
  const movement=facts.movingLines.length
    ?'第'+facts.movingLines.join('、')+'爻动，变为'+facts.changedHexagram
    :'六爻皆静，本卦不变';
  return {
    ...facts,...fields,lines,evidence,factsHash,evidenceHash,topicLabel:evidence.topicLabel,
    summary:'本卦为'+facts.mainHexagram+'，'+movement+'。',
    highlights:[
      '世爻在'+position(shi)+'，应爻在'+position(ying)+'。',
      evidence.godChain[evidence.selectedFactKey].replace(/。?$/u,'。'),
      evidence.timingEvidence[0] ?? evidence.limitations[0],
    ]
  };
}
