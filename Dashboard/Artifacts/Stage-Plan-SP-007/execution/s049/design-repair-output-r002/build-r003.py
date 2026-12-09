import copy
import hashlib
import json
from pathlib import Path

root = Path.cwd()
out = root / 'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s049'
work = out / 'design-repair-output-r002'
module = {'__name__': 's049_materializer_library'}
exec(compile((work / 'materialize-r003.py').read_text(), 'materialize-r003.py', 'exec'), module)
sha_value = module['canonical_sha']
merge = module['merge']
parent = json.loads((out / 'cases-r002.json').read_text())
cases = copy.deepcopy(parent['cases'])
by_case = {c['id']: c for c in cases}
audit = json.loads((out / 'pre-review-output-r002/structural-audit-r002.json').read_text())


def file_ref(path):
    return {'path': str(path), 'sha256': hashlib.sha256((root / path).read_bytes()).hexdigest()}


def write(name, value):
    (out / name).write_text(json.dumps(value, ensure_ascii=False, indent=2) + '\n')


base = copy.deepcopy(parent['fixtures']['base'])
base.update({'initial_owner': {'dirty': False, 'saveActive': True, 'phase': 'open',
                              'pending_count': 0, 'unknown_count': 0},
             'saveActive': True, 'dataPrepareState': True,
             'environment': {'DEV': True, 'flag': 'true', 'permissions': {
                 'read-source': 'allow', 'read-dataset': 'allow', 'edit-target': 'allow'}},
             'request_context': {'linkageFilters': [], 'drill': []},
             'response_flags': {'drill': False},
             'save_setup': {'kind': 'none'},
             'materialization_contract': '初始化后只读核对这些物化字段，不能按case/trace暗中改值'})
templates = [{'id': 'base', 'value': base}]
catalog = {}


def canonical_selector(name):
    return {'wrapper-s2': 's2', 'picture-group': 'picture-group-queried'}.get(name, name)


def selector_value(selector):
    raw_selector = selector
    method = selector.startswith('method:')
    selector = selector.removeprefix('method:')
    if selector in ['s2', 'table-info', 's2-sdk']:
        library, renderer, chart_type = 's2', 'ChartComponentS2', 'table-info'
    elif selector == 'indicator':
        library, renderer, chart_type = 'indicator', 'DeIndicator', 'indicator'
    elif selector in ['rich-text', 'tinymce']:
        library, renderer, chart_type = 'rich-text', 'DeRichTextView', 'rich-text'
    elif selector.startswith('picture-group'):
        library, renderer, chart_type = 'picture-group', 'DePictureGroup', 'picture-group'
    elif selector in ['l7', 'l7-scene'] or selector in ['map-flow', 'map-heat', 'map-symbolic', 'map-flow-before-500ms']:
        library, renderer = 'l7', 'ChartComponentG2Plot'
        chart_type = {'map-heat': 'heat-map', 'map-symbolic': 'symbolic-map'}.get(selector, 'flow-map')
    elif selector in ['l7plot', 'map-polygon', 'bubble-map-polygon', 'map-point', 'bubble-map-point']:
        library, renderer = 'l7plot', 'ChartComponentG2Plot'
        chart_type = 'bubble-map' if selector.startswith('bubble') else 'map'
    elif selector == 'first-party-composite':
        library, renderer, chart_type = None, None, None
    else:
        assert selector in ['g2', 'g2-sdk'] or selector.startswith(('bar', 'line')), selector
        library, renderer, chart_type = 'g2', 'ChartComponentG2Plot', 'line' if selector.startswith('line') else 'bar'
    metadata_kind = 'g2' if library in ['g2', 'l7', 'l7plot'] else library
    static = selector == 'picture-group-static'
    value = {'selector': raw_selector, 'entry_kind': 'method' if method else 'renderer',
        'library': library, 'renderer': None if method else renderer,
        'chart': {'id': 'chart-target', 'type': chart_type,
                  'render': 'custom' if library in ['indicator', 'rich-text', 'picture-group'] else 'antv',
                  'tableId': 'dataset', 'customAttr': {'basicStyle': {'tablePageStyle': 'general'}},
                  'senior': {'threshold': {'enable': not static}} if library == 'picture-group' else {}},
        'query': {'kind': 'static-picture' if static else 'queried', 'logical_calls': 0 if static else 1},
        'metadata': {'kind': metadata_kind, 'drillFilters': []},
        'features': {'assist': selector.endswith('-assist'), 'tiled': selector.endswith('-tiled'),
                     'paginated': selector.endswith('-paginated'), 'slider_drag': selector.endswith('-slider-drag'),
                     'adopted_carousel': selector.endswith('-adopted-carousel'),
                     'map_prewarmed': library in ['l7', 'l7plot']}}
    if metadata_kind == 'g2':
        value['metadata'].update({'publishOrigin': True, 'originData': {'fields': [], 'data': []}})
    if library == 's2':
        value['metadata'].update({'publishPure': True, 'pageInfo': {'pageSize': 20}, 'instance_required': True})
    if library == 'rich-text':
        value['metadata'].update({'fields': [{'id': 'city', 'deType': 0}], 'innerType': 'rich-text', 'render': 'custom'})
        value['chart']['yAxis'] = [{'id': 'metric', 'compareCalc': {'type': 'none'}}]
    if library == 'picture-group':
        value['metadata'].update({'queried': not static, 'fields': [{'id': 'city', 'deType': 0}] if not static else []})
    if method:
        value['query']['logical_calls'] = 0
        value['method_adapter'] = selector
    return value


def ensure_selector(selector):
    selector = canonical_selector(selector)
    if selector not in catalog:
        catalog[selector] = selector_value(selector)
        templates.append({'id': 'selector:' + selector, 'value': catalog[selector]})
    return selector


compensation_policy = {
    'normal_no_foreign_guard_change': 'restore_exact_own_edit_delta_and_original_dirty',
    'same_owner_save_facts_changed_and_document_changed': {'compensation_edit_count': 1,
        'generation_delta_at_compensation': 1, 'dirty_after_compensation': True},
    'replaced_owner': {'compensation_edit_count': 0, 'new_owner_unchanged': True},
    'no_document_change': {'compensation_edit_count': 0, 'owner_state': 'current_facts_preserved'},
    'save_facts_preserved': ['pending', 'unknown', 'sent', 'saveSeq', 'ACK', 'scope', 'overlap'],
}
for cid in ['S049-U01', 'S049-OWNER-FOREIGN-EDIT']:
    c = by_case[cid]
    for key in ['owner_state', 'owner_dirty', 'foreign_generation_or_new_session']:
        c['expected'].pop(key, None)
    c['expected']['owner_policy'] = compensation_policy
    c['expected']['save_facts'] = 'preserve_current_save_facts_independently_of_document_mark'
    c['parent_revision'] = 'cases-r002.json'
off_case = by_case['S049-OWNER-PREPARE-OFF']
off_case['given'] = 'dataPrepareState=false，其他前提与普通s2采用一致'
off_case['when'] = '调用真实recordSnapshotCache，观察no-op，W18/W19/W20不安装故障注入'
off_case['expected'] = {'write_counts': {'W18': 0, 'W19': 0, 'W20': 0},
    'owner_and_snapshot_cache': 'equal_before', 'injected_fault_hits': 0,
    'otherwise_eligible_adoption': True, 'settlements': 1}
off_case['failure_fingerprint'] = 'DISABLED_SNAPSHOT_WRITES_OR_PHANTOM_FAULT'
unmanaged_case = by_case['S049-OWNER-UNMANAGED']
unmanaged_case['given'] = 'saveActive=false且dataPrepareState=true，owner mark无写入，snapshot缓存仍可写'

rows = []
evolution = []
for original in parent['traces']:
    row = copy.deepcopy(original)
    cid = row['case_id']
    if cid == 'S049-OWNER-PREPARE-OFF':
        target = 'S049-OWNER-PREPARE-OFF/snapshot-noop'
        evolution.append({'old_trace_id': row['id'], 'current_trace_id': target,
                          'reason': 'dataPrepareState=false时三个写点均不存在，合并为一次真实no-op观察'})
        if any(t['id'] == target for t in rows):
            continue
        row.update({'id': target, 'variant_id': 'snapshot-noop', 'expected': copy.deepcopy(off_case['expected']),
            'steps': ['物化并核对dataPrepareState=false', '调用真实recordSnapshotCache(calcData,chart-target)',
                      '观察W18/W19/W20实际写计数均0，无故障注入', '核对owner/cache不变并观察其余采用结果']})
        row['parameters'] = {'injected_write_fault': False, 'observed_noop_sites': ['W18', 'W19', 'W20']}
    elif cid == 'S049-OWNER-UNMANAGED' and row['variant_id'] == 'after-W18':
        target = 'S049-OWNER-UNMANAGED/mark-noop'
        evolution.append({'old_trace_id': row['id'], 'current_trace_id': target,
                          'reason': '无saveActive时mark调用可达但私有编辑字段不写，改为no-op观察'})
        row.update({'id': target, 'variant_id': 'mark-noop',
                    'expected': {'owner_write_counts': {'editGeneration': 0, 'dirty': 0},
                                 'snapshot_cache_delta': 1, 'mark_result': False},
                    'steps': ['核对saveActive=false/dataPrepareState=true', '调用真实snapshot action',
                              '观察owner mark返回false/字段不写，W19/W20各发生1次，未安装W18写故障']})
        row['parameters'] = {'injected_write_fault': False, 'observed_noop_site': 'W18'}
    else:
        evolution.append({'old_trace_id': row['id'], 'current_trace_id': row['id'],
                          'reason': '保留trace身份，修订物化fixture及受影响补偿oracle'})
    if cid in ['S049-U01', 'S049-OWNER-FOREIGN-EDIT']:
        e = row['expected']
        for key in ['owner_dirty', 'owner_state']:
            e.pop(key, None)
        e['owner_policy'] = compensation_policy
        e['save_facts'] = 'equal_current_save_facts_after_event'
        event = row.get('parameters', {}).get('event')
        if event in ['settle-success-clean', 'save-success']:
            e.update({'compensation_edit_count': 1, 'generation_delta_at_compensation': 1,
                      'dirty_after_compensation': True, 'ack_capture_vs_current_document': 'different',
                      'save_facts_preserved': True})
            row['steps'] = ['执行到指定W点，临时文档城市=北京',
                '真实capture当前北京意图、markSent、同步settle success并核其application=clean',
                '主故障后按G-WRITE补偿回上海，比较捕获意图与当前文档',
                '同owner补偿尾部调用现有无参mark恰一次，generation+1/dirty=true，ACK等事实不变']
    row['fixture_ref'] = 'materialized_fixture'
    rows.append(row)

scenarios = [
    ('ack-before-current', 'ack-before-compensation', 'current', True, 'success'),
    ('ack-after-current', 'ack-after-compensation', 'current', True, 'success'),
    ('sync-ack-current', 'sync-capture-sent-ack-before-compensation', 'current', True, 'success'),
    ('ack-before-replaced', 'ack-before-compensation', 'replaced', True, 'success'),
    ('ack-after-replaced', 'ack-after-compensation', 'replaced', True, 'success'),
    ('pending-current', 'pending-before-compensation', 'current', True, 'pending'),
    ('unknown-current', 'unknown-before-compensation', 'current', True, 'unknown'),
    ('no-document-change', 'ack-before-compensation', 'current', False, 'success'),
]
for name, order, owner_state, changed, save_state in scenarios:
    is_current_change = owner_state == 'current' and changed
    row = copy.deepcopy(next(t for t in rows if t['case_id'] == 'S049-U01'))
    tid = 'S049-U01/document-compensation/' + name
    row.update({'id': tid, 'variant_id': 'document-compensation/' + name,
        'steps': ['真实当前owner、上海文档和合法s2 fixture就绪',
                  '采用中写临时北京并记录本次own mark',
                  '按固定order执行真实保存capture/sent/ACK或pending/unknown事件',
                  'owner=replaced时建立新owner与新画布深圳sentinel，捕获新owner before',
                  '按G-WRITE执行此轨迹规定的实际补偿；无文档差异轨迹不改字段',
                  '仅同owner且当前文档实际变化时登记一次compensationEdit',
                  '比较真实capture payload/intentDigest和当前文档，分别读generation/dirty/ACK/pending/unknown'],
        'expected': {'compensation_edit_count': 1 if is_current_change else 0,
            'generation_delta_at_compensation': 1 if is_current_change else 0,
            'dirty_after_compensation': True if is_current_change else 'equal_current_owner_before_compensation',
            'new_owner_unchanged': owner_state == 'replaced', 'save_facts_preserved': True,
            'capture_vs_current': 'different' if is_current_change else ('new_owner_separate' if owner_state == 'replaced' else 'equal'),
            'post_compensation_ack_application': 'none' if order == 'ack-after-compensation' else 'separate_ack_fact',
            'pending_unknown_policy': 'retain_until_their_own_real_settlement', 'natural_sync_http_interleaving_claim': False},
        'parameters': {'fixture_selector': 's2', 'compensation_scenario': {'order': order, 'owner': owner_state,
            'document_changed': changed, 'save_state': save_state}},
        'argv': ['node', 'tests/quality/s049-paste-reliability/check.mjs', '--case', 'S049-U01', '--trace', tid],
        'failure_fingerprint': 'COMPENSATION_DOCUMENT_DIFF_WITH_FALSE_CLEAN_OR_NEW_OWNER_POLLUTION'})
    rows.append(row)


def requirements(row):
    cid = row['case_id']
    case = by_case[cid]
    p = row.get('parameters', {})
    selector = p.get('fixture_selector', 's2')
    if cid.startswith('S049-ADOPT-W'):
        selector = case['when']['libraries'][0]
    elif cid.startswith('S049-POSITIVE-'):
        selector = case['given']['library']
    elif cid == 'S049-CAPABILITY-CONNECTION':
        selector = row['variant_id']
    elif cid == 'S049-CAPABILITY-TIMEOUT':
        selector = p['library']
    elif cid == 'S049-CAPABILITY-QUERY-ADAPTER':
        selector = {'static-picture': 'picture-group-static', 'threshold-picture': 'picture-group-queried',
                    'rich-normal': 'rich-text', 'rich-compare': 'rich-text',
                    's2-general': 's2', 's2-non-general': 's2'}.get(row['variant_id'], 's2')
    elif cid == 'S049-POST-ADOPT-ERRORS':
        selector = {'chart-data-event': 'g2', 'rich-fields-event': 'rich-text'}.get(row['variant_id'], selector)
    elif cid == 'S049-RESOURCE-INDICATOR':
        selector = 'indicator'
    elif cid == 'S049-PICTURE-FINISH':
        selector = 'picture-group-queried'
    elif cid == 'S049-U02':
        selector = 'method:' + p['adapter']
    selector = ensure_selector(selector)
    overrides = {'initial_owner': copy.deepcopy(p.get('initial_owner', base['initial_owner']))}
    overrides['initial_owner'] = merge(base['initial_owner'], overrides['initial_owner'])
    if cid == 'S049-OWNER-DIRTY':
        overrides['initial_owner']['dirty'] = True
    if cid == 'S049-OWNER-CLEAN':
        overrides['initial_owner']['dirty'] = False
    if cid == 'S049-OWNER-UNMANAGED':
        overrides['initial_owner'].update({'saveActive': False, 'phase': 'unmanaged'})
    if cid == 'S049-OWNER-PREPARE-OFF':
        overrides['dataPrepareState'] = False
    overrides['saveActive'] = overrides['initial_owner']['saveActive']
    if p.get('event') == 'existing-unknown':
        overrides['initial_owner'].update({'dirty': True, 'unknown_count': 1})
        overrides['save_setup'] = {'kind': 'existing_unknown_update_before_transaction', 'real_owner_actions_required': True}
    if cid == 'S049-OWNER-PENDING-SAVE':
        overrides['save_setup'] = {'kind': p['method'], 'pause': 'after_real_request_sent'}
    if cid == 'S049-CAPABILITY-QUERY-ADAPTER':
        variant = row['variant_id']
        if variant == 'rich-compare':
            overrides['chart'] = {'yAxis': [{'id': 'metric', 'compareCalc': {'type': 'sum'}}]}
        if variant == 's2-non-general':
            overrides['chart'] = {'customAttr': {'basicStyle': {'tablePageStyle': 'custom'}}}
        if variant == 'calParams-falsy':
            overrides['old_calParams'] = [{'id': 'p', 'value': 0}]
    if cid == 'S049-CAPABILITY-DEV-PERMISSION':
        variant = row['variant_id']
        env = copy.deepcopy(base['environment'])
        if variant == 'production':
            env['DEV'] = False
        if variant == 'dev-flag-false':
            env['flag'] = 'false'
        if variant in ['unknown', 'deny']:
            env['permissions']['edit-target'] = variant
        overrides['environment'] = env
    if 'fixture_selector' in p:
        p['fixture_selector'] = selector
    if 'initial_owner' in p:
        p['initial_owner'] = copy.deepcopy(overrides['initial_owner'])
    row['parameters'] = p
    return selector, overrides


fixtures = {}
fixture_values = {}
steps_table = {}
expected_table = {}
defaults = {k: copy.deepcopy(parent['traces'][0][k]) for k in
            ['cwd', 'observe_at', 'observations', 'execution_verdict', 'behavior_verdict']}
compact_traces = []
for row in rows:
    selector, overrides = requirements(row)
    actual = merge(merge(base, catalog[selector]), overrides)
    fixture_sha = sha_value(actual)
    fid = 'F3-' + fixture_sha[:20]
    fixtures[fid] = {'id': fid, 'template_ids': ['base', 'selector:' + selector],
                     'overrides': overrides, 'sha256': fixture_sha}
    fixture_values[fid] = actual
    row['fixture_id'], row['fixture_sha256'] = fid, fixture_sha
    for key, table in [('steps', steps_table), ('expected', expected_table)]:
        h = sha_value(row[key])
        key_id = ('SEQ-' if key == 'steps' else 'EXP-') + h[:20]
        table[key_id] = {'id': key_id, 'sha256': h, 'value': row.pop(key)}
        row['steps_ref' if key == 'steps' else 'expected_ref'] = key_id
    for key, value in defaults.items():
        if row.get(key) == value:
            row.pop(key)
    row.pop('fixture_ref', None)
    compact_traces.append(row)
for case in cases:
    case['fixture_ref'] = '#/fixture_definitions'
    case['fixture_binding'] = '按trace.fixture_id纯物化，harness只消费物化对象并核SHA，不能按case覆盖'
    case['trace_ids'] = [t['id'] for t in rows if t['case_id'] == case['id']]
    case['variants'] = [{'id': t['variant_id'], 'trace_id': t['id']} for t in rows if t['case_id'] == case['id']]
    case['contract_verdict'] = 'pending_final_delta_review'
    case['parent_revision'] = 'cases-r002.json'

inherit = ['authority', 'state_axes', 'terminal_predicates', 'forbidden_collapses', 'write_sites', 'resource_family',
    'subscription_family', 'resource_slots', 'adapter_evidence', 'c2_case_evolution', 'coverage', 'regression_required',
    'trusted_red_requirements', 'builder_write_exclusions', 'owner_guards', 'cleanup_policy', 'runner_compatibility',
    'formal_harness_argv_contract']
data = {'schema_version': 'de_quality_s049_cases_v3', 'session_id': 'DE-EXEC-S049',
    'parent_ref': {'path': 'cases-r002.json', 'sha256': hashlib.sha256((out / 'cases-r002.json').read_bytes()).hexdigest()},
    'inherit_fields': inherit, 'design_ref': 'design-r003.md', 'cases': cases,
    'selector_catalog': catalog, 'fixture_templates': templates, 'fixture_definitions': list(fixtures.values()),
    'trace_defaults': defaults, 'step_sequences': list(steps_table.values()), 'expectations': list(expected_table.values()),
    'traces': compact_traces, 'case_count': len(cases), 'trace_count': len(compact_traces),
    'fixture_count': len(fixtures), 'historical_r002_counts': {'traces': 727, 'fixtures': 637},
    'r002_trace_evolution': evolution, 'introduced_trace_ids': [t['id'] for t in compact_traces if t['id'] not in {r['current_trace_id'] for r in evolution}],
    'review_conflicts': {'source': file_ref(str((out / 'pre-review-output-r002/structural-audit-r002.json').relative_to(root))),
                        'old_trace_ids': [r['trace_id'] for r in audit['fixture_conflicts']]},
    'compensation_document_edit_policy': compensation_policy, 'blocked_oracle_case_ids': [],
    'materialization': {'algorithm': 'ordered_recursive_object_merge_v1', 'array_scalar_null': 'replace_whole_value',
        'runtime_overrides': 'forbidden', 'canonical_json': 'UTF-8, sort_keys=true, separators comma/colon, ensure_ascii=false',
        'resolver_ref': file_ref(str((work / 'materialize-r003.py').relative_to(root)))},
    'formal_traces_executed': 0, 'claim_ceiling': '仅两项设计delta、冻结物化输入与政策回放；待同身份最后核验/分阶段准入'}
result = module['materialize'](data, parent)
data['materialized_registry_sha256'] = sha_value(result['traces'])
data['materialized_fixtures_sha256'] = sha_value(result['materialized_fixtures'])
summary = module['validate'](data, parent, module['materialize'](data, parent))
write('cases-r003.json', data)

current_by_id = {t['id']: t for t in result['traces']}
evolution_map = {r['old_trace_id']: r['current_trace_id'] for r in evolution}
conflicts_disposition = []
for conflict in audit['fixture_conflicts']:
    tid = evolution_map[conflict['trace_id']]
    row = current_by_id[tid]
    f = result['materialized_fixtures'][row['fixture_id']]
    conflicts_disposition.append({'old_trace_id': conflict['trace_id'], 'kind': conflict['kind'],
        'old_fixture_id': conflict['fixture_id'], 'current_trace_id': tid, 'current_fixture_id': row['fixture_id'],
        'current_fixture_sha256': row['fixture_sha256'],
        'materialized': {k: f[k] for k in ['selector', 'library', 'initial_owner', 'saveActive', 'dataPrepareState']},
        'disposition': 'no_op_trace_evolution' if conflict['kind'] == 'prepare_off_case_vs_fixture' else 'materialized_consistently'})
write('design-repair-output-r002/fixture-conflict-dispositions-r003.json', {
    'original_conflicts': 48, 'items': conflicts_disposition, 'all_current_semantics_checked': summary})
write('design-repair-output-r002/dispositions-r002.json', {
    'schema_version': 's049_design_delta_dispositions_v2', 'artifact_identity': 'DE-EXEC-S049/design-r001',
    'review_round_completed': 2, 'next_round': 3, 'max_rounds': 3,
    'items': [{'finding_id': 'S049-PR2-F01', 'accepted': True,
        'disposition': '全部48逐ID处置与全registry同类语义检查，冻结唯一纯物化规则，修正no-op轨迹',
        'evidence': 'fixture-conflict-dispositions-r003.json', 'independent_resolution': None},
        {'finding_id': 'S049-PR2-F02', 'accepted': True,
         'disposition': '同owner且保存事实变化后的文档补偿登记新编辑；保留digest反证和替换owner隔离',
         'evidence': 'compensation-policy-result-r003.json', 'independent_resolution': None}],
    'production_admission_granted': False})

parent_trace = json.loads((out / 'source-trace-r002.json').read_text())
for r in parent_trace['delta_references']:
    assert hashlib.sha256((root / r['path']).read_bytes()).hexdigest() == r['sha256'], r['path']
delta_names = ['design-repair-intake-r002.md', 'pre-review-r002.md', 'pre-review-findings-r002.json',
    'pre-review-output-r002/structural-audit-r002.json', 'pre-review-output-r002/save-compensation-result-r002.json',
    'pre-review-output-r002/sync-owner-ack-result-r002.json', 'pre-review-output-r002/manifest-r002.json',
    'design-r003.md', 'cases-r003.json', 'design-repair-output-r002/materialize-r003.py',
    'design-repair-output-r002/build-r003.py', 'design-repair-output-r002/compensation-policy-probe-r003.mjs',
    'design-repair-output-r002/compensation-policy-result-r003.json',
    'design-repair-output-r002/fixture-conflict-dispositions-r003.json', 'design-repair-output-r002/dispositions-r002.json']
delta_refs = [file_ref(str((out / n).relative_to(root))) for n in delta_names]
delta_refs.extend(file_ref(p) for p in ['core/core-frontend/src/utils/canvasUtils.ts',
    'core/core-frontend/src/custom-component/filter-copy/query-single-select-session.ts',
    'core/core-frontend/src/store/modules/data-visualization/dvMain.ts',
    'core/core-frontend/src/store/modules/data-visualization/snapshot.ts'])
trace = {'schema_version': 'de_quality_s049_source_trace_v3', 'lane': 'design', 'mode': 'delta',
    'card_canonical_sha256': '511f6abea2a68bc52e1979d4b0d74c97f0dfb0a4cae3a2de53815b0b394b62b5',
    'parent_trace_ref': file_ref(str((out / 'source-trace-r002.json').relative_to(root))),
    'delta_references': delta_refs, 'unchanged_delta_refs_verified': len(parent_trace['delta_references']),
    'unchanged_accepted_design': ['adapter/version事实表', '有限生产cleanup生命周期', '147slot', '50c2演进', 'runner兼容'],
    'builder_candidate_write_scope': parent_trace['builder_candidate_write_scope'], 'new_candidate_paths': [],
    'fixture_semantic_disposition': 'design-repair-output-r002/fixture-conflict-dispositions-r003.json',
    'case_identity': {'count': 89, 'same_ids_same_order': True, 'traces': len(compact_traces), 'fixtures': len(fixtures),
        'formal_executed': 0, 'old_48_conflicts_disposed': True},
    'materialized_registry_sha256': data['materialized_registry_sha256'],
    'compensation_source': {'owner_mark': 'markDocumentEdited增加editGeneration/dirty',
        'real_digest_guard': 'canvasUtils.buildCaptureInput→captureSave→settleQuerySingleSelectSave.currentIntentDigest',
        'policy_delta': '保存事实变化后，同owner文档补偿实际变化登记一次新编辑；新owner不写'},
    'probe': {'rows': 7, 'execution_ok': True, 'candidate_coordinator_executed': False,
              'natural_sync_http_interleaving_proven': False},
    'review_budget': {'artifact_identity': 'DE-EXEC-S049/design-r001', 'completed_rounds': 2, 'next_round': 3, 'max_rounds': 3},
    'scope_delta': [], 'new_user_approval_required': False, 'production_or_existing_test_changes': False,
    'claim_ceiling': '两项设计修订/冻结语义与政策回放，待最后独立核验；未授准入/验收'}
write('source-trace-r003.json', trace)
print(json.dumps(summary, ensure_ascii=False))
