'use strict';
const $=id=>document.getElementById(id), main=$('main');
const root='https://raw.githubusercontent.com/aqswdezxaq-droid/radiology-daily-feed/main/mobile/';
const day=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Prague',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const esc=t=>String(t??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const norm=t=>t.toLocaleLowerCase('cs').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const link=(url,title)=>/^https:\/\//.test(url)?'<a target="_blank" rel="noopener noreferrer" href="'+esc(url)+'">'+esc(title)+'</a>':esc(title);
const json=async path=>{const r=await fetch(path,{cache:'no-cache'});if(!r.ok)throw Error('HTTP '+r.status);return r.json()};
let page='home',cases=[],atlas=[],today=day(),selected=0,historyDB={},cloud='Připojuji…',persist=true,sequence=0;
try{historyDB=JSON.parse(localStorage.getItem('alfirus-v1')||'{}')}catch{persist=false}
function save(){try{localStorage.setItem('alfirus-v1',JSON.stringify(historyDB))}catch{persist=false}}
const local=f=>Object.assign(f,{base:'media/'});
async function update(){
 try{
  const fresh=await json(root+'cases.json');
  if(!Array.isArray(fresh))throw Error();
  for(const f of fresh){
   if(!f.blind||!Array.isArray(f.diagnosis)||!Array.isArray(f.history)||!Array.isArray(f.synonyms)||!Array.isArray(f.teaching)||(f.target&&f.target!==f.id+"-target.png")||!/^([a-f0-9]{20})$/.test(f.id)||cases.some(a=>a.id===f.id)||!f.images?.length||!f.images.every(i=>i[0].startsWith(f.id)&&/^[\da-f-]+\.jpg$/.test(i[0]))||f.overlay!==f.id+'-m.jpg'||!f.images[f.focus])continue;
   cases.push({...f,base:root})
  }
  cloud=navigator.onLine?'Katalog připojen':'Uložená verze'
 }catch{cloud='Bez spojení · uložená verze'}
 if(page==='info')info();if(page==='home')home();if(page==='practice'&&$('modes'))practice();
 if(page==='quiz'&&(!historyDB[today]||$('reload')))quiz()
}
function show(next){
 if(page==='vol')loadingStudy?.abort();clearInterval(countdown);document.body.classList.remove('wide');page=next;sequence++;window.scrollTo(0,0);
 document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('active',b.id===({quiz:"home",info:"progress",vol:"learn"}[page]||page)));
 $('date').textContent=new Date().toLocaleDateString('cs-CZ',{weekday:'short',day:'numeric',month:'long',timeZone:'Europe/Prague'});
 if(!cases.length)return;
 ({home,practice,learn,quiz,atlas:anatomy,progress,info})[page]()
}
const frame='<div class="frame"><div class="view" id="view"><canvas id="canvas"></canvas><div id="loading">Načítám…</div></div><div class="bar"><button id="prev" aria-label="Předchozí řez">‹</button><span id="counter"></span><input aria-label="Řez" id="slider" type="range" min="0"><button id="next" aria-label="Další řez">›</button><button id="zoom" aria-label="Zvětšení">1×</button></div></div>';
function viewer(count,initial,urls,onTap){
 const box=$('view'),canvas=$('canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true}),slider=$('slider');
 let pos=initial,mask=null,level=1,tx=0,ty=0,points=new Map(),dist=0,moved=false,origin,request=0;
 slider.max=count-1;slider.hidden=count===1;
 const transform=()=>{
  const bx=(canvas.offsetWidth*(level-1))/2,by=(canvas.offsetHeight*(level-1))/2;
  tx=Math.max(-bx,Math.min(bx,tx));ty=Math.max(-by,Math.min(by,ty));
  canvas.style.transform='translate('+tx+'px,'+ty+'px) scale('+level+')';$('zoom').textContent=(Math.round(level*10)/10)+'×'
 };
 function scale(z){level=Math.min(5,Math.max(1,z));transform()}
 $('zoom').onclick=()=>scale(level>=3?1:Math.floor(level)+1);
 const img=async src=>{const image=new Image();image.crossOrigin='anonymous';image.src=src;await image.decode();return image};
 async function draw(n){
  const tick=++request;pos=Math.max(0,Math.min(count-1,n));slider.value=pos;mask=null;
  const [url,label,map,chosen]=urls(pos);
  $('counter').textContent=label;$('prev').disabled=!pos;$('next').disabled=pos===count-1;
  $('loading').textContent='Načítám…';$('loading').hidden=false;canvas.style.visibility='hidden';
  try{
   const [image,seg]=await Promise.all([img(url),map?img(map):null]);
   if(tick!==request||!canvas.isConnected)return;
   canvas.width=image.width;canvas.height=image.height;
   if(seg){ctx.drawImage(seg,0,0);mask=ctx.getImageData(0,0,canvas.width,canvas.height).data}
   ctx.drawImage(image,0,0);
   if(mask&&chosen>=0){
    const rgba=ctx.getImageData(0,0,canvas.width,canvas.height),d=rgba.data;
    const palette=[[36,228,190],[250,169,50],[152,107,254],[16,185,249],[255,65,112],[128,230,62],[223,90,201],[252,103,50]];
    for(let i=0;i<d.length;i+=4){
     const id=mask[i];if(!id||(chosen&&chosen!==id))continue;
     const color=palette[chosen?0:(id-1)%8];
     for(let k=0;k<3;k++)d[i+k]=d[i+k]*.53+color[k]*.47
    }
    ctx.putImageData(rgba,0,0)
   }
   $('loading').hidden=true;canvas.style.visibility='';transform()
  }catch{if(tick===request&&canvas.isConnected){$('loading').textContent='Snímek není dostupný. Klepni pro obnovu.'}}
 }
 slider.oninput=()=>draw(+slider.value);$('prev').onclick=()=>draw(pos-1);$('next').onclick=()=>draw(pos+1);
 const distance=()=>{let [a,b]=points.values();return Math.hypot(a.x-b.x,a.y-b.y)};
 box.onpointerdown=e=>{box.setPointerCapture(e.pointerId);points.set(e.pointerId,e);if(points.size===1){origin=e;moved=false}else{dist=distance();moved=true}};
 box.onpointermove=e=>{
  let p=points.get(e.pointerId);if(!p)return;points.set(e.pointerId,e);
  if(points.size===2){let d=distance();if(dist>0)scale(level*d/dist);dist=d;return}
  if(Math.hypot(e.x-origin.x,e.y-origin.y)>7)moved=true;
  if(level>1){tx+=e.x-p.x;ty+=e.y-p.y;transform()}
 };
 box.onpointercancel=e=>points.delete(e.pointerId);
 box.onpointerup=e=>{
  points.delete(e.pointerId);if(points.size)return;
  if(moved){if(level===1&&Math.abs(e.x-origin.x)>45)draw(pos+(e.x<origin.x?1:-1));return}
  if(!$('loading').hidden){draw(pos);return}
  if(mask&&onTap){let r=canvas.getBoundingClientRect(),x=Math.floor((e.x-r.left)*canvas.width/r.width),y=Math.floor((e.y-r.top)*canvas.height/r.height);if(x>=0&&y>=0&&x<canvas.width&&y<canvas.height)onTap(mask[4*(y*canvas.width+x)],pos,x,y,canvas)}
 };
 draw(initial);
 return {draw,refresh:()=>draw(pos),reset:()=>scale(1)}
}
function dailyRecord(){
 let rec=historyDB[today];
 if(!rec){
  const used=new Set(Object.values(historyDB).map(x=>x.id));
  const order=[11,0,15,4,10,3,17,26,1,6,9,2,7,8,5,...cases.keys()];
  const f=order.map(i=>cases[i]).find(x=>x&&!used.has(x.id));
  if(!f)return null
  rec=historyDB[today]={id:f.id,tries:[],result:0};save()
 }
 return rec
}
function quiz(){
 const rec=dailyRecord();
 if(!rec){main.innerHTML='<h1>Všechny případy vyřešeny</h1><p>Čekáme na další studii z katalogu.</p>';return}
 const f=cases.find(x=>x.id===rec.id);
 if(!f){main.innerHTML='<p>Dnešní případ čeká na spojení s katalogem.</p><button id="reload">Zkusit znovu</button>';$('reload').onclick=()=>location.reload();return}
 present(f,rec,false)
}
function present(f,r,archived,mode=""){
 clearInterval(countdown);
 if(mode) window.scrollTo(0,0);
 const daily=!mode&&!archived;
 const record=()=>{if(daily)save();if(!archived&&r.result)track(f,mode||"daily",r.result)};

 let marked=false,soft=false;
 main.innerHTML='<div class="row"><h1>'+(archived?'Vyřešený případ':mode?modes[mode]:'Denní výzva')+'</h1>'+(f.soft?.length?'<button id="lungWindow">CT · plicní ⇄</button>':'<span class="tag">'+esc(f.mode)+'</span>')+'</div><p>'+esc(mode==='binary'?'Je na snímku podle zdroje patologický nález?':mode==='locate'?'Klepni do oblasti nálezu. Hodnotí se přesný zásah do zdrojové masky.':f.history[1])+'</p><div id="clock"></div>'+frame+'<section id="answer" aria-live="polite"></section><div class="sub">Pouze pro výuku · bez klinického použití</div>';
 const v=mode==='locate'?viewer(1,0,()=>[f.base+(marked?f.overlay:soft?f.soft[f.focus]:f.images[f.focus][0]),f.mode,f.base+f.target,-1],(hit,n,x,y,c)=>{
   if(r.result)return;
   r.result=hit?1:-1;record();render();
   const g=c.getContext('2d');g.strokeStyle=hit?'#64ffd0':'#ff9645';g.lineWidth=3;g.beginPath();g.arc(x,y,7,0,7);g.stroke()
 }):viewer(f.images.length,f.focus,n=>[f.base+(marked&&n===f.focus?f.overlay:soft?f.soft[n]:f.images[n][0]),f.images.length===1?'Zvětši dvěma prsty':f.images[n][1]]);
 if($('lungWindow'))$('lungWindow').onclick=()=>{soft=!soft;marked=false;if($('mark'))$('mark').textContent='Zvýraznit nález';$('lungWindow').textContent=soft?'CT · měkké tkáně ⇄':'CT · plicní ⇄';v.refresh()};
 function render(){
  const el=$('answer');
  if(r.result){
   clearInterval(countdown);$('clock').textContent='';
   el.innerHTML='<div class="card"><span class="eyebrow">'+(r.result>0?'SPRÁVNĚ':'ŘEŠENÍ')+'</span><h2>'+esc(f.diagnosis[1])+'</h2>'+(f.overlay?'<button id="mark">Zvýraznit nález</button>':'')+'<p>'+esc(f.teaching[1])+'</p><p class="sub">'+esc(f.extra?.[1])+'</p><small>'+link(f.origin,f.credit)+' · '+link(f.license,'Licence')+'</small></div>';
   solutionTools(f,mode,el);
   if(f.overlay)$('mark').onclick=()=>{marked=!marked;if(marked&&soft){soft=false;$('lungWindow').textContent='CT · plicní ⇄'}v.draw(f.focus);$('mark').textContent=marked?'Skrýt zvýraznění':'Zvýraznit nález'};
   return
  }
  if(mode==='binary'){el.innerHTML='<div class="row"><button id="yesNormal">Normální nález</button><button id="noNormal">Patologie</button></div>';for(const i of ['yesNormal','noNormal'])$(i).onclick=()=>{r.result=Boolean(f.normal)===(i==='yesNormal')?1:-1;record();render()};return}
  if(mode==='locate'){el.innerHTML='<p class="sub">Zvětši obraz dvěma prsty. Hodnotí se jen zdrojová maska v tomto řezu. U MR zahrnuje i označený edém.</p>';return}
  el.innerHTML='<div class="row"><b>Jaká je diagnóza?</b><small>Pokus '+(r.tries.length+1)+' / 3</small></div><form><input id="guess" aria-label="Diagnóza" required maxlength="120" autocomplete="off" placeholder="Napiš diagnózu"><button class="primary">Ověřit</button></form><div class="msg" id="msg"></div><button id="reveal" class="link">Odkrýt řešení</button>';
  el.querySelector('form').onsubmit=e=>{
   e.preventDefault();const g=norm($('guess').value);
   if(!g||r.tries.includes(g)){$('msg').textContent='Zadej jinou odpověď.';return}
   r.tries.push(g);
   if([...f.diagnosis,...f.synonyms].map(norm).includes(g))r.result=1;
   else if(r.tries.length===3)r.result=-1;
   record();render();if(!r.result){$('msg').textContent='Zkus to ještě jednou.';$('guess').focus()}
  };
  if(mode==='choices'){
   const answers=[f,...shuffle([...new Map(cases.filter(x=>x.diagnosis[1]!==f.diagnosis[1]).map(x=>[x.diagnosis[1],x])).values()]).slice(0,3)];
   el.innerHTML='<p>Vyber diagnózu podle zdroje</p>';
   for(const a of shuffle(answers)){const b=document.createElement('button');b.className='option';b.textContent=a.diagnosis[1];b.onclick=()=>{r.result=a.id===f.id?1:-1;record();render()};el.append(b)}
   return
  }
  if(mode!=='timed'){
   const hints=[regions[f.region]||f.mode,'Začíná na „'+f.diagnosis[1].slice(0,1)+'“.'];
   let level=0;
   el.append(action('Nápověda',e=>{$('msg').textContent=hints[level++];if(level===hints.length)e.currentTarget.disabled=true},'link'))
  }
  $('reveal').onclick=()=>{if(confirm('Ukončit výzvu a zobrazit diagnózu?')){r.result=-1;record();render()}}
 }
 render()
 if(mode==='timed'){
   const deadline=Date.now()+60000;
   const tick=()=>{if(!document.body.contains(timer)){clearInterval(countdown);return}
   const left=Math.max(0,Math.ceil((deadline-Date.now())/1000));timer.textContent='Zbývá '+left+' s';
   if(!left&&!r.result){r.result=-1;record();render()}}
   const timer=$('clock');tick();countdown=setInterval(tick,250)
 }
}
const titles=['Játra · segmenty I–VIII','CT těla · 111 struktur','Břicho · CT','Břicho · MR','Ramena a paže','Předloktí a ruce','Pánev a stehno','Kolena','Bérce','Kotníky a chodidla'];
function anatomy(){
 const a=atlas[selected];let id=0,visible=true,testing=false;
 const opts=a.ids.map(k=>'<option value="'+k+'">'+esc(a.names[k])+'</option>').join('');
 main.innerHTML='<div class="row"><h1>Atlas</h1><button id="test">Vyzkoušet se</button></div><p><select aria-label="Oblast" id="area">'+atlas.map((entry,i)=>'<option value="'+i+'">'+esc(entry.title||titles[i])+'</option>').join('')+'</select></p>'+frame+'<div class="row controls"><select aria-label="Struktura" id="organ">'+opts+'</select><button id="toggle">Skrýt</button></div><p id="status" class="sub"></p><small>'+a.shape.slice(0,2).join(' × ')+' px · '+a.slices.length+' vybraných řezů · '+esc(a.key)+'</small>';
 $('status').insertAdjacentHTML('afterend','<div id="atlasLinks"></div>');
 if(seriesTitles['atlas'+a.i])$('atlasLinks').append(action('Celý objem · MPR a 3D',()=>openSeries('atlas'+a.i,testing?0:id),'primary'));
 $('organ').parentElement.insertAdjacentHTML('beforebegin','<input type="search" aria-label="Hledat strukturu" id="searchAtlas" placeholder="Hledat v atlasu…">');
 const search=$('searchAtlas');
 search.oninput=()=>{
  const results=a.ids.filter(k=>norm(a.names[k]).includes(norm(search.value)));
  organ.innerHTML=results.map(k=>'<option value="'+k+'">'+esc(a.names[k])+'</option>').join('');
  if(!results.length){$('status').textContent='Zkus jiný název.';return}
  $('status').textContent=hint;jump(results[0]);toggle.textContent='Skrýt'
 };
 const organ=$('organ'),toggle=$('toggle'),area=$('area');
 area.value=selected;area.onchange=()=>{selected=+area.value;anatomy()};
 const hint='Klepni na strukturu nebo ji vyber v seznamu.';
 $('status').textContent=hint;
 const v=viewer(a.slices.length,a.slices.indexOf(a.peaks[0]),n=>{
  const z=a.slices[n],src='media/a'+a.i+'-'+z;
  return [src+'.jpg',(z+1)+' / '+a.shape[2],src+'.png',visible?id:-1]
 },k=>{if(testing||!a.ids.includes(k))return;search.value='';organ.innerHTML=opts;organ.value=id=k;visible=true;toggle.textContent='Skrýt';v.refresh()});
 function jump(k){id=k;visible=true;v.reset();v.draw(a.slices.indexOf(a.peaks[id]))}
 function ask(){const pool=a.ids.filter(k=>k&&k!==id&&!(k===15&&(a.i<2||a.i===16)));jump(pool[Math.floor(Math.random()*pool.length)]);organ.value=0;$('status').textContent='Vyber název tyrkysově označené struktury.';toggle.textContent='Ověřit'}
 $('test').onclick=()=>{
  testing=!testing;search.hidden=testing;search.value="";organ.innerHTML=opts;
  $('test').textContent=testing?'Ukončit test':'Vyzkoušet se';
  if(testing){organ.options[0].text='Vyber strukturu';ask()}
  else{organ.options[0].text=a.names[0];organ.value=id;toggle.textContent='Skrýt';$('status').textContent=hint}
 };
 organ.onchange=()=>{if(!testing){jump(+organ.value);toggle.textContent='Skrýt'}};
 toggle.onclick=()=>{
  if(testing){
   if(toggle.textContent==='Další'){ask();return}
   if(+organ.value===0)return;
   $('status').textContent=(+organ.value===id?'Správně! ':'Řešení · ')+a.names[id];toggle.textContent='Další';return
  }
  visible=!visible;toggle.textContent=visible?'Skrýt':'Zobrazit';v.refresh()
 }
}
function info(){
 main.innerHTML='<h1>O aplikaci</h1><div class="card"><span class="eyebrow">ALFIRUSAPP · WEB 1.2</span><h2>'+cases.length+' případů · '+atlas.length+' sérií atlasu</h2><p>'+esc(cloud)+'</p><button id="sync">Aktualizovat katalog</button></div><h2>Přidání na iPhone</h2><p>V Safari otevři nabídku Sdílet, zvol Přidat na plochu a potvrď Přidat.</p><h2>Jak studovat</h2><p>Každý den podle pražského času se otevře jedna výzva. Máš tři pokusy v češtině nebo angličtině. Automatické hodnocení rozpozná jen uložená synonyma. Řezy měň posuvníkem nebo tahem do strany. Přibližuj dvěma prsty.</p><p>Pouze pro výuku. Kvízy používají vybrané řezy. Studium navíc obsahuje celé výukové objemy. Krátká zadání u jednotlivých ilustrací jsou modelová. Anotace ani překlady neprošly novou odbornou revizí. Nepoužívej k diagnostice.</p><p>'+(persist?'Historie zůstává v tomto prohlížeči.':'Ukládání v tomto prohlížeči není dostupné.')+' Smazání dat webu odstraní historii. Aplikace nesynchronizuje osobní data s Macem. Nové snímky vyžadují internet.</p><h2>Zdroje a licence</h2><p>'+'<a href="credits.html">Atlas a obrazové série</a>'+'</p><details><summary>Autoři jednotlivých snímků · obsahuje řešení</summary>'+cases.filter(f=>!f.overlay).map(f=>'<p>'+link(f.origin,f.credit)+(f.license?' · '+link(f.license,'Licence'):'')+'</p>').join('')+'</details><p>'+link('https://github.com/aqswdezxaq-droid/radiology-daily-feed/actions','Stav automatického doplňování')+'</p>';
 $('sync').onclick=()=>{$('sync').disabled=true;update()}
}
function rollover(){if(day()!==today){today=day();if(page==="quiz"||page==="home")show(page);update()}}
async function start(){
 try{
  const [list,regions]=await Promise.all([json('cases.json'),json('atlas.json')]);
  cases=list.map(local);atlas=regions;
  for(const b of document.querySelectorAll('nav button'))b.onclick=()=>show(b.id);
  $('brand').onclick=()=>show('home');show('home');
  update();setInterval(rollover,30000);setInterval(update,3600000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden){rollover();update()}});
  window.addEventListener('online',update)
 }catch(e){main.innerHTML='<p>Katalog se nepodařilo načíst. Obnov stránku po připojení k internetu.</p>';console.error(e)}
}
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
start();
