from pathlib import Path
from collections import Counter
from datetime import datetime, timezone
import hashlib
import importlib.util
import json

root = Path.cwd()
base = root / 'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s049'
out = base / 'test-observer-repair-output-r002'

def read(path):
    return json.loads(path.read_text())

def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()

def bound(path):
    return {'path': str(path.relative_to(root)), 'sha256': sha(path), 'bytes': path.stat().st_size}

def save(name, data):
    path = out / name
    if path.exists():
        raise RuntimeError('FINAL_ARTIFACT_ALREADY_EXISTS:' + name)
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n')

command = read(out / 'full-733-r001/command.json')
bridge_command = read(out / 'c2-original-limits-r001/command.json')
full = read(out / 'full-733-r001/stdout')
bridge = read(out / 'c2-original-limits-r001/stdout')
manifest = read(out / 'replay-manifest-r001.json')
assert command['source_stable'] and bridge_command['source_stable']
assert command['execution_limits'] == {'timeout_ms': 1200000, 'max_buffer_bytes': 268435456}
assert bridge_command['execution_limits'] == {'timeout_ms': 120000, 'max_buffer_bytes': 16777216}
assert not command['error'] and not command['signal']
assert not bridge_command['error'] and not bridge_command['signal']
assert full['selected'] == full['executed'] == full['total_registry'] == 733
assert not full['source_drift']
rows = full['results']
assert len({row['id'] for row in rows}) == 733
unpack = read(out / 'independent-unpack-r001.json')
tree = Path(unpack['tree'])
p = tree / 'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s049/input-rebaseline-output-r001/materialize-r005.py'
spec = importlib.util.spec_from_file_location('frozen_r005_report', p)
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)
data, parent = module.read_package(p.parent.parent / 'cases-r005.json')
registry = module.materialize(data, parent)
module.validate(data, parent, registry)
assert [row['id'] for row in rows] == [trace['id'] for trace in registry['traces']]
assert full['frozen_registry_sha256'] == registry['materialized_registry_sha256']
assert full['fixtures_sha256'] == registry['materialized_fixtures_sha256']
by_id = {row['id']: row for row in rows}
trace_by_id = {trace['id']: trace for trace in registry['traces']}

def partition(ids):
    selected = [by_id[trace_id] for trace_id in ids]
    return {
        'trace_count': len(selected), 'trace_ids': ids,
        'execution': dict(Counter(row['execution_verdict'] for row in selected)),
        'behavior': dict(Counter(row['behavior_verdict'] for row in selected)),
        'unverified_predicates': [
            {'trace_id': row['id'], 'predicate': item['predicate'], 'gap_kind': item.get('gap_kind'),
             'reason': item.get('reason'), 'future_entry': item.get('future_entry'),
             'applicability': item.get('applicability'),
             'required_in_current_sequence': item.get('required_in_current_sequence', False)}
            for row in selected for item in row.get('predicate_results', []) if item['status'] == 'not_observed'
        ]
    }

cases = [{'id': case['id'], **partition(case['trace_ids'])} for case in registry['cases']]
slots = [{'id': slot['id'], 'family': slot['family'], **partition(slot['trace_ids'])}
         for slot in registry['resource_slots']]
fixtures = sorted({row['fixture_id'] for row in rows})
assert (len(cases), len(slots), len(fixtures)) == (89, 147, 51)
resource_ids = [trace['id'] for trace in registry['traces']
                if trace['case_id'].startswith('S049-RESOURCE-') or trace['case_id'] == 'S049-U02']
assert len(resource_ids) == 377
original139 = [item['id'] for item in read(base / 'validation-full-red-r001/resource-predicate-audit-r001.json')['rows']
               if not item['credible_violations']]
assert len(original139) == 139

predicate_fail_without_violation = [
    {'trace_id': row['id'], 'predicate': item['predicate']}
    for row in rows for item in row.get('predicate_results', [])
    if item['status'] == 'fail' and not any(v['predicate'] == item['predicate'] for v in row.get('violations', []))
]
behavior_mismatches = [row['id'] for row in rows
                       if (row.get('violations') and row['behavior_verdict'] != 'fail' and not row.get('structural_gap'))
                       or (row['behavior_verdict'] == 'pass' and row.get('applicable_observation_gaps'))]
assert not predicate_fail_without_violation and not behavior_mismatches

current_c2 = [row for row in rows if trace_by_id[row['id']]['parameters'].get('historical_case_id')]
assert len(current_c2) == len(bridge['results']) == 86
bridge_differences = []
for current, standalone in zip(current_c2, bridge['results']):
    identity = standalone.get('id', standalone.get('trace_id'))
    if current['id'] != identity or any(current[key] != standalone[key]
                                       for key in ['execution_verdict', 'behavior_verdict', 'violations']):
        bridge_differences.append(current['id'])
assert not bridge_differences

baseline = read(out / 'baseline-bindings.json')
source_checks = {}
for key in ['source_files', 'source28', 'frozen_refs']:
    drift = []
    for ref in baseline[key]:
        path = root / ref['path']
        actual = sha(path) if path.is_file() else None
        if actual != ref['sha256']:
            drift.append({'path': ref['path'], 'expected': ref['sha256'], 'actual': actual})
    source_checks[key] = {'count': len(baseline[key]), 'all_matched': not drift, 'drift': drift}
assert all(value['all_matched'] for value in source_checks.values())
workspace_drift = [ref['path'] for ref in manifest['files'] if sha(root / ref['path']) != ref['sha256']]
assert not workspace_drift
save('final-source-readback-r001.json', {'captured_at': datetime.now(timezone.utc).isoformat(),
                                      'readback': source_checks, 'workspace_2545_drift': workspace_drift})

old_taxonomy = read(base / 'validation-observer-delta-r001/gap-taxonomy-r001.json')
taxonomy = []
for original in old_taxonomy['rows']:
    row = by_id[original['id']]
    predicate = next(item for item in row['predicate_results'] if item['predicate'] == original['predicate'])
    taxonomy.append({'trace_id': original['id'], 'predicate': original['predicate'],
                     'original_role_group': original['independent_role_group'],
                     'current_status': predicate['status'], 'current_gap_kind': predicate.get('gap_kind'),
                     'actual_source': predicate.get('actual_source'), 'check_predicate': predicate.get('check_predicate'),
                     'mapping': predicate.get('mapping'), 'reason': predicate.get('reason'),
                     'future_entry': predicate.get('future_entry'), 'applicability': predicate.get('applicability'),
                     'required_in_current_sequence': predicate.get('required_in_current_sequence', False)})
assert len(taxonomy) == 358 and len({item['trace_id'] for item in taxonomy}) == 116
save('gap-taxonomy-dispositions-r001.json', {
    'schema_version': 's049_gap_taxonomy_dispositions_v1',
    'original_inventory': {'predicates': 358, 'traces': 116, 'group_counts': old_taxonomy['group_counts']},
    'meaning': '原机械标签分轴及当前逐义务读回，不作为358个现行缺陷或产品新增分母',
    'current_status_counts': dict(Counter(item['current_status'] for item in taxonomy)),
    'current_gap_kind_counts': dict(Counter(item['current_gap_kind'] for item in taxonomy if item['current_status'] == 'not_observed')),
    'rows': taxonomy})

aliases = [row for row in rows if row['case_id'].startswith('S049-POSITIVE-') or row['case_id'] == 'S049-POST-ADOPT-ERRORS']
assert len(aliases) == 14
wrapper_ids = [trace['id'] for trace in registry['traces']
               if trace['parameters'].get('slot_id') in ['wrapper/candidate-handle', 'wrapper/old-handle-first',
                                                        'wrapper/old-handle-middle', 'wrapper/old-handle-last']]
assert len(wrapper_ids) == 8
wrapper_layers = [{'id': by_id[identity]['id'],
                   'delegate_entries': by_id[identity]['observations']['delegate_entry_count'],
                   'original_body_entries': by_id[identity]['observations']['original_dispose_body_entry_count'],
                   'sdk_destroy_count': by_id[identity]['observations'].get('target_sdk_destroy_count'),
                   'item_predicates': [value for value in by_id[identity]['predicate_results']
                                       if value['predicate'] in ['max_retryable_attempts', 'expected_fault_slot_attempts',
                                                                 'released_success_count_per_slot']],
                   'remaining_real_violations': by_id[identity]['violations']}
                  for identity in wrapper_ids]
findings = [
    {'id': 'S049-OD-F01', 'status': 'repair_candidate_waiting_independent_validation',
     'implemented': '捕获timer身份和running/destroyed标量，比较不重读before活对象。保留未知状态边界，实际同identity clear被拒绝。',
     'real_controls': 'observer-controls-r001.json', 'regression_controls': ['family-controls-r001.json', 'picture-controls-r001.json'],
     'scope': '8类实际prepare/触发枚举，4个已运行timer实际clear，其余4类该状态未创建running timer。真实wrapper+Thin原链共同覆盖，C2同helper及86正式行读回。'},
    {'id': 'S049-OD-F02', 'status': 'repair_candidate_waiting_independent_validation',
     'implemented': '撤除全U02无条件抹掉infinite见证，有限恢复具名check映射原政策。收集器接受有效见证，任一实际预算违例可使政策fail，跨run/source拒绝。',
     'mechanical_controls': ['observer-controls-r001.json', 'mapping-controls-r001.json'],
     'remaining': '当前生产同资源有限预算/终态/待调度量联合事实仍缺席，真实API/局部计数独立保留，infinite政策未知不由固定false代替。recordBoundedRecoveryCheck目前用于机械控制，实际vendorTrace记录已有计数及联合见证缺口，未来真实事实接线仍需核对。合成控制只证接线可达。',
     'u02': partition([trace['id'] for trace in registry['traces'] if trace['case_id'] == 'S049-U02'])},
    {'id': 'S049-OD-F03', 'status': 'repair_candidate_waiting_independent_validation',
     'implemented': '14原check别名、query/DEV/negative/regression共享表同源角色与矩阵接回，358/116逐义务分轴。wrapper delegate/body与真实SDK副作用分列，未来item三项预算/释放保持未知。',
     'alias_count': 14, 'aliases': [{'trace_id': row['id'], 'behavior': row['behavior_verdict'],
                                  'mapped': [item for item in row['predicate_results'] if item['predicate'] in ['customFilter', 'cleanup_errors']]}
                                 for row in aliases],
     'wrapper_layers': wrapper_layers, 'gap_taxonomy_ref': 'gap-taxonomy-dispositions-r001.json',
     'additional_observer_correction': 'rich-compare原驱动用缺席fixture.chart.resultMode作为oracle。现在从实际run前canonical捕获all并比较实际wire all，冻结expected preserved及fixture不变。targeted-r001旧伪fail保留，query-adapter-r003实际8通过。',
     'remaining': '未来owner/recovery/type结构、slider释放故障路径、TYPE legacy及私有vendor图继续按实际角色保留原义务。'}
]
save('finding-dispositions.json', {'schema_version': 's049_observer_repair_finding_dispositions_v2',
                                 'claim_ceiling': 'OD-F01–03集中修正候选，待root及独立Delta裁定', 'findings': findings})

summary = {
    'schema_version': 's049_observer_repair_results_v2',
    'claim_ceiling': '测试修正候选与驱动分类，待独立Delta，生产准入及CR/QAC/S049/Goal裁定由root处理',
    'archive': manifest['archive'], 'run_id': full['run_id'], 'test_source_fingerprint': full['test_source_fingerprint'],
    'denominators': {'case': 89, 'trace': 733, 'slot': 147, 'fixture': 51, 'resource_domain_trace': 377},
    'full_command': command, 'bridge_command': bridge_command,
    'current_s049_summary': {key: value for key, value in full.items() if key not in ['results', 'policy_coverage', 'test_source_refs']},
    'execution': dict(Counter(row['execution_verdict'] for row in rows)),
    'behavior': dict(Counter(row['behavior_verdict'] for row in rows)),
    'predicate_states': dict(Counter(item['status'] for row in rows for item in row.get('predicate_results', []))),
    'gap_kinds': dict(Counter(item.get('gap_kind') for row in rows for item in row.get('predicate_results', []) if item['status'] == 'not_observed')),
    'policy_coverage': full['policy_coverage'],
    'cases': cases, 'slots': slots, 'fixture_ids': fixtures,
    'trace_results': [{key: row.get(key) for key in ['id', 'case_id', 'fixture_id', 'fixture_sha256', 'execution_verdict',
                      'behavior_verdict', 'evidence_classification', 'expected_fingerprint', 'actual_fingerprint',
                      'violations', 'predicate_results', 'applicable_observation_gaps', 'policy_obligations', 'error']}
                      for row in rows],
    'resource_domain': partition(resource_ids), 'original139_partition': partition(original139),
    'original_gap_taxonomy': {'predicates': 358, 'traces': 116, 'disposition_ref': 'gap-taxonomy-dispositions-r001.json'},
    'source_preservation': source_checks,
    'classification_consistency': {'predicate_fail_without_violation': predicate_fail_without_violation, 'behavior_mismatches': behavior_mismatches},
    'current_c2': {'trace_count': 86, 'execution': dict(Counter(row['execution_verdict'] for row in bridge['results'])),
                   'behavior': dict(Counter(row['behavior_verdict'] for row in bridge['results'])),
                   'full_and_bridge_identity_execution_behavior_violations_differences': bridge_differences},
    'legacy52_execution_reuse': read(out / 'legacy52-reuse-r001.json'),
    'prepared_dependencies': manifest['prepared_dependencies'],
    'historical_runs': {'previous_final_archive': '0106fa4f332fe12176d98bdbb0eb893db4acec452bdf30f9de322b383f2ffbcf',
                        'previous_execution_base': '6dc73862d1e1dd36327d3bc7f873bbbf1f5e545ba6f59b8de83c5896c0bccbae',
                        'previous_full_run': '4311a8c2-844b-464e-b24d-a76a82121d3e',
                        'preserved': '原output-r001、独立报告及所有历史失败只读保留。旧1ed903/588分类、139分区、OOM、ENOBUFS和原伪fail未改写。'},
    'evidence_refs': [bound(path) for path in [out/'full-733-r001/stdout', out/'c2-original-limits-r001/stdout',
                    out/'baseline-bindings.json', out/'candidate-files.json', out/'finding-dispositions.json',
                    out/'observer-controls-r001.json', out/'family-controls-r001.json', out/'picture-controls-r001.json',
                    out/'mapping-controls-r001.json', out/'targeted-r001/results.json', out/'query-adapter-r003/results.json',
                    out/'gap-taxonomy-dispositions-r001.json', out/'legacy52-reuse-r001.json', out/'final-source-readback-r001.json']]
}
save('results.json', summary)
print(json.dumps({'run_id': full['run_id'], 'source': full['test_source_fingerprint'], 'behavior': summary['behavior'],
                  'execution': summary['execution'], 'resource377': summary['resource_domain']['behavior'],
                  'original139': summary['original139_partition']['behavior'], 'policy_unknown': full['policy_unobserved'],
                  'policy_failures': full['policy_failures'], 'taxonomy358': dict(Counter(item['current_status'] for item in taxonomy))}, ensure_ascii=False))
