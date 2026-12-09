import copy
import hashlib
import json
import subprocess
from pathlib import Path

root = Path.cwd()
out = root / 'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s049'
work = out / 'design-repair-output-r001'
front = 'core/core-frontend/'
src = front + 'src/'
g2 = src + 'views/chart/components/views/components/ChartComponentG2Plot.vue'
s2 = src + 'views/chart/components/views/components/ChartComponentS2.vue'
rich = src + 'custom-component/rich-text/DeRichTextView.vue'
picture = src + 'custom-component/picture-group/Component.vue'
renderer = src + 'views/chart/components/views/components/FilterPasteRenderer.vue'
wrapper = src + 'views/chart/components/views/index.vue'
scope = src + 'views/chart/components/views/components/g2-render-attempt.ts'
ready = src + 'views/chart/components/js/panel/charts/map/filter-paste-ready.ts'
label = src + 'views/chart/components/js/panel/charts/map/label-layout.ts'
assist = src + 'views/chart/components/js/panel/types/impl/g2-assist-line.ts'
tile = src + 'views/chart/components/js/panel/types/impl/g2-legend-tile.ts'
pagination = src + 'views/chart/components/js/panel/types/impl/g2-legend-pagination.ts'
slider = src + 'views/chart/components/js/panel/common/common_antv.ts'
carousel = src + 'views/chart/components/js/G2TooltipCarousel.ts'
owner = src + 'custom-component/filter-copy/query-single-select-session.ts'

def sha(path):
    return hashlib.sha256((root / path).read_bytes()).hexdigest()

def canonical_sha(value):
    return hashlib.sha256(json.dumps(value, sort_keys=True, separators=(',', ':'), ensure_ascii=False).encode()).hexdigest()

def write(path, data):
    (out / path).write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n')

def ref(path):
    return {'path': path, 'sha256': sha(path)}

old = json.loads((out / 'cases-r001.json').read_text())
cases = copy.deepcopy(old['cases'])
byid = {c['id']: c for c in cases}
base = next(p for p in (root / 'Dashboard/Artifacts').iterdir() if p.name.startswith('DT_DM-478391'))
original_fixture = str((base / 'S02-F01/MVP-20261027/UiC234ConcreteFixtures-r001.json').relative_to(root))
c2_path = str((base / 'S02-F01/planning/C2RefreshDisposalCases-r003.json').relative_to(root))
c2 = json.loads((root / c2_path).read_text())
old_c2 = c2['cases'] + c2['additional_control_cases']
assert len(old_c2) == 50

slots = []
def slot(family, slot_id, path, function, anchor, operation, fixtures, adapter='first-party', observation=None):
    lines = (root / path).read_text().splitlines()
    matches = [i + 1 for i, line in enumerate(lines) if anchor in line]
    assert matches, (path, anchor)
    row = {
        'id': family + '/' + slot_id, 'family': family, 'slot': slot_id,
        'source': {'path': path, 'function': function, 'line': matches[0], 'anchor': anchor, 'sha256': sha(path)},
        'create_owner': function + '捕获的真实对象/回调/计时器代次',
        'retire_owner': '同prepare/component本地cleanup scope，handle.dispose/onBeforeUnmount/retireNode共享',
        'operation': operation, 'adapter': adapter, 'fixture_selectors': fixtures,
        'fault_position': '此独立operation进入前一次阻断，明确未执行副作用；持续失败另轨迹',
        'completion_observation': observation or '该slot副作用计数、同target/回调身份移除、成功标记和新代sentinel',
        'attempt_budget': 2,
        'vendor_body_budget_after_entered_exception': 1 if adapter != 'first-party' else None,
        'case_id': 'S049-RESOURCE-' + family.upper(), 'trace_ids': [],
    }
    slots.append(row)

for sid, a in [('candidate-handle', 'op.node.handle?.dispose()'), ('old-handle-first', 'oldNodes.forEach'),
               ('old-handle-middle', 'oldNodes.forEach'), ('old-handle-last', 'oldNodes.forEach'),
               ('receiver-unregister', 'unregisterPaste?.()')]:
    slot('wrapper', sid, wrapper, 'receiveFilterPaste/invalidatePaste/onBeforeUnmount', a, sid,
         ['wrapper-s2'], observation='真实node/handle身份、各node dispose调用/报告、receiver实际移除')
for sid, a in [('race-timer', 'clearTimeout(timer)'), ('late-ready-handle', 'result.handle.dispose()'),
               ('render-error-reject', 'rejectRender?.()')]:
    slot('filter-renderer', sid, renderer, 'prepareFilterPaste/onBeforeUnmount', a, sid, ['wrapper-s2'])

for family, fixture in [('g2-owned', 'line'), ('g2-legacy', 'bar')]:
    for sid, anchor in [('g2-timer', 'clearTimeout(g2Timer)'), ('finish-schedule', 'finishG2Schedule?.()'),
                        ('resize-timer', 'clearTimeout(g2ResizeTimer)'), ('resize-queue', 'dequeueResize(containerId)'),
                        ('resize-observer', 'resizeObserver?.disconnect()'),
                        ('intersection-observer', 'intersectionObserver?.disconnect()')]:
        slot(family, sid, g2, 'prepareFilterPaste/dispose/onBeforeUnmount', anchor, sid, [fixture])
    slot(family, 'instance-destroy', scope if family == 'g2-owned' else g2,
         'createG2RenderAttempt.dispose' if family == 'g2-owned' else 'releaseCurrentChart',
         'ownedInstance.destroy()' if family == 'g2-owned' else 'chart?.destroy()',
         '捕获本代G2 SDK instance.destroy', [fixture], 'g2-sdk',
         'SDK入口与body分层、AFTER_DESTROY/节点seam、API返回或partial_unknown，成功SDK体不重复')
    for sid, anchor in [('assist-filter-off', "instance.off('legend:filter'"),
                        ('assist-focus-off', "instance.off('legend:focus'"),
                        ('assist-reset-off', "instance.off('legend:reset'")]:
        slot(family, sid, assist, 'installG2AssistLineVisibility.cleanup', anchor, sid, [fixture + '-assist'])
    for sid, anchor in [('tiled-afterrender-off', "chart.off('afterrender'"), ('tiled-observer', 'resizeObserver.disconnect()'),
                        ('tiled-svg-registry', 'svgLegends.clear()'), ('tiled-plot-style', 'plot.style.pointerEvents = pointerEvents'),
                        ('tiled-filter-off', "chart.off('legend:filter'"), ('tiled-focus-off', "chart.off('legend:focus'"),
                        ('tiled-reset-off', "chart.off('legend:reset'")]:
        slot(family, sid, tile, 'installG2TiledLegendStateAdapter.cleanup/restoreLegendPlots', anchor, sid,
             [fixture + '-tiled'], observation='每个旧SVG plot的pointerEvents compare-and-restore，observer/事件各自计数，new plot不变')
    for sid, anchor in [('pagination-filter-off', "chart.off('legend:filter'"),
                        ('pagination-focus-off', "chart.off('legend:focus'"),
                        ('pagination-reset-off', "chart.off('legend:reset'"),
                        ('pagination-before-off', 'chart.off(ChartEvent.BEFORE_RENDER'),
                        ('pagination-after-off', 'chart.off(ChartEvent.AFTER_RENDER'),
                        ('pagination-nav-restore-first', 'navigator.goTo = state.originalGoTo'),
                        ('pagination-nav-restore-last', 'navigator.goTo = state.originalGoTo'),
                        ('pagination-nav-state-delete', 'delete navigator[SIDE_LEGEND_NAVIGATOR_STATE]')]:
        slot(family, sid, pagination, 'installG2SideLegendPaginationAdapter.cleanup', anchor, sid,
             [fixture + '-paginated'], observation='两navigator逐项恢复/删除，外部替换goTo保持，旧失败项保留到终结')
    for sid, anchor in [('slider-move-off', "document.removeEventListener('pointermove'"),
                        ('slider-up-off', "document.removeEventListener('pointerup'"),
                        ('slider-cancel-off', "document.removeEventListener('pointercancel'"),
                        ('slider-leave-off', "dragCanvas?.removeEventListener('pointerleave'"),
                        ('slider-drag-end', 'slider?.onDragEnd()'),
                        ('slider-afterrender-off', 'chart.off(ChartEvent.AFTER_RENDER, bindSliders)'),
                        ('slider-pointerdown-off', "target.addEventListener(")]:
        slot(family, sid, slider, 'installG2SliderAdapter/endMouseDrag.cleanup', anchor, sid,
             [fixture + '-slider-drag'], observation='真实adapter安装后原target/callback解绑，pointerdown新代保护，slider.onDragEnd为受控公开API状态')
    for sid, anchor in [('carousel-scroll-cancel', 'this.cancelTooltipScroll?.()'),
                        ('carousel-interval', 'clearTimeout(this.timers.interval)'),
                        ('carousel-next-item', 'clearTimeout(this.timers.nextItem)'),
                        ('carousel-hover-timer', 'clearTimeout(this.timers.hoverLeave)'),
                        ('carousel-mouseenter-off', "removeEventListener('mouseenter'"),
                        ('carousel-mouseleave-off', "removeEventListener('mouseleave'"),
                        ('carousel-tooltip-off', 'TOOLTIP_HOVER_LEAVE_EVENT,'),
                        ('carousel-visibility-off', "removeEventListener('visibilitychange'"),
                        ('carousel-observer', 'this.intersectionObserver?.disconnect()'),
                        ('carousel-start-dequeue', 'G2TooltipCarousel.dequeueStart(this)'),
                        ('carousel-instance-delete', 'G2TooltipCarousel.instanceCache.delete(this.chart.container)'),
                        ('carousel-page-scroll-off', "removeEventListener('scroll'"),
                        ('carousel-page-scroll-timer', 'clearTimeout(G2TooltipCarousel.scrollEndTimer)'),
                        ('carousel-start-queue-timer', 'clearTimeout(G2TooltipCarousel.startQueueTimer)')]:
        slot(family, sid, carousel, 'G2TooltipCarousel.destroy/clearTimer/removeEventListeners/releasePageScrollListener',
             anchor, sid, [fixture + '-adopted-carousel'], observation='旧实例/共享队列归属，最后实例才解绑page-scroll，新同container实例保持')
    for sid, anchor in [('carousel-selection-raf', 'this.columnSelectionFrameIds.forEach(id => cancelAnimationFrame(id))'),
                        ('carousel-background-node', 'this.carouselBackground?.remove()')]:
        slot(family, sid, carousel, 'G2TooltipCarousel.cancelColumnSelectionFrames/clearElementState', anchor,
             sid, [fixture + '-adopted-carousel'], observation='本代每个RAF和保留background节点独立释放，视觉状态reset异常不跳后续资源')

for sid, p, fn, anchor, fixtures, adapter in [
    ('map-schedule-500ms', g2, 'renderPreparedMap', 'mapTimer = setTimeout', ['map-flow-before-500ms'], 'first-party'),
    ('map-render-reject', g2, 'renderPreparedMap.cancelMapPreparation', "reject(new Error('paste_map_cancelled'))", ['map-flow-before-500ms'], 'first-party'),
    ('ready-timeout-30000ms', ready, 'FilterPasteMapReady', 'clearTimeout(this.timer)', ['map-flow'], 'first-party'),
    ('ready-listener-off', ready, 'FilterPasteMapReady.listen/release', 'target.off(event, callback)', ['map-flow', 'map-heat', 'map-symbolic'], 'first-party'),
    ('scene-destroy', ready, 'FilterPasteMapReady.addCleanup', 'addCleanup(cleanup:', ['map-flow', 'map-heat', 'map-symbolic'], 'l7-scene'),
    ('view-destroy', ready, 'FilterPasteMapReady.addCleanup', 'addCleanup(cleanup:', ['map-polygon', 'bubble-map-polygon', 'map-point', 'bubble-map-point'], 'l7plot'),
    ('dot-layer-destroy', ready, 'FilterPasteMapReady.addCleanup', 'addCleanup(cleanup:', ['bubble-map-polygon', 'map-point', 'bubble-map-point'], 'l7plot'),
]:
    slot('map', sid, p, fn, anchor, sid, fixtures, adapter)
for sid, anchor in [('label-scene-off', "scene.off('destroy', cleanup)"), ('label-raf-cancel', 'cancelAnimationFrame(frame)'),
                    ('label-observer', 'observer.disconnect()'), ('label-move-off', "map.off('move', schedule)"),
                    ('label-resize-off', "map.off('resize', schedule)"), ('label-svg-remove', 'svg.remove()')]:
    slot('map', sid, label, 'attachMapLabels.cleanup', anchor, sid,
         ['map-polygon', 'bubble-map-polygon', 'map-point', 'bubble-map-point'],
         observation='真实attachMapLabels安装后六个独立副作用，fonts.ready/RAF晚到无调度，失败引用与新scene sentinel')

for sid, anchor in [('cancel-layout-wait', 'cancelS2Wait?.()'), ('strict-render-reject', 'strictS2Render?.reject('),
                    ('resolve-render-chart', 'resolvers.forEach(resolve => resolve())'), ('debounce-cancel', 'debounceRender.cancel()'),
                    ('render-timer', 'clearTimeout(timer)'), ('scroll-timer', 'clearTimeout(scrollTimer)'),
                    ('mouse-move-clear', 'const mouseMove ='), ('facet-timer-stop', 'myChart?.facet?.timer?.stop()'),
                    ('facet-scroll-cancel', 'myChart?.facet?.cancelScrollFrame()'), ('resize-observer', 'resizeObserver?.disconnect()'),
                    ('layout-after-render-off', 'sheet.off(S2Event.LAYOUT_AFTER_RENDER, afterLayout)'),
                    ('chart-destroy', 'myChart?.destroy()')]:
    slot('s2', sid, s2, 'prepareFilterPaste/onBeforeUnmount/renderChart/resolveRenderChart', anchor, sid,
         ['table-info'], 's2-sdk' if sid == 'chart-destroy' else 'first-party',
         '三个Promise链分别计数；实际方法/observer/timer/回调逐slot观察，vendor方法异常保持partial_unknown')

for sid, anchor in [('cancel-image-wait', 'cancelImageWait?.()'), ('image-wait-timer', 'clearTimeout(timer)'),
                    ('image-load-off', "image.removeEventListener('load'"), ('image-error-off', "image.removeEventListener('error'"),
                    ('carousel-interval', 'clearInterval(carouselTimer)'), ('inner-refresh-interval', 'clearInterval(innerRefreshTimer)')]:
    slot('picture', sid, picture, 'waitForPreparedImage.finish/prepareFilterPaste.dispose/onBeforeUnmount',
         anchor, sid, ['picture-group-queried'])
for sid, anchor in [('paragraph-timer', 'clearTimeout(paragraphTimer)'), ('content-timer', 'clearTimeout(timer)'),
                    ('setEdit-timer', 'const setEdit ='), ('editCursor-timer', 'const editCursor ='),
                    ('preparation-reject', 'pendingPreparationFailure?.()'), ('editor-waiters', 'const failEditorWaiters ='),
                    ('stopContent-off', "editor.off('SetContent LoadContent'"), ('field-channel-off', 'richEmitter.off(fieldChannel'),
                    ('document-cleanup-first', 'cleanups.forEach(cleanup => cleanup())'),
                    ('document-cleanup-middle', 'cleanups.forEach(cleanup => cleanup())'),
                    ('document-cleanup-last', 'cleanups.forEach(cleanup => cleanup())'), ('editor-remove', 'richEditor?.remove()')]:
    slot('richtext', sid, rich, 'cleanupEditor/prepareFilterPaste.dispose/onBeforeUnmount', anchor, sid,
         ['rich-text'], 'tinymce' if sid == 'editor-remove' else 'first-party')

fixtures = {}
traces = []
trace_evolution = []

def register(case, variant, event_steps, expected=None, extra=None, parent_variant=None):
    tid = case['id'] + '/' + variant
    assert tid not in {t['id'] for t in traces}, tid
    fixture = copy.deepcopy(old['fixtures']['base'])
    fixture.update({'selector': (extra or {}).get('fixture_selector', 'wrapper-s2'),
                    'initial_owner': (extra or {}).get('initial_owner', {'dirty': False, 'saveActive': True}),
                    'event_parameters': extra or {}, 'source_lineage': ref(original_fixture)})
    fid = 'F-' + canonical_sha(fixture)[:20]
    fixtures[fid] = {'id': fid, 'sha256': canonical_sha(fixture), 'value': fixture}
    row = {'id': tid, 'case_id': case['id'], 'variant_id': variant, 'fixture_id': fid,
           'fixture_sha256': fixtures[fid]['sha256'],
           'argv': ['node', 'tests/quality/s049-paste-reliability/check.mjs', '--case', case['id'], '--trace', tid],
           'cwd': 'core/core-frontend', 'steps': event_steps,
           'expected': copy.deepcopy(expected if expected is not None else case['expected']),
           'failure_fingerprint': case['failure_fingerprint'],
           'observe_at': ['before_action', 'after_fault_or_event', 'after_compensation_or_dispose', 'after_final_microtask'],
           'observations': ['request结算数与结果', '各slot实际副作用/对象身份', '真实owner/save事实', '报告/清理与全局恢复'],
           'execution_verdict': 'not_run', 'behavior_verdict': 'not_observed'}
    if extra:
        row.update({'parameters': extra})
    traces.append(row)
    trace_evolution.append({'parent_case_id': case['id'], 'parent_variant_id': parent_variant or variant,
                            'current_trace_id': tid, 'reason': 'F01-F04/N02确定事件/fixture/观察，原case ID保留'})
    return tid

for case in cases:
    case['parent_revision'] = 'cases-r001.json'
    case['contract_verdict'] = 'pending_independent_delta_review'
    if case['id'] in ['S049-U01', 'S049-U02']:
        continue
    cid = case['id']
    if cid.startswith('S049-RESOURCE-') and cid not in ['S049-RESOURCE-INDICATOR', 'S049-RESOURCE-REENTRANCY']:
        family = cid.removeprefix('S049-RESOURCE-').lower()
        case['when'] = '本case每条资源轨迹使用其固定slot/fixture/卸载顺序，生产dispose触发本代两轮有界处理'
        case['expected'] = {'liveness': 'invalidated', 'all_other_slots_attempted': True,
                            'released_success_count_per_slot': 1, 'failed_reference_until_final_pass': True,
                            'max_retryable_attempts': 2, 'vendor_internal_failure_completion': 'partial_unknown',
                            'terminal_report_preserves_unconfirmed': True, 'final_owner_strong_references': 0,
                            'no_new_generation_mutation': True}
        case['failure_fingerprint'] = 'RESOURCE_RETRY_UNREACHABLE_OR_FALSE_COMPLETION_OR_SKIPPED_SLOT'
        for s in [r for r in slots if r['family'] == family]:
            for fixture in s['fixture_selectors']:
                for order in ['handle-then-unmount', 'unmount-then-handle']:
                    v = s['slot'] + '/' + fixture + '/' + order
                    exp = dict(case['expected'], fault_slot=s['id'], retry_policy='before-effect-confirmed',
                               injected_failures=1, expected_fault_slot_attempts=2)
                    tid = register(case, v, ['从实际SFC/adapter创建指定资源并观测登记',
                        '在本地item尚未invoke指定slot时阻断一次，callEntered=false，副作用计数必须0',
                        '按order调用实际handle.dispose与真实组件unmount',
                        '消费唯一final microtask，随后再调用dispose验证预算不重置',
                        '逐项读回完成状态、剩余错误、新代sentinel与全局清理'], exp,
                        {'slot_id': s['id'], 'fixture_selector': fixture, 'order': order,
                         'fault': {'timing': 'local-before-vendor-invoke' if s['adapter'] != 'first-party' else 'before-effect',
                                   'callEntered': False, 'throws': 1}, 'adapter': s['adapter']},
                        parent_variant=s['slot'] + '/' + order)
                    s['trace_ids'].append(tid)
        continue
    if cid.startswith('S049-ADOPT-W'):
        case['given'] = '单次前向故障，无外部编辑/身份/save事实变化，补偿路径可执行'
        case['expected']['owner_editGeneration_dirty_pending_unknown_ack'] = 'equal_before_under_G_OWNER_and_G_SAVE'
    if cid == 'S049-RESOURCE-REENTRANCY':
        case['when'] = '旧资源释放过程中重入实际dispose/remove/replace，随后真实dispose或final microtask只重试可安全重试失败项'
        case['expected']['retry_entry'] = 'production_dispose_or_owned_final_microtask'
    if cid.startswith('S049-OWNER-'):
        if cid == 'S049-OWNER-FOREIGN-EDIT':
            case['expected'] = {'owned_other_slots': 'compensated_once_if_still_owned',
                               'external_fields': 'equal_after_event', 'owner_state': 'equal_current_after_event',
                               'save_facts': 'never_restored', 'restored': False, 'result_reason': 'paste_failed'}
            events = [
                ('style-edit', 'after-W06', 'style.width=777并调用真实markDocumentEdited', 'style', True),
                ('session-ABA', 'after-W16', 'invalidate并begin新owner会话，换canonical根再回相同resource ID', 'session', None),
                ('pending-settle', 'after-W18', '真实settleSave success，intentDigest与该token匹配', 'save-success', False),
                ('scope-change', 'after-W18', '真实captureSaveIntent对新scope登记update token', 'save-capture', True),
                ('same-field', 'after-W01', '外部customFilter换深圳合法tree并真实markDocumentEdited', 'tree', True),
            ]
            for vid, point, event, field, dirty in events:
                for observer_order in ['external-first', 'external-last']:
                    exp = dict(case['expected'], external_field=field,
                               owner_dirty='equals_after_event' if dirty is None else dirty)
                    register(case, vid + '/' + observer_order, ['挂载真实wrapper及UI hook并捕获before',
                        f'执行到{point}', event, '在下一发布检查点抛主错误并停止前向写入',
                        '逐项按G-WRITE有界补偿并完成退役'], exp,
                        {'event': vid, 'event_point': point, 'watcher_registration_order': observer_order}, parent_variant=vid)
            continue
        if cid == 'S049-OWNER-PENDING-SAVE':
            case['expected'] = {'save_outcome': 'success', 'pending': 0, 'clean_if_same_intent': True,
                                'owner_and_snapshot_after_rollback': 'equal_before', 'unrelated_scope_facts': 'unchanged'}
            for method in ['create', 'update']:
                for dirty in [False, True]:
                    register(case, method + '/' + ('dirty' if dirty else 'clean'),
                        ['真实保存API开始并暂停response，记录token和before', 'W20后注入一次故障，G-SAVE/G-OWNER无外部变化',
                         '恢复本次写入及ownEditDelta', '交付原response并通过真实保存调用链settle'],
                        extra={'method': method, 'initial_owner': {'dirty': dirty, 'saveActive': True}}, parent_variant=method)
            continue
        for point in ['W18', 'W19', 'W20']:
            register(case, 'after-' + point, ['设置case指定clean/dirty/unmanaged/dataPrepareState起点',
                '执行真实snapshot内部到' + point, 'after-write一次失败', '无外部guard变化下完整补偿'],
                extra={'fault_point': point}, parent_variant='default')
        continue
    if cid == 'S049-PREP-RESPONSE-ID':
        for field in ['id', 'type', 'render']:
            register(case, 'wrong-' + field, ['合法准备查询', '仅修改response.' + field + '为不匹配值', '执行真实wrapper身份检查'],
                     extra={'response_mismatch_field': field}, parent_variant='default')
        continue
    if cid in ['S049-PREP-CONTEXT', 'S049-PREP-CLONE-CANDIDATE']:
        for point in (['filter-read', 'context-clone'] if cid == 'S049-PREP-CONTEXT' else ['candidate-view-clone', 'candidate-tree-clone']):
            register(case, point, ['装载真实wrapper及合法fixture', '仅在' + point + '一次throw',
                     '确认未进入采用，候选有限退役且请求结算一次'], extra={'fault_point': point}, parent_variant='default')
        continue
    if cid == 'S049-NOTIFY-REPORTER':
        for channel in ['invalidate', 'sync', 'register', 'unregister', 'observation']:
            register(case, channel, ['登记三订阅者', 'middle listener抛错', '错误reporter另抛一次', '仅执行' + channel + '该入口'],
                     extra={'channel': channel}, parent_variant='default')
        continue
    if cid == 'S049-NOTIFY-SNAPSHOT':
        for v in case['variants']:
            for throwing in [False, True]:
                register(case, v['id'] + '/' + ('throw' if throwing else 'return'),
                    ['首订阅者移除last并新增new', '首项' + ('抛错' if throwing else '返回'),
                     '完成第一轮快照通知', '第二轮通知后读两轮实际调用序列'],
                    extra={'channel': v['id'], 'first_throws': throwing}, parent_variant=v['id'])
        continue
    if cid == 'S049-CAPABILITY-TIMEOUT':
        for v in case['variants']:
            lib = v['id']
            boundaries = [('component', 31000), ('bridge', 30000), ('renderer', 32000), ('request', 35000)] if lib in ['l7', 'l7plot'] else (
                [('component', 10000), ('renderer', 12000), ('request', 15000)] if lib in ['g2', 's2', 'rich-text', 'picture-group'] else
                [('renderer', 12000), ('request', 15000)])
            for timer, ms in boundaries:
                register(case, lib + '/' + timer, ['仅指定timer所在层保持ready pending，外层deadline保持原层级',
                    f'fake clock推进到{ms-1}毫秒确认尚未该timer结算', f'推进到{ms}确认该层超时',
                    '交付迟到ready再检查无发布与有限清理'],
                    extra={'library': lib, 'timer_layer': timer, 'deadline_ms': ms}, parent_variant=lib)
        continue
    if cid == 'S049-LIFECYCLE-TYPE-SWITCH':
        case['expected']['old_current_ownership'] = '旧paste renderer必须退役，legacy新类型renderer保持，新旧资源代次隔离'
    if cid == 'S049-REGRESSION-RESOURCE-HISTORY':
        case['when'] = '原40owner/7shape/9演进保持独立原入口；旧c2按c2_case_evolution逐50案运行现行维护入口'
        case['expected'] = {'historical_originals_preserved': True, 'normal_success_once': True,
                            'failure_retry': 'bounded_two_attempts_with_current_oracle', 'original_40_7_9': 'preserved',
                            'case_evolution_count': 50, 'sentinel_identity_in_report': True}
        case['variants'] = [{'id': 'owner40'}, {'id': 'shape7'}, {'id': 'evolution9'}, {'id': 'c2-current50'}]
    if cid == 'S049-NEGATIVE-CONTROLS':
        case['variants'] = [{'id': n} for n in ['identity', 'unknown', 'callback', 'toolbar',
            'request-contamination', 'store-contamination', 'snapshot-contamination', 's048-omission', 's049-omission', 'unknown-schema', 'duplicate-path']]
    if cid == 'S049-TYPE-STAGES':
        case['variants'] = [{'id': n} for n in ['prepared-positive', 'adopted-positive', 'failed-positive', 'restore-failed-positive',
            'stage-negative', 'constraint-removal-control']]
    for v in case['variants']:
        steps = ['装载本case固定fixture并捕获before', {'action': case['when'], 'parameters': v},
                 '执行此确定事件序列，读回expected指定谓词', 'finally统一卸载与恢复']
        if cid == 'S049-LIFECYCLE-OUT-OF-ORDER':
            steps = ['请求A开始query', '目标/context变化使A失效', '请求B开始并完成采用', 'A迟到query/ready',
                     '确认A未发布，B保持active，分别结算与退役']
        register(case, v['id'], steps, extra=v, parent_variant=v['id'])
        if cid == 'S049-NEGATIVE-CONTROLS' and v['id'] in ['identity', 'unknown', 'callback', 'toolbar']:
            traces[-1]['child_argv'] = ['node', 'tests/quality/s048-lifecycle-save/check.mjs', '--mutation', v['id']]
            traces[-1]['expected'] = {'execution_ok': True, 'child_exit': 1, 'classification': 'bounded_negative_control_assertion',
                                     'business_case': {'identity': 'S048-PRECHECK-TARGET', 'unknown': 'S048-UNKNOWN-CREATE',
                                         'callback': 'S048-INFLIGHT-CREATE-CONFIRM', 'toolbar': 'S048-TOOLBAR-CALLER-EFFECTS'}[v['id']]}
        if cid == 'S049-REGRESSION-S048':
            traces[-1]['child_argv'] = ['node', 'tests/quality/s048-lifecycle-save/check.mjs']
        if cid == 'S049-REGRESSION-RESOURCE-HISTORY' and v['id'] != 'c2-current50':
            traces[-1]['child_argv'] = ['node', 'tests/quality/s048-lifecycle-save/check.mjs'] if v['id'] == 'evolution9' else [
                'node', 'tests/filter-copy-query-saved-canvas-owner/saved-canvas-owner.test.mjs', '--mode', 'green']
            traces[-1]['observe_child_path'] = {'owner40': 'case_results.length=40', 'shape7': 'api_shape_guard_self_test_count=7',
                'evolution9': 'S048-QUALITY-EXTENSION dependency-evolution-positive-and-negative.trials.length=9'}[v['id']]

# U01 replaces the old null oracle, with every compound condition separately identified.
u1 = byid['S049-U01']
u1.update({'authority_pointer': ['/findings/4'], 'expected': {
    'compensation_per_owned_slot_max': 1, 'other_compensations_continue': True,
    'main_and_compensation_errors_separate': True, 'foreign_fields_and_save_facts_preserved': True,
    'restored_only_if_all_owned_values_and_owner_restored': True, 'result': {'ok': False, 'reason': 'paste_failed'},
    'new_human_approval_required': False}, 'failure_fingerprint': 'BOUNDED_RECOVERY_FALSE_RESTORED_OR_ERASED_FOREIGN_FACT',
    'contract_verdict': 'pending_independent_delta_review', 'when': '具体轨迹指定W点、补偿故障或真实owner/save事件'})
u1.update({'behavior_id': 'S049-B-ADOPT', 'user_scenario_id': 'S049-SC-PASTE'})
for w in old['write_sites']:
    register(u1, 'compensation-fails-' + w['id'], ['准备全部可达本分支写点的fixture',
        '完成本分支前向写入后抛主错误', '在' + w['id'] + '补偿写前持续throw，其他补偿可执行',
        '每项最多一次补偿，确认所有其他已写项继续，残余文档决定本次dirty处理'],
        extra={'fault_point': w['id'], 'fixture_selector': w['libraries'][0], 'failure': 'compensation-persistent'})
for event in ['capture-new-pending', 'mark-sent', 'settle-unknown', 'settle-success-clean', 'late-ack-unknown', 'existing-unknown']:
    for point in ['after-W06', 'after-W18']:
        register(u1, event + '/' + point, ['真实保存调用链建立指定pending/unknown状态', '发布到' + point,
            '同步执行真实owner事件' + event, '记录event_after_owner全部可观察状态', '注入主错误并有界补偿',
            '比较owner dirty/ACK/pending/unknown与event_after状态，不回写旧值'],
            dict(u1['expected'], owner_dirty='equals_event_after_owner_dirty', guard='G_SAVE_changed_or_existing_unknown_preserved'),
            {'event': event, 'event_point': point})
for hook in ['pinia-before-action', 'pinia-after-action', 'wrapper-view-watcher', 'wrapper-context-watcher', 'ui-target-watcher']:
    for order in ['external-first', 'external-last']:
        register(u1, 'own-mark-bridge/' + hook + '/' + order, [
            '实际withFilterPasteDocumentEdit发一次性实例私有ownEditToken',
            'coordinator→snapshot.recordSnapshotCache第三参数→dvMain→owner显式传递该token',
            '在' + hook + '同步回调按' + order + '注册次序调用无参markDocumentEdited',
            '在W20后抛主错误并补偿，读取own标记消费数和externalEditVersion',
            '再次传同token以及错误token验证不再获own许可，最后退出事务使token失效'],
            dict(u1['expected'], own_token_consumptions=1, external_noarg_marks=1,
                 external_generation_preserved=True, reused_or_wrong_token_is_own=False),
            {'hook': hook, 'registration_order': order, 'own_bridge': 'explicit_optional_token'})

u2 = byid['S049-U02']
u2.update({'authority_pointer': ['/findings/6'], 'expected': {'vendor_partial_exception': 'partial_unknown',
    'subsequent_noop_not_released': True, 'other_first_party_slots_continue': True,
    'known_before_effect_retry_max': 2, 'entered_partial_vendor_reinvocation': 0,
    'final_report_unknown_retained': True, 'infinite_recovery_promised': False},
    'failure_fingerprint': 'VENDOR_NOOP_OR_TERMINAL_FLAG_FALSE_RELEASE',
    'contract_verdict': 'pending_independent_delta_review'})
u2.update({'behavior_id': 'S049-B-RETIRE', 'user_scenario_id': 'S049-SC-PASTE'})
for adapter in ['s2-sdk', 'tinymce', 'g2-sdk', 'l7plot', 'l7-scene', 'first-party-composite']:
    for outcome in ['normal-api-return', 'before-effect-once', 'before-effect-persistent', 'partial-internal-throw']:
        register(u2, adapter + '/' + outcome, ['装载绑定版本的原方法或first-party原cleanup控制流',
            '仅在此adapter指定阶段注入' + outcome, '执行其生产owner两轮策略，观察API入口/body/本地项分层',
            '在终结report读completion与首次错误，禁止用destroyed/removed或无异常二次调用作为全释放'],
            extra={'adapter': adapter, 'outcome': outcome, 'fixture_selector': adapter})

# Every old c2 identity gets a current version disposition and exact registry rows.
c2_evolution = []
history_case = byid['S049-REGRESSION-RESOURCE-HISTORY']
for c in old_c2:
    failure = bool(c.get('throw_instance') or c.get('destroy_throws'))
    row = {'historical_case_id': c['case_id'], 'historical_case_sha256': canonical_sha(c),
           'historical_contract': ref(c2_path), 'fixture': c['fixture'], 'order': c['order'],
           'historical_expected': c.get('expected', c.get('expected_layer_counts', c.get('expected_counts'))),
           'status': 'evolved_failure_retry' if failure else 'preserved_normal_behavior',
           'authority': ['CR-07', 'QAC-04', 'CR-05提交后清理独立反馈'],
           'preserved': ['normal SDK成功体恰一次', 'active引用先清空', '代次隔离', '无query/Store发布', '首sentinel identity可定位'],
           'changed': ['失败项最多2次before-effect尝试', '错误以CleanupReport独立反馈', '固定warning/外抛计数不再作为释放证明'] if failure else [],
           'reason': '历史no-retry数值为旧有界修复观察，原CR07当前明确要求安全失败重试' if failure else '正常场景与原AC一致',
           'current_trace_ids': []}
    for scenario in (['historical-opaque-destroy-entry', 'persistent-local-before-invoke', 'transient-local-before-invoke'] if failure else ['normal']):
        expected = {'canonical_unchanged': True, 'new_generation_safe': True, 'active_reference_null_before_destroy': True,
                    'query_store_writes': 0, 'all_other_cleanup_attempted': True}
        if failure:
            expected.update({'local_release_attempt_count': 1 if scenario.startswith('historical') else 2,
                'current_destroy_entry_count': 1 if scenario.startswith('historical') or scenario.startswith('transient') else 0,
                'sdk_body_count': 1 if scenario.startswith('transient') else 0,
                'completion': 'partial_unknown' if scenario.startswith('historical') else
                    ('exhausted_before_effect' if scenario.startswith('persistent') else 'api_returned'),
                'first_sentinel_identity_in_report': True, 'unmount_escape': False})
        else:
            expected.update({'primary_sdk_counts': c.get('expected_counts', [1]), 'destroy_success_repeat_count': 0})
        tid = register(history_case, c['case_id'] + '/' + scenario, ['复用原fixture及实际SFC prepare/activate',
            '按原case.refresh完成稳定current并读真实owner', '按原order执行且故障场景使用' + scenario,
            '消费final microtask，重复dispose不超预算，读取各层计数及report'], expected,
            {'historical_case_id': c['case_id'], 'fixture_selector': c['fixture'], 'order': c['order'], 'scenario': scenario},
            parent_variant=c['case_id'])
        traces[-1]['argv'] = ['node', 'tests/quality/s049-paste-reliability/c2-current.mjs', '--case', c['case_id'], '--scenario', scenario]
        row['current_trace_ids'].append(tid)
    c2_evolution.append(row)

# Bind installed vendor facts without changing installed files or depending on unpinned ranges.
dep = json.loads((root / front / 'package.json').read_text())
local_lock_path = front + 'node_modules/.package-lock.json'
local_lock = json.loads((root / local_lock_path).read_text())
vendors = [('@antv/s2', 'esm/sheet-type/spread-sheet.js', 's2-sdk'),
           ('tinymce', 'tinymce.js', 'tinymce'), ('@antv/g2', 'lib/api/runtime.js', 'g2-sdk'),
           ('@antv/l7plot', 'dist/esm/core/map/index.js', 'l7plot'),
           ('@antv/l7-core', 'es/services/scene/SceneService.js', 'l7-scene')]
adapters = []
for name, file, aid in vendors:
    package_path = front + 'node_modules/' + name + '/package.json'
    p = json.loads((root / package_path).read_text())
    lock = local_lock['packages']['node_modules/' + name]
    adapters.append({'id': aid, 'package': name, 'installed_version': p['version'],
        'package_metadata': ref(package_path), 'method_source': ref(front + 'node_modules/' + name + '/' + file),
        'dependency_declaration': {'source': ref(front + 'package.json'), 'range': dep.get('dependencies', {}).get(name),
                                   'transitive': name not in dep.get('dependencies', {})},
        'installed_lock': {'source': ref(local_lock_path), 'pointer': '/packages/node_modules~1' + name.replace('/', '~1'),
                           'version': lock['version'], 'resolved': lock.get('resolved'), 'integrity': lock.get('integrity')},
        'completion_normal': 'api_returned_with_public_API_boundary_only',
        'completion_after_entered_throw': 'partial_unknown',
        'retry_after_confirmed_before_effect': 'max2_by_production_owner',
        'retry_after_partial': 'read_only_observe_no_vendor_reinvoke',
        'version_policy': '若版本或method SHA漂移先复核此有限adapter控制流并冻结delta，不扩为全部vendor审计'})

new = copy.deepcopy(old)
new.update({'schema_version': 'de_quality_s049_cases_v2', 'parent_ref': ref(str((out / 'cases-r001.json').relative_to(root))),
    'design_ref': 'design-r002.md', 'cases': cases, 'traces': traces,
    'fixture_definitions': list(fixtures.values()), 'resource_slots': slots,
    'resource_family': {f: [s['id'] for s in slots if s['family'] == f] for f in old['resource_family']},
    'adapter_evidence': adapters, 'c2_case_evolution': c2_evolution, 'trace_evolution': trace_evolution,
    'case_count': len(cases), 'trace_count': len(traces), 'historical_r001_declared_variant_count': 282,
    'blocked_oracle_case_ids': [], 'open_policy_items': [],
    'U01_U02_disposition': '当前授权内内部工程策略已冻结预期，待独立delta审查；非实现或验收',
    'formal_harness_argv_contract': {'entry': 'node tests/quality/s049-paste-reliability/check.mjs',
        'supported_options': ['--case', '--trace', '--output'], 'default': '固定顺序执行traces全集',
        'unknown_or_duplicate_option': 'exit_nonzero', 'fixture_manifest_required': True,
        'c2_current_entry': 'node tests/quality/s049-paste-reliability/c2-current.mjs --case <historical-id> --scenario <scenario>'},
    'owner_guards': {'G_OWNER': ['session object', 'epoch', 'phase', 'revision', 'commitId', 'tokenGeneration', 'saveActive',
                                   'targetId', 'scope', 'scopeGeneration', 'scopeIdentity', 'editGeneration', 'externalEditVersion'],
        'G_SAVE': {'stamp': 'private saveFactsVersion', 'increment_before_effects': ['captureSaveIntent成功改变保存事实',
            'markSaveSent成功改变sent', 'settleSave改变pending/unknown/ACK/archived ACK/overlap/dirty'],
            'never_restored': ['pending', 'unknown', 'saveSequence', 'saveSeq', 'sent', 'ACK', 'scope', 'overlap']},
        'G_WRITE': ['target/slot identity', 'own preimage', 'own postimage', 'external slot version', 'one-consumption write permit']},
    'cleanup_policy': {'retry_budget': 2, 'production_entry': 'scope.dispose via handle/unmount/retireNode',
        'final_retry': 'single owned queueMicrotask', 'partial_vendor_retry': False,
        'final_completion_states': ['released', 'api_returned', 'exhausted', 'partial_unknown', 'unconfirmed_async'],
        'references_held_until': 'final pass report creation and callback completion',
        'after_terminal': 'release scope resource strong references, retain sanitized immutable terminal report',
        'late_ready': 'captured operation retirement closure handles actual returned handle with same finite policy'},
    'runner_compatibility': {'old_validateInventory_call': 'validateInventory(inventory) returns old56+S048 extension source entries=57',
        'new_validateInventory_call': "validateInventory(inventory,{version:'s049-v1'}) returns latest with extensions_r002",
        'runSuite': 'explicitly selects s049-v1, validates latest schema/hash/omission/duplicates',
        'S048_frozen_quality_assertion_edited': False,
        'original_52_prefix_and_s048_53rd_argv': 'preserved', 'new_default_entry_count_if_one_extension': 54},
    'formal_cases_executed': 0,
    'claim_ceiling': 'r002冻结设计与逐轨迹映射，正式harness与生产修复仍待分阶段准入/独立证据'})
new['state_axes']['cleanup_item'] = ['pending', 'running', 'released', 'api_returned', 'retryable_failed', 'exhausted', 'partial_unknown', 'unconfirmed_async']
new['terminal_predicates']['cleanup_complete'] = 'first-party逐项已released；vendor独立记录api_returned/partial_unknown/unconfirmed_async，不据顶层返回推导内部全释放'
new['terminal_predicates']['restore_failed'] = '按U01有界尝试，保留残余与外部事实，失败反馈且不声明restored；oracle已冻结待审'
new['forbidden_collapses'] = [x for x in new['forbidden_collapses'] if x != '重复dispose=隐式重试'] + [
    '重复dispose=重新释放成功项', 'vendor顶层正常返回=任意内部资源已全部释放', '同栈无参mark=own mark']
new['builder_write_exclusions'].extend(['design-r002.md', 'cases-r002.json', 'source-trace-r002.json', 'design-repair-output-r001'])
map_root = src + 'views/chart/components/js/panel/charts/map/'
for s in slots:
    if s['family'] == 'map':
        names = ['flow-map.ts', 'heat-map.ts', 'symbolic-map.ts'] if s['slot'] == 'scene-destroy' else (
            ['map.ts', 'bubble-map.ts', 'point-fallback.ts'] if s['slot'].startswith(('view-', 'dot-', 'label-')) else [])
        s['creation_sites'] = [dict(ref(map_root + n), function='drawChart/attachMapLabels',
            anchors=['addCleanup', 'attachMapLabels'] if s['slot'].startswith('label-') else ['addCleanup']) for n in names]
for case in cases:
    case['trace_ids'] = [t['id'] for t in traces if t['case_id'] == case['id']]
    case['variants'] = [{'id': t['variant_id'], 'trace_id': t['id']} for t in traces if t['case_id'] == case['id']]
    case['execution_verdict'] = 'not_run'
    case['behavior_verdict'] = 'not_observed'
assert len(cases) == 89
assert len(set(t['id'] for t in traces)) == len(traces)
assert all(c['expected'] is not None and c['failure_fingerprint'] for c in cases)
assert all(c['trace_ids'] for c in cases)
write('cases-r002.json', new)

findings = json.loads((out / 'pre-review-findings-r001.json').read_text())
dispositions = {'schema_version': 's049_design_repair_dispositions_v1', 'review_round_inherited': 1,
    'next_review_round': 2, 'max_rounds': 3, 'remaining_rounds_before_next_review': 2,
    'source_review': ref(str((out / 'pre-review-r001.md').relative_to(root))), 'items': []}
descriptions = {
    'F01': 'U01有界补偿、G-OWNER/G-SAVE/G-WRITE、四类具体事件/恢复guard；owner新4轨迹证明save事实独立变化',
    'F02': 'U02有限adapter完成状态、partial/unknown保留与版本/源码/lock绑定，进入vendor后异常不凭二次返回判完成',
    'F03': '真实dispose两轮预算、scope/retireNode/微任务/late-ready持有与终结，50旧c2逐case演进',
    'F04': 'label/G2 resize/三legend内部/slider/carousel/mapTimer/S2 settlement逐slot来源与轨迹',
    'N01': '预分配缩短可抛段，仅一个owner事务API，snapshot复用原action，条件写域保留条件',
    'N02': '89原case ID全保留，每trace固定fixture/argv/步骤/观察与hash，复数条件展开，计数独立于执行',
}
for f in findings['findings']:
    code = f['id'].split('-')[-1]
    dispositions['items'].append({'finding_id': f['id'], 'disposition': '已修订设计，待独立复审',
        'accepted': True, 'change': descriptions[code], 'design_ref': 'design-r002.md',
        'case_ref': 'cases-r002.json', 'implementation_complete': False, 'independent_resolution': None})
write('design-repair-output-r001/dispositions-r001.json', dispositions)

old_trace = json.loads((out / 'source-trace-r001.json').read_text())
new_sources = [label, assist, tile, pagination, slider, carousel]
candidate = copy.deepcopy(old_trace['builder_candidate_write_scope'])
existing = {r['path'] for r in candidate}
for p in new_sources + [front + 'tests/c2-refresh-disposal/check.mjs', front + 'tests/quality/s049-paste-reliability/c2-current.mjs']:
    if p in existing:
        continue
    state = subprocess.run(['git', 'ls-files', '--error-unmatch', '--', p], capture_output=True).returncode == 0
    candidate.append({'path': p, 'state': 'existing' if (root / p).exists() else 'must_verify_absent_before_admission',
        'sha256_before': sha(p) if (root / p).exists() else None, 'tracked': state,
        'condition': '仅本family cleanup函数或版本路由窄域；先追加写前基线，匹配准入后实现'})

delta_paths = [str((out / n).relative_to(root)) for n in ['design-repair-intake-r001.md', 'pre-review-r001.md',
    'pre-review-findings-r001.json', 'pre-review-output/adapter-result-r001.json', 'pre-review-output/map-label-result-r001.json',
    'pre-review-output/manifest-r001.json', 'design-r002.md', 'cases-r002.json',
    'design-repair-output-r001/dispositions-r001.json', 'design-repair-output-r001/owner-guard-probe-r001.mjs',
    'design-repair-output-r001/owner-guard-result-r001.json']] + new_sources + [
    owner, s2, g2, ready, scope, c2_path, original_fixture, front + 'tests/c2-refresh-disposal/README.md',
    front + 'tests/c2-refresh-disposal/check.mjs', front + 'package.json', local_lock_path]
delta_paths.extend([front + 'tests/quality/s048-lifecycle-save/check.mjs',
    front + 'tests/filter-copy-query-saved-canvas-owner/saved-canvas-owner.test.mjs',
    str((out.parent / 's048/validation/negative-controls-summary-r002.json').relative_to(root))])
delta_paths.extend(map_root + n for n in ['flow-map.ts', 'heat-map.ts', 'symbolic-map.ts', 'map.ts', 'bubble-map.ts', 'point-fallback.ts'])
delta_paths.extend([front + 'node_modules/@antv/l7/package.json', front + 'node_modules/@antv/l7-scene/package.json'])
for a in adapters:
    delta_paths.extend([a['package_metadata']['path'], a['method_source']['path']])
delta_refs = [ref(p) for p in dict.fromkeys(delta_paths)]
for r in old_trace['references']:
    assert sha(r['path']) == r['sha256'], 'PARENT_SOURCE_DRIFT:' + r['path']
trace = {'schema_version': 'de_quality_s049_source_trace_v2', 'lane': 'design', 'mode': 'delta',
    'card_canonical_sha256': '55b4df522d83c3e91a317555f206f0b982ca5a66282c16427fb4c35a9ec01bf0',
    'parent_trace_ref': ref(str((out / 'source-trace-r001.json').relative_to(root))),
    'parent_references': '逐SHA复核未漂移，未重复全基线日志', 'delta_references': delta_refs,
    'builder_candidate_write_scope': candidate, 'candidate_count': len(candidate),
    'write_scope_is_upper_bound_not_required_edits': True,
    'new_candidate_sources': new_sources,
    'new_source_baselines': ['baseline-addendum-r001', 'baseline-addendum-r002'],
    'owner_api_delta': {'proposed': ['withFilterPasteDocumentEdit(run)'], 'dvMain_forwarder': True,
        'new_consumers': ['wrapper局部coordinator'],
        'own_mark_bridge': ['recordSnapshotCache(type, viewId, ownEditToken?)',
                           'dvMain.markQuerySingleSelectDocumentEdited(ownEditToken?)', 'owner.markDocumentEdited(ownEditToken?)'],
        'own_guard': '实例私有WeakMap精确token身份/session/一次消费，任何无参或重复/错误token按external mark',
        'ordinary_mark_and_snapshot_contract': 'preserved'},
    'resource_slot_count': len(slots), 'resource_slot_mapping': 'cases-r002.json#/resource_slots',
    'resource_additional_callers': {
        'attachMapLabels': ['map.ts', 'bubble-map.ts', 'point-fallback.ts'],
        'legend_adapters': ['ChartComponentG2Plot owned scope和legacy清理'],
        'slider_adapter': ['ChartComponentG2Plot.prepare/renderG2，经common_antv.installG2SliderAdapter'],
        'carousel_cleanup': ['ChartComponentG2Plot owned/legacy cleanup，经G2TooltipCarousel.destroyByContainer'],
        'retry_entry': ['handle.dispose', 'child.onBeforeUnmount', 'wrapper.retireNode', 'late-ready Promise handler', 'single final microtask'],
    },
    'adapter_evidence_ref': 'cases-r002.json#/adapter_evidence',
    'c2_case_evolution_count': len(c2_evolution), 'c2_case_evolution_ref': 'cases-r002.json#/c2_case_evolution',
    'case_identity': {'parent_count': 89, 'current_count': len(cases), 'same_case_ids_same_order': True,
                      'old_declared_variants': 282, 'current_explicit_traces': len(traces),
                      'fixture_instances': len(fixtures), 'formal_executed': 0, 'blocked_oracle': []},
    'review_budget': {'artifact_identity': 'DE-EXEC-S049/design-r001', 'completed_round': 1, 'next_round': 2, 'max_rounds': 3},
    'new_probe': {'path': 'design-repair-output-r001/owner-guard-result-r001.json', 'rows': 4,
                   'execution_ok': True, 'new_candidate_guard_executed': False},
    'disposition_ref': 'design-repair-output-r001/dispositions-r001.json', 'scope_delta': [],
    'human_approval_added': False, 'production_or_existing_tests_modified_by_design': False,
    'claim_ceiling': '设计delta修订/冻结oracle与轨迹，待同身份独立复审，未授准入/验收',
}
write('source-trace-r002.json', trace)
print(json.dumps({'cases': len(cases), 'traces': len(traces), 'slots': len(slots), 'fixtures': len(fixtures),
                  'candidate_paths': len(candidate), 'delta_refs': len(delta_refs)}, ensure_ascii=False))
