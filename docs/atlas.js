'use strict';
let atlasLife,atlasScene={style:'labels',positions:new Map(),active:new Map(),only:true};
const bilateral=(...keys)=>keys.flatMap(k=>[k,k+1]);
const brainGroups={
 'Základní anatomie':[4,11,35,36,37,38,39,44,45,51,52,55,56,57,58,59,60,102,103],
 'Komory a likvor':[4,11,46,49,50,51,52],
 'Hluboké struktury':[23,30,31,32,36,37,47,48,55,56,57,58,59,60,61,62,69,75,76],
 'Kmen a mozeček':[35,38,39,40,41,71,72,73],
 'Bazální ganglia':[23,30,...bilateral(36,55,57)],
 'Thalamus a okolí':[59,60,61,62,69,4],
 'Hipokampus a amygdala':bilateral(31,47,49,116,170),
 'Čelní lalok':bilateral(104,118,120,124,136,140,142,146,150,152,162,164,178,182,190,192,204),
 'Temenní lalok':bilateral(106,148,168,174,176,194,198),
 'Spánkový lalok':bilateral(116,122,132,154,170,180,184,200,202,206),
 'Týlní lalok':bilateral(108,114,128,134,144,156,160,196),
 'Inzula a operkula':bilateral(102,112,118,172,174),
 'Centrální oblast':bilateral(148,150,176,182),
 'Gyrus cinguli a okolí':bilateral(100,138,166,186),
 'Korové oblasti':Array.from({length:108},(_,i)=>100+i).filter(i=>![110,111,126,127,130,131,158,159,188,189].includes(i)),
 'Všechny oblasti':null
};
const neckGroups={
 'Přehled krku':[14,15,18,77,84,85,87,88,89,90,91,92,93],
 'Páteř a mícha':[75,77,87,88,89,90,91,92,93,100,104],
 'Krkavice a podklíčkové tepny':[14,15,81,82],
 'Štítná žláza, průdušnice a jícen':[84,85,18],
 'Horní hrudní apertura':[11,12,50,61,81,82,100],
 'Zádové svaly a páteř':[5,6,77,87,88,89,90,91,92,93],
 'Všechny oblasti':null
};
const cerebellarGroups={
 'Lalůčky a jádra':null,
 'Lalůčky I až VI':[1,2,3,4,5,6,7],
 'Crus I, Crus II a VIIb':[8,10,11,12,13,14,15,16],
 'Lalůčky VIII až X':[17,18,19,20,21,22,23,24,25,26,27,28],
 'Vermis':[6,12,15,18,21,24,27],
 'Hluboká jádra':[29,30,31,32]
};
const vertebraGroups={'C1 až T1':null,'Horní krční páteř':[1,2,3],'Dolní krční páteř':[4,5,6,7,8]};
// Teaching landmarks on individual axial frames. Never add points to the voxel masks or MPR.
const detailPoints={
 20:[
  [111,239,79,'Přední oblouk C1','Arcus anterior atlantis'],
  [111,176,103,'Massa lateralis C1 vpravo','Right lateral mass'],
  [111,297,115,'Massa lateralis C1 vlevo','Left lateral mass'],
  [105,239,106,'Zub čepovce','Dens axis'],
  [105,231,192,'Zadní oblouk C1','Arcus posterior atlantis'],
  [67,241,84,'Tělo C4','Corpus vertebrae'],
  [67,187,80,'Foramen transversarium vpravo','Right transverse foramen'],
  [67,297,92,'Foramen transversarium vlevo','Left transverse foramen'],
  [67,238,132,'Páteřní kanál','Canalis vertebralis'],
  [67,230,188,'Trnový výběžek C4','Processus spinosus'],
  [67,202,145,'Lamina C4 vpravo','Right lamina'],
  [67,264,153,'Lamina C4 vlevo','Left lamina']
 ],
 21:[
  [91,101,128,'Vnitřní hrdelní žíla vpravo','Vena jugularis interna dextra'],
  [91,168,122,'Vnitřní hrdelní žíla vlevo','Vena jugularis interna sinistra'],
  [91,98,118,'Kývač vpravo','M. sternocleidomastoideus dexter'],
  [91,176,112,'Kývač vlevo','M. sternocleidomastoideus sinister'],
  [110,136,96,'Štítná chrupavka','Cartilago thyroidea'],
  [110,137,113,'Lumen hrtanu','Cavitas laryngis'],
  [145,136,87,'Tělo jazylky','Corpus ossis hyoidei'],
  [145,139,116,'Hltan · vzduchový sloupec','Pharynx']
 ]
};
function withTeachingPoints(source){
 const rows=detailPoints[source.i];
 if(!rows)return source;
 const a={...source,names:source.names.slice(),ids:source.ids.slice(),peaks:source.peaks.slice(),pins:source.pins.map(p=>p.slice())};
 rows.forEach(([z,x,y,title,term],i)=>{
  const k=9+i;
  a.names[k]=title+' · '+term;
  a.ids.push(k);a.peaks[k]=z;a.pins[z].push([k,x,y,0])
 });
 return a
}
const supplementalInfo={
 19:'CQ500 · Diedrichsen · 0,5 mm. Odhad z MR atlasu přenesený na CT šablonu. Hranice nejsou patrné přímo na CT.',
 20:'VerSe gl144 · 0,273 × 0,273 × 1,25 mm. Detail kostí. Body jsou orientační, masky pokrývají celé obratle.',
 21:'VerSe 549 · 0,977 × 0,977 × 0,60 mm. Šedé zakrytí pochází z anonymizace. Orientační body nejsou segmentace.'
};
const neckLevels=[['C1 · atlas',1],['C2 · axis',2],['C3',3],['C4',4],['C5',5],['C6',6],['C7',7],['T1',8]];
const atlasGroups=new Map();
const landmarks={
 19:[['I–IV',1],['V',3],['VI',5],['Crus I',8],['Crus II',11],['VIIb',14],['VIIIa',17],['VIIIb',20],['IX',23],['X',26],['Nucleus dentatus',29],['Nuclei interpositi',31]],
 20:neckLevels,21:neckLevels,
 17:[['Vermis mozečku',72],['IV. komora',11],['Mozkový kmen',35],['Chiasma opticum',69],['Hipokampus',47],['III. komora',4],['Putamen',57],['Thalamus',59],['Postranní komory',51],['Centrální oblast',182],['Precuneus',168]],
 18:[['Lebka',75],['Atlas · C1',87],['Čepovec · C2',88],['C3',89],['C4',90],['Krkavice',14],['C5',91],['C6',92],['C7',93],['T1',100],['Štítná žláza',84],['Průdušnice',85]]
};
function counterpart(a,k){
 const t=a.names[k].split(' · ')[0];
 if(!/vpravo|vlevo/.test(t))return 0;
 const other=t.replace(/vpravo|vlevo/,m=>m==='vlevo'?'vpravo':'vlevo');
 return a.ids.find(j=>a.names[j].split(' · ')[0]===other)||0
}
const pinColors=['#45e5ca','#ffc466','#bba6ff','#59bfff','#ff8799','#bded72','#f5a1ed','#ff9469'];
function stopAtlas(){
 atlasLife?.abort();document.body.classList.remove('atlasPage','immersive')
}
// Reference anatomy only. IDs are local to each source segmentation.
const atlasLessons=[
 [17,'Mozkové komory','Brain ventricles',[4,11,51,52],['5ba593c873cb2ae9e618','41a3addb7b55bcae24d5']],
 [17,'Hluboké struktury','Deep brain structures',[55,56,57,58,59,60],[]],
 [18,'Cévy krku','Neck vessels',[14,15,81,82],[]],
 [18,'Krk v řezu','Neck in cross section',[18,77,84,85],[]],
 [20,'Obratle C1–T1','Vertebrae C1–T1',[1,2,3,4,5,6,7,8],[]],
 [7,'Plicní laloky','Lung lobes',[42,43,44,45,46],['905afdb0bd4f77ec0721','4cbbcf805291db949e4f','ef3c8ec2bac0ad3caba7','c6f7b9a1a595149ec7ce','8494b2f966df93a60252','35df9ae9f01b8aa26c21','8a10ddebb0876ec3fae0']],
 [16,'Ledviny a nadledviny','Kidneys and adrenal glands',[2,3,11,12],[]],
 [16,'Horní břicho','Upper abdomen',[1,4,6,7,10,13],['a080d33fcf730b3d769b','7c39295a1ddc4f5fa0b5','576f926e932b57f7fd3c','bea649e02355da444db9','4f99d8363902755a453e','115c95480c302b458515']],
 [7,'Břišní cévy a orgány','Abdominal vessels and organs',[3,13,38,41,47,78],['4a5163c6fd55f92f06d3','719ca6ea43e94bf1cf75','3d19b720576fb007805c','04317035b3768d5a0165','2b20a91b423716b95933','5fc804e32a428e69b3eb']]
];
// Each question offers two complete left/right pairs. A lone mirrored
// distractor would reveal which bone to choose before looking at the CT.
const limbLessons=[
 [13,'Zápěstní kosti','Carpal bones',[1,2,3,4,5,6,7,8,29,30,31,32,33,34,35,36],[]],
 [13,'Kosti předloktí','Forearm bones',[40,41,45,46],[]],
 [14,'Rameno a paže','Shoulder and upper arm',[37,38,39,42,43,44],[]],
 [11,'Kosti v oblasti kolena','Bones around the knee',[4,5,6,7,8,9,10,11],[]],
 [9,'Zánártní kosti','Tarsal bones',[12,13,14,15,16,17,18,19,20,21,22,23,24,25],[]],
 [9,'Nártní kosti','Metatarsal bones',[26,27,28,29,30,31,32,33,34,35],[]]
];
const liverLesson=[8,'Jaterní segmenty na MR','Liver segments on MRI',[1,2,3,4,5,6,7,8],[]];
const metacarpals=[13,'Záprstní kosti','Metacarpals',[9,10,11,12,13,19,20,21,22,23],[]];
const handDigits=[13,'Články prstů ruky','Finger and thumb phalanges',[14,15,16,17,18,24,25,26,27,28],[]];
atlasLessons.push(...limbLessons,liverLesson,metacarpals,handDigits);
limbLessons.push(metacarpals,handDigits);
const pelvicLessons=[
 [7,'Hýžďové a bedrokyčelní svaly','Gluteal muscles and iliopsoas',[21,22,23,24,25,26,36,37],[]],
 [7,'Kyčelní tepny a žíly','Iliac arteries and veins',[32,33,34,35],[]]
];
atlasLessons.push(...pelvicLessons);
const pairedLessons=[...limbLessons,...pelvicLessons];
function digitOption(a,k){
 const [cs,en]=a.names[k].split(' · ');
 return cs+' · '+en.replace('phalange hand','hand, digit')
}
// Every alternative has a mask on the displayed slice.
function liverChoices(a,id){
 const pins=a.pins[a.slices.indexOf(a.peaks[id])];
 const others=liverLesson[3].filter(k=>k!==id&&pins.some(pin=>pin[0]===k));
 return shuffle([id,...shuffle(others).slice(0,3)])
}
function limbChoices(a,pool,id){
 const mirror=counterpart(a,id);
 const other=shuffle(pool.filter(k=>k!==id&&k!==mirror))[0];
 return shuffle([id,mirror,other,counterpart(a,other)])
}
const lessonName=lesson=>lesson[document.documentElement.lang.startsWith('en')?2:1];
function startAtlasLesson(lesson){
 const target=atlas.findIndex(a=>a.i===lesson[0]);
 if(target<0)return;
 selected=target;
 show('atlas',lesson)
}
function anatomy(lesson=null){
 stopAtlas();atlasLife=new AbortController();
 const signal=atlasLife.signal,scene=atlasScene,a=withTeachingPoints(atlas[selected]);
 document.body.classList.add('atlasPage');
 const brain=a.i===17;
 const neck=a.i===18,groups=brain?brainGroups:neck?neckGroups:a.i===19?cerebellarGroups:detailPoints[a.i]?vertebraGroups:null;
 const point=k=>!!detailPoints[a.i]&&k>=9;
 const defaultBone=a.i===20;
 const related=[17,19].includes(a.i)?[17,19]:[18,20,21].includes(a.i)?[18,21,20]:[];
 const sectionNames={17:'Mozek',19:'Mozeček · 31 oblastí',18:'Přehled krku',20:'Detail kostí',21:'Řezy 0,6 mm'};
 let group=atlasGroups.get(a.i)||0,bone=defaultBone,solo=false;
 const allowed=k=>!groups||(Object.values(groups)[group]?.includes(k)??true);
 const level=k=>a.slices.indexOf(a.peaks[k]);
 const name=k=>a.names[k].split(' · ')[0],color=k=>pinColors[(k-1)%8];
 const base=n=>'media/a'+a.i+'-'+a.slices[n];
 let pos=scene.positions.get(a.i)??(brain?a.slices.indexOf(178):neck?level(92):a.i===19?level(29):a.i===20?67:a.i===21?91:a.i===16?a.slices.indexOf(268):a.slices.indexOf(a.peaks[0]));
 if(pos<0)pos=0;
 let id=scene.active.get(a.i)||0,testing=false,answered=false,correct=0,attempted=0;
 const options=atlas.map((entry,i)=>'<option value="'+i+'">'+esc(entry.title||titles[i])+'</option>').join('');
 const styles=['Popisky','Body','Masky','Čistý snímek'];
 main.innerHTML=`
 <section id="workspace">
 <div class="atTop"><h1>Atlas</h1><select aria-label="Oblast" id="area">${options}</select>
 <button id="test">Vyzkoušet se</button><button id="immerse" aria-label="Zvětšit atlas" title="Zvětšit atlas">⛶</button></div>
 ${groups?`<div class="brainControls">
 <div class="atSwitch seriesTabs">${related.map(k=>'<button data-region="'+k+'" aria-pressed="'+(a.i===k)+'">'+sectionNames[k]+'</button>').join('')}</div>
 <select id="group" aria-label="Skupina struktur">${Object.keys(groups).map((t,i)=>'<option value="'+i+'">'+t+'</option>').join('')}</select>
 <select id="landmark" aria-label="Přejít na úroveň"><option value="">Přejít na úroveň…</option>${landmarks[a.i].map(([t,k])=>'<option value="'+k+'">'+t+'</option>').join('')}</select>
 <button id="bone" aria-pressed="${bone}">Kostní okno</button>
 ${brain?'<button id="brainReport">Vzor popisu CT ↗</button>':''}
 <small>${supplementalInfo[a.i]||(brain?'CQ500 · 0,5 mm · Hranice jsou odhadnuté z atlasu, některé na CT nerozlišíš.':'s1088 · 1,5 mm · Masky krku pokrývají jen části zobrazených struktur.')} P/L dle pacienta.</small></div>`:''}
 <div class="lessonPicker"><label for="lesson">Tematický test</label>
 <select id="lesson"><option value="">Vyber téma napříč atlasem…</option>
 ${atlasLessons.map((item,i)=>'<option value="'+i+'">'+esc(lessonName(item))+' · '+item[3].length+'</option>').join('')}</select></div>
 <div class="atGrid">
 <div class="atStudy">
 <div id="atlasPlanes" class="planeBar" role="group" aria-label="Rovina"></div>
 <div class="atTools"><div id="layers" class="atSwitch"></div><button id="mpr">Celý objem · MPR a 3D ↗</button></div>
 ${frame}
 <div id="strip" aria-label="Náhledy okolních řezů"></div>
 <div class="atFoot"><span id="status" aria-live="polite"></span><button id="clearPick">Zrušit výběr ×</button></div>
 ${groups?'<div id="follow" hidden><small id="rangeText"></small><button id="peak">Největší průřez</button><button id="otherSide">Druhá strana</button><button id="isolate">Jen výběr</button></div>':''}
 </div>
 <aside class="atSide">
 <div id="refs"></div>
 <div class="atIndex"><div class="row"><h2>Struktury</h2><small id="count"></small></div>
 <input type="search" aria-label="Hledat strukturu" id="searchAtlas" placeholder="Hledat strukturu…">
 <div class="atSwitch" id="scope"><button>Na řezu</button><button>Celá série</button></div>
 <div id="organs"></div></div>
 <section id="atQuiz" hidden><h2>Co je zvýrazněné?</h2><p id="score"></p><div id="possible"></div><button class="primary" id="askNext" hidden>Další otázka →</button></section>
 </aside></div>
 <div class="atMeta">${a.shape[0]} × ${a.shape[1]} px · ${a.slices.length} ${groups?'navazujících':'vybraných'} axiálních řezů · ${esc(a.key)} · <a href="credits.html">Zdroj a licence</a> · Pouze pro výuku</div>
 </section>`;
 $('lesson').onchange=e=>{if(e.target.value!=='')startAtlasLesson(atlasLessons[+e.target.value])};
 const view=$('view'),canvas=$('canvas'),strip=$('strip'),search=$('searchAtlas'),scopes=Array.from($('scope').children);
 view.insertAdjacentHTML('beforeend','<div id="annotations"></div><div class="atPlane">'+([1,8].includes(a.i)?'MR':'CT')+' · AXIÁLNÍ</div><div class="atAxis">R　→　L</div>');
 const annotations=$('annotations');
 const modes=['labels','pins','masks','clean'];
 for(const [index,mode] of modes.entries()){
  const b=action(styles[index],()=>{scene.style=mode;sync();v.refresh()});$('layers').append(b)
 }
 const showLayers=()=>Array.from($('layers').children).forEach((b,i)=>b.setAttribute('aria-pressed',String(modes[i]===scene.style)));
 $('area').value=selected;
 $('area').onchange=e=>{selected=+e.target.value;anatomy()};
 $('immerse').onclick=e=>{
  const wide=document.body.classList.toggle('immersive');window.scrollTo(0,0);
  e.currentTarget.setAttribute('aria-label',wide?'Zmenšit atlas':'Zvětšit atlas');e.currentTarget.textContent=wide?'×':'⛶'
 };
 const full=seriesTitles['atlas'+a.i];
 $('mpr').hidden=!full;
 function openPlane(plane){
  if(testing)return;
  if(!full){showReference(a,plane-1);return}
  const pin=a.pins[pos].find(row=>row[0]===id);
  openSeries('atlas'+a.i,point(id)?0:id,{slice:a.slices[pos],plane,xy:pin?.slice(1,3)})
 }
 $('mpr').onclick=()=>openPlane(0);
 planeButtons($('atlasPlanes'),0,openPlane,!!full);
 if(!full){
  const caption=document.createElement('small');
  caption.textContent='Koronární a sagitální pohled jsou pevné orientační řezy.';
  $('atlasPlanes').append(caption)
 }
 const pins=()=>a.pins[pos].filter(([k])=>(!solo&&allowed(k))||id===k),here=k=>a.pins[pos].some(p=>p[0]===k);
 if(groups){
  for(const b of main.querySelectorAll('[data-region]'))b.onclick=()=>{
   selected=atlas.findIndex(t=>t.i===+b.dataset.region);anatomy()
  };
  if(detailPoints[a.i]){
   const section=document.createElement('optgroup');section.label='Orientační body na řezu';
   detailPoints[a.i].forEach((row,j)=>section.append(new Option(row[3],String(j+9))));
   $('landmark').append(section)
  }
  $('group').value=group;
  $('group').onchange=e=>{
   group=+e.target.value;atlasGroups.set(a.i,group);search.value='';choose(0);
   if(!pins().length){
    const members=a.ids.filter(k=>k&&allowed(k));
    const best=members.sort((j,k)=>Math.abs(level(j)-pos)-Math.abs(level(k)-pos))[0];
    v.draw(level(best))
   }
  };
  $('landmark').onchange=e=>{
   const k=+e.target.value;if(!k)return;
   e.target.value='';search.value='';v.reset();choose(k,false,true)
  };
  $('bone').onclick=()=>{bone=!bone;$('bone').setAttribute('aria-pressed',String(bone));v.refresh()};
  $('peak').onclick=()=>{v.reset();v.draw(level(id))};
  $('otherSide').onclick=()=>{search.value='';choose(counterpart(a,id),true)};
  $('isolate').onclick=()=>{solo=!solo;v.refresh()};
  if(brain)$('brainReport').onclick=()=>openReports(0)
 }
 function choose(k,go=false,peak=false){
  if(testing)return;
  id=k;if(!id)solo=false;scene.active.set(a.i,id);
  if((scene.style==='clean'||(point(k)&&scene.style==='masks'))&&k)scene.style='labels';
  if(k&&(peak||(go&&!here(k)))){v.reset();v.draw(a.slices.indexOf(a.peaks[k]))}
  else v.refresh()
 }
 $('clearPick').onclick=()=>choose(0);
 function index(){
  const q=norm(search.value),list=$('organs');
  const ids=(scene.only&&!q?pins().map(p=>p[0]):a.ids.filter(k=>k&&(q||allowed(k)||k===id))).filter(k=>norm(a.names[k]).includes(q));
  scopes.forEach((b,i)=>b.setAttribute('aria-pressed',String((!q&&scene.only)===(i===0))));
  $('count').textContent=ids.length+' / '+(a.ids.length-1);
  const old=list.scrollTop;
  list.replaceChildren();
  ids.forEach(k=>{
   const b=action('',()=>{search.blur();choose(k,true);if(window.innerWidth<840)view.scrollIntoView({block:'center'})});
   b.title=a.names[k];b.style.setProperty('--pin',color(k));b.setAttribute('aria-pressed',String(id===k));
   b.innerHTML='<i>'+(scene.style==='labels'?k:'')+'</i><span>'+esc(name(k))+'</span><small>'+(here(k)?'●':'↗')+'</small>';
   list.append(b)
  });
  if(!ids.length)list.textContent=q?'Nenalezeno v této sérii.':'Řez bez popisků.';
  list.scrollTop=old
 }
 scopes.forEach((b,i)=>b.onclick=()=>{scene.only=i===0;search.value='';index()});
 search.oninput=index;
 function sync(){
  showLayers();$('clearPick').hidden=!id||testing;
  $('status').textContent=testing?(answered?name(id):'Vyber název označené struktury.'):id?a.names[id]+(here(id)?'':' · mimo tento řez'):'Klepni na strukturu ve snímku nebo v seznamu.';
  if(groups){
   $('follow').hidden=!id||testing;
   if(id&&!testing){
    const cuts=a.slices.filter((_,i)=>a.pins[i].some(p=>p[0]===id));
    $('peak').textContent=point(id)?'Zpět na bod':'Největší průřez';
    $('rangeText').textContent=point(id)?'Orientační bod · řez '+(a.peaks[id]+1)+' · bez odborné validace':'Maska · '+cuts.length+' řezů · od '+(cuts[0]+1)+' do '+(cuts.at(-1)+1);
    $('otherSide').hidden=!counterpart(a,id);
    $('isolate').textContent=solo?'Celá skupina':'Jen výběr';
    $('isolate').setAttribute('aria-pressed',String(solo))
   }
  }
  if(!testing)index();
  const top=(a.shape[2]-.5-a.slices[pos])/a.shape[2]*100;
  for(const line of $('refs').querySelectorAll('i'))line.style.top=top+'%';
  const start=Math.max(0,Math.min(pos-4,a.slices.length-9));
  if(strip.dataset.start!==String(start)){
   strip.dataset.start=start;strip.replaceChildren();
   for(let j=start;j<Math.min(start+9,a.slices.length);j++){
    const b=action('',()=>v.draw(j));b.dataset.n=j;
    b.innerHTML='<img alt="" src="'+base(j)+'.jpg'+(groups?'?v=11':'')+'"><span>'+(a.slices[j]+1)+'</span>';
    b.setAttribute('aria-label','Řez '+(a.slices[j]+1));strip.append(b)
   }
  }
  for(const b of strip.children)b.setAttribute('aria-pressed',String(+b.dataset.n===pos))
 }
 function annotate(){
  if(signal.aborted)return;
  annotations.replaceChildren();
  if(canvas.style.visibility==='hidden'||testing||(!['labels','pins'].includes(scene.style)&&!(point(id)&&scene.style==='masks')))return;
  const r=canvas.getBoundingClientRect(),box=view.getBoundingClientRect(),w=box.width,h=box.height;
  if(!r.width||!w)return;
  const labels=scene.style==='labels'&&w>=520&&innerWidth>600;
  const numbered=scene.style==='labels'&&!labels;
  const coords=pins().filter(([k])=>scene.style!=='masks'||k===id).map(([k,x,y])=>({k,x:r.left-box.left+(x+.5)*r.width/a.shape[0],y:r.top-box.top+(y+.5)*r.height/a.shape[1]})).filter(p=>p.x>3&&p.x<w-3&&p.y>4&&p.y<h-4);
  coords.sort((a,b)=>Number(b.k===id)-Number(a.k===id));
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('width',w);svg.setAttribute('height',h);annotations.append(svg);
  for(const left of [true,false]){
   const group=coords.filter(p=>(p.x<w/2)===left);
   const max=Math.min(9,Math.floor((h-58)/34));
   const shown=labels?group.slice(0,max).sort((a,b)=>a.y-b.y):[];
   let prev=9;
   shown.forEach((p,i)=>{
    const y=Math.min(h-22-(shown.length-i-1)*34,Math.max(prev+34,.25*p.y+.75*(26+(h-38)*(i+.5)/shown.length)));prev=y;
    const b=action(name(p.k),()=>choose(id===p.k?0:p.k),'atLabel');
    b.style[left?'left':'right']='9px';b.style.top=y+'px';b.style.setProperty('--pin',color(p.k));b.title=a.names[p.k];
    b.classList.toggle('dim',!!id&&id!==p.k);b.setAttribute('aria-pressed',String(p.k===id));annotations.append(b);
    const end=left?9+b.offsetWidth:w-9-b.offsetWidth;
    const edge=end+(left?10:-10);
    const line=document.createElementNS(svg.namespaceURI,'polyline');
    line.setAttribute('points',p.x+','+p.y+' '+edge+','+y+' '+end+','+y);
    line.setAttribute('opacity',id&&id!==p.k ? .35:.95);line.setAttribute('stroke',color(p.k));line.setAttribute('fill','none');line.setAttribute('stroke-width',p.k===id?2:1.15);svg.append(line)
   });
   const taken=[];
   for(const p of group){
    if(labels&&!shown.includes(p))continue;
    if(!labels&&taken.some(q=>Math.hypot(p.x-q.x,p.y-q.y)<(numbered?21:15)))continue;
    taken.push(p);
    const b=action(numbered?String(p.k):'',()=>choose(id===p.k?0:p.k),numbered?'atPin num':'atPin');
    b.classList.toggle('dim',!!id&&id!==p.k);
    b.title=name(p.k);b.setAttribute('aria-label','Bod · '+name(p.k));b.setAttribute('aria-pressed',String(id===p.k));
    b.style.left=p.x+'px';b.style.top=p.y+'px';b.style.setProperty('--pin',color(p.k));annotations.append(b)
   }
  }
 }
 let raf=0;
 function redraw(){if(!raf)raf=requestAnimationFrame(()=>{raf=0;annotate()})}
 const v=viewer(a.slices.length,pos,n=>{
  pos=n;annotations.replaceChildren();
  if(!testing)scene.positions.set(a.i,n);
  sync();
  const chosen=testing?id:point(id)?-1:scene.style==='clean'?-1:id|| (scene.style==='masks'?0:-1);
  return [base(n)+(a.lossless?(bone?'-bone.png':'-ct.png'):'.jpg'),(a.slices[n]+1)+' / '+a.shape[2],base(n)+'.png'+(groups?'?v=11':''),chosen,groups&&!id?allowed:null]
 },k=>{if(!testing&&a.ids.includes(k))choose(k===id?0:k)},redraw);
 annotations.onpointerdown=e=>e.stopPropagation();
 annotations.onpointerup=e=>e.stopPropagation();
 const observer=new ResizeObserver(redraw);observer.observe(view);
 signal.addEventListener('abort',()=>{observer.disconnect();cancelAnimationFrame(raf)});
 let last=-Infinity;
 view.onwheel=e=>{
  if(e.ctrlKey||!e.deltaY||testing)return;
  e.preventDefault();if(e.timeStamp-last<65)return;
  last=e.timeStamp;v.draw(pos+Math.sign(e.deltaY))
 };
 window.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&document.body.classList.contains('immersive')){$('immerse').click();return}
  if(testing||e.target.matches('input,select,textarea')||e.metaKey||e.altKey||e.ctrlKey)return;
  const step={ArrowLeft:-1,ArrowRight:1,ArrowUp:1,ArrowDown:-1}[e.key];
  if(step){e.preventDefault();v.draw(pos+step)}
 },{signal});
 for(let axis=0;axis<2;axis++)locator(a,axis,signal,n=>{if(!testing)v.draw(n)},()=>pos);
 const queue=lesson?shuffle(lesson[3]):null;
 const paired=pairedLessons.includes(lesson);
 const boneName=k=>lesson===handDigits?digitOption(a,k):paired?a.names[k]:name(k);
 function ask(){
  if(lesson&&attempted===queue.length){anatomy();return}
  answered=false;
  const pool=lesson?lesson[3]:a.ids.filter(k=>k&&!point(k)&&allowed(k)&&!(k===15&&a.key.startsWith('amos_')));
  id=lesson?queue[attempted]:shuffle(pool.filter(k=>k!==id))[0]||pool[0];
  const choices=lesson===liverLesson?liverChoices(a,id):paired?limbChoices(a,pool,id):shuffle([id,...shuffle(pool.filter(k=>k!==id)).slice(0,3)]);
  const list=$('possible');list.replaceChildren();
  $('score').textContent=lesson?lessonName(lesson)+' · '+(attempted+1)+' / '+queue.length:correct+' / '+attempted+' správně';
  $('askNext').hidden=true;
  for(const k of choices){
   const b=action(boneName(k),()=>{
    if(answered||!$('loading').hidden)return;
    answered=true;attempted++;if(k===id)correct++;
    for(const button of list.children){button.disabled=true;if(+button.dataset.id===id)button.classList.add('right')}
    if(k!==id)b.classList.add('wrong');
    $('score').textContent=(k===id?'Správně!':'Řešení · '+name(id))+' · '+correct+' / '+attempted;
    if(lesson&&attempted===queue.length){
     $('score').textContent+=' · Test dokončen';
     $('askNext').textContent='Zpět do atlasu'
    }
    $('askNext').hidden=false;sync()
   },'option');b.dataset.id=k;list.append(b)
  }
  v.reset();v.draw(a.slices.indexOf(a.peaks[id]))
 }
 $('askNext').onclick=ask;
 $('test').onclick=()=>{
  if(testing){anatomy();return}
  testing=true;bone=defaultBone;solo=false;$('workspace').classList.add('testing');
  window.scrollTo(0,0);$('test').textContent='Ukončit test';$('atQuiz').hidden=false;
  $('slider').disabled=$('prev').disabled=$('next').disabled=true;
  ask()
 };
 if(lesson){
  const heading=$('atQuiz').querySelector('h2');
  const note=document.createElement('small');
  if(lesson===liverLesson){
   heading.textContent='Který segment je zvýrazněný? · Which segment is highlighted?';
   note.textContent='Všechny čtyři možnosti jsou na tomto řezu. Hranice vycházejí z masky atlasu. · All four options appear on this slice. Boundaries follow the atlas mask.'
  }else if(pelvicLessons.includes(lesson)){
   heading.textContent='Která struktura a na které straně? · Which structure and side?';
   note.textContent='Urči stranu z pohledu pacienta. Pro detail použij zvětšení. · Use the patient’s left and right. Zoom in for detail.'
  }else if(lesson===handDigits){
   heading.textContent='Který prst a která ruka? · Which digit and hand?';
   note.textContent='Maska sdružuje články jednoho prstu. Palec je číslo 1. · Each mask groups the phalanges of one digit. The thumb is digit 1.'
  }else note.textContent=paired?'Urči kost a stranu podle těla na CT. · Identify the bone and side on CT.':'Referenční anatomie atlasu. '+(brain?'Hranice jsou odhadnuté z atlasu.':neck?'Masky zachycují části struktur.':'');
  heading.after(note);
  $('test').click()
 }
}
function showReference(a,axis){
 const dialog=document.createElement('dialog');
 dialog.className='fixedPlane';
 const title=document.createElement('h2'),note=document.createElement('p');
 title.textContent=planeNames()[axis+1];
 note.textContent='Pevný orientační řez · '+(axis?'A → P':'R → L')+' · S ↓ I';
 dialog.append(title,note);
 const source=$('refs').children[axis]?.querySelector('canvas');
 if(source?.dataset.ready){
  const image=document.createElement('canvas');
  image.width=source.width;image.height=source.height;
  image.getContext('2d').drawImage(source,0,0);
  const ratio=image.width*a.spacing[axis]/(image.height*a.spacing[2]);
  image.style.aspectRatio=String(ratio);
  image.style.width='min(100%, '+ratio*65+'vh)';
  dialog.append(image)
 }else note.textContent='Řez zatím není dostupný. Zkus to znovu po načtení náhledů.';
 dialog.append(action('Zavřít',()=>dialog.close()));
 dialog.onclose=()=>dialog.remove();
 dialog.onkeydown=e=>e.stopPropagation();
 document.body.append(dialog);dialog.showModal()
}
async function locator(a,axis,signal,move,current){
 const b=action('',()=>{},'refView');$('refs').append(b);
 const title=['Koronární','Sagitální'][axis];b.setAttribute('aria-label',title+' orientace');
 b.innerHTML='<span>'+title+'</span><div><canvas></canvas><i></i></div>';
 try{
  const res=await fetch('locator/'+a.i+'-'+axis+'.bin'+(a.lossless?'?v=11':''),{signal});
  if(!res.ok)throw Error();
  const data=new Int16Array(await res.arrayBuffer()),w=a.shape[axis],h=a.shape[2];
  if(signal.aborted)return;
  if(data.length!==w*h)throw Error();
  const c=b.querySelector('canvas'),ctx=c.getContext('2d'),im=ctx.createImageData(w,h);
  c.width=w;c.height=h;
  const ratio=w*a.spacing[axis]/(h*a.spacing[2]);
  c.parentNode.style.aspectRatio=String(ratio);c.parentNode.style.maxWidth=ratio*112+'px';
  const [center,width]=a.window;
  for(let j=0;j<data.length;j++){
   const k=j*4;im.data[k]=im.data[k+1]=im.data[k+2]=128+(data[j]-center)*255/width;im.data[k+3]=255
  }
  ctx.putImageData(im,0,0);c.dataset.ready="1";
  b.querySelector('i').style.top=100*(h-.5-a.slices[current()])/h+'%';
  b.onclick=e=>{
   const r=c.getBoundingClientRect();
   if(!e.detail){move(a.slices.indexOf(a.peaks[0]));return}
   if(e.clientY<r.top||e.clientY>r.bottom)return;
   const z=h-.5-(e.clientY-r.top)*h/r.height;
   move(a.slices.reduce((best,n,j)=>Math.abs(n-z)<Math.abs(a.slices[best]-z)?j:best,0))
  }
 }catch{if(!signal.aborted){b.disabled=true;b.textContent='Náhled nedostupný'}}
}
