import unittest,os,tempfile,json,hashlib
from pathlib import Path
from unittest.mock import patch
import agent

class Tests(unittest.TestCase):
 def setUp(self):
  old=os.getcwd()
  self.temp=tempfile.TemporaryDirectory()
  self.addCleanup(self.temp.cleanup)
  self.addCleanup(os.chdir,old)
  os.chdir(self.temp.name)
  agent.requests=0
 def test_quarantine(self):
  response=json.dumps(dict(resultList=dict(result=[dict(doi="test",title="CT case report",source="MED",id="sample")]))).encode()
  with patch.object(agent,'fetch',return_value=response):agent.run();agent.run()
  with patch.object(agent,'fetch',side_effect=TimeoutError()):agent.run()
  s=json.loads(Path("feed.json").read_text())
  self.assertEqual(len(s["queue"]),1)
  self.assertEqual(s["packs"],[])
  self.assertEqual(len(s["log"]),3)
 def test_retry(self):
  with patch.object(agent.urllib.request,'urlopen',side_effect=TimeoutError()),patch.object(agent.time,'sleep'):
   with self.assertRaises(TimeoutError):agent.fetch('https://example.org')
   self.assertEqual(agent.requests,3)
 def test_reject(self):
  Path("case.json").write_text('{}')
  with self.assertRaises(ValueError):agent.reviewed(Path('.'),set())
 def test_publication(self):
  plates=Path(__file__).resolve().parents[1]/'Source/Plates'
  if not plates.exists():self.skipTest('Needs sibling Source for image integrity test')
  f=json.loads((plates/'cases.json').read_text())[0]
  data=(plates/f['file']).read_bytes()
  f.update(reviewer="unit test only",extra=f['teaching'],rightsChecked=True,clinicalChecked=True,privacyChecked=True)
  Path("case.json").write_text(json.dumps(f))
  Path(f['digest']).write_bytes(data)
  with patch.object(agent,'fetch',return_value=b'available'):
   self.assertEqual(agent.reviewed(Path('.'),set())['film']['file'],f['digest'])
   with self.assertRaises(ValueError):agent.reviewed(Path('.'),{f['digest']})
   Path(f['digest']).write_bytes(data[:20])
   with self.assertRaises(ValueError):agent.reviewed(Path('.'),set())
if __name__=="__main__":unittest.main()
