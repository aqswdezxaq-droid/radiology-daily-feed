"""Public educational feed only. No account data, paid compute or model services."""
import json, tempfile, time
from datetime import datetime, timezone
from pathlib import Path
from zoneinfo import ZoneInfo
from collections import Counter
import discover as msd
import mobile, wrist, catalog

GOAL, DAILY, PER_SOURCE = 1000, 6, 2
XR = 'GRAZPEDWRI-DX'
BASE = Path('docs/cases.json')
MOBILE = Path('mobile')
STATE = Path('studies.json')
def load(p): return json.loads(p.read_bytes())
def write(p,x):
    tmp=p.with_suffix('.next')
    tmp.write_bytes(catalog.encode(x))
    tmp.replace(p)

def remaining(total,today):
    return max(0,min(GOAL-total,DAILY-sum(today.values())))

def batch_day(state,date):
    if state.get('batch',{}).get('date')!=date:
        state['batch']={'date':date,'sources':{}}
    return Counter(state['batch']['sources'])

def validate(record,folder):
    from PIL import Image
    imgs=record['images']
    center=folder/imgs[record['focus']][0]
    with Image.open(center) as im:
        im.load()
        size=im.size
        low,high=im.convert('L').getextrema()
        msd.check(high-low>=20,'insufficient contrast')
    for file in [f[0] for f in imgs]+record.get('soft',[])+[record['overlay'],record['target']]:
        with Image.open(folder/file) as im:
            msd.check(im.size==size,'alignment')
            im.load()
            if file==record['target']:
                msd.check(im.mode=='L' and im.getextrema()==(0,255),'invalid target')
    return msd.sha(center.read_bytes())

def run():
    state=load(STATE)
    bundled=load(BASE)
    rows=load(MOBILE/'cases.json')
    existing=bundled+rows
    ids={f['id'] for f in existing}
    msd.check(len(ids)==len(existing),'duplicate ID in existing collection')
    credits={f['credit'] for f in existing}
    hashes={msd.sha((folder/f['images'][f['focus']][0]).read_bytes())
            for folder,items in [(Path('docs/media'),bundled),(MOBILE,rows)] for f in items}
    now=datetime.now(ZoneInfo('Europe/Prague'))
    counts=batch_day(state,now.date().isoformat())
    cursor=state['cursor']
    cursor.setdefault(XR,0)
    for task,entry in msd.tasks.items():cursor.setdefault(task,entry['cursor'])
    sources=[XR]+sorted(msd.tasks)
    start=state.get('rotation',0)%len(sources)
    order=sources[start:]+sources[:start]
    state['rotation']=start+1
    errors=state['quarantine']
    blocked=set()
    deadline=time.monotonic()+680
    for _ in range(4):
        for task in sorted(order,key=lambda t:counts[t]):
            if not remaining(len(ids),counts) or time.monotonic()>deadline:break
            pos=cursor[task]
            if task in blocked or pos is None or counts[task]>=PER_SOURCE:continue
            if task!=XR and msd.requests>=88:continue
            try:
                with tempfile.TemporaryDirectory() as tmp:
                    folder=Path(tmp)
                    if task==XR:
                        entry=wrist.export(pos,folder)
                        end=pos+1 if entry else None
                    else:
                        end,result=msd.candidate(task,pos)
                        if not result:
                            cursor[task]=end
                            continue
                        item,prefix,raw=result
                        entry=mobile.from_pair(item,prefix,raw,folder)
                    if not entry:
                        cursor[task]=end
                        continue
                    digest=validate(entry,folder)
                    if entry['id'] in ids or entry['credit'] in credits or digest in hashes:
                        raise msd.Rejected('duplicate',end)
                    if task!=XR:
                        (Path('masks')/(entry['file']+'.meta')).write_bytes(prefix)
                        state['studies'].append(item)
                    for asset in folder.iterdir():asset.replace(MOBILE/asset.name)
                    rows.append(entry)
                    hashes.add(digest);credits.add(entry['credit']);ids.add(entry['id'])
                    counts[task]+=1
                    cursor[task]=end
                    print('Accepted',task,entry['id'],flush=True)
            except Exception as exc:
                # A transient network failure keeps the cursor for the next run.
                if isinstance(exc,msd.Rejected):cursor[task]=exc.offset
                else:
                    blocked.add(task)
                    if task==XR and isinstance(exc,ValueError):
                        if errors and any(x['task']==task and x['pos']==pos for x in errors):
                            cursor[task]=pos+1
                reason=str(exc) if isinstance(exc,msd.Rejected) else type(exc).__name__
                errors.append(dict(task=task,pos=pos,error=reason[:90]))
                print('Quarantine',task,pos,reason[:90],flush=True)
    state['quarantine']=errors[-100:]
    state['requests']=msd.requests+wrist.requests
    state['checked']=datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
    state['batch'].update(sources=dict(counts),added=sum(counts.values()),total=len(ids),goal=GOAL)
    write(MOBILE/'cases.json',rows)
    catalog.build(rows,MOBILE/'catalog')
    write(MOBILE/'status.json',dict(state['batch'],checked=state['checked'],requests=state['requests']))
    STATE.write_text(json.dumps(state,ensure_ascii=False,indent=2))
    print(state['batch'])
if __name__=='__main__':run()
