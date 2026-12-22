'use strict';
let atlasLife,atlasScene={style:'labels',positions:new Map(),active:new Map(),only:true};
const brainGroups={
 'Základní anatomie':[4,11,35,36,37,38,39,44,45,51,52,55,56,57,58,59,60,102,103],
 'Komory a likvor':[4,11,46,49,50,51,52],
 'Hluboké struktury':[23,30,31,32,36,37,47,48,55,56,57,58,59,60,61,62,69,75,76],
 'Kmen a mozeček':[35,38,39,40,41,71,72,73],
 'Korové oblasti':null,'Všechny oblasti':null
};
let brainGroup=0;
const pinColors=['#45e5ca','#ffc466','#bba6ff','#59bfff','#ff8799','#bded72','#f5a1ed','#ff9469'];
function stopAtlas(){
 atlasLife?.abort();document.body.classList.remove('atlasPage','immersive')
}
function anatomy(){
 stopAtlas();atlasLife=new AbortController();
 const signal=atlasLife.signal,scene=atlasScene,a=atlas[selected];
 document.body.classList.add('atlasPage');
 const brain=a.i===17;
 const allowed=k=>!brain||brainGroup===5||(brainGroup===4?k>=100:Object.values(brainGroups)[brainGroup].includes(k));
 const name=k=>a.names[k].split(' · ')[0],color=k=>pinColors[(k-1)%8];
 const base=n=>'media/a'+a.i+'-'+a.slices[n];
 let pos=scene.positions.get(a.i)??(brain?a.slices.indexOf(178):a.i===16?a.slices.indexOf(268):a.slices.indexOf(a.peaks[0]));
 if(pos<0)pos=0;
 let id=scene.active.get(a.i)||0,testing=false,answered=false,correct=0,attempted=0;
 const options=atlas.map((entry,i)=>'<option value="'+i+'">'+esc(entry.title||titles[i])+'</option>').join('');
 const styles=['Popisky','Body','Masky','Čistý snímek'];
 main.innerHTML=`
 <section id="workspace">
 <div class="atTop"><h1>Atlas</h1><select aria-label="Oblast" id="area">${options}</select>
 <button id="test">Vyzkoušet se</button><button id="immerse" aria-label="Zvětšit atlas" title="Zvětšit atlas">⛶</button></div>
 ${brain?'<div class="brainControls"><select id="group" aria-label="Skupina struktur">'+Object.keys(brainGroups).map((t,i)=>'<option value="'+i+'">'+t+'</option>').join('')+'</select><small>CT šablona CQ500 · odhadované hranice z atlasu · P/L dle pacienta</small><button id="brainReport">Vzor popisu CT ↗</button></div>':''}
 <div class="atGrid">
 <div class="atStudy">
 <div class="atTools"><div id="layers" class="atSwitch"></div><button id="mpr">MPR a 3D ↗</button></div>
 ${frame}
 <div id="strip" aria-label="Náhledy okolních řezů"></div>
 <div class="atFoot"><span id="status" aria-live="polite"></span><button id="clearPick">Zrušit výběr ×</button></div>
 </div>
 <aside class="atSide">
 <div id="refs"></div>
 <div class="atIndex"><div class="row"><h2>Struktury</h2><small id="count"></small></div>
 <input type="search" aria-label="Hledat strukturu" id="searchAtlas" placeholder="Hledat strukturu…">
 <div class="atSwitch" id="scope"><button>Na řezu</button><button>Celá série</button></div>
 <div id="organs"></div></div>
 <section id="atQuiz" hidden><h2>Co je zvýrazněné?</h2><p id="score"></p><div id="possible"></div><button class="primary" id="askNext" hidden>Další otázka →</button></section>
 </aside></div>
 <div class="atMeta">${a.shape[0]} × ${a.shape[1]} px · ${a.slices.length} vybraných axiálních řezů · ${esc(a.key)} · <a href="credits.html">Zdroj a licence</a> · Pouze pro výuku</div>
 </section>`;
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
 $('mpr').onclick=()=>openSeries('atlas'+a.i,id,{slice:a.slices[pos]});
 const pins=()=>a.pins[pos].filter(([k])=>allowed(k)||id===k),here=k=>a.pins[pos].some(p=>p[0]===k);
 if(brain){
  $('group').value=brainGroup;
  $('group').onchange=e=>{
   brainGroup=+e.target.value;search.value='';choose(0);
   if(!pins().length){const k=a.ids.find(k=>k&&allowed(k));v.draw(a.slices.indexOf(a.peaks[k]))}
  };
  $('brainReport').onclick=()=>openReports(0)
 }
 function choose(k,go=false){
  if(testing)return;
  id=k;scene.active.set(a.i,id);
  if(scene.style==='clean'&&k)scene.style='labels';
  if(k&&go&&!here(k)){v.reset();v.draw(a.slices.indexOf(a.peaks[k]))}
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
  if(!testing)index();
  const top=(a.shape[2]-.5-a.slices[pos])/a.shape[2]*100;
  for(const line of $('refs').querySelectorAll('i'))line.style.top=top+'%';
  const start=Math.max(0,Math.min(pos-4,a.slices.length-9));
  if(strip.dataset.start!==String(start)){
   strip.dataset.start=start;strip.replaceChildren();
   for(let j=start;j<Math.min(start+9,a.slices.length);j++){
    const b=action('',()=>v.draw(j));b.dataset.n=j;
    b.innerHTML='<img alt="" src="'+base(j)+'.jpg"><span>'+(a.slices[j]+1)+'</span>';
    b.setAttribute('aria-label','Řez '+(a.slices[j]+1));strip.append(b)
   }
  }
  for(const b of strip.children)b.setAttribute('aria-pressed',String(+b.dataset.n===pos))
 }
 function annotate(){
  if(signal.aborted)return;
  annotations.replaceChildren();
  if(canvas.style.visibility==='hidden'||testing||!['labels','pins'].includes(scene.style))return;
  const r=canvas.getBoundingClientRect(),box=view.getBoundingClientRect(),w=box.width,h=box.height;
  if(!r.width||!w)return;
  const labels=scene.style==='labels'&&w>=520&&innerWidth>600;
  const numbered=scene.style==='labels'&&!labels;
  const coords=pins().map(([k,x,y])=>({k,x:r.left-box.left+(x+.5)*r.width/a.shape[0],y:r.top-box.top+(y+.5)*r.height/a.shape[1]})).filter(p=>p.x>3&&p.x<w-3&&p.y>4&&p.y<h-4);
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
  const chosen=testing?id:scene.style==='clean'?-1:id|| (scene.style==='masks'?0:-1);
  return [base(n)+'.jpg',(a.slices[n]+1)+' / '+a.shape[2],base(n)+'.png',chosen,brain&&!id?allowed:null]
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
 function ask(){
  answered=false;
  const pool=a.ids.filter(k=>k&&allowed(k)&&!(k===15&&a.key.startsWith('amos_')));
  id=shuffle(pool.filter(k=>k!==id))[0]||pool[0];
  const choices=shuffle([id,...shuffle(pool.filter(k=>k!==id)).slice(0,3)]);
  const list=$('possible');list.replaceChildren();
  $('score').textContent=correct+' / '+attempted+' správně';
  $('askNext').hidden=true;
  for(const k of choices){
   const b=action(name(k),()=>{
    if(answered||!$('loading').hidden)return;
    answered=true;attempted++;if(k===id)correct++;
    for(const button of list.children){button.disabled=true;if(+button.dataset.id===id)button.classList.add('right')}
    if(k!==id)b.classList.add('wrong');
    $('score').textContent=(k===id?'Správně!':'Řešení · '+name(id))+' · '+correct+' / '+attempted;
    $('askNext').hidden=false;sync()
   },'option');b.dataset.id=k;list.append(b)
  }
  v.reset();v.draw(a.slices.indexOf(a.peaks[id]))
 }
 $('askNext').onclick=ask;
 $('test').onclick=()=>{
  if(testing){anatomy();return}
  testing=true;$('workspace').classList.add('testing');
  window.scrollTo(0,0);$('test').textContent='Ukončit test';$('atQuiz').hidden=false;
  $('slider').disabled=$('prev').disabled=$('next').disabled=true;
  ask()
 };
}
async function locator(a,axis,signal,move,current){
 const b=action('',()=>{},'refView');$('refs').append(b);
 const title=['Koronární','Sagitální'][axis];b.setAttribute('aria-label',title+' orientace');
 b.innerHTML='<span>'+title+'</span><div><canvas></canvas><i></i></div>';
 try{
  const res=await fetch('locator/'+a.i+'-'+axis+'.bin',{signal});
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
  ctx.putImageData(im,0,0);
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
