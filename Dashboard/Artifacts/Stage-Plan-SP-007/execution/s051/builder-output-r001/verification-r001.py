import concurrent.futures
from datetime import datetime, timezone
import hashlib
import json
from pathlib import Path
import subprocess

repo = Path(__file__).resolve().parents[6]
out = Path(__file__).resolve().parent
frontend = repo / 'core/core-frontend'
commands = [
 ['copy', ['node','tests/filter-copy-mvp/check.mjs']],
 ['paste', ['node','tests/filter-copy-mvp-paste/check.mjs']],
 ['guard', ['node','tests/filter-copy-mvp-guard-witness/check.mjs']],
 ['runner', ['node','tests/quality/check-runner.mjs']],
 ['lint', ['./node_modules/.bin/eslint','src/custom-component/filter-copy/mvp-chart-filter-copy.ts','src/views/chart/components/editor/filter/useChartFilterCopyMvp.ts','src/views/chart/components/editor/index.vue']],
 ['s051', ['node','tests/quality/s051-diagnostic-cost/check.mjs','--report='+str(out/'focused-final-r001.json')]]
]
def run(row):
    name, argv = row
    start = datetime.now(timezone.utc).isoformat()
    child = subprocess.run(argv, cwd=frontend, text=True, capture_output=True)
    record = {'name':name, 'argv':argv, 'cwd':str(frontend), 'started_at':start,
              'ended_at':datetime.now(timezone.utc).isoformat(), 'exit':child.returncode,
              'stdout':child.stdout, 'stderr':child.stderr}
    (out/(name+'-verification-r001.json')).write_text(json.dumps(record,ensure_ascii=False,indent=2)+'\n')
    print(json.dumps({'name':name,'exit':child.returncode},ensure_ascii=False),flush=True)
    return record
with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool:
    records = list(pool.map(run,commands))
(out/'verification-results-r001.json').write_text(json.dumps(records,ensure_ascii=False,indent=2)+'\n')
raise SystemExit(0 if all(row['exit']==0 for row in records) else 1)
