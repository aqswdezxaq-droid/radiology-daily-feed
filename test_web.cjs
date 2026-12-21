const vm=require('vm'),fs=require('fs'),assert=require('node:assert/strict'),zlib=require('node:zlib'),crypto=require('node:crypto');
const load=f=>fs.readFileSync(f,'utf8');
const data=f=>JSON.parse(load(f));
const ctx={console,crypto:crypto.webcrypto,Date,Intl,TextEncoder,TextDecoder,localStorage:{getItem(){},setItem(){}},navigator:{},document:{getElementById(){}},assert};
for(const file of ['study.js','volume.js','app.js'])vm.runInNewContext(load('docs/'+file).replace(/start\(\);\s*$/,''),ctx);
const check=js=>vm.runInNewContext(js,ctx);
ctx.pool=[...data('docs/cases.json'),...data('mobile/cases.json')];
check(`cases=pool; const current=dailyRecord(); assert.equal(dailyRecord().id,current.id); assert(!deck('free').some(f=>f.id===current.id));assert.equal(deck('binary').filter(f=>f.normal).length,1);track(cases[0],'free',-1);assert.equal(deck('mistakes').length,1);today=shiftDay(today,1);assert.equal(deck('review').length,1);track(cases[0],'review',1);assert.equal(deck('review').length,0);assert.equal(deck('mistakes').length,0);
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
 for(const [name,size,hash] of [v.mask,...v.images]){
  const buf=fs.readFileSync('docs/series/'+name+'.bin');
  assert.equal(crypto.createHash('sha256').update(buf).digest('hex'),hash);
  assert.equal(size,buf.length);assert.equal(zlib.gunzipSync(buf).length,n*(name===v.mask[0]?1:2))
 }
}
check(`(async()=>{const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12));const key=await archiveKey('test only 123456',salt);const a={name:'AES-GCM',iv};const buf=await crypto.subtle.encrypt(a,key,new TextEncoder().encode('test'));assert.equal(new TextDecoder().decode(await crypto.subtle.decrypt(a,key,buf)),'test');new Uint8Array(buf)[0]^=1;await assert.rejects(crypto.subtle.decrypt(a,key,buf));console.log('PASS',pool.length,'cases, offline volume hashes, lengths, MPR, daily rotation, reviews, angles, backup roundtrip and tamper rejection')})()`)
