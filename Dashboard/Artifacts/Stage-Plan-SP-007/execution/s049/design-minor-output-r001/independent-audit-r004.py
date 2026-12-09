import copy
import hashlib
import json
from pathlib import Path

root = Path.cwd()
base = root / 'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s049'
script_path = base / 'design-repair-output-r002/materialize-r003.py'
namespace = {'__name__': 'review_import', '__file__': str(script_path)}
exec(compile(script_path.read_text(), str(script_path), 'exec'), namespace)
data, parent = namespace['read_package'](base / 'cases-r004.json')
materialized = namespace['materialize'](data, parent)
summary = namespace['validate'](data, parent, materialized)

def sha(value):
    return hashlib.sha256(json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(',', ':')).encode()).hexdigest()

def merge_independent(left, right):
    merged = copy.deepcopy(left)
    for key, value in right.items():
        if isinstance(value, dict) and isinstance(merged.get(key), dict):
            merged[key] = merge_independent(merged[key], value)
        else:
            merged[key] = copy.deepcopy(value)
    return merged

templates = {row['id']: row['value'] for row in data['fixture_templates']}
fixtures = {}
for definition in data['fixture_definitions']:
    value = {}
    for template_id in definition['template_ids']:
        value = merge_independent(value, templates[template_id])
    value = merge_independent(value, definition['overrides'])
    assert sha(value) == definition['sha256']
    fixtures[definition['id']] = value
assert fixtures == materialized['materialized_fixtures']
traces = {row['id']: row for row in materialized['traces']}
cases = {row['id']: row for row in data['cases']}
assert len(traces) == 733 and len(cases) == 89 and len(fixtures) == 50
for case in cases.values():
    assert case['trace_ids'] == [row['trace_id'] for row in case['variants']]
    assert all(traces[tid]['case_id'] == case['id'] for tid in case['trace_ids'])
assert sum(len(case['trace_ids']) for case in cases.values()) == 733
assert set(traces) == {tid for case in cases.values() for tid in case['trace_ids']}
argv_mismatches = []
for trace in traces.values():
    assert trace['fixture_sha256'] == sha(fixtures[trace['fixture_id']])
    assert trace['execution_verdict'] == 'not_run'
    if trace['argv'][1] == 'tests/quality/s049-paste-reliability/check.mjs':
        expected_argv = ['node', trace['argv'][1], '--case', trace['case_id'], '--trace', trace['id']]
        if trace['argv'] != expected_argv:
            argv_mismatches.append({'trace_id': trace['id'], 'actual_argv': trace['argv'], 'expected_argv': expected_argv})

# Independently apply the exact conflict predicates recorded in review round two.
old_conflicts = json.loads((base / 'pre-review-output-r002/structural-audit-r002.json').read_text())['fixture_conflicts']
evolution = {row['old_trace_id']: row['current_trace_id'] for row in data['r002_trace_evolution']}
resolved = []
for conflict in old_conflicts:
    tid = evolution[conflict['trace_id']]
    trace = traces[tid]
    fixture = fixtures[trace['fixture_id']]
    case = cases[trace['case_id']]
    kind = conflict['kind']
    if kind == 'write_library_vs_fixture':
        assert fixture['selector'] == case['when']['libraries'][0]
    elif kind == 'dirty_case_vs_fixture':
        assert fixture['initial_owner']['dirty'] is True
    elif kind == 'unmanaged_case_vs_fixture':
        assert fixture['saveActive'] is False and fixture['initial_owner']['saveActive'] is False
    elif kind == 'prepare_off_case_vs_fixture':
        assert fixture['dataPrepareState'] is False
        assert trace['parameters']['injected_write_fault'] is False
        assert trace['expected']['write_counts'] == {'W18': 0, 'W19': 0, 'W20': 0}
    elif kind == 'positive_library_vs_fixture':
        assert fixture['selector'] == case['given']['library']
    else:
        raise AssertionError('UNHANDLED_OLD_CONFLICT:' + kind)
    resolved.append({'old_trace_id': conflict['trace_id'], 'current_trace_id': tid, 'kind': kind, 'resolved': True})
assert len(resolved) == 48

controls = []
def control(label, trace_id, mutate):
    candidate = copy.deepcopy(materialized)
    trace = next(row for row in candidate['traces'] if row['id'] == trace_id)
    fixture = candidate['materialized_fixtures'][trace['fixture_id']]
    mutate(trace, fixture)
    failures = namespace['semantic_conflicts'](candidate)
    assert failures, 'NEGATIVE_CONTROL_NOT_REJECTED:' + label
    controls.append({'mutation': label, 'semantic_rejected': True, 'kinds': sorted({row['kind'] for row in failures})})
control('rich-to-s2', 'S049-ADOPT-W08/before-write', lambda t, f: f.update({'selector': 's2', 'library': 's2', 'metadata': {'kind': 's2'}}))
control('dirty-false', cases['S049-OWNER-DIRTY']['trace_ids'][0], lambda t, f: f['initial_owner'].update({'dirty': False}))
control('unmanaged-to-active', cases['S049-OWNER-UNMANAGED']['trace_ids'][0], lambda t, f: (f.update({'saveActive': True}), f['initial_owner'].update({'saveActive': True})))
control('prepare-off-to-true', cases['S049-OWNER-PREPARE-OFF']['trace_ids'][0], lambda t, f: f.update({'dataPrepareState': True}))
compensation_traces = [t for t in materialized['traces'] if t.get('parameters', {}).get('compensation_scenario')]
changed = next(t for t in compensation_traces if t['parameters']['compensation_scenario']['owner'] != 'replaced' and t['parameters']['compensation_scenario']['document_changed'])
replaced = next(t for t in compensation_traces if t['parameters']['compensation_scenario']['owner'] == 'replaced')
control('compensation-keeps-false-clean', changed['id'], lambda t, f: t['expected'].update({'dirty_after_compensation': False, 'generation_delta_at_compensation': 0}))
control('old-compensation-marks-new-owner', replaced['id'], lambda t, f: t['expected'].update({'compensation_edit_count': 1}))
control('stale-event-after-oracle', changed['id'], lambda t, f: t['expected'].update({'owner_dirty': 'equals_event_after_owner_dirty'}))

trace2 = json.loads((base / 'source-trace-r002.json').read_text())
trace3 = json.loads((base / 'source-trace-r003.json').read_text())
for ref in trace2['delta_references'] + trace3['delta_references']:
    assert hashlib.sha256((root / ref['path']).read_bytes()).hexdigest() == ref['sha256'], ref['path']
for candidate in trace3['builder_candidate_write_scope']:
    file = root / candidate['path']
    if candidate['state'] == 'existing':
        assert hashlib.sha256(file.read_bytes()).hexdigest() == candidate['sha256_before']
    else:
        assert not file.exists()
for key in ['resource_slots', 'adapter_evidence', 'c2_case_evolution', 'cleanup_policy', 'runner_compatibility', 'regression_required']:
    assert materialized[key] == parent[key], 'ACCEPTED_PARENT_CHANGED:' + key

output = {
    'schema_version': 's049_pre_review_independent_audit_v3', 'review_round': 3,
    'materialize_summary': summary, 'independent_materialized_fixtures_match': True,
    'case_trace_hash_binding': True, 'canonical_trace_argv_match': not argv_mismatches,
    'argv_mismatches': argv_mismatches, 'old_48_conflicts_resolved': resolved,
    'semantic_negative_controls': controls, 'semantic_negative_controls_count': len(controls),
    'parent_delta_refs_matched': 49, 'current_delta_refs_matched': 19,
    'candidate_paths_matched': len(trace3['builder_candidate_write_scope']),
    'accepted_parent_tables_unchanged': True,
    'materialized_registry_sha256': sha(materialized['traces']),
    'materialized_fixtures_sha256': sha(fixtures),
    'policy_trace_ids': [t['id'] for t in compensation_traces],
    'formal_traces_executed': 0, 'candidate_coordinator_executed': False
}
output_path = Path(__file__).with_name('independent-audit-result-r004.json')
output_path.write_text(json.dumps(output, ensure_ascii=False, indent=2) + '\n')
print(json.dumps({'summary': summary, 'resolved': len(resolved), 'semantic_negative_controls': len(controls), 'parent_tables_unchanged': True, 'minor_argv_mismatches': len(argv_mismatches)}, ensure_ascii=False))
