import hashlib
import json
import sys
from pathlib import Path

OUTPUT = Path(__file__).resolve().parent
BASE = OUTPUT.parent
ROOT = BASE.parents[4]
if sys.flags.optimize:
    raise RuntimeError('OPTIMIZED_PYTHON_FORBIDDEN')


def require(condition, message):
    if not condition:
        raise ValueError(message)


def read_json(path):
    return json.loads(path.read_text())


def write_json(path, value):
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2) + '\n')


def reference(path):
    return {'path': str(path.relative_to(ROOT)), 'sha256': hashlib.sha256(path.read_bytes()).hexdigest()}


data = read_json(BASE / 'cases-r005.json')
registry = read_json(OUTPUT / 'materialized-registry-r005.json')
probe = read_json(OUTPUT / 'creation-probe-r002.json')
check = read_json(OUTPUT / 'semantic-check-r005.json')
evolution = data['r004_trace_evolution']
trace_rows = {trace['id']: trace for trace in registry['traces']}
confirmed = []
for row in evolution:
    if not row['changed']:
        continue
    trace = trace_rows[row['current_trace_id']]
    picture = trace['parameters']['slot_id'] == 'picture/carousel-interval'
    confirmed.append({
        **row, 'original_cr_ids': ['CR-07'], 'original_qac_ids': ['QAC-04', 'QAC-08'],
        'classification': 'frozen_creation_input_conflict',
        'source_gate': '非编辑/threshold=false/非空urlList/carousel.enable=true' if picture else 'owned caller仅line，背景仅column，selection RAF仅column或含柱mix',
        'current_probe_label': 'picture-static-carousel-candidate' if picture else 'g2-owned-carousel-creation',
        'actual_creation_result': 'created' if picture else 'conditional_absence',
        'current_expected_ref': next(item for item in data['traces'] if item['id'] == trace['id'])['expected_ref'],
        'positive_counterpart_trace_ids': trace['parameters'].get('positive_counterpart_trace_ids', []),
        'scope_delta': '实际输入前提纠正并完整保留旧原义务；待独立原意/可达性核证',
        'production_support_added': False, 'independent_validation': 'pending'
    })
slider = []
for row in probe['observations']:
    if row['classification'] != 'required_release_not_attempted_candidate':
        continue
    trace_id = row['trace_ids'][0]
    slider.append({
        'trace_id': trace_id, 'classification': 'created_resource_required_release_not_attempted_candidate',
        'fixture_steps_oracle_argv_unchanged': True,
        'registered_target_count': row['registered_target_count'],
        'same_target_callback_capture_proven': row['registration_identity_valid'],
        'dispose_unmount_completed': row['dispose_and_unmount_completed'],
        'matching_remove_calls_before_control': row['matching_remove_api_attempts_before_control'],
        'retained_callbacks_before_control': row['retained_original_callback_count_before_control'],
        'remove_api_positive_control': row['remove_api_observer_positive_control_after_measurement'],
        'injection': row['injection'], 'before_effect_retry_proven': False,
        'promotion': '仅独立核证后可计未解绑窄RED，缺装载/定位/完整处置证据继续execution_error'
    })
driver_gaps = []
for slot in registry['resource_slots']:
    if slot['id'] not in ['richtext/setEdit-timer', 'richtext/editCursor-timer']:
        continue
    driver_gaps.append({
        'slot_id': slot['id'], 'trace_ids': slot['trace_ids'],
        'classification': 'driver_creation_release_mapping_gap',
        'source': slot['source'], 'current_alias': 'clearTimeout(paragraphTimer)',
        'actual_creation': '原setEdit的无句柄setTimeout' if slot['id'] == 'richtext/setEdit-timer' else '原editCursor的无句柄setTimeout(...,100)',
        'input_change': False, 'original_obligation_preserved': True,
        'owner': 'S049 resource Builder',
        'next': '用原函数/事件建立对应timer并观测准确资源身份与处置/失效，保留旧alias结果，不能把paragraphTimer命中当成此slot证明',
        'runtime_counterexample': 'pending', 'acceptance': 'pending'
    })
dispositions = {
    'schema_version': 's049_input_rebaseline_dispositions_v1', 'card': reference(BASE / 'input-rebaseline-package-r001/card.json'),
    'authority': reference(BASE / 'input-rebaseline-intake-r001.md'),
    'six_input_corrections': confirmed,
    'four_slider_counterexample_candidates': slider,
    'driver_mapping_gaps': driver_gaps,
    'all_147_slot_classifications': data['resource_slot_creation_matrix'],
    'unchanged_UNMANAGED_trace_ids': [trace['id'] for trace in registry['traces'] if trace['case_id'] == 'S049-OWNER-UNMANAGED'],
    'other_creation_gate_survey': [
        {'family': 'map', 'kind': 'driver_inflight_timing', 'inputs_unchanged': True, 'actions': ['原prepare进入500ms窗口', '真实ready timer/listener登记后取消'], 'basis': '历史r003-r005实际records中resource_present'},
        {'family': 's2', 'kind': 'driver_inflight_timing', 'inputs_unchanged': True, 'actions': ['原strict render/layout等待', '采用后原render/initScroll'], 'basis': '历史r003-r005实际登记及before-effect命中'},
        {'family': 'picture', 'kind': 'driver_inflight_timing_or_additive_setup', 'inputs_unchanged_except_carousel': True, 'actions': ['原prepare图片等待', 'preview/active下真实refresh配置创建innerRefreshTimer'], 'basis': '历史r003-r005资源记录；carousel两条另修正'},
        {'family': 'richtext', 'kind': 'driver_inflight_timing_and_two_mapping_gaps', 'inputs_unchanged': True, 'actions': ['原prepare等待SetContent/init', '原active触发field channel'], 'basis': '历史资源记录；setEdit/editCursor另列driver gap'},
        {'family': 'g2', 'kind': 'actual_creation_and_two_conditional_absence_slots', 'inputs_unchanged': True, 'actions': ['真实adapter/可见/resume/拖动事件'], 'basis': '历史资源登记及本轮line/bar对照'},
        {'family': 'wrapper/filter-renderer', 'kind': 'actual_function_handles_receivers_and_timer', 'inputs_unchanged': True, 'basis': '历史原wrapper函数calls/receiver登记/真实child ready与故障入口观察'}
    ],
    'preserved_policies': ['采用/补偿及私有owner token', 'G-OWNER/G-SAVE/G-WRITE', 'compensationEdit与保存事实独立', '147原slot义务', '已接受adapter版本与有界清理', 'DEV/权限及原回归'],
    'review_identity': 'DE-EXEC-S049/design-r001', 'architecture_review_round': 3,
    'architecture_review_budget_reset': False,
    'independent_input_validation': 'pending', 'formal_733_RED': 'pending',
    'real_54_regression': 'pending', 'production_admission': 'pending', 'CR_QAC_Session_Goal_closed': False
}
write_json(OUTPUT / 'dispositions-r001.json', dispositions)

card = read_json(BASE / 'input-rebaseline-package-r001/card.json')
preserved = []
for row in card['base_context_refs']:
    current = reference(ROOT / row['path'])
    require(current['sha256'] == row['sha256'], 'CARD_BOUND_SOURCE_DRIFT:' + row['path'])
    preserved.append(current)
output_refs = [reference(OUTPUT / name) for name in [
    'materialize-r005.py', 'prepare-r005.py', 'audit-r005.py', 'run-checks-r001.py',
    'creation-probe-r001.mjs', 'creation-probe-r001.json',
    'creation-probe-r002.mjs', 'creation-probe-r002.json',
    'absence-release-probe-r001.mjs', 'absence-release-probe-r001.json',
    'dispositions-r001.json', 'materialized-registry-r005.json',
    'semantic-check-r005.json', 'exact-delta-r005.json', 'all-733-argv-r005.json', 'commands-r001.json'
]]
source_trace = {
    'schema_version': 'de_quality_s049_source_trace_v5', 'lane': 'design', 'mode': 'runtime_creation_input_rebaseline',
    'card': reference(BASE / 'input-rebaseline-package-r001/card.json'),
    'intake': reference(BASE / 'input-rebaseline-intake-r001.md'),
    'accepted_design': reference(BASE / 'design-r003.md'),
    'design_input_patch': reference(BASE / 'design-input-patch-r001.md'),
    'previous_package': reference(BASE / 'cases-r004.json'),
    'previous_source_trace': reference(BASE / 'source-trace-r004.json'),
    'current_package': reference(BASE / 'cases-r005.json'),
    'inheritance_parent': reference(BASE / data['parent_ref']['path']),
    'review_identity': 'DE-EXEC-S049/design-r001', 'architecture_review_round': 3,
    'architecture_review_budget_reset': False, 'new_architecture_semantic_review': False,
    'counts': {'cases': 89, 'traces': 733, 'resources': 147, 'fixtures': 51,
               'previous_fixtures_preserved': 50, 'changed_traces': 6, 'unchanged_traces': 727,
               'conditional_absence_traces': 4, 'slider_unmodified_candidate_traces': 4,
               'driver_mapping_gap_slots': 2, 'negative_controls_rejected': 13},
    'materialized_registry_sha256': data['materialized_registry_sha256'],
    'materialized_fixtures_sha256': data['materialized_fixtures_sha256'],
    'fixture_definitions': [{'id': row['id'], 'sha256': row['sha256']} for row in data['fixture_definitions']],
    'all_733_identity_order_argv_and_child_argv_preserved': True,
    'old_50_fixture_values_preserved': True,
    'inherit_fields_before': read_json(BASE / 'cases-r004.json')['inherit_fields'],
    'inherit_fields_current': data['inherit_fields'],
    'resource_slots_explicit_delta': '原表147行保留身份，仅picture selector及owned两slot适用性/对应字段有差异',
    'old_r002_evolution_and_inherited_policies_preserved': True,
    'probe_sources_current_used': probe['harness_start_sources'],
    'probe_sources_start_end_equal': True,
    'probe_boundaries': probe['sdk_dom_boundary'],
    'designer_self_checks': output_refs,
    'card_bound_sources_preserved': preserved,
    'claim_ceiling': '六条窄输入纠正及实际创建/条件缺席与slider候选反例，等待独立输入核证',
    'r005_formal_traces_executed': 0, 'formal_733_RED': 'pending', 'real_54_regression': 'pending',
    'production_admission': 'pending', 'Goal': 'pending', 'CR_QAC_Session_Goal_closed': False
}
write_json(BASE / 'source-trace-r005.json', source_trace)
readback = {
    'schema_version': 's049_input_rebaseline_handoff_readback_v1',
    'deliverables': [reference(BASE / name) for name in ['design-input-patch-r001.md', 'cases-r005.json', 'source-trace-r005.json']],
    'materializer': reference(OUTPUT / 'materialize-r005.py'),
    'dispositions': reference(OUTPUT / 'dispositions-r001.json'),
    'probe': reference(OUTPUT / 'creation-probe-r002.json'),
    'absence_release_probe': reference(OUTPUT / 'absence-release-probe-r001.json'),
    'registry_sha256': data['materialized_registry_sha256'],
    'fixtures_sha256': data['materialized_fixtures_sha256'],
    'summary': check['summary'], 'negative_controls_rejected': check['negative_control_count'],
    'changed_traces': 6, 'old_50_fixtures_preserved': True,
    'independent_input_validation': 'pending', 'production_admission': 'pending', 'Goal': 'pending'
}
write_json(OUTPUT / 'readback-r001.json', readback)
print(json.dumps(readback, ensure_ascii=False))
