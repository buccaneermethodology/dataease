from pathlib import Path
import json,tarfile,tempfile,subprocess,hashlib,datetime,os,signal
root=Path('/Users/xiaomei/Documents/projects/dataease');base=root/'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s049';out=base/'production-lifecycle-repair-output-r001/regression-r001';out.mkdir(exist_ok=False)
production=base/'production-residual-repair-output-r001/production-candidate-source-r004.tar.gz';initial=base/'test-observer-repair-output-r003/candidate-source-r001.tar.gz';tests=base/'observer-repair-output-r001/observer-repair-tests-r009.tar.gz';assert hashlib.sha256(tests.read_bytes()).hexdigest()=='bed50a4b0b2031f7db54c501e1452946af935dabe4263d474ea4a7b71ad23941'
traces=['S049-U02','S049-OWNER-FOREIGN-EDIT','S049-U01','S049-POST-ADOPT-ERRORS']
def extract(archive,target):
 with tarfile.open(archive)as source:
  for member in source.getmembers():
   assert member.isfile()and not Path(member.name).is_absolute()and'..'not in Path(member.name).parts
   p=target/member.name;p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(source.extractfile(member).read())
results=[];refs=[]
with tempfile.TemporaryDirectory(prefix='s049-residual-focused-')as tmp:
 t=Path(tmp);extract(initial,t);extract(tests,t)
 with tarfile.open(production)as archive:
  for member in archive.getmembers():
   if not member.isfile():continue
   current=(root/member.name).read_bytes();p=t/member.name;p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(current);refs.append({'path':member.name,'sha256':hashlib.sha256(current).hexdigest()})
 front=t/'core/core-frontend';(front/'node_modules').symlink_to(root/'core/core-frontend/node_modules',target_is_directory=True)
 (out/'input.json').write_text(json.dumps({'created_at':datetime.datetime.now(datetime.timezone.utc).isoformat(),'tree':str(t),'base_archive':str(initial.relative_to(root)),'test_archive':str(tests.relative_to(root)),'test_archive_sha256':hashlib.sha256(tests.read_bytes()).hexdigest(),'production_sources':refs,'traces':traces,'timeout_seconds_per_case':300,'stdout_budget_bytes':268435456},ensure_ascii=False,indent=2)+'\n')
 for index,trace in enumerate(traces,1):
  args=['node','tests/quality/s049-paste-reliability/check.mjs','--case',trace];stdout=out/f'{index:02}.stdout.json';stderr=out/f'{index:02}.stderr.log'
  with open(stdout,'wb')as writer,open(stderr,'wb')as errors:
   child=subprocess.Popen(args,cwd=front,stdout=writer,stderr=errors,start_new_session=True)
   timed_out=False
   try:code=child.wait(timeout=300)
   except subprocess.TimeoutExpired:timed_out=True;os.killpg(child.pid,signal.SIGKILL);code=child.wait()
  assert stdout.stat().st_size<=268435456
  row={'trace_id':trace,'argv':args,'cwd':str(front),'exit_code':code,'timed_out':timed_out,'stdout':str(stdout.relative_to(root)),'stderr':str(stderr.relative_to(root))}
  try:
   report=json.loads(stdout.read_text());row.update({'run_id':report['run_id'],'selected':len(report['results']),'execution_ok':sum(r['execution_verdict']=='ok' for r in report['results']),'passed':sum(r['behavior_verdict']=='pass' for r in report['results']),'details':[{'trace_id':r.get('trace_id',r.get('id')),'execution':r['execution_verdict'],'behavior':r['behavior_verdict'],'violations':r['violations']}for r in report['results']],'source_drift':report['source_drift']})
  except Exception as error:row['parse_error']=str(error)
  results.append(row)
 source_drift=[f['path']for f in refs if hashlib.sha256((t/f['path']).read_bytes()).hexdigest()!=f['sha256']]
 assert not source_drift
(out/'results.json').write_text(json.dumps({'finished_at':datetime.datetime.now(datetime.timezone.utc).isoformat(),'results':results,'source_drift':source_drift,'tmp_removed':True,'layer':'固定测试r002与本轮当前完整2334生产源的原trace隔离执行，候选尚未最终冻结'},ensure_ascii=False,indent=2)+'\n');print(json.dumps(results,ensure_ascii=False))
