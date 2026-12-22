import unittest, tempfile
from pathlib import Path
from unittest.mock import patch
import batch, json, shutil

class DailyTests(unittest.TestCase):
    def test_limit(self):
        for size,used,expected in [(40,0,6),(40,5,1),(40,6,0),(998,1,2),(1000,0,0),(1001,0,0)]:
            self.assertEqual(batch.remaining(size,{'x':used}),expected)
    def test_day(self):
        state={'batch':{'date':'2026-03-29','sources':{'x':4}}}
        self.assertEqual(batch.batch_day(state,'2026-03-29')['x'],4)
        self.assertEqual(batch.batch_day(state,'2026-03-30')['x'],0)
    def test_retry_and_duplicates(self):
        with tempfile.TemporaryDirectory() as d:
            root=Path(d)
            state=root/'state.json'
            cases=Path('mobile/cases.json')
            old=batch.load(cases)
            batch.write(root/'cases.json',old)
            batch.write(state,dict(cursor={k:None for k in batch.msd.tasks},quarantine=[],studies=[]))
            def duplicate(pos,folder):
                if pos:raise TimeoutError()
                row=old[0]
                for filename in [a[0] for a in row['images']]+row.get('soft',[])+[row['overlay'],row['target']]:
                    shutil.copy(cases.parent/filename,folder/filename)
                return row
            with patch.object(batch,'STATE',state),patch.object(batch,'MOBILE',root),patch.object(batch.wrist,'export',duplicate):
                for f in old:
                    fn=f['images'][f['focus']][0]
                    shutil.copy(cases.parent/fn,root/fn)
                batch.run()
                result=batch.load(state)
                self.assertEqual(result['cursor'][batch.XR],1)
                self.assertEqual(result['batch']['added'],0)
                self.assertEqual(batch.load(root/'cases.json'),old)
                self.assertEqual([q['error'] for q in result['quarantine']],['duplicate','TimeoutError'])
if __name__=='__main__':unittest.main()
