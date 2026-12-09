"""在独立冻结依赖树中重放输入探针和物化工具。"""
from pathlib import Path
import hashlib
import json
import subprocess
import time

OUT = Path(__file__).resolve().parent
STATE = json.loads((OUT/'source-audit-r001.json').read_text())
TREE = Path(STATE['tree'])
BASE = TREE/'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s049'
COPIED = BASE/'input-rebaseline-output-r001'
LOGS = OUT/'logs'
LOGS.mkdir(exist_ok=True)
ROWS = []


def run(label, argv, timeout=100):
    started = time.time()
    result = subprocess.run(argv, cwd=TREE, capture_output=True, text=True, timeout=timeout)
    (LOGS/(label+'.stdout')).write_text(result.stdout)
    (LOGS/(label+'.stderr')).write_text(result.stderr)
    row = dict(label=label, argv=[str(x) for x in argv], cwd=str(TREE), exit=result.returncode,
               elapsed_seconds=round(time.time()-started, 3),
               stdout_sha256=hashlib.sha256(result.stdout.encode()).hexdigest(),
               stderr_sha256=hashlib.sha256(result.stderr.encode()).hexdigest())
    ROWS.append(row)
    (OUT/'command-results-r001.json').write_text(json.dumps(ROWS, ensure_ascii=False, indent=2))
    print(json.dumps(row, ensure_ascii=False), flush=True)
    return result


def main():
    run('materialize-r004-check', ['python3','-B',str(BASE/'design-minor-output-r001/materialize-r004.py'),'--check'])
    run('materialize-r005', ['python3','-B',str(COPIED/'materialize-r005.py'),'--check','--json-out',str(OUT/'materialized-r005.json')])
    assert run('creation-probe-replay', ['node',str(COPIED/'creation-probe-r002.mjs')]).returncode == 0
    assert run('absence-release-probe-replay', ['node',str(COPIED/'absence-release-probe-r001.mjs')]).returncode == 0
    assert run('designer-audit-copy-replay', ['python3','-B',str(COPIED/'audit-r005.py')]).returncode == 0
    for name in ['creation-probe-r002.json','absence-release-probe-r001.json','semantic-check-r005.json','all-733-argv-r005.json']:
        (OUT/('replayed-'+name)).write_bytes((COPIED/name).read_bytes())
    run('optimized-negative', ['python3','-B','-O',str(COPIED/'materialize-r005.py'),'--check'])


if __name__ == '__main__':
    main()
