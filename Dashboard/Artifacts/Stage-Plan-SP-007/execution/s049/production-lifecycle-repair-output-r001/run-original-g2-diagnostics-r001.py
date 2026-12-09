from pathlib import Path
import json,hashlib,tarfile,tempfile,subprocess,datetime
root=Path('/Users/xiaomei/Documents/projects/dataease');base=root/'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s049';out=base/'production-lifecycle-repair-output-r001';target=out/'original-g2-diagnostics-r001';target.mkdir(exist_ok=False)
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
initial=base/'test-observer-repair-output-r003/candidate-source-r001.tar.gz';prod=base/'production-residual-repair-output-r001/production-candidate-source-r004.tar.gz'
tests=['core/core-frontend/tests/g2-render-ownership/check.mjs','core/core-frontend/tests/g2-render-ownership/reentrant-replace-check.mjs'];contract='Dashboard/Artifacts/DT_DM-478391 【2026年8月】仪表盘-功能优化合集/S02-F01/G2StageLifecycleOwnershipCases-r002.json'
refs=[];rows=[]
with tempfile.TemporaryDirectory(prefix='s049-g2-compatibility-')as tmp:
 t=Path(tmp)
 with tarfile.open(initial)as tar:
  for m in tar.getmembers():
   assert m.isfile()and not Path(m.name).is_absolute()and'..'not in Path(m.name).parts
   p=t/m.name;p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(tar.extractfile(m).read())
 with tarfile.open(prod)as tar:
  names=[m.name for m in tar.getmembers()if m.isfile()]
 for name in names+tests+[contract]:
  raw=(root/name).read_bytes();p=t/name;p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(raw);refs.append({'path':name,'sha256':hashlib.sha256(raw).hexdigest()})
 front=t/'core/core-frontend';(front/'node_modules').symlink_to(root/'core/core-frontend/node_modules',target_is_directory=True)
 (target/'input.json').write_text(json.dumps({'captured_at':datetime.datetime.now(datetime.timezone.utc).isoformat(),'source_count':len(names),'sources':refs,'layer':'完整固定隔离源和只读原23helper/10reentrant脚本，原断言未改'},ensure_ascii=False,indent=2)+'\n')
 for index,test in enumerate(tests,1):
  args=['node',test.removeprefix('core/core-frontend/')];stdout=target/f'{index:02}.stdout.jsonl';stderr=target/f'{index:02}.stderr.log'
  start=datetime.datetime.now(datetime.timezone.utc).isoformat()
  with open(stdout,'wb')as writer,open(stderr,'wb')as errors:r=subprocess.run(args,cwd=front,stdout=writer,stderr=errors,timeout=60)
  parsed=[json.loads(line)for line in stdout.read_text().splitlines()if line.strip()];summary=next(x['summary']for x in parsed if'summary'in x)
  cases=[x['case']for x in parsed if'case'in x];rows.append({'test':test,'argv':args,'started_at':start,'finished_at':datetime.datetime.now(datetime.timezone.utc).isoformat(),'exit_code':r.returncode,'summary':summary,'cases':cases,'stdout':str(stdout.relative_to(root)),'stderr':str(stderr.relative_to(root))})
 assert all(sha(t/r['path'])==r['sha256']for r in refs)
(target/'results.json').write_text(json.dumps({'rows':rows,'source_drift':[],'tmp_removed':True,'original_assertions_unchanged':True},ensure_ascii=False,indent=2)+'\n')
print(json.dumps([{'test':r['test'],'exit':r['exit_code'],'summary':r['summary'],'failed_cases':[c for c in r['cases']if c['status']!='PASS']}for r in rows],ensure_ascii=False))
