import pathlib,json,subprocess,time,datetime,hashlib
out=pathlib.Path(__file__).resolve().parent;tree=out/'replay-tree';front=tree/'core/core-frontend';runs=[]
for label,argv in [('controls',['node','tests/quality/s049-paste-reliability/check-s048-source-binding.mjs']),('rebuild',['node','tests/quality/s050-query-rebuild/check.mjs']),('observation',['node','tests/quality/s050-query-observation/check.mjs']),('types',['node','tests/quality/s050-query-types/check.mjs']),('runner',['node','tests/quality/check-runner.mjs']),('s049-default',['node','tests/quality/s049-paste-reliability/check.mjs','--case','S049-REGRESSION-S048','--trace','S049-REGRESSION-S048/default'])]:
 start=datetime.datetime.now(datetime.timezone.utc).isoformat();clock=time.monotonic();p=subprocess.run(argv,cwd=front,capture_output=True,timeout=240)
 for suffix,data in [('stdout',p.stdout),('stderr',p.stderr)]: (out/(label+'.'+suffix)).write_bytes(data)
 row={'label':label,'argv':argv,'cwd':str(front),'start':start,'duration_ms':round((time.monotonic()-clock)*1000),'exit':p.returncode,'stdout_sha256':hashlib.sha256(p.stdout).hexdigest(),'stderr_sha256':hashlib.sha256(p.stderr).hexdigest()};runs.append(row);print(json.dumps(row),flush=True)
 (out/'run-index.json').write_text(json.dumps(runs,ensure_ascii=False,indent=2)+'\n')
 assert p.returncode==0,(label,p.stderr[-1000:])
