import argparse
import datetime
import hashlib
import json
import os
from pathlib import Path
import shutil
import signal
import subprocess
import tarfile
import tempfile
import time

parser = argparse.ArgumentParser()
parser.add_argument('--production', required=True)
parser.add_argument('--production-sha', required=True)
parser.add_argument('--snapshot', required=True)
parser.add_argument('--snapshot-manifest', required=True)
parser.add_argument('--trace', action='append', default=[])
parser.add_argument('--case', action='append', default=[])
parser.add_argument('--probe', action='append', default=[])
parser.add_argument('--output', required=True)
args = parser.parse_args()
repository = Path.cwd().resolve()
output = (repository / args.output).resolve()
output.mkdir(parents=True, exist_ok=False)
sha = lambda path: hashlib.sha256(path.read_bytes()).hexdigest()
now = lambda: datetime.datetime.now(datetime.timezone.utc).isoformat()
base_descriptor = json.loads((repository / 'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s049/test-observer-repair-output-r003/candidate-files.json').read_text())
base = repository / base_descriptor['archive']['path']
assert sha(base) == base_descriptor['archive']['sha256']
production = repository / args.production
assert sha(production) == args.production_sha
snapshot = repository / args.snapshot
manifest = json.loads((repository / args.snapshot_manifest).read_text())
assert sha(snapshot) == manifest['archive']['sha256']
temporary = Path(tempfile.mkdtemp(prefix='s049-observer-repair-'))
tree = (temporary / 'source').resolve()
tree.mkdir()
result = {'started_at': now(), 'production': {'path': args.production, 'sha256': args.production_sha},
          'snapshot': {'path': args.snapshot, 'sha256': sha(snapshot)}, 'rows': [], 'source_drift': []}

def extract(archive):
    with tarfile.open(archive) as members:
        files = []
        for item in members.getmembers():
            target = (tree / item.name).resolve()
            assert target.is_relative_to(tree) and item.isfile(), item.name
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(members.extractfile(item).read())
            files.append((item.name, hashlib.sha256(target.read_bytes()).hexdigest()))
        return files

try:
    extract(base)
    production_files = extract(production)
    assert len(production_files) == 2334
    extract(snapshot)
    for row in manifest['files']:
        assert sha(tree / row['path']) == row['sha256'], row['path']
    result['verified_production_sources'] = len(production_files)
    result['verified_test_files'] = len(manifest['files'])
    frontend = tree / 'core/core-frontend'
    (frontend / 'node_modules').symlink_to(repository / 'core/core-frontend/node_modules', target_is_directory=True)
    before = {str(path.relative_to(tree)): sha(path) for path in tree.rglob('*') if path.is_file() and not path.is_symlink()}
    result['source_files'] = len(before)
    entries = [(['node','tests/quality/s049-paste-reliability/check.mjs','--case',trace.split('/')[0],'--trace',trace],trace) for trace in args.trace]
    entries += [(['node','tests/quality/s049-paste-reliability/check.mjs','--case',case],case) for case in args.case]
    entries += [(['node',str((repository/probe).resolve())],'probe:'+probe) for probe in args.probe]
    result['probe_sources'] = [{'path':probe,'sha256':sha(repository/probe)} for probe in args.probe]
    assert entries, 'EXPLICIT_FOCUSED_SELECTION_REQUIRED'
    for index, (argv, identity) in enumerate(entries, 1):
        started = time.monotonic()
        process = subprocess.Popen(argv, cwd=frontend, stdout=subprocess.PIPE, stderr=subprocess.PIPE, start_new_session=True,
                                   env={**os.environ, 'PYTHONDONTWRITEBYTECODE': '1'})
        timeout = False
        try:
            stdout, stderr = process.communicate(timeout=180)
        except subprocess.TimeoutExpired:
            timeout = True
            os.killpg(process.pid, signal.SIGKILL)
            stdout, stderr = process.communicate()
        assert len(stdout) <= 256 * 1024 * 1024
        (output / f'{index:02d}.stdout.json').write_bytes(stdout)
        (output / f'{index:02d}.stderr.log').write_bytes(stderr)
        row = {'selection': identity, 'argv': argv, 'exit': process.returncode, 'timeout': timeout,
               'elapsed_seconds': time.monotonic() - started, 'stdout_sha256': hashlib.sha256(stdout).hexdigest(),
               'stderr_sha256': hashlib.sha256(stderr).hexdigest()}
        try:
            report = json.loads(stdout)
            row.update({'run_id': report.get('run_id'), 'test_source_fingerprint': report.get('test_source_fingerprint'),
                        'overall_verdict': report.get('overall_verdict'), 'selected': report.get('selected'),
                        'executed': report.get('executed'), 'execution_errors': report.get('execution_errors'),
                        'policy_unobserved': report.get('policy_unobserved'), 'source_drift': report.get('source_drift'),
                        'rows': [{'id': item['id'], 'execution': item['execution_verdict'], 'behavior': item['behavior_verdict'],
                                  'violations': item.get('violations', []), 'applicable_gaps': item.get('applicable_observation_gaps', []),
                                  'error': item.get('error')} for item in report.get('results', [])]})
        except json.JSONDecodeError:
            row['report_parse'] = 'failed'
        result['rows'].append(row)
        print(json.dumps({'selection': identity, 'exit': process.returncode, 'verdict': row.get('overall_verdict')}, ensure_ascii=False), flush=True)
    result['source_drift'] = [relative for relative, digest in before.items() if not (tree / relative).exists() or sha(tree / relative) != digest]
finally:
    shutil.rmtree(temporary)
    result['temp_removed'] = not temporary.exists()
    result['finished_at'] = now()
    result['claim_ceiling'] = '固定生产源码与精确测试快照的本轮定向自验'
    (output / 'results.json').write_text(json.dumps(result, ensure_ascii=False, indent=2) + '\n')
print(json.dumps({'source_drift': result['source_drift'], 'temp_removed': result['temp_removed']}), flush=True)
