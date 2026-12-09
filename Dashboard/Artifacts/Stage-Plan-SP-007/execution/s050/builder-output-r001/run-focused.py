import datetime,hashlib,json,subprocess,time
from pathlib import Path
repo=Path.cwd();out=repo/'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s050/builder-output-r001';runs=[]
for tree,cwd in [('current',repo/'core/core-frontend'),('replay',out/'replay-tree-r002/core/core-frontend')]:
 for entry in ['s050-query-rebuild/check.mjs','s050-query-observation/check.mjs','s050-query-types/check.mjs','check-runner.mjs']:
  argv=['node','tests/quality/'+entry];start=datetime.datetime.now(datetime.timezone.utc).isoformat();clock=time.perf_counter();result=subprocess.run(argv,cwd=cwd,capture_output=True,text=True);elapsed=time.perf_counter()-clock
  stem=tree+'-'+entry.split('/')[0];stdout=out/(stem+'.stdout');stderr=out/(stem+'.stderr');stdout.write_text(result.stdout);stderr.write_text(result.stderr)
  try:report=json.loads(result.stdout)
  except Exception:report=None
  row={'tree':tree,'argv':argv,'cwd':str(cwd),'started_at':start,'elapsed_seconds':elapsed,'exit':result.returncode,'stdout':stdout.name,'stderr':stderr.name,'stdout_sha256':hashlib.sha256(stdout.read_bytes()).hexdigest(),'stderr_sha256':hashlib.sha256(stderr.read_bytes()).hexdigest(),'report_parsed':report is not None}
  runs.append(row);(out/'focused-runs.json').write_text(json.dumps(runs,ensure_ascii=False,indent=2)+'\n');print(json.dumps(row),flush=True)
  if result.returncode:raise SystemExit(result.returncode)
