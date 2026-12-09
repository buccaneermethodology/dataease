import datetime
import hashlib
import json
import subprocess
from pathlib import Path

repo = Path(__file__).resolve().parents[6]
frontend = repo / 'core/core-frontend'
output = Path(__file__).parent / 'main-subset-r001'
output.mkdir(exist_ok=True)
cases = json.loads((repo / 'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s049/cases-r004.json').read_text())
traces = [trace for trace in cases['traces']
          if not trace['case_id'].startswith('S049-RESOURCE-')
          and trace['case_id'] not in ['S049-U02', 'S049-PICTURE-FINISH', 'S049-REGRESSION-RESOURCE-HISTORY']]
results = []
started = datetime.datetime.now(datetime.timezone.utc).isoformat()
for index, trace in enumerate(traces):
    argv = ['node', 'tests/quality/s049-paste-reliability/check.mjs', '--case', trace['case_id'], '--trace', trace['id']]
    child = subprocess.run(argv, cwd=frontend, capture_output=True, text=True, timeout=240)
    try:
        report = json.loads(child.stdout)
        row = report['results'][0]
        if row['id'] != trace['id'] or report['executed'] != 1:
            raise RuntimeError('CHILD_ID_OR_COUNT')
    except Exception as error:
        row = {'id': trace['id'], 'execution_verdict': 'error', 'behavior_verdict': 'not_observed',
               'error': {'message': str(error), 'stdout': child.stdout[-2000:], 'stderr': child.stderr[-2000:]}}
    row['worker'] = {'argv': argv, 'exit': child.returncode,
                     'stdout_sha256': hashlib.sha256(child.stdout.encode()).hexdigest(),
                     'stderr_sha256': hashlib.sha256(child.stderr.encode()).hexdigest()}
    results.append(row)
    (output / 'progress.json').write_text(json.dumps({'executed': len(results), 'total': len(traces), 'last': trace['id']}, ensure_ascii=False, indent=2) + '\n')
report = {'schema_version': 's049_main_domain_diagnostic_v1', 'purpose': '主域隔离诊断，资源候选仍在构建',
          'started_at': started, 'finished_at': datetime.datetime.now(datetime.timezone.utc).isoformat(),
          'original_registry': 733, 'selected': len(traces), 'executed': len(results),
          'passed': sum(row['behavior_verdict'] == 'pass' for row in results),
          'business_red': sum(row.get('business_red', False) for row in results),
          'structural_gaps': sum(row.get('structural_gap', False) for row in results),
          'execution_errors': sum(row['execution_verdict'] != 'ok' for row in results),
          'results': results}
(output / 'results.json').write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n')
print(json.dumps({key: value for key, value in report.items() if key != 'results'}, ensure_ascii=False))
raise SystemExit(2 if report['execution_errors'] else 1 if report['business_red'] or report['structural_gaps'] else 0)
