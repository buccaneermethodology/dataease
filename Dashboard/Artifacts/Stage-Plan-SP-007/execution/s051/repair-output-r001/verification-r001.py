import concurrent.futures
from datetime import datetime, timezone
import json
from pathlib import Path
import subprocess
repo=Path(__file__).resolve().parents[6]
out=Path(__file__).resolve().parent
frontend=repo/'core/core-frontend'
commands=[
 ['copy',['node','tests/filter-copy-mvp/check.mjs']],
 ['paste',['node','tests/filter-copy-mvp-paste/check.mjs']],
 ['guard',['node','tests/filter-copy-mvp-guard-witness/check.mjs']],
 ['runner',['node','tests/quality/check-runner.mjs']],
 ['lint',['./node_modules/.bin/eslint','src/custom-component/picture-group/Attr.vue']],
 ['s051',['node','tests/quality/s051-diagnostic-cost/check.mjs','--report='+str(out/'focused-final-r001.json')]],
 *[('picture-'+name,['node','tests/filter-copy-mvp-picture/'+name+'.mjs']) for name in ['check','check-resource-ready','check-resource-ready-r003','check-resource-ready-r004','check-resource-ready-r005']]
]
def run(row):
 name,argv=row
 started=datetime.now(timezone.utc).isoformat()
 child=subprocess.run(argv,cwd=frontend,text=True,capture_output=True)
 record={'name':name,'argv':argv,'cwd':str(frontend),'started_at':started,'ended_at':datetime.now(timezone.utc).isoformat(),'exit':child.returncode,'stdout':child.stdout,'stderr':child.stderr}
 (out/(name+'-verification-r001.json')).write_text(json.dumps(record,ensure_ascii=False,indent=2)+'\n')
 print(json.dumps({'name':name,'exit':child.returncode}),flush=True)
 return record
with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:records=list(pool.map(run,commands))
(out/'verification-results-r001.json').write_text(json.dumps(records,ensure_ascii=False,indent=2)+'\n')
raise SystemExit(0 if all(row['exit']==0 for row in records) else 1)
