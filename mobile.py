"""Generate compact axial teaching plates only from verified MSD pairs."""
from pathlib import Path
import numpy as np
from PIL import Image
import json, zlib, hashlib, gzip, nibabel as nib

def render(raw,window):
    c,w=window
    return Image.fromarray(np.clip((raw.astype('f')-c)*255/w+128,0,255).astype('u1'))

def export(film,h,mask,frames,dest):
    dest.mkdir(exist_ok=True,parents=True)
    name=film['digest'][:20]
    center=h['peaks'][0]
    assert mask[center].any()
    target=name+'-target.png'
    Image.fromarray((mask[center]>0).astype('u1')*255).save(dest/target)
    files=[]
    soft=[]
    for i,vol in enumerate(frames):
        for j in ([-2,-1,0,1,2] if len(h['series'])==1 else [0]):
            z=center+j
            if z<0 or z>=len(mask):continue
            img=render(vol[z],h['windows'][i])
            fn=name+'-'+str(len(files))+'.jpg'
            img.save(dest/fn,quality=91)
            if h['source'].startswith('lung_'):
                softname=name+'-s'+str(len(files))+'.jpg'
                render(vol[z],[50,400]).save(dest/softname,quality=91)
                soft.append(softname)
            files.append([fn,h['series'][i]+' · '+str(z+1)])
            if j==0 and i==0:
                selected=len(files)-1
                layer=img.convert('RGB')
                layer.paste((50,235,195),mask=Image.fromarray((mask[z]>0).astype('u1')*105))
                layer.save(dest/(name+'-m.jpg'),quality=92)
    return dict(film,target=target,soft=soft,id=name,images=files,focus=selected,overlay=name+'-m.jpg')

def from_pair(item,prefix,raw,dest):
    f=item['film']
    assert hashlib.sha256(prefix+raw).hexdigest()==f['digest']
    h=json.loads(prefix[:4096])
    seg=np.frombuffer(zlib.decompress(prefix[4096:],-15),dtype='u1').reshape(h['shape'][::-1])
    v=np.asarray(nib.as_closest_canonical(nib.Nifti1Image.from_bytes(gzip.decompress(raw))).dataobj)
    def frames():
        for i in range(len(h['series'])):
            yield (v if v.ndim==3 else v[...,i]).transpose(2,1,0)[:,::-1,::-1]
    return export(f,h,seg,frames(),dest)

def publish(item,prefix,raw):
    dest=Path('mobile')
    path=dest/'cases.json'
    cases=json.loads(path.read_text()) if path.exists() else []
    if any(x['digest']==item['film']['digest'] for x in cases):return
    entry=from_pair(item,prefix,raw,dest)
    cases.append(entry)
    path.write_text(json.dumps(cases,ensure_ascii=False))
