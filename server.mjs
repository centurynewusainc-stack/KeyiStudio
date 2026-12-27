import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import { join, resolve } from 'node:path';
import { homedir } from 'node:os';
import { mkdirSync, lstatSync, createReadStream, statSync } from 'node:fs';
import { reading, text, theme, fail } from './readings.mjs';
import { listDeck } from './engines/tarot/index.mjs';
import { openJournal } from './journal.mjs';

const root=fileURLToPath(new URL('.',import.meta.url));
const assets=new Map();
for(const name of ['index.html','style.css','app.js','catalog.js','art/sky.png','art/mountains.png','art/bazi.png','art/dial.png','art/tarot.png','art/liuyao.png','art/seal.svg']){
  assets.set('/'+name,join(root,'public',name));
}
assets.set('/',assets.get('/index.html'));
for (const card of listDeck())assets.set(card.image,join(root,'engines/tarot/cards',card.image.slice(7)));
const send=(res,data,status=200)=>{
  res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'});
  res.end(JSON.stringify(data));
};
async function body(req){
  if(req.headers['content-type']!=='application/json')fail('只接受 JSON 数据。',415);
  const parts=[];let n=0;
  for await (const chunk of req){n+=chunk.length;if(n>12000)fail('输入过长。',413);parts.push(chunk);}
  try{const j=JSON.parse(Buffer.concat(parts).toString());if(j&&typeof j==='object'&&!Array.isArray(j))return j;}catch{}
  fail('无法识别输入。');
}
function checkId(s){if(typeof s!=='string'||!/^[0-9a-f-]{36}$/.test(s))fail('记录编号无效。');return s;}
export function studio({dbfile}){
 const journal=openJournal(dbfile);
 const drafts=new Map();
 let active=0;
 const server=createServer(async(req,res)=>{
  try{
   res.setHeader('Cache-Control','no-store');
   res.setHeader('X-Content-Type-Options','nosniff');
   res.setHeader('Referrer-Policy','no-referrer');
   res.setHeader('Content-Security-Policy',"default-src 'self'; img-src 'self'; style-src 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'none'; base-uri 'none'; connect-src 'self'");
   const host='127.0.0.1:'+server.address().port;
   if(req.headers.host!==host||req.headers.origin&&req.headers.origin!=='http://'+host)fail('仅允许本机访问。',403);
   const path=req.url;
   if(req.method==='GET'&&path==='/health')return send(res,{app:'keyi-studio',api:1});
   if(req.method==='GET'&&assets.has(path)){
    const file=assets.get(path),size=statSync(file).size;
    res.writeHead(200,{'Content-Type':({'html':'text/html; charset=utf-8','css':'text/css; charset=utf-8','js':'application/javascript; charset=utf-8','png':'image/png','svg':'image/svg+xml'})[file.split('.').pop()],'Content-Length':size,'Cache-Control':path.endsWith('.png')?'private, max-age=86400':'no-store'});
    createReadStream(file).on('error',()=>res.destroy()).pipe(res);return;
   }
   if(!path.startsWith('/api/'))fail('未找到。',404);
   if(req.headers['x-keyi']!=='1'||(req.headers['sec-fetch-site']&&req.headers['sec-fetch-site']!=='same-origin'))fail('请从可易本机页面操作。',403);
   const match=path.match(/^\/api\/cases\/([a-f0-9-]{36})(\/note)?$/);
   if(req.method==='GET'){
    if(path==='/api/cases')return send(res,journal.list());
    if(match&&!match[2])return send(res,journal.get(checkId(match[1])));
    fail('未找到记录。',404);
   }
   if(req.method==='DELETE'&&match&&!match[2]){journal.remove(match[1]);return send(res,{deleted:true});}
   if(req.method!=='POST')fail('请求方式无效。',405);
   const x=await body(req);
   if(path==='/api/theme')return send(res,{topic:theme(text(x.question))});
   if(path==='/api/reading'){
    if(active>=3)fail('正在处理其他问题，请稍后。',429);
    const parent=x.caseId ? journal.get(checkId(x.caseId)):null;
    if(parent){
      x.topic??=parent.topic;
      x.question=text(x.question);
    }
    if(parent&&(parent.question!==x.question||parent.topic!==x.topic))fail('问题已经改变，请另开问题。',409);
    active++;let value;
    try{value=await reading(x);}finally{active--}
    while(drafts.size>=64)drafts.delete(drafts.keys().next().value);
    drafts.set(value.id,{value,parent:parent?.id,time:Date.now()});return send(res,value);
   }
   if(path==='/api/save'){
    const id=checkId(x.id);
    const saved=journal.lookup(id);
    if(saved)return send(res,journal.get(saved));
    const d=drafts.get(id);
    if(!d||Date.now()-d.time>3600000)fail('未保存的结果已过期，请重新起问。',410);
    const caseId=journal.save(d.value,d.parent);
    drafts.delete(id);return send(res,journal.get(caseId));
   }
   if(path==='/api/discard'){drafts.delete(checkId(x.id));return send(res,{ok:true})}
   if(match&&match[2]){journal.addNote(match[1],x.body);return send(res,journal.get(match[1]));}
   fail('请求无效。',404);
  }catch(e){if(!res.headersSent)send(res,{error:e.status?e.message:'本次处理未完成，请重试。'},e.status||500);else res.destroy();}
 });
 const cleanup=setInterval(()=>{for(const [id,d] of drafts)if(Date.now()-d.time>3600000)drafts.delete(id)},60000);
 cleanup.unref();
 server.once('close',()=>{clearInterval(cleanup);journal.close();});
 server.maxConnections=60;server.requestTimeout=15000;
 return server;
}
if(process.argv[1]&&resolve(process.argv[1])===resolve(fileURLToPath(import.meta.url))){
 process.umask(0o077);
 const dir=process.env.KEYI_DATA_DIR||join(homedir(),'Library','Application Support','KeyiStudio');
 mkdirSync(dir,{recursive:true,mode:0o700});
 if(lstatSync(dir).isSymbolicLink())throw Error('不支持链接到其他目录作为数据路径');
 const server=studio({dbfile:join(dir,'journal.sqlite')});
 const port=Number(process.env.KEYI_PORT||8796);
 server.listen(port,'127.0.0.1',()=>console.log('可易 http://127.0.0.1:'+server.address().port));
 for(const sig of ['SIGTERM','SIGINT'])process.once(sig,()=>{server.close();server.closeIdleConnections()});
}
