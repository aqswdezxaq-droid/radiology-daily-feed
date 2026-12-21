"""Public metadata discovery and publication of reviewed, rights-cleared cases."""
import time,os,json,urllib.parse,urllib.request,hashlib,base64,re
from pathlib import Path
from datetime import datetime,timezone
def utc():return datetime.now(timezone.utc).isoformat()
requests=0
last=0
def fetch(url):
 global requests,last
 if not url.startswith("https://"):raise ValueError("HTTPS required")
 for attempt in range(3):
  if requests>=min(100,int(os.getenv("REQUEST_LIMIT","25"))):raise ValueError("Request budget reached")
  time.sleep(max(0,last+max(1,int(os.getenv("INTERVAL","2")))-time.monotonic()))
  requests+=1
  last=time.monotonic()
  try:
   with urllib.request.urlopen(url,timeout=18) as res:
    if not res.url.startswith('https://'): raise ValueError("Unsafe redirect")
    data=res.read(3000001)
    if len(data)>3000000:raise ValueError("Response too large")
    return data
  except OSError as e:
   if attempt==2 or getattr(e,'code',500)<500 and getattr(e,'code',500)!=429:raise
   time.sleep(min(60,int(getattr(e,'headers',None).get('Retry-After','5')) if getattr(e,'code',500)==429 else 2**attempt))
def classify(title):
 def terms(table):return [key for key,regex in table.items() if re.search(regex,title,re.I)]
 return dict(modality=terms({'CT':r'\bCT\b|computed tomography','MR':r'\bMRI?\b|magnetic resonance','US':'ultrasound|sonograph','XR':'radiograph|x-ray'}),region=terms({'CNS':'brain|cranial|cerebr','Thorax':'thorax|lung|chest|pulmon','Abdomen':'abdom|renal|hepatic|bowel','MSK':'bone|fracture'}),pathology=terms({'trauma':'fracture|trauma','vascular':'embol|aneurysm','oncology':'cancer|tumour|tumor'}),difficulty='unrated',risk=terms({'review warning':'retraction|withdrawn|correction'}))
def reviewed(folder,seen):
 f=json.loads((folder/'case.json').read_text())
 if not all(f.get(k) for k in ('reviewer','credit','region','origin','mode','digest')):raise ValueError("Incomplete review")
 if not all(f.get(k) is True for k in ('blind','rightsChecked','clinicalChecked','privacyChecked')):raise ValueError("Missing clearance")
 if not re.fullmatch(r'https://creativecommons.org/(licenses/by(-sa)?/[234]\.0|publicdomain/zero/1\.0)/',f['license']):raise ValueError("License not allowed")
 if not f['origin'].startswith(('https://commons.wikimedia.org/wiki/File','https://pmc.ncbi.nlm.nih.gov/articles/')):raise ValueError("Source not supported")
 for field in ('history','diagnosis','teaching','extra'):
  if len(f[field])!=2 or not all(f[field]):raise ValueError(field)
 if not isinstance(f['synonyms'],list) or f['mode'] not in ('CT','MR','US','RTG'):raise ValueError("Invalid terms or modality")
 if any(t.casefold() in h.casefold() for t in f['diagnosis'] for h in f['history']):raise ValueError("Answer in question")
 if not fetch(f['origin']):raise ValueError("Unavailable source")
 frames=[f['digest']]+f.get('frames',[])
 if len(frames)>20 or len(set(frames))!=len(frames):raise ValueError("Invalid stack")
 assets={}
 for sha in frames:
  if not re.fullmatch('[a-f0-9]{64}',sha) or sha in seen:raise ValueError("Duplicate or invalid digest")
  path=folder/sha
  if path.exists():data=path.read_bytes()
  else:
   link=f.get('downloads',{}).get(sha,'')
   if urllib.parse.urlsplit(link).hostname not in {'upload.wikimedia.org','thumb.wikimedia.org','cdn.ncbi.nlm.nih.gov'}:raise ValueError("Untrusted image source")
   data=fetch(link)
  if len(data)>3000000 or hashlib.sha256(data).hexdigest()!=sha or not data.startswith((b'\x89PNG',b'\xff\xd8')):raise ValueError("Image integrity")
  assets[sha]=base64.b64encode(data).decode()
 f.pop('downloads',None)
 f['file']=f['digest']
 return dict(film=f,assets=assets)
def run():
 p=Path('feed.json')
 previous=json.loads(p.read_text()) if p.exists() else {}
 queue={x['id']:x for x in previous.get('queue',[])}
 log=[];sources=[]
 packs=[];seen=set()
 for folder in sorted(Path('reviewed').glob('*/case.json')):
  try:
   pack=reviewed(folder.parent,seen)
   if sum(len(s) for x in packs+[pack] for s in x['assets'].values())>20000000:raise ValueError("Feed size limit")
   packs.append(pack);seen.update(pack['assets'])
  except Exception as e:log.append(folder.parent.name+' '+str(e))
 for category,query in [('cases','TITLE_ABS:"case report" AND (TITLE:CT OR TITLE:MRI OR TITLE:ultrasound OR TITLE:radiograph)'),('atlas','TITLE:anatomy AND (TITLE:atlas OR TITLE:dataset)'),('guidelines','TITLE:radiology AND (TITLE:guidelines OR TITLE:reporting)')]:
  try:
   url='https://www.ebi.ac.uk/europepmc/webservices/rest/search?'+urllib.parse.urlencode(dict(query=query+' AND OPEN_ACCESS:y AND HAS_FT:y sort_date:y',format='json',resultType='core',pageSize=12))
   results=json.loads(fetch(url))['resultList']['result']
   for row in results:
    key=row.get('doi') or row.get('pmcid')
    title=row.get('title','')
    if not key or not title or any(x['title'].casefold()==title.casefold() for x in queue.values()):continue
    queue[key]=dict(id=key,title=title,category=category,found=utc(),url='https://europepmc.org/article/'+row['source']+'/'+row['id'],license=row.get('license','unknown'),author=row.get('authorString','')[:300],**classify(title))
   sources.append(category)
  except Exception as e:log.append(category+' '+str(e))
 if not sources and not packs:packs=previous.get('packs',[])
 result=dict(queue=sorted(queue.values(),key=lambda x:x['found'],reverse=True)[:500],packs=packs,requests=requests,success=utc() if sources else previous.get('success',''),log=log,sources=sources)
 Path('pending.json').write_text(json.dumps(result,ensure_ascii=False));os.replace('pending.json',p)
 print(len(queue),'quarantined',len(packs),'cleared',log)
if __name__=='__main__':run()
