import hashlib
import json
from pathlib import Path
import subprocess

root = Path.cwd()
output = root / 'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s049/test-observer-repair-output-r001'
logs = output / 'representative-r001'
logs.mkdir(exist_ok=False)
ids = json.loads((output / 'representative-ids-r001.json').read_text())
rows = []
for index, trace_id in enumerate(ids, 1):
    argv = ['node', 'tests/quality/s049-paste-reliability/check.mjs', '--trace', trace_id]
    child = subprocess.run(argv, cwd=root / 'core/core-frontend', capture_output=True)
    (logs / f'{index:02}.stdout').write_bytes(child.stdout)
    (logs / f'{index:02}.stderr').write_bytes(child.stderr)
    try:
        report = json.loads(child.stdout)
        row = report['results'][0]
        rows.append({
            'id': trace_id, 'exit': child.returncode,
            'execution': row['execution_verdict'], 'behavior': row['behavior_verdict'],
            'error': row.get('error'), 'violations': row.get('violations'),
            'run_id': report['run_id'],
            'test_source_fingerprint': report['test_source_fingerprint'],
            'source_drift': report['source_drift'],
            'stdout_sha256': hashlib.sha256(child.stdout).hexdigest()
        })
    except Exception as error:
        rows.append({'id': trace_id, 'exit': child.returncode, 'execution': 'error', 'error': str(error)})
    (logs / 'progress.json').write_text(json.dumps({'executed': index, 'total': len(ids), 'last': trace_id}))
(logs / 'results.json').write_text(json.dumps(rows, ensure_ascii=False, indent=2) + '\n')
print(json.dumps({'executed': len(rows), 'errors': [row for row in rows if row['execution'] != 'ok']}, ensure_ascii=False))
