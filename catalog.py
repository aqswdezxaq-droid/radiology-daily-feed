"""Publish small, independently cacheable blocks from approved mobile records."""
import hashlib
import json
from pathlib import Path

PAGE = 256
FIELDS = 'mode history diagnosis teaching synonyms region origin license extra'.split()

def encode(value):
    return json.dumps(value, ensure_ascii=False, separators=(',', ':')).encode()

def build(records, folder):
    templates, groups, rows, pages, seen = [], {}, [], [], set()
    folder.mkdir(exist_ok=True, parents=True)
    for f in records:
        key = f['id']
        images = f['images']
        if not (f['blind'] and key not in seen and key == f['digest'][:20]
                and f['overlay'] == key+'-m.jpg' and f['target'] == key+'-target.png'
                and 0 <= f['focus'] < len(images)
                and all(img[0] == f'{key}-{i}.jpg' for i,img in enumerate(images))
                and f.get('soft',[]) in ([], [f'{key}-s{i}.jpg' for i in range(len(images))])):
            raise ValueError('Unsupported mobile record '+key)
        seen.add(key)
        template = {k:f.get(k) for k in FIELDS}
        if f.get('box'): template['box']=True
        token = encode(template)
        if token not in groups:
            groups[token] = len(templates)
            templates.append(template)
        rows.append([key, groups[token], f['credit'], f['focus'], [i[1] for i in images], bool(f.get('soft',[]))])
    for start in range(0,len(rows),PAGE):
        content = encode(rows[start:start+PAGE])
        name = hashlib.sha256(content).hexdigest()+'.json'
        path = folder / name
        if not path.exists() or path.read_bytes()!=content:
            path.write_bytes(content)
        pages.append(name)
    index = dict(version=1, count=len(rows), templates=templates, pages=pages)
    (folder/'index.json').write_bytes(encode(index))
    for path in folder.glob('*.json'):
        if path.name not in pages and len(path.stem)==64:
            path.unlink()
    return index

if __name__ == '__main__':
    build(json.loads(Path('mobile/cases.json').read_text()), Path('mobile/catalog'))
