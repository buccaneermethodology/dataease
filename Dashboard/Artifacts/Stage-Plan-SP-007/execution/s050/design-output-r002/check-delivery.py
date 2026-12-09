import datetime
import hashlib
import json
import subprocess
from pathlib import Path

root = Path.cwd()
session = root / 'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s050'
out = session / 'design-output-r002'


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def canonical_sha(value):
    encoded = json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(',', ':')).encode()
    return hashlib.sha256(encoded).hexdigest()


cases = json.loads((session / 'cases-r002.json').read_text())
trace = json.loads((session / 'source-trace-r002.json').read_text())
index = json.loads((out / 'probe-index-r002.json').read_text())
assert trace['frozen_cases']['sha256'] == index['case_ref']['sha256'] == sha(session / 'cases-r002.json')
assert trace['probe_index']['sha256'] == sha(out / 'probe-index-r002.json')
assert cases['parent']['sha256'] == sha(session / 'cases-r001.json')
assert sha(session / cases['fixtures_ref']) == cases['fixtures_sha256']
assert sha(out / 'fixtures-compatibility-r002.json') == cases['compatibility_fixture_digest']['sha256']
old_fixtures = json.loads((session / cases['fixtures_ref']).read_text())['fixtures']
new_fixtures = json.loads((out / 'fixtures-compatibility-r002.json').read_text())['fixtures']
for category, fixtures in [('cases', old_fixtures), ('compatibility_cases', new_fixtures)]:
    by_id = {row['id']: row for row in fixtures}
    assert len(by_id) == len(fixtures)
    for case in cases[category]:
        assert case['fixture_digest_serialization'] == 'canonical_json'
        fixture = by_id[case['fixture_id']]
        assert canonical_sha(fixture) == case['fixture_sha256']
        assert 'input' in fixture and 'expected' in fixture
all_ids = [row['id'] for category in ['cases', 'integration_cases', 'async_traces', 'tool_cases', 'controls', 'compatibility_cases'] for row in cases[category]]
assert len(all_ids) == len(set(all_ids)) == 290
assert len(trace['case_evolution']) == 235
assert len(trace['new_compatibility_ids']) == 55
assert len(cases['evolution_r002']['changed_existing']) == 15
for source in trace['sources']:
    assert sha(root / source['path']) == source['sha256'], source['path']
    if source['snapshot']:
        assert sha(root / source['snapshot']) == source['sha256']
for source in trace['r001_preservation']:
    assert sha(root / source['path']) == source['sha256']
assert trace['parent_delivery_manifest']['sha256'] == sha(root / trace['parent_delivery_manifest']['path'])
for binding in trace['card_bindings']:
    path = root / binding['path']
    assert sha(path) == binding['raw_bytes']['sha256']
    assert canonical_sha(json.loads(path.read_text())) == binding['canonical_json']['sha256']
assert len(index['runs']) == 23
assert index['all_targets_observed']
for run in index['runs']:
    assert run['target_observed'] and run['execution_verdict'] == 'ok'
    for stream in ['stdout', 'stderr']:
        assert (out / run[stream]).is_file()
    if run['cleanup']:
        cleanup = run['cleanup']
        assert cleanup['registered'] == cleanup['unmount_attempts'] == 1
        assert cleanup['descriptors_restored'] and cleanup['temp_removed'] and not cleanup['cleanup_errors']
for script in index['scripts']:
    assert sha(out / script['path']) == script['sha256']
for source in index['executed_sources']:
    assert sha(root / source['path']) == source['sha256']
for name in ['functions', 'integration', 'compatibility']:
    result = json.loads((out / ('probe-' + name + '-result-r002.json')).read_text())
    assert result.get('spec_sha256', result.get('cases_sha256')) == sha(session / 'cases-r002.json')
assert not list(out.glob('.quality-*'))
for name in ['design-r002.md', 'cases-r002.json', 'source-trace-r002.json']:
    for number, line in enumerate((session / name).read_text().splitlines(), 1):
        assert line == line.rstrip(), (name, number)
checks = [
    ['python3', '.codex/skills/sge-governed-checkpoints/scripts/lane_task_card.py', 'validate', str((session / 'design-package-r002/card.json').relative_to(root)), '--repo', '.', '--expected-card-sha256', 'fe1fac2a735fab24cbb5ea6f49c0432a55e8c52fc7fec30697f53da35c5570f2'],
    ['python3', '.codex/skills/sge-governed-checkpoints/scripts/workflow_entry.py', 'check', '--repo', str(root), '--bundle', str((session / 'design-package-r002').relative_to(root))],
    ['git', 'diff', '--check', '--', str((session / 'design-r002.md').relative_to(root)), str((session / 'cases-r002.json').relative_to(root)), str((session / 'source-trace-r002.json').relative_to(root))]
]
check_results = []
for argv in checks:
    child = subprocess.run(argv, cwd=root, text=True, capture_output=True)
    assert child.returncode == 0, child.stdout + child.stderr
    check_results.append({'argv': argv, 'exit': child.returncode, 'stdout': child.stdout, 'stderr': child.stderr})
report = {'at': datetime.datetime.now(datetime.timezone.utc).isoformat(), 'result': 'r002_design_delivery_self_check_pass', 'independent_review': '待同身份第2轮Delta预审', 'counts': trace['counts'], 'sources_verified': len(trace['sources']), 'r001_delivery_files_verified': len(trace['r001_preservation']), 'r001_manifest_verified': True, 'reused_source_snapshots_verified': sum(row['snapshot'] is not None for row in trace['sources']), 'runs': len(index['runs']), 'temporary_directories_remaining': 0, 'checks': check_results, 'write_scope': ['design-r002.md', 'cases-r002.json', 'source-trace-r002.json', 'design-output-r002/'], 'goal_state': 'active，14/24及QAC02/04保持', 'next': '停写，由root派发同身份第2轮Delta独立预审'}
(out / 'delivery-check-r002.json').write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n')
files = [session / name for name in ['design-r002.md', 'cases-r002.json', 'source-trace-r002.json']] + [path for path in out.rglob('*') if path.is_file() and path.name != 'delivery-manifest-r002.json']
manifest = {'schema_version': 'de_quality_s050_design_delivery_v2', 'at': report['at'], 'card_bindings': trace['card_bindings'], 'files': [{'path': str(path.relative_to(root)), 'serialization': 'raw_bytes', 'sha256': sha(path), 'bytes': path.stat().st_size} for path in sorted(files)], 'parent': trace['parent_delivery_manifest'], 'state': 'r002设计交付停写，独立预审待执行'}
(out / 'delivery-manifest-r002.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + '\n')
print(json.dumps({'result': report['result'], 'sources': report['sources_verified'], 'original_ids': 235, 'total_ids': 290, 'runs': 23, 'delivery_files': len(files), 'r001_files_preserved': report['r001_delivery_files_verified']}, ensure_ascii=False))
