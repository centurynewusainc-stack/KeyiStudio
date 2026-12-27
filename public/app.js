'use strict';
const $=id=>document.getElementById(id);
const root=$('main');
const html=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
import {methods,topics,theme} from './catalog.js';
const reflections={shiye:'下一步能用什么低成本的尝试，验证你对这件事的判断？',ganqing:'哪些是你亲眼看到的事实？哪些还需要和对方确认？',caifu:'先核对哪些数字和风险，再考虑实际决定？',general:'面对这个问题，还有哪些事实值得补充？'};
const samples=['最近的工作该如何取舍？','怎样改善和朋友的沟通？','如何安排下周的计划？'];
const stamp=x=>new Date(x).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai',hour12:false,month:'long',day:'numeric',year:'numeric',hour:'2-digit',minute:'2-digit'});
let page='home', question='', topic='general', method='', coins=[],picked=[],spread=3,current=null,parent=null,records=[],busy=false,toastId,manual=false;
function say(msg){clearTimeout(toastId);$('toast').textContent=msg;$('toast').hidden=false;toastId=setTimeout(()=>$('toast').hidden=true,3300)}
function ask(title,info,yes){
 return new Promise(resolve=>{
  const d=$('confirm');$('confirm-title').textContent=title;$('confirm-info').textContent=info;$('continue').textContent=yes;
  $('cancel').onclick=()=>d.close('cancel');$('continue').onclick=()=>d.close('yes');
  d.onclose=()=>resolve(d.returnValue==='yes');d.returnValue='cancel';d.showModal();
 });
}
async function api(path,body,verb){
 const r=await fetch('/api/'+path,{method:verb||(body?'POST':'GET'),headers:{'Content-Type':'application/json','X-Keyi':'1'},body:body?JSON.stringify(body):undefined,cache:'no-store',redirect:'error'});
 const data=await r.json();if(!r.ok)throw Error(data.error||'处理未完成。');return data;
}
function button(action,title,primary=false,attr=''){return '<button data-go="'+action+'" class="'+(primary?'primary':'')+'" '+attr+'>'+title+'</button>'}
function image(m){return '<img alt="" src="/art/'+methods[m][2]+'.png">'}
function reset(){question='';topic='general';parent=null;current=null;manual=false;coins=[];picked=[]}
function show(name,content,scroll=true){
 page=name;root.innerHTML=content;const zone=name==='guide'?'guide':name==='history'||name==='case'?'history':'home';
 for(const id of ['home','history','guide'])$('nav-'+id).classList.toggle('active',id===zone);
 document.title='可易 · '+$('nav-'+zone).textContent;
 if(scroll)window.scrollTo(0,0);
}
function home(){
 const today=new Date();
 const solar=today.toLocaleDateString('zh-CN',{month:'long',day:'numeric',weekday:'short',timeZone:'Asia/Shanghai'});
 const lunar=today.toLocaleDateString('zh-CN-u-ca-chinese',{month:'long',day:'numeric',timeZone:'Asia/Shanghai'});
 const opt=Object.entries(topics).map(([id,n])=>'<option value="'+id+'" '+(topic===id?'selected':'')+'>'+n+'</option>').join('');
 const tiles=Object.entries(methods).map(([id,m])=>'<button class="method" data-go="method" data-id="'+id+'">'+image(id)+'<h3>'+m[0]+'<span>→</span></h3><p>'+m[1]+'</p></button>').join('');
 show('home','<div class="hero"><img src="/art/sky.png" alt=""><div class="date">'+html(solar)+'　·　农历'+html(lunar)+'</div>'+
  '<h1>'+(parent?'换个角度，再看<span class="ink">同一问</span>':'今天，想问点<span class="ink">什么？</span>')+'</h1>'+
  '<div class="ask paper"><textarea id="question" maxlength="180" aria-label="写下你的问题" placeholder="写下让你犹豫的那件事…" '+(parent?'readonly':'')+'>'+html(question)+'</textarea>'+
  '<div class="row"><label><small>主题　</small><select id="topic" '+(parent?'disabled':'')+'>'+opt+'</select></label><small id="count">'+question.length+' / 180</small></div></div>'+
  (parent?'<div class="examples"><span>保存后将加入原记录</span>'+button('resume','返回回望')+button('new','另起一问')+'</div>':'<div class="examples"><span>试试</span>'+samples.map((t,i)=>button('sample',t,false,'data-id="'+i+'"')).join('')+'</div>')+
  '</div><div class="section"><h2>选一种方法</h2>'+button('guide','如何选择 ↗')+'</div><div class="methods">'+tiles+'</div>'+
  '<p class="local">只在你点击保存后记入本机回望　·　未保存结果暂存一小时</p>');
 $('question').oninput=()=>{question=$('question').value;$('count').textContent=question.length+' / 180';guess()};
 $('topic').onchange=()=>{manual=true;topic=$('topic').value};
}
function guess(){
 if(manual)return;
 topic=theme(question.trim());
 if($('topic'))$('topic').value=topic;
}
function guide(){
 show('guide','<div class="wrap"><h1>方法手册</h1><p>一个问题可以换用多种方法。把结果保存在同一条回望里，便于日后核对。</p>'+
 Object.entries(methods).map(([k,m])=>'<div class="paper guideRow">'+image(k)+'<div><h2>'+m[0]+'</h2><p>'+m[3]+'</p>'+button('method','用'+m[0]+' →',false,'data-id="'+k+'"')+'</div></div>').join('')+'<p class="hint">本版展示规则计算和牌面关键词，没有调用 AI，也不向外部服务传送问题。请勿把结果作为投资、医疗或其他重大决定的依据。</p></div>');
}
function startPanel(){
 const m=methods[method];
 show('steps','<div class="wrap"><button class="back" data-go="back">← 返回选法</button><div class="head"><h1>'+m[0]+'</h1><small>'+topics[topic]+'</small></div><p class="lede">'+html(question)+'</p><section class="paper block" id="form"></section><p class="hint">'+m[3]+'</p></div>');
 renderStep();
}
function lineText(n){return ['老阴','少阳','少阴','老阳'][n-6]}
function hex(values){
 return '<div class="cast">'+[5,4,3,2,1,0].map(i=>{
  const v=values[i],move=v===6||v===9;
  return '<div class="stem '+(move?'move':'')+'"><small>'+['初爻','二爻','三爻','四爻','五爻','上爻'][i]+'</small><span class="'+(v?v%2?'yang':'yin':'wait')+'"></span><b>'+(v?lineText(v)+' '+v:'—')+'</b></div>'
 }).join('')+'</div>'
}
const sum=c=>c.reduce((a,b)=>a+b,0);
function renderStep(){
 const f=$('form');
 if(method==='liuyao'){
  const last=coins.at(-1)||[];
  f.innerHTML='<div class="row"><h2>三钱起卦</h2><small>'+coins.length+' / 6 轮</small></div><div class="coins">'+[0,1,2].map(i=>'<div class="coin '+(last[i]===2?'backside':'')+'">'+(last[i]===3?'阳':last[i]===2?'阴':'易')+'</div>').join('')+'</div>'+
  '<p class="center" aria-live="polite">'+(last.length?last.join(' + ')+' = '+sum(last)+'　'+lineText(sum(last)):'每轮掷三枚钱，从下往上记一爻。')+'</p>'+hex(coins.map(sum))+
  '<div class="actions center">'+(coins.length===6?button('calc','查看卦象',true):button('toss','掷第'+('一二三四五六'[coins.length])+'轮',true))+(coins.length===0?button('all','一次掷完六轮'):'')+'</div>';
 }else if(method==='tarot'){
  const n=picked.length;
  const grid=f.querySelector('.draw-grid');
  if(!grid){
   f.innerHTML='<div class="head"><h2>抽取牌面</h2><div class="tabs">'+[1,3].map(x=>'<button class="'+(x===spread?'active':'')+'" data-go="size" data-id="'+x+'">'+(x===1?'单张':'三张')+'</button>').join('')+'</div></div>'+
   '<p data-role="tarot-hint"></p>'+
   '<div class="draw-grid">'+Array.from({length:12},(_,i)=>'<button aria-label="第 '+(i+1)+' 个牌位" data-id="'+i+'" data-go="card" class="cardback"></button>').join('')+'</div>'+
   '<div class="actions center">'+button('calc','翻牌　'+n+' / '+spread,true,n===spread?'':'disabled')+button('random','随机选牌')+'</div>';
  }
  f.querySelectorAll('button[data-go="size"]').forEach(b=>b.classList.toggle('active',+b.dataset.id===spread));
  const hint=f.querySelector('[data-role="tarot-hint"]');
  if(hint)hint.textContent='从洗好的 78 张牌中，展示 12 个位置。按顺序选 '+spread+' 张，再次点击可取消。';
  f.querySelectorAll('button[data-go="card"]').forEach(b=>{
   const i=+b.dataset.id,pos=picked.indexOf(i),selected=pos!==-1;
   b.setAttribute('aria-pressed',String(selected));
   b.classList.toggle('chosen',selected);
   b.disabled=n===spread&&!selected;
   b.textContent=selected?String(pos+1):'✧';
  });
  const reveal=f.querySelector('button[data-go="calc"]');
  if(reveal){reveal.textContent='翻牌　'+n+' / '+spread;reveal.disabled=n!==spread}
 }else if(method==='bazi'){
  f.innerHTML='<h2>出生资料</h2><p>请填写公历日期和北京时间。未知时辰可以改用小六壬。</p><form id="birth"><div class="fields"><label>出生日期<input id="birthdate" type="date" min="1600-01-01" required></label><label>出生时间<input type="time" id="birthtime" required></label></div><div class="actions"><button class="primary" type="submit">排出四柱</button><button type="button" data-go="quick">不知道时辰</button></div></form>';
  $('birth').onsubmit=e=>{e.preventDefault();invoke('calc')};
 }else{
  f.innerHTML='<h2>按当前北京时间起课</h2><p>采用点击时的农历月、日和时辰。无需填写生日。</p><div class="actions">'+button('calc','此刻起课',true)+'</div>';
 }
}
function details(m,f){
 if(m==='tarot')return '<div class="spread">'+f.cards.map(c=>'<figure><small>'+html(c.position)+'</small><button data-go="zoom" data-id="'+c.index+'" aria-label="打开'+html(c.name)+'原图"><img class="'+(c.reversed?'flip':'')+'" src="'+html(c.image)+'" alt="'+html(c.name)+'"></button><b>'+html(c.name)+'</b><small>'+(c.reversed?'逆位':'正位')+'</small></figure>').join('')+'</div>';
 if(m==='liuyao'){
  return '<h2 class="center">'+html(f.mainHexagram)+(f.movingLines.length?' → '+html(f.changedHexagram):' · 静卦')+'</h2>'+hex(f.throws)+
   '<div class="bars"><span>'+html(f.dayGanzhi)+'日</span><span>'+html(f.monthBranch)+'月</span><span>旬空 '+html(f.voidBranches.join('、'))+'</span></div>'+
   '<details><summary>逐爻查看原始钱值与排盘</summary><div class="table"><table><thead><tr><th>位置</th><th>钱值</th><th>六神</th><th>六亲</th><th>地支五行</th><th>世应</th></tr></thead><tbody>'+
   f.lines.slice().reverse().map(l=>'<tr>'+[l.position,f.coins[l.position-1].join(' · '),l.sixGod,l.sixRelative,l.branch+l.element,l.isWorld?'世':l.isResponse?'应':'—'].map(x=>'<td>'+html(x)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div></details>';
 }
 const r=f.result;
 if(m==='bazi')return '<div class="facts">'+['year','month','day','hour'].map((k,i)=>'<div class="pillar '+(i===2?'day':'')+'"><small>'+'年月日时'[i]+'柱</small><strong>'+html([...r.pillars[k]].join('\n'))+'</strong><small>'+html(i===2?'日主':r.tenGods[k])+'</small></div>').join('')+'</div><div class="bars">'+Object.entries(r.wuxing).map(([k,v])=>'<span>'+html(k)+' '+v+'</span>').join('')+'</div><p class="center">'+html(r.birthMoment.localDate+' '+r.birthMoment.localTime)+' · 北京时间</p>';
 return '<div class="facts">'+[r.monthPalace,r.dayPalace,r.finalPalace].map((v,i)=>'<div class="pillar '+(i===2?'day':'')+'"><small>'+['月宫','日宫','时宫'][i]+'</small><strong>'+html(v)+'</strong></div>').join('')+'</div>';
}
function renderResult(saved=false){
 const f=current.facts,m=current.method;
 const extra=saved&&parent.readings.length>1?'<div class="tabs">'+parent.readings.map((r,i)=>'<button data-go="reading" data-id="'+i+'" class="'+(r.id===current.id?'active':'')+'">'+methods[r.method][0]+' · '+(parent.readings.length-i)+'</button>').join('')+'</div>':'';
 const note=saved?'<div class="block paper"><h2>回望手记</h2><p>'+reflections[topic]+'</p><textarea id="note" maxlength="1000" class="note-input" aria-label="补记" placeholder="记录后来发生的事、你的想法或下一步…"></textarea><div class="actions">'+button('note','添加补记',true)+'</div>'+parent.notes.map(n=>'<div class="note"><small>'+stamp(n.at)+'</small>'+html(n.body)+'</div>').join('')+'</div>':'';
 show(saved?'case':'draft','<div class="wrap"><button class="back" data-go="'+(saved?'history':'back')+'">← '+(saved?'全部记录':'返回选法')+'</button><div class="head"><small>'+topics[topic]+'　/　'+methods[m][0]+'</small><small>'+stamp(current.at)+' · 北京时间</small></div><h1>'+html(question)+'</h1><p class="lede">'+html(f.summary)+'</p>'+extra+
  '<div class="block paper">'+details(m,f)+'<div class="section"><h2>'+(m==='tarot'?'牌面关键词':'计算依据')+'</h2><small>本地规则</small></div><ol>'+(f.highlights||f.signals).map(x=>'<li>'+html(x)+'</li>').join('')+'</ol><details><summary>方法与版本</summary><p>'+methods[m][3]+'</p><code>'+html([f.engineVersion,f.rulesetVersion,f.policyVersion,f.deckVersion,f.keywordVersion].filter(Boolean).join(' · '))+'</code></details></div>'+
  '<div class="actions">'+(saved?button('again','同一问题，换种方法',true)+button('new','另起一问'):button('save',parent?'加入原记录':'保存到回望',true)+button('back','重新选择'))+'</div>'+
  (saved?note+'<div class="actions">'+button('remove','删除这条记录',false)+'</div>':'<p class="hint">尚未保存。保存后可补记，或把不同方法的结果放在一起查看。</p>')+'</div>');
}
function list(){
 const filter=$('search').value.toLowerCase().trim();
 const rows=records.filter(r=>(r.question+topics[r.topic]+r.methods.split(',').map(m=>methods[m][0]).join(' ')).toLowerCase().includes(filter));
 $('entries').innerHTML=rows.map(r=>'<button class="entry" data-go="case" data-id="'+r.id+'">'+image(r.methods.split(',')[0])+'<div><strong>'+html(r.question)+'</strong><small>'+r.methods.split(',').map(m=>methods[m][0]).join(' · ')+'　/　'+r.total+' 份结果　/　'+stamp(r.updated)+'</small></div><span>→</span></button>').join('')||'<div class="block paper center"><h2>'+(records.length?'没有匹配的记录':'还没有回望记录')+'</h2><p>'+(records.length?'试试其他关键词。':'在结果页点击「保存到回望」，就能在这里重新打开。')+'</p>'+button('new','去问事',true)+'</div>';
}
async function history(){
 records=await api('cases');
 show('history','<div class="wrap"><div class="head"><h1>回望</h1>'+button('new','＋ 另起一问')+'</div><p>只显示这台电脑上主动保存的 '+records.length+' 个问题。</p><input type="search" id="search" aria-label="搜索记录" placeholder="搜索问题、主题或方法"><div id="entries"></div></div>');
 $('search').oninput=list;list()
}
function openCase(x,i=0){
 parent=x;current=x.readings[i];question=x.question;topic=x.topic;manual=true;renderResult(true)
}
async function leave(){
 if(page==='draft'){
  if(!await ask('离开未保存的结果？','离开后不会写入回望，抽牌和起卦结果也不会保留。','离开'))return false;
  await api('discard',{id:current.id}).catch(()=>{});current=null;
 }
 if(page==='steps'&&(coins.length||picked.length||$('birthdate')?.value)&&!await ask('退出本次输入？','尚未提交的内容会丢失。','退出'))return false;
 if($('note')?.value.trim()&&!await ask('放弃未提交的补记？','已经保存的记录不会变动。','放弃补记'))return false;
 return true;
}
function toss(){return Array.from(crypto.getRandomValues(new Uint8Array(3)),x=>2+(x&1))}
async function action(go,id){
 if(['home','history','guide','new','back','again','reading','remove'].includes(go)&&!await leave())return;
 if(go==='home'||go==='new'||go==='back'||go==='again'){
  if(go==='new'||(go==='home'&&parent))reset();if(go==='again'){manual=true;current=null}home();return;
 }
 if(go==='guide'){if(page==='case')reset();guide();return}
 if(go==='history'){reset();await history();return}
 if(go==='sample'){manual=false;question=samples[+id];$('question').value=question;$('count').textContent=question.length+' / 180';guess();$('question').focus();return}
 if(go==='resume'){openCase(parent);return}
 if(go==='method'){
  if(!question.trim()){if(page!=='home')home();$('question').focus();say('请先写下一个问题。');return}
  question=question.trim();if(!manual)guess();method=id;coins=[];picked=[];spread=3;startPanel();return
 }
 if(go==='quick'){method='xiaoliuren';startPanel();return}
 if(go==='toss'||go==='all'){while(coins.length<6){coins.push(toss());if(go==='toss')break}renderStep();return}
 if(go==='size'){picked=[];spread=+id;renderStep();return}
 if(go==='card'){const i=+id;if(picked.includes(i))picked=picked.filter(x=>x!==i);else if(picked.length<spread)picked.push(i);renderStep();return}
 if(go==='random'){picked=[];while(picked.length<spread){const n=crypto.getRandomValues(new Uint8Array(1))[0];if(n<252&&!picked.includes(n%12))picked.push(n%12)}renderStep();return}
 if(go==='calc'){
  const payload={question,topic,method,caseId:parent?.id};
  if(method==='liuyao')payload.coins=coins;
  if(method==='bazi')Object.assign(payload,{date:$('birthdate').value,time:$('birthtime').value});
  if(method==='tarot')Object.assign(payload,{choices:picked,count:spread});
  current=await api('reading',payload);renderResult();return
 }
 if(go==='save'){openCase(await api('save',{id:current.id}));say('已保存到本机回望。');return}
 if(go==='note'){const body=$('note').value.trim();if(!body){$('note').focus();say('请先写下补记。');return}const i=parent.readings.findIndex(r=>r.id===current.id);openCase(await api('cases/'+parent.id+'/note',{body}),i);$('note').scrollIntoView({block:'center'});say('已加入这一问。');return}
 if(go==='case'){openCase(await api('cases/'+id));return}
 if(go==='reading'){openCase(parent,+id);return}
 if(go==='zoom'){const c=current.facts.cards.find(c=>c.index===+id);$('big').src=c.image;$('big').alt=c.name+' · 原图';$('picture').showModal();return}
 if(go==='close'){$('picture').close();return}
 if(go==='remove'&&await ask('删除这条回望？','这一个问题的 '+parent.readings.length+' 份结果和所有补记会一同移除，无法撤销。','确认删除')){
  await api('cases/'+parent.id,null,'DELETE');reset();await history();say('已删除这一问。')
 }
}
async function invoke(go,id){
 if(busy)return;
 busy=true;
 try{await action(go,id)}catch(e){say(e.message==='Failed to fetch'?'无法连接本机服务，请重新打开可易。':e.message)}
 finally{busy=false}
}
document.addEventListener('click',e=>{const b=e.target.closest('button[data-go]');if(b&&!b.disabled)invoke(b.dataset.go,b.dataset.id)});
window.addEventListener('beforeunload',e=>{if(page==='draft'||$('note')?.value.trim()||(page==='steps'&&(picked.length||coins.length))){e.preventDefault();e.returnValue=''}});
home();
