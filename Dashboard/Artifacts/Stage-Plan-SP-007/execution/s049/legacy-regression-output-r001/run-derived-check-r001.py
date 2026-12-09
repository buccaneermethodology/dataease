from pathlib import Path
import json,tarfile,tempfile,hashlib,subprocess,datetime,os,signal,sys,io
root=Path('/Users/xiaomei/Documents/projects/dataease');base=root/'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s049';out=base/'legacy-regression-output-r001';label=sys.argv[1];target=out/label;target.mkdir(exist_ok=False)
sha=lambda b:hashlib.sha256(b).hexdigest();binding=json.loads((out/'baseline-bindings.json').read_text());files=[x['path']for x in binding['sources'][:6]]
files += [str(p.relative_to(root))for p in sorted((root/'core/core-frontend/tests/quality/s049-legacy-regression').rglob('*'))if p.is_file()]
files += ['core/core-frontend/tests/quality/harness-scope.mjs','core/core-frontend/tests/quality/check-harness.mjs','core/core-frontend/tests/filter-copy-query-observation-component/check.mjs']
selected=['core/core-frontend/tests/quality/check-harness.mjs']
raw={p:(root/p).read_bytes()for p in files};refs=[{'path':p,'sha256':sha(b)}for p,b in raw.items()]
with tarfile.open(target/'test-snapshot.tar.gz','w:gz')as tar:
 for p,b in raw.items():info=tarfile.TarInfo(p);info.mode=0o644;info.mtime=0;info.size=len(b);tar.addfile(info,io.BytesIO(b))
initial=base/'test-observer-repair-output-r003/candidate-source-r001.tar.gz';prod=root/binding['production_archive']['path'];frozen=base/'observer-repair-output-r001/observer-repair-tests-r009.tar.gz'
assert sha(prod.read_bytes())==binding['production_archive']['sha256'];assert sha(frozen.read_bytes())=='bed50a4b0b2031f7db54c501e1452946af935dabe4263d474ea4a7b71ad23941'
def extract(archive,t):
 with tarfile.open(archive)as tar:
  for m in tar.getmembers():
   assert m.isfile()and not Path(m.name).is_absolute()and'..'not in Path(m.name).parts
   p=t/m.name;p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(tar.extractfile(m).read())
rows=[];prodrefs=[]
with tempfile.TemporaryDirectory(prefix='s049-legacy-adapter-')as tmp:
 t=Path(tmp);extract(initial,t);extract(prod,t);extract(frozen,t)
 for p,b in raw.items():f=t/p;f.parent.mkdir(parents=True,exist_ok=True);f.write_bytes(b)
 with tarfile.open(prod)as tar:
  for m in tar.getmembers():prodrefs.append({'path':m.name,'sha256':sha(tar.extractfile(m).read())})
 front=t/'core/core-frontend';(front/'node_modules').symlink_to(root/'core/core-frontend/node_modules',target_is_directory=True)
 (target/'input.json').write_text(json.dumps({'captured_at':datetime.datetime.now(datetime.timezone.utc).isoformat(),'production_archive':binding['production_archive'],'production_sources':prodrefs,'test_archive_sha256':sha((target/'test-snapshot.tar.gz').read_bytes()),'tests':refs,'selected':selected,'timeout_seconds':120,'stdout_limit_bytes':16777216},ensure_ascii=False,indent=2)+'\n')
 for index,p in enumerate(selected,1):
  args=['node',p.removeprefix('core/core-frontend/')];stdout=target/f'{index:02}.stdout.log';stderr=target/f'{index:02}.stderr.log';started=datetime.datetime.now(datetime.timezone.utc).isoformat();reason=None
  with open(stdout,'wb')as writer,open(stderr,'wb')as errors:
   child=subprocess.Popen(args,cwd=front,stdout=writer,stderr=errors,start_new_session=True)
   try:code=child.wait(timeout=120)
   except subprocess.TimeoutExpired:reason='timeout';os.killpg(child.pid,signal.SIGKILL);code=child.wait()
  if stdout.stat().st_size>16777216:reason='stdout_limit'
  rows.append({'path':p,'argv':args,'cwd':str(front),'started_at':started,'finished_at':datetime.datetime.now(datetime.timezone.utc).isoformat(),'exit_code':code,'reason':reason,'stdout':str(stdout.relative_to(root)),'stdout_bytes':stdout.stat().st_size,'stderr':str(stderr.relative_to(root)),'stderr_bytes':stderr.stat().st_size})
  (target/'progress.json').write_text(json.dumps(rows,ensure_ascii=False,indent=2)+'\n')
 assert all(sha((t/r['path']).read_bytes())==r['sha256']for r in refs+prodrefs)
(target/'results.json').write_text(json.dumps({'rows':rows,'source_drift':[],'tmp_removed':True,'production_source_count':len(prodrefs)},ensure_ascii=False,indent=2)+'\n')
print(json.dumps(rows,ensure_ascii=False))
