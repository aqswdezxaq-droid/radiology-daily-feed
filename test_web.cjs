const vm=require('vm'),fs=require('fs'),assert=require('node:assert/strict'),zlib=require('node:zlib'),crypto=require('node:crypto');
const load=f=>fs.readFileSync(f,'utf8');
const data=f=>JSON.parse(load(f));
const ctx={console,crypto:crypto.webcrypto,Date,Intl,TextEncoder,TextDecoder,localStorage:{getItem(){},setItem(){}},navigator:{},document:{getElementById(){}},assert};
for(const file of ['catalog.js','adaptive.js','study.js','volume.js','atlas.js','reports.js','dictation.js','app.js'])vm.runInNewContext(load('docs/'+file).replace(/start\(\);\s*$/,''),ctx);
const check=js=>vm.runInNewContext(js,ctx);
ctx.pool=[...data('docs/cases.json'),...data('mobile/cases.json')];
check(`indexCases(pool); const current=dailyRecord(); assert.equal(dailyRecord().id,current.id); assert(!deck('free').some(f=>f.id===current.id));assert.equal(deck('binary').filter(f=>f.normal).length,1);track(cases[0],'free',-1);assert.equal(deck('mistakes').length,1);today=shiftDay(today,1);assert.equal(deck('review').length,1);track(cases[0],'review',1);assert.equal(deck('review').length,0);assert.equal(deck('mistakes').length,0);
assert.equal(angleOf([0,5],[0,0],[7,0]),90);assert.equal(angleOf([3,5],[3,5],[6,0]),null);
for(let p=0;p<3;p++){
 const dims=[5,4,3],ids=new Set(),[a,b,c]=axesFor(p);
 for(let k=0;k<dims[c];k++)for(let y=0;y<dims[b];y++)for(let x=0;x<dims[a];x++)ids.add(offsetFor(dims,p,k,x,y));
 assert.equal(ids.size,60);assert.equal(Math.max(...ids),59);assert.equal(Math.min(...ids),0)
}`);
assert.equal(new Set(ctx.pool.map(f=>f.id)).size,ctx.pool.length);
for(const f of ctx.pool){
 const dir=fs.existsSync('docs/media/'+f.images[0][0])?'docs/media/':'mobile/';
 for(const fn of [...f.images.map(i=>i[0]),...f.soft||[],f.overlay,f.target].filter(Boolean))assert(fs.existsSync(dir+fn),fn);
 if(f.overlay)assert(f.target)
}
for(const v of data('docs/series.json')){
 const n=v.shape.reduce((x,y)=>x*y);
 const [name,size,hash]=v.mask;
 const buf=fs.readFileSync('docs/series/'+name+'.bin');
 assert.equal(crypto.createHash('sha256').update(buf).digest('hex'),hash);
 assert.equal(size,buf.length);assert.equal(zlib.gunzipSync(buf).length,n)

}
check(`(async()=>{const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12));const key=await archiveKey('test only 123456',salt);const a={name:'AES-GCM',iv};const buf=await crypto.subtle.encrypt(a,key,new TextEncoder().encode('test'));assert.equal(new TextDecoder().decode(await crypto.subtle.decrypt(a,key,buf)),'test');new Uint8Array(buf)[0]^=1;await assert.rejects(crypto.subtle.decrypt(a,key,buf));console.log('PASS',pool.length,'cases, offline volume hashes, lengths, MPR, daily rotation, reviews, angles, backup roundtrip and tamper rejection')})()`)

// Physical aspect, orientation and shared cursor on a deliberately asymmetric grid.
check(`{
 const grid={shape:[7,5,4],spacing:[0.5,1.5,5],peaks:[2]};
 const ratios=[3.5/7.5,3.5/20,7.5/20];
 for(let p=0;p<3;p++){
  const [w,h]=mprSize(grid,p,390,300);
  assert(Math.abs(w/h-ratios[p])<1e-10);
  for(let z=0;z<4;z++)for(let y=0;y<5;y++)for(let x=0;x<7;x++){
   const point=[x,y,z],uvw=planePoint(grid.shape,p,point);
   assert.deepEqual(uvw,[[x,y,z],[x,3-z,y],[y,3-z,x]][p]);
   const [u,v,k]=uvw;
   assert.deepEqual(voxelAt(grid.shape,p,k,u,v),point);
   assert.equal(offsetFor(grid.shape,p,k,u,v),z*35+y*7+x)
  }
 }
 const mask=new Uint8Array(140);mask[70]=mask[104]=1;
 const [x,y,z]=focusVoxel(grid,mask,0);
 assert.equal(mask[z*35+y*7+x],1);
}`);
assert.match(load('docs/style.css'),/#viewport #scan,#compare canvas\{object-fit:fill/);
for(const v of data('docs/series.json')){
 const file='docs/series/'+v.mask[0]+'.bin';
 ctx.hdr=v;ctx.seg=zlib.gunzipSync(fs.readFileSync(file));
 check(`for(const id of hdr.labels){
  const pt=focusVoxel(hdr,seg,id);
  for(let p=0;p<3;p++){
   const [x,y,k]=planePoint(hdr.shape,p,pt);
   const label=seg[offsetFor(hdr.shape,p,k,x,y)];
   assert(id?label===id:label>0,hdr.source+' label '+id)
  }
 }`)
}
console.log('PASS physical ratios, shared focus and real mask alignment in all planes');
for(const a of data('docs/atlas.json')){
 for(const id of a.ids){assert(a.names[id]);assert(a.slices.includes(a.peaks[id]))}
 for(const z of a.slices)for(const ext of ['jpg','png'])assert(fs.existsSync('docs/media/a'+a.i+'-'+z+'.'+ext));
 const vol=data('docs/series.json').find(h=>h.id==='atlas'+a.i);
 if(vol){assert.deepEqual(vol.labels,a.ids);assert.deepEqual(vol.shape,a.shape);assert.equal(vol.source,a.key)}
}
ctx.brainCT=data('docs/atlas.json').find(a=>a.i===17);
vm.runInNewContext(`
assert.equal(brainCT.ids.filter(Boolean).length,134);
for(const ids of Object.values(brainGroups))for(const id of ids||[])assert.ok(brainCT.ids.includes(id));
assert.equal(new Set(reportLibrary.map(r=>r[0])).size,reportLibrary.length);
for(const r of reportLibrary){assert.equal(r.length,7);assert.ok(r.every(s=>s.trim()))}
for(const [kind,count] of [['CT',8],['RTG',10]])assert.ok(reportLibrary.filter(r=>r[1]===kind).length>=count)
`,ctx);
ctx.localWriting=data('docs/cases.json');
const exercises=check('indexCases(localWriting.map(local));writingDeck()');
assert.equal(new Set(exercises.map(x=>x.film.id)).size,12);
assert.equal(exercises.filter(x=>x.film.mode==='RTG').length,5);
for(const {film,finding,conclusion,note} of exercises){
 assert.ok(finding&&conclusion&&note&&film.origin.startsWith('https://'));
 for(const name of [...film.images.map(x=>x[0]),...film.soft||[],film.overlay].filter(Boolean))
  assert.ok(fs.statSync('docs/media/'+name).size>500);
}
console.log('PASS 12 paired dictation exercises including offline views, windows and overlays');
ctx.neckCT=data('docs/atlas.json').find(a=>a.i===18);
check(`
for(const [a,groups] of [[brainCT,brainGroups],[neckCT,neckGroups]]){
 for(const keys of Object.values(groups))if(keys)for(const id of keys)assert(a.ids.includes(id));
 for(const [,id] of landmarks[a.i])assert(a.ids.includes(id));
 for(const id of a.ids){const other=counterpart(a,id);if(other)assert.equal(counterpart(a,other),id)}
 assert.equal(a.shape[2],a.slices.length);
}
assert.equal(neckCT.ids.length-1,24);
assert.equal(brainCT.shape[0],512);
`)
ctx.extraAtlas=data('docs/atlas.json').filter(a=>a.i>=19);
check(`
assert.equal(extraAtlas.length,3);
for(const source of extraAtlas){
 const a=withTeachingPoints(source);
 assert.equal(a.ids.length-1,({19:31,20:20,21:16})[a.i]);
 for(const [,k] of landmarks[a.i])assert.ok(source.ids.includes(k));
 for(const [z,x,y] of detailPoints[a.i]||[])assert.ok(z>=0&&z<a.shape[2]&&x>=0&&x<a.shape[0]&&y>=0&&y<a.shape[1]);
 for(const k of a.ids){assert.ok(a.names[k]);if(k)assert.ok(a.pins[a.peaks[k]].some(p=>p[0]===k))}
}
`)

// Every lesson target must have its own visible, mask-backed peak.
ctx.lessonAtlas=data('docs/atlas.json');
ctx.lessonSeries=data('docs/series.json');
check(`{
 const linked=new Set();let targets=0,full=0;
 for(const [series,cs,en,keys,links] of atlasLessons){
  const a=lessonAtlas.find(x=>x.i===series);
  assert(cs&&en&&keys.length>=4&&new Set(keys).size===keys.length);
  for(const key of keys){
   const pos=a.slices.indexOf(a.peaks[key]);
   assert(a.ids.includes(key)&&a.names[key]&&a.pins[pos].some(p=>p[0]===key));
   targets++
  }
  for(const id of links){assert(pool.some(f=>f.id===id)&&!linked.has(id));linked.add(id)}
 }
 for(const a of lessonAtlas){
  const h=lessonSeries.find(v=>v.id==='atlas'+a.i);
  assert.equal(!!h,!!seriesTitles['atlas'+a.i]);
  assert(h,'Missing MPR for '+a.key);
  assert.deepEqual(h.spacing,a.spacing);
  full++;
  assert.deepEqual(h.shape,a.shape);
  for(const [n,pins] of a.pins.entries())for(const [,x,y] of pins){
   const xyz=atlasFocus({slice:a.slices[n],xy:[x,y]},[0,0,0]);
   for(const p of [0,1,2]){
    const [u,v,k]=planePoint(h.shape,p,xyz);
    assert.deepEqual(voxelAt(h.shape,p,k,u,v),xyz);
    assert.equal(offsetFor(h.shape,p,k,u,v),offsetFor(h.shape,0,a.slices[n],x,y))
   }
  }
 }
 assert.deepEqual(atlasFocus({slice:5},[2,3,4]),[2,3,5]);
 console.log('PASS',atlasLessons.length,'lessons,',targets,'targets,',linked.size,'case links,',full,'scrollable atlas volumes')
}`);

// Both candidate structures must have left and right options, even on repeated draws.
check(`{
 const targets=new Set();
 for(const [series,cs,en,pool] of pairedLessons){
  const a=lessonAtlas.find(x=>x.i===series);
  assert(atlasLessons.some(lesson=>lesson[3]===pool));
  for(const id of pool){
   const key=series+'-'+id;
   assert(!targets.has(key));targets.add(key);
   const names=a.names[id].split(' · ');
   assert(names[0]&&names[1]);
   assert.equal(names[0].includes('vlevo'),/^left /i.test(names[1]));
   assert.equal(names[0].includes('vpravo'),/^right /i.test(names[1]));
   for(let round=0;round<12;round++){
    const choices=limbChoices(a,pool,id);
    assert.equal(new Set(choices).size,4);
    assert(choices.includes(id));
    for(const k of choices)assert(pool.includes(k)&&choices.includes(counterpart(a,k)));
   }
  }
 }
 const foot=lessonAtlas.find(a=>a.i===9);
 const rounds=limbLessons.filter(([series])=>series===9);
 assert.equal(rounds.length,2);
 const bones=['Talus','Calcaneus','Navicular','Cuboid','Medial Cuneiform','Intermediate Cuneiform','Lateral Cuneiform'];
 const rays=Array.from({length:5},(_,i)=>'Metatarsal '+(i+1));
 for(const [index,names] of [bones,rays].entries()){
  const labels=rounds[index][3].map(id=>foot.names[id].split(' · ')[1]);
  assert.equal(labels.length,2*names.length);
  for(const name of names)assert(labels.includes('Left '+name)&&labels.includes('Right '+name));
 }
 const hand=lessonAtlas.find(a=>a.i===13);
 for(const lesson of [metacarpals,handDigits]){
  assert.equal(lesson[0],13);
  assert.equal(lesson[3].length,10);
  const options=lesson[3].map(k=>lesson===handDigits?digitOption(hand,k):hand.names[k]);
  for(const side of ['Left','Right']){
   for(let digit=1;digit<=5;digit++){
    const cs=lesson===handDigits?'Články '+digit+'. prstu':digit+'. záprstní kost';
    const en=lesson===handDigits?'hand, digit ':'metacarpal ';
    assert(options.includes(cs+(side==='Left'?' vlevo':' vpravo')+' · '+side+' '+en+digit))
   }
  }
 }
 const pelvis=lessonAtlas.find(a=>a.i===7);
 const groups=[['gluteus maximus','gluteus medius','gluteus minimus','iliopsoas'],['iliac artery','iliac vein']];
 assert.equal(pelvicLessons.length,groups.length);
 for(const [i,names] of groups.entries()){
  const [series,,,ids]=pelvicLessons[i];
  assert.equal(series,7);
  assert.equal(ids.length,2*names.length);
  for(const [j,id] of ids.entries()){
   const side=j%2?'right':'left';
   assert.equal(pelvis.names[id].split(' · ')[1],side+' '+names[Math.floor(j/2)]);
   const pins=pelvis.pins[pelvis.slices.indexOf(pelvis.peaks[id])];
   const pin=pins.find(p=>p[0]===id);
   assert(pin[3]>0);
   assert.equal(pin[1]>pelvis.shape[0]/2,side==='left')
  }
 }
 assert.equal(targets.size,90);
 console.log('PASS 90 bilingual paired targets with balanced laterality choices')
}`);
check(`{
 const studies=pool.filter(mrEligible);
 assert.equal(studies.length,8);
 assert.equal(new Set(studies.flatMap(f=>f.images.map(row=>row[0]))).size,32);
 for(const f of studies){
  assert(f.credit&&f.license&&f.origin);
  const bad={...f,images:f.images.map(row=>[...row])};
  bad.images[1][1]='T1 · 9999';
  assert(!mrEligible(bad));
  assert(!mrEligible({...f,blind:false}));
 }
 const order=[2,0,3,1],answers=order.map(i=>mrLabels[i]);
 assert(mrGrade(order,answers).every(Boolean));
 assert.equal(mrGrade(order,mrLabels).filter(Boolean).length,0);
 assert.equal(mrGrade(order,['T1','T1','FLAIR','T2']),null);
 assert.equal(mrGrade(order,['','T1','FLAIR','T2']),null);
 console.log('PASS 8 matched MR slices and 32 labelled images')
}`);

// Simulate successful image decodes and verify that no label or source leaks early.
{
 const elements={},get=id=>elements[id]??={setAttribute(){},append(...children){this.children=children}};
 let draw,label,src;
 const sim={main:{},frame:'',window:{scrollTo(){}},document:{createElement:()=>({})},$:get,
  link:url=>url,viewer(count,start,urls,tap,ready){
   assert.equal(count,expectedCount);
   draw=n=>{[src,label]=urls(n);get('loading').hidden=true;ready()};
   draw(start);return {draw}
  }};
 vm.runInNewContext(load('docs/study.js'),sim);
 let expectedCount=3;
 const stacks=data('docs/cases.json').filter(sim.ctEligible);
 assert.equal(stacks.length,13);
 for(const f of stacks){
  assert(f.origin&&f.credit&&f.license);
  assert(!sim.ctEligible({...f,blind:false}));
  const bad=structuredClone(f);bad.images[2][1]=bad.images[3][1];
  assert(!sim.ctEligible(bad));
  for(const correct of [true,false]){
   get('ctSource').innerHTML='';
   sim.ctPractice([{...f,base:'media/'}]);
   const buttons=get('ctChoices').children;
   const files=[];
   for(let i=0;i<3;i++){
    assert(buttons.every(b=>b.disabled));
    buttons[0].onclick();
    draw(i);files.push(src);
    assert.equal(label,'ABC'[i]);assert(!get('ctSource').innerHTML)
   }
   assert.deepEqual(files.slice().sort(),[0,2,4].map(k=>'media/'+f.images[k][0]));
   const middle=files.indexOf('media/'+f.images[2][0]);
   assert(buttons.every(b=>!b.disabled));
   buttons[correct?middle:(middle+1)%3].onclick();
   assert(buttons.every(b=>b.disabled));
   assert(label.endsWith(f.images[2][1]));
   assert(get('ctSource').innerHTML.includes(f.origin));
   get('ctLang').onclick();
   assert(get('ctScore').textContent.endsWith(correct?'Total 1 / 1':'Total 0 / 1'))
  }
 }
 console.log('PASS 13 CT stacks, blind viewing, middle slice, feedback and language switch')
 expectedCount=4;
 const studies=data('docs/cases.json').filter(sim.mrEligible).map(f=>({...f,base:'media/'}));
 assert.equal(new Set(studies.map(x=>x.credit)).size,8);
 for(const f of studies){
  const group=[f,...studies.filter(x=>x!==f).slice(0,2)];
  sim.imagePractice(group,'mr');
  const used=new Set();
  for(let round=0;round<3;round++){
   const choices=get('ctChoices').children;
   const reference=group.find(x=>'media/'+x.images[1][0]===src);
   assert(reference&&!used.has(reference));used.add(reference);
   assert.equal(label,'T1');
   const options=[];
   for(let i=1;i<=3;i++){
    assert(choices.every(b=>b.disabled));
    choices[0].onclick();draw(i);
    assert.equal(label,'ABC'[i-1]+' · T2');
    options.push(group.find(x=>'media/'+x.images[3][0]===src))
   }
   assert(options.every(Boolean)&&new Set(options).size===3);
   assert(choices.every(b=>!b.disabled));
   const answer=options.indexOf(reference);
   choices[round===1?(answer+1)%3:answer].onclick();
   assert.equal(src,'media/'+reference.images[3][0]);
   assert(get('ctScore').textContent.endsWith([1,1,2][round]+' / '+(round+1)));
   assert(choices.every(b=>b.disabled));
   if(round<2)get('ctNext').onclick()
  }
 }
 console.log('PASS T1/T2 pairing with distinct studies, blind labels and session scores')
 const lungs=stacks.filter(sim.windowEligible);
 assert.equal(lungs.length,5);
 for(const f of lungs){
  assert(!sim.windowEligible({...f,soft:[...f.soft].reverse()}));
  for(let trial=0;trial<10;trial++){
   sim.imagePractice([{...f,base:'media/'}],'windows');
   const ref=f.images.findIndex(row=>'media/'+row[0]===src);
   assert(ref>=0);assert.equal(label,'CT');
   const choices=get('ctChoices').children,files=[];
   for(let i=1;i<=3;i++){
    assert(choices.every(b=>b.disabled));
    draw(i);files.push(src);
    assert.equal(label,'ABC'[i-1])
   }
   assert.equal(new Set(files).size,3);
   assert(files.every(file=>f.soft.some(x=>'media/'+x===file)));
   const answer=files.indexOf('media/'+f.soft[ref]);
   assert(answer>=0);
   choices[(answer+trial%2)%3].onclick();
   assert.equal(src,'media/'+f.soft[ref]);
   assert(label.endsWith(f.images[ref][1]));
   get('ctLang').onclick();
   assert(get('ctScore').textContent.endsWith(trial%2?'Total 0 / 1':'Total 1 / 1'))
  }
 }
 console.log('PASS CT window matching in five stacks with hidden slice indices')
}

check(`{
 const liver=lessonAtlas.find(a=>a.i===8);
 assert(atlasLessons.includes(liverLesson));
 assert.equal(liverLesson[3].join(','),'1,2,3,4,5,6,7,8');
 for(const id of liverLesson[3]){
  const pins=liver.pins[liver.slices.indexOf(liver.peaks[id])];
  for(let n=0;n<16;n++){
   const choices=liverChoices(liver,id);
   assert.equal(choices.length,4);
   assert.equal(new Set(choices).size,4);
   assert(choices.includes(id));
   for(const k of choices)assert(liverLesson[3].includes(k)&&pins.some(p=>p[0]===k))
  }
 }
 console.log('PASS 8 liver MRI targets with same-slice distractors')
}`);
