'use strict';
let loadingStudy;
async function verifiedBlock([file,length,digest],signal){
 const url='series/'+file+'.bin'+(file.startsWith('atlas17')?'?v=11':'');
 for(const cache of ['default','reload']){
  const r=await fetch(url,{signal,cache});
  if(!r.ok)throw Error('HTTP '+r.status);
  const buffer=await r.arrayBuffer();
  if(buffer.byteLength!==length)continue;
  const sha=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',buffer)),b=>b.toString(16).padStart(2,'0')).join('');
  if(sha===digest)return new Uint8Array(buffer)
 }
 throw Error('Kontrola integrity')
}
async function decodeVolume(entry,h,signal,progress){
 const [w,height,depth]=h.shape;
 const out=new VoxelStore(w*height*depth);
 if(entry===h.mask){
  const bytes=await verifiedBlock(entry,signal);
  const reader=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')).getReader();
  try{
   while(true){
    const {value,done}=await reader.read();
    if(done)break;
    if(signal.aborted)throw Error('Zrušeno');
    out.append(value)
   }
  }finally{await reader.cancel()}
 }else{
  if(entry.codec!=='VXL1')throw Error('Verze dat');
  for(const [i,part] of entry.chunks.entries()){
   progress(i+1,entry.chunks.length);
   const bytes=await verifiedBlock(part,signal);
   if(signal.aborted)throw Error('Zrušeno');
   const count=w*height*part[3];
   if(!Number.isSafeInteger(count)||count<=0||count>3145728)throw Error('Rozměry');
   out.append(decodeSlab(bytes,w,count));
   // Let Safari process touch, cancellation and paint between slabs.
   await new Promise(resolve=>setTimeout(resolve,0))
  }
 }
 if(out.written!==out.length)throw Error('Rozměry');
 return out
}
async function openSeries(id,structure=0,origin=null){
 if(origin)stopAtlas();
 loadingStudy?.abort();loadingStudy=new AbortController();const {signal}=loadingStudy;
 page='vol';window.scrollTo(0,0);const token=++sequence;
 main.innerHTML='<div class="row"><button id="leave">‹ Studium</button><b>'+seriesTitles[id]+'</b></div><div class="card" id="load">Ověřuji a načítám obrazová data…</div>';
 if(origin)$('leave').textContent='‹ Atlas';
 $('leave').onclick=()=>show(origin?'atlas':'learn');
 try{
  const h=(await json('series.json?v=16')).find(i=>i.id===id);
  const mask=await decodeVolume(h.mask,h,signal);
  let volumes=[];
  for(const entry of h.images){
   if(sequence!==token)return;
   const progress=(i,n)=>{
    if(sequence!==token)return;
    $('load').textContent=n>1?'Načítám '+h.series[0]+' · část '+i+' / '+n:'Načítám sérii '+(volumes.length+1)+' / '+h.images.length;
   };
   volumes.push(await decodeVolume(entry,h,signal,progress))
  }
  if(sequence!==token)return;
  $('load').remove();volumeUI(h,mask,volumes,structure,origin)
 }catch(e){if(token===sequence){
   main.querySelector('#load')?.remove();
   main.insertAdjacentHTML('beforeend','<p class="msg">Objem se nepodařilo načíst. Ověř připojení a dostupnou paměť zařízení.</p>');
   main.append(action('Zkusit znovu',()=>openSeries(id,structure,origin)))
  }}
}
const axesFor=p=>[[0,1,2],[0,2,1],[1,2,0]][p];
function offsetFor(shape,p,k,x,y){
 const [w,h,d]=shape;
 return p===0?(k*h+y)*w+x:p===1?((d-1-y)*h+k)*w+x:((d-1-y)*h+x)*w+k
}
function mprSize(h,p,vw,vh){
 const [a,b]=axesFor(p),w=h.shape[a]*h.spacing[a],height=h.shape[b]*h.spacing[b];
 const scale=Math.min(vw/w,vh/height);
 return [w*scale,height*scale]
}
function planePoint(shape,p,xyz){
 const [a,b,c]=axesFor(p);
 return [xyz[a],p?shape[b]-1-xyz[b]:xyz[b],xyz[c]]
}
function voxelAt(shape,p,k,x,y){
 const [a,b,c]=axesFor(p),xyz=[];
 xyz[a]=x;xyz[b]=p?shape[b]-1-y:y;xyz[c]=k;
 return xyz
}
// Find an actual labelled voxel near the centroid on the selected peak slice.
function focusVoxel(h,mask,id){
 const [w,n]=h.shape,z=h.peaks[id],start=z*w*n;
 let sx=0,sy=0,count=0;
 for(let i=0;i<w*n;i++){
  const label=mask.at(start+i);if(!label||(id&&label!==id))continue;
  sx+=i%w;sy+=Math.floor(i/w);count++
 }
 if(!count)return [Math.floor(w/2),Math.floor(n/2),z];
 let best=Infinity,point;
 for(let i=0;i<w*n;i++){
  const label=mask.at(start+i);if(!label||(id&&label!==id))continue;
  const x=i%w,y=Math.floor(i/w),dist=((x-sx/count)*h.spacing[0])**2+((y-sy/count)*h.spacing[1])**2;
  if(dist<best){point=[x,y,z];best=dist}
 }
 return point
}
function angleOf(a,b,c){
 const x=a[0]-b[0],y=a[1]-b[1],u=c[0]-b[0],v=c[1]-b[1];
 if(Math.hypot(x,y)*Math.hypot(u,v)===0)return null;
 return Math.atan2(Math.abs(x*v-y*u),x*u+y*v)*180/Math.PI
}
function planeNames(){
 return document.documentElement.lang.startsWith('en')?['Axial','Coronal','Sagittal']:['Axiální','Koronární','Sagitální']
}
function planeButtons(container,current,select,openCurrent=false){
 planeNames().forEach((label,i)=>{
  const button=action(label,()=>{if(openCurrent||button.getAttribute('aria-pressed')!=='true')select(i)});
  button.setAttribute('aria-pressed',String(i===current));
  container.append(button)
 })
}
function atlasFocus(origin,fallback){
 const [x,y]=origin.xy||fallback;
 return [x,y,origin.slice]
}
function volumeUI(h,mask,volumes,structure,origin){
 let comparison=null;
 const region=atlas.find(a=>'atlas'+a.i===h.id),ct=h.series[0]==='CT';
 const options=list=>list.map((t,i)=>'<option value="'+i+'">'+esc(t)+'</option>').join('');
 const presets=['Vlastní','Měkké tkáně','Plíce','Kost','Mozek'];
 main.insertAdjacentHTML('beforeend','<div class="planeBar" role="group" aria-label="Rovina" id="plane"></div><div class="row controls"><select id="contrast" aria-label="Zobrazení">'+options(ct?presets:h.series)+'</select><button id="expand" aria-label="Zvětšit plochu">⛶</button></div><div class="frame"><div id="viewport"><canvas id="scan"></canvas><canvas id="markers" aria-hidden="true"></canvas><span id="side"></span></div><div class="bar"><button id="backSlice">‹</button><span id="pos"></span><input aria-label="Řez" id="depth" type="range" min="0"><button id="forth">›</button></div></div><div class="row"><select id="tool" aria-label="Nástroj">'+options(['Listovat','Vzdálenost','Úhel','Hodnota bodu','Posun'])+'</select><input id="enlarge" aria-label="Zvětšení" type="range" min="1" max="4" value="1" step="0.1"><button id="reset">Obnovit</button></div><small id="planeHint"></small><p id="measurement" class="good"></p><div class="row controls"><label>WW <input type="number" id="width" min="1" max="65535"></label><label>WL <input type="number" id="level" min="-32768" max="32767"></label><button id="mask">Zvýraznit</button></div><div id="labels"></div><small>'+esc(h.source)+' · '+h.shape.join(' × ')+' · '+h.spacing.map(s=>s.toFixed(3)).join(' × ')+' mm<br>Jen pro výuku. Odhad v rovině řezu, bez ověření kalibrace. Intenzity nejsou klinicky ověřené HU. <a href="credits.html">Zdroje</a></small>');
 let p=0,k=h.peaks[0],s=0,highlight=false,selected=0,points=[],zoom=1,tx=0,ty=0;
 const canvas=$('scan'),ctx=canvas.getContext('2d'),view=$('viewport'),slider=$('depth'),ww=$('width'),wl=$('level'),tool=$('tool');
 let [center,width]=h.windows[0];
 const colors=[[44,235,191],[250,170,57],[141,112,252],[29,181,255],[240,72,102],[133,218,58],[215,75,218],[255,109,48]];
 const overlay=$('markers'),pen=overlay.getContext('2d');
 let focus=focusVoxel(h,mask,0),pin=false,frame=0;
 const buffers=new WeakMap();
 function bufferFor(el,g,w,n){
  if(el.width!==w)el.width=w;
  if(el.height!==n)el.height=n;
  let im=buffers.get(el);
  if(!im||im.width!==w||im.height!==n){im=g.createImageData(w,n);buffers.set(el,im)}
  return im
 }
 function schedule(){
  if(!frame)frame=requestAnimationFrame(()=>{frame=0;if(view.isConnected)paint()})
 }
 function transform(){overlay.style.transform=canvas.style.transform='translate('+tx+'px,'+ty+'px) scale('+zoom+')'}
 function blank(){points=[];$('measurement').textContent=''}
 function paint(){
  const [a,b,c]=axesFor(p),w=h.shape[a],height=h.shape[b],max=h.shape[c]-1;
  slider.max=max;k=Math.max(0,Math.min(max,k));slider.value=k;
  $('pos').textContent=(k+1)+' / '+(max+1);$('side').textContent=['R → L · A ↓ P','R → L · S ↓ I','A → P · S ↓ I'][p];
  $('backSlice').disabled=k===0;$('forth').disabled=k===max;
  $('mask').textContent=highlight?'Skrýt':'Zvýraznit';
  const [cw,ch]=mprSize(h,p,view.clientWidth,view.clientHeight);
  if(!cw||!ch)return;
  for(const el of [canvas,overlay]){el.style.width=cw+'px';el.style.height=ch+'px'}
  const image=bufferFor(canvas,ctx,w,height),out=image.data,src=volumes[s],gain=255/width;
  for(let y=0;y<height;y++)for(let x=0;x<w;x++){
   const j=offsetFor(h.shape,p,k,x,y),v=Math.min(255,Math.max(0,128+(src.at(j)-center)*gain)),i=4*(y*w+x);
   const id=highlight?mask.at(j):0;
   if(highlight&&id&&(!selected||id===selected)){
    const col=colors[(id-1)%8];for(let z=0;z<3;z++)out[i+z]=.5*(col[z]+v)
   }else out[i]=out[i+1]=out[i+2]=v;
   out[i+3]=255
  }
  ctx.putImageData(image,0,0);
  const ratio=Math.min(2,window.devicePixelRatio||1);
  const ow=Math.max(1,Math.round(cw*ratio)),oh=Math.max(1,Math.round(ch*ratio));
  if(overlay.width!==ow)overlay.width=ow;
  if(overlay.height!==oh)overlay.height=oh;
  pen.setTransform(ow/cw,0,0,oh/ch,0,0);pen.clearRect(0,0,cw,ch);
  const px=x=>(x+.5)*cw/w,py=y=>(y+.5)*ch/height;
  pen.lineWidth=1.5;
  if(pin){
   const [u,v]=planePoint(h.shape,p,focus),x=px(u),y=py(v);
   pen.strokeStyle='#5fffe3';pen.beginPath();
   for(const sign of [-1,1]){
    pen.moveTo(x+4*sign,y);pen.lineTo(x+14*sign,y);
    pen.moveTo(x,y+4*sign);pen.lineTo(x,y+14*sign)
   }
   pen.stroke()
  }
  pen.strokeStyle='#ffcb59';pen.beginPath();
  points.forEach(([x,y],i)=>{if(i)pen.lineTo(px(x),py(y));else pen.moveTo(px(x),py(y))});pen.stroke();
  for(const [x,y] of points){pen.beginPath();pen.arc(px(x),py(y),3,0,Math.PI*2);pen.stroke()}
  transform();
  if(comparison){
   for(const [number,other] of comparison.entries()){
    other.style.aspectRatio=(w*h.spacing[a])+' / '+(height*h.spacing[b]);
    const g=other.getContext('2d'),im=bufferFor(other,g,w,height),source=volumes[number],[l,ww]=h.windows[number];
    for(let y=0;y<height;y++)for(let x=0;x<w;x++){
     const off=offsetFor(h.shape,p,k,x,y),v=128+(source.at(off)-l)*255/ww,j=(y*w+x)*4;
     im.data[j]=im.data[j+1]=im.data[j+2]=v;im.data[j+3]=255
    }
    g.putImageData(im,0,0)
   }
  }
 }
 if(volumes.length>1){
  const button=action('Porovnat čtyři sekvence',()=>{
   if(comparison){comparison=null;$('compare').remove();button.textContent='Porovnat čtyři sekvence';return}
   const group=document.createElement('section');group.id='compare';
   group.innerHTML=h.series.map(name=>'<div><small>'+esc(name)+'</small><canvas></canvas></div>').join('');
   comparison=Array.from(group.querySelectorAll('canvas'));button.after(group);button.textContent='Zavřít porovnání';paint();group.scrollIntoView({block:'center'})
  },'link');
  $('measurement').before(button)
 }
 function index(n,fast=false){
  const axis=axesFor(p)[2];blank();k=Math.max(0,Math.min(h.shape[axis]-1,n));focus[axis]=k;
  if(fast)schedule();else paint()
 }
 function hint(){
  $('planeHint').textContent='Při listování klepni na bod a přepni rovinu. '+(p?'Rozestup původních řezů '+h.spacing[2].toLocaleString('cs-CZ',{maximumFractionDigits:3})+' mm. '+(h.spacing[2]>1.5*h.spacing[axesFor(p)[0]]?'Menší detail ve svislém směru je daný zdrojovou sérií.':''):'')
 }
 function locate(){
  tx=ty=0;zoom=1;$('enlarge').value=1;hint();index(focus[axesFor(p)[2]])
 }
 function refresh(){ww.value=Math.round(width);wl.value=Math.round(center);paint()}
 function reset(){pin=false;zoom=1;tx=ty=0;$('enlarge').value=1;[center,width]=h.windows[s];if(ct)$('contrast').value='0';blank();refresh()}
 slider.oninput=()=>index(+slider.value,true);$('backSlice').onclick=()=>index(k-1);$('forth').onclick=()=>index(k+1);
 planeButtons($('plane'),origin?.plane??0,next=>{
  p=next;
  Array.from($('plane').children).forEach((b,i)=>b.setAttribute('aria-pressed',String(i===p)));
  locate()
 });
 $('contrast').onchange=e=>{
  if(ct)[center,width]=[h.windows[0],[50,400],[-350,1500],[500,2000],[40,80]][+e.target.value];
  else{s=+e.target.value;[center,width]=h.windows[s]}
  blank();refresh()
 };
 ww.onchange=wl.onchange=()=>{width=Math.max(1,Math.min(65535,+ww.value));center=Math.max(-32768,Math.min(32767,+wl.value));if(ct)$('contrast').value='0';refresh()};
 $('mask').onclick=()=>{highlight=!highlight;paint()};
 $('enlarge').oninput=e=>{zoom=+e.target.value;if(zoom===1)tx=ty=0;transform()};
 $('reset').onclick=reset;
 $('expand').onclick=()=>{document.body.classList.toggle('wide');window.scrollTo(0,0);paint()};
 tool.onchange=()=>{blank();paint();$('measurement').textContent=['Tahem nahoru nebo dolů změň řez.','Označ dva body.','Označ tři body. Druhý je vrchol.','Klepni do snímku.','Posuň obraz tahem.'][+tool.value]};
 let start=null;
 view.onpointerdown=e=>{view.setPointerCapture(e.pointerId);start=[e.clientX,e.clientY,k,tx,ty]};
 view.onpointermove=e=>{if(!start)return;if(tool.value==='0'){const n=start[2]+Math.round((start[1]-e.clientY)/5);if(n!==k)index(n,true)}
 if(tool.value==='4'){tx=start[3]+e.clientX-start[0];ty=start[4]+e.clientY-start[1];transform()}};
 view.onpointercancel=()=>start=null;
 view.onpointerup=e=>{
  if(!start)return;const moved=Math.hypot(e.clientX-start[0],e.clientY-start[1]);start=null;
  const t=+tool.value;if(t===4||(!t&&moved>4))return;if(frame){cancelAnimationFrame(frame);frame=0;paint()}
  const r=canvas.getBoundingClientRect(),x=Math.floor((e.clientX-r.left)*canvas.width/r.width),y=Math.floor((e.clientY-r.top)*canvas.height/r.height);
  if(x<0||y<0||x>=canvas.width||y>=canvas.height)return;
  if(t===0){focus=voxelAt(h.shape,p,k,x,y);pin=true;paint();return}
  if(points.length>=[0,2,3,1][t])blank();points.push([x,y]);paint();
  const [a,b]=axesFor(p),q=points.map(([u,v])=>[u*h.spacing[a],v*h.spacing[b]]);
  let msg='Další bod…';
  if(t===3)msg='Intenzita · '+volumes[s].at(offsetFor(h.shape,p,k,x,y));
  if(t===1&&q.length===2)msg=Math.hypot(q[0][0]-q[1][0],q[0][1]-q[1][1]).toFixed(1)+' mm';
  if(t===2&&q.length===3){const angle=angleOf(...q);msg=angle===null?'Vyber různé body.':angle.toFixed(1)+'°'}
  $('measurement').textContent=msg
 };
 view.onwheel=e=>{e.preventDefault();index(k+Math.sign(e.deltaY),true)};
 if(region){
  $('labels').innerHTML='<div class="row controls"><select aria-label="Struktura" id="structure">'+region.ids.map(i=>'<option value="'+i+'">'+esc(region.names[i])+'</option>').join('')+'</select><button id="model">3D</button></div><section id="surface"></section>';
  $('structure').onchange=e=>{selected=+e.target.value;highlight=true;focus=focusVoxel(h,mask,selected);pin=false;locate();$('surface').replaceChildren()};
  if(structure&&region.ids.includes(structure)){
   $('structure').value=String(structure);$('structure').onchange({target:$('structure')})
  }
  $('model').onclick=()=>surface(h,mask,selected,colors)
 }
 if(origin){
  focus=atlasFocus(origin,focus);p=origin.plane??0;pin=!!origin.xy;locate()
 }
 const resize=new ResizeObserver(()=>{if(!view.isConnected)resize.disconnect();else paint()});
 loadingStudy.signal.addEventListener('abort',()=>{
  resize.disconnect();cancelAnimationFrame(frame);
  volumes.length=0;mask=null;comparison=null;
  canvas.width=overlay.width=0
 },{once:true});
 resize.observe(view);hint();refresh()
}
// Project the boundary voxels of the original labels with a depth buffer.
function surface(h,mask,id,colors){
 const panel=$('surface');panel.innerHTML='<p class="sub">3D náhled masky · otoč tahem. Barvy označují třídy a mohou se opakovat.</p><canvas id="model3d" width="460" height="460"></canvas>';
 const c=$('model3d'),ctx=c.getContext('2d'),[w,n,d]=h.shape,[sx,sy,sz]=h.spacing,stride=w*n;
 const points=[],lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
 const step=id?1:2;
 for(let z=0;z<d;z+=step)for(let y=0;y<n;y+=step)for(let x=0;x<w;x+=step){
  const j=z*stride+y*w+x,l=mask.at(j);if(!l||(id&&l!==id))continue;
  if(x&&y&&z&&x<w-1&&y<n-1&&z<d-1&&mask.at(j+1)===l&&mask.at(j-1)===l&&mask.at(j+w)===l&&mask.at(j-w)===l&&mask.at(j+stride)===l&&mask.at(j-stride)===l)continue;
  const a=[x*sx,y*sy,z*sz];points.push(...a,l);
  for(let q=0;q<3;q++){lo[q]=Math.min(lo[q],a[q]);hi[q]=Math.max(hi[q],a[q])}
 }
 if(!points.length){panel.textContent='Pro zvolený objem nejsou dostupné body.';return}
 const mid=lo.map((x,i)=>(x+hi[i])/2),scale=400/Math.hypot(...hi.map((x,i)=>x-lo[i])),radius=Math.min(5,Math.max(1,Math.round(scale*Math.max(sx,sy,sz)*step*.6)));
 let u=.3,v=.12,drag,scheduled=false;
 function render(){
  scheduled=false;
  const depth=new Float32Array(460*460).fill(Infinity),im=ctx.createImageData(460,460),out=im.data;
  const cs=Math.cos(u),sn=Math.sin(u),cv=Math.cos(v),sv=Math.sin(v);
  for(let i=0;i<points.length;i+=4){
   const x=(points[i]-mid[0])*scale,y=(points[i+1]-mid[1])*scale,z=(points[i+2]-mid[2])*scale;
   const ry=y*cs+x*sn,px=Math.round(230+x*cs-y*sn),py=Math.round(230-z*cv+ry*sv),dist=ry*cv+z*sv;
   const rgb=colors[(points[i+3]-1)%colors.length],light=.75-dist*.002;
   for(let j=py-radius;j<=py+radius;j++)for(let k=px-radius;k<=px+radius;k++){
    const a=460*j+k;if(dist>=depth[a])continue;depth[a]=dist;
    out[a*4]=rgb[0]*light;out[a*4+1]=rgb[1]*light;out[a*4+2]=rgb[2]*light;out[a*4+3]=255
   }
  }
  ctx.putImageData(im,0,0)
 }
 c.onpointerdown=e=>{c.setPointerCapture(e.pointerId);drag=[e.x,e.y,u,v]};
 c.onpointermove=e=>{if(!drag)return;u=drag[2]+(e.x-drag[0])*.012;v=drag[3]+(e.y-drag[1])*.012;if(!scheduled){scheduled=true;requestAnimationFrame(render)}};
 c.onpointerup=c.onpointercancel=()=>drag=null;render();panel.scrollIntoView({block:'center'})
}
