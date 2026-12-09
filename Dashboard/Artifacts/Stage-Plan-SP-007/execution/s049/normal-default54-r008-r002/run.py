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

output = Path(__file__).resolve().parent
plan = json.loads((output / 'input.json').read_text())
tree = Path(plan['tree']).resolve()
owner = Path(plan['temp_owner']).resolve()
if tree.parent != owner or not owner.name.startswith('s049-normal54-'):
    raise RuntimeError('UNEXPECTED_TEMPORARY_OWNER')

def source_hashes():
    return {
        str(path.relative_to(tree)): hashlib.sha256(path.read_bytes()).hexdigest()
        for path in tree.rglob('*')
        if path.is_file() and 'node_modules' not in path.parts
    }

before = source_hashes()
started_at = datetime.datetime.now(datetime.timezone.utc).isoformat()
began = time.monotonic()
result = {'started_at': started_at, 'argv': plan['argv'], 'source_files': len(before)}
process = None
exit_code = None
reason = None
outer_error = None
stdout_path = output / 'suite.stdout.log'
stderr_path = output / 'suite.stderr.log'
try:
    with stdout_path.open('wb') as stdout, stderr_path.open('wb') as stderr:
        process = subprocess.Popen(
            plan['argv'], cwd=plan['cwd'], stdout=stdout, stderr=stderr,
            start_new_session=True,
            env={**os.environ, 'PYTHONDONTWRITEBYTECODE': '1'}
        )
        while process.poll() is None:
            if time.monotonic() - began > plan['limits']['parent_timeout_seconds']:
                reason = 'timeout'
            if stdout_path.stat().st_size > plan['limits']['max_parent_stdout_bytes']:
                reason = 'max_parent_stdout'
            if reason:
                os.killpg(process.pid, signal.SIGKILL)
                break
            time.sleep(0.2)
        exit_code = process.wait()
    after = source_hashes()
    result['source_drift'] = [
        key for key in before.keys() | after.keys() if before.get(key) != after.get(key)
    ]
    report_path = output / 'suite-results/results.json'
    if report_path.exists():
        report = json.loads(report_path.read_text())
        expected = [entry['path'] for entry in plan['expected_selected_entries']]
        result.update({
            'selected': report['selected'], 'passed': report['passed'],
            'entry_identity_and_order_match': [row['path'] for row in report['results']] == expected,
            'entry_results': report['results'],
            'all_entries_exit_zero': all(
                row['exit'] == 0 and not row['error'] and not row['signal']
                for row in report['results']
            ),
            'normal_suite_report': {
                'path': str(report_path),
                'sha256': hashlib.sha256(report_path.read_bytes()).hexdigest()
            }
        })
    else:
        result['normal_suite_report'] = None
except Exception as error:
    outer_error = f'{type(error).__name__}: {error}'
finally:
    if process and process.poll() is None:
        os.killpg(process.pid, signal.SIGKILL)
        process.wait()
    shutil.rmtree(owner)
    result.update({
        'finished_at': datetime.datetime.now(datetime.timezone.utc).isoformat(),
        'elapsed_seconds': time.monotonic() - began,
        'actual_exit': exit_code, 'reason': reason, 'outer_error': outer_error,
        'temp_removed': not owner.exists(), 'claim': plan['claim']
    })
    (output / 'results.json').write_text(json.dumps(result, ensure_ascii=False, indent=2) + '\n')
print(json.dumps({key: value for key, value in result.items() if key != 'entry_results'}, ensure_ascii=False))
passed = (
    exit_code == 0 and reason is None and outer_error is None
    and result.get('source_drift') == [] and result.get('selected') == 54
    and result.get('entry_identity_and_order_match') and result.get('all_entries_exit_zero')
)
sys.exit(0 if passed else 1)
