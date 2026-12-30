'use strict';
const fs=require('node:fs'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const {VoxelStore,decodeSlab}=require('./docs/voxels.js');

const series=require('./docs/series.json'),atlas=require('./docs/atlas.json');
const fixtures=[new Int16Array(129),Int16Array.from({length:1048591},(_,i)=>(i*17497)^((i>>1)*73)),Int16Array.from([-32768,32767,0,-1,1])];
for(const samples of fixtures){
 const store=new VoxelStore(samples.length);
 for(let i=0;i<samples.length;i+=231)store.append(samples.subarray(i,i+231));
 for(let j=0;j<samples.length;j++)assert.equal(store.at(j),samples[j])
}
const docsBytes=fs.readdirSync('docs',{recursive:true,withFileTypes:true}).filter(e=>e.isFile())
 .reduce((n,e)=>n+fs.statSync(require('node:path').join(e.parentPath,e.name)).size,0);
console.log('Pages bytes',docsBytes);
assert(docsBytes<950000000,'Leave at least 50 MB of headroom for Pages');
const files=new Set();
let max=0,largest='',total=0;
for(const h of series){
 const [w,height,d]=h.shape,n=w*height*d;
 const a=atlas.find(t=>'atlas'+t.i===h.id);
 const mask=new VoxelStore(n);
 files.add(h.mask[0]+'.bin');
 const rawMask=require('node:zlib').gunzipSync(fs.readFileSync('docs/series/'+h.mask[0]+'.bin'));
 mask.append(rawMask);
 let resident=mask.byteLength;
 for(const f of h.images){
  const hasher=crypto.createHash('sha256'),store=new VoxelStore(n);
  assert.equal(f.codec,'VXL1');
  for(const [name,size,hash,z] of f.chunks){
   files.add(name+'.bin');
   const b=fs.readFileSync('docs/series/'+name+'.bin');
   assert.equal(b.length,size);
   assert.equal(crypto.createHash('sha256').update(b).digest('hex'),hash);
   assert(w*height*z<=3145728);
   const v=decodeSlab(b,w,w*height*z);
   hasher.update(v);store.append(v)
  }
  assert.equal(hasher.digest('hex'),f.rawSHA256);
  assert.equal(store.written,n);
  resident+=store.byteLength;
  if(!a)continue;
  const [x,y]=a.reference;
  for(let axis=0;axis<2;axis++){
   const ref=fs.readFileSync('docs/locator/'+a.i+'-'+axis+'.bin');
   const span=axis?height:w;
   for(let z=0;z<d;z++)for(let j=0;j<span;j++){
    const i=z*w*height+(axis?j*w+x:y*w+j);
    assert.equal(store.at(i),ref.readInt16LE(2*((d-z-1)*span+j)));
    assert.equal(mask.at(i),rawMask[i])
   }
  }
 }
 if(resident>max){max=resident;largest=h.id}
 total+=resident;
 console.log(h.id,'packed buffers',resident,'original',n*(1+2*h.images.length))
}
assert.deepEqual(new Set(fs.readdirSync('docs/series').filter(f=>f.endsWith('.bin'))),files);
assert(max<200000000);
console.log('PASS original SHA-256, packed MPR reference planes, largest buffers',largest,max,'total',total)
