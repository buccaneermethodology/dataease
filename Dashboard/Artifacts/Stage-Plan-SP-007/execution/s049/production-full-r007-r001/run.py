import datetime
import hashlib
import json
import os
from pathlib import Path
import shutil
import signal
import subprocess
import sys
import time


output = Path(sys.argv[1]).resolve()
plan = json.loads((output / 'input.json').read_text())
tree = Path(plan['tree'])
temporary_owner = Path(plan['temp_owner'])
assert tree.parent == temporary_owner
assert temporary_owner.name.startswith('s049-full-focused-')


def source_hashes():
    return {
        str(path.relative_to(tree)): hashlib.sha256(path.read_bytes()).hexdigest()
        for path in tree.rglob('*')
        if path.is_file() and 'node_modules' not in path.parts
    }


before = source_hashes()
started_at = datetime.datetime.now(datetime.timezone.utc).isoformat()
rows = []
drift = None
try:
    for index, entry in enumerate(plan['entries'], 1):
        stdout_path = output / f'{index:02}.stdout.json'
        stderr_path = output / f'{index:02}.stderr.log'
        began = time.monotonic()
        reason = None
        with stdout_path.open('wb') as stdout, stderr_path.open('wb') as stderr:
            process = subprocess.Popen(
                entry['argv'],
                cwd=tree / 'core/core-frontend',
                stdout=stdout,
                stderr=stderr,
                start_new_session=True,
                env={**os.environ, 'PYTHONDONTWRITEBYTECODE': '1'}
            )
            try:
                while process.poll() is None:
                    elapsed = time.monotonic() - began
                    limits = plan['limits']
                    if elapsed > limits['timeout_seconds_per_case']:
                        reason = 'timeout'
                    if stdout_path.stat().st_size > limits['max_stdout_bytes']:
                        reason = 'max_output'
                    if reason:
                        os.killpg(process.pid, signal.SIGKILL)
                        break
                    time.sleep(0.1)
            finally:
                if process.poll() is None:
                    os.killpg(process.pid, signal.SIGKILL)
                exit_code = process.wait()
        try:
            report = json.loads(stdout_path.read_text())
            results = report.get('results', [])
            info = {
                key: report.get(key)
                for key in [
                    'run_id', 'test_source_fingerprint', 'selected', 'executed',
                    'passed', 'execution_errors', 'source_drift', 'overall_verdict',
                    'policy_unobserved', 'policy_failures'
                ]
            }
            actual_ids = [row['id'] for row in results]
            info['trace_identity_matches'] = actual_ids == entry['expected_trace_ids']
            info['rows'] = [
                {
                    'id': row['id'], 'execution': row.get('execution_verdict'),
                    'behavior': row.get('behavior_verdict'), 'error': row.get('error'),
                    'violations': row.get('violations', []),
                    'applicable_gaps': row.get('applicable_observation_gaps', [])
                }
                for row in results
            ]
        except (ValueError, OSError) as error:
            info = {
                'report_parse_error': str(error),
                'stderr_excerpt': stderr_path.read_text()[-1200:]
            }
        rows.append({
            **entry, 'exit': exit_code, 'reason': reason,
            'elapsed_seconds': time.monotonic() - began,
            'stdout_bytes': stdout_path.stat().st_size,
            'stderr_bytes': stderr_path.stat().st_size, **info
        })
        print(json.dumps({
            'index': index, 'case': entry['case_id'], 'exit': exit_code,
            'executed': info.get('executed'),
            'execution_errors': info.get('execution_errors'),
            'overall_verdict': info.get('overall_verdict')
        }, ensure_ascii=False), flush=True)
    after = source_hashes()
    drift = [key for key in before.keys() | after.keys() if before.get(key) != after.get(key)]
finally:
    shutil.rmtree(temporary_owner)
    summary = {
        'started_at': started_at,
        'finished_at': datetime.datetime.now(datetime.timezone.utc).isoformat(),
        'rows': rows, 'source_files': len(before), 'source_drift': drift,
        'temp_removed': not temporary_owner.exists(), 'claim': plan['claim']
    }
    (output / 'results.json').write_text(json.dumps(summary, ensure_ascii=False, indent=2) + '\n')
print(json.dumps({'completed_cases': len(rows), 'source_drift': drift, 'temp_removed': True}))
