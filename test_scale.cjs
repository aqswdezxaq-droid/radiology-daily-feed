const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),crypto=require('node:crypto'),os=require('node:os'),path=require('node:path');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'alfirus-test-'));
const ctx={setTimeout,Date,Intl,TextDecoder,crypto:crypto.webcrypto,console,assert,localStorage:{getItem(){},setItem(){}},navigator:{},document:{getElementById(){}},performance};
function run(s){return vm.runInNewContext(s,ctx)}
for(const f of ['catalog','adaptive','study','app'])run(fs.readFileSync('docs/'+f+'.js','utf8').replace(/start\(\);\s*$/,''));
const base=require('./mobile/cases.json'), bundled=require('./docs/cases.json');
ctx.base=base;ctx.bundled=bundled;
let reads=0,bytes=0,broken=false;
ctx.fetch=async url=>{
 const name=path.basename(url);
 const b=fs.readFileSync(path.join(dir,name));reads++;bytes+=b.length;
 return {ok:true,json:async()=>JSON.parse(b),arrayBuffer:async()=>broken?Buffer.from('bad'):b}
};
function build(n){
 const input=Array.from({length:n},(_,i)=>{
 const f=base[i%base.length],id=i.toString(16).padStart(20,'0');
 return JSON.parse(JSON.stringify(f).replaceAll(f.id,id))
 });
 const data=JSON.stringify(input);
 fs.writeFileSync(path.join(dir,'source'),data);
 require('node:child_process').execFileSync('python3',['-B','-c',"import catalog,sys; p=catalog.Path(sys.argv[1]);catalog.build(catalog.json.loads((p/'source').read_text()),p)",dir]);
 return Buffer.byteLength(data)
}
async function test(){
 run(`indexCases(bundled.map(local));
 const event=(id,level=0,result=1,assisted=false)=>({id,mode:'adaptive',level,result,assisted});
 const wins=[0,1,2,3].map(id=>event(id));
 assert.equal(levelState(wins).level,1);
 assert.equal(levelState(wins.map(()=>event(0))).level,0);
 assert.equal(levelState([...wins,event(3,0,1,true)]).level,0);
 assert.equal(levelState([...wins,event(4,1,-1),event(5,1,-1)]).level,0);
 assert.equal(levelState([...wins,event(4,1,1)]).level,1);
 assert.equal(levelState(wins.map(x=>event(x.id,2))).level,3);
 assert.equal(levelState(wins.map(x=>event(x.id,3))).level,3);
 assert.equal(levelState([{...event(0),mode:'daily'}]).n,0);
 assert(adaptiveWeights([1,2,3].map(id=>({...event(id,0,-1),region:'CNS'}))).get('CNS')>1);
 const dailyId=dailyRecord().id;
 assert(!deck('adaptive').some(f=>f.id===dailyId));
 const manifest=JSON.parse(inputManifest);
 const decoded=inputRows.map(r=>unpack(r,manifest.templates));
 for(const [i,f] of decoded.entries())for(const k of ['id','history','diagnosis','synonyms','teaching','credit','images','overlay','target','focus','region','mode','origin','license','extra','soft'])assert.equal(JSON.stringify(f[k]||(k==='soft'?[]:null)),JSON.stringify(base[i][k]||(k==='soft'?[]:null)),k);
 `);
 const size=build(10000),start=performance.now();
 await run('syncCatalog()');
 const elapsed=Math.round(performance.now()-start);
 run(`assert.equal(cases.length,bundled.length+10000);assert.equal(dailyRecord().id,dailyId)`);
 console.log('10k rows: original bytes',size,'compact bytes',bytes,'initial local decode ms',elapsed);
 const t=performance.now();
 run("for(let i=0;i<100;i++){const f=pickCase(deck('adaptive'),'adaptive');assert(f.id!==dailyId);lastId=f.id}");
 console.log('mean deck + draw ms',((performance.now()-t)/100).toFixed(2));
 reads=bytes=0;assert.equal(await run('syncCatalog()'),false);assert.equal(reads,1);
 console.log('unchanged bytes',bytes);
 build(10001);broken=true;await assert.rejects(run('syncCatalog()'));run('assert.equal(cases.length,bundled.length+10000)');
 broken=false;reads=bytes=0;await run('syncCatalog()');assert.equal(reads,2);run('assert.equal(cases.length,bundled.length+10001)');
 console.log('incremental bytes',bytes,'PASS');
}
ctx.inputManifest=fs.readFileSync('mobile/catalog/index.json','utf8');
ctx.inputRows=JSON.parse(ctx.inputManifest).pages.flatMap(p=>JSON.parse(fs.readFileSync('mobile/catalog/'+p)));
test().finally(()=>fs.rmSync(dir,{recursive:true,force:true}));
