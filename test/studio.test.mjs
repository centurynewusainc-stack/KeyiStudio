import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {once} from 'node:events';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {studio} from '../server.mjs';
import {theme} from '../readings.mjs';
import {openJournal} from '../journal.mjs';
const question='这份工作应该先了解哪些情况？';
const coins=[[3,3,3],[3,2,2],[2,2,2],[2,3,3],[2,3,2],[2,2,2]];
async function fixture(t) {
  const service=studio({dbfile:':memory:'});service.listen(0,'127.0.0.1');await once(service,'listening');
  const url='http://127.0.0.1:'+service.address().port;
  t.after(async()=>{service.close();await once(service,'close')});
  async function run(path,body,method=body?'POST':'GET',status=200){
    const r=await fetch(url+'/api/'+path,{method,headers:{origin:url,'x-keyi':'1','content-type':'application/json'},body:body?JSON.stringify(body):undefined});
    assert.equal(r.status,status);return r.json()
  }
  return {url,run};
}
test('问事主题优先于年份，用户可更改',()=>{
  assert.equal(theme('明年职业转型'),'shiye');assert.equal(theme('今年的感情'),'ganqing');assert.equal(theme('日常安排'),'general')
})
test('四种方法共用一次提问，保存幂等，回望不重新起卦或洗牌',async t=>{
  const {run}=await fixture(t);let id;const list=[];
  for(const params of [{method:'liuyao',coins},{method:'bazi',date:'1992-03-17',time:'12:30'},{method:'tarot',count:3,choices:[0,1,4]},{method:'xiaoliuren'}]){
    const r=await run('reading',{question,caseId:id,...params});
    assert.equal(r.topic,'shiye');assert.ok(r.facts.summary);
    if(!id)assert.deepEqual(await run('cases'),[]);
    const c=await run('save',{id:r.id,question:'不能覆盖',facts:{a:1}});
    assert.deepEqual(await run('save',{id:r.id}),c);
    id??=c.id;assert.equal(c.id,id);
    list.push(r)
  }
  const cases=await run('cases');assert.equal(cases.length,1);assert.equal(cases[0].total,4);
  const q=await run('cases/'+id+'/note',{body:'保留这句话。'});
  assert.equal(q.notes[0].body,'保留这句话。');
  for(const r of list)assert.deepEqual(q.readings.find(a=>a.id===r.id).facts,r.facts);
  await run('reading',{question:'不同的问题',caseId:id,method:'xiaoliuren',topic:'shiye'},'POST',409);
  await run('cases/'+id,undefined,'DELETE');assert.deepEqual(await run('cases'),[])
})
test('八字缺失时辰、无效日期、重复牌位、伪币值均拒绝',async t=>{
 const {run}=await fixture(t);
 for(const param of [{method:'bazi',date:'2001-01-01'},{method:'bazi',date:'2017-02-29',time:'22:11'},{method:'tarot',count:3,choices:[1,2,1]},{method:'liuyao',coins:[...coins.slice(1),[4,1,3]]},{method:'no'}]){
    await run('reading',{question,...param},'POST',400)
 }
 assert.deepEqual(await run('cases'),[])
})
test('跨站与非白名单文件不可读；测试使用独立内存库',async t=>{
 const {url,run}=await fixture(t);
 assert.equal((await fetch(url+'/api/cases')).status,403)
 assert.equal((await fetch(url+'/api/cases',{headers:{origin:'https://example.org','X-Keyi':'1'}})).status,403)
 for(const k of ['/server.mjs','/journal.sqlite','/../server.mjs','/engines/calendar/index.mjs','/.env'])assert.equal((await fetch(url+k)).status,404)
 const r=await run('reading',{question,method:'xiaoliuren'});await run('discard',{id:r.id});await run('save',{id:r.id},'POST',410);
})
test('关闭并重新打开本机数据库仍可恢复原记录，测试库与正式数据隔离',t=>{
 const scratch=mkdtempSync(join(tmpdir(),'keyi-check-'));t.after(()=>rmSync(scratch,{recursive:true}));
 const name=join(scratch,'test.sqlite');let store=openJournal(name);
 const id=store.save({question,topic:'general',id:'saved',at:'2026-01-01T00:00:00.000Z',facts:{same:7},method:'test'});
 store.addNote(id,'再看');store.close();store=openJournal(name);
 assert.equal(store.get(id).readings[0].facts.same,7);assert.equal(store.get(id).notes[0].body,'再看');
 store.close()
})
