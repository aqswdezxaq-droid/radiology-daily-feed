'use strict';
// The small bundled catalogue starts immediately. Remote rows share their text.
let byId=new Map(),diagnoses=[],revision='',syncJob,lastSync=0;
function indexCases(list){
 const map=new Map(),dx=new Map();
 for(const f of list){
  if(map.has(f.id))continue;
  map.set(f.id,f);dx.set(f.diagnosis[1],f)
 }
 cases=Array.from(map.values());byId=map;diagnoses=Array.from(dx.values())
}
function unpack(row,templates){
 const [id,t,credit,focus,labels,soft]=row,base=templates[t];
 if(!/^[a-f0-9]{20}$/.test(id)||!base||!Array.isArray(labels)||!Number.isInteger(focus)||!labels[focus]||labels.length>32||
 ![base.history,base.diagnosis,base.teaching,base.synonyms].every(Array.isArray))throw Error('Katalog');
 return {...base,id,credit,focus,base:root,blind:true,overlay:id+'-m.jpg',target:id+'-target.png',
  get images(){return labels.map((label,i)=>[id+'-'+i+'.jpg',label])},
  get soft(){return soft?labels.map((_,i)=>id+'-s'+i+'.jpg'):null}}
}
async function loadBlock(name){
 if(!/^[a-f0-9]{64}\.json$/.test(name))throw Error('Blok');
 const res=await fetch(root+'catalog/'+name);
 if(!res.ok)throw Error('HTTP '+res.status);
 const bytes=await res.arrayBuffer();
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
 if(hash+'.json'!==name)throw Error('Kontrola katalogu');
 return JSON.parse(new TextDecoder().decode(bytes))
}
const blocks=new Map();
async function syncCatalog(){
 const info=await json(root+'catalog/index.json');
 if(info.version!==1||!Array.isArray(info.pages)||!Array.isArray(info.templates))throw Error('Verze');
 const key=JSON.stringify(info);
 if(key===revision)return false;
 const pending=info.pages.filter(name=>!blocks.has(name));
 async function worker(){
  while(pending.length){
   const name=pending.shift();
   blocks.set(name,await loadBlock(name))
  }
 }
 await Promise.all(Array.from({length:Math.min(4,pending.length)},worker));
 const incoming=[],ids=new Set();
 for(const name of info.pages){
  for(const row of blocks.get(name)){
   const f=unpack(row,info.templates);
   if(ids.has(f.id))throw Error('Duplicitní záznam');
   ids.add(f.id);incoming.push(f)
  }
  if(incoming.length%1024===0)await new Promise(r=>setTimeout(r,0))
 }
 if(incoming.length!==info.count)throw Error('Neúplný katalog');
 indexCases(cases.filter(f=>f.base!==root).concat(incoming));
 const keep=new Set(info.pages);
 for(const name of blocks.keys())if(!keep.has(name))blocks.delete(name);
 revision=key;return true
}
function update(force=false){
 if(syncJob)return syncJob;
 if(force!==true&&Date.now()-lastSync<300000)return;
 syncJob=(async()=>{
  let changed=false;
  try{
   changed=await syncCatalog();
   cloud=navigator.onLine?'Katalog připojen':'Uložená verze';
   if(navigator.onLine)lastSync=Date.now()
  }catch{cloud='Aktualizace se nezdařila · používám dostupné případy'}
  if(page==='info')info();
  if(!changed)return;
  if(page==='home')home();
  if(page==='practice'&&$('modes'))practice();
  if(page==='quiz'&&(!historyDB[today]||$('reload')))quiz()
 })().finally(()=>{syncJob=null});
 return syncJob
}
