"""GRAZPEDWRI-DX v2. Use only author-deidentified initial AP exams with concordant fracture labels."""
import csv, hashlib, io, json, struct, time, urllib.request, zipfile, zlib
from functools import lru_cache
import numpy as np
from PIL import Image, ImageDraw

PARTS=[(34268828,4046496654,'964fae38f2f2b6657463922838ddec0e'),
       (34268849,4122307169,'4c0e859f24166584bbb34800040d9b71'),
       (34268864,3851047067,'9c61c1acc2930d414d1e8141e265b01e'),
       (34268891,4207646096,'d35abc668fcec0b5805048760fe448de')]
requests=0
def check(ok):
    if not ok: raise ValueError('GRAZ source or annotation mismatch')
def sha(data): return hashlib.sha256(data).hexdigest()

def fetch(url,limit,span=None):
    global requests
    headers={}
    if span:
        start,size=span
        headers['Range']=f'bytes={start}-{start+limit-1}'
    for attempt in range(3):
        requests+=1
        check(requests<=28)
        try:
            with urllib.request.urlopen(urllib.request.Request(url,headers=headers),timeout=35) as res:
                check(res.url.startswith('https://'))
                if span: check(res.status==206 and res.headers['Content-Range']==f'bytes {start}-{start+limit-1}/{size}')
                data=res.read(limit+1)
                check(len(data)==limit if span else len(data)<=limit)
                return data
        except (OSError,TimeoutError):
            if attempt==2: raise
            time.sleep(2**(attempt+1))

def get(fid,n,span=None):
    return fetch('https://api.figshare.com/v2/file/download/'+str(fid),n,span)

@lru_cache(maxsize=1)
def metadata():
    meta=json.loads(fetch('https://api.figshare.com/v2/articles/14825193',100000))
    check(meta['doi']=='10.6084/m9.figshare.14825193.v2')
    check([(f['id'],f['size'],f['computed_md5']) for f in meta['files'][2:]]==PARTS)
    rows=get(35026432,1900000)
    annotations=get(34268819,27000000)
    check(sha(rows)=='55a53cbe9673e5f29ef0f2f6074ae791f1c27a3b48efadcd0b771225ff6379e8')
    check(sha(annotations)=='eac47bc5dfc01c1487289df53fc6bbfbfefd2e4a3bbcdeaa1b2dd73fe202919a')
    return select(rows,annotations)

def select(rows,annotations):
    results=[]; seen=set()
    with zipfile.ZipFile(io.BytesIO(annotations)) as z:
        for r in csv.DictReader(io.StringIO(rows.decode('utf-8-sig'))):
            if r['patient_id'] in seen or r['projection']!='1' or r['initial_exam']!='1' or r['fracture_visible']!='1': continue
            if any(r[k] for k in ('cast','metal','diagnosis_uncertain','osteopenia')):continue
            key=r['filestem']
            a=json.loads(z.read('supervisely/wrist/ann/'+key+'.json'))
            tags=[s for s in a['tags'] if isinstance(s,str)]
            if 'initial_exam' not in tags or 'projection_ap' not in tags or 'diagnosis_uncertain' in tags: continue
            kinds={x['classTitle'] for x in a['objects']}
            if 'fracture' not in kinds or kinds-{'fracture','text','axis'}:continue
            results.append((key,a))
            seen.add(r['patient_id'])
    return results

@lru_cache(maxsize=4)
def directory(part):
    fid,size,_=PARTS[part]
    n=1000000
    with zipfile.ZipFile(io.BytesIO(get(fid,n,(size-n,size)))) as z:
        return {entry.filename:(size-n+entry.header_offset,entry) for entry in z.infolist()}

def png(name):
    for part,(fid,size,_) in enumerate(PARTS):
        entry=directory(part).get(name)
        if not entry:continue
        pos,i=entry
        check(i.compress_type==0 and 0<i.file_size==i.compress_size<10000000 and pos>=0)
        data=get(fid,min(size-pos,i.file_size+4096),(pos,size))
        a,b=struct.unpack_from('<HH',data,26)
        check(data[:4]==b'PK\x03\x04' and data[30:30+a].decode()==name)
        raw=data[30+a+b:30+a+b+i.file_size]
        check(len(raw)==i.file_size and zlib.crc32(raw)==i.CRC and raw.startswith(b'\x89PNG'))
        return raw
    raise ValueError('Missing source image')

def export(pos,folder):
    rows=metadata()
    if pos>=len(rows):return None
    key,ann=rows[pos]
    raw=png(key+'.png')
    image=Image.open(io.BytesIO(raw))
    w,h=image.size
    check((w,h)==(ann['size']['width'],ann['size']['height']) and w*h<12000000 and len(image.getbands())==1)
    arr=np.array(image,dtype=np.float32)
    lo,hi=np.percentile(arr,[.1,99.9])
    check(hi>lo)
    im=Image.fromarray(np.clip((arr-lo)*255/(hi-lo),0,255).astype('uint8'))
    rects=[]
    for o in ann['objects']:
        if o['classTitle']=='axis':continue
        (x,y),(u,v)=o['points']['exterior']
        check(0<=x<u<=w and 0<=y<v<=h)
        if o['classTitle']=='text': ImageDraw.Draw(im).rectangle((x-2,y-2,u+2,v+2),fill=0)
        else:rects.append((x,y,u,v))
    check(rects)
    layer=im.convert('RGB');mask=Image.new('L',im.size)
    for rect in rects:
        ImageDraw.Draw(layer).rectangle(rect,outline=(45,235,195),width=max(2,w//200))
        ImageDraw.Draw(mask).rectangle(rect,fill=255)
    digest=sha(raw);uid=digest[:20]
    im.save(folder/(uid+'-0.jpg'),quality=92)
    layer.save(folder/(uid+'-m.jpg'),quality=90)
    mask.save(folder/(uid+'-target.png'))
    return dict(id=uid,digest=digest,mode='RTG',region='MSK',blind=True,focus=0,images=[[uid+'-0.jpg','RTG · AP']],
        overlay=uid+'-m.jpg',target=uid+'-target.png',box=True,soft=[],
        history=['Wrist trauma. Inspect the frontal view.','Úraz zápěstí. Prohlédni předozadní snímek.'],
        diagnosis=['Wrist fracture','Zlomenina v oblasti zápěstí'],
        synonyms=['fraktura','zlomenina','fraktura zápěstí','zlomenina zápěstí','fracture','fraktura v oblasti zápěstí'],
        teaching=['The rectangles mark fracture regions annotated by the source radiologists.','Rámečky označují oblasti zlomeniny podle radiologů zdrojové studie.'],
        extra=['Single view. The rectangles are not precise contours.','Jedna projekce. Rámečky nevymezují přesnou linii zlomeniny ani její klasifikaci.'],
        credit='Nagy et al. · GRAZPEDWRI-DX v2 · PNG SHA-256 '+uid+' · CC BY 4.0 · převod do JPEG, zakrytí označeného textu a rámečky',
        origin='https://doi.org/10.6084/m9.figshare.14825193.v2',license='https://creativecommons.org/licenses/by/4.0/')
