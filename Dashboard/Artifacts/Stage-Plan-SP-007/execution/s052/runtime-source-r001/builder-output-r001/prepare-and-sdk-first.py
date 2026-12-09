"""一次性精确执行已冻结prepare和第一次SDK install；无补库循环/任意命令入口。"""
from pathlib import Path
import datetime, hashlib, json, subprocess
REPO=Path('/Users/xiaomei/Documents/projects/dataease')
BASE=REPO/'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s052/runtime-source-r001'
OUT=BASE/'builder-output-r001'
CONTRACT=REPO/'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s052/runtime-source-plan-r001/design/completion-contract.json'
if hashlib.sha256(CONTRACT.read_bytes()).hexdigest()!='dd6ed72203f6ed30ab8a2ad374fbdcb408052bd94e7d9ad200c0464d74fee2d3':
    raise RuntimeError('frozen contract drift')
c=json.loads(CONTRACT.read_bytes())
def now(): return datetime.datetime.now(datetime.timezone.utc).isoformat()
p=c['preparation_not_run']
started=now()
r=subprocess.run(p['argv'],cwd=p['cwd'],capture_output=True,text=True)
(OUT/'prepare.stdout.txt').write_text(r.stdout)
(OUT/'prepare.stderr.txt').write_text(r.stderr)
(OUT/'prepare-command-and-exit.json').write_text(json.dumps({'argv':p['argv'],'cwd':p['cwd'],'started_at':started,'finished_at':now(),'exit':r.returncode,'executor':'/root/s052_independent_builder'},ensure_ascii=False,indent=2)+'\n')
if r.returncode!=0:
    print(json.dumps({'stage':'prepare','exit':r.returncode,'error':r.stderr[-1500:]}))
    raise SystemExit(r.returncode)
cmd=c['commands_not_run'][0]
started=now()
(OUT/'SDK-INSTALL-command.json').write_text(json.dumps({'argv':cmd['argv'],'cwd':cmd['cwd'],'env_exact':cmd['env_exact'],'env_inherit':False,'started_at':started,'executor':'/root/s052_independent_builder'},ensure_ascii=False,indent=2)+'\n')
with open(cmd['output_stdout'],'x') as stdout, open(cmd['output_stderr'],'x') as stderr:
    p=subprocess.Popen(cmd['argv'],cwd=cmd['cwd'],env=cmd['env_exact'],stdout=stdout,stderr=stderr)
    (OUT/'SDK-INSTALL-live-process.json').write_text(json.dumps({'pid':p.pid,'started_at':started,'stage':'SDK-INSTALL','executor':'/root/s052_independent_builder'})+'\n')
    exit_code=p.wait()
(OUT/'SDK-INSTALL-exit.json').write_text(json.dumps({'pid':p.pid,'started_at':started,'finished_at':now(),'exit':exit_code,'stage':'SDK-INSTALL','backend_executed':False},ensure_ascii=False,indent=2)+'\n')
print(json.dumps({'stage':'SDK-INSTALL','exit':exit_code,'backend_executed':False,'stdout':cmd['output_stdout'],'stderr':cmd['output_stderr']},ensure_ascii=False))
# A nonzero is preserved as this process result. No automatic retry or backend step.
raise SystemExit(exit_code)
