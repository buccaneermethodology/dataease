from pathlib import Path
import hashlib
import json
import difflib

BASE = Path(__file__).resolve().parent.parent
OUT = Path(__file__).resolve().parent
sha = lambda p: hashlib.sha256(Path(p).read_bytes()).hexdigest()
prior = json.loads((BASE / 'cases-r002.json').read_text())
data = json.loads(json.dumps(prior))
data['revision'] = 'r003'
data['state'] = 'frozen_for_round_3_B04_delta_not_approved'
data['parent_revision'] = {'path': str(BASE / 'cases-r002.json'), 'sha256': sha(BASE / 'cases-r002.json')}
data['review_basis'] = {'round_1': 'FAIL保留，B01/B02/B03主路径已在第2轮设计层核定', 'round_2': 'FAIL: S051-PR2-B04', 'next_review_round': 3, 'total_round_budget': 3, 'budget_reset': False}
contract = data['observation_transition_contract']
data['historical_r002_B04_fields'] = {key: contract[key] for key in ['version_domain', 'ordering', 'reactivity', 'no_write_definition']}
data['historical_r002_B04_fields']['interpretation'] = '仅归档被B04修正的旧总规则，不作r003当前oracle；原r002文件字节保留。'
contract['version_domain'] = '模块内部非负整数、全生命周期单调。最终策略：每次guard通过且update正常返回，作为一次成功接纳的观测修订，version恰+1，即使primitive/null/undefined等公开值与前值相同；不引入成功路径Object.is/深等比较。begin新记录/invalidate继续各+1；reusePending真复用及拒绝0。update抛错时仅已发生可读字段内容/引用变化才+1，无变化赋值前异常0。一次操作不每字段加版本。'
contract['ordering'] = [
    '按原enabled/token/pending guard接纳或拒绝；拒绝不执行update、version0/通知0',
    '执行update，保留原公开字段赋值顺序（query plan/count先于request投影）',
    '成功正常返回：version恰+1，即使公开值相同；抛错且已部分变化：version恰+1；抛错且无变化：version0',
    '正常成功路径无条件保留原一次subscriber快照通知；部分写入异常路径同样通知一次；赋值前无变化异常与guard拒绝均0通知。version推进必须先于该次通知可见',
    'hook收到每次真实通知同步推进轻量reactive invalidation signal，读取当前metadata/context；不把通知计数直接用作重型cache key',
    '成功同值已产生新version时，open在受控Vue drain后为新version首次生成；closed仅失效。与观测version无关的通知同key命中，不重算重型内容',
]
contract['reactivity'] = 'metadata标量本身不响应式。复用真实subscriber推进hook轻量ref；成功update正常返回始终通知1，即使公开值相同，最终version策略为+1。无关clipboard/receiver通知不自动递增observationVersion，hook按实际key命中。guard拒绝/reusePending真复用/无变化赋值前异常为0通知；query已写后异常保持+1版本/1通知。'
contract['no_write_definition'] = '不要以无字段变化等同无通知。成功正常返回即使同值也version+1/通知1；仅异常路径按是否实际部分变化决定+1/1或0/0。guard拒绝、reusePending真复用、settled更新拒绝为0/0。queried计数先+1，投影异常仍有写；static-picture投影失败仅plan实际变更才+1/1，原plan相同且无其它变化为0/0。'
contract['successful_same_value_policy'] = {'version_delta': 1, 'notification_rounds': 1, 'reason': '内部版本选择按成功接纳修订推进，成功通知完全保持原API；无须新增相等检测或删除通知来降低计数。', 'notification_not_cache_key': True, 'only_new_revision_cache_miss': True}
for case in data['cases']:
    if case['case_id'] == 'S051-C05':
        case['oracle'] = '按observation_transition_contract逐行判定公开字段、version精确增量和通知次数。成功update正常返回，包括同值family，version+1且保留原一次通知；部分query异常保留count/plan，version+1后通知一次；guard拒绝/reusePending/无变化赋值前异常为0/0。hook真实signal保障open drain新鲜、closed仅失效；通知计数不作重型key。'
        case['direct_B04_subcases'] = ['S051-C05-U15', 'S051-C05-U16', 'S051-C05-U17']

family = [
    ('null', 'null', 'serializable'), ('undefined', 'undefined', 'serializable_with_original_omitted_responseData_key'),
    ('false', 'false', 'serializable'), ('true', 'true', 'serializable'),
    ('zero', '0', 'serializable'), ('negative-zero', '-0', 'serializable_original_JSON_zero'),
    ('NaN', 'NaN', 'serializable_original_JSON_null'), ('empty-string', "''", 'serializable'),
    ('same-string', "'same'", 'serializable'), ('bigint', '1n', 'unknown_API_compatibility_not_JSON_support_promise'),
    ('symbol', "Symbol.for('s051-synthetic')", 'unknown_API_compatibility_not_JSON_support_promise'),
    ('function', 'same function object ()=>1 reused in both calls', 'unknown_API_compatibility_not_JSON_support_promise'),
]
family_rows = []
for label, raw, boundary in family:
    family_rows.append({'id': 'S051-C05-U15-' + label, 'input_label': label, 'raw_JS_input': raw, 'setup': '新pending token先成功observeResponse(value)，取得该公开状态；再用同一value/同一token重复调用一次，观察窗口不含fixture/断言getter读取', 'accepted': True, 'public_after': '按原public getter观察到的字段值与调用前深值一致；不据deepEqual推断内部clone引用相同', 'version_delta': 1, 'notification_rounds': 1, 'response_capture_clone_delta': 1, 'business': '不抛错；原query/prepare/publish/settle结果不变', 'JSON_claim_boundary': boundary})
contract['rows'].extend([
    {'id': 'S051-C05-U15', 'initial': '有效pending，已接纳同一个value并取得公开before；version=v', 'event': '第二次成功observeResponse同值；覆盖全部12类独立compatibility family', 'public_after': '与各类原public getter before深值一致；成功通知不得吞掉', 'version_delta': 1, 'notification_rounds': 1, 'open_after_drain': '正常JSON域当前version首次生成；未知/不可序列化输入沿既有metadata/序列化失败政策，不新增产品支持', 'closed': '收到通知，仅使cache失效，不读大getter或序列化', 'family': family_rows},
    {'id': 'S051-C05-U16', 'initial': '同U15，首listener和reporter抛错，后有hook/健康listener', 'event': '成功同值null或代表primitive response', 'public_after': '公开值保持原值', 'version_delta': 1, 'notification_rounds': 1, 'healthy_listener': '仍被调用且见到已推进version；hook轻量signal变化', 'caller': '诊断listener/report失败不改变原成功接纳与业务结果'},
    {'id': 'S051-C05-U17', 'initial': '稳定hook/session/target；正常JSON域同值response的旧version已缓存并open', 'event': '成功同值response一次→drain→重复无关receiver通知→drain→close→同值response一次→open', 'oracle': [
        {'step': 'open成功同值接纳', 'version_delta': 1, 'notification_rounds': 1, 'diagnostic_observation_read_clone_delta': 1, 'diagnostic_serialize_delta': 1, 'response_capture_clone_delta': 1},
        {'step': '无关receiver通知，observationVersion/context/实际小投影均未变', 'version_delta': 0, 'diagnostic_observation_read_clone_delta': 0, 'diagnostic_serialize_delta': 0, 'light_projection_serialize_delta': 0},
        {'step': 'closed成功同值接纳', 'version_delta': 1, 'notification_rounds': 1, 'diagnostic_observation_read_clone_delta': 0, 'diagnostic_serialize_delta': 0, 'response_capture_clone_delta': 1, 'cache': '仅失效'},
        {'step': '重开该新version且drain', 'diagnostic_observation_read_clone_delta': 1, 'diagnostic_serialize_delta': 1},
    ], 'counter_boundary': '计数窗口只包含实际诊断路径，不把fixture/public getter断言读取计入；大响应C01 fixture和零目标不改变。'},
])
data['cache_contract']['B04_successful_same_value_counts'] = {'case_ref': 'S051-C05-U17', 'stable_context_requirement_unchanged': True, 'new_revision': '同值成功接纳是本设计显式选定的新内部version，允许当前epoch该version首次重建，不违反每epoch/version至多一次', 'unrelated_notification': '通知本身不是version；无关通知同实际key仍全命中'}
data['B04_compatibility_scope'] = {'independent_source': str(BASE / 'pre-review-output-r002/compatibility-result.json'), 'family_labels': [x[0] for x in family], 'preserve': '全部12类的既有unknown参数成功接纳/通知轮次；原公共getter/clone语义保留', 'not_promised': '不因通知兼容要求新增BigInt/symbol/function的产品展示或序列化支持；可序列化值沿原JSON语义，BigInt等若实际序列化抛错沿r002已有空串/无缓存故障政策。'}
data['delta_map'].append({'finding': 'S051-PR2-B04', 'case_ids': ['S051-C05'], 'sections': ['observation_transition_contract', 'cache_contract/B04_successful_same_value_counts', 'B04_compatibility_scope'], 'disposition': '成功接纳和版本/通知分离；最终统一成功+1版本/1通知，保持拒绝/赋值前异常0/0和部分query异常+1/1'})
data['coverage_boundary'] = '保留12case族和C01整对象；r003只修B04通知兼容及直接版本/计数合同，新增U15-U17未运行新实现GREEN；第3/3轮只核本Delta。'
data['r003_evidence_reuse_boundary'] = 'safe_replay等r002字段原值保持，表示已核历史方法和证据，不授权本r003写旧output；本轮不重跑不变RED/adapter/长测试，只核绑定摘要和B04合同。'
assert data['cases'][0] == prior['cases'][0]
assert [x['case_id'] for x in data['cases']] == [x['case_id'] for x in prior['cases']]
for key in ['identity_contract', 'metadata_failure_policy', 'counter_control_plan', 'safe_replay', 'denominators', 'fixture']:
    assert data[key] == prior[key], key
assert contract['rows'][:14] == prior['observation_transition_contract']['rows']
(BASE / 'cases-r003.json').write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n')

text = (BASE / 'design-r002.md').read_text()
text = text.replace('独立设计 r002', '独立设计 r003').replace('cases-r002.json', 'cases-r003.json')
text = text.replace('本r002保留首轮双FAIL和三项阻断；修订后待第2/3轮独立Delta，总预算3轮不重置。', '本r003保留前两轮双FAIL和全部旧证据；第2轮已核B01/B02/B03主路径及N01，当前仅修唯一B04，待第3/3轮集中Delta，总预算3轮不重置。')
text = text.replace('d555302557dea1acc951b075877a443ef62094b3f41908cc2f62076a738cecdb', '77964ecbbc7b3c5a3cb0966d3452cef6b6b1c1bbc06558698c389f2bc7b2786a')
text = text.replace('当前安全复跑：', 'r002阶段已核安全复跑方式（本r003仅复用已核证据，不执行或写旧output目录）：')
text = text.replace('已实跑baseline-replay-002，adapter exit=0', 'r002阶段已实跑baseline-replay-002，adapter exit=0')
start = text.index('clipboard的现有revision仅成功copy增加')
end = text.index('\n\n版本必须先于通知可见', start)
text = text[:start] + 'clipboard的现有revision仅成功copy增加，保持原语义；TTL/read/paste不改copy revision。observation的内部单调version采用r003明确策略：每次guard通过且update正常返回，作为一次成功接纳的观测修订恰+1，即使同primitive/null/undefined等公开值相同；不在成功路径引入Object.is/深等检测来决定通知。成功始终保持原一次快照通知。异常路径仅已发生可读字段内容/引用部分变化才+1并通知一次，无变化赋值前异常0/0；guard拒绝/settled拒绝/reusePending真复用0/0。query仍先写plan/count，投影后抛错不回滚，保留B03的+1版本/1通知刷新。begin新记录与实际invalidate继续各+1。' + text[end:]
text = text.replace('普通标量version本身不是Vue响应性。', '普通标量version本身不是Vue响应性；成功同值通知也必须让hook收到，内部version已按本策略推进。')
text = text.replace('| 同op的response B赋值成功 | 独立B引用，其余不变 | +1/1 | B可见；closed失效，重开一次生成 |', '| 同op的response B赋值成功 | 保持原clone赋值语义，其余不变 | +1/1，包括成功同值 | B可见；closed失效，重开一次生成 |')
old = '一次操作改变一个或多个公开字段内容/引用恰+1，不每字段加。成功response clone赋新引用算修订，不deepEqual大response。queried计数先增因此投影失败仍有写；static-picture投影失败仅plan实际变化才+1/通知，原plan已相同且无其它写则0/0。'
new = 'r003把成功接纳、字段变化、内部version、通知四者分开：update正常返回一律+1版本/原通知1，即使公开值相同；不deepEqual大response。只有异常分支才按是否已发生实际部分变化判定+1/1或0/0。queried计数先增所以投影失败仍+1/1；static-picture投影失败仅plan实际变更才+1/1，原plan相同且无其它变化则0/0。通知轮次不直接作为cache key，成功同值新version与无关通知的计数区别见B04表。'
assert old in text
text = text.replace(old, new)
text = text.replace('全部14行精确输入/字段/version/通知在cases内', '原14行及新增U15-U17的精确输入/字段/version/通知在cases内')
heading = '## 验收、反例及可信 RED'
addition = '''## r003唯一Delta：B04成功同值的通知兼容

第2轮独立真实模块见证确认：guard通过、update正常返回后始终通知一次，即使responseData公开值前后相同。r002以“是否有字段变化”同时控制版本和通知，错误合并了成功同值、拒绝和赋值前异常。r003仅纠正这一点；B01/B02/B03主路径、metadata六类政策、身份轮询、安全adapter及N02维护义务不改。

最终版本选择只有一种：**成功正常返回统一version+1、notify1**；失败/拒绝沿下面的独立规则。这个version是新诊断缓存内部细节，不改变已有operationId、clip revision/createdAt或业务字段。不要求Builder在0或+1两种策略之间再裁定，也不凭值比较吞掉成功通知。

| 类别 | 公开状态 | version / 通知 | cache和可见结果 |
| --- | --- | --- | --- |
| pending的null→null，成功update正常返回 | 逐值不变 | +1 / 1 | 稳定上下文已缓存旧version；open为新version首次read/serialize各1，closed仅失效 |
| 12类成功同值family | 沿原clone/public getter的前后深值一致；不据深等推断内部引用相同 | 每次+1 / 1 | 正常JSON域按新version一次生成；未知/不可序列化输入不扩大产品展示支持 |
| 旧/null/settled token拒绝 | 全不变、未执行update | 0 / 0 | 同key复用 |
| response clone在赋值前抛错且无变化 | 全不变 | 0 / 0 | 原合法cache可复用 |
| query已写count/plan后投影异常 | 原部分count/plan保留 | +1 / 1 | B03刷新闭环保持，不能回滚或等无关通知 |
| 成功同值时首listener/reporter抛错 | 原成功状态保留 | +1 / 1 | 健康hook/listener仍收到通知和新version，不改变业务结果 |

具体family全部保留独立见证的输入：null、undefined、false、true、0、-0、NaN、空字符串、相同字符串、BigInt、symbol、function。cases的U15逐类给原始JS输入、重复调用设置、公开状态、capture计数和通知oracle。它们验证现有unknown参数API的兼容行为，不承诺均可作为产品诊断JSON显示。可序列化值保持原JSON语义（例如undefined键省略、NaN为null、-0为0）；BigInt等若实际序列化失败，沿r002既有空串/无缓存政策，不新增转换或支持域。

U17冻结计数窗口：同JSON值成功接纳的producer capture clone=1；open时新version的诊断getter clone/重型serialize各1；closed时二者0，重开新version首次各1。计数窗口不包含fixture和断言getter读取。随后无关receiver通知不改observationVersion，若实际小key也未变则重型和小投影均0。每epoch/version至多一次的B01规则不变；成功接纳推进version是显式修订策略，通知总计数仍不是重型key。C01整对象及其4096×8/1000ms/零oracle原封保持。

本轮只读复核真实update→notify源码和独立compatibility完整family，不重跑无差异RED、安全adapter或733/290/57。前两轮独立失败及本次作者修订与后继第3轮裁决分别保存；本段不是实现或预审通过声明。

'''
assert heading in text
text = text.replace(heading, addition + heading)
(BASE / 'design-r003.md').write_text(text)

for stem, suffix in [('design', 'md'), ('cases', 'json')]:
    before = (BASE / (stem + '-r002.' + suffix)).read_text().splitlines(True)
    after = (BASE / (stem + '-r003.' + suffix)).read_text().splitlines(True)
    (OUT / (stem + '-delta-r003.patch')).write_text(''.join(difflib.unified_diff(before, after, fromfile=stem+'-r002.'+suffix, tofile=stem+'-r003.'+suffix)))
print(json.dumps({'case_families': len(data['cases']), 'rows': len(contract['rows']), 'success_family': len(family_rows), 'C01_unchanged': True, 'unchanged_B01_B02_metadata_N02': True}))
