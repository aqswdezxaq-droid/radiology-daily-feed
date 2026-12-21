"""Incremental, source-labelled MSD challenges. Never reads the personal library."""
import hashlib, json, os, re, tarfile, time, urllib.request, zlib, gzip
from pathlib import Path
import numpy as np
import nibabel as nib

tasks=json.loads(Path('tasks.json').read_text())
requests=0
def check(ok, reason):
    if not ok: raise ValueError(reason)
def sha(b): return hashlib.sha256(b).hexdigest()
def read(task, start, n):
    global requests
    url='https://msd-for-monai.s3-us-west-2.amazonaws.com/Task'+task+'.tar'
    span=f'{start}-{start+n-1}' if start>=0 else f'-{n}'
    for attempt in range(3):
        check(requests < min(100,int(os.getenv('MSD_LIMIT','40'))),'MSD request budget')
        requests+=1
        time.sleep(1+attempt*3)
        try:
            with urllib.request.urlopen(urllib.request.Request(url,headers={'Range':'bytes='+span}),timeout=60) as r:
                check(r.status==206 and r.url==url,'range response')
                limits=r.headers['Content-Range']
                size=int(limits.split('/')[-1])
                first=start if start>=0 else size-n
                check(limits==f'bytes {first}-{first+n-1}/{size}','range mismatch')
                b=r.read(n+1)
                check(len(b)==n,'truncated')
                return b
        except Exception:
            if attempt==2: raise

def members(b,task):
    for m in re.finditer(rb'Task'+task.encode()+rb'/(?:imagesTr|labelsTr)/\w+\.nii\.gz\x00',b):
        i=m.start()
        try: t=tarfile.TarInfo.frombuf(b[i:i+512],'utf-8','strict')
        except tarfile.HeaderError: continue
        if t.isfile(): yield t.name.split('/')[-2:],i+512,t.size

class Rejected(ValueError):
    def __init__(self,reason,offset):
        super().__init__(reason)
        self.offset=offset

def candidate(task,pos):
    head=read(task,0,131072)
    # Check the on-server dataset manifest, including label definitions and licence.
    i=head.index(('Task'+task+'/dataset.json\x00').encode())
    t=tarfile.TarInfo.frombuf(head[i:i+512],'utf-8','strict')
    manifest=head[i+512:i+512+t.size]
    check(sha(manifest)==tasks[task]['manifest'],'manifest changed')
    info=json.loads(manifest)
    check(info['licence']=='CC-BY-SA 4.0','licence')
    for _ in range(10):
        (kind,name),offset,n=next(members(read(task,pos,8192),task))
        first=pos+offset
        pos=first+((n+511)//512)*512
        if kind=='labelsTr': return None,None
        if kind=='imagesTr' and 4096<n<=100000000: break
    else: return pos,None
    check(any(r['image']=='./imagesTr/'+name and r['label']=='./labelsTr/'+name for r in info['training']),'pair')
    tail=read(task,-1,24000000)
    for (kind,k),start,size in members(tail,task):
        if kind=='labelsTr' and k==name:
            mask=tail[start:start+size]
            check(len(mask)==size,'mask length')
            break
    else: raise Rejected('missing mask',pos)
    raw=b''.join(read(task,first+j,min(n-j,12000000)) for j in range(0,n,12000000))
    try:
        return pos,(*pack(task,name[:-7],first,raw,mask), raw)
    except ValueError as exc:
        raise Rejected(str(exc),pos) from exc

def pack(task,key,start,raw,mask):
    brain=task.startswith('01')
    check(raw.startswith(b'\x1f\x8b\x08\x00'),'gzip')
    a,b=[nib.Nifti1Image.from_bytes(gzip.decompress(x)) for x in (raw,mask)]
    check(a.shape[:3]==b.shape and np.allclose(a.affine,b.affine,atol=.0001),'registration')
    check(a.header.get_data_dtype()=='float32' and a.dataobj.slope==1 and a.dataobj.inter==0 and a.dataobj.offset==352,'encoding')
    check(a.shape[3:]==((4,) if brain else ()) and np.prod(b.shape)<=90000000 and max(b.shape)<=1024,'dimensions')
    check(nib.aff2axcodes(a.affine)[1:]==('A','S') and np.allclose(np.abs(a.affine[:3,:3]),np.diag(a.header.get_zooms()[:3]),atol=.0001),'orientation')
    seg=np.asarray(nib.as_closest_canonical(b).dataobj).transpose(2,1,0)[:,::-1,::-1]
    check(set(np.unique(seg))<=set(range(4 if brain else 3 if task.startswith('07') else 2)),'mask labels')
    if task.startswith('07'):seg=seg==2
    seg=seg.astype('u1')
    labels=np.unique(seg).tolist()
    check(labels==([0,1,2,3] if brain else [0,1]),'missing target')
    peaks=[int((seg>0).sum((1,2)).argmax())]+[int((seg==i).sum((1,2)).argmax()) for i in labels[1:]]
    pixels=np.asarray(a.dataobj)
    check(np.isfinite(pixels).all() and pixels.max()<32767 and pixels.min()>-32768 and np.ptp(pixels)>0,'pixel range')
    windows=[]
    if brain:
        for i in range(4):
            top=float(np.percentile(pixels[...,i],99.8))
            check(top>0,'contrast')
            windows.append([top/2,top])
    else: windows=[[-350,1500] if task.startswith('06') else [50,400]]
    z=zlib.compressobj(3,wbits=-15)
    block=z.compress(seg.tobytes())+z.flush()
    h=dict(shape=a.shape[:3],spacing=list(map(float,a.header.get_zooms()[:3])),peaks=peaks,labels=labels,source=key,windows=windows,sha=[sha(raw),sha(mask)],series=['FLAIR','T1','T1 + Gd','T2'] if brain else ['CT'],sizes=[len(block),len(raw)],flip=bool(a.affine[0,0]>0))
    prefix=json.dumps(h).encode().ljust(4096)+block
    file='r'+sha(raw)[:12]+'.vol'
    f=dict(tasks[task]['film'],file=file,digest=sha(prefix+raw),credit='Antonelli et al. · MSD · '+key+' · CC BY-SA 4.0')
    return dict(task=task,start=start,size=len(raw),film=f,meta=sha(prefix)),prefix

def run():
    path=Path('studies.json')
    state=json.loads(path.read_text()) if path.exists() else dict(cursor={k:v['cursor'] for k,v in tasks.items()},turn=0,studies=[],quarantine=[])
    folder=Path('masks')
    folder.mkdir(exist_ok=True)
    order=sorted(tasks)
    for _ in range(len(order)):
        task=order[state['turn']%len(order)]
        state['turn']+=1
        pos=state['cursor'][task]
        if pos is None: continue
        try:
            end,result=candidate(task,pos)
            if result:
                item,prefix,raw=result
                name=item['film']['file']
                if not any(r['film']['file']==name for r in state['studies']):
                    from mobile import publish
                    publish(item,prefix,raw)
                    (folder/(name+'.meta')).write_bytes(prefix)
                    state['studies'].append(item)
                    print('Accepted',item['film']['credit'],flush=True)
            state['quarantine']=[q for q in state['quarantine'] if q['task']!=task or q['pos']!=pos]
            state['cursor'][task]=end
            if result: break
        except Exception as e:
            print(task,pos,type(e).__name__,str(e),flush=True)
            if isinstance(e,Rejected): state['cursor'][task]=e.offset
            state['quarantine'].append(dict(task=task,pos=pos,error=type(e).__name__+' '+str(e)[:100]))
            state['quarantine']=state['quarantine'][-100:]
            if requests>=35:break
    state['requests']=requests
    state['checked']=time.strftime('%Y-%m-%dT%H:%M:%SZ',time.gmtime())
    Path('next.json').write_text(json.dumps(state,ensure_ascii=False,indent=2))
    os.replace('next.json',path)
if __name__=='__main__': run()
