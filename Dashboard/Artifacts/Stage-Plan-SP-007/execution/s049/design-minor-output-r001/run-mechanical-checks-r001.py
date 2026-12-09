import datetime
import hashlib
import json
import subprocess
import sys
import time
from pathlib import Path

root = Path.cwd()
base = root / 'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s049'
output = base / 'design-minor-output-r001'
prefix = str(output.relative_to(root))
records = []
frozen = {
    'design-r003.md': '251f9f583a85b4e5d58b8561da8bb4a5c1af83ff4143ec3819544b109fd6604c',
    'cases-r003.json': 'cdbca41f97cd345f628f5958d46e4dae7ee6daca10c0f16c4eef7ad546c9e60c',
    'source-trace-r003.json': '2483c36a66816ceac408a4a0e59908ba14cab46d1238b2267c190a219893b02b',
    'pre-review-output-r003/independent-audit-r003.py': '34effe82bcc850cf83e013b422984ce050e2c8a399099e2ca4beaf729c63e4e9',
    'pre-review-output-r003/independent-audit-result-r003.json': 'c8b77d646314dedd82401bce5938ccf4989b2aa0a052a3e36fb276cc78007117',
    'design-repair-output-r002/materialize-r003.py': 'cbdde52b9e44c846fb4443319a069b590f6785ade488b06de4d2804cd5dc79a3',
}

def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()

def reference(path):
    return {'path': str(path.relative_to(root)), 'sha256': digest(path)}

def run(label, argv, expected_exit):
    start = datetime.datetime.now(datetime.timezone.utc).isoformat()
    tick = time.monotonic()
    result = subprocess.run(argv, cwd=root, encoding='utf-8', capture_output=True)
    stdout = output / (label + '.stdout')
    stderr = output / (label + '.stderr')
    stdout.write_text(result.stdout)
    stderr.write_text(result.stderr)
    row = {'label': label, 'argv': argv, 'cwd': str(root), 'started_at_utc': start,
        'elapsed_seconds': time.monotonic() - tick, 'exit': result.returncode,
        'expected_exit': expected_exit, 'stdout': reference(stdout), 'stderr': reference(stderr)}
    records.append(row)
    assert result.returncode == expected_exit, (label, result.returncode, result.stderr)
    return result

for name, expected in frozen.items():
    assert digest(base / name) == expected, 'FROZEN_SOURCE_DRIFT:' + name
run('01-prepare', [sys.executable, prefix + '/prepare-r004.py'], 0)
pure = run('02-materialize', [sys.executable, prefix + '/materialize-r004.py', '--check'], 0)
independent = run('03-original-audit-copy', [sys.executable, prefix + '/independent-audit-r004.py'], 0)
argv_result = run('04-full-argv', [sys.executable, prefix + '/argv-readback-r001.py'], 0)
for number, mutation in enumerate(['unknown-trace', 'duplicate-trace', 'omitted-trace'], 5):
    trial = run(str(number).zfill(2) + '-' + mutation,
        [sys.executable, prefix + '/argv-readback-r001.py', '--mutation', mutation], 1)
    assert 'TRACE_IDENTITY_UNKNOWN_DUPLICATE_OR_OMISSION' in trial.stderr
run('08-diff-check', ['git', 'diff', '--check', '--',
    'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s049'], 0)
pure_summary = json.loads(pure.stdout)
assert pure_summary == {'cases': 89, 'traces': 733, 'fixtures': 50,
    'semantic_conflicts': 0, 'formal_traces_executed': 0}
audit_stdout = json.loads(independent.stdout)
assert audit_stdout['minor_argv_mismatches'] == 0
assert audit_stdout['resolved'] == 48 and audit_stdout['semantic_negative_controls'] == 7
assert audit_stdout['parent_tables_unchanged'] is True
audit = json.loads((output / 'independent-audit-result-r004.json').read_text())
assert audit['argv_mismatches'] == [] and audit['canonical_trace_argv_match'] is True
assert audit['independent_materialized_fixtures_match'] is True
assert audit['case_trace_hash_binding'] is True
assert len(audit['old_48_conflicts_resolved']) == 48
assert all(row['resolved'] for row in audit['old_48_conflicts_resolved'])
assert audit['semantic_negative_controls_count'] == 7
assert all(row['semantic_rejected'] for row in audit['semantic_negative_controls'])
assert audit['accepted_parent_tables_unchanged'] is True
assert audit['parent_delta_refs_matched'] == 49 and audit['current_delta_refs_matched'] == 19
assert audit['candidate_paths_matched'] == 41
data = json.loads((base / 'cases-r004.json').read_text())
inheritance_parent = json.loads((base / data['parent_ref']['path']).read_text())
assert len(data['r002_trace_evolution']) == 727
assert len(inheritance_parent['resource_slots']) == 147
assert len(inheritance_parent['c2_case_evolution']) == 50
trace_ids = {row['id'] for row in data['traces']}
assert all(row['current_trace_id'] in trace_ids for row in data['r002_trace_evolution'])
assert all(tid in trace_ids for row in inheritance_parent['c2_case_evolution'] for tid in row['current_trace_ids'])
assert sum(len(row['current_trace_ids']) for row in inheritance_parent['c2_case_evolution']) == 86
assert audit['materialized_registry_sha256'] == data['materialized_registry_sha256']
assert audit['materialized_fixtures_sha256'] == data['materialized_fixtures_sha256']
argv_summary = json.loads(argv_result.stdout)
assert argv_summary['all_733_argv_match'] is True
assert argv_summary['entry_kinds'] == {'s049-registry': 647, 'c2-current': 86}
assert argv_summary['unchanged_child_argv_count'] == 8
argv_report = json.loads((output / 'all-733-argv-r001.json').read_text())
assert len(argv_report['rows']) == 733
assert all(row['argv_match'] and row['child_argv_match_parent'] for row in argv_report['rows'])
delta = json.loads((output / 'exact-delta-r001.json').read_text())
assert delta['changed_json_pointers'] == ['/traces/66/argv/5', '/traces/69/argv/5', '/materialized_registry_sha256']
assert all(row['reverse_replacement_bytes_equal'] for row in delta['copies'])
for name, expected in frozen.items():
    assert digest(base / name) == expected, 'FROZEN_SOURCE_CHANGED:' + name
(output / 'commands-r001.json').write_text(json.dumps({'commands': records,
    'all_actual_exits_match_expected': True, 'structural_fields_asserted': True}, ensure_ascii=False, indent=2) + '\n')

source = {
    'schema_version': 'de_quality_s049_source_trace_v4', 'lane': 'design', 'mode': 'mechanical_minor_delta',
    'card_canonical_sha256': 'e3ac998dbd87a69109f1fef44e3c9800b47a2f733046b419916396a9a8508108',
    'accepted_design': reference(base / 'design-r003.md'),
    'third_review': reference(base / 'pre-review-r003.md'),
    'third_review_findings': reference(base / 'pre-review-findings-r003.json'),
    'review_identity': 'DE-EXEC-S049/design-r001', 'review_round': 3, 'semantic_review_round_added': False,
    'parent_package': reference(base / 'cases-r003.json'),
    'inheritance_parent_package': reference(base / 'cases-r002.json'),
    'parent_source_trace': reference(base / 'source-trace-r003.json'),
    'current_package': reference(base / 'cases-r004.json'),
    'changed_json_pointers': delta['changed_json_pointers'], 'corrections': delta['corrections'],
    'materialized_registry_sha256': data['materialized_registry_sha256'],
    'materialized_fixtures_sha256': data['materialized_fixtures_sha256'],
    'fixture_oracle_steps_case_trace_identity_and_policies_unchanged': True,
    'same_auditor_logic': {'original': reference(base / 'pre-review-output-r003/independent-audit-r003.py'),
        'copy': reference(output / 'independent-audit-r004.py'), 'only_input_output_paths_changed': True,
        'rerun_by': '/root/s049_design', 'new_independent_semantic_review': False},
    'mechanical_evidence': [reference(output / name) for name in ['exact-delta-r001.json',
        'all-733-argv-r001.json', 'independent-audit-result-r004.json', 'commands-r001.json']],
    'counts': {'cases': 89, 'traces': 733, 'fixtures': 50, 'resolved_old_conflicts': 48,
               'old_trace_evolution': 727, 'resource_slots': 147, 'c2_case_evolution': 50,
               'c2_current_traces': 86, 'semantic_negative_controls': 7, 'formal_business_executed': 0},
    'frozen_sources_preserved': [reference(base / name) for name in frozen],
    'claim_ceiling': '第3轮唯一N01的机械修正和确定性读回；仅满足测试准入机械条件，未签发准入/验收',
    'production_test_or_dashboard_changes': False, 'CR_QAC_goal_status_changed': False,
}
(base / 'source-trace-r004.json').write_text(json.dumps(source, ensure_ascii=False, indent=2) + '\n')
readback = {
    'schema_version': 's049_minor_fix_readback_v1', 'finding_id': 'S049-PR3-N01',
    'mechanical_minor_condition': 'satisfied', 'review_round_consumed': 3, 'new_semantic_review_round': False,
    'materialized_summary': pure_summary, 'all_733_argv_match': True,
    'argv_mismatches': audit['argv_mismatches'], 'entry_kinds': argv_summary['entry_kinds'],
    'unchanged_child_argv_count': 8, 'all_old_48_conflicts_resolved': True,
    'semantic_negative_controls_count': 7, 'unknown_duplicate_omission_exit_codes': [1, 1, 1],
    'accepted_parent_tables_unchanged': True, 'parent_delta_refs_matched': 49, 'current_delta_refs_matched': 19,
    'old_trace_evolution_count': 727, 'resource_slot_count': 147, 'c2_case_evolution_count': 50,
    'c2_current_trace_count': 86, 'all_evolution_targets_resolve': True,
    'candidate_paths_matched': 41, 'changed_json_pointers': delta['changed_json_pointers'],
    'fixture_hash_unchanged': data['materialized_fixtures_sha256'],
    'materialized_registry_sha256': data['materialized_registry_sha256'],
    'all_command_results_checked_by_exit_and_fields': True,
    'actual_commands': reference(output / 'commands-r001.json'),
    'whole_argv_readback': reference(output / 'all-733-argv-r001.json'),
    'same_auditor_rerun': reference(output / 'independent-audit-result-r004.json'),
    'artifacts': [reference(base / name) for name in ['design-r003.md', 'cases-r004.json', 'source-trace-r004.json']],
    'test_harness_admission_granted': False, 'production_admission_granted': False,
    'formal_business_traces_executed': 0, 'CR_QAC_goal_status_changed': False,
}
(output / 'readback-r001.json').write_text(json.dumps(readback, ensure_ascii=False, indent=2) + '\n')
print(json.dumps({'condition': 'satisfied', 'argv_mismatches': [],
    'cases_r004_sha256': digest(base / 'cases-r004.json'),
    'source_trace_r004_sha256': digest(base / 'source-trace-r004.json'),
    'readback_sha256': digest(output / 'readback-r001.json'),
    'materialized_registry_sha256': data['materialized_registry_sha256'],
    'materialized_fixtures_sha256': data['materialized_fixtures_sha256']}, ensure_ascii=False))
