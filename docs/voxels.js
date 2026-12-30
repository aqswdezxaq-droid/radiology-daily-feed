'use strict';
// Independently decodable lossless 16-bit slabs. Median edge prediction
// followed by byte rANS with 12 local gradient contexts, 12-bit precision.
function decodeSlab(bytes,w,count){
 const data=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 if(data.getUint32(0)!==0x56584c31||data.getUint32(4)!==count||data.getUint32(8)!==w)throw Error('VXL1');
 const table=new Uint8Array(12*4096),freq=new Uint16Array(3072),start=new Uint16Array(3072);
 let pos=12;
 for(let c=0;c<12;c++){
  let sum=0;
  for(let j=0;j<256;j++){
   const k=c*256+j;
   const f=data.getUint16(pos);pos+=2;
   start[k]=sum;freq[k]=f;
   table.fill(j,c*4096+sum,c*4096+sum+f);sum+=f
  }
  if(sum!==4096)throw Error('VXL table')
 }
 let state=data.getUint32(pos);pos+=4;
 const out=new Int16Array(count);
 for(let i=0;i<count;i++){
  const a=i?out[i-1]:0,b=i>=w?out[i-w]:0,d=i>w?out[i-w-1]:0;
  const c=Math.min(11,31-Math.clz32(1+Math.abs(a-d)+Math.abs(b-d)));
  const slot=state&4095,s=table[(c<<12)+slot],key=(c<<8)+s;
  state=freq[key]*(state>>>12)+slot-start[key];
  while(state<8388608){
   if(pos>=bytes.length)throw Error('VXL data');
   state=state*256+bytes[pos++]
  }
  if(s===255){out[i]=data.getInt16(pos);pos+=2}
  else{
   const prediction=Math.max(Math.min(a,b),Math.min(Math.max(a,b),a+b-d));
   out[i]=prediction+((s>>>1)^-(s&1))
  }
 }
 if(pos!==bytes.length||state!==8388608)throw Error('VXL end');
 return out
}
if(typeof module!=='undefined')module.exports={decodeSlab};

// A small directory per 128 samples allows random access from any plane.
// Store the minimum and only the bits needed for offsets in each block.
// Uniform regions (especially mask backgrounds) consume no payload.
class VoxelStore{
 constructor(length){
  this.length=length;
  this.pages=[];
  this.written=0;
  this.pending=null;
  this.byteLength=0
 }
 append(input){
  if(this.written+input.length>this.length)throw Error('Volume overflow');
  let i=0;
  while(i<input.length){
   const offset=this.written&1048575;
   if(!offset)this.pending=new Int16Array(Math.min(1048576,this.length-this.written));
   const n=Math.min(input.length-i,this.pending.length-offset);
   this.pending.set(input.subarray(i,i+n),offset);
   i+=n;this.written+=n;
   if(offset+n===this.pending.length){this.pack(this.pending);this.pending=null}
  }
 }
 pack(samples){
  const blocks=Math.ceil(samples.length/128);
  const base=new Int16Array(blocks),width=new Uint8Array(blocks),start=new Uint32Array(blocks);
  let length=0;
  for(let b=0;b<blocks;b++){
   let lo=32767,hi=-32768;
   const end=Math.min(samples.length,(b+1)*128);
   for(let j=b*128;j<end;j++){lo=Math.min(lo,samples[j]);hi=Math.max(hi,samples[j])}
   base[b]=lo;start[b]=length;width[b]=32-Math.clz32(hi-lo);
   length+=16*width[b]
  }
  const bytes=new Uint8Array(length+2);
  for(let b=0;b<blocks;b++){
   const bits=width[b];if(!bits)continue;
   const end=Math.min(samples.length,(b+1)*128);
   for(let j=b*128;j<end;j++){
    const bit=(j&127)*bits,k=start[b]+(bit>>>3),v=(samples[j]-base[b])<<(bit&7);
    bytes[k]|=v;bytes[k+1]|=v>>>8;bytes[k+2]|=v>>>16
   }
  }
  this.byteLength+=bytes.length+blocks*7;
  this.pages.push({base,width,start,bytes})
 }
 at(i){
  const page=this.pages[i>>>20],b=(i>>>7)&8191,bits=page.width[b];
  if(!bits)return page.base[b];
  const bit=(i&127)*bits,k=page.start[b]+(bit>>>3),bytes=page.bytes;
  const word=bytes[k]|(bytes[k+1]<<8)|(bytes[k+2]<<16);
  return page.base[b]+((word>>>(bit&7))&((1<<bits)-1))
 }
}
if(typeof module!=='undefined')module.exports.VoxelStore=VoxelStore;
