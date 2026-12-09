import hashlib
import json
from pathlib import Path

ROOT = Path.cwd()
OUT = ROOT / 'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s049'
FRONT = 'core/core-frontend/'

def digest(path):
    return hashlib.sha256((ROOT / path).read_bytes()).hexdigest()

def write(name, value):
    (OUT / name).write_text(json.dumps(value, ensure_ascii=False, indent=2) + '\n')

authority = 'Dashboard/Artifacts/Stage-Plan-SP-007/execution/completion-contract.json'
cases = []
city_tree = lambda city: {'logic': 'and', 'items': [{'type': 'item', 'fieldId': 'city', 'field': None,
    'filterType': 'enum', 'term': '', 'value': None, 'enumValue': [city], 'subTree': None, 'valueType': None}]}

def add(case_id, title, cr, behavior, given, when, expected, fingerprint, variants=None, layer='真实Pinia+原wrapper/原SFC控制流+显式API/SDK/DOM seam'):
    cases.append({
        'id': 'S049-' + case_id,
        'title': title,
        'original_cr_ids': cr,
        'original_qac_ids': sorted(set(['QAC-04', 'QAC-08'] + (['QAC-06'] if 'CR-13' in cr else []))),
        'authority_ref': authority,
        'authority_pointer': ['/findings/' + str({'CR-05': 4, 'CR-07': 6, 'CR-11': 10, 'CR-13': 12}[c]) for c in cr],
        'behavior_id': behavior,
        'user_scenario_id': 'S049-SC-IDENTITY' if 'CR-11' in cr else 'S049-SC-PASTE',
        'fixture_ref': '#/fixtures/base',
        'given': given,
        'when': when,
        'expected': expected,
        'failure_fingerprint': fingerprint,
        'variants': variants or [{'id': 'default'}],
        'oracle_owner': '原用户Goal/QAC及四CR，S049独立预审冻结具体观测',
        'observable_evidence': ['逐步骤写入/资源调用轨迹', '结果结算次数', '前后值与对象身份', 'finally清理报告'],
        'evidence_layer': layer,
        'contract_verdict': 'pending_independent_pre_review',
        'execution_verdict': 'not_run',
        'behavior_verdict': 'not_observed',
        'minimum_counterexample': '保持given与其他variants不变，仅触发when指定单故障，违反expected任一谓词即失败',
    })

untouched = {
    'canonical_value_and_root_identity': 'equal_before',
    'element_prop_value_and_root_identity': 'equal_before',
    'target_store_keys_values_and_identity': 'equal_before',
    'other_chart_sentinel': 'equal_before',
    'snapshot_cache_arrays_times_and_identity': 'equal_before',
    'owner_editGeneration_dirty_pending_unknown_ack': 'equal_before',
    'active_renderer_and_nodes': 'equal_before',
    'request_settlements': 1,
    'candidate_liveness': 'invalidated',
}

for suffix, stage in [
    ('CLONE-VIEW', '入口view clone'), ('CLONE-ELEMENT', '入口element clone'),
    ('CONTEXT', 'filter context读取/clone'), ('CLONE-CANDIDATE', 'candidate与tree clone'),
    ('QUERY', 'getData报告ok=false'), ('RESPONSE-ID', 'response id/type/render不符'),
    ('DTO', 'prepareMvpCommitDto抛错'), ('MOUNT', 'candidate挂载onErrorCaptured'),
    ('PREPARE', 'renderer.prepareFilterPaste失败'), ('METADATA-GETTER', '真实metadata getter抛错'),
    ('METADATA-KIND', 'metadata.kind与renderer不符'), ('PACKAGE-CLONE', '最后提交包预克隆抛错'),
]:
    add('PREP-' + suffix, '准备失败保留原图与编辑状态', ['CR-05'], 'S049-B-PREPARE',
        'base合法城市=北京，旧目标城市=上海，旧renderer持续有效', stage,
        dict(untouched, adopted=False, result_ok=False, operation_busy=False),
        'PREPARATION_FAILURE_PUBLISHED_OR_UNSETTLED')

writes = [
    ('W01', 'canonical.customFilter', ['g2']),
    ('W02', 'binding.current.active', ['g2']),
    ('W03', 'chartExtRequest.value', ['g2']),
    ('W04', 'lastViewRequestInfo[id]', ['g2']),
    ('W05', 'setViewDataDetails.canvasViewDataInfo[id]', ['g2']),
    ('W06', 'setViewDataDetails.canonical.calParams', ['g2']),
    ('W07', 'state.drillFilters', ['g2']),
    ('W08', 'rich.canonical.curFields', ['rich-text']),
    ('W09', 'rich.element.propValue.innerType', ['rich-text']),
    ('W10', 'rich.element.propValue.render', ['rich-text']),
    ('W11', 'picture.queried.canonical.curFields', ['picture-group-queried']),
    ('W12', 'canvasViewOriginDataInfo[id]', ['g2']),
    ('W13', 'pureCanvasViewDataInfo[id]', ['s2']),
    ('W14', 'canonical.pageInfo', ['s2']),
    ('W15', 'canvasViewInstanceInfo[id]', ['s2']),
    ('W16', 'pasteActiveKey', ['g2']), ('W17', 'chartComponent', ['g2']),
    ('W18', 'owner.editGeneration_and_dirty', ['s2']),
    ('W19', 'snapshot.cacheViewIdInfo.calc', ['s2']),
    ('W20', 'snapshot.snapshotCacheTimes', ['s2']),
    ('W21', 'pasteOperation.retirement', ['g2']), ('W22', 'pasteNodes.replacement', ['g2']),
]
for wid, site, libraries in writes:
    add('ADOPT-' + wid, '采用中断后完整恢复 ' + site, ['CR-05'], 'S049-B-ADOPT',
        '提交包与handle已ready，真实Pinia/snapshot，old active仍有效，无外部重入编辑',
        {'inject_site': site, 'libraries': libraries, 'injection': '一次性故障，恢复写路可用'},
        dict(untouched, result_ok=False, adopted=False, restore='complete', old_renderer_dispose_count=0,
             failed_candidate_cleanup='attempt_all', operation_busy=False),
        'PARTIAL_ADOPTION_OR_OWNER_GENERATION_NOT_RESTORED',
        [{'id': 'before-write', 'throw_timing': 'before-write'}, {'id': 'after-write', 'throw_timing': 'after-write'}])

for suffix, start in [('CLEAN', 'dirty=false'), ('DIRTY', 'dirty=true'), ('UNMANAGED', 'saveActive=false'),
                      ('PREPARE-OFF', 'dataPrepareState=false')]:
    add('OWNER-' + suffix, '恢复只撤销本次私有编辑增量', ['CR-05'], 'S049-B-ADOPT', start,
        'W18/W19/W20完成后故障并正常恢复',
        {'owner_state': 'equal_before', 'snapshot': 'equal_before', 'new_checkpoint_serialized': False,
         'existing_no_argument_mark_behavior': 'preserved'}, 'PRIVATE_EDIT_CHECKPOINT_SCOPE_DRIFT')

add('OWNER-PENDING-SAVE', '失败粘贴恢复后既有保存仍按原token判定', ['CR-05'], 'S049-B-ADOPT',
    '真实S048 save调用链已发送相同意图，未响应，owner clean或dirty起点各运行',
    'W20后失败恢复，然后原保存成功结算',
    {'pending': 0, 'save_outcome': 'success', 'clean_if_same_intent_no_other_edit': True,
     'unrelated_pending_unknown_ack': 'untouched'}, 'FAILED_PASTE_POISONS_VALID_SAVE_TOKEN',
    [{'id': 'create'}, {'id': 'update'}])
add('OWNER-FOREIGN-EDIT', '新编辑和身份代次不能被checkpoint回退', ['CR-05'], 'S049-B-ADOPT',
    'checkpoint捕获后产生一次同步外部style编辑或session切换',
    '恢复checkpoint，观察generation与原保存token',
    {'foreign_generation_or_new_session': 'preserved', 'dirty': True, 'restore_claim': False,
     'recovery_policy_ref': 'S049-U01'}, 'ROLLBACK_ERASES_FOREIGN_EDIT_OR_NEW_SESSION',
    [{'id': 'style-edit'}, {'id': 'session-ABA'}, {'id': 'pending-settle'}, {'id': 'scope-change'}])

for library, metadata, query in [
    ('g2', 'g2', 1), ('l7', 'g2', 1), ('l7plot', 'g2', 1), ('s2', 's2', 1),
    ('indicator', 'indicator', 1), ('rich-text', 'rich-text', 1),
    ('picture-group-static', 'picture-group', 0), ('picture-group-queried', 'picture-group', 1),
]:
    add('POSITIVE-' + library.upper(), '城市=北京完成采用 ' + library, ['CR-05', 'CR-13'], 'S049-B-ADOPT',
        {'library': library, 'metadata_kind': metadata, 'prepared': True}, '从真实wrapper入口完成无故障粘贴',
        {'customFilter': city_tree('北京'), 'query_calls': query, 'metadata_kind': metadata,
         'canonical_binding_identity': True, 'request_result': {'ok': True}, 'settlements': 1,
         'old_nodes_retired': True, 'active_candidate_disposed': False, 'snapshot_delta': 1,
         'owner_edit_generation_delta_if_managed': 1}, 'SUPPORTED_LIBRARY_OR_METADATA_REGRESSION')

add('POST-ADOPT-ERRORS', '已采用后清理与通知错误分别可见', ['CR-05', 'CR-07'], 'S049-B-RETIRE',
    'W22已完成且adopted记录已确立', '旧node首/中/末dispose或后续事件/错误报告抛错',
    {'request_result': {'ok': True}, 'settlements': 1, 'active_state': 'adopted_unchanged',
     'all_old_nodes_attempted': True, 'active_candidate_disposed': False, 'cleanup_errors': 'reported_without_sensitive_data',
     'error_reporter_escape': False, 'busy': False}, 'CLEANUP_ERROR_MISCLASSIFIES_ADOPTION',
    [{'id': x} for x in ['old-first', 'old-middle', 'old-last', 'chart-data-event', 'rich-fields-event', 'error-reporter']])

for name, trigger in [
    ('CANCEL', '请求取消'), ('TIMEOUT', '先超时后ready'), ('TARGET-SWITCH', '切换target'),
    ('CONTEXT-SWITCH', 'filter上下文变化'), ('UNMOUNT', '父组件卸载'),
    ('OUT-OF-ORDER', '第二请求先结束，第一请求迟到'), ('BUSY', '准备中重复请求'),
    ('TYPE-SWITCH', '已采用后换不支持的类型'),
]:
    add('LIFECYCLE-' + name, '生命周期失效后候选仍可靠退役', ['CR-05', 'CR-07', 'CR-13'], 'S049-B-RETIRE',
        '真实wrapper与迟到renderer结果，当前未失效前已有ready资源', trigger,
        {'stale_candidate_published': False, 'settlements_per_request': 1, 'busy_eventually_false': True,
         'remaining_cleanup_attempted_after_error': True, 'old_current_ownership': 'preserved',
         'late_ready_disposed': True, 'unhandled_rejection': False}, 'INVALIDATED_OPERATION_LEAKS_OR_PUBLISHES')

resources = {
    'wrapper': ['candidate-handle', 'old-handle-first', 'old-handle-middle', 'old-handle-last', 'receiver-unregister'],
    'filter-renderer': ['race-timer', 'late-ready-handle', 'render-error-reject'],
    'g2-owned': ['slider', 'assist', 'tiled', 'pagination', 'carousel', 'instance-destroy'],
    'g2-legacy': ['g2-timer', 'finish-schedule', 'resize-schedule', 'slider', 'legend-pagination', 'carousel',
                  'chart-destroy', 'resize-observer', 'intersection-observer'],
    'map': ['ready-timer', 'listen-off', 'scene-destroy', 'view-destroy', 'dot-layer-destroy', 'label-listeners'],
    's2': ['cancel-layout-wait', 'strict-render-reject', 'debounce-cancel', 'render-timer', 'scroll-timer',
           'mouseMove', 'facet-timer-stop', 'facet-cancelScrollFrame', 'chart-destroy', 'resize-observer',
           'layout-after-render-off'],
    'indicator': [],
    'picture': ['cancel-image-wait', 'image-wait-timer', 'image-load-off', 'image-error-off',
                'carousel-interval', 'inner-refresh-interval'],
    'richtext': ['paragraph-timer', 'content-timer', 'setEdit-timer', 'editCursor-timer', 'preparation-reject',
                 'editor-waiters', 'stopContent-off', 'field-channel-off', 'document-cleanup-first',
                 'document-cleanup-middle', 'document-cleanup-last', 'editor-remove'],
}
for family, slots in resources.items():
    if not slots:
        add('RESOURCE-INDICATOR', 'indicator保持轻量失活门', ['CR-07'], 'S049-B-RETIRE',
            '该prepare没有外部destroy资源', 'dispose与unmount重复，然后render Promise迟到',
            {'late_publish': False, 'invented_destroy_count': 0}, 'INDICATOR_LATE_RENDER_PUBLISH')
        continue
    add('RESOURCE-' + family.upper(), '按项释放与显式重试 ' + family, ['CR-07'], 'S049-B-RETIRE',
        {'family': family, 'slots': slots, 'each_slot_owns_original_resource_generation': True},
        '每个slot一次before-effect抛错，观察其余项，再修复该seam并显式retryFailedCleanup/retryDispose',
        {'liveness': 'invalidated', 'each_other_slot_attempted': True, 'failed_reference_retained': True,
         'successful_slot_repeat_count': 0, 'repeated_dispose_implicit_retry_count': 0,
         'explicit_retry_failed_slot_count': 1, 'retry_succeeds_releases_reference': True,
         'same_key_new_resource_unchanged': True, 'reporter_throw_escape': False},
        'CLEANUP_SKIPS_OTHER_ITEMS_OR_LOSES_FAILED_REFERENCE',
        [{'id': slot + '/' + order, 'fault_slot': slot, 'order': order}
         for slot in slots for order in ['handle-then-unmount', 'unmount-then-handle']])

add('RESOURCE-REENTRANCY', '资源重入不重复成功项或覆盖失败引用', ['CR-07'], 'S049-B-RETIRE',
    '旧cleanup在执行中重入dispose/remove/replace并登记同key新代次', '旧项抛错后完成外层清理并显式retry',
    {'running_item_reentered': False, 'new_generation_released_by_old_retry': False,
     'old_failed_reference_retained': True, 'each_call_bounded_attempts': True}, 'REENTRANT_CLEANUP_OWNERSHIP_CORRUPTION',
    [{'id': x} for x in ['g2-remove', 'g2-replace', 'map-late-add', 'rich-editor-replaced']])
add('PICTURE-FINISH', '图片结算独立于解绑异常', ['CR-05', 'CR-07'], 'S049-B-RETIRE',
    '图片加载/解码已完成或失败，load/error两个监听均已登记', '第一个removeEventListener抛错，再触发迟到decode',
    {'promise_settlements': 1, 'second_listener_attempted': True, 'decode_late_publish': False,
     'failed_reference_retained': True, 'no_unhandled_rejection': True}, 'IMAGE_FINISH_SETTLED_FLAG_WITH_UNRESOLVED_PROMISE',
    [{'id': 'load-ok'}, {'id': 'load-fail'}, {'id': 'decode-late'}, {'id': 'cancel'}])

channels = ['clipboard-business', 'clipboard-observation', 'receiver-register', 'receiver-unregister']
for channel in channels:
    add('NOTIFY-' + channel.upper(), '单订阅者异常不阻断同轮其他订阅者', ['CR-11'], 'S049-B-NOTIFY',
        {'channel': channel, 'listeners': ['first', 'middle', 'last']}, '分别让首/中/末订阅者抛错',
        {'all_snapshot_listeners_called_once': True, 'caller_escape': False, 'safe_error_report': True,
         'credentials_or_clipboard_in_report': False}, 'LISTENER_ABORTS_REMAINING_NOTIFICATION',
        [{'id': x, 'fault_listener': x} for x in ['first', 'middle', 'last']])
add('NOTIFY-SNAPSHOT', '订阅快照明确新增与移除时序', ['CR-11'], 'S049-B-NOTIFY',
    '首订阅者在通知中移除末订阅者并添加新订阅者', '连续两次notify，首项可另抛错',
    {'first_round': ['first', 'middle', 'last'], 'new_listener_first_called_round': 2,
     'unbounded_iteration': False}, 'NOTIFICATION_MEMBERSHIP_DRIFT', [{'id': x} for x in channels])
add('NOTIFY-REPORTER', '报告异常不递归或打断身份清理', ['CR-11'], 'S049-B-NOTIFY',
    '一个订阅者失败，diagnostic reporter也失败', 'invalidate/sync/register/unregister各执行',
    {'caller_escape': False, 'recursive_report': False, 'other_listeners_called': True}, 'ERROR_REPORTER_ABORTS_IDENTITY_CLEAR')
add('IDENTITY-CLEAR', '真实user.clear完成后续清理', ['CR-11'], 'S049-B-NOTIFY',
    '真实user Store，clipboard内有旧tree，first订阅抛错，cache/binding/image为显式计数边界',
    '调用真实user.clear',
    {'clipboard': None, 'observation': None, 'identity_epoch_incremented': True,
     'canvas_save_activation_invalidated': True, 'binding_clear_count': 1, 'resource_image_clear_count': 1,
     'deleted_user_keys': ['token', 'uid', 'name', 'oid', 'language', 'exp', 'time', 'proxyInfo'],
     'caller_escape': False}, 'BAD_LISTENER_INTERRUPTS_USER_CLEAR', layer='真实user.clear/clipboard与显式cache/provider边界')
add('IDENTITY-SWITCH', '新身份无法复用旧剪贴板', ['CR-11'], 'S049-B-NOTIFY',
    '旧剪贴板，第一订阅者抛错', '改变uid/oid/token/time/proxy/resource/edit mode或route',
    {'old_clipboard_reusable': False, 'later_listeners_called': True, 'new_session_established_when_valid': True,
     'credential_output': False}, 'OLD_CLIPBOARD_SURVIVES_IDENTITY_SWITCH',
    [{'id': x} for x in ['uid', 'oid', 'token', 'time', 'proxy', 'resource', 'edit-mode', 'route']])
add('RECEIVER-HANDLE', '坏订阅者不遗失真实解绑句柄', ['CR-11'], 'S049-B-NOTIFY',
    'receiverListeners首项抛错', 'register后调用返回的unregister两次，再注册新receiver',
    {'register_returns_handle': True, 'after_register_has_receiver': True, 'after_unregister_has_receiver': False,
     'other_targets_unchanged': True, 'register_new_succeeds': True, 'unregister_is_idempotent': True},
    'REGISTERED_RECEIVER_WITHOUT_UNREGISTER_HANDLE')

add('CAPABILITY-CONNECTION', '七library声明接到实际prepare与metadata', ['CR-13'], 'S049-B-CAPABILITY',
    '真实chartViewManager lookup与FilterPasteRenderer原SFC，显式renderer组件边界',
    '逐library从UI可用→receiver→wrapper→renderer.prepare→metadata采用',
    {'supported_libraries_exactly': ['g2', 's2', 'indicator', 'l7', 'l7plot', 'rich-text', 'picture-group'],
     'library_to_renderer_matches': True, 'prepare_called': True, 'expected_metadata_matches': True,
     'plugin_or_unknown_accepted': False}, 'DECLARED_SUPPORT_WITHOUT_RENDERER_CONNECTION',
    [{'id': x} for x in ['g2', 's2', 'indicator', 'l7', 'l7plot', 'rich-text', 'picture-group']])
add('CAPABILITY-TIMEOUT', '超时与map基础设施保持原合同', ['CR-13'], 'S049-B-CAPABILITY',
    'fake clock与真实组件/ready timer声明', '推进各deadline前后边界并让ready迟到',
    {'g2_s2_component_ms': 10000, 'default_renderer_ms': 12000, 'default_request_ms': 15000,
     'map_bridge_ms': 30000, 'map_component_ms': 31000, 'map_renderer_ms': 32000, 'map_ui_ms': 35000,
     'map_not_prewarmed_query_count': 0, 'late_publish': False}, 'TIMEOUT_OR_INFRASTRUCTURE_GATE_DRIFT',
    [{'id': x} for x in ['g2', 's2', 'indicator', 'l7', 'l7plot', 'rich-text', 'picture-group']])
add('CAPABILITY-QUERY-ADAPTER', '特殊查询变换与metadata拒绝顺序保持', ['CR-05', 'CR-13'], 'S049-B-CAPABILITY',
    '原fixture字段与现有权限/metadata合同', '逐query variant经真实wrapper执行',
    {'static_picture_queries': 0, 'threshold_picture_wire': {'type': 'table-info', 'render': 'antv', 'resultCount': 1},
     'picture_response_restored_type': 'picture-group/custom', 'rich_without_compare': {'resultCount': 1, 'resultMode': 'custom'},
     'rich_compare_original_result_mode': 'preserved', 's2_general_page_default': 20,
     'calParams_truthy_semantics': 'preserved', 'response_identity_before_metadata_check': True},
    'QUERY_ADAPTER_OR_REJECTION_ORDER_DRIFT',
    [{'id': x} for x in ['static-picture', 'threshold-picture', 'rich-normal', 'rich-compare', 's2-general', 's2-non-general', 'calParams-falsy', 'metadata-mismatch']])
add('CAPABILITY-DEV-PERMISSION', 'DEV启用与原权限边界保持', ['CR-13'], 'S049-B-CAPABILITY',
    '原DEV flag与三角色permission provider', '逐模式尝试复制/粘贴',
    {'production_or_flag_false_dispatch': 0, 'unknown_or_deny_dispatch': 0,
     'all_three_allow_dev_supported_dispatch': 1, 'real_permission_service_added': False,
     'deferred_modules_wired': False}, 'DEV_OR_PERMISSION_BOUNDARY_WIDENING',
    [{'id': x} for x in ['production', 'dev-flag-false', 'unknown', 'deny', 'all-allow']])

add('REGRESSION-S048', 'S048原39身份与184轨迹继续通过', ['CR-05', 'CR-13'], 'S049-B-ADOPT',
    'S048 cases-r002原字节与最终独立候选语义', '运行原s048-lifecycle-save入口',
    {'case_ids': 'original_39_exact_order', 'traces': 184, 'failed': 0, 'frozen_assets_modified': False},
    'S048_LIFECYCLE_SAVE_REGRESSION')
add('REGRESSION-RESOURCE-HISTORY', '旧资源owner与dispose合同保留', ['CR-07'], 'S049-B-RETIRE',
    '原40owner/7shape/9演进及c2-refresh-disposal50身份原字节', '运行全部原入口，再运行显式retry新入口',
    {'original_expected_unchanged': True, 'old_repeated_dispose_no_retry': True,
     'old_scope_repeat_empty': True, 'old_sentinel_channels': 'preserved', 'explicit_retry_separate': True},
    'HISTORICAL_RESOURCE_CONTRACT_WEAKENED')
add('RUNNER-VERSION', 'runner增量来源可追溯', ['CR-13'], 'S049-B-CAPABILITY',
    '当前53入口与原52前缀均冻结', '新增extensions_r002并验证原fingerprints与完整执行顺序',
    {'old_53_order_and_argv': 'exact', 'old_52_prefix': 'exact', 'extensions_r001_bytes_hash': 'unchanged',
     'new_extension_schema_and_hash_pinned': True, 'no_duplicate_path': True, 'current_count_if_single_new_entry': 54},
    'RUNNER_EXTENSION_REPLACES_OLD_DENOMINATOR')
add('HARNESS-RELIABILITY', '新harness失败可靠传播且全部恢复', ['CR-05', 'CR-07', 'CR-11', 'CR-13'], 'S049-B-PREPARE',
    '新harness实际挂载、拥有globals/timer/listener与独立临时目录', '并发两run或指定阶段受控失败',
    {'unique_tempdirs': True, 'all_registered_mounts_unmount_attempted': True, 'descriptors_equal_before': True,
     'tmp_removed': True, 'unknown_import_fails': True, 'error_exit_nonzero': True, 'primary_error_retained': True},
    'HARNESS_FALSE_GREEN_OR_GLOBAL_RESOURCE_LEAK',
    [{'id': x} for x in ['concurrent', 'unknown-import', 'mount-failure', 'assertion-failure', 'cleanup-failure', 'reporter-failure', 'child-exit7', 'missing-fixture']])
add('NEGATIVE-CONTROLS', '副作用与runner原负控保持有效', ['CR-05', 'CR-13'], 'S049-B-PREPARE',
    '原4负控与新增故障污染均为内存变体或临时manifest', '运行负控入口',
    {'original_4_controls': 'preserved', 'injected_request_store_snapshot_writes_rejected': True,
     's048_omission_rejected': True, 's049_omission_rejected': True,
     'unknown_extension_schema_rejected': True, 'duplicate_path_rejected': True}, 'NEGATIVE_CONTROL_NO_LONGER_DETECTS_REGRESSION')
add('TYPE-STAGES', '阶段类型正例与最小反例可区分', ['CR-13'], 'S049-B-CAPABILITY',
    'prepared/adopted/failed/restore_failed联合合法正例', '编译仅混用阶段字段的负例，再内存移除目标约束',
    {'valid_examples_compile': True, 'only_stage_negative_fails': True,
     'removing_stage_constraint_is_detected': True, 'unrelated_types_not_masking': True}, 'STAGE_TYPES_ARE_DECORATIVE')

unknowns = [
    {'id': 'S049-U01', 'classification': '待决政策', 'original_ids': ['CR-05', 'QAC-04'],
     'trigger': '恢复路径自身失败或外部同步编辑/身份代次变化导致checkpoint无法安全恢复',
     'expected': None, 'failure_fingerprint': None, 'status': 'blocked_oracle',
     'owner': 'root/独立预审/需要时原authority',
     'candidate': '保留journal，继续其余恢复，保持dirty与失活并明确restore_failed；用户动作/文案待冻结',
     'scope_delta_approved': False},
    {'id': 'S049-U02', 'classification': '待核实adapter幂等能力', 'original_ids': ['CR-07', 'QAC-04'],
     'trigger': '第三方destroy/remove/off副作用已完成后抛错，无法判断是否可再次调用',
     'expected': None, 'failure_fingerprint': None, 'status': 'blocked_oracle',
     'owner': 'root/独立预审/Builder查真实adapter证据',
     'candidate': '记录实际完成证据与failed项，逐adapter冻结完成探测和显式重试规则',
     'scope_delta_approved': False},
]
for row in unknowns:
    cases.append({
        'id': row['id'], 'title': row['trigger'], 'original_cr_ids': [row['original_ids'][0]],
        'original_qac_ids': ['QAC-04'], 'authority_ref': authority,
        'given': '正常故障恢复合同继续适用，额外异常政策暂无来源', 'when': row['trigger'],
        'expected': None, 'failure_fingerprint': None, 'oracle_owner': row['owner'],
        'contract_verdict': 'blocked_oracle', 'execution_verdict': 'not_run', 'behavior_verdict': 'not_observed',
        'variants': [{'id': 'policy-pending'}], 'disposition_ref': row['id'],
    })

package = {
    'schema_version': 'de_quality_s049_cases_v1', 'session_id': 'DE-EXEC-S049', 'producer_role': 'design',
    'authority': {'path': authority, 'sha256': digest(authority)},
    'design_ref': 'design-r001.md',
    'fixtures': {'base': {
        'operator': '当前DEV编辑画布的报表编辑者', 'target_id': 'chart-target', 'dataset_id': 'dataset',
        'dataPrepareState': True, 'saveActive': True, 'selected_target_matches': True,
        'copied_filter': city_tree('北京'), 'old_filter': city_tree('上海'),
        'fields': [{'id': 'city', 'deType': 0}],
        'old_data': {'value': 'old'}, 'prepared_data': {'value': 'new'},
        'old_calParams': [{'id': 'p', 'value': 'old'}],
        'other_chart': {'id': 'unrelated', 'data': 'sentinel'},
        'identity': 'synthetic-only-never-export-credentials',
        'production_fixture_lineage': '原UiC234ConcreteFixtures-r001 enum叶形态的显式合成最小例，移除可选空时间字段、fieldId改city且枚举改北京/上海，真实checkMvpFilterTree已在probe验证合法；正式harness仍绑定原source_tree_persisted并跑原多条件树回归',
    }},
    'state_axes': {
        'preparation': ['pending', 'ready', 'failed', 'abandoned'],
        'adoption': ['unadopted', 'adopting', 'adopted', 'restored', 'restore_failed'],
        'liveness': ['live', 'invalidated'], 'cleanup_item': ['pending', 'running', 'released', 'failed'],
        'settlement': ['pending', 'settled_success', 'settled_failure'],
        'save_protection': ['owner-private-session', 'editGeneration', 'dirty', 'pending', 'unknown'],
    },
    'terminal_predicates': {
        'normal_failure': '准备失败无发布，采用失败完整恢复后结算一次失败',
        'success': 'W22完成且adopted记录完成，结算一次成功，后清理独立报告',
        'cleanup_complete': '每项released；liveness invalidated并不推出cleanup complete',
        'restore_failed': '禁止声称已恢复，政策U01待决',
    },
    'forbidden_collapses': ['准备失败=已采用清理失败', 'invalidated=资源全部释放', 'snapshot数组恢复=私有代次恢复',
                            'helper通过=真实wrapper连接通过', 'loader错误=业务RED', '设计基线=独立验收',
                            '重复dispose=隐式重试', '未知adapter政策=统一拒绝'],
    'write_sites': [{'id': a, 'site': b, 'libraries': c} for a, b, c in writes],
    'resource_family': resources, 'subscription_family': channels,
    'cases': cases,
    'case_count': len(cases), 'trace_count': sum(len(c['variants']) for c in cases),
    'blocked_oracle_case_ids': [r['id'] for r in unknowns], 'open_policy_items': unknowns,
    'coverage': {cr: [c['id'] for c in cases if cr in c['original_cr_ids']]
                 for cr in ['CR-05', 'CR-07', 'CR-11', 'CR-13']},
    'regression_required': {'S048_case_count': 39, 'S048_trace_count': 184, 'current_entry_count': 53,
                            'original_prefix_count': 52, 'owner_cases': 40, 'shape_cases': 7, 'evolution_cases': 9,
                            'original_negative_controls': 4, 'original_denominator_CR': 24, 'original_denominator_QAC': 11},
    'trusted_red_requirements': ['contract valid', 'execution ok', 'expected fingerprint', 'real writes observed',
                                 'original case identity immutable', 'independent review before Builder production writes'],
    'builder_write_exclusions': ['design-r001.md', 'cases-r001.json', 'source-trace-r001.json', 'design-output',
                                'S048冻结证据和历史RED/fixture/原expectations', '业务库/服务/依赖安装/Git发布'],
    'claim_ceiling': '冻结设计案例，正式全量案例未运行，待独立预审与准入',
}
assert len({c['id'] for c in cases}) == len(cases)
write('cases-r001.json', package)

manifest = json.loads((OUT / 'design-package-r002/manifest.json').read_text())
references = []
for row in manifest['files']:
    current = digest(row['path'])
    assert current == row['digest']['value'], 'SOURCE_DRIFT:' + row['path']
    references.append({'path': row['path'], 'sha256': current, 'read_level': 'semantic_read_or_targeted_source_read',
                       'role': row['role'], 'used_for': 'authority/当前调用链/旧审查/测试入口与兼容边界'})
extras = [
    '.codex/skills/sge-governed-checkpoints/references/readers/user-oriented-acceptance-case-quality.md',
    'core/core-frontend/src/views/chart/components/views/components/g2-render-attempt.ts',
    'core/core-frontend/src/views/chart/components/js/panel/charts/map/filter-paste-ready.ts',
    'core/core-frontend/src/views/chart/components/js/panel/types/impl/l7.ts',
    'core/core-frontend/tests/quality/s048-lifecycle-save/harness.mjs',
    'core/core-frontend/tests/quality/s048-lifecycle-save/check.mjs',
    'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s048/source-trace-r002.json',
    str((OUT / 'design-r001.md').relative_to(ROOT)), str((OUT / 'cases-r001.json').relative_to(ROOT)),
    str((OUT / 'design-output/baseline-probe-r001.mjs').relative_to(ROOT)),
    str((OUT / 'design-output/baseline-result-r001.json').relative_to(ROOT)),
]
references.extend({'path': p, 'sha256': digest(p), 'read_level': 'source_or_artifact_read',
                   'used_for': '扩查资源family/真实Pinia探针/当前设计冻结'} for p in extras)

production = [
    'src/views/chart/components/views/index.vue',
    'src/custom-component/filter-copy/mvp-chart-filter-copy.ts',
    'src/custom-component/filter-copy/mvp-chart-filter-paste.ts',
    'src/custom-component/filter-copy/query-single-select-session.ts',
    'src/store/modules/data-visualization/dvMain.ts', 'src/store/modules/data-visualization/snapshot.ts',
    'src/views/chart/components/views/components/FilterPasteRenderer.vue',
    'src/views/chart/components/views/components/ChartComponentG2Plot.vue',
    'src/views/chart/components/views/components/ChartComponentS2.vue',
    'src/views/chart/components/views/components/g2-render-attempt.ts',
    'src/views/chart/components/js/panel/charts/map/filter-paste-ready.ts',
    'src/custom-component/indicator/DeIndicator.vue', 'src/custom-component/picture-group/Component.vue',
    'src/custom-component/rich-text/DeRichTextView.vue',
    'src/custom-component/filter-copy/mvp-filter-paste-capability.ts',
    'src/custom-component/filter-copy/mvp-filter-paste-coordinator.ts',
    'src/custom-component/filter-copy/mvp-filter-paste-cleanup.ts',
]
conditional = ['src/views/chart/components/editor/filter/useChartFilterCopyMvp.ts', 'src/store/modules/user.ts',
               'src/locales/zh-CN.ts', 'src/locales/en.ts', 'src/locales/tw.ts']
tests = ['tests/quality/s049-paste-reliability/check.mjs', 'tests/quality/s049-paste-reliability/harness.mjs',
         'tests/quality/s049-paste-reliability/fixtures-r001.json', 'tests/quality/s049-paste-reliability/stages.typecheck.ts',
         'tests/quality/s049-paste-reliability/tsconfig.json',
         'tests/quality/inventory-r001.json', 'tests/quality/run.mjs', 'tests/quality/check-runner.mjs',
         'tests/quality/replay-inputs-r001.json', 'tests/quality/create-replay.py', 'tests/quality/README.md']
scope = []
for p in production + conditional + tests:
    full = FRONT + p
    scope.append({'path': full, 'state': 'existing' if (ROOT / full).exists() else 'must_verify_absent_before_admission',
                  'sha256_before': digest(full) if (ROOT / full).exists() else None,
                  'condition': '仅真实调用证明需要时修改，保留原兼容语义' if p in conditional else '独立预审/准入后候选写域'})

def anchor(path, needle):
    rows = (ROOT / path).read_text().splitlines()
    hits = [i + 1 for i, line in enumerate(rows) if needle in line]
    assert hits, (path, needle)
    return {'path': path, 'line': hits[0], 'anchor': needle, 'sha256': digest(path)}

anchors = [
    (FRONT + 'src/views/chart/components/views/index.vue', 'const receiveFilterPaste'),
    (FRONT + 'src/store/modules/data-visualization/snapshot.ts', 'recordSnapshotCache(type?'),
    (FRONT + 'src/custom-component/filter-copy/query-single-select-session.ts', 'markDocumentEdited()'),
    (FRONT + 'src/custom-component/filter-copy/query-single-select-session.ts', 'active.editGeneration === session!.editGeneration'),
    (FRONT + 'src/store/modules/data-visualization/dvMain.ts', 'setViewDataDetails(viewId'),
    (FRONT + 'src/store/modules/data-visualization/dvMain.ts', 'setViewPageInfo(viewId'),
    (FRONT + 'src/custom-component/filter-copy/mvp-chart-filter-copy.ts', 'const notify ='),
    (FRONT + 'src/custom-component/filter-copy/mvp-chart-filter-paste.ts', 'export function registerMvpPasteReceiver'),
    (FRONT + 'src/store/modules/user.ts', 'clear()'),
    (FRONT + 'src/views/chart/components/views/components/ChartComponentS2.vue', 'const prepareFilterPaste'),
    (FRONT + 'src/custom-component/rich-text/DeRichTextView.vue', 'const cleanupEditor ='),
    (FRONT + 'src/custom-component/picture-group/Component.vue', 'const waitForPreparedImage'),
    (FRONT + 'tests/c2-refresh-disposal/check.mjs', 'SECOND_ENTRY_AND_REPEATS_NO_RETRY'),
    (FRONT + 'tests/quality/run.mjs', 'S048_EXTENSION_OMISSION_OR_DRIFT'),
]
connections = [
    ('S049-C-UI-RECEIVER', 'useChartFilterCopyMvp.requestMvpFilterPaste', 'views/index.receiveFilterPaste',
     'request/receiver事件，保持editSessionId/isCurrent/once resolve', '真实UI composable+receiver+wrapper触发计数'),
    ('S049-C-WRAPPER-PREPARE', 'wrapper/FilterPasteRenderer', '五renderer.prepareFilterPaste',
     '七library→五renderer family→metadata', '每library真实prepare调用/metadata与timeout'),
    ('S049-C-PACKAGE-STORE', 'PreparedPastePackage/journal', '真实dvMain各setter及canonical',
     'W01-W22存在性/值/根身份', '真实Pinia before/after fault观察'),
    ('S049-C-SNAPSHOT-OWNER', 'snapshot专用action', 'dvMain→实例私有lifecycle owner checkpoint',
     'editGeneration/dirty恢复，不改pending/unknown', '真实保存token→失败恢复→settle判定'),
    ('S049-C-RETIRE-RESOURCE', 'coordinator retirement owner', 'handle/scope/ready各项资源',
     '失活/首次dispose/显式retry分开', '每slot故障/重复/重入/两卸载顺序'),
    ('S049-C-IDENTITY-NOTIFY', 'user.clear/hook identity sync', 'clipboard业务与receiver订阅',
     '身份先失效/逐订阅容错/解绑句柄可靠', '真实user.clear cache+binding+image后续计数'),
]
trace = {
    'schema_version': 'de_quality_s049_source_trace_v1', 'lane': 'design', 'mode': 'full_baseline',
    'card_canonical_sha256': 'abd69630f4720e7bf8a904e3240590405c965dcf3716be9de6800f7f3002d127',
    'receiver_validation': 'lane_task_card validate exit0，manifest来源逐字节未漂移',
    'references': references, 'source_anchors': [anchor(p, n) for p, n in anchors],
    'builder_candidate_write_scope': scope,
    'current_design_write_scope': ['design-r001.md', 'cases-r001.json', 'source-trace-r001.json', 'design-output/'],
    'production_and_existing_test_writes_in_design': False,
    'callers': {
        'register_receiver': ['src/views/chart/components/views/index.vue'],
        'request_paste_and_receiver_subscription': ['src/views/chart/components/editor/filter/useChartFilterCopyMvp.ts'],
        'clipboard_subscription': ['src/views/chart/components/editor/filter/useChartFilterCopyMvp.ts'],
        'clipboard_invalidate': ['src/store/modules/user.ts', 'src/views/chart/components/editor/filter/useChartFilterCopyMvp.ts',
                                 'src/custom-component/filter-copy/mvp-chart-filter-copy.ts'],
        'renderer_prepare': ['src/views/chart/components/views/index.vue', 'src/views/chart/components/views/components/FilterPasteRenderer.vue'],
        'g2_scope_creation': ['src/views/chart/components/views/components/ChartComponentG2Plot.vue'],
        'map_ready_creation': ['src/views/chart/components/views/components/ChartComponentG2Plot.vue'],
        'map_ready_protocol': ['src/views/chart/components/js/panel/types/index.ts', 'src/views/chart/components/js/panel/types/impl/l7.ts',
                               'src/views/chart/components/js/panel/charts/map/map.ts', 'src/views/chart/components/js/panel/charts/map/bubble-map.ts',
                               'src/views/chart/components/js/panel/charts/map/flow-map.ts', 'src/views/chart/components/js/panel/charts/map/heat-map.ts',
                               'src/views/chart/components/js/panel/charts/map/symbolic-map.ts', 'src/views/chart/components/js/panel/charts/map/point-fallback.ts'],
        'mark_document_edited': ['src/store/modules/data-visualization/snapshot.ts', 'src/custom-component/v-query/QueryConditionConfiguration.vue'],
        'proposed_checkpoint': ['src/store/modules/data-visualization/snapshot.ts经dvMain转发'],
        'caller_search': 'rg --no-ignore -n 在src树按函数/类名称穷举，搜索排除生成物',
    },
    'connections': [{'id': i, 'source': s, 'target': t, 'contract': c, 'status': '修复连接待验证',
                     'capability_source': '已有能力复用+拟新增局部修复', 'next_observation': o,
                     'owner': 'S049 Builder/独立Validation'} for i, s, t, c, o in connections],
    'baseline': {'ref': 'design-output/baseline-result-r001.json', 'sha256': digest(str((OUT / 'design-output/baseline-result-r001.json').relative_to(ROOT))),
                 'execution_ok': True, 'controlled_behavior_red_count': 5, 'full_wrapper_mounted': False,
                 'real_user_clear_executed': False, 'independent_validation': False},
    'formal_cases': {'count': len(cases), 'trace_count': package['trace_count'], 'run': False,
                     'blocked_oracle': ['S049-U01', 'S049-U02']},
    'scope_delta': [], 'open_policy_items': unknowns,
    'claim_ceiling': '设计/冻结案例/真实代码受控基线，未授Builder准入，未关闭CR/QAC/Goal',
    'memory_used': {'path': 'MEMORY.md', 'lines': '234-244', 'use': '定位旧S047证据边界，全部当前事实已现场重核',
                    'rollout_id': '01a1b02f-dfe1-7b72-b738-2ca0b44692df'},
}
write('source-trace-r001.json', trace)
print(json.dumps({'cases': len(cases), 'traces': package['trace_count'], 'candidate_files': len(scope), 'references': len(references)}, ensure_ascii=False))
