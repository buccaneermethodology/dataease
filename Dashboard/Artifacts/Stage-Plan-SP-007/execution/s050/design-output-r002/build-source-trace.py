import copy
import datetime
import hashlib
import json
from pathlib import Path

root = Path.cwd()
session = root / 'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s050'
out = session / 'design-output-r002'


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def canonical_sha(value):
    encoded = json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(',', ':')).encode()
    return hashlib.sha256(encoded).hexdigest()


def ref(path):
    return {'path': str(path.relative_to(root)), 'serialization': 'raw_bytes', 'sha256': sha(path)}


previous = json.loads((session / 'cases-r001.json').read_text())
current = json.loads((session / 'cases-r002.json').read_text())
previous_trace = json.loads((session / 'source-trace-r001.json').read_text())
probe = json.loads((out / 'probe-index-r002.json').read_text())
assert probe['all_targets_observed']
assert probe['case_ref']['sha256'] == sha(session / 'cases-r002.json')

old_manifest = json.loads((session / 'design-output-r001/delivery-manifest-r001.json').read_text())
preservation = []
for row in old_manifest['files']:
    path = root / row['path']
    actual = sha(path)
    assert actual == row['sha256'], row['path']
    preservation.append({'path': row['path'], 'serialization': 'raw_bytes', 'sha256': actual, 'unchanged': True})
assert sha(session / 'design-output-r001/delivery-manifest-r001.json') == 'c50c36ac6431613d0976d71f5dd0999949511a81f13ad37df2c50ba3de782221'

sources = copy.deepcopy(previous_trace['sources'])
for row in sources:
    assert sha(root / row['path']) == row['sha256'], row['path']
    row['digest_serialization'] = 'raw_bytes'
    if row['snapshot']:
        assert sha(root / row['snapshot']) == row['sha256']
card = json.loads((session / 'design-package-r002/card.json').read_text())
known_paths = {row['path'] for row in sources}
extra_paths = {row['path'] for row in card['base_context_refs']}
workflow_manifest = json.loads((session / 'design-package-r002/manifest.json').read_text())
extra_paths.update(row['path'] for row in workflow_manifest['files'])
for row in workflow_manifest['files']:
    assert row['digest']['serialization'] == 'raw_bytes'
    assert sha(root / row['path']) == row['digest']['value']
assert workflow_manifest['card_digest']['serialization'] == 'canonical_json'
assert workflow_manifest['card_digest']['value'] == canonical_sha(card)
extra_paths.update(str((session / name).relative_to(root)) for name in [
    'pre-review-probes-r001/review-array-phases.mjs',
    'pre-review-probes-r001/array-phases-result.json',
    'design-package-r001/card.json',
    'design-card-r001.json',
    'design-package-r002/card.json',
    'design-card-r002.json',
    'design-package-r002/manifest.json',
    'design-package-r002/seal.json',
    'design-package-r002/spec.json'
])
extra_paths.add('core/core-frontend/src/custom-component/v-query/cascade-utils.ts')
for name in sorted(extra_paths - known_paths):
    path = root / name
    sources.append({'id': 'S050-R002-SRC-' + str(len(sources) + 1), 'path': name, 'sha256': sha(path), 'digest_serialization': 'raw_bytes', 'role': 'r002修订及独立反馈增量读集', 'snapshot': None})

categories = ['cases', 'integration_cases', 'async_traces', 'tool_cases', 'controls']
old_rows = {row['id']: (category, row) for category in categories for row in previous[category]}
new_rows = {row['id']: (category, row) for category in categories for row in current[category]}
assert set(old_rows) == set(new_rows) and len(old_rows) == 235
semantic_ids = {row['id'] for row in current['evolution_r002']['changed_existing']}
evolution = []
for identity, (category, before) in old_rows.items():
    after = new_rows[identity][1]
    if category == 'cases':
        stripped = copy.deepcopy(after)
        assert stripped.pop('fixture_digest_serialization') == 'canonical_json'
        assert stripped == before
        kind = 'serialization_metadata_only'
    elif identity in semantic_ids:
        kind = 'trace_input_or_oracle_repair'
    else:
        assert before == after
        kind = 'identical'
    evolution.append({'id': identity, 'category': category, 'before': {'serialization': 'canonical_json', 'sha256': canonical_sha(before)}, 'after': {'serialization': 'canonical_json', 'sha256': canonical_sha(after)}, 'change_kind': kind})

card_bindings = []
for name in ['design-package-r001/card.json', 'design-card-r001.json', 'design-package-r002/card.json', 'design-card-r002.json']:
    path = session / name
    value = json.loads(path.read_text())
    card_bindings.append({'path': str(path.relative_to(root)), 'raw_bytes': {'sha256': sha(path)}, 'canonical_json': {'sha256': canonical_sha(value)}, 'consumer': 'lane_task_card expected及manifest.card_digest消费canonical_json；seal逐文件值及manifest.files[].digest按其声明的raw_bytes消费'})
assert card_bindings[0]['canonical_json'] == card_bindings[1]['canonical_json']
assert card_bindings[2]['canonical_json'] == card_bindings[3]['canonical_json']
assert card_bindings[2]['canonical_json']['sha256'] == 'fe1fac2a735fab24cbb5ea6f49c0432a55e8c52fc7fec30697f53da35c5570f2'

findings = [
    {'id': 'S050-PR1-F01', 'disposition': '已修订待独立Delta复核', 'case_ids': ['S050-ASYNC-supported-no-default'], 'change': '真实bootstrap后pick A再refresh，模型design缺默认键，独立capture固定；三种configuration_overrides均真实重放', 'evidence': ['no-default.stdout', 'optional-filter-absent.stdout', 'display-format-absent.stdout'], 'same_family': '九条共享轨迹的given/init来源及三种configuration_overrides核对；只有no-default需要建立A事件'},
    {'id': 'S050-PR1-F02', 'disposition': '已修订待独立Delta复核', 'case_ids': ['S050-ASYNC-dataset-filter-change-success', 'S050-ASYNC-dataset-filter-change-failure'], 'change': '仅两个身份使用parent→q1链；上游UP-A→UP-B，完整请求输入字面oracle先判，再判旧核对成功/失败无应用', 'evidence': ['upstream-success.stdout', 'upstream-failure.stdout'], 'same_family': '37条组件适配的事件目标和currentObservationInput来源复核，其余单节点及isFromRemote守卫轨迹分别保持其原输入'},
    {'id': 'S050-PR1-F03', 'disposition': '已修订待独立Delta复核', 'new_case_ids': [row['id'] for row in current['compatibility_cases']], 'change': '42跨数组/阶段、3整体空转换、10五入口原型/共享引用兼容输入；共同core全数组按阶段校验', 'evidence': ['probe-compatibility-result-r002.json'], 'same_family': '三个模式全condition/node数组及plan/directory；五入口null原型与无循环共享引用'},
    {'id': 'S050-PR1-F04', 'disposition': '已澄清待独立Delta复核', 'change': '卡与fixture对象canonical_json、文件与seal raw_bytes分列；按消费方同规则重算', 'evidence': ['source-trace-r002.json /card_bindings', 'cases-r002.json /digest_contract']},
    {'id': 'S050-PR1-F05', 'disposition': '已具体化待独立Delta复核', 'case_ids': [row['id'] for row in current['async_traces'] if row['id'].startswith('S050-ASYNC-unsupported-')], 'change': '十二独立legacy字面投影、合法configure回调增量、旧响应快照no-op、新remote请求结算及mobile Popup props', 'evidence': [row['stdout'] for row in probe['runs'] if row['id'].startswith('legacy-')], 'same_family': '十二个支持守卫的实际事件目标与受支持历史缺键变体分别核定'}
]
connections = copy.deepcopy(previous_trace['connections'])
for connection in connections:
    if connection['id'] == 'S050-C-SFC-ENUM':
        connection['connection_state'] = 'r002本轮18条真实SFC轨迹通过，正式60条完整入口待实施'
        connection['evidence'] = ['design-output-r002/probe-index-r002.json']
    elif connection['id'] == 'S050-C-MODEL-DIFF':
        connection['connection_state'] = 'r002本轮4条共享子协议投影通过，模型/SFC单侧坏变异各由目标断言拒绝'
        connection['evidence'] = ['design-output-r002/sfc-healthy.stdout', 'design-output-r002/no-default.stdout', 'design-output-r002/optional-filter-absent.stdout', 'design-output-r002/display-format-absent.stdout', 'design-output-r002/model-mutant.stderr', 'design-output-r002/sfc-mutant.stderr']
suggested_scope = copy.deepcopy(previous_trace['proposed_builder_scope'])
suggested_scope['frozen_exclusions'] += ['design-r002.md', 'cases-r002.json', 'source-trace-r002.json', 'design-output-r002/']
report = {
    'schema_version': 'de_quality_s050_source_trace_v2',
    'session_id': 'DE-EXEC-S050',
    'at': datetime.datetime.now(datetime.timezone.utc).isoformat(),
    'mode': 'delta',
    'parent': ref(session / 'source-trace-r001.json'),
    'parent_delivery_manifest': ref(session / 'design-output-r001/delivery-manifest-r001.json'),
    'review_identity': {'artifact_identity': 'DE-EXEC-S050', 'previous_round': 1, 'next_round': 2, 'max_rounds': 3, 'independent_status': '待同身份第2轮Delta预审'},
    'workflow_package': {'path': str((session / 'design-package-r002').relative_to(root)), 'sealed_input_count': len(workflow_manifest['files']), 'card_digest_serialization': workflow_manifest['card_digest']['serialization'], 'file_digest_serialization': 'manifest.files[].digest.serialization各自声明，当前61份均raw_bytes', 'check_argv': ['python3', '.codex/skills/sge-governed-checkpoints/scripts/workflow_entry.py', 'check', '--repo', str(root), '--bundle', str((session / 'design-package-r002').relative_to(root))], 'check_observed': 'pass'},
    'card_bindings': card_bindings,
    'digest_contract': current['digest_contract'],
    'sources': sources,
    'caller_matrix': previous_trace['caller_matrix'],
    'connections': connections,
    'original_regression_fixtures': previous_trace['original_regression_fixtures'],
    'findings_disposition': findings,
    'case_evolution': evolution,
    'new_compatibility_ids': [row['id'] for row in current['compatibility_cases']],
    'counts': {'original': 235, 'original_identical': 61, 'original_metadata_only': 159, 'original_trace_repaired': 15, 'compatibility_added': 55, 'total': 290},
    'frozen_cases': ref(session / 'cases-r002.json'),
    'fixture_files': [ref(session / 'design-output-r001/fixtures-r001.json'), ref(out / 'fixtures-compatibility-r002.json')],
    'probe_index': ref(out / 'probe-index-r002.json'),
    'probe_summary': {'runs': 23, 'distinct_sfc_trace_ids': 18, 'single_side_controls': 2, 'public_functions': {'total': 159, 'passed': 143, 'failed': 16}, 'integration': {'total': 4, 'passed': 3, 'failed': 1}, 'compatibility': {'total': 55, 'passed': 55}, 'stage_mutant_killed': 6, 'formal_full_60_trace_harness': '待实施'},
    'r001_preservation': preservation,
    'entry_sources_preserved': ref(session / 'entry-source-manifest-r001.json'),
    'source_before_reuse': ref(session / 'design-output-r001/source-before-manifest-r001.json'),
    'suggested_builder_scope': suggested_scope,
    'registry_plan': previous_trace['registry_plan'],
    'state_preserved': {'closed_CR': 14, 'closed_QAC': ['QAC-02', 'QAC-04'], 'goal_status': 'active'},
    'scope_delta_candidates': [],
    'execution_notes': [
        {'kind': 'CLI参数更正', 'detail': 'workflow_entry check依次尝试相对repo和绝对bundle不符合CLI路径规则；最终使用绝对repo和repo内相对bundle返回pass。'},
        {'kind': '自有生成器更正', 'detail': '扩展配置覆盖时一次Python多行字符串语法错误，已修正；wrapper生成失败即终止，最终23组重跑。'},
        {'kind': '自有移动端seam更正', 'detail': '动态import的mock namespace缺互操作标记，Vue未得到可渲染Popup；自有mock补__esModule，保持原移动端props oracle，最终重跑通过。'}
    ],
    'handoff': '三件及probe索引交齐后停写；原预审反馈待独立Reviewer裁决，Builder准入由root后续匹配'
}
(session / 'source-trace-r002.json').write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n')
print(json.dumps({'sources': len(sources), 'parent_delivery_files_preserved': len(preservation), 'counts': report['counts'], 'card_canonical_json': card_bindings[2]['canonical_json']}, ensure_ascii=False))
