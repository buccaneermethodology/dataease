import copy
import hashlib
import itertools
import json
from pathlib import Path

root = Path.cwd()
session = root / 'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s050'
out = session / 'design-output-r002'
previous = json.loads((session / 'cases-r001.json').read_text())
package = copy.deepcopy(previous)
package['schema_version'] = 'de_quality_s050_cases_v2'
package['status'] = '第二版冻结候选待同身份第2轮独立预审'
package['parent'] = {'path': 'cases-r001.json', 'serialization': 'raw_bytes', 'sha256': hashlib.sha256((session / 'cases-r001.json').read_bytes()).hexdigest()}
package['fixtures_ref'] = 'design-output-r001/fixtures-r001.json'
package['fixtures_digest_serialization'] = 'raw_bytes'
for item in package['cases']:
    item['fixture_digest_serialization'] = 'canonical_json'
package['fixture_resolution']['identity'] = '各fixture对象的canonical_json，以UTF-8、ensure_ascii=false、sort_keys=true、separators=(逗号,冒号)计算SHA256；fixtures文件摘要独立使用raw_bytes'
traces = {item['id']: item for item in package['async_traces']}
changes = []

no_default = traces['S050-ASYNC-supported-no-default']
no_default['events'].insert(1, {'event': 'pick', 'value': 'A', 'purpose': '真实bootstrap后建立运行选值，随后refresh捕获A'})
no_default['given']['model_design_override'] = {'datasetId': 'd1'}
no_default['expected']['designDefaultPresent'] = False
no_default['expected']['bootstrap_selected_value'] = {'absent': True}
no_default['expected']['refresh_captured_selected_value'] = 'A'
changes.append({'id': no_default['id'], 'finding': 'S050-PR1-F01', 'change': 'bootstrap后、refresh前真实pick A；模型design删除默认值投影，初次captured仍独立固定A'})
old_filter = [{'fieldId': 'f-upstream', 'operator': 'in', 'value': ['UP-A']}]
new_filter = [{'fieldId': 'f-upstream', 'operator': 'in', 'value': ['UP-B']}]
for outcome in ['success', 'failure']:
    trace = traces['S050-ASYNC-dataset-filter-change-' + outcome]
    trace['given']['cascade_override'] = [[
        {'datasetId': 'ds--parent--f-upstream', 'selectValue': ['UP-A'], 'currentSelectValue': ['UP-A']},
        {'datasetId': 'ds--q1--f-name', 'selectValue': ['initial-map'], 'currentSelectValue': ['initial-map']}
    ]]
    trace['expected']['old_verification_request'] = {'queryId': 'f-name', 'displayId': 'f-label', 'sort': 'asc', 'sortId': '', 'resultMode': 0, 'searchText': '', 'filter': copy.deepcopy(old_filter)}
    trace['expected']['new_current_request'] = dict(trace['expected']['old_verification_request'], filter=copy.deepcopy(new_filter))
    trace['expected']['request_count_after_change'] = 4
    trace['expected']['after_new_current_response'] = {'selectedValue': 'C', 'options': ['A', 'C'], 'loading': False, 'defaultValue': 'A', 'mapValue': []}
    changes.append({'id': trace['id'], 'finding': 'S050-PR1-F02', 'change': '仅本case配置parent→q1两节点链，修改parent.currentSelectValue为UP-B，先核完整旧/新请求filter，再交付旧核对'})
package['async_event_resolution']['bootstrap-enum'] += ' configuration_overrides在挂载前应用；默认关闭时bootstrap后选值缺省。显式pick A事件发生在refresh之前。'
package['async_event_resolution']['dataset-filter-change'] = '仅两条dataset-filter身份使用given.cascade_override。将[0][0]上游parent.currentSelectValue从[UP-A]改为[UP-B]，调用实际登记q1-select回调，排空同步watch和350ms debounce；完整requestInput先分别等于old_verification_request/new_current_request字面值，再交付旧核对成功或失败，旧响应前后快照相等，最后以[A,C]结算新请求。'
package['async_event_resolution']['model-design'] = '存在given.model_design_override时用其完整字面对象替代async_fixture.model_state_at_initial_response.design；缺省defaultValue以hasOwn=false观察，禁止补undefined或null。模型capture按冻结identity与独立事件构造。'

# Twelve source-derived legacy projections. They describe the event path at this checkpoint.
legacy = {
    'isConfig': {'selector': 'single', 'selectedValue': 'C', 'options': ['A', 'B'], 'loading': False, 'requests': 2, 'mapValue': [], 'confirmation_delta': 0},
    'multiple': {'selector': 'single', 'selectedValue': 'C', 'options': ['A', 'B'], 'loading': False, 'requests': 2, 'mapValue': [], 'confirmation_delta': 0},
    'displayFormat': {'selector': 'Flat', 'selectedValue': 'C', 'options': ['A', 'B'], 'loading': False, 'requests': 2, 'mapValue': [], 'confirmation_delta': 0},
    'isMobileDataV': {'selector': 'single+VanPopupSelect', 'selectedValue': 'C', 'options': ['A', 'B'], 'loading': False, 'requests': 2, 'mapValue': [], 'confirmation_delta': 0},
    'optionValueSource': {'selector': 'single', 'selectedValue': 'C', 'options': ['A', 'B'], 'loading': False, 'requests': 2, 'mapValue': [], 'confirmation_delta': 0},
    'isFromRemote': {'selector': 'single', 'selectedValue': 'C', 'options': ['A', 'B'], 'loading': True, 'requests': 3, 'mapValue': [], 'confirmation_delta': 0},
    'disabledFirstItem': {'selector': 'single', 'selectedValue': 'A', 'options': ['A', 'B'], 'loading': False, 'requests': 2, 'mapValue': ['A-code'], 'confirmation_delta': 1},
    'required': {'selector': 'single', 'selectedValue': 'C', 'options': ['A', 'B'], 'loading': False, 'requests': 2, 'mapValue': [], 'confirmation_delta': 0},
    'optionFilter': {'selector': 'single', 'selectedValue': 'C', 'options': ['A', 'B'], 'loading': False, 'requests': 2, 'mapValue': [], 'confirmation_delta': 0},
    'defaultValueFirstItem': {'selector': 'single', 'selectedValue': 'A', 'options': ['A', 'B'], 'loading': False, 'requests': 2, 'mapValue': ['A-code'], 'confirmation_delta': 1},
    'fieldId': {'selector': 'single', 'selectedValue': 'C', 'options': [], 'loading': False, 'requests': 2, 'mapValue': [], 'confirmation_delta': 0},
    'waitingForUnmount': {'selector': 'single', 'selectedValue': 'C', 'options': ['A', 'B'], 'loading': False, 'requests': 2, 'mapValue': [], 'confirmation_delta': 0}
}
reasons = {
    'multiple': '运行态multiple配置watch本身不改局部multiple ref，当前事件轨迹仍渲染单选。随后新生命周期/init的模式责任另行验证。',
    'displayFormat': 'Flat props.activeItems=[C]、options=[A,B]、multiple=false，loading指令为false。',
    'isMobileDataV': '原单选及VanPopupSelect同时存在，Popup props.selectValue=C、multiple=false、options=[A,B]。',
    'optionValueSource': 'isConfig=false时optionValueSource watch提前返回，当前事件不新增枚举也不立即重建手工选项。',
    'isFromRemote': 'q1-select真实登记回调触发一次新legacy枚举，旧initial响应不关闭新请求loading；新请求filter仍为[]。',
    'disabledFirstItem': '实际通过config.defaultValueFirstItem=true触发首项watch，主动写select/map并调用isConfirmSearch一次。',
    'defaultValueFirstItem': '首项watch使用已有A/B选项主动选A，保留合法运行写入和一次isConfirmSearch。',
    'fieldId': '字段变空触发debounceOptions，但setOptions看不到field.id而清空options，不发新枚举。',
    'waitingForUnmount': '这里只加入待卸载列表，旧响应失效；release-unmount-select不因被抑制响应触发。'
}
for flag, projection in legacy.items():
    trace = traces['S050-ASYNC-unsupported-' + flag]
    projection = dict(projection, defaultValue='A', defaultValuePresent=True, validity=None if flag == 'displayFormat' else 'valid', verification_requests=0)
    trace['expected'].pop('legacy_contract', None)
    trace['expected']['legacy_projection_after_configure'] = projection
    trace['expected']['old_response_snapshot_equals_before_delivery'] = True
    trace['expected']['legal_effect_deltas'] = {'isConfirmSearch': projection['confirmation_delta'], 'queryDataForId': 0, 'setCascadeDefault': 0, 'releaseSelect': 0, 'messages': 0}
    trace['expected']['old_response_effect_deltas'] = {'requests': 0, 'runtime_writes': 0, 'design_writes': 0, 'callbacks': 0}
    if flag == 'isMobileDataV':
        trace['expected']['popup_projection'] = {'selectedValue': 'C', 'options': ['A', 'B'], 'multiple': False}
    if flag == 'isFromRemote':
        trace['expected']['new_legacy_request_input'] = {'queryId': 'f-name', 'displayId': 'f-label', 'sort': 'asc', 'sortId': '', 'resultMode': 0, 'searchText': '', 'filter': []}
        trace['expected']['after_new_current_response'] = {'selectedValue': 'C', 'options': ['A', 'C'], 'loading': False, 'defaultValue': 'A', 'mapValue': []}
    trace['legacy_source_explanation'] = reasons.get(flag, '仅支持守卫关闭和loading退役；配置改变本身保留当前运行选值C、旧选项A/B和原默认A，无新增请求或注入回调。')
    changes.append({'id': trace['id'], 'finding': 'S050-PR1-F05', 'change': '替换概括legacy文案为独立字面投影、合法configure副作用及旧响应no-op关系'})

old_fixtures = json.loads((session / previous['fixtures_ref']).read_text())['fixtures']
old_by_id = {item['id']: item for item in old_fixtures}
new_fixtures = []
compatibility = []

def add_case(case_id, module, input_value, expected, purpose, representation=None):
    fixture = {'id': 'FX-' + case_id, 'input': input_value, 'expected': expected, 'representation': representation or []}
    new_fixtures.append(fixture)
    encoded = json.dumps(fixture, ensure_ascii=False, sort_keys=True, separators=(',', ':')).encode()
    compatibility.append({'id': case_id, 'module': module, 'fixture_id': fixture['id'], 'fixture_ref': 'design-output-r002/fixtures-compatibility-r002.json', 'fixture_sha256': hashlib.sha256(encoded).hexdigest(), 'fixture_digest_serialization': 'canonical_json', 'cr_ids': ['CR-08', 'CR-12'], 'qac_ids': ['QAC-05', 'QAC-06'], 'purpose': purpose, 'oracle_source': {'raw_source': 'source-trace-r001.json', 'contract_rule': '原三Design全数组JSON/基础输入→全字段→全形态→plan→directory顺序及原逐condition非空域'}, 'contract_verdict': 'valid', 'execution_status': 'NOT_RUN'})

faults = {
    'condition-basic': lambda value: value['source']['propValue'][1].update(id=''),
    'condition-field': lambda value: value['source']['propValue'][1].pop('displayId'),
    'condition-shape': lambda value: value['source']['propValue'][0]['field'].update(type='INT'),
    'first-condition-field': lambda value: value['source']['propValue'][0].pop('displayId'),
    'node-basic': lambda value: value['source']['cascade'][0][1].update(id=''),
    'first-node-field': lambda value: value['source']['cascade'][0][0].pop('placeholder'),
    'node-field': lambda value: value['source']['cascade'][0][1].pop('placeholder'),
    'node-shape': lambda value: value['source']['cascade'][0][0].update(placeholder=''),
    'plan': lambda value: value.update(referencePlan={}),
    'directory': lambda value: value.update(targetComponents=[])
}
phase_pairs = [
    ('condition-field--condition-basic', ['first-condition-field', 'condition-basic'], 'INVALID_INPUT'),
    ('condition-shape--condition-basic', ['condition-shape', 'condition-basic'], 'INVALID_INPUT'),
    ('condition-shape--condition-field', ['condition-shape', 'condition-field'], 'UNSUPPORTED_FIELD'),
    ('condition-field--node-basic', ['first-condition-field', 'node-basic'], 'INVALID_INPUT'),
    ('condition-shape--node-basic', ['condition-shape', 'node-basic'], 'INVALID_INPUT'),
    ('condition-shape--node-field', ['condition-shape', 'node-field'], 'UNSUPPORTED_FIELD'),
    ('node-field--condition-basic', ['first-node-field', 'condition-basic'], 'INVALID_INPUT'),
    ('node-shape--condition-basic', ['node-shape', 'condition-basic'], 'INVALID_INPUT'),
    ('node-shape--condition-field', ['node-shape', 'condition-field'], 'UNSUPPORTED_FIELD'),
    ('node-shape--node-field', ['node-shape', 'node-field'], 'UNSUPPORTED_FIELD'),
    ('condition-shape--plan', ['condition-shape', 'plan'], 'UNSUPPORTED_SHAPE'),
    ('node-shape--plan', ['node-shape', 'plan'], 'UNSUPPORTED_SHAPE'),
    ('plan--directory', ['plan', 'directory'], 'PLAN_MISMATCH'),
    ('directory-only', ['directory'], 'TARGET_UNRESOLVED')
]
for module in ['ordinary', 'single', 'default']:
    baseline = old_by_id['FX-S050-EMPTY-' + module + '-F1M1R1S1P1']
    for suffix, operations, reason in phase_pairs:
        input_value = copy.deepcopy(baseline['input'])
        for operation in operations:
            faults[operation](input_value)
        add_case('S050-COMPAT-' + module + '-' + suffix, module, input_value, {'ok': False, 'reason': reason}, '跨完整condition/node数组及后续阶段的多故障顺序')
    add_case('S050-COMPAT-' + module + '-whole-empty', module, {'source': {'propValue': [], 'cascade': []}, 'referencePlan': {'conditions': [], 'chains': []}, 'targetComponents': []}, {'ok': True, 'value': {'propValue': [], 'cascade': []}}, '整体空转换保持合法；逐condition非空条款不施加于不存在的condition，输出数组新建且不共享输入')

for module in ['ordinary', 'single', 'default', 'carrier', 'target']:
    key = 'FX-S050-EMPTY-' + module + '-F1M1R1S1P1' if module in ['ordinary', 'single', 'default'] else 'FX-S050-CARRIER-' + module + '-F1M1'
    baseline = old_by_id[key]
    input_value = copy.deepcopy(baseline['input'])
    expected = copy.deepcopy(baseline['expected'])
    if module == 'carrier': expected = {'ok': False, 'reason': 'INVALID_INPUT'}
    if module == 'target': expected = {'ok': False, 'stage': 'ENVELOPE', 'reason': 'INVALID_INPUT'}
    add_case('S050-COMPAT-' + module + '-null-prototype', module, input_value, expected, '五入口保各自既有null原型输入域', [{'kind': 'null-prototype', 'path': ['propValue', 0] if module == 'carrier' else ['source', 'propValue', 0]}])
    input_value = copy.deepcopy(baseline['input'])
    expected = copy.deepcopy(baseline['expected'])
    if module == 'default': expected['value']['propValue'][0]['mapValue'] = copy.deepcopy(expected['value']['propValue'][0]['defaultMapValue'])
    add_case('S050-COMPAT-' + module + '-shared-reference', module, input_value, expected, '无循环共享引用输入继续合法，输出全图与输入及design/runtime互相脱离', [{'kind': 'alias', 'from': ['propValue', 0, 'defaultMapValue'] if module == 'carrier' else ['source', 'propValue', 0, 'defaultMapValue'], 'to': ['propValue', 0, 'mapValue'] if module == 'carrier' else ['source', 'propValue', 0, 'mapValue']}])

package['digest_contract'] = {'algorithm': 'SHA-256', 'raw_bytes': '文件实际字节，包括UTF-8编码、空白、键顺序及末尾换行；文件ref和文件整体摘要按此消费', 'canonical_json': '将JSON对象按ensure_ascii=false、sort_keys=true、separators=(逗号,冒号)序列化为UTF-8；case内fixture对象及lane_task_card工具expected摘要按此消费', 'field_mapping': {'fixtures_sha256': 'raw_bytes', 'parent.sha256': 'raw_bytes', 'cases[].fixture_sha256': 'canonical_json', 'compatibility_cases[].fixture_sha256': 'canonical_json', 'compatibility_fixture_digest.sha256': 'raw_bytes'}}
package['compatibility_cases'] = compatibility
package['compatibility_representation_resolution'] = {'null-prototype': '按representation.path定位condition，替换为Object.assign(Object.create(null),原condition)；carrier路径从propValue开始，其余从source.propValue开始', 'alias': '按representation.from取现有数组引用，并赋给representation.to；只表达明确的无循环共享引用，不复制该引用', 'unknown': '任何未知kind/path或缺失目标为execution error，不记语义RED'}
package['compatibility_fixture_ref'] = 'design-output-r002/fixtures-compatibility-r002.json'
package['global_stage_contract'] = {'order': ['INPUT_ALL_CONDITIONS_AND_NODES', 'FIELD_ALL_CONDITIONS_AND_NODES', 'SHAPE_ALL_CONDITIONS_AND_NODES', 'PLAN', 'DIRECTORY', 'BUILD'], 'loop_boundary': '每阶段先遍历完整condition数组，再遍历全部chain/node，之后才进入下一阶段；保持原阶段内数组顺序', 'whole_empty': 'source.propValue/cascade及plan.conditions/chains、directory都[]时合法空转换，输出两份新数组', 'local_nonempty': '实际存在的每个condition.checkedFields非空，按原形态阶段拒绝', 'mutation_witness': '将全部condition字段+形态改成逐condition字段后立即形态，原142模式案survive，新跨condition/node兼容案必须拒绝'}
package['evolution_r002'] = {'original_id_count': 235, 'original_ids_preserved': True, 'changed_existing': changes, 'new_id_count': len(compatibility), 'metadata_clarification': {'ids': [item['id'] for item in package['cases']], 'change': '仅显式增加fixture_digest_serialization=canonical_json，输入/expected/fixture SHA保持原字节来源'}, 'review_round_next': 2, 'max_rounds': 3}
new_file = out / 'fixtures-compatibility-r002.json'
new_file.write_text(json.dumps({'schema_version': 'de_quality_s050_compatibility_fixtures_v2', 'provenance': '原r001完整基准及原阶段合同派生，expected独立冻结；未从actual生成', 'fixtures': new_fixtures}, ensure_ascii=False, indent=2) + '\n')
package['compatibility_fixture_digest'] = {'serialization': 'raw_bytes', 'sha256': hashlib.sha256(new_file.read_bytes()).hexdigest()}
(session / 'cases-r002.json').write_text(json.dumps(package, ensure_ascii=False, indent=2) + '\n')
print(json.dumps({'original_ids': 235, 'new_compatibility': len(compatibility), 'changed_existing': len(changes), 'total': 235 + len(compatibility)}, ensure_ascii=False))
