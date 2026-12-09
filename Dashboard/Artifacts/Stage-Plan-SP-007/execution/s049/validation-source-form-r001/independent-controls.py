import hashlib
import json
import pathlib
import subprocess

output = pathlib.Path(__file__).parent
repo = output.resolve().parents[5]
base = repo / 'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s049'
tree = pathlib.Path((output / 'tmp-location.txt').read_text().strip())
frontend = tree / 'core/core-frontend'
rows = []

def run(label, selector, expected_exit):
    argv = ['node', 'tests/quality/s049-paste-reliability/check.mjs', *selector]
    child = subprocess.run(argv, cwd=frontend, capture_output=True)
    (output / (label + '.stdout')).write_bytes(child.stdout)
    (output / (label + '.stderr')).write_bytes(child.stderr)
    report = json.loads(child.stdout)
    assert child.returncode == expected_exit, (label, child.returncode)
    assert report['execution_errors'] == 0 and not report['source_drift']
    row = {'label': label, 'argv': argv, 'exit': child.returncode,
           'run_id': report['run_id'], 'test_source_fingerprint': report['test_source_fingerprint'],
           'overall_verdict': report['overall_verdict'], 'evidence_scope': report['evidence_scope'],
           'source_constraints': report['source_constraints'], 'results': report['results']}
    rows.append(row)
    (output / 'form-controls-r001.json').write_text(json.dumps({'rows': rows}, ensure_ascii=False, indent=2) + '\n')
    print(json.dumps({'label': label, 'exit': child.returncode, 'runtime': report['overall_verdict'],
                      'source_state': report['source_constraints']['state']}, ensure_ascii=False), flush=True)
    return row

dev = ['--case', 'S049-CAPABILITY-DEV-PERMISSION']
query = ['--case', 'S049-CAPABILITY-QUERY-ADAPTER']
baseline_dev = run('baseline-dev', dev, 0)
baseline_query = run('baseline-query', query, 0)
hook = frontend / 'src/views/chart/components/editor/filter/useChartFilterCopyMvp.ts'
view = frontend / 'src/views/chart/components/views/index.vue'
hook_bytes = hook.read_bytes()
view_bytes = view.read_bytes()
try:
    hook.write_bytes(hook_bytes + '\n// 独立验证的无行为注释对照\n'.encode())
    comment = run('comment-dev', dev, 0)
    assert [x['observations']['actual_dispatch_count'] for x in comment['results']] == [x['observations']['actual_dispatch_count'] for x in baseline_dev['results']]
    assert comment['source_constraints']['state'] == 'pending_independent_source_review'
    assert all('actual' not in item and item['expected'] is False for item in comment['source_constraints']['items'])
finally:
    hook.write_bytes(hook_bytes)
try:
    mutated = view_bytes.replace(b'response.id !== wireRequest.id', b'response.id  !== wireRequest.id', 1)
    assert mutated != view_bytes
    view.write_bytes(mutated)
    layout = run('layout-query', query, 0)
finally:
    view.write_bytes(view_bytes)
mutator = base / 'test-observer-repair-output-r003/mutate-identity-guard-r001.mjs'
try:
    child = subprocess.run(['node', str(mutator), str(tree)], capture_output=True)
    assert child.returncode == 0, child.stderr
    (output / 'guard-mutation.json').write_bytes(child.stdout)
    result = run('guard-omitted', ['--trace', 'S049-CAPABILITY-QUERY-ADAPTER/metadata-mismatch'], 1)
    row = result['results'][0]
    invalid = row['observations']['metadata_identity_controls']['invalid']
    assert invalid['actual_ready_count'] > 0 and invalid['metadata_get_count'] > 0
    assert any(x['predicate'] == 'response_identity_before_metadata_check' for x in row['violations'])
finally:
    view.write_bytes(view_bytes)
print(json.dumps({'all_expected': True, 'controls': len(rows), 'hook_restored': hashlib.sha256(hook.read_bytes()).hexdigest() == hashlib.sha256(hook_bytes).hexdigest(), 'view_restored': hashlib.sha256(view.read_bytes()).hexdigest() == hashlib.sha256(view_bytes).hexdigest()}), flush=True)
