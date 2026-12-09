from pathlib import Path
import hashlib
import json

BASE = Path(__file__).resolve().parent.parent
original = json.loads((BASE / 'cases-r001.json').read_text())
data = json.loads(json.dumps(original))
data['revision'] = 'r002'
data['state'] = 'frozen_for_round_2_delta_not_approved'
data['parent_revision'] = {'path': str(BASE / 'cases-r001.json'), 'sha256': hashlib.sha256((BASE / 'cases-r001.json').read_bytes()).hexdigest()}
data['review_basis'] = {'round_1': 'FAIL: S051-PR1-B01/B02/B03', 'next_review_round': 2, 'total_round_budget': 3, 'budget_reset': False}
data['original_case_fields_before_clarification'] = {case['case_id']: case for case in original['cases'] if case['case_id'] in ['S051-C02', 'S051-C04', 'S051-C05', 'S051-C06', 'S051-C08', 'S051-C10']}
data['clarification_authority_ref'] = str(BASE / 'root-pre-review-disposition-r001.json')
cases = {row['case_id']: row for row in data['cases']}
cases['S051-C02']['oracle'] = '每个稳定hook实例/session token/target缓存epoch内，同一observation修订的大快照读取与重型序列化各至多一次；同epoch无修订关闭重开增量0；target或session变化清hook缓存，返回原target是新epoch，首次匹配payload允许各+1；closed不生成重型内容。完整轻量投影另计，JSON语义等于真实公共getter投影。'
cases['S051-C04']['inputs_environment'] = '保留原uid/oid/token/time真值且cache与Store严格一致；原代理Boolean(proxy)、proxyOid??null、proxySecret??null等价规则；具体允许/拒绝原始输入见identity_contract；缓存单侧轮询<=250ms、Store/route/resource/editMode同步watch和主动sync均保留。'
cases['S051-C04']['oracle'] = '规范化相等且资源会话不变时clip/observation/token保持；必需凭据缺失/非真值/严格不等，或代理规范化三元组cache/Store不等，旧clip/observation失效且token变；cache/Store同步改成新的相同有效tuple时重新建立会话但旧clip仍失效；inactive proxy的非空Oid/Secret仍参与比较。'
cases['S051-C05']['oracle'] = '按observation_transition_contract逐行判定公开字段、version精确增量和通知次数；保留query部分计数/plan；有写mutation先使version可见再通知，hook响应式signal使展开详情在受控Vue drain后新鲜；closed仅失效。无写拒绝/reusePending不推进或通知；不能仅用operationId缓存。'
cases['S051-C06']['oracle'] = '同稳定session/target内permission/fields/busy/source/receiver有关轻量变化刷新当前小投影，不重clone或重新遍历序列化同修订大observation；target/session切换关闭旧cache epoch，回原target首次重建允许+1且不删除模块观测；无关通知且小投影未变则全部cache命中；不新增观测过滤政策。'
cases['S051-C08']['oracle'] = 'DEV启用及业务结果沿原合同；异常分支按metadata_failure_policy和observation_transition_contract判定，不用笼统基线一致替代。诊断序列化失败输出空串而不抛入业务，不复用已失效旧内容；metadata无法确认时丢缓存并安全无缓存回退，公共getter语义保持。'
cases['S051-C10']['oracle'] = 'observation读取clone、response capture clone、diagnostic重型serialize分别有独立正控；逐类断开counter必须execution_ok=false且非业务RED；目标RED必须execution_ok=true、C01输入不变且精确匹配固定fingerprint。缺import/锚点/平台能力归execution_failure。维护实现尚未完成，不用当前预审要求未来GREEN。'
data['cache_contract'] = {
    'context': ['hook_instance', 'identityEpoch', 'editSessionId', 'target_id'],
    'epoch_rule': 'mount启动新epoch；target/session变化、metadata不可信或卸载终止旧epoch并丢弃大缓存；同上下文普通关闭重开不终止；不使用跨target Map。',
    'public_observation_rule': 'getMvpPasteObservation(currentTargetId)匹配则显示，失配则null；清hook缓存不清全局observation，不附加session可用性/permission/outcome过滤。',
    'counter_domains': {
        'observation_read_clone': '公共getMvpPasteObservation匹配目标的完整防御快照；capture clone另计。',
        'diagnostic_serialize': '任何实际遍历完整observation/responseData的JSON序列化；原probe全对象JSON.stringify属于本类，不能改名或改注入点隐藏遍历。',
        'light_projection_serialize': '只含权限/source摘要/理由/session标量等的小投影序列化；不含完整observation或responseData引用。',
        'full_output_compose': '将缓存的大JSON片段与本次小投影组合为合法JSON；不重新遍历大payload。JSON.parse结果等于直接公共getter构建后JSON.stringify/parse的投影。',
        'response_capture_clone': 'producer成功接纳response时防御拷贝；不纳入诊断读取节省。',
        'clipboard_read_clone': '保留原独立计数，不能用大observation缓存规则推断其所有调用均为0。',
    },
    'trajectories': [
        {'id': 'S051-C02-T01', 'initial': 'A的observation=v，稳定hook/session/target=A，cache空，details closed', 'steps': [
            {'event': 'open A并drain', 'heavy_read_delta': 1, 'heavy_serialize_delta': 1, 'visible': '当前A/v'},
            {'event': '1000ms无修订+duplicate无关通知', 'heavy_read_delta': 0, 'heavy_serialize_delta': 0, 'visible': '同A/v'},
            {'event': 'close→open A，仍同epoch/v', 'heavy_read_delta': 0, 'heavy_serialize_delta': 0, 'visible': '同A/v'},
        ]},
        {'id': 'S051-C02-T02', 'initial': '模块只保留A/v；A已展开且缓存', 'steps': [
            {'event': 'target A→B', 'cache_epoch': '旧A终止，B新epoch', 'heavy_read_delta': 0, 'heavy_serialize_delta': 0, 'visible': 'queryObservation=null（public getter目标失配）', 'module_observation': '仍A/v'},
            {'event': 'target B→A，原observation未变', 'cache_epoch': 'B终止，A再开新epoch', 'heavy_read_delta': 1, 'heavy_serialize_delta': 1, 'visible': 'A/v仍显示，不能因切换人为清模块观测'},
        ]},
        {'id': 'S051-C06-T01', 'initial': '稳定A/session、A/v已缓存并展开', 'steps': [
            {'event': 'permission allow→deny→unknown→allow，逐步drain', 'heavy_read_delta_each': 0, 'heavy_serialize_delta_each': 0, 'light_output': '每步权限与实际copy/pasteReason新鲜；queryObservation仍按getter可见'},
            {'event': '同A fieldsReady/目录变更、busy true→false，逐步drain', 'heavy_read_delta_each': 0, 'heavy_serialize_delta_each': 0, 'light_output': '当前状态和理由新鲜；不得反向改变业务'},
            {'event': '无关target receiver通知，小投影不变', 'heavy_read_delta': 0, 'heavy_serialize_delta': 0, 'light_serialize_delta': 0},
        ]},
        {'id': 'S051-C05-T01', 'initial': '稳定A/session、A/v已缓存', 'steps': [
            {'event': 'closed时response B赋值成功，version=v+1', 'heavy_read_delta': 0, 'heavy_serialize_delta': 0, 'cache': '失效'},
            {'event': 'reopen A并drain', 'heavy_read_delta': 1, 'heavy_serialize_delta': 1, 'visible': 'response B/当前version'},
        ]},
    ],
}
required = {'uid': 'user-a', 'oid': 'org-a', 'token': 'synthetic-session', 'time': 1}
identity_cases = [
    {'id': 'S051-C04-I01', 'cache_proxy_present': True, 'cache_proxy': {'proxy': False, 'proxyOid': None, 'proxySecret': None}, 'store_proxy_present': False, 'normalized_cache': [False, None, None], 'normalized_store': [False, None, None], 'expected': 'allow_preserve_existing_session_clip_observation_token'},
    {'id': 'S051-C04-I02', 'cache_proxy_present': True, 'cache_proxy': {}, 'store_proxy_present': True, 'store_proxy': {'proxy': False}, 'store_own_undefined_keys': ['proxyOid', 'proxySecret'], 'normalized_cache': [False, None, None], 'normalized_store': [False, None, None], 'expected': 'allow_preserve_existing_session_clip_observation_token'},
    {'id': 'S051-C04-I03', 'cache_proxy_present': False, 'store_proxy_present': True, 'store_proxy': {}, 'normalized_cache': [False, None, None], 'normalized_store': [False, None, None], 'expected': 'allow_preserve_existing_session_clip_observation_token'},
    {'id': 'S051-C04-I04', 'cache_proxy_present': True, 'cache_proxy': {'proxy': False, 'proxyOid': 'proxy-org-a', 'proxySecret': 'synthetic-proxy-a'}, 'store_proxy_present': True, 'store_proxy': {'proxy': False, 'proxyOid': 'proxy-org-a', 'proxySecret': 'synthetic-proxy-a'}, 'normalized_cache': [False, 'proxy-org-a', 'synthetic-proxy-a'], 'normalized_store': [False, 'proxy-org-a', 'synthetic-proxy-a'], 'initial_tuple': '同本行三元组已建立', 'expected': 'allow_preserve_existing_session_clip_observation_token'},
    {'id': 'S051-C04-I05', 'cache_proxy_present': True, 'cache_proxy': {'proxy': False, 'proxyOid': 'proxy-org-a', 'proxySecret': 'synthetic-proxy-a'}, 'store_proxy_present': True, 'store_proxy': {'proxy': False, 'proxyOid': None, 'proxySecret': None}, 'normalized_cache': [False, 'proxy-org-a', 'synthetic-proxy-a'], 'normalized_store': [False, None, None], 'expected': 'readIdentity_null_old_clip_observation_invalidated_token_changed'},
    {'id': 'S051-C04-I06', 'cache_proxy_present': True, 'cache_proxy': {'proxy': True, 'proxyOid': 'proxy-org-a', 'proxySecret': 'synthetic-proxy-a'}, 'store_proxy_present': True, 'store_proxy': {'proxy': True, 'proxyOid': 'proxy-org-b', 'proxySecret': 'synthetic-proxy-a'}, 'normalized_cache': [True, 'proxy-org-a', 'synthetic-proxy-a'], 'normalized_store': [True, 'proxy-org-b', 'synthetic-proxy-a'], 'expected': 'readIdentity_null_old_clip_observation_invalidated_token_changed'},
    {'id': 'S051-C04-I07', 'cache_proxy_present': True, 'cache_proxy': {'proxy': True, 'proxyOid': 'proxy-org-a', 'proxySecret': 'synthetic-proxy-b'}, 'store_proxy_present': True, 'store_proxy': {'proxy': True, 'proxyOid': 'proxy-org-a', 'proxySecret': 'synthetic-proxy-a'}, 'normalized_cache': [True, 'proxy-org-a', 'synthetic-proxy-b'], 'normalized_store': [True, 'proxy-org-a', 'synthetic-proxy-a'], 'expected': 'readIdentity_null_old_clip_observation_invalidated_token_changed'},
    {'id': 'S051-C04-I08', 'cache_proxy_present': True, 'cache_proxy': {'proxy': True, 'proxyOid': 'proxy-org-a', 'proxySecret': 'synthetic-proxy-a'}, 'store_proxy_present': True, 'store_proxy': {'proxy': True, 'proxyOid': 'proxy-org-a', 'proxySecret': 'synthetic-proxy-a'}, 'normalized_cache': [True, 'proxy-org-a', 'synthetic-proxy-a'], 'normalized_store': [True, 'proxy-org-a', 'synthetic-proxy-a'], 'initial_tuple': 'false/null/null', 'expected': 'readIdentity_valid_new_tuple_but_sync_invalidates_old_clip_observation_and_changes_token_then_establishes_new_session'},
]
for field in required:
    identity_cases.append({'id': 'S051-C04-REQ-' + field, 'cache_required': {k: v for k, v in required.items() if k != field}, 'store_required': required, 'cache_proxy_present': False, 'store_proxy_present': False, 'expected': 'readIdentity_null_old_clip_observation_invalidated_token_changed'})
identity_cases.extend([
    {'id': 'S051-C04-REQ-time-zero', 'cache_required': {**required, 'time': 0}, 'store_required': {**required, 'time': 0}, 'expected': 'readIdentity_null_even_both_equal_because_required_truthy'},
    {'id': 'S051-C04-REQ-time-strict-type', 'cache_required': {**required, 'time': '1'}, 'store_required': required, 'expected': 'readIdentity_null_strict_inequality'},
])
data['identity_contract'] = {'required_default_cache_and_store': required, 'normalization': ['Boolean(proxyInfo?.proxy)', 'proxyInfo?.proxyOid ?? null', 'proxyInfo?.proxySecret ?? null'], 'raw_encoding': 'proxy_present=false表示整个值undefined；未列字段表示missing；own_undefined_keys指定存在但值undefined的键；null为实际null。全部凭据均合成。', 'default_initial': '除行内initial_tuple外，已建立与本行相等有效规范化tuple及clip/observation；拒绝行从false/null/null有效旧会话开始。', 'cases': identity_cases, 'trigger_observation': 'cache单侧输入用下一<=250ms轮询；Store/资源/route/editMode用同步watch；copy/paste/isCurrent主动sync；等价输入的同步watch可以触发但不得改变session token。'}
data['observation_transition_contract'] = {
    'version_domain': '模块内部非负整数、全生命周期单调；每次产生可读观测字段内容/对象引用变更的操作恰+1，不每字段+1；有效response clone每次新引用赋值算一次，无deepEqual。',
    'ordering': ['按原enabled/token/pending guard接纳或拒绝', '沿原顺序写公开字段（query plan及计数在request投影前）', '在成功或异常finally中根据实际已写变化决定version增量', '有变化先提交version，再进行一次既有subscriber快照通知', '通知listener读取到该次版本或同步重入后的更新版本；hook收到通知同步增加reactive invalidation signal', 'Vue nextTick与已有drain helper排空后，open读取最新合法投影；closed只标缓存失效，不读大getter/序列化'],
    'reactivity': 'metadata仅标量并不自动响应式；必须复用既有clipboard/observation订阅使hook reactive ref变化，不能等待clock或下一无关通知。拒绝/no-write无通知。hook cache实际key比较后无关通知不重算大内容。',
    'rows': [
        {'id': 'S051-C05-U01', 'initial': '无观测', 'event': 'begin(A,1)', 'public_after': {'targetId': 'A', 'operationId': 1, 'logicalGetDataCalls': 0, 'queryPlan': 'not-dispatched', 'request': None, 'responseData': None, 'outcome': 'pending', 'reason': None}, 'version_delta': 1, 'notification_rounds': 1, 'token': '新token返回', 'open_after_drain': '新pending', 'closed': '仅失效'},
        {'id': 'S051-C05-U02', 'initial': 'A/1 pending，token=t，version=v', 'event': 'begin(A,1,true)', 'public_after': '逐字段不变', 'version_delta': 0, 'notification_rounds': 0, 'token': '原t', 'open_after_drain': 'cache复用'},
        {'id': 'S051-C05-U03', 'initial': 'A/1 pending，token=t', 'event': 'begin(A,1,false)或目标不同/已settled后begin', 'public_after': '重置为新pending，计数0/request=null/response=null', 'version_delta': 1, 'notification_rounds': 1, 'token': '新token替换t'},
        {'id': 'S051-C05-U04', 'initial': 'A/1 pending，count=0，request=null，plan=not-dispatched', 'event': '有效t observeQuery(queried,可读request)', 'public_after': 'count=1/plan=queried/request为选定字段防御副本；其它不变', 'version_delta': 1, 'notification_rounds': 1, 'open_after_drain': 'count1和当前request', 'closed': '仅失效'},
        {'id': 'S051-C05-U05', 'initial': 'A/1 pending，count=0，request=null，plan=not-dispatched', 'event': '有效t observeQuery(queried,{get id(){throw Error}})', 'public_after': 'count=1/plan=queried/request仍null/response仍null/outcome=pending/reason=null；不回滚count或plan', 'current_source_observed_notifications': 0, 'version_delta': 1, 'notification_rounds': 1, 'open_after_drain': '同次任务排空后count1/queried/request=null可见', 'closed': '仅失效，重开时显示该部分状态', 'caller': '不抛异常，不改变业务query/prepare/publish结果'},
        {'id': 'S051-C05-U06', 'initial': 'A pending，已有response A，version=v', 'event': '有效t response clone在赋值前因嵌套getter抛错', 'public_after': 'response仍A；count/plan/request/outcome/reason均不变', 'version_delta': 0, 'notification_rounds': 0, 'open_after_drain': '继续合法复用A/v；不是显示失败响应', 'closed': '既有A/v缓存仍可复用', 'caller': '不抛异常，不改变业务结果'},
        {'id': 'S051-C05-U07', 'initial': 'A pending，response A', 'event': '有效t response B clone并赋值成功；同operationId', 'public_after': 'response为独立B，其它不变', 'version_delta': 1, 'notification_rounds': 1, 'open_after_drain': 'B；不得命中operationId旧A', 'closed': '仅失效'},
        {'id': 'S051-C05-U08', 'initial': 'A pending；首订阅者抛错，后含hook和健康listener', 'event': '有效query/response/settle任一有写mutation', 'public_after': '保留该mutation全部已写字段', 'version_delta': 1, 'notification_rounds': 1, 'healthy_listener': '仍被调用且读到已推进version（同步重入时可更高）', 'open_after_drain': '当前字段新鲜，不等待下个250ms', 'caller': '不抛异常；reporter再抛也隔离'},
        {'id': 'S051-C05-U09', 'initial': '最新token=t、A pending', 'event': '旧token或null token observeQuery/response/settle', 'public_after': '逐字段不变', 'version_delta': 0, 'notification_rounds': 0, 'open_after_drain': '同cache可复用'},
        {'id': 'S051-C05-U10', 'initial': '最新token=t、outcome=success/failure/cancelled', 'event': '同t迟到query/response/settle', 'public_after': '逐字段不变', 'version_delta': 0, 'notification_rounds': 0},
        {'id': 'S051-C05-U11', 'initial': 'A pending', 'event': 'settle(t,{ok:false,reason:paste_cancelled})', 'public_after': 'outcome=cancelled/reason=paste_cancelled；已有request/response/count/plan保留', 'version_delta': 1, 'notification_rounds': 1, 'open_after_drain': '当前cancelled/reason'},
        {'id': 'S051-C05-U12', 'initial': 'A pending', 'event': 'settle success 或 failure(reason=controlled)', 'public_after': 'success/null 或 failure/controlled；已有request/response/count/plan保留', 'version_delta': 1, 'notification_rounds': 1},
        {'id': 'S051-C05-U13', 'initial': '任意现态', 'event': '实际调用invalidateMvpFilterSession', 'public_after': 'observation=null，clip=null，token=null，identity/resource=null；identityEpoch/editSessionId按原各+1', 'version_delta': 1, 'notification_rounds': 1, 'notification_channel': '原clipboard notify', 'open_after_drain': '当前target公共getter为null；cache清空'},
        {'id': 'S051-C05-U14', 'initial': '无identity/resource/clip的已失效会话', 'event': 'sync再次收到无效身份且未调用invalidate', 'public_after': '不变', 'version_delta': 0, 'notification_rounds': 0},
    ],
    'no_write_definition': 'guard拒绝/reusePending/失败response clone且赋值未发生=无写；query queried必先count+1，因此即使后续投影失败也有写。static-picture投影失败时只有plan实际变更才+1/notify；原plan已为static-picture且无其它写则0/0。',
}
data['metadata_failure_policy'] = [
    {'id': 'S051-C08-M01', 'metadata': '结构有效，observationTargetId=null（确知无记录）', 'cache': '终止旧heavy片段，缓存当前null投影', 'visible': 'queryObservation=null；其余按当前真实状态', 'business': '不改业务或公共getter'},
    {'id': 'S051-C08-M02', 'metadata': '结构有效，observationTargetId与当前target不等', 'cache': '当前target不复用旧目标片段', 'visible': 'queryObservation=null，与公共getter匹配规则一致；模块观测不删除'},
    {'id': 'S051-C08-M03', 'metadata': '结构有效但clipboard expired或sessionAvailable=false', 'cache': '按session/clip变化失效；不附加观测过滤', 'visible': '理由按原guard；若当前公共observation getter匹配则仍显示（可能是身份拒绝产生的failure观测）'},
    {'id': 'S051-C08-M04', 'metadata': '返回null/undefined、结构非法、version非法或读取抛错', 'cache': '立即丢heavy/light旧cache，不准复用上一成功版本；本次不可缓存', 'visible': 'open或显式read用现有安全public getters重新构建无缓存当前JSON；公共getter自身返回null则如实null；重建/序列化再失败则返回空串而非旧JSON', 'signal': '不在computed内部自触发循环；下一真实notify/view/field/permission/toggle或显式retry再尝试', 'business': '异常不逃逸，不改变copy/paste/status/prepare/query/publish/settle结果'},
    {'id': 'S051-C08-M05', 'metadata': '读payload前后metadata或context不同（含通知同步重入）', 'cache': '丢弃候选，不缓存旧payload；允许最多一次重新采样，仍不稳定则空串且cache空', 'visible': '不提交已知版本失配的旧JSON', 'business': '不循环重试或延长业务链'},
    {'id': 'S051-C08-M06', 'metadata': '下一实际信号后读取恢复为稳定有效', 'cache': '按新epoch首次重建，之后正常复用', 'visible': '当前合法JSON；不保留之前失败或旧目标文本'},
]
data['counter_control_plan'] = {
    'owner': '后续维护Builder/独立Validation；本轮不实现完整未来GREEN',
    'positive_controls': [
        {'counter': 'observation_read_clone', 'input': '当前target匹配观测，独立显式public getter两次', 'expected': 2},
        {'counter': 'response_capture_clone', 'input': '一次可读响应被接纳且clone成功赋值', 'expected': 1},
        {'counter': 'diagnostic_serialize', 'input': '稳定空cache、显式读取已匹配大响应诊断一次（沿实际hook）', 'expected': 1},
    ],
    'negative_controls': '分别仅断开一个counter的注入语句；对应独立正控必须失败，classification=execution_failure、execution_ok=false、不得有business_red。锚点丢失/import/平台缺方法同类。',
    'fingerprint_requirement': '原源码业务RED必须逐字等于FOLDED_DIAGNOSTIC_RECLONED_AND_SERIALIZED_WITHOUT_REVISION；fingerprint=null或别值即execution_failure，即使exit1/expected_red_count=1也拒绝。GREEN要求相同C01输入有效执行且零oracle成立，不要求RED指纹出现。',
    'input_preservation': 'C01全部原字段逐值相等，4096x8/1000ms/fixed fixture SHA和计数分类不改；source adapter每一计数注入与JSON.stringify真实参数/调用路径要绑定。',
}
data['safe_replay'] = {'entry': str(BASE / 'design-output-r002/safe-replay-r002.py'), 'argv': ['python3', str(BASE / 'design-output-r002/safe-replay-r002.py'), '--output', '<新的子目录名>'], 'policy': '仅在design-output-r002新建目录，已有目录fail closed；旧脚本固定SHA只读；副本仅替换root路径定位一行，原source/fixture/计数语义保持；报告写新目录，禁止原地执行r001固定报告脚本。', 'observed_run': 'baseline-replay-002', 'not_full_counter_controls': True}
data['delta_map'] = [
    {'finding': 'S051-PR1-B01', 'case_ids': ['S051-C02', 'S051-C06'], 'sections': ['cache_contract'], 'disposition': 'clarification_of_count_domain_and_existing_getter_semantics'},
    {'finding': 'S051-PR1-B02', 'case_ids': ['S051-C04'], 'sections': ['identity_contract'], 'disposition': 'correct_blanket_proxy_missing_invalidation_without_changing_existing_policy'},
    {'finding': 'S051-PR1-B03', 'case_ids': ['S051-C05', 'S051-C08'], 'sections': ['observation_transition_contract', 'metadata_failure_policy'], 'disposition': 'preserve_partial_writes_and_freeze_version_notify_reactivity'},
    {'finding': 'S051-PR1-N01', 'case_ids': ['S051-C10'], 'sections': ['safe_replay'], 'disposition': 'safe_adapter_observed_without_overwriting_old_evidence'},
    {'finding': 'S051-PR1-N02', 'case_ids': ['S051-C10'], 'sections': ['counter_control_plan'], 'disposition': 'frozen_maintenance_obligation_not_claimed_implemented'},
]
data['coverage_boundary'] = '保留12个case族和r001全部原记录。r002新增具体合同子轨迹而非已实现/已跑GREEN；安全重放仅复验原基线RED与loader controls，独立第2轮Delta另行执行。'
if data['cases'][0] != original['cases'][0]:
    raise RuntimeError('C01_CHANGED')
if [x['case_id'] for x in data['cases']] != [x['case_id'] for x in original['cases']]:
    raise RuntimeError('STABLE_CASE_ID_DRIFT')
(BASE / 'cases-r002.json').write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n')
print(json.dumps({'case_families': len(data['cases']), 'identity_subcases': len(identity_cases), 'state_rows': len(data['observation_transition_contract']['rows']), 'c01_exactly_preserved': True}))
