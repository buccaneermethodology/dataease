import copy
import hashlib
import importlib.util
import json
from pathlib import Path

OUTPUT = Path(__file__).resolve().parent
BASE = OUTPUT.parent


def require(condition, message):
    if not condition:
        raise ValueError(message)


def sha_file(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def write_json(path, value):
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2) + '\n')


spec = importlib.util.spec_from_file_location('current_materializer', OUTPUT / 'materialize-r005.py')
materializer = importlib.util.module_from_spec(spec)
spec.loader.exec_module(materializer)
canonical_sha = materializer.canonical_sha
merge = materializer.merge
original = json.loads((BASE / 'cases-r004.json').read_text())
data = copy.deepcopy(original)
parent = json.loads((BASE / original['parent_ref']['path']).read_text())
old_registry = materializer.materialize(original, parent)
probe = json.loads((OUTPUT / 'creation-probe-r002.json').read_text())
picture_probe = next(row for row in probe['observations'] if row['label'] == 'picture-static-carousel-candidate')
picture_fixture = picture_probe['materialized_fixture']
fixture_sha = canonical_sha(picture_fixture)
fixture_id = 'F5-' + fixture_sha[:20]
static_definition = next(row for row in data['fixture_definitions']
                         if old_registry['materialized_fixtures'][row['id']]['selector'] == 'picture-group-static')
new_definition = copy.deepcopy(static_definition)
new_definition['id'] = fixture_id
new_definition['overrides']['creation_setup'] = picture_fixture['creation_setup']
new_definition['sha256'] = fixture_sha
data['fixture_definitions'].append(new_definition)
data['fixture_count'] = len(data['fixture_definitions'])


def shared_reference(table_name, prefix, value):
    digest = canonical_sha(value)
    reference = prefix + digest[:20]
    rows = data[table_name]
    existing = next((row for row in rows if row['id'] == reference), None)
    if existing is None:
        rows.append({'id': reference, 'sha256': digest, 'value': value})
    else:
        require(existing['sha256'] == digest, 'SHARED_TABLE_COLLISION')
    return reference


absence_steps = shared_reference('step_sequences', 'SEQ-', [
    '从原SFC owned-line caller创建轮播并实际采用，保持chart.type=line',
    '按真实可见和resume事件驱动轮播，逐帧观察背景与selection RAF均未创建',
    '确认真实column创建门不满足，不注入缺席资源的释放故障',
    '按原order调用真实handle.dispose与组件unmount，观察目标资源释放API调用为零',
    '保留同order legacy-bar正向故障轨迹及原两轮清理义务，独立核对后执行'
])
absence_ids = []
for trace in data['traces']:
    parameters = trace.get('parameters', {})
    slot_id = parameters.get('slot_id')
    if slot_id == 'picture/carousel-interval':
        trace['fixture_id'] = fixture_id
        trace['fixture_sha256'] = fixture_sha
        parameters['fixture_selector'] = 'picture-group-static'
    if slot_id in ['g2-owned/carousel-background-node', 'g2-owned/carousel-selection-raf']:
        counterpart = trace['id'].replace('S049-RESOURCE-G2-OWNED/', 'S049-RESOURCE-G2-LEGACY/').replace('/line-adopted-carousel/', '/bar-adopted-carousel/')
        require(any(row['id'] == counterpart for row in data['traces']), 'POSITIVE_COUNTERPART_MISSING')
        parameters['resource_applicability'] = 'conditional_absence'
        parameters['fault'] = None
        parameters['positive_counterpart_trace_ids'] = [counterpart]
        trace['steps_ref'] = absence_steps
        trace['expected_ref'] = shared_reference('expectations', 'EXP-', {
            'resource_applicability': 'conditional_absence', 'resource_created': False,
            'release_invocations': 0, 'fault_injected': False,
            'observed_chart_type': 'line', 'observed_owner': 'active_scope',
            'liveness': 'invalidated', 'no_new_generation_mutation': True,
            'positive_counterpart_trace_ids': [counterpart]
        })
        trace['failure_fingerprint'] = 'CONDITIONAL_RESOURCE_UNEXPECTEDLY_CREATED_OR_RELEASED'
        absence_ids.append(trace['id'])

data['inherit_fields'].remove('resource_slots')
data['resource_slots'] = copy.deepcopy(parent['resource_slots'])
for slot in data['resource_slots']:
    if slot['id'] == 'picture/carousel-interval':
        slot['fixture_selectors'] = ['picture-group-static']
    if slot['id'] in ['g2-owned/carousel-background-node', 'g2-owned/carousel-selection-raf']:
        slot['input_applicability'] = 'conditional_absence'
        slot['positive_counterpart_slot_id'] = slot['id'].replace('g2-owned/', 'g2-legacy/')
        slot['original_cleanup_obligation_retained'] = True
owned_case = next(case for case in data['cases'] if case['id'] == 'S049-RESOURCE-G2-OWNED')
owned_case['conditional_absence_trace_ids'] = absence_ids
owned_case['expectation_resolution'] = '每条trace使用其expected_ref；四条有源创建门缺席轨迹采用条件缺席oracle，其余原逐项释放oracle保持'

history = []
for name in ['resource-results-r003.json', 'resource-repair-results-r004.json', 'resource-repair-results-r005.json']:
    report = json.loads((BASE / 'test-resource-builder-output-r001' / name).read_text())
    history.append((name, report))
latest = {}
for name, report in history:
    for row in report['results']:
        latest[row['trace_id']] = (name, row)

matrix = []
for slot in data['resource_slots']:
    absence = slot.get('input_applicability') == 'conditional_absence'
    rows = []
    for trace_id in slot['trace_ids']:
        source, report = latest[trace_id]
        observation = report.get('observations') or {}
        records = observation.get('records') or []
        resource_observed = observation.get('resource_registered_before_action') is True or any(record.get('resource_present') for record in records)
        if slot['family'] in ['wrapper', 'filter-renderer']:
            resource_observed = resource_observed or observation.get('registered_before') is True or observation.get('calls', 0) > 0 or observation.get('real_child_ready') is True or observation.get('injected_failures', 0) > 0
        rows.append({'trace_id': trace_id, 'history_ref': 'test-resource-builder-output-r001/' + source,
                     'execution_verdict': report['execution_verdict'],
                     'resource_registration_observed': resource_observed,
                     'current_input_same': slot['id'] != 'picture/carousel-interval',
                     'claim_ceiling': '历史harness实际资源/调用观察，独立可信RED待核'})
    if absence:
        classification, evidence = 'conditional_absence', 'current_probe_and_source_gate'
    elif slot['slot'] == 'slider-pointerdown-off':
        classification, evidence = 'actual_creation_required', 'current_probe_registered_and_retained'
    elif slot['id'] == 'picture/carousel-interval':
        classification, evidence = 'actual_creation_required', 'current_probe_static_picture_timer'
    elif slot['id'] in ['richtext/setEdit-timer', 'richtext/editCursor-timer']:
        classification, evidence = 'actual_creation_required', 'driver_creation_release_mapping_gap'
    else:
        classification = 'actual_creation_required'
        evidence = 'historical_resource_registration_observed' if all(row['resource_registration_observed'] for row in rows) else 'driver_evidence_pending'
    matrix.append({'slot_id': slot['id'], 'classification': classification, 'evidence_class': evidence,
                   'source': slot['source'], 'fixture_selectors': slot['fixture_selectors'],
                   'creation_obligation_retained': True,
                   'positive_counterpart_slot_id': slot.get('positive_counterpart_slot_id'),
                   'traces': rows})
data['resource_slot_creation_matrix'] = matrix
data['input_rebaseline'] = {
    'version': 's049_runtime_creation_gate_delta_v1',
    'original_package': {'path': 'cases-r004.json', 'sha256': sha_file(BASE / 'cases-r004.json')},
    'accepted_design_ref': data['design_ref'], 'patch_ref': 'design-input-patch-r001.md',
    'review_identity': 'DE-EXEC-S049/design-r001', 'architecture_review_rounds_consumed': 3,
    'architecture_review_budget_reset': False, 'new_independent_architecture_review': False,
    'original_denominators': {'CR': 24, 'QAC': 11, 'sessions': 7},
    'unchanged_ids': {'case': 89, 'trace': 733, 'resource_slot': 147},
    'fixture_count_delta': {'before': 50, 'after': 51, 'reason': '只给picture轮播两trace新增显式静态模式fixture，旧50值保持'},
    'slider_missing_release_candidate_policy': {
        'allowed_slot_ids': ['g2-owned/slider-pointerdown-off', 'g2-legacy/slider-pointerdown-off'],
        'necessary_observations': ['原helper实际注册', '同target/callback/capture身份', '正确remove API observer已加载且阳性控制有效', '真实dispose与unmount按order完整完成', '原callback仍活跃', '匹配remove调用0', '无loader/定位/提前终止错误'],
        'injection_status': 'required_release_not_attempted', 'hit_count': 0,
        'exception_injected': False, 'before_effect_retry_proven': False,
        'other_unhit_injections': 'execution_error',
        'promotion': '独立Validator核证后才可计窄未解绑RED，不能声称异常注入/两轮重试'
    },
    'UNMANAGED': '原物化输入正确且逐字保持',
    'formal_733_execution': 'pending', 'real_54_regression': 'pending', 'production_admission': 'pending',
    'CR_QAC_Session_Goal_closed': False
}
data['materialization']['resolver_ref'] = {
    'path': 'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s049/input-rebaseline-output-r001/materialize-r005.py',
    'sha256': sha_file(OUTPUT / 'materialize-r005.py')
}
old_rows = {row['id']: row for row in old_registry['traces']}
new_registry = materializer.materialize(data, parent)
data['r004_trace_evolution'] = []
for trace in new_registry['traces']:
    old_trace = old_rows[trace['id']]
    changed = trace != old_trace
    disposition = 'unchanged'
    if trace['parameters'].get('slot_id') == 'picture/carousel-interval':
        disposition = 'reachable_static_picture_creation_input'
    elif trace['id'] in absence_ids:
        disposition = 'source_supported_owned_line_conditional_absence'
    data['r004_trace_evolution'].append({
        'old_trace_id': trace['id'], 'current_trace_id': trace['id'],
        'disposition': disposition, 'changed': changed,
        'old_fixture_id': old_trace['fixture_id'], 'current_fixture_id': trace['fixture_id'],
        'old_fixture_sha256': old_trace['fixture_sha256'], 'current_fixture_sha256': trace['fixture_sha256'],
        'old_expected_sha256': canonical_sha(old_trace['expected']),
        'current_expected_sha256': canonical_sha(trace['expected']),
        'argv_unchanged': old_trace['argv'] == trace['argv']
    })
new_registry = materializer.materialize(data, parent)
data['materialized_registry_sha256'] = canonical_sha(new_registry['traces'])
data['materialized_fixtures_sha256'] = canonical_sha(new_registry['materialized_fixtures'])
require(len(data['traces']) == 733 and len(data['cases']) == 89, 'IDENTITY_DENOMINATOR')
write_json(BASE / 'cases-r005.json', data)
print(json.dumps({'cases': 89, 'traces': 733, 'fixtures': 51, 'changed_traces': sum(row['changed'] for row in data['r004_trace_evolution']), 'registry_sha256': data['materialized_registry_sha256']}))
