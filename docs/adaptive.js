'use strict';
const levels=['Výběr ze čtyř','Tři pokusy s nápovědou','Dva pokusy bez nápovědy','Jeden pokus bez nápovědy'];
// Last 5 distinct studies, with a threshold to avoid promotion by replay.
function levelState(events){
 const recent=[],seen=new Set();
 for(let i=events.length-1;i>=0&&recent.length<5;i--){
  const e=events[i];
  if(e.mode!=='adaptive')continue;
  if(recent.length&&recent[0].level!==e.level)break;
  if(seen.has(e.id))continue;
  recent.push(e);seen.add(e.id)
 }
 const prev=recent[0],level=Number.isInteger(prev?.level)&&levels[prev.level]?prev.level:0;
 const same=recent;
 const good=same.filter(e=>e.result>0&&!e.assisted).length;
 if(level>0&&same.length>=2&&same.slice(0,2).every(e=>e.result<0))return {level:level-1,n:0,good:0};
 if(level<3&&good>=4)return {level:level+1,n:0,good:0};
 return {level,n:same.length,good}
}
function adaptiveWeights(events){
 const stats=new Map();
 for(const e of events.slice(-40)){
  if(!['adaptive','daily','free','choices','timed','urgent'].includes(e.mode))continue;
  const r=stats.get(e.region)||[0,0];r[0]++;if(e.result<0)r[1]++;stats.set(e.region,r)
 }
 return new Map([...stats].map(([key,[n,bad]])=>[key,n<3?1:1+2*bad/n]))
}
// Weighted reservoir sampling avoids sorting and shuffling the entire deck.
function pickCase(list,mode){
 const adaptive=mode==='adaptive',weights=adaptive?adaptiveWeights(profile.events):null;
 const recent=new Set(),limit=Math.min(24,list.length-1);
 for(let i=profile.events.length-1;i>=0&&recent.size<limit;i--){
  const e=profile.events[i];if(e.mode===mode)recent.add(e.id)
 }
 let picked,total=0,best=-1;
 for(const f of list){
  const rank=(f.id!==lastId?4:0)+(!recent.has(f.id)?2:0)+(!profile.cards[f.id]?1:0);
  if(rank<best)continue;
  if(rank>best){best=rank;total=0}
  const weight=weights?.get(f.region)||1;
  total+=weight;if(Math.random()*total<weight)picked=f
 }
 return picked
}
function adaptivePanel(){
 const {level,n,good}=levelState(profile.events);
 const box=document.createElement('section');box.className='card';
 box.innerHTML='<span class="eyebrow">ADAPTIVNÍ TRÉNINK · '+(level+1)+' / 4</span><h2>'+levels[level]+'</h2><p class="sub">'+(level===3?'Nejvyšší úroveň':good+' ze 4 správně bez nápovědy')+' · hodnoceno '+n+' z posledních 5 různých případů</p><details><summary>Jak se mění obtížnost?</summary><p>Čtyři správné odpovědi bez nápovědy z posledních pěti různých případů na stejné úrovni tě posunou výš. Dvě chyby za sebou znamenají návrat o úroveň níž. Častěji se objevují oblasti, ve kterých chybuješ. Denní výzva má vlastní pravidla.</p></details>';
 const start=action('Adaptivní trénink →',()=>launch('adaptive'),'primary');
 const available=deck('adaptive').length;
 start.disabled=!available;
 if(available<4){
  const tip=document.createElement('p');tip.className='sub';
  tip.textContent='Pro postup potřebuješ čtyři různé případy. Zkus rozšířit filtr.';box.append(tip)
 }
 box.append(start);$('modes').before(box)
}
