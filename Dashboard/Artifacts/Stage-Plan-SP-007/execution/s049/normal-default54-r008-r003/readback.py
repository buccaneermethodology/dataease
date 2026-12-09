import collections
import datetime
import hashlib
import json
from pathlib import Path
import tarfile

output = Path(__file__).resolve().parent
session = output.parent

def digest(path):
    return hashlib.sha256(Path(path).read_bytes()).hexdigest()

def reference(path):
    return {'path': str(path.relative_to(Path.cwd())), 'sha256': digest(path)}

plan = json.loads((output / 'input.json').read_text())
outer = json.loads((output / 'results.json').read_text())
raw = output / 'suite-results/54-tests_quality_s049-paste-reliability_check.mjs.stdout'
runtime = json.loads(raw.read_text())
cases = json.loads((session / 'cases-r005.json').read_text())
assert outer['actual_exit'] == 0
assert outer['source_drift'] == [] and outer['temp_removed']
assert outer['selected'] == 54 and outer['passed'] == 54
assert outer['entry_identity_and_order_match'] and outer['all_entries_exit_zero']
assert [row['path'] for row in outer['entry_results']] == [
    row['path'] for row in plan['expected_selected_entries']
]
assert len(runtime['results']) == 733
for actual, expected in zip(runtime['results'], cases['traces']):
    for key in ['id', 'case_id', 'fixture_id', 'fixture_sha256', 'argv']:
        assert actual[key] == expected[key], (key, actual['id'])

composed = {}
for archive in plan['archives']:
    assert digest(archive['path']) == archive['sha256']
    with tarfile.open(archive['path']) as packed:
        for member in packed.getmembers():
            if member.isfile():
                composed[member.name] = hashlib.sha256(packed.extractfile(member).read()).hexdigest()
for source in plan['readonly_replay_inputs']:
    assert digest(source['path']) == source['sha256']
    composed[source['path']] = source['sha256']

all_refs = [ref for row in runtime['results'] for ref in row['source_refs']]
external_paths = sorted({ref['path'] for ref in all_refs if ref['path'] not in composed})
dependencies = {}
for name in external_paths:
    assert name.startswith('core/core-frontend/node_modules/') and '..' not in Path(name).parts
    dependencies[name] = digest(name)
for source in all_refs:
    assert (composed.get(source['path']) or dependencies.get(source['path'])) == source['sha256']

outcomes = collections.Counter(
    (row['contract_verdict'], row['execution_verdict'], row['behavior_verdict'])
    for row in runtime['results']
)
assert outcomes == {('valid', 'ok', 'pass'): 733}
assert len(cases['cases']) == 89 and len(cases['fixture_definitions']) == 51
assert len(cases['resource_slots']) == 147
assert len(runtime['policy_coverage']['entries']) == 44
assert all(row['status'] == 'pass' for row in runtime['policy_coverage']['entries'])
assert runtime['policy_unobserved'] == 0 and runtime['policy_failures'] == 0
assert runtime['execution_errors'] == 0 and runtime['applicable_observation_gap_traces'] == 0
assert runtime['source_drift'] == []
assert len(runtime['source_constraints']['items']) == 5
assert all(
    row['expected'] is False and row['status'] == 'not_observed'
    for row in runtime['source_constraints']['items']
)

readback = {
    'at': datetime.datetime.now(datetime.timezone.utc).isoformat(),
    'run_id': runtime['run_id'],
    'test_source_fingerprint': runtime['test_source_fingerprint'],
    'outer_result': reference(output / 'results.json'),
    'full_runtime_stdout': reference(raw),
    'actual_normal_exit': outer['actual_exit'],
    'normal_entries': 54,
    'normal_entries_exit_zero': 54,
    'entry_order_and_identity_match': True,
    'case_trace_fixture_slot_counts': [89, 733, 51, 147],
    'all_trace_ids_fixtures_and_argv_match': True,
    'outcomes': [
        {'contract': key[0], 'execution': key[1], 'behavior': key[2], 'count': value}
        for key, value in outcomes.items()
    ],
    'composed_file_count': len(composed),
    'verified_runtime_source_refs': len(all_refs),
    'existing_dependencies': [{'path': name, 'sha256': value} for name, value in dependencies.items()],
    'runtime_policy_count': 44,
    'policy_unobserved': runtime['policy_unobserved'],
    'policy_failures': runtime['policy_failures'],
    'conditional_observation_gap_traces': runtime['observation_gap_traces'],
    'applicable_observation_gap_traces': runtime['applicable_observation_gap_traces'],
    'source_constraints': runtime['source_constraints'],
    'source_drift': outer['source_drift'],
    'temporary_tree_removed': outer['temp_removed'],
    'version_boundary': '生产r008及修后C2 c380完整14测试的实际正常54组合，独立r003四件与实际最终状态另行绑定。'
}
(output / 'root-readback-r001.json').write_text(
    json.dumps(readback, ensure_ascii=False, indent=2) + '\n'
)
print(json.dumps({key: value for key, value in readback.items() if key != 'source_constraints'}, ensure_ascii=False))
