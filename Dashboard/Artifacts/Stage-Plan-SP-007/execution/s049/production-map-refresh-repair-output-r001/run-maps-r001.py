from pathlib import Path
import json,tarfile,tempfile,hashlib,subprocess,datetime,sys,os,signal,io
root=Path('/Users/xiaomei/Documents/projects/dataease');base=root/'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s049';out=Path(__file__).resolve().parent;phase=sys.argv[1];target=out/phase;target.mkdir(exist_ok=False)
sha=lambda data:hashlib.sha256(data).hexdigest()
write=lambda name,value:(target/name).write_text(json.dumps(value,ensure_ascii=False,indent=2)+'\n')
now=lambda:datetime.datetime.now(datetime.timezone.utc).isoformat()
production=root/sys.argv[2];snapshot=out/(sys.argv[3]if len(sys.argv)>3 else'map-refresh-tests-r001.tar.gz')
refs=[(base/'test-observer-repair-output-r003/candidate-source-r001.tar.gz','003bba8306de72777125355f80445ff04e00ae4c1f852258a79fb9fcc99bcf32'),(production,sha(production.read_bytes())),(base/'lifecycle-observer-output-r001/lifecycle-observer-tests-r009.tar.gz','928bd36d453bcead4320ce3a18f80f9b4e3703262e5e686e5ef47fe67bbcd9d3'),(base/'legacy-regression-output-r001/legacy-regression-tests-r001.tar.gz','c7487fbb1baba6c53952bf7dcfe40e18e7a6f046e2ca7b338e1aecf26d302172'),(snapshot,sha(snapshot.read_bytes()))]
rows=[];materialized={};drift=[];tmp=None
try:
 with tempfile.TemporaryDirectory(prefix='s049-map-refresh-')as directory:
  tmp=Path(directory)
  for archive,digest in refs:
   assert sha(archive.read_bytes())==digest
   with tarfile.open(archive)as tar:
    for member in tar.getmembers():
     assert member.isfile()and not Path(member.name).is_absolute()and'..'not in Path(member.name).parts
     data=tar.extractfile(member).read();p=tmp/member.name;p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(data);materialized[member.name]=sha(data)
  front=tmp/'core/core-frontend';(front/'node_modules').symlink_to(root/'core/core-frontend/node_modules',target_is_directory=True)
  argv=['node','tests/filter-copy-mvp-maps/check.mjs'] + (['--map-refresh-only']if '--map-refresh-only'in sys.argv else[])
  write('input.json',{'captured_at':now(),'archives':[{'path':str(p.relative_to(root)),'sha256':d}for p,d in refs],'materialized_files':[{'path':p,'sha256':d}for p,d in sorted(materialized.items())],'argv':argv,'cwd':str(front),'timeout_seconds':120,'stdout_limit_bytes':16777216})
  with (target/'stdout.log').open('wb')as stream,(target/'stderr.log').open('wb')as errors:
   started=now();child=subprocess.Popen(argv,cwd=front,stdout=stream,stderr=errors,start_new_session=True,env={**os.environ,'PYTHONDONTWRITEBYTECODE':'1'});reason=None
   try:code=child.wait(timeout=120)
   except subprocess.TimeoutExpired:reason='timeout';os.killpg(child.pid,signal.SIGKILL);code=child.wait()
  rows.append({'argv':argv,'exit_code':code,'reason':reason,'started_at':started,'finished_at':now()})
  if (target/'stdout.log').stat().st_size>16777216:rows[-1]['reason']='stdout_limit'
  drift=[p for p,d in materialized.items()if sha((tmp/p).read_bytes())!=d]
finally:
 write('results.json',{'rows':rows,'read_set_count':len(materialized),'source_drift':drift,'tmp_removed':tmp is not None and not tmp.exists(),'stdout_sha256':sha((target/'stdout.log').read_bytes()),'stderr_sha256':sha((target/'stderr.log').read_bytes())})
print(json.dumps({'phase':phase,'rows':rows,'source_drift':drift,'tmp_removed':not tmp.exists()},ensure_ascii=False))
