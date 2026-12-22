"""Check every pin against its actual segmentation pixel and each reference plane against volume geometry."""
import json, gzip
from pathlib import Path
import numpy as np
from PIL import Image
D=Path('docs')
atlas=json.loads((D/'atlas.json').read_bytes())
series=json.loads((D/'series.json').read_bytes())
count=0
for a in atlas:
    i=a['i']
    assert len(a['pins'])==len(a['slices']) and a['slices']==sorted(set(a['slices']))
    for z,pins in zip(a['slices'],a['pins']):
        mask=np.asarray(Image.open(D/'media'/f'a{i}-{z}.png'))
        assert {k for k,*_ in pins}==set(np.unique(mask))-{0}
        for k,x,y,area in pins:
            assert mask[y,x]==k and k in a['ids'] and area>0
            count+=1
    for k in a['ids'][1:]:
        assert k in [p[0] for p in a['pins'][a['slices'].index(a['peaks'][k])]]
    h=next((v for v in series if v['id']=='atlas'+str(i)),None)
    if h:
        f=h['images'][0]
        parts=f['chunks'] if isinstance(f,dict) else [f]
        vol=np.frombuffer(b''.join(gzip.decompress((D/'series'/(c[0]+'.bin')).read_bytes()) for c in parts),dtype='<i2').reshape(a['shape'][::-1])
    for axis in (0,1):
        ref=np.fromfile(D/'locator'/f'{i}-{axis}.bin',dtype='<i2').reshape(a['shape'][2],a['shape'][axis])
        assert np.ptp(ref.astype('i4'))>0
        if h:
            x,y=a['reference']
            assert np.array_equal(ref,vol[::-1,:,x] if axis else vol[::-1,y,:])
print('Verified',count,'anchors and',len(atlas)*2,'reference planes')
for a in atlas:
    if not a.get('lossless'):continue
    i=a['i']
    h=next(v for v in series if v['id']=='atlas'+str(i))
    labels=np.frombuffer(gzip.decompress((D/'series'/(h['mask'][0]+'.bin')).read_bytes()),dtype='u1').reshape(a['shape'][::-1])
    assert a['slices']==list(range(len(labels)))
    for z,plane in enumerate(labels):
        assert np.array_equal(plane,np.asarray(Image.open(D/'media'/f'a{i}-{z}.png')))
        for win in ('ct','bone'):
            with Image.open(D/'media'/f'a{i}-{z}-{win}.png') as im:
                assert im.size==tuple(a['shape'][:2]) and im.mode=='L'
                im.verify()
    print('Verified full masks and windows',i,len(labels))
def mask_for(i):
    h=next(v for v in series if v['id']=='atlas'+str(i))
    return np.frombuffer(gzip.decompress((D/'series'/(h['mask'][0]+'.bin')).read_bytes()),dtype='u1').reshape(h['shape'][::-1])
cerebellum=mask_for(19)
assert np.all(np.isin(mask_for(17)[32:176,192:480,112:400][cerebellum>0],[38,39,40,41,71,72,73]))
for i in [20,21]:
    z=mask_for(i)
    assert np.unique(z).tolist()==list(range(9))
    assert np.all(np.diff([np.where(z==k)[0].mean() for k in range(1,9)])<0)
print('Verified cerebellar containment and C1–T1 order')
