from pathlib import Path
import subprocess,json,datetime,time
root=Path.cwd();out=root/'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s050/source-binding-routing-output-r001';tree=out/'healthy-tree'
argv=['node',str(out/'probe-routing-driver.mjs'),'healthy',str(out/'healthy-default')]
start=datetime.datetime.now(datetime.timezone.utc).isoformat();tick=time.monotonic()
p=subprocess.run(argv,cwd=tree,text=True,capture_output=True,timeout=90)
(out/'healthy-default.stdout').write_text(p.stdout);(out/'healthy-default.stderr').write_text(p.stderr)
r={'argv':argv,'cwd':str(tree),'started_at':start,'elapsed_seconds':time.monotonic()-tick,'exit':p.returncode}
(out/'healthy-default-run.json').write_text(json.dumps(r,ensure_ascii=False,indent=2)+'\n')
assert p.returncode==0,p.stderr[-4500:]
print(json.dumps(r,ensure_ascii=False))
