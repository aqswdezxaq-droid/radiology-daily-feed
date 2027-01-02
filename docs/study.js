'use strict';
let countdown,filterMode='',filterRegion='',lastId='',profile={events:[],saved:{},notes:{},cards:{},goal:3};
try{Object.assign(profile,JSON.parse(localStorage.getItem('alfirus-training')||'{}'))}catch{}
const modes={free:'Volný trénink',locate:'Najdi nález',binary:'Norma, nebo patologie?',choices:'Výběr diagnózy',urgent:'Akutní nálezy',timed:'Na čas',mistakes:'Oprava chyb',review:'Opakování',saved:'Oblíbené'};
const regions={Thorax:'Hrudník',Abdomen:'Břicho',Spine:'Páteř',CNS:'Mozek',MSK:'Pohybový aparát'};
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const shiftDay=(d,n)=>new Date(Date.parse(d)+n*86400000).toISOString().slice(0,10);
function storeProfile(){try{localStorage.setItem('alfirus-training',JSON.stringify(profile))}catch{persist=false}}
function action(name,fn,cls=''){let b=document.createElement('button');b.textContent=name;b.onclick=fn;b.className=cls;return b}
function track(f,mode,result,round={}){
 const time=Date.now();
 profile.events.push({time,date:today,id:f.id,result,mode,region:f.region,type:f.mode,...(mode==='adaptive'?{level:round.level,assisted:!!round.assisted}:{})});
 const stage=result>0?Math.min(5,(profile.cards[f.id]?.stage||0)+1):0;
 profile.cards[f.id]={stage,due:shiftDay(today,[1,2,4,8,16,32][stage]),result,time};
 storeProfile()
}
function runStats(){
 const activity=new Set(profile.events.map(e=>e.date));for(const [d,r] of Object.entries(historyDB))if(r.result)activity.add(d);
 let n=0,d=activity.has(today)?today:shiftDay(today,-1);
 while(activity.has(d)){n++;d=shiftDay(d,-1)}
 return {activity,streak:n,count:profile.events.filter(e=>e.date===today).length}
}
function deck(mode,filtered=true){
 return cases.filter(f=>{
  if(filtered&&((filterMode&&filterMode!==f.mode)||(filterRegion&&filterRegion!==f.region)))return false;
  if(historyDB[today]?.id===f.id&&!historyDB[today].result)return false;
  const card=profile.cards[f.id];
  switch(mode){
   case 'locate':return !!f.target&&!f.box;
   case 'binary':return f.mode==='RTG';
   case 'urgent':return ['case01.png','case04.jpg','case05.jpg','case08.png','case10.jpg','case11.jpg'].includes(f.file);
   case 'mistakes':return card?.result===-1;
   case 'review':return card?.due<=today;
   case 'saved':return profile.saved[f.id];
   default:return true
  }
 })
}
function launch(mode,filtered=true,forced){
 const list=deck(mode,filtered);
 if(!list.length&&!forced){show('practice');return}
 let candidates=list;
 if(mode==='binary'){
  const normal=Math.random()<0.5;const group=list.filter(f=>!!f.normal===normal);
  if(group.length)candidates=group
 }
 const f=forced||pickCase(candidates,mode);
 lastId=f.id;
 page='practice';document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('active',b.id===page));
 present(f,{id:f.id,result:0,tries:[],level:mode==='adaptive'?levelState(profile.events).level:null},false,mode)
}
function solutionTools(f,mode,el){
 const panel=document.createElement('div');panel.className='card';
 const star=action('',()=>{profile.saved[f.id]=!profile.saved[f.id];storeProfile();label()});
 function label(){star.textContent=profile.saved[f.id]?'★ Uloženo':'☆ Uložit'}
 label();panel.append(star);
 const notes=document.createElement('textarea');notes.rows=3;notes.maxLength=2000;notes.placeholder='Soukromá poznámka k učení · bez osobních údajů';notes.value=profile.notes[f.id]||'';
 let pending;notes.oninput=()=>{profile.notes[f.id]=notes.value;clearTimeout(pending);pending=setTimeout(storeProfile,350)};notes.onblur=()=>{clearTimeout(pending);storeProfile()};panel.append(notes);
 const lesson=atlasLessons.find(item=>item[4].includes(f.id));
 if(lesson)panel.append(action('Procvičit v atlasu · '+lessonName(lesson),()=>startAtlasLesson(lesson)));
 if(f.id==='115c95480c302b458515')panel.append(action('Prohlédnout pankreas v atlasu',()=>openSeries('atlas15')));
 if(seriesTitles[f.id])panel.append(action('Prohlédnout celou sérii',()=>openSeries(f.id)));
 if(mode==='adaptive'){
  const state=levelState(profile.events);
  const detail=document.createElement('p');detail.className='sub';
  detail.textContent='Příští případ · '+(state.level+1)+'/4 · '+levels[state.level];panel.append(detail)
 }
 if(mode&&deck(mode).length)panel.append(action('Další případ →',()=>launch(mode),'primary'));
 panel.append(action('Zvolit trénink',()=>show('practice'),'link'));el.append(panel)
}
function home(){
 const {count,streak}=runStats(),daily=dailyRecord(),f=byId.get(daily?.id);
 if(!f){main.innerHTML='<h1>Denní výzva</h1><p>Čekáme na nové případy nebo na spojení s katalogem.</p>';main.append(action('Otevřít trénink',()=>show('practice'),'primary'));return}
 const due=deck('review',false).length;
 main.innerHTML='<div class="pagehead"><div><div class="eyebrow">MŮJ PŘEHLED</div><h1>Radiologie</h1></div><span class="tag">'+streak+' dní v řadě</span></div><div class="homegrid"><section><div class="hero"><img alt="" src="'+esc(f.base+f.images[f.focus][0])+'"><div class="herotext"><span class="eyebrow">'+esc(f.mode)+' &nbsp; / &nbsp; '+(daily?.result?'SPLNĚNO':'DNES')+'</span><h2>Denní výzva</h2><p>'+esc(f.history[1])+'</p><button class="primary" id="today">'+(daily?.result?'Zobrazit řešení':daily?.tries.length?'Pokračovat':'Otevřít případ')+' →</button></div></div><div class="card"><div class="row"><b>Dnešní cíl</b><span>'+count+' / '+profile.goal+'</span></div><progress max="'+profile.goal+'" value="'+Math.min(count,profile.goal)+'"></progress><small>'+cases.length+' případů v katalogu · '+due+' k opakování</small></div></section><section><div class="row"><h2>Trénink</h2><button class="link" id="all">Všechny režimy →</button></div><div id="shortcuts"></div></section></div><p class="sub">Pouze pro výuku · Nepoužívej ke klinické diagnostice.</p>';
 $('today').onclick=()=>show('quiz');$('all').onclick=()=>show('practice');
 const items=[['Najdi nález','Označ místo na snímku','media/60a3d5772fe12e8027fb-0.jpg',()=>launch('locate',false)],['Anatomický atlas',atlas.length+' sérií · anatomický test','media/a17-178.jpg',()=>show('atlas')],['Celé série','CT, MR, rekonstrukce a 3D','media/576f926e932b57f7fd3c-2.jpg',()=>show('learn')],[due?'Opakování':'Adaptivní trénink',due?due+' případů na dnešek':levels[levelState(profile.events).level],'media/case01.png',()=>launch(due?'review':'adaptive',false)]];
 for(const [title,sub,img,fn] of items){
  const b=action('',()=>{filterMode=filterRegion='';fn()},'shortcut');
  b.innerHTML='<img alt="" src="'+img+'"><span>'+title+'<small>'+sub+'</small></span><i>›</i>';$('shortcuts').append(b)
 }
}
function practice(){
 main.innerHTML='<div class="eyebrow">PROCVIČOVÁNÍ</div><h1>Případy</h1><p class="sub">Trénink je bez limitu. Dnešní nevyřešená výzva zůstává stranou.</p><div class="row"><select aria-label="Modalita" id="mode"><option value="">Všechny modality</option><option>CT</option><option>RTG</option><option>MR</option><option>US</option></select><select id="region" aria-label="Oblast"><option value="">Všechny oblasti</option>'+Object.entries(regions).map(([v,t])=>'<option value="'+v+'">'+t+'</option>').join('')+'</select></div><div class="tiles" id="modes"></div>';
 $('mode').value=filterMode;$('region').value=filterRegion;
 $('mode').onchange=$('region').onchange=()=>{filterMode=$('mode').value;filterRegion=$('region').value;practice()};
 adaptivePanel();
 const descriptions=['Diagnóza vlastními slovy','Klepni do masky nálezu','RTG · podle zdrojového popisu','Jedna ze čtyř odpovědí','Výběr urgentních případů','60 sekund na odpověď','Poslední odpověď byla chybná','Podle intervalů učení','Tvoje uložené případy'];
 Object.entries(modes).forEach(([mode,title],i)=>{
  let pool=deck(mode),n=pool.length;
  if(mode==='binary'&&(!pool.some(x=>x.normal)||!pool.some(x=>!x.normal)))n=0;
  let btn=action('',()=>launch(mode),'tile');btn.disabled=!n;
  btn.innerHTML='<span class="row">'+title+' <span class="tag">'+n+'</span></span><small>'+descriptions[i]+'</small>';$('modes').append(btn)
 })
 const ct=deck('free').filter(ctEligible);
 if(ct.length){
  const button=action('',()=>ctPractice(ct),'tile');
  button.innerHTML='<span class="row">Najdi prostřední CT řez <span class="tag">'+ct.length+'</span></span><small>Find the middle CT slice · A–C</small>';
  $('modes').append(button)
 }
 const lungs=ct.filter(windowEligible);
 if(lungs.length){
  const button=action('',()=>imagePractice(lungs,'windows'),'tile');
  button.innerHTML='<span class="row">Spáruj CT okna <span class="tag">'+lungs.length+'</span></span><small>Match CT windows · A–C</small>';
  $('modes').append(button)
 }
 const mr=deck('free').filter(mrEligible);
 if(mr.length){
  const button=action('',()=>mrPractice(mr),'tile');
  button.innerHTML='<span class="row">Poznej MR sekvence <span class="tag">'+mr.length+'</span></span><small>Match MRI sequences · A–D</small>';
  $('modes').append(button)
 }
 if(mr.length>=3){
  const button=action('',()=>imagePractice(mr,'mr'),'tile');
  button.innerHTML='<span class="row">Spáruj T1 a T2 <span class="tag">'+mr.length+'</span></span><small>Match T1 and T2 · A–C</small>';
  $('modes').append(button)
 }
}
function progress(){
 const {activity,streak}=runStats();
 const days=Array.from({length:56},(_,i)=>shiftDay(today,i-55));
 main.innerHTML='<div class="row"><h1>Profil</h1><button id="about">Informace</button></div><h2>Aktivita · 8 týdnů</h2><div class="heat">'+days.map(d=>'<span title="'+d+'" class="'+(activity.has(d)?'lit':'')+'"></span>').join('')+'</div><p class="sub">'+streak+' dní v řadě · '+deck('review',false).length+' k opakování</p><div class="row"><label for="goal">Denní cíl</label><select id="goal">'+[1,3,5,10,20].map(n=>'<option value="'+n+'">'+n+' denně</option>').join('')+'</select></div><div class="card"><div class="row"><b>Úspěšnost podle oblasti</b><select id="period" aria-label="Období"><option value="7">7 dní</option><option value="30">30 dní</option><option value="365">Rok</option></select></div><div id="metrics"></div></div><div id="transfer"></div><div id="old"></div>';
 $('about').onclick=()=>show('info');$('goal').value=profile.goal;$('goal').onchange=()=>{profile.goal=+$('goal').value;storeProfile()};
 function metrics(){
  const cutoff=shiftDay(today,1-Number($('period').value));
  const ev=profile.events.filter(e=>e.date>=cutoff);
  $('metrics').innerHTML=Object.entries(regions).map(([region,title])=>{
   const list=ev.filter(x=>x.region===region),n=list.length,w=list.filter(x=>x.result===1).length;
   return '<div class="row metric"><span>'+title+'</span><small>'+w+' / '+n+'</small><b>'+(n?Math.round(w/n*100)+' %':'—')+'</b></div>'
  }).join('')
 }
 $('period').onchange=metrics;metrics();transfer();
 const due=deck('review',false),wrong=deck('mistakes',false);
 const plan=document.createElement('div');plan.className='card';plan.innerHTML='<h2>Plán na dnešek</h2>';
 const weak=Object.keys(regions).map(key=>{const e=profile.events.filter(x=>x.region===key);return [key,e.filter(x=>x.result>0).length/(e.length||1),e.length]}).filter(a=>a[2]>=3).sort((a,b)=>a[1]-b[1])[0];
 const next=due.length?'review':wrong.length?'mistakes':'free';
 const focus=next==='free'&&weak&&deck('free',false).some(x=>x.region===weak[0])?weak[0]:'';
 plan.append(action(next==='review'?'Zopakovat naplánované případy':next==='mistakes'?'Procvičit poslední chyby':focus?'Procvičit oblast · '+regions[focus]:'Začít trénink',()=>{filterMode='';filterRegion=focus;launch(next)},'primary'));
 plan.insertAdjacentHTML('beforeend','<p class="sub">Po chybě za den, po správných odpovědích za 2, 4, 8, 16 a 32 dní. Doporučení oblasti vychází alespoň ze tří odpovědí.</p>');
 $('transfer').before(plan);
 const old=$('old');old.innerHTML='<h2>Denní výzvy</h2>';
 const list=Object.entries(historyDB).filter(([,r])=>r.result).sort(([a],[b])=>b.localeCompare(a));
 if(!list.length)old.innerHTML+='<p class="sub">Zde uvidíš dokončené denní výzvy.</p>';
 const more=action('Další výzvy',()=>renderDays(),'link');old.append(more);
 let start=0;
 function renderDays(){
 for(const [date,r] of list.slice(start,start+25)){const f=byId.get(r.id);if(f)more.before(action(date+' · '+f.diagnosis[1],()=>{window.scrollTo(0,0);present(f,r,true)},'option'))}
 start+=25;more.hidden=start>=list.length
 }
 renderDays();
 old.insertAdjacentHTML('beforeend','<h2>Nedávný trénink</h2>');
 for(const e of profile.events.filter(e=>e.mode!=='daily').slice(-15).reverse()){const f=byId.get(e.id);if(f)old.append(action((e.result===1?'✓ ':'× ')+e.date+' · '+f.diagnosis[1],()=>{window.scrollTo(0,0);present(f,e,true)},'option'))}
}
const irCards=[
 ['Angiografie','Co znázorňuje arteriografie?','Průsvit tepen po podání kontrastní látky.','angiography'],
 ['Biopsie','Co se získává při biopsii pod obrazovou kontrolou?','Vzorek tkáně z cílové oblasti pro další vyšetření.','biopsy'],
 ['Embolizace','Jaký je cíl embolizace při krvácení?','Uzavření cévy zásobující místo krvácení.','embolization-for-bleeding'],
 ['TIPS','Které dva žilní systémy TIPS propojuje?','Portální a systémový žilní oběh přes spojku uvnitř jater.','transjugular-intrahepatic-portosystemic-shunt-tips'],
 ['EVAR','Kterou oblast aorty řeší EVAR v této lekci?','Břišní aortu. Stentgraft odvádí proud krve mimo vak aneuryzmatu.','endovascular-treatment-of-abdominal-aortic-aneurysms-evar'],
 ['TEVAR','Kde se používá hrudní stentgraft při TEVAR?','V hrudní aortě. Krytý stent vytváří cestu pro krev v postiženém úseku.','thoracic-endovascular-aortic-repair-tevar'],
 ['Trombektomie','Co je cílem trombektomie?','Odstranění krevní sraženiny z cévy.','thrombectomy'],
 ['Drenáž','Co může odvádět perkutánní drenáž?','Tekutinu z cílové kolekce pomocí zavedeného drénu.','drainage'],
 ['Angioplastika','K čemu slouží balonek při angioplastice?','Rozšíření zúženého úseku cévy.','angioplasty-and-stenting']
];
const seriesTitles={atlas0:'CT břicha · AMOS 0001',atlas1:'MR břicha · AMOS 0507',atlas9:'CT kotníků a chodidel',atlas10:'CT bérců',atlas12:'CT pánve a stehen',atlas13:'CT předloktí a rukou',atlas14:'CT ramen a paží',atlas19:'CT mozečku · projekce MR atlasu',atlas20:'CT krku · detail kostí 1,25 mm',atlas21:'CT krku · krok 0,6 mm',atlas18:'CT krku · C1 až T2',atlas17:'CT mozku · populační šablona','60a3d5772fe12e8027fb':'MR mozku · 4 sekvence','576f926e932b57f7fd3c':'CT břicha · série A','3d19b720576fb007805c':'CT břicha · série B','8494b2f966df93a60252':'CT hrudníku',atlas8:'MR jater · segmenty I–VIII',atlas7:'CT těla · 111 struktur',atlas11:'CT kolen · kostní anatomie',atlas15:'CT pankreatu · atlas',atlas16:'CT břicha · anatomie','c6f7b9a1a595149ec7ce':'CT hrudníku · jemné řezy'};
function seriesInfo(h){
 const mb=[h.mask,...h.images].flatMap(a=>a.chunks||[a]).reduce((total,part)=>total+part[1],0)/1e6;
 return h.shape[2]+' řezů'+(h.images.length>1?' na sekvenci':'')+' · '+h.spacing[2].toLocaleString('cs-CZ',{maximumFractionDigits:3})+' mm · '+mb.toLocaleString('cs-CZ',{maximumFractionDigits:1})+' MB'
}
function learn(){
 main.innerHTML='<div class="eyebrow">STUDIUM</div><h1>Studium</h1><button class="shortcut" id="writeFilm"><span class="row">Popsat snímek <span class="good">→</span></span><small>RTG a CT · vlastní popis a porovnání se vzorem</small></button><button class="tile" id="reports"><span class="row">Vzory popisů RTG a CT <span class="good">↗</span></span><small>České šablony · nález a závěr · vlastní úpravy</small></button><h2>Celé série</h2><p class="sub">Otevři objem ve třech rovinách. Soubory se načtou po výběru. První stažení doporučujeme přes Wi-Fi.</p><div id="series" class="tiles"></div><h2>Intervenční radiologie</h2><p class="sub">Devět studijních karet podle CIRSE · základy výkonů</p><div id="cards"></div><h2>Další výuka</h2><p>'+link('https://radiologyassistant.nl/','The Radiology Assistant')+' · '+link('https://radiopaedia.org/','Radiopaedia')+' · '+link('https://www.cirse.org/patients/general-information/ir-procedures/','CIRSE')+'</p><a href="credits.html">Zdroje snímků a licence</a>';
 $('writeFilm').onclick=()=>startWriting();
 $('reports').onclick=()=>openReports(0);
 const area=$('series');
 area.textContent='Načítám přehled sérií…';
 json('series.json?v=16').then(list=>{
  area.replaceChildren();
  for(const fine of [true,false]){
   const group=list.filter(h=>(h.series[0]==='CT'&&h.spacing[2]<=1.3)===fine);
   if(!group.length)continue;
   const title=document.createElement('h2');title.style.gridColumn='1 / -1';
   title.textContent=fine?'Jemné CT · rozestup do 1,3 mm':'Další CT a MR';area.append(title);
   for(const h of group){
    const b=action('',()=>openSeries(h.id),'tile');
    b.innerHTML='<span class="row">'+esc(seriesTitles[h.id]||h.source)+' <span class="good">↗</span></span><small>'+seriesInfo(h)+'</small>';area.append(b)
   }
  }
 }).catch(()=>{area.textContent='Přehled sérií není dostupný. Zkus znovu otevřít Studium.'});
 vascularGallery();
 irCards.forEach(([title,q,a,slug],index)=>{
  const el=document.createElement('details');el.className='lesson';
  el.innerHTML='<summary>'+String(index+1).padStart(2,'0')+' &nbsp; '+title+'</summary><p>'+q+'</p><details><summary class="good">Odkrýt odpověď</summary><p>'+a+'</p>'+link('https://www.cirse.org/patients/general-information/ir-procedures/'+slug+'/','Zdroj · CIRSE ↗')+'</details>';$('cards').append(el)
 })
}
function download(blob,name){
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
async function archiveKey(password,salt){
 const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(password),'PBKDF2',false,['deriveKey']);
 return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations:600000},key,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])
}
function transfer(){
 $('transfer').innerHTML='<details class="card"><summary>Šifrovaná záloha a přenos</summary><p class="sub">Pro přenos mezi prohlížeči ulož soubor a na druhém zařízení ho otevři zde stejným heslem. Heslo nelze obnovit. Při sloučení mají místní poznámky a denní výzvy přednost.</p><input type="password" id="pass" autocomplete="new-password" placeholder="Heslo · alespoň 12 znaků"><p><button id="backup">Uložit zálohu</button> <button id="restore">Sloučit ze souboru</button></p><input hidden type="file" id="file" accept=".alfirus"><small id="msg"></small></details><button class="link" id="reminder">Denní připomínka do kalendáře ↗</button>';
 $('reminder').onclick=()=>{
  const text=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//alfirusapp//Study//CS','BEGIN:VEVENT','UID:daily-alfirusapp@aqswdezxaq-droid.github.io','DTSTAMP:'+new Date().toISOString().replace(/[-:]/g,'').slice(0,15)+'Z','DTSTART:'+shiftDay(today,1).replaceAll('-','')+'T180000','DURATION:PT10M','RRULE:FREQ=DAILY','SUMMARY:alfirusapp · Denní výzva','URL:https://aqswdezxaq-droid.github.io/radiology-daily-feed/','BEGIN:VALARM','TRIGGER:PT0M','ACTION:DISPLAY','DESCRIPTION:Denní výzva','END:VALARM','END:VEVENT','END:VCALENDAR',''].join('\r\n');
  download(new Blob([text],{type:'text/calendar'}),'alfirusapp.ics')
 };
 const input=$('pass'),out=$('msg'),file=$('file');
 function ok(){if(input.value.length<12){out.textContent='Heslo musí mít alespoň 12 znaků.';return false}return true}
 $('backup').onclick=async()=>{
  if(!ok())return;
  try{
   const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12));
   const bytes=new TextEncoder().encode(JSON.stringify({profile,historyDB}));
   const encrypted=await crypto.subtle.encrypt({name:'AES-GCM',iv},await archiveKey(input.value,salt),bytes);
   download(new Blob(['ALF1',salt,iv,encrypted]),'studium-'+today+'.alfirus');input.value='';out.textContent='Záloha je připravená.'
  }catch{out.textContent='Zálohu se nepodařilo vytvořit.'}
 };
 $('restore').onclick=()=>{if(ok())file.click()};
 file.onchange=async()=>{
  try{
   const f=file.files[0];if(!f||f.size>5000000)throw Error();
   const b=new Uint8Array(await f.arrayBuffer());
   if(new TextDecoder().decode(b.slice(0,4))!=='ALF1')throw Error();
   const data=await crypto.subtle.decrypt({name:'AES-GCM',iv:b.slice(20,32)},await archiveKey(input.value,b.slice(4,20)),b.slice(32));
   const {profile:other,historyDB:days}=JSON.parse(new TextDecoder().decode(data));
   const valid=id=>/^[a-f0-9]{20}$/.test(id),date=d=>/^\d{4}-\d\d-\d\d$/.test(d);
   if(!other.events.every(e=>valid(e.id)&&date(e.date)&&Number.isSafeInteger(e.time)&&[-1,1].includes(e.result))||!Object.entries(days).every(([d,r])=>date(d)&&valid(r.id)&&Array.isArray(r.tries)&&[-1,0,1].includes(r.result)))throw Error();
   for(const map of [other.notes,other.saved,other.cards])if(!Object.keys(map).every(valid))throw Error();
   const cards={...profile.cards};
   for(const [id,c] of Object.entries(other.cards))if(date(c.due)&&Number.isInteger(c.stage)&&c.stage>=0&&c.stage<=5&&(!cards[id]||cards[id].time<c.time))cards[id]=c;
   if(!confirm('Sloučit studijní výsledky a poznámky z této zálohy?'))return;
   const events=[...new Map([...other.events,...profile.events].map(e=>[e.id+':'+e.time,e])).values()].sort((a,b)=>a.time-b.time);
   profile={...profile,events,cards,notes:{...other.notes,...profile.notes},saved:{...other.saved,...profile.saved}};
   historyDB={...days,...historyDB};save();storeProfile();show('progress')
  }catch{out.textContent='Nesprávné heslo nebo neplatná záloha.'}
  finally{input.value='';file.value=''}
 }
}
function vascularGallery(){
 const data=[
 ['Aneuryzma mozkové tepny','Angiografie','Lucien Monfils','Aneurysem.jpg'],
 ['Plicní embolie','CT rekonstrukce','James Heilman, MD','PE2011.png'],
 ['Sedlová plicní embolie','CT · bifurkace plicnice','James Heilman, MD','SaddlePE.PNG'],
 ['Disekce sestupné aorty · Stanford B','Kontrastní CT · dvě roviny','JasonRobertYoungMD','Descending_(Type_B_Stanford)_Aortic_Dissection.PNG']
 ];
 const section=document.createElement('section');
 $('cards').before(section);
 section.innerHTML='<h2>Cévní galerie</h2><p class="sub">Označené výukové ilustrace · přibliž dvěma prsty</p><select aria-label="Cévní nález" id="vascular">'+data.map((r,i)=>'<option value="'+i+'">'+r[0]+'</option>').join('')+'</select><div id="irframe"></div><small id="irsource"></small><h2>Studijní karty</h2>';
 function repaint(){
  const i=+$('vascular').value;
  const [title,subtitle,author,source]=data[i],version=i===3?'4.0':'3.0';
  $('irframe').innerHTML=frame;
  viewer(1,0,()=>['media/ir'+i+'.png',subtitle]);
  $('irsource').innerHTML=link('https://commons.wikimedia.org/wiki/File:'+source,author)+' · '+link('https://creativecommons.org/licenses/by-sa/'+version+'/','CC BY-SA '+version)+' · převod do PNG bez metadat'
 }
 $('vascular').onchange=repaint;repaint()
}

// Same-slice, source-labelled MR sequence matching. Never records diagnosis attempts.
const mrLabels=['FLAIR','T1','T1 + Gd','T2'];
const mrStudyIds=new Set([
 '60a3d5772fe12e8027fb','1327f2b1d06e36fbc310','5398818169b68d5b61e2','3cd47ca3786a47b47b89',
 'e43891d517c8b6c39cb7','99dc6fbc30f547fe7c46','ef565fd4e8eca0592a74','d2bfcab6ce0c3f844504'
]);
function mrEligible(f){
 if(!mrStudyIds.has(f.id)||f.mode!=='MR'||!f.blind||f.images.length!==4)return false;
 const slice=f.images[0][1].split(' · ')[1];
 return /^\d+$/.test(slice)&&f.images.every(([file,label],i)=>file===f.id+'-'+i+'.jpg'&&label===mrLabels[i]+' · '+slice)
}
function mrGrade(order,answers){
 if(answers.length!==4||new Set(answers).size!==4||!answers.every(x=>mrLabels.includes(x)))return null;
 return order.map((index,i)=>mrLabels[index]===answers[i])
}
function mrPractice(list){
 const queue=shuffle(list);
 let en=false,position=0,total=0;
 const tr=(cs,eng)=>en?eng:cs;
 function round(){
  const f=queue[position],order=shuffle([0,1,2,3]),answers=['','','',''];
  let grade=null,current=0;
  main.innerHTML='<div class="row"><button id="mrBack"></button><b id="mrCount"></b><button id="mrLang"></button></div><h1 id="mrTitle"></h1>'+frame+'<p id="mrHint"></p><div id="mrChoices" class="tiles"></div><p role="status" id="mrScore"></p><button id="mrCheck" class="primary"></button><p id="mrSource" class="sub"></p>';
  const seen=new Set();
  const v=viewer(4,0,n=>{
   current=n;
   return [f.base+f.images[order[n]][0],String.fromCharCode(65+n)+(grade?' · '+mrLabels[order[n]]:'')]
  },null,()=>{
   if($('loading').hidden){seen.add(current);update()}
  });
  function render(){
   const choices=$('mrChoices');
   $('mrBack').textContent=tr('‹ Případy','‹ Cases');
   $('mrLang').textContent=en?'Česky':'English';
   $('mrCount').textContent=(position+1)+' / '+queue.length;
   $('mrTitle').textContent=tr('Poznej MR sekvence','Match MRI sequences');
   $('mrHint').textContent=tr('Stejný řez, čtyři sekvence. Projdi snímky A–D a každou možnost použij jednou.','Same slice, four sequences. Browse A–D and use each label once.');
   choices.replaceChildren();
   for(let i=0;i<4;i++){
    const letter=String.fromCharCode(65+i);
    const row=document.createElement('div');row.className='row';
    const jump=action(letter,()=>v.draw(i));
    jump.setAttribute('aria-label',tr('Snímek ','Image ')+letter);
    row.append(jump);
    if(grade){
     const result=document.createElement('span');
     result.textContent=(grade[i]?'✓ ':'✗ '+answers[i]+' → ')+mrLabels[order[i]];
     row.append(result)
    }else{
     const select=document.createElement('select');
     select.setAttribute('aria-label',tr('Sekvence ','Sequence ')+letter);
     select.append(new Option(tr('Vyber…','Select…'),''));
     for(const label of mrLabels)select.append(new Option(label,label));
     select.value=answers[i];select.onfocus=()=>{if(current!==i)v.draw(i)};
     select.onchange=()=>{answers[i]=select.value;update()};
     row.append(select)
    }
    choices.append(row)
   }
   $('mrCheck').textContent=grade?(position+1===queue.length?tr('Dokončit','Finish'):tr('Další studie','Next study')):tr('Porovnat','Check answers');
   if(grade)$('mrSource').innerHTML=link(f.origin,f.credit)+' · '+link(f.license,'Licence');
   update()
  }
  function update(){
   $('mrCheck').disabled=!grade&&(seen.size!==4||!mrGrade(order,answers));
   $('mrScore').textContent=grade?tr('Správně ','Correct ')+grade.filter(Boolean).length+' / 4 · '+tr('Celkem ','Total ')+total+' / '+(4*(position+1)):
    new Set(answers.filter(Boolean)).size<answers.filter(Boolean).length?tr('Každou sekvenci použij jen jednou.','Use each sequence only once.'):tr('Prohlédnuto ','Viewed ')+seen.size+' / 4'
  }
  $('mrLang').onclick=()=>{en=!en;render()};
  $('mrBack').onclick=()=>show('practice');
  $('mrCheck').onclick=()=>{
   if(grade){
    if(++position===queue.length)show('practice');else round();
    return
   }
   if(seen.size!==4)return;
   grade=mrGrade(order,answers);if(!grade)return;
   total+=grade.filter(Boolean).length;render();v.refresh()
  };
  render();window.scrollTo(0,0)
 }
 if(queue.length)round()
}

// Reviewed bundled stacks only. Source indices do not imply anatomical direction.
const ctStacks=new Set([
 'ef3c8ec2bac0ad3caba7',
 'c6f7b9a1a595149ec7ce',
 '576f926e932b57f7fd3c',
 '3d19b720576fb007805c',
 '8494b2f966df93a60252',
 'bea649e02355da444db9',
 '04317035b3768d5a0165',
 '35df9ae9f01b8aa26c21',
 '4f99d8363902755a453e',
 '115c95480c302b458515',
 '2b20a91b423716b95933',
 '5fc804e32a428e69b3eb',
 '8a10ddebb0876ec3fae0'
]);
function ctEligible(f){
 if(!ctStacks.has(f.id)||!f.blind||f.mode!=='CT'||f.images?.length!==5)return false;
 const first=Number(f.images[0][1].split(' · ')[1]);
 return Number.isInteger(first)&&f.images.every(([file,label],i)=>file===f.id+'-'+i+'.jpg'&&label==='CT · '+(first+i))
}
function windowEligible(f){
 return ctEligible(f)&&f.soft?.length===5&&f.soft.every((file,i)=>file===f.id+'-s'+i+'.jpg')
}
function ctPractice(list){imagePractice(list,'order')}
function imagePractice(list,mode){
 const pair=mode==='mr',windows=mode==='windows';
 if(pair&&list.length<3)return;
 const queue=shuffle(list),letters='ABC';
 let position=0,total=0,en=false;
 const tr=(cs,eng)=>en?eng:cs;
 function round(){
  const f=queue[position],seen=new Set();
  const candidates=pair?shuffle([f,...shuffle(queue.filter(x=>x.id!==f.id)).slice(0,2)]):null;
  const order=pair?null:windows?shuffle([0,1,2,3,4]).slice(0,3):shuffle([0,2,4]);
  const reference=windows?shuffle(order)[0]:2;
  const answer=pair?candidates.indexOf(f):order.indexOf(reference);
  const frames=pair?[[f,1,'T1'],...candidates.map((x,i)=>[x,3,letters[i]+' · T2'])]:
   order.map((k,i)=>[f,k,letters[i]]);
  if(windows)frames.unshift([f,reference,'CT']);
  let current=0,picked=null;
  main.innerHTML='<div class="row"><button id="ctBack"></button><b id="ctCount"></b><button id="ctLang"></button></div><h1 id="ctTitle"></h1>'+frame+
   '<p id="ctHint"></p><div id="ctChoices" class="row"></div><p role="status" id="ctScore"></p><button class="primary" id="ctNext" hidden></button><p class="sub" id="ctSource"></p>';
  const buttons=Array.from(letters,(letter,i)=>action(letter,()=>{
   if(picked!==null||seen.size!==frames.length||!$('loading').hidden)return;
   picked=i;
   if(i===answer)total++;
   render();v.draw(answer+(mode==='order'?0:1))
  }));
  $('ctChoices').append(...buttons);
  const v=viewer(frames.length,0,n=>{
   current=n;
   const [study,k,tag]=frames[n];
   const [file,label]=study.images[k];
   return [study.base+(windows&&n>0?study.soft[k]:file),tag+(picked===null?'':' · '+(pair?label.split(' · ')[1]:label))]
  },null,()=>{
   if($('loading').hidden&&!seen.has(current)){seen.add(current);update()}
  });
  function update(){
   for(const b of buttons)b.disabled=picked!==null||seen.size!==frames.length;
   if(picked===null)$('ctScore').textContent=tr('Prohlédnuto ','Viewed ')+seen.size+' / '+frames.length
  }
  function render(){
   $('ctBack').textContent=tr('‹ Případy','‹ Cases');
   $('ctLang').textContent=en?'Česky':'English';
   $('ctTitle').textContent=pair?tr('Spáruj T1 a T2','Match T1 and T2'):tr('Najdi prostřední CT řez','Find the middle CT slice');
   $('ctCount').textContent=(position+1)+' / '+queue.length;
   $('ctHint').textContent=pair?tr('Porovnej T1 se snímky A–C. Který T2 zachycuje stejný řez ze stejné studie?','Compare T1 with A–C. Which T2 shows the same slice from the same study?'):tr('Šipkami projdi A–C. Který řez leží mezi zbývajícími dvěma?','Browse A–C with the arrows. Which slice lies between the other two?');
   if(windows){
    $('ctTitle').textContent=tr('Spáruj CT okna','Match CT windows');
    $('ctHint').textContent=tr('První snímek je v plicním okně. Který ze snímků A–C v měkkotkáňovém okně ukazuje stejný řez?','The first image uses the lung window. Which soft tissue image A–C shows the same slice?')
   }
   for(const [id,cs,eng] of [['prev','Předchozí','Previous'],['next','Další','Next'],['slider','Snímek','Image'],['zoom','Zvětšení','Zoom']]){
    $(id).setAttribute('aria-label',tr(cs,eng))
   }
   update();
   if(picked===null)return;
   if(windows){
    $('ctHint').textContent=tr('Plicní okno','Lung window')+' ↔ '+letters[answer]+' · '+f.images[reference][1]
   }else if(pair){
    $('ctHint').textContent='T1 ↔ '+letters[answer]+' · T2 · '+tr('řez ','slice ')+f.images[1][1].split(' · ')[1]
   }else{
    const sorted=[0,2,4].map(k=>letters[order.indexOf(k)]+' ('+f.images[k][1].split(' · ')[1]+')');
    $('ctHint').textContent=tr('Pořadí podle čísel řezů','Order by slice number')+' · '+sorted.join(' → ');
   }
   $('ctScore').textContent=tr('Tvoje volba ','Your choice ')+letters[picked]+' · '+tr('Správná odpověď ','Correct answer ')+letters[answer]+' · '+tr('Celkem ','Total ')+total+' / '+(position+1);
   $('ctSource').innerHTML=(candidates||[f]).map((x,i)=>
    (pair?letters[i]+' · ':'')+link(x.origin,x.credit)+' · '+link(x.license,tr('Licence','License'))).join('<br>');
   $('ctNext').hidden=false;
   $('ctNext').textContent=position+1===queue.length?tr('Dokončit','Finish'):tr('Další studie','Next study')
  }
  $('ctBack').onclick=()=>show('practice');
  $('ctLang').onclick=()=>{en=!en;render()};
  $('ctNext').onclick=()=>{if(++position===queue.length)show('practice');else round()};
  render();window.scrollTo(0,0)
 }
 if(queue.length)round()
}
