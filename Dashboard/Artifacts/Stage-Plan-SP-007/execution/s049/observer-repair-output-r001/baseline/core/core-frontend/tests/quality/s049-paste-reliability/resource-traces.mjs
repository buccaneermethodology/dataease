import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { canonicalSha, root, sha } from './registry.mjs'
import { createStoreHarness, drain } from './harness.mjs'
import {
  completeRecordedPredicates,
  cleanupReportObservations,
  vendorCleanupObservation,
  productionCleanupRoles
} from './observation-evidence.mjs'
import {
  createRendererHarness,
  sleep,
  installVendorMethod,
  loadG2Scope,
  instrumentExpressions
} from './resource-harness.mjs'

const same = (left, right) => JSON.stringify(left) === JSON.stringify(right)
const compare = (expected, actual) =>
  Object.entries(expected)
    .filter(([key, value]) =>
      ['max_retryable_attempts', 'known_before_effect_retry_max'].includes(key) &&
      typeof value === 'number' &&
      typeof actual[key] === 'number'
        ? actual[key] > value
        : !same(value, actual[key])
    )
    .map(([predicate, expected]) => ({ predicate, expected, actual: actual[predicate] ?? null }))

export function generationState(renderer, ready) {
  const state = renderer.snapshot()
  const instance = state.myChart || state.richEditor || ready.handle?.instance
  const body = state.richEditor?.getBody?.()
  const timers = Object.entries(state)
    .filter(([key, value]) => /timer/i.test(key) && value != null)
    .map(([name, timer]) => [
      name,
      timer,
      {
        running: typeof timer?._destroyed === 'boolean' ? timer._destroyed === false : undefined,
        destroyed: typeof timer?._destroyed === 'boolean' ? timer._destroyed : undefined
      }
    ])
  let scene
  if (instance?.getScene) scene = instance.getScene()
  return {
    state,
    instance,
    body,
    body_connected: body?.isConnected,
    scene,
    instance_destroy_count: instance?.destroyCount,
    scene_destroy_count: scene?.destroyCount,
    timers,
    effects_count: renderer.effects.length,
    queries: renderer.effects.filter(effect => effect[0] === 'query').length,
    element: renderer.binding.current.value.element
  }
}

export function compareGeneration(before, after, fixture) {
  const checks = {
    instance_identity: after.instance === before.instance,
    instance_destroy_count: after.instance_destroy_count === before.instance_destroy_count,
    effects_count: after.effects_count === before.effects_count,
    queries: after.queries === before.queries
  }
  if (fixture.library === 'picture-group') {
    checks.picture_alive = before.state.pictureAlive === true && after.state.pictureAlive === true
    checks.element_identity = before.element === after.element
  } else if (fixture.library === 'rich-text') {
    checks.instance_created = before.instance != null
    checks.rich_alive = before.state.richAlive === true && after.state.richAlive === true
    checks.editor_identity = before.state.richEditor === after.state.richEditor
    checks.editor_body_created = before.body != null
    checks.editor_body_identity = before.body === after.body
    checks.editor_dom_connected = before.body_connected === true && after.body_connected === true
  } else {
    checks.instance_created = before.instance != null
    checks.component_alive =
      before.state.chartComponentUnmounted === false &&
      after.state.chartComponentUnmounted === false
  }
  if (before.scene) {
    checks.scene_identity = before.scene === after.scene
    checks.scene_destroy_count = before.scene_destroy_count === after.scene_destroy_count
  }
  const observationGaps = []
  for (const [name, timer, captured] of before.timers) {
    const current = after.timers.find(([key]) => key === name)
    checks['timer_identity_' + name] = current?.[1] === timer
    if (captured.destroyed !== undefined)
      checks['timer_destroyed_state_' + name] = current?.[2].destroyed === captured.destroyed
    if (captured.running === true) checks['timer_running_' + name] = current?.[2].running === true
    else if (captured.running === undefined)
      observationGaps.push({ timer: name, reason: 'timer未提供可读取的运行/取消状态' })
  }
  return {
    checks,
    unchanged: Object.values(checks).every(Boolean)
      ? observationGaps.length
        ? undefined
        : true
      : false,
    observation_gaps: observationGaps,
    scope: '真实SFC活性、SDK公开实例、编辑器DOM及已登记相关资源，vendor内部闭包另行待验'
  }
}
export function planFor(slot, fixture, productionSource) {
  let source = slot.source.path,
    anchor = slot.source.anchor
  const aliases = {
    'wrapper/candidate-handle': 'retirePasteNode(op.node)',
    'filter-renderer/late-ready-handle': 'retireFilterPasteHandle(result.handle)',
    'map/map-schedule-500ms': 'clearTimeout(mapTimer)',
    's2/mouse-move-clear': 'clearTimeout(currentScrollTimer)',
    's2/resolve-render-chart': 'resolveRenderChart()',
    'richtext/editor-waiters': 'failEditorWaiters(',
    'richtext/document-cleanup-first': 'cleanup()',
    'richtext/document-cleanup-middle': 'cleanup()',
    'richtext/document-cleanup-last': 'cleanup()'
  }
  anchor = aliases[slot.id] || anchor
  if (slot.slot === 'tiled-plot-style') anchor = 'plot.style.pointerEvents = previous'
  if (slot.slot.startsWith('pagination-nav-restore-'))
    anchor = 'navigator.goTo = ownedState.originalGoTo'
  if (slot.slot === 'carousel-instance-delete')
    anchor = 'G2TooltipCarousel.instanceCache.delete(container)'
  const pointerdownReleaseExists = /removeEventListener\(\s*['"]pointerdown/.test(productionSource)
  if (slot.slot === 'slider-pointerdown-off' && pointerdownReleaseExists)
    anchor = "removeEventListener('pointerdown'"
  if (['scene-destroy', 'view-destroy', 'dot-layer-destroy'].includes(slot.slot)) {
    const type = fixture.chart.type
    const mapFile = fixture.selector.includes('point')
      ? 'point-fallback'
      : {
          'flow-map': 'flow-map',
          'heat-map': 'heat-map',
          'symbolic-map': 'symbolic-map',
          map: 'map',
          'bubble-map': 'bubble-map'
        }[type]
    source = 'core/core-frontend/src/views/chart/components/js/panel/charts/map/' + mapFile + '.ts'
    anchor =
      slot.slot === 'scene-destroy'
        ? 'scene.destroy()'
        : slot.slot === 'view-destroy'
        ? 'view.destroy()'
        : 'dotLayer.destroy()'
  }
  return {
    id: slot.id,
    path: source,
    anchor,
    producer_roles: [
      'scene-destroy',
      'view-destroy',
      'dot-layer-destroy',
      'carousel-selection-raf',
      'carousel-background-node'
    ].includes(slot.slot)
      ? []
      : productionCleanupRoles(slot.id),
    beforeVendorEntry: productionCleanupRoles(slot.id).some(role => role.endsWith(':sdk')),
    throws: 1,
    role:
      slot.slot === 'slider-pointerdown-off' && !pointerdownReleaseExists
        ? 'creation-observer-only'
        : undefined,
    allowCallReceiver: slot.slot === 'carousel-tooltip-off',
    resourceOrdinal: slot.slot.endsWith('-last') ? 2 : undefined
  }
}
async function indicator(trace, fixture) {
  let h, s, primary, result
  try {
    h = await createStoreHarness(fixture)
    s = await createRendererHarness({ storeHarness: h, fixture })
    const pending = s.prepare()
    s.unmount()
    const prepared = await pending
    if (prepared.ok) {
      prepared.handle.dispose()
      prepared.handle.dispose()
    }
    await drain(h.api)
    const actual = {
      late_publish: s.effects.some(item => /^setView|^setPureCanvas/.test(item[0])),
      invented_destroy_count: s.g2Instances.reduce((sum, item) => sum + item.destroyCount, 0)
    }
    result = {
      observations: {
        ...actual,
        ready: prepared.ok,
        prepare_inputs: s.observations.prepare_inputs
      },
      violations: compare(trace.expected, actual),
      injection: { planned: [], hit_count: 0, sites: [] },
      source_refs: [...h.source_refs, ...s.source_refs]
    }
  } catch (error) {
    primary = error
  } finally {
    if (h) {
      try {
        const cleanup = await h.cleanup(primary)
        if (result) result.cleanup = cleanup
      } catch (error) {
        primary = error
      }
    }
  }
  if (primary) throw primary
  return result
}

async function probeAnonymousTimer(trace, fixture, disposeBeforeCallback) {
  let h,
    s,
    primary,
    result,
    prepared,
    disposed = false,
    immediate
  const targetId = trace.parameters.slot_id
  const names = ['richtext/setEdit-timer', 'richtext/editCursor-timer']
  try {
    h = await createStoreHarness(fixture)
    s = await createRendererHarness({
      storeHarness: h,
      fixture,
      options: {
        namedTimerIds: names,
        mountProps: { showPosition: 'canvas', editMode: 'edit', active: true }
      }
    })
    prepared = await s.prepare()
    assert.equal(prepared.ok, true, 'ANONYMOUS_TIMER_PREPARE')
    s.binding.current.value = { ...s.binding.current.value, phase: 'active' }
    await drain(h.api)
    const baselineEffects = { ...s.uiEffects }
    const teardown = () => {
      if (disposed) return
      if (trace.parameters.order === 'unmount-then-handle') {
        s.unmount()
        prepared.handle.dispose()
      } else {
        prepared.handle.dispose()
        s.unmount()
      }
      disposed = true
    }
    s.namedTimerControls.onRegistered(id => {
      if (id !== targetId || !disposeBeforeCallback) return
      teardown()
      immediate = {
        timers: s.namedTimerControls.snapshot(),
        effects: { ...s.uiEffects },
        editing: s.binding.current.value.element.editing ?? null
      }
    })
    const node = s.host.querySelector('.rich-main-class')
    assert.equal(typeof node?.props.onDblclick, 'function', 'REAL_RICH_DBLCLICK_ENTRY_MISSING')
    node.props.onDblclick()
    for (
      let index = 0;
      index < 100 &&
      !s.namedTimerControls
        .snapshot()
        .some(timer => timer.id === targetId && timer.callback_completed);
      index++
    )
      await sleep(2)
    await drain(h.api)
    const timers = s.namedTimerControls.snapshot()
    const target = timers.find(timer => timer.id === targetId)
    assert.ok(target, 'REAL_ANONYMOUS_TIMER_NOT_REGISTERED:' + targetId)
    if (target.error) throw Error('ANONYMOUS_TIMER_CALLBACK_EXECUTION:' + target.error)
    result = {
      target_timer: target,
      timer_registrations: timers,
      dispose_before_callback: disposeBeforeCallback,
      immediate_after_dispose: immediate ?? null,
      after_late_callback: {
        effects: { ...s.uiEffects },
        editing: s.binding.current.value.element.editing ?? null
      },
      baseline_effects: baselineEffects,
      callback_side_effects_blocked: immediate
        ? same(immediate.effects, s.uiEffects) &&
          immediate.editing === (s.binding.current.value.element.editing ?? null)
        : null,
      entry: '原rich-main-class DOM dblclick→原setEdit；editCursor由原reShow的nextTick链调用',
      prepare_inputs: s.observations.prepare_inputs,
      source_refs: [...h.source_refs, ...s.source_refs],
      bundle_identity: s.observations.bundle_identity
    }
    teardown()
  } catch (error) {
    primary = error
  } finally {
    if (h) {
      try {
        const cleanup = await h.cleanup(primary)
        if (result) result.cleanup = cleanup
      } catch (error) {
        primary = error
      }
    }
  }
  if (primary) throw primary
  return result
}

async function anonymousTimerTrace(trace, fixture) {
  const disposed = await probeAnonymousTimer(trace, fixture, true)
  const activeControl = await probeAnonymousTimer(trace, fixture, false)
  const sourcePath = 'core/core-frontend/src/custom-component/rich-text/DeRichTextView.vue'
  const source = await readFile(path.join(root, sourcePath), 'utf8')
  const functionName =
    trace.parameters.slot_id === 'richtext/setEdit-timer' ? 'setEdit' : 'editCursor'
  const start = source.indexOf('const ' + functionName + ' =')
  const nextFunction = source.indexOf(String.fromCharCode(10) + 'const ', start + 1)
  const functionBody = source.slice(start, nextFunction < 0 ? source.length : nextFunction)
  const observations = {
    structural_gap_code: 'ANONYMOUS_TIMER_RELEASE_MAPPING_GAP:' + trace.parameters.slot_id,
    resource_id: trace.parameters.slot_id,
    original_alias_rejected: 'paragraphTimer属于setParagraphStyle，不能证明本slot',
    source: {
      path: sourcePath,
      sha256: sha(source),
      function: functionName,
      line: source.slice(0, start).split(String.fromCharCode(10)).length
    },
    native_timer_handle_retained_by_source: /=[ \t]*setTimeout/.test(functionBody),
    ordinary_disposal_target_still_pending:
      disposed.immediate_after_dispose?.timers.find(timer => timer.id === trace.parameters.slot_id)
        ?.pending ?? null,
    matching_clear_api_calls: disposed.target_timer.cancel_calls,
    late_callback_entries: disposed.target_timer.callback_entered,
    late_callback_side_effects_blocked: disposed.callback_side_effects_blocked,
    user_visible_failure_observed: false,
    actual_disposed_probe: disposed,
    actual_active_positive_control: activeControl,
    injection: {
      planned: '原timer本身的before-effect释放点',
      hit_count: 0,
      status: 'required_release_mapping_unavailable'
    },
    claim_ceiling:
      '已观测真实timer注册、原回调晚到失效及阳性可见副作用；本slot的释放异常注入和两轮策略仍无有效证明'
  }
  const cleanup = {
    label: 'anonymous-timer-two-probes',
    registered: disposed.cleanup.registered + activeControl.cleanup.registered,
    unmount_attempts: disposed.cleanup.unmount_attempts + activeControl.cleanup.unmount_attempts,
    descriptors_restored:
      disposed.cleanup.descriptors_restored && activeControl.cleanup.descriptors_restored,
    temp_removed: disposed.cleanup.temp_removed && activeControl.cleanup.temp_removed,
    cleanup_errors: [...disposed.cleanup.cleanup_errors, ...activeControl.cleanup.cleanup_errors],
    probes: [disposed.cleanup, activeControl.cleanup]
  }
  return {
    observations,
    violations: [],
    injection: observations.injection,
    cleanup,
    resource_structure_gap: {
      kind: 'timer_ownership_release_not_implemented',
      slot_id: trace.parameters.slot_id,
      future_entry:
        '生产持有本代timer句柄并接真实dispose/unmount清理scope后，按原slot接释放异常与预算'
    },
    source_refs: disposed.source_refs
  }
}

async function sliderMissingRelease(trace, fixture, slot, observedSourceSha) {
  let h, s, result, primary
  try {
    h = await createStoreHarness(fixture)
    s = await createRendererHarness({ storeHarness: h, fixture })
    const prepared = await s.prepare()
    assert.equal(prepared.ok, true, 'SLIDER_SOURCE_PREPARE_NOT_READY')
    s.startSliderDrag()
    const registered = s.sliderRegistrations().filter(item => item.callback)
    assert.ok(registered.length, 'REAL_SLIDER_POINTERDOWN_NOT_REGISTERED')
    for (const { target, callback, capture } of registered)
      assert.ok(
        target.eventRegistrations.some(
          item =>
            item.name === 'pointerdown' &&
            item.callback === callback &&
            item.capture === capture &&
            item.active
        ),
        'SLIDER_TARGET_CALLBACK_CAPTURE_MISMATCH'
      )
    if (trace.parameters.order === 'unmount-then-handle') {
      s.unmount()
      prepared.handle.dispose()
    } else {
      prepared.handle.dispose()
      s.unmount()
    }
    await drain(h.api)
    const retained = registered.filter(({ target, callback, capture }) =>
      target.eventRegistrations.some(
        item =>
          item.name === 'pointerdown' &&
          item.callback === callback &&
          item.capture === capture &&
          item.active
      )
    )
    const removalAttempts = registered.flatMap(({ target, callback, capture }) =>
      (target.eventRemovalAttempts || []).filter(
        item =>
          item.name === 'pointerdown' && item.callback === callback && item.capture === capture
      )
    )
    const observations = {
      resource_id: slot.id,
      ...(typeof s.snapshot()?.chartComponentUnmounted === 'boolean'
        ? { liveness: s.snapshot().chartComponentUnmounted ? 'invalidated' : 'active' }
        : {}),
      registered_target_count: registered.length,
      registration_callback_capture_identity_valid: true,
      dispose_and_unmount_completed: true,
      matching_remove_api_attempts: removalAttempts.length,
      retained_original_callback_count: retained.length,
      released_success_count_per_slot: registered.length - retained.length,
      final_owner_strong_references: retained.length,
      exception_injected: false,
      retry_policy_observed: false,
      proof_boundary:
        '原installG2SliderAdapter创建并登记到同一SDK target；真实dispose/unmount后原callback仍有效，匹配remove入口0次。vendor内部目标销毁未证明。',
      prepare_inputs: s.observations.prepare_inputs,
      bundle_identity: s.observations.bundle_identity
    }
    const violations = []
    if (
      observations.released_success_count_per_slot !==
      trace.expected.released_success_count_per_slot
    )
      violations.push({
        predicate: 'released_success_count_per_slot',
        expected: trace.expected.released_success_count_per_slot,
        actual: observations.released_success_count_per_slot
      })
    if (retained.length !== trace.expected.final_owner_strong_references)
      violations.push({
        predicate: 'final_owner_strong_references',
        expected: trace.expected.final_owner_strong_references,
        actual: retained.length
      })
    result = {
      unavailable_predicates: Object.fromEntries(
        [
          'max_retryable_attempts',
          'no_new_generation_mutation',
          'fault_slot',
          'injected_failures',
          'expected_fault_slot_attempts'
        ].map(predicate => [
          predicate,
          {
            kind: 'release_fault_not_reached',
            reason:
              '本条已观察正常dispose后同identity pointerdown仍保留，原释放入口缺席使设计故障/重试/故障后新代路径尚未触发',
            future_entry: '真实pointerdown解绑入口出现后按原slot/顺序注入并核预算及后继代'
          }
        ])
      ),
      observations,
      violations,
      injection: {
        planned: [
          { id: slot.id, kind: 'before-effect-at-required-release', release_entry_present: false }
        ],
        hit_count: 0,
        status: 'required_release_not_attempted',
        exception_injected: false,
        sites: [{ ...slot.source, observed_sha256: observedSourceSha }]
      },
      source_refs: [
        { ...slot.source, baseline_sha256: slot.source.sha256, sha256: observedSourceSha },
        ...h.source_refs,
        ...s.source_refs
      ]
    }
  } catch (error) {
    primary = error
  } finally {
    if (h) {
      try {
        const cleanup = await h.cleanup(primary)
        if (result) result.cleanup = cleanup
      } catch (error) {
        primary = error
      }
    }
  }
  if (primary) throw primary
  return result
}

async function conditionalAbsence(trace, fixture, registry) {
  const slot = registry.resource_slots.find(item => item.id === trace.parameters.slot_id)
  assert.ok(slot, 'UNKNOWN_RESOURCE_SLOT')
  const source = 'core/core-frontend/src/views/chart/components/js/G2TooltipCarousel.ts'
  const plan = {
    id: slot.id,
    path: source,
    anchor:
      slot.slot === 'carousel-background-node'
        ? 'this.carouselBackground?.remove()'
        : 'cancelAnimationFrame(id)',
    throws: 0
  }
  const counterparts = trace.parameters.positive_counterpart_trace_ids
  assert.ok(counterparts.length, 'ABSENCE_POSITIVE_COUNTERPART_MISSING')
  for (const id of counterparts) {
    const positive = registry.traces.find(item => item.id === id)
    assert.equal(positive?.parameters.order, trace.parameters.order)
    assert.equal(positive?.parameters.slot_id, 'g2-legacy/' + slot.slot)
    assert.equal(positive?.parameters.fault?.timing, 'before-effect')
  }
  let h, s, result, primary
  try {
    h = await createStoreHarness(fixture)
    s = await createRendererHarness({
      storeHarness: h,
      fixture,
      options: { keepCarouselTimers: true, instrument: [plan] }
    })
    const prepared = await s.prepare()
    assert.equal(prepared.ok, true, 'ABSENCE_PREPARE_NOT_READY')
    s.binding.current.value = { ...s.binding.current.value, phase: 'active' }
    await s.proxy.renderChart(s.response)
    await s.snapshot().g2RenderQueue
    s.carouselControls.visible()
    s.startCarousel()
    const samples = []
    for (let index = 0; index < 400; index++) {
      const state = s.carouselControls.state()
      assert.ok(state, 'ABSENCE_CAROUSEL_NOT_CREATED')
      samples.push(state)
      await sleep(1)
    }
    const before = s.snapshot()
    assert.ok(before.activeG2Scope, 'ABSENCE_OWNED_SCOPE_NOT_CREATED')
    assert.ok(
      samples.every(sample => sample.visible),
      'ABSENCE_CAROUSEL_NOT_VISIBLE'
    )
    assert.ok(
      s.injection.sites.some(site => site.id === slot.id),
      'ABSENCE_API_OBSERVER_MISSING'
    )
    const dispose = () => prepared.handle.dispose()
    const unmount = () => s.unmount()
    s.armInjection()
    if (trace.parameters.order === 'unmount-then-handle') {
      unmount()
      dispose()
    } else {
      dispose()
      unmount()
    }
    await drain(h.api)
    const after = s.snapshot()
    const oldCalls = s.injection.records.filter(record => record.resource_present)
    const successor = s.mount({
      binding: {
        current: h.api.shallowRef({
          phase: 'candidate',
          view: structuredClone(fixture.chart),
          element: { id: fixture.target_id, propValue: {}, actionSelection: {} }
        })
      },
      key: 'candidate-1'
    })
    const next = await successor.prepare()
    assert.equal(next.ok, true, 'ABSENCE_SUCCESSOR_NOT_READY')
    const instance = next.handle.instance
    const destroyCount = instance?.destroyCount
    dispose()
    unmount()
    await drain(h.api)
    const actual = {
      resource_applicability: 'conditional_absence',
      resource_created: samples.some(sample =>
        slot.slot === 'carousel-background-node'
          ? sample.background_present
          : sample.selection_frames > 0
      ),
      release_invocations: oldCalls.length,
      fault_injected: s.injection.records.some(record => record.error),
      observed_chart_type: samples[0].type,
      observed_owner: before.activeG2Scope ? 'active_scope' : 'legacy',
      liveness: after.chartComponentUnmounted ? 'invalidated' : 'not_observed',
      no_new_generation_mutation:
        next.handle.instance === instance && instance?.destroyCount === destroyCount,
      positive_counterpart_trace_ids: counterparts
    }
    result = {
      observations: {
        ...actual,
        samples,
        actual_release_records: oldCalls,
        dispose_and_unmount_completed: true,
        observer_receiver_policy: 'null/undefined receiver不计真实资源API调用',
        prepare_inputs: s.observations.prepare_inputs,
        sdk_capability_setup: s.observations.sdk_capability_setup,
        bundle_identity: s.observations.bundle_identity
      },
      violations: compare(trace.expected, actual),
      injection: {
        planned: [plan],
        hit_count: s.injection.hit_count,
        sites: s.injection.sites,
        exception_injected: false,
        observation_only: true
      },
      source_refs: [...h.source_refs, ...s.source_refs]
    }
  } catch (error) {
    primary = error
  } finally {
    s?.disarmInjection()
    if (h) {
      try {
        const cleanup = await h.cleanup(primary)
        if (result) result.cleanup = cleanup
      } catch (error) {
        primary = error
      }
    }
  }
  if (primary) throw primary
  return result
}

async function rendererSlot(trace, fixture, registry, controls) {
  const slot = registry.resource_slots.find(item => item.id === trace.parameters.slot_id)
  assert.ok(slot, 'UNKNOWN_RESOURCE_SLOT')
  const original = await readFile(path.join(root, slot.source.path))
  const observedSourceSha = sha(original)
  const plan = planFor(slot, fixture, original.toString())
  if (plan.role === 'creation-observer-only')
    return sliderMissingRelease(trace, fixture, slot, observedSourceSha)
  let h, s, result, primary
  try {
    h = await createStoreHarness(fixture)
    const creation = fixture.creation_setup
    const binding = creation
      ? {
          current: h.api.shallowRef({
            phase: creation.initial_phase,
            view: structuredClone(fixture.chart),
            element: structuredClone(creation.element)
          })
        }
      : undefined
    s = await createRendererHarness({
      storeHarness: h,
      fixture,
      binding,
      options: {
        instrument: [plan],
        keepCarouselTimers: fixture.features.adopted_carousel,
        mountProps: creation ? { showPosition: creation.showPosition } : undefined
      }
    })
    const earlyCleanup = [
      's2/layout-after-render-off',
      'richtext/content-timer',
      'richtext/stopContent-off',
      'picture/image-wait-timer',
      'picture/image-load-off',
      'picture/image-error-off',
      'map/ready-timeout-30000ms'
    ].includes(slot.id)
    if (earlyCleanup) s.armInjection()
    const input =
      creation && fixture.query.kind === 'static-picture' ? { kind: 'local' } : undefined
    const preparation = s.prepare(input).catch(error => {
      if (error === s.sentinel) return { ok: false, reason: 'controlled-cleanup-threw' }
      throw error
    })
    const prepared = await Promise.race([
      preparation,
      sleep(1600).then(() => ({ ok: false, reason: 'observed-unsettled-preparation' }))
    ])
    assert.ok(s.injection.sites.length, 'RESOURCE_INJECTION_ANCHOR_NOT_FOUND:' + slot.id)
    if (!prepared.ok && !s.injection.hit_count)
      throw Error('RESOURCE_FIXTURE_PREPARE_NOT_READY:' + slot.id + ':' + prepared.reason)
    if (fixture.features.adopted_carousel) {
      s.binding.current.value = { ...s.binding.current.value, phase: 'active' }
      await s.proxy.renderChart(s.response)
      await s.snapshot().g2RenderQueue
      s.carouselControls.visible()
      s.startCarousel()
      if (slot.slot === 'carousel-hover-timer') s.carouselControls.hover()
      if (slot.slot === 'carousel-page-scroll-timer') s.carouselControls.scroll()
      const timerKey = {
        'carousel-interval': 'interval',
        'carousel-next-item': 'nextItem',
        'carousel-hover-timer': 'hoverLeave'
      }[slot.slot]
      if (timerKey)
        for (let index = 0; index < 400 && !s.carouselControls.state()?.timers[timerKey]; index++)
          await sleep(1)
      if (slot.slot === 'carousel-background-node' && fixture.chart.type === 'bar')
        for (let index = 0; index < 500 && !s.carouselControls.state()?.background_present; index++)
          await sleep(1)
    }
    if (fixture.features.slider_drag) s.startSliderDrag()
    const construction_actions = []
    let pictureCreation
    let backgroundRender
    if (slot.id === 'map/map-schedule-500ms') {
      backgroundRender = s.prepare()
      backgroundRender.catch(() => undefined)
      construction_actions.push('原prepare再次进入真实mapTimer500ms等待窗口')
    }
    if (['s2/cancel-layout-wait', 's2/strict-render-reject'].includes(slot.id)) {
      s.setStall('layout')
      backgroundRender = s.prepare()
      backgroundRender.catch(() => undefined)
      if (slot.id === 's2/cancel-layout-wait')
        for (let index = 0; index < 100 && !s.snapshot().cancelS2Wait; index++) await sleep(10)
      construction_actions.push('原prepare进入实际S2严格render/layout等待窗口')
    }
    if (slot.id === 's2/scroll-timer') {
      s.binding.current.value = { ...s.binding.current.value, phase: 'active' }
      backgroundRender = s.proxy.renderChart(s.response)
      backgroundRender.catch(() => undefined)
      for (let index = 0; index < 100 && !s.snapshot().scrollTimer; index++) await sleep(10)
      construction_actions.push('实际采用后普通重绘创建initScroll计时器')
    }
    if (slot.id === 'picture/carousel-interval') {
      assert.ok(creation, 'PICTURE_CAROUSEL_CREATION_SETUP_MISSING')
      assert.equal(s.snapshot().carouselTimer, null, 'PICTURE_CANDIDATE_TIMER_CREATED')
      assert.equal(s.proxy.$props.showPosition, creation.showPosition)
      assert.equal(s.binding.current.value.element.id, creation.element.id)
      assert.equal(
        s.binding.current.value.element.style.adaptation,
        creation.element.style.adaptation
      )
      assert.deepEqual(s.binding.current.value.element.carousel, creation.element.carousel)
      assert.deepEqual(
        s.binding.current.value.element.propValue.urlList,
        creation.element.propValue.urlList
      )
      s.binding.current.value = { ...s.binding.current.value, phase: creation.adopt_phase }
      await drain(h.api)
      assert.ok(s.snapshot().carouselTimer, 'PICTURE_ACTIVE_CAROUSEL_NOT_CREATED')
      assert.equal(s.snapshot().carouselTimer._idleTimeout, creation.element.carousel.time * 1000)
      assert.equal(
        h.port.requests.length,
        fixture.query.logical_calls,
        'STATIC_PICTURE_QUERY_REQUEST'
      )
      assert.equal(
        s.effects.filter(effect => effect[0] === 'query').length,
        fixture.query.logical_calls
      )
      pictureCreation = {
        initial_phase: creation.initial_phase,
        adopt_phase: s.binding.current.value.phase,
        threshold_enable: s.binding.current.value.view.senior.threshold.enable,
        showPosition: s.proxy.$props.showPosition,
        element: structuredClone(s.binding.current.value.element),
        candidate_timer_absent: true,
        active_timer_created: true,
        interval_ms: s.snapshot().carouselTimer._idleTimeout,
        api_request_calls: h.port.requests.length,
        chart_query_calls: s.effects.filter(effect => effect[0] === 'query').length
      }
      construction_actions.push(
        '逐值消费creation_setup，通过原candidate→active watcher创建静态图片轮播'
      )
    }
    if (slot.id === 'picture/inner-refresh-interval') {
      Object.assign(s.binding.current.value.view, {
        refreshViewEnable: true,
        refreshTime: 5,
        refreshUnit: 'second'
      })
      s.binding.current.value = { ...s.binding.current.value, phase: 'active' }
      construction_actions.push('在物化未声明的refresh配置开启真实间隔刷新并采用')
    }
    if (slot.id === 'picture/cancel-image-wait') {
      s.imageControls.wait()
      backgroundRender = s.prepare()
      backgroundRender.catch(() => undefined)
      await drain(h.api)
      construction_actions.push('原prepare进入新一轮真实图片load/decode等待')
    }
    if (slot.id === 'richtext/preparation-reject') {
      s.setStall('content')
      backgroundRender = s.prepare()
      backgroundRender.catch(() => undefined)
      await drain(h.api)
      construction_actions.push('原prepare等待SDK SetContent完成事件')
    }
    if (slot.id === 'richtext/editor-waiters') {
      s.editorControls.replace()
      backgroundRender = s.prepare()
      backgroundRender.catch(() => undefined)
      await drain(h.api)
      construction_actions.push('SDK setup替换真实editor引用后原prepare等待init事件')
    }
    if (slot.id === 'picture/carousel-interval' || slot.id === 'picture/inner-refresh-interval')
      await drain(h.api)
    if (slot.id.startsWith('richtext/document-cleanup-')) {
      s.binding.current.value = { ...s.binding.current.value, phase: 'active' }
      await drain(h.api)
      const count = [...s.snapshot().documentCleanups.values()].reduce(
        (sum, scope) => sum + scope.__cleanupItems.length,
        0
      )
      assert.ok(count >= 3, 'RICH_DOCUMENT_LISTENERS_NOT_CREATED')
      plan.resourceOrdinal = slot.slot.endsWith('first')
        ? 1
        : slot.slot.endsWith('middle')
        ? Math.floor(count / 2) + 1
        : count
      construction_actions.push(
        '实际采用注册' + count + '个document cleanup，目标为第' + plan.resourceOrdinal + '项'
      )
    }
    if (slot.id === 'richtext/field-channel-off') {
      s.binding.current.value = { ...s.binding.current.value, phase: 'active' }
      construction_actions.push('实际采用触发原syncFieldChannel注册')
    }
    if (slot.slot === 'finish-schedule') {
      backgroundRender = s.proxy.renderChart(s.response)
      backgroundRender.catch(() => undefined)
    }
    if (slot.slot === 'resize-timer' || slot.slot === 'render-timer') {
      s.binding.current.value = { ...s.binding.current.value, phase: 'active' }
      if (fixture.library === 's2') s.resize(640, 360)
      s.resize()
    }
    const registeredBefore = s.resourceLedger.capture()
    const before = s.snapshot()
    const instance = before.myChart || before.richEditor || prepared.handle?.instance
    const escaped = []
    s.armInjection()
    const dispose = () => {
      try {
        return prepared.handle?.dispose()
      } catch (error) {
        if (error !== s.sentinel) throw error
        escaped.push('handle')
      }
    }
    const unmount = () => {
      try {
        s.unmount()
      } catch (error) {
        if (error !== s.sentinel) throw error
        escaped.push('unmount')
      }
    }
    const first = trace.parameters.order === 'unmount-then-handle' ? unmount : dispose
    const second = trace.parameters.order === 'unmount-then-handle' ? dispose : unmount
    first()
    const afterFirstFailure = s.snapshot()
    const retention = s.targetRetention(slot.id, afterFirstFailure)
    second()
    await drain(h.api)
    const afterFirst = s.snapshot()
    s.setStall(undefined)
    s.imageControls.complete()
    s.releaseDraw()
    await drain(h.api)
    const firstRecords = s.injection.records.length
    const successor = s.mount({
      binding: {
        current: h.api.shallowRef({
          phase: 'candidate',
          view: structuredClone(fixture.chart),
          element: creation
            ? structuredClone(creation.element)
            : { id: fixture.target_id, propValue: {}, actionSelection: {} }
        })
      },
      key: 'candidate-1'
    })
    const successorReady = await successor.prepare(input)
    assert.equal(successorReady.ok, true, 'SUCCESSOR_RESOURCE_NOT_READY:' + slot.id)
    const successorInstance = successorReady.handle.instance
    const successorGenerationBefore = generationState(successor, successorReady)
    let pictureSuccessorBefore
    if (pictureCreation) {
      successor.binding.current.value = {
        ...successor.binding.current.value,
        phase: creation.adopt_phase
      }
      await drain(h.api)
      const state = successor.snapshot()
      assert.equal(state.pictureAlive, true, 'PICTURE_SUCCESSOR_NOT_ALIVE')
      assert.ok(state.carouselTimer, 'PICTURE_SUCCESSOR_TIMER_NOT_CREATED')
      assert.notEqual(
        state.carouselTimer,
        before.carouselTimer,
        'PICTURE_SUCCESSOR_REUSED_OLD_TIMER'
      )
      assert.equal(state.carouselTimer._idleTimeout, creation.element.carousel.time * 1000)
      assert.equal(state.carouselTimer._destroyed, false, 'PICTURE_SUCCESSOR_TIMER_NOT_RUNNING')
      pictureSuccessorBefore = {
        timer: state.carouselTimer,
        effects: JSON.stringify(successor.effects),
        request_calls: h.port.requests.length,
        query_calls: successor.effects.filter(effect => effect[0] === 'query').length,
        cleanup_api_attempts: s.injection.hit_count
      }
    }
    dispose()
    unmount()
    await drain(h.api)
    if (controls.picture_successor_mutation === 'dispose') {
      successorReady.handle.dispose()
      await drain(h.api)
    }
    if (controls.picture_successor_mutation === 'recreate-timer') {
      successor.binding.current.value = { ...successor.binding.current.value, phase: 'candidate' }
      await drain(h.api)
      successor.binding.current.value = {
        ...successor.binding.current.value,
        phase: creation.adopt_phase
      }
      await drain(h.api)
    }
    if (controls.successor_mutation === 'dispose') {
      successorReady.handle.dispose()
      await drain(h.api)
    }
    if (controls.successor_mutation === 'replace') {
      if (fixture.library === 'rich-text') successor.editorControls.replace()
      else await successor.prepare(input)
      await drain(h.api)
    }
    const successorObservation = compareGeneration(
      successorGenerationBefore,
      generationState(successor, successorReady),
      fixture
    )
    let pictureSuccessor
    if (pictureSuccessorBefore) {
      const state = successor.snapshot()
      const checks = {
        picture_alive: state.pictureAlive === true,
        distinct_timer_from_retired_generation: state.carouselTimer !== before.carouselTimer,
        timer_identity_preserved: state.carouselTimer === pictureSuccessorBefore.timer,
        timer_still_running: state.carouselTimer?._destroyed === false,
        interval_preserved:
          state.carouselTimer?._idleTimeout === creation.element.carousel.time * 1000,
        query_calls_unchanged:
          successor.effects.filter(effect => effect[0] === 'query').length ===
          pictureSuccessorBefore.query_calls,
        api_request_calls_unchanged:
          h.port.requests.length === pictureSuccessorBefore.request_calls,
        effects_unchanged: JSON.stringify(successor.effects) === pictureSuccessorBefore.effects,
        old_cleanup_api_attempts_unchanged:
          s.injection.hit_count === pictureSuccessorBefore.cleanup_api_attempts
      }
      pictureSuccessor = {
        actual_instance: successorInstance,
        before: {
          picture_alive: true,
          interval_ms: creation.element.carousel.time * 1000,
          request_calls: pictureSuccessorBefore.request_calls,
          query_calls: pictureSuccessorBefore.query_calls
        },
        after: {
          picture_alive: state.pictureAlive,
          interval_ms: state.carouselTimer?._idleTimeout ?? null,
          timer_running: state.carouselTimer?._destroyed === false,
          request_calls: h.port.requests.length,
          query_calls: successor.effects.filter(effect => effect[0] === 'query').length
        },
        checks,
        unchanged: Object.values(checks).every(Boolean),
        controlled_mutation: controls.picture_successor_mutation ?? null
      }
    }
    if (!s.injection.hit_count) {
      const error = Error('RESOURCE_INJECTION_NOT_HIT:' + slot.id)
      if (slot.slot === 'slider-pointerdown-off') {
        const registrations = s.sliderRegistrations().filter(item => item.callback)
        const source = await readFile(path.join(root, slot.source.path), 'utf8')
        const start = source.indexOf('export const installG2SliderAdapter =')
        const end = source.indexOf('export const configDimensionSlider', start)
        const body = source.slice(start, end)
        error.observations = {
          resource_id: slot.id,
          first_party_pointerdown_remove_call_present:
            /removeEventListener\(\s*['"]pointerdown/.test(body),
          sdk_boundary_targets_with_retained_pointerdown_callbacks: registrations.length,
          source: { ...slot.source },
          claim_ceiling:
            '原first-party解绑调用与SDK seam回调保留的有界观察，vendor内部目标销毁未证明'
        }
      }
      throw error
    }
    if (!s.injection.records.some(item => item.resource_present))
      throw Error('RESOURCE_NOT_CREATED:' + slot.id)
    const faultRecords = s.injection.records.filter(item => item.id === slot.id)
    const alive =
      afterFirst.chartComponentUnmounted === true ||
      afterFirst.richAlive === false ||
      afterFirst.pictureAlive === false
    const references = [
      afterFirst.myChart,
      afterFirst.richEditor,
      afterFirst.mapPasteInstance,
      afterFirst.cancelImageWait
    ].filter(Boolean)
    const reportObservation = cleanupReportObservations(s.cleanupReports, slot.id, {
      fault_records: typeof faultRecords === 'undefined' ? [] : faultRecords,
      scheduling: s.cleanupScheduling
    })
    const finalRetention = s.targetRetention(slot.id, s.snapshot())
    const actual = {
      ...reportObservation.actual,
      liveness: alive ? 'invalidated' : 'not_observed',
      released_success_count_per_slot: faultRecords.filter(
        item => item.returned && item.resource_present
      ).length,
      ...(retention.retained === true ? { failed_reference_until_final_pass: true } : {}),
      max_retryable_attempts: Math.max(...faultRecords.map(item => item.attempt)),
      ...(finalRetention.failed_cleanup_items?.length === 1
        ? { final_owner_strong_references: finalRetention.direct_owner_paths.length }
        : references.length
        ? { final_owner_strong_references: references.length }
        : {}),
      ...(typeof (pictureSuccessor || successorObservation).unchanged === 'boolean'
        ? { no_new_generation_mutation: (pictureSuccessor || successorObservation).unchanged }
        : {}),
      fault_slot: slot.id,
      injected_failures: faultRecords.filter(
        item => item.error === 'RESOURCE_BEFORE_EFFECT_SENTINEL'
      ).length,
      expected_fault_slot_attempts: faultRecords.length
    }
    result = {
      observations: {
        ...actual,
        resource_registered_before_action:
          !!instance || before.richAlive === true || before.pictureAlive === true,
        handle_available: !!prepared.handle,
        preparation_result: prepared.reason || 'ready',
        construction_actions,
        picture_successor: pictureSuccessor ?? null,
        successor: successorObservation,
        resource_identity_audit: s.resourceLedger.audit(
          registeredBefore,
          s.targetResource(slot.id)
        ),
        target_retention_after_first_failure: retention,
        target_retention_after_final_pass: finalRetention,
        cleanup_report_observation: reportObservation,
        picture_creation: pictureCreation
          ? {
              ...pictureCreation,
              timer_reference_after_disposal_retained:
                afterFirst.carouselTimer === before.carouselTimer,
              timer_stopped_after_disposal: afterFirst.carouselTimer?._destroyed === true
            }
          : null,
        first_pair_records: firstRecords,
        escaped,
        records: faultRecords,
        prepare_inputs: s.observations.prepare_inputs,
        hydration: s.observations.hydration
      },
      violations: compare(trace.expected, actual),
      injection: { planned: [plan], hit_count: s.injection.hit_count, sites: s.injection.sites },
      source_refs: [
        { ...slot.source, baseline_sha256: slot.source.sha256, sha256: observedSourceSha },
        ...h.source_refs,
        ...s.source_refs
      ]
    }
  } catch (error) {
    primary = error
  } finally {
    s?.disarmInjection()
    if (h) {
      try {
        const cleanup = await h.cleanup(primary)
        if (result) result.cleanup = cleanup
      } catch (error) {
        primary = error
      }
    }
  }
  if (primary) throw primary
  return result
}

async function thinSlot(trace, fixture, registry, controls) {
  const slot = registry.resource_slots.find(item => item.id === trace.parameters.slot_id)
  const { createRequire } = await import('node:module')
  const require = createRequire(path.join(root, 'core/core-frontend/package.json'))
  const { parse } = require('@vue/compiler-sfc')
  const sites = []
  const transform = (relative, raw) => {
    if (!slot.source.path.endsWith(relative)) return raw
    const setup = parse(raw).descriptor.scriptSetup
    const observed = instrumentExpressions(
      setup.content,
      path.join(root, 'core/core-frontend', relative),
      [{ id: slot.id, path: slot.source.path, anchor: slot.source.anchor, throws: 1 }]
    )
    sites.push(...observed.sites)
    const code =
      'const __resourceInvoke=(id,run,resource)=>(globalThis.__s049Harness.resourceInvoke||((_id,callback)=>callback()))(id,run,resource)\n' +
      observed.contents
    return raw.slice(0, setup.loc.start.offset) + code + raw.slice(setup.loc.end.offset)
  }
  let h,
    s,
    result,
    primary,
    thin,
    childPublic,
    childReady,
    releaseReady,
    armed = false,
    attempts = 0,
    bodies = 0,
    throwRender = false,
    nativeRenderCalls = 0
  const sentinel = Error('THIN_RESOURCE_SENTINEL')
  const vueErrors = []
  try {
    h = await createStoreHarness(fixture, { instrumentSource: transform })
    h.port.resourceInvoke = (id, run) => {
      if (!armed) return run()
      attempts++
      if (attempts === 1) throw sentinel
      bodies++
      return run()
    }
    const factory = await createRendererHarness({
      storeHarness: h,
      fixture,
      options: { deferMount: true }
    })
    const binding = {
      current: h.api.shallowRef({
        phase: 'candidate',
        view: structuredClone(fixture.chart),
        element: { id: fixture.target_id, propValue: {}, actionSelection: {} }
      })
    }
    const wrapDefinition = definition => ({
      props: definition.props,
      setup(props, context) {
        let exposed
        const mountedThin = h.api.Thin.setup(
          h.api.shallowReactive({
            binding,
            suffixId: 'thin-resource',
            scale: 1,
            showPosition: 'canvas',
            fontFamily: 'Arial',
            themes: 'light',
            commonParams: {},
            active: false,
            drillLength: 0,
            editMode: 'edit',
            disabled: false,
            dynamicAreaId: ''
          }),
          {
            expose: value => {
              exposed = value
            },
            emit() {
              return undefined
            }
          }
        )
        thin ||= mountedThin
        context.expose({
          ...exposed,
          get __c2Snapshot() {
            return mountedThin.component.value?.__c2Snapshot
          }
        })
        const childDefinition = {
          ...definition,
          setup(childProps, childContext) {
            const render = definition.setup(childProps, childContext)
            return (...args) => {
              nativeRenderCalls++
              if (throwRender) throw Error('CONTROLLED_NATIVE_CHILD_RENDER')
              return render(...args)
            }
          }
        }
        return () =>
          h.api.h(childDefinition, {
            ...props,
            ref: instance => {
              mountedThin.component.value = instance
              childPublic = instance
              if (instance && !instance.__resourceWrapped) {
                instance.__resourceWrapped = true
                const original = instance.prepareFilterPaste.bind(instance)
                instance.prepareFilterPaste = async (...args) => {
                  const ready = await original(...args)
                  childReady = ready
                  if (slot.slot === 'late-ready-handle' && props.suffixId === 'thin-resource')
                    await new Promise(resolve => {
                      releaseReady = resolve
                    })
                  return ready
                }
              }
            }
          })
      }
    })
    s = factory.mount({ binding, key: 'thin-resource', wrapDefinition })
    assert.ok(sites.length, 'THIN_RESOURCE_INJECTION_ANCHOR')
    armed = true
    const pending = s.prepare().catch(error => {
      if (error !== sentinel) throw error
      return { ok: false, reason: 'cleanup-threw' }
    })
    if (slot.slot === 'render-error-reject') {
      await drain(h.api)
      throwRender = true
      childPublic.$.update()
      await drain(h.api)
      throwRender = false
    }
    if (slot.slot === 'late-ready-handle') {
      for (let index = 0; index < 100 && !childReady; index++) await sleep(10)
      assert.equal(childReady?.ok, true, 'LATE_READY_REAL_CHILD_NOT_READY')
      s.unmount()
      releaseReady()
    }
    const prepared = await pending
    const actualHandle = prepared.ok ? prepared.handle : childReady?.ok ? childReady.handle : null
    if (trace.parameters.order === 'unmount-then-handle') {
      s.unmount()
      actualHandle?.dispose()
    } else {
      actualHandle?.dispose()
      s.unmount()
    }
    await drain(h.api)
    actualHandle?.dispose()
    assert.ok(
      attempts,
      'THIN_RESOURCE_INJECTION_NOT_HIT:' +
        slot.slot +
        ':' +
        JSON.stringify({
          nativeRenderCalls,
          renderError: thin.renderError,
          reject: typeof thin.rejectRender,
          vueError: s.error()?.message
        })
    )
    const successor = factory.mount({
      binding: {
        current: h.api.shallowRef({
          phase: 'candidate',
          view: structuredClone(fixture.chart),
          element: { id: fixture.target_id, propValue: {}, actionSelection: {} }
        })
      },
      key: 'thin-successor',
      wrapDefinition
    })
    const successorReady = await successor.prepare()
    assert.equal(successorReady.ok, true, 'THIN_SUCCESSOR_NOT_READY')
    const beforeSuccessor = generationState(successor, successorReady)
    actualHandle?.dispose()
    s.unmount()
    if (controls.successor_mutation === 'dispose') successorReady.handle.dispose()
    if (controls.successor_mutation === 'replace') await successor.prepare()
    await drain(h.api)
    const successorObservation = compareGeneration(
      beforeSuccessor,
      generationState(successor, successorReady),
      fixture
    )
    const reportObservation = cleanupReportObservations(s.cleanupReports, slot.id, {
      fault_records: typeof faultRecords === 'undefined' ? [] : faultRecords,
      scheduling: s.cleanupScheduling
    })
    const actual = {
      ...reportObservation.actual,
      liveness:
        s.proxy.$.isUnmounted ||
        s.snapshot()?.chartComponentUnmounted === true ||
        s.snapshot()?.richAlive === false ||
        s.snapshot()?.pictureAlive === false
          ? 'invalidated'
          : 'active',
      released_success_count_per_slot: bodies,
      max_retryable_attempts: attempts,
      ...(thin.component.value ? { final_owner_strong_references: 1 } : {}),
      ...(typeof successorObservation.unchanged === 'boolean'
        ? { no_new_generation_mutation: successorObservation.unchanged }
        : {}),
      fault_slot: slot.id,
      injected_failures: 1,
      expected_fault_slot_attempts: attempts
    }
    result = {
      observations: {
        ...actual,
        ready: prepared.ok,
        real_child_ready: childReady?.ok ?? null,
        successor: successorObservation,
        cleanup_report_observation: reportObservation,
        prepare_inputs: s.observations.prepare_inputs,
        vue_errors: vueErrors.map(error => error.message)
      },
      violations: compare(trace.expected, actual),
      injection: { planned: [{ id: slot.id, throws: 1 }], hit_count: attempts, sites },
      source_refs: [...h.source_refs, ...s.source_refs]
    }
  } catch (error) {
    primary = error
  } finally {
    armed = false
    releaseReady?.()
    if (h) {
      try {
        const cleanup = await h.cleanup(primary)
        if (result) result.cleanup = cleanup
      } catch (error) {
        primary = error
      }
    }
  }
  if (primary) throw primary
  return result
}

async function receiverSlot(trace, fixture, controls) {
  const { createWrapperHarness } = await import('./wrapper-traces.mjs')
  const { createRequire } = await import('node:module')
  const require = createRequire(path.join(root, 'core/core-frontend/package.json'))
  const { parse } = require('@vue/compiler-sfc')
  let h,
    result,
    primary,
    armed = false,
    calls = 0,
    bodies = 0
  const sentinel = Error('RECEIVER_RELEASE_SENTINEL')
  const sites = []
  const transform = (relative, raw) => {
    if (relative !== 'src/views/chart/components/views/index.vue') return raw
    const setup = parse(raw).descriptor.scriptSetup
    const instrumented = instrumentExpressions(
      setup.content,
      path.join(root, 'core/core-frontend', relative),
      [
        {
          id: 'receiver-unregister',
          path: 'core/core-frontend/' + relative,
          anchor: 'unregisterPaste?.()',
          throws: 1
        }
      ]
    )
    sites.push(...instrumented.sites)
    const code =
      'const __resourceInvoke=(id,run,resource)=>(globalThis.__s049Harness.resourceInvoke||((_id,callback)=>callback()))(id,run,resource)\n' +
      instrumented.contents
    return raw.slice(0, setup.loc.start.offset) + code + raw.slice(setup.loc.end.offset)
  }
  try {
    h = await createWrapperHarness(fixture, { instrumentSource: transform })
    assert.equal(h.api.hasMvpPasteReceiver(fixture.chart.id), true, 'RECEIVER_NOT_REGISTERED')
    const oldUnregister = h.state.unregisterPaste
    const receiverKey = 'paste-chart-filter-' + fixture.chart.id
    const oldListener = h.port.emitter.all.get(receiverKey)?.[0]
    h.port.resourceInvoke = (id, run) => {
      if (!armed) return run()
      calls++
      if (calls === 1) throw sentinel
      bodies++
      return run()
    }
    armed = true
    const change = () => {
      h.props.view = { ...h.canonical, type: 'unsupported-resource-sentinel' }
    }
    const first = trace.parameters.order === 'unmount-then-handle' ? h.unmountParent : change
    const second = trace.parameters.order === 'unmount-then-handle' ? change : h.unmountParent
    first()
    const retained = h.api.hasMvpPasteReceiver(fixture.chart.id)
    second()
    await drain(h.api)
    const final = h.api.hasMvpPasteReceiver(fixture.chart.id)
    assert.ok(calls, 'RECEIVER_INJECTION_NOT_HIT')
    let successorObservation
    if (typeof oldUnregister === 'function') {
      h.port.emitter.off(receiverKey, oldListener)
      let nextCalls = 0
      const unregisterNext = h.api.registerMvpPasteReceiver(fixture.chart.id, request => {
        nextCalls++
        request.resolve({ ok: true })
      })
      assert.equal(typeof unregisterNext, 'function', 'SUCCESSOR_RECEIVER_NOT_REGISTERED')
      const nextListener = h.port.emitter.all.get(receiverKey)?.[0]
      oldUnregister()
      if (controls.successor_mutation === 'dispose') unregisterNext()
      if (controls.successor_mutation === 'replace') {
        unregisterNext()
        h.api.registerMvpPasteReceiver(fixture.chart.id, request => request.resolve({ ok: true }))
      }
      const nextResult = await h.api.requestMvpFilterPaste({
        ...h.request,
        operationId: h.request.operationId + 1,
        isCurrent: () => true
      })
      successorObservation = {
        setup:
          '通过实际emitter.off移走已测旧登记，再用真实registerMvpPasteReceiver建立下一代，原失败事实单列',
        original_unregister_available: true,
        listener_identity_preserved: h.port.emitter.all.get(receiverKey)?.[0] === nextListener,
        callback_called: nextCalls,
        result: nextResult
      }
      successorObservation.unchanged =
        successorObservation.listener_identity_preserved &&
        nextCalls === 1 &&
        nextResult.ok === true
      for (const listener of [...(h.port.emitter.all.get(receiverKey) || [])])
        h.port.emitter.off(receiverKey, listener)
    }
    const reportObservation = cleanupReportObservations(h.cleanupReports, trace.parameters.slot_id)
    const actual = {
      ...reportObservation.actual,
      liveness: h.state.pasteUnmounted ? 'invalidated' : 'active',
      released_success_count_per_slot: bodies,
      ...(retained ? { failed_reference_until_final_pass: true } : {}),
      max_retryable_attempts: calls,
      ...(final ? { final_owner_strong_references: 1 } : {}),
      ...(typeof successorObservation?.unchanged === 'boolean'
        ? { no_new_generation_mutation: successorObservation.unchanged }
        : {}),
      ...(h.oldChildren.length && h.oldDisposals.length === 0
        ? { all_other_slots_attempted: false }
        : {}),
      fault_slot: trace.parameters.slot_id,
      injected_failures: 1,
      expected_fault_slot_attempts: calls
    }
    result = {
      observations: {
        ...actual,
        receiver_successor: successorObservation || {
          status: 'not_observed',
          reason: '当前setup未暴露实际旧unregister闭包，测试观察面待补'
        },
        registered_before: true,
        receiver_after: final,
        vue_error_count: h.vueErrors.length
      },
      violations: compare(trace.expected, actual),
      injection: { planned: [{ id: 'receiver-unregister', throws: 1 }], hit_count: calls, sites },
      source_refs: h.source_refs
    }
  } catch (error) {
    primary = error
  } finally {
    armed = false
    if (h) {
      try {
        const cleanup = await h.cleanup(primary)
        if (result) result.cleanup = cleanup
      } catch (error) {
        primary = error
      }
    }
  }
  if (primary) throw primary
  return result
}

async function wrapperSlot(trace, fixture, controls) {
  const { createWrapperHarness } = await import('./wrapper-traces.mjs')
  const slot = trace.parameters.slot_id
  if (slot === 'wrapper/receiver-unregister') return receiverSlot(trace, fixture, controls)
  let h,
    result,
    primary,
    calls = 0,
    bodies = 0
  const sentinel = Error('RESOURCE_BEFORE_EFFECT_SENTINEL')
  const index = slot.endsWith('first') ? 0 : slot.endsWith('middle') ? 1 : 2
  const boundaryEntries = []
  let targetHandle
  const retire = run => {
    boundaryEntries.push({
      cleanup_item_entry: 'not_observed',
      delegate_entry: true,
      original_dispose_body_entry: calls > 0,
      boundary: 'inside_handle_dispose_delegate_wrapper'
    })
    calls++
    if (calls === 1) throw sentinel
    bodies++
    return run?.()
  }
  try {
    h = await createWrapperHarness(fixture, {
      oldCount: slot.startsWith('wrapper/old-handle') ? 3 : 1,
      onOldDispose: oldIndex => {
        if (slot.startsWith('wrapper/old-handle') && oldIndex === index) retire()
      },
      readyTransform: ready => {
        if (ready.ok && slot === 'wrapper/candidate-handle' && !targetHandle) {
          targetHandle = ready.handle
          const original = ready.handle.dispose.bind(ready.handle)
          ready.handle.dispose = () => retire(original)
          h.invalidate()
        }
        return ready
      }
    })
    if (slot.startsWith('wrapper/old-handle')) targetHandle = h.oldChildren[index].handle
    try {
      await h.run()
    } catch (error) {
      if (error !== sentinel) throw error
    }
    if (trace.parameters.order === 'unmount-then-handle') h.state.invalidatePaste()
    await drain(h.api)
    if (!calls) throw Error('RESOURCE_INJECTION_NOT_HIT:' + slot)
    const firstSequenceDisposals = [...h.oldDisposals]
    h.request.operationId++
    h.request.isCurrent = () => true
    await h.run()
    await drain(h.api)
    const successor = h.children.at(-1)
    let successorObservation
    if (h.settlements.at(-1)?.ok && successor?.handle) {
      const ready = { handle: successor.handle }
      const beforeSuccessor = generationState(successor, ready)
      targetHandle.dispose()
      await drain(h.api)
      if (controls.successor_mutation === 'dispose') successor.handle.dispose()
      if (controls.successor_mutation === 'replace') await successor.prepare()
      await drain(h.api)
      successorObservation = compareGeneration(
        beforeSuccessor,
        generationState(successor, ready),
        fixture
      )
    }
    const reportObservation = cleanupReportObservations(h.cleanupReports, slot)
    const targetRenderer = slot.startsWith('wrapper/old-handle')
      ? h.oldChildren[index]
      : h.children[0]
    const targetState = targetRenderer?.snapshot()
    const targetInvalidated =
      targetState?.chartComponentUnmounted === true || targetRenderer?.isCurrent?.() === false
    const directTargetReferences = h.state.pasteNodes.value.filter(
      node => node.handle === targetHandle
    ).length
    const actual = {
      ...reportObservation.actual,
      liveness: targetInvalidated ? 'invalidated' : 'active',
      ...(h.state.pasteNodes.value.some(node => node.handle === targetHandle)
        ? { failed_reference_until_final_pass: true }
        : {}),
      ...(directTargetReferences ? { final_owner_strong_references: directTargetReferences } : {}),
      ...(typeof successorObservation?.unchanged === 'boolean'
        ? { no_new_generation_mutation: successorObservation.unchanged }
        : {}),
      ...(slot.startsWith('wrapper/old-handle') &&
      h.oldChildren.some(
        (_, otherIndex) => otherIndex !== index && !firstSequenceDisposals.includes(otherIndex)
      )
        ? { all_other_slots_attempted: false }
        : {}),
      fault_slot: slot,
      injected_failures: boundaryEntries.filter(item => !item.original_dispose_body_entry).length
    }
    result = {
      unavailable_predicates: Object.fromEntries(
        [
          'released_success_count_per_slot',
          'max_retryable_attempts',
          'expected_fault_slot_attempts'
        ]
          .filter(predicate => !Object.hasOwn(reportObservation.actual, predicate))
          .map(predicate => [
            predicate,
            {
              kind: 'production_structure_absent',
              reason:
                '当前wrapper只有delegate/body进入计数，真实cleanup item尝试与完成登记尚不存在',
              future_entry: '真实retireNode/cleanup item登记、每次attempt与同资源实际副作用对账'
            }
          ])
      ),
      observations: {
        ...actual,
        calls,
        bodies,
        delegate_entry_count: calls,
        original_dispose_body_entry_count: bodies,
        target_sdk_destroy_count: targetHandle.instance?.destroyCount,
        old_disposals: h.oldDisposals,
        entry_boundaries: boundaryEntries,
        successor: successorObservation || {
          status: 'not_observed',
          reason: '当前真实下一次request未建立可观测后继代',
          result: h.settlements.at(-1)
        },
        registered_wrapper_nodes: h.oldChildren.map((_, nodeIndex) => ({
          node_index: nodeIndex,
          delegate_attempted_during_first_sequence: firstSequenceDisposals.includes(nodeIndex)
        })),
        cleanup_report_observation: reportObservation,
        target_owner_reference_count: directTargetReferences,
        target_component_unmounted: targetState?.chartComponentUnmounted,
        local_cleanup_item: {
          status: 'not_observed',
          reason: '当前wrapper未提供设计retireNode/cleanup item入口，已记录真实delegate/body层级'
        },
        settlements: h.settlements
      },
      violations: compare(trace.expected, actual),
      injection: {
        planned: [{ id: slot, throws: 1 }],
        hit_count: calls,
        sites: [
          {
            path: 'core/core-frontend/src/views/chart/components/views/index.vue',
            anchor: 'real handle.dispose dispatch'
          }
        ]
      },
      source_refs: h.source_refs
    }
  } catch (error) {
    primary = error
  } finally {
    if (h) {
      try {
        const cleanup = await h.cleanup(primary)
        if (result) result.cleanup = cleanup
      } catch (error) {
        primary = error
      }
    }
  }
  if (primary) throw primary
  return result
}

async function vendorTrace(trace, fixture, registry) {
  const { adapter, outcome } = trace.parameters
  let h, s, result, primary
  const records = { entries: 0, body_entries: 0, returns: 0, errors: [], inner_calls: [] }
  try {
    h = await createStoreHarness(fixture)
    let reports = [],
      source_refs = [],
      injection = { planned: [], hit_count: 0, sites: [] },
      observedScope,
      observedScheduling
    if (adapter === 'first-party-composite') {
      const loaded = await loadG2Scope()
      const sentinel = Error('FIRST_PARTY_COMPOSITE_SENTINEL')
      let failures = 0
      const created = await loaded.api.createG2RenderAttempt({
        isCurrent: () => true,
        create: () => ({
          kind: 'instance',
          instance: {
            destroy() {
              records.body_entries++
            }
          }
        }),
        setup(scope) {
          scope.replaceCleanup('independent-tail', () => records.inner_calls.push('tail'))
          scope.replaceCleanup('fault', invocation => {
            records.entries++
            if (outcome === 'partial-internal-throw') {
              invocation.enterVendor()
              records.body_entries++
            }
            if (
              outcome !== 'normal-api-return' &&
              (outcome === 'before-effect-persistent' || failures++ === 0)
            ) {
              records.errors.push(sentinel)
              throw sentinel
            }
            records.returns++
          })
        },
        render: () => undefined,
        afterRender: () => undefined
      })
      assert.equal(created.status, 'ready', 'FIRST_PARTY_SCOPE_NOT_READY')
      observedScope = created.scope
      observedScheduling = loaded.scheduling
      reports = [created.scope.dispose(), created.scope.dispose()]
      source_refs = loaded.source_refs
      injection = {
        planned: [{ adapter, outcome }],
        hit_count: records.errors.length,
        sites: source_refs
      }
    } else {
      const evidence = registry.adapter_evidence.find(item => item.id === adapter)
      assert.ok(evidence, 'UNKNOWN_ADAPTER_EVIDENCE')
      const paths = {
        s2: 'core/core-frontend/src/views/chart/components/views/components/ChartComponentS2.vue',
        'rich-text': 'core/core-frontend/src/custom-component/rich-text/DeRichTextView.vue'
      }
      const before = outcome.startsWith('before-effect')
      const plan = {
        id: 'vendor-local-before-invoke',
        path:
          paths[fixture.library] ||
          'core/core-frontend/src/views/chart/components/views/components/ChartComponentG2Plot.vue',
        anchor:
          fixture.library === 's2'
            ? 'sheet.destroy()'
            : fixture.library === 'rich-text'
            ? 'editor.remove()'
            : 'chart.destroy()',
        throws: outcome === 'before-effect-persistent' ? 'always' : 1
      }
      plan.producer_roles =
        adapter === 's2-sdk'
          ? ['s2:sdk']
          : adapter === 'tinymce'
          ? ['rich:sdk']
          : ['chart:sdk', 'g2:sdk']
      plan.beforeVendorEntry = true
      if (adapter === 'l7plot') {
        plan.path = 'core/core-frontend/src/views/chart/components/js/panel/charts/map/map.ts'
        plan.anchor = 'view.destroy()'
      }
      if (adapter === 'l7-scene') {
        plan.path = 'core/core-frontend/src/views/chart/components/js/panel/charts/map/flow-map.ts'
        plan.anchor = 'scene.destroy()'
      }
      if (adapter === 'l7plot' || adapter === 'l7-scene') {
        plan.path =
          'core/core-frontend/src/views/chart/components/js/panel/charts/map/filter-paste-ready.ts'
        plan.anchor = 'invocation.enterVendor()'
        plan.producer_roles = ['map:resource:']
      }
      s = await createRendererHarness({
        storeHarness: h,
        fixture,
        options: { instrument: before ? [plan] : [] }
      })
      const prepared = await s.prepare()
      if (!prepared.ok) {
        const error = Error('VENDOR_SFC_PREPARE_NOT_READY:' + adapter + ':' + prepared.reason)
        error.observations = {
          adapter,
          outcome,
          prepared_result: prepared,
          production_errors: s.productionErrors(),
          warnings: s.warnings,
          prepare_inputs: s.observations.prepare_inputs,
          source_refs: s.source_refs
        }
        throw error
      }
      let instance = prepared.handle.instance
      if (adapter === 'l7-scene') instance = instance.getScene()
      const vendor = await installVendorMethod(instance, adapter, evidence, outcome)
      Object.assign(records, vendor.records)
      s.armInjection()
      vendor.records.owner_phase = 'first-handle-dispose'
      try {
        reports.push(prepared.handle.dispose())
      } catch (error) {
        if (error !== s.sentinel && error !== vendor.records.sentinel) throw error
      }
      vendor.records.owner_phase = 'component-unmount'
      s.unmount()
      await drain(h.api)
      try {
        vendor.records.owner_phase = 'second-handle-dispose'
        reports.push(prepared.handle.dispose())
      } catch (error) {
        if (error !== s.sentinel && error !== vendor.records.sentinel) throw error
      }
      Object.assign(records, vendor.records)
      if (before && !s.injection.hit_count)
        throw Error('VENDOR_BEFORE_EFFECT_INJECTION_NOT_HIT:' + adapter)
      injection = {
        planned: before ? [plan] : [{ adapter, outcome }],
        hit_count: before ? s.injection.hit_count : vendor.records.entries,
        sites: before ? s.injection.sites : vendor.source_refs
      }
      source_refs = [...s.source_refs, ...vendor.source_refs]
    }
    await drain(h.api)
    const currentReports = [
      ...reports,
      ...(s?.cleanupReports || []),
      ...(observedScope?.cleanupReport ? [observedScope.cleanupReport()] : [])
    ]
    const roles =
      adapter === 's2-sdk'
        ? ['s2:sdk']
        : adapter === 'tinymce'
        ? ['rich:sdk']
        : adapter === 'first-party-composite'
        ? ['g2:fault:']
        : adapter === 'l7-scene' || adapter === 'l7plot'
        ? ['map:resource:']
        : ['g2:sdk', 'chart:sdk']
    const reportObservation = vendorCleanupObservation(currentReports, roles)
    const terminal = reportObservation.item
    const scheduling = s?.cleanupScheduling || observedScheduling
    const bounded =
      reportObservation.report_present &&
      reportObservation.terminal === true &&
      scheduling?.pending === 0 &&
      reportObservation.max_attempts <= 2
    const actual = {
      ...(terminal && outcome === 'partial-internal-throw'
        ? {
            vendor_partial_exception: terminal.completion,
            subsequent_noop_not_released: terminal.completion !== 'released',
            final_report_unknown_retained: terminal.completion === 'partial_unknown'
          }
        : {}),
      ...(typeof reportObservation.other_items_attempted === 'boolean'
        ? { other_first_party_slots_continue: reportObservation.other_items_attempted }
        : adapter === 'first-party-composite'
        ? { other_first_party_slots_continue: records.inner_calls.includes('tail') }
        : {}),
      ...(bounded ? { infinite_recovery_promised: false } : {}),
      known_before_effect_retry_max: s
        ? Math.max(0, ...s.injection.records.map(item => item.attempt))
        : records.entries,
      entered_partial_vendor_reinvocation:
        outcome === 'partial-internal-throw' ? Math.max(0, records.entries - 1) : 0,
      actual_api_entry_budget: records.entries
    }
    result = {
      unavailable_predicates: {
        ...(!bounded
          ? {
              infinite_recovery_promised: {
                kind: 'production_structure_absent',
                reason:
                  '已记录真实API/局部注入尝试，当前没有同资源有限恢复预算、终态和待调度量的联合见证',
                future_entry:
                  '实际恢复触发与调度记录及其源码/运行预算，使用bounded_recovery具名check关联原有限政策'
              }
            }
          : {}),
        ...(!terminal
          ? Object.fromEntries(
              [
                'vendor_partial_exception',
                'subsequent_noop_not_released',
                'final_report_unknown_retained'
              ].map(predicate => [
                predicate,
                {
                  kind: 'production_structure_absent',
                  reason: '真实vendor调用已执行，生产终结CleanupReport尚未返回',
                  future_entry: '实际dispose终结报告及内部异常后的completion/未知保留'
                }
              ])
            )
          : {}),
        ...(typeof actual.other_first_party_slots_continue !== 'boolean'
          ? {
              other_first_party_slots_continue: {
                kind: 'production_structure_absent',
                reason: '当前生产路径没有可对账的完整第一方cleanup item登记表',
                future_entry: '真实cleanup item登记与异常后各项调用的顺序观察'
              }
            }
          : {})
      },
      observations: {
        ...actual,
        adapter,
        outcome,
        api_entries: records.entries,
        api_body_entries: records.body_entries,
        api_returns: records.returns,
        inner_calls: records.inner_calls,
        error_count: records.errors.length,
        api_entry_events: records.entry_events || [],
        first_party_vendor_item_attempts: terminal?.attempts ?? null,
        terminal_report_present: reportObservation.report_present,
        production_cleanup_report: reportObservation,
        recovery_budget_evidence: {
          actual_api_entries: records.entries,
          local_injection_attempts: s?.injection.records.map(item => item.attempt),
          terminal_report_present: !!terminal,
          finite_budget_and_recovery_schedule: bounded
            ? {
                max_attempts: reportObservation.max_attempts,
                finite_limit: 2,
                terminal: reportObservation.terminal,
                scheduling: { ...scheduling }
              }
            : 'not_observed'
        },
        prepare_inputs: s?.observations.prepare_inputs || []
      },
      violations: compare(trace.expected, actual),
      injection,
      source_refs: [...h.source_refs, ...source_refs]
    }
  } catch (error) {
    primary = error
  } finally {
    s?.disarmInjection()
    if (h) {
      try {
        const cleanup = await h.cleanup(primary)
        if (result) result.cleanup = cleanup
      } catch (error) {
        primary = error
      }
    }
  }
  if (primary) throw primary
  return result
}

async function reentrantTrace(trace, fixture) {
  let h, result, primary
  try {
    h = await createStoreHarness(fixture)
    const mode = trace.parameters.id
    const sentinel = Error('REENTRANT_RELEASE_SENTINEL')
    let running = false,
      reentered = false,
      oldCalls = 0,
      newCalls = 0
    let richItemAttempts,
      oldRetryReleasedNew = false,
      phase = 'setup',
      retained = false,
      source_refs = [],
      reports = [],
      phaseObservations = []
    if (mode.startsWith('g2-')) {
      const loaded = await loadG2Scope()
      let scope
      const old = () => {
        if (running) reentered = true
        running = true
        oldCalls++
        if (oldCalls === 1) {
          if (mode === 'g2-remove') scope.removeCleanup('resource')
          else scope.replaceCleanup('resource', () => newCalls++)
        }
        running = false
        throw sentinel
      }
      const created = await loaded.api.createG2RenderAttempt({
        isCurrent: () => true,
        create: () => ({
          kind: 'instance',
          instance: {
            destroy() {
              return undefined
            }
          }
        }),
        setup(value) {
          scope = value
          scope.replaceCleanup('resource', old)
        },
        render: () => undefined,
        afterRender: () => undefined
      })
      phase = 'initial-reentrant-event'
      reports.push(
        mode === 'g2-remove'
          ? scope.removeCleanup('resource')
          : scope.replaceCleanup('resource', () => newCalls++)
      )
      retained = scope.__retainedCleanups.includes(old)
      phaseObservations.push({
        phase,
        old_calls: oldCalls,
        new_calls: newCalls,
        retained,
        report: scope.cleanupReport()
      })
      const beforeRetryNewCalls = newCalls
      phase = 'owned-final-microtask'
      await drain(h.api)
      oldRetryReleasedNew = newCalls !== beforeRetryNewCalls
      phaseObservations.push({
        phase,
        old_calls: oldCalls,
        new_calls: newCalls,
        retained: scope.__retainedCleanups.includes(old),
        report: scope.cleanupReport()
      })
      phase = 'normal-owner-dispose'
      reports.push(created.scope.dispose(), created.scope.dispose())
      phaseObservations.push({
        phase,
        old_calls: oldCalls,
        new_calls: newCalls,
        report: scope.cleanupReport()
      })
      source_refs = loaded.source_refs
    } else if (mode === 'map-late-add') {
      const loaded = await loadG2Scope('map')
      const ready = new loaded.api.FilterPasteMapReady(() => true)
      ready.dispose()
      const release = () => {
        oldCalls++
        if (oldCalls === 1) throw sentinel
      }
      const releaseScope = loaded.cleanup_api.createFilterPasteCleanupScope()
      releaseScope.add('late-first-party-release', release)
      ready.addCleanup(loaded.cleanup_api.filterPasteCleanupCallback(releaseScope))
      retained = releaseScope.__retainedCleanupCallbacks.includes(release)
      phaseObservations.push({
        phase: 'late-add-first-failure-before-final-round',
        old_calls: oldCalls,
        retained,
        report: ready.cleanupReport(),
        child_report: releaseScope.report()
      })
      await drain(h.api)
      ready.dispose()
      phaseObservations.push({
        phase: 'after-owned-final-round',
        old_calls: oldCalls,
        retained: releaseScope.__retainedCleanupCallbacks.includes(release),
        report: ready.cleanupReport(),
        child_report: releaseScope.report()
      })
      source_refs = loaded.source_refs
    } else {
      const relative = 'core/core-frontend/src/custom-component/rich-text/DeRichTextView.vue'
      const source = await readFile(path.join(root, relative), 'utf8')
      const start = source.indexOf('const documentCleanups =')
      const end = source.indexOf('const richTimerCleanup =', start)
      assert.ok(start >= 0 && end > start, 'RICH_CLEANUP_ANCHOR')
      const { createRequire } = await import('node:module')
      const require = createRequire(path.join(root, 'core/core-frontend/package.json'))
      const ts = require('typescript')
      const code = ts.transpileModule(source.slice(start, end), {
        compilerOptions: { target: ts.ScriptTarget.ES2022 }
      }).outputText
      const loaded = await loadG2Scope()
      const oldEditor = {},
        newEditor = {}
      const { cleanupEditor, addEditorCleanup, editorCleanupScopes } = new Function(
        'createFilterPasteCleanupScope',
        code + ';return {cleanupEditor,cleanupEditors,addEditorCleanup,editorCleanupScopes}'
      )(loaded.cleanup_api.createFilterPasteCleanupScope)
      const oldCleanup = () => {
        richItemAttempts = (richItemAttempts ?? 0) + 1
        oldCalls++
        addEditorCleanup(newEditor, () => newCalls++)
        throw sentinel
      }
      addEditorCleanup(oldEditor, oldCleanup)
      addEditorCleanup(oldEditor, () => oldCalls++)
      try {
        cleanupEditor(oldEditor)
      } catch (error) {
        assert.equal(error, sentinel)
      }
      retained = editorCleanupScopes.some(scope =>
        scope.__retainedCleanupCallbacks.includes(oldCleanup)
      )
      cleanupEditor(oldEditor)
      await drain(h.api)
      source_refs = [
        {
          path: relative,
          sha256: sha(source),
          anchor: 'addEditorCleanup/cleanupEditor/cleanupEditors'
        },
        ...loaded.source_refs.filter(ref => ref.path.endsWith('mvp-filter-paste-cleanup.ts'))
      ]
    }
    const actual = {
      running_item_reentered: reentered,
      new_generation_released_by_old_retry: oldRetryReleasedNew,
      old_failed_reference_retained: retained,
      each_call_bounded_attempts: (richItemAttempts ?? oldCalls) <= 2,
      retry_entry: 'production_dispose_or_owned_final_microtask'
    }
    result = {
      observations: {
        ...actual,
        old_calls: oldCalls,
        new_calls: newCalls,
        lifecycle_phases: phaseObservations,
        error_report_counts: reports.map(report => (Array.isArray(report) ? report.length : null))
      },
      violations: compare(trace.expected, actual),
      injection: { planned: [{ id: mode, throws: 1 }], hit_count: oldCalls, sites: source_refs },
      source_refs: [...h.source_refs, ...source_refs]
    }
  } catch (error) {
    primary = error
  } finally {
    if (h) {
      try {
        const cleanup = await h.cleanup(primary)
        if (result) result.cleanup = cleanup
      } catch (error) {
        primary = error
      }
    }
  }
  if (primary) throw primary
  return result
}

async function dispatchResourceTrace(trace, fixture, registry, controls) {
  assert.equal(canonicalSha(fixture), trace.fixture_sha256, 'RESOURCE_FIXTURE_DRIFT')
  if (trace.parameters.resource_applicability === 'conditional_absence')
    return conditionalAbsence(trace, fixture, registry)
  if (trace.case_id === 'S049-RESOURCE-REENTRANCY') return reentrantTrace(trace, fixture)
  if (trace.case_id === 'S049-U02') return vendorTrace(trace, fixture, registry)
  if (trace.case_id === 'S049-RESOURCE-INDICATOR') return indicator(trace, fixture)
  if (['richtext/setEdit-timer', 'richtext/editCursor-timer'].includes(trace.parameters.slot_id))
    return anonymousTimerTrace(trace, fixture)
  if (trace.parameters.slot_id?.startsWith('filter-renderer/'))
    return thinSlot(trace, fixture, registry, controls)
  if (trace.parameters.slot_id?.startsWith('wrapper/')) return wrapperSlot(trace, fixture, controls)
  if (trace.parameters.slot_id) return rendererSlot(trace, fixture, registry, controls)
  throw Error('RESOURCE_SPECIALIZED_SEQUENCE_PENDING:' + trace.id)
}

export async function runResourceTrace(trace, fixture, registry, controls = {}) {
  assert.ok(
    Object.keys(controls).every(key =>
      ['picture_successor_mutation', 'successor_mutation'].includes(key)
    ),
    'UNKNOWN_RESOURCE_NEGATIVE_CONTROL'
  )
  if (controls.picture_successor_mutation !== undefined) {
    assert.equal(trace.parameters.slot_id, 'picture/carousel-interval')
    assert.ok(['dispose', 'recreate-timer'].includes(controls.picture_successor_mutation))
  }
  if (controls.successor_mutation !== undefined)
    assert.ok(
      ['dispose', 'replace'].includes(controls.successor_mutation),
      'UNKNOWN_SUCCESSOR_MUTATION'
    )
  const unhandled = []
  const collect = error => unhandled.push(error?.message || String(error))
  process.on('unhandledRejection', collect)
  try {
    const result = await dispatchResourceTrace(trace, fixture, registry, controls)
    await sleep(1)
    result.observations.unhandled_rejections = unhandled
    const unavailable = { ...result.unavailable_predicates }
    for (const key of [
      'vendor_internal_failure_completion',
      'terminal_report_preserves_unconfirmed',
      'retry_policy',
      'all_other_slots_attempted',
      'failed_reference_until_final_pass',
      'final_owner_strong_references',
      'no_new_generation_mutation'
    ])
      if (!Object.hasOwn(result.observations, key))
        unavailable[key] = [
          'vendor_internal_failure_completion',
          'terminal_report_preserves_unconfirmed',
          'retry_policy',
          'all_other_slots_attempted'
        ].includes(key)
          ? {
              kind: 'production_structure_absent',
              reason: '当前真实dispose没有可核对的CleanupReport资源项/attempt/错误事实',
              future_entry:
                '真实dispose返回CleanupReport.items或slots，并与本次资源ledger按身份核对'
            }
          : key === 'no_new_generation_mutation'
          ? { kind: 'test_observer_missing', reason: '本驱动尚未提供完整后继代观察，保留待补' }
          : {
              kind: 'observation_boundary',
              reason: '直接引用观察不足以确定嵌套vendor/私有scope持有图',
              future_entry:
                '真实第一方scope建立后的只读私有引用seam及释放/留存负控；公共报告不要求资源活对象'
            }
    for (const key of [
      'vendor_internal_failure_completion',
      'terminal_report_preserves_unconfirmed'
    ])
      if (Object.hasOwn(trace.expected, key) && !Object.hasOwn(result.observations, key))
        unavailable[key] = {
          kind: 'policy_witness_not_observed',
          reason: '本条before-effect失败后成功重试的completion不能证明vendor内部异常跨场景政策',
          future_entry: '同源U02/C2真实vendor内部异常及其终结报告的政策见证，待独立澄清逐条映射'
        }
    if (result.resource_structure_gap)
      for (const key of Object.keys(trace.expected))
        if (!Object.hasOwn(result.observations, key))
          unavailable[key] = {
            kind: 'production_structure_absent',
            reason: result.observations.structural_gap_code,
            future_entry: result.resource_structure_gap.future_entry
          }
    const evaluated = completeRecordedPredicates(trace, {
      ...result,
      violations: result.violations.filter(item => !Object.hasOwn(trace.expected, item.predicate)),
      unavailable_predicates: unavailable
    })
    Object.assign(result, evaluated)
    if (unhandled.length)
      result.violations.push({ predicate: 'no_unhandled_rejection', expected: true, actual: false })
    return result
  } finally {
    await sleep(1)
    process.off('unhandledRejection', collect)
    assert.equal(canonicalSha(fixture), trace.fixture_sha256, 'RESOURCE_FIXTURE_MUTATED')
  }
}

export async function runPictureFinishTrace(trace, fixture) {
  assert.equal(trace.case_id, 'S049-PICTURE-FINISH', 'PICTURE_FINISH_CASE_ID')
  assert.equal(canonicalSha(fixture), trace.fixture_sha256, 'PICTURE_FINISH_FIXTURE_DRIFT')
  let h,
    s,
    result,
    primary,
    settlements = 0,
    escaped = []
  const unhandled = []
  const collect = error => unhandled.push(error?.message || String(error))
  process.on('unhandledRejection', collect)
  try {
    h = await createStoreHarness(fixture)
    const scenario = trace.parameters.id
    s = await createRendererHarness({
      storeHarness: h,
      fixture,
      options: {
        manualImage: true,
        manualDecode: scenario === 'decode-late',
        imageRemoveFailure: true
      }
    })
    const pending = s.prepare().then(
      value => {
        settlements++
        return value
      },
      error => {
        settlements++
        throw error
      }
    )
    pending.catch(() => undefined)
    await drain(h.api)
    const image = s.imageControls.nodes.at(-1)
    assert.ok(
      image?.events?.has('load') && image.events.has('error'),
      'PICTURE_WAIT_RESOURCE_NOT_CREATED'
    )
    s.imageControls.armCleanup()
    s.imageControls.complete()
    const action = async () => {
      if (scenario === 'cancel') {
        s.unmount()
        return
      }
      if (scenario === 'load-fail') {
        s.imageControls.fire('error')
        return
      }
      const loaded = s.imageControls.fire('load')
      if (scenario === 'decode-late') {
        s.invalidate()
        s.imageControls.releaseDecode()
      }
      await loaded
    }
    try {
      await action()
    } catch (error) {
      if (error !== s.sentinel) throw error
      escaped.push(scenario)
    }
    await drain(h.api)
    const beforeLate = s.effects.filter(item => /^setView|^setPureCanvas/.test(item[0])).length
    s.imageControls.releaseDecode()
    await drain(h.api)
    await sleep(1)
    const actual = {
      promise_settlements: settlements,
      second_listener_attempted: s.imageControls.removals.some(item => item.name === 'error'),
      decode_late_publish:
        s.effects.filter(item => /^setView|^setPureCanvas/.test(item[0])).length > beforeLate,
      failed_reference_retained: typeof s.snapshot().cancelImageWait === 'function',
      no_unhandled_rejection: unhandled.length === 0
    }
    result = {
      observations: {
        ...actual,
        scenario,
        removal_attempts: s.imageControls.removals.map(item => item.name),
        remaining_listeners: [...image.events.keys()],
        escaped,
        prepare_inputs: s.observations.prepare_inputs,
        unhandled_rejections: unhandled
      },
      violations: compare(trace.expected, actual),
      injection: {
        planned: [{ slot: 'image-load-off', throws: 1 }],
        hit_count: s.imageControls.removals.filter(item => item.name === 'load').length,
        sites: [
          {
            path: 'core/core-frontend/src/custom-component/picture-group/Component.vue',
            anchor: "image.removeEventListener('load', loaded)"
          }
        ]
      },
      source_refs: [...h.source_refs, ...s.source_refs]
    }
  } catch (error) {
    primary = error
  } finally {
    if (h) {
      try {
        const cleanup = await h.cleanup(primary)
        if (result) result.cleanup = cleanup
      } catch (error) {
        primary = error
      }
    }
    process.off('unhandledRejection', collect)
  }
  if (primary) throw primary
  return result
}
