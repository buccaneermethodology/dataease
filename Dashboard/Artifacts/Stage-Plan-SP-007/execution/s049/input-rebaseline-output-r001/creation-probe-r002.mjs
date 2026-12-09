import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath, pathToFileURL } from 'node:url'
import path from 'node:path'

const root = fileURLToPath(new URL('../../../../../../', import.meta.url))
const testRoot = path.join(root, 'core/core-frontend/tests/quality/s049-paste-reliability')
const { loadRegistry, canonicalSha, sha } = await import(pathToFileURL(path.join(testRoot, 'registry.mjs')))
const { createStoreHarness, drain } = await import(pathToFileURL(path.join(testRoot, 'harness.mjs')))
const { createRendererHarness, sleep } = await import(pathToFileURL(path.join(testRoot, 'resource-harness.mjs')))
const registry = await loadRegistry()
const sourcePaths = [
  'registry.mjs', 'harness.mjs', 'resource-harness.mjs', 'resource-traces.mjs', 'c2-current.mjs'
].map(name => 'core/core-frontend/tests/quality/s049-paste-reliability/' + name).concat([
  'core/core-frontend/src/custom-component/picture-group/Component.vue',
  'core/core-frontend/src/views/chart/components/views/components/ChartComponentG2Plot.vue',
  'core/core-frontend/src/views/chart/components/js/G2TooltipCarousel.ts',
  'core/core-frontend/src/views/chart/components/js/panel/common/common_antv.ts'
])
const readSources = async () => Promise.all(sourcePaths.map(async relative => ({
  path: relative, sha256: sha(await readFile(path.join(root, relative)))
})))
const startSources = await readSources()
const observations = []

export const pictureCreationSetup = {
  initial_phase: 'candidate', adopt_phase: 'active', showPosition: 'preview',
  element: {
    id: 'chart-target', style: { adaptation: 'original' },
    propValue: { urlList: [{ url: '/s049-picture-one.png' }, { url: '/s049-picture-two.png' }] },
    carousel: { enable: true, time: 5 }, actionSelection: {}
  }
}

async function withRenderer(label, fixture, action, bindingFromFixture = false, options = {}) {
  let h, s, result, primary
  try {
    h = await createStoreHarness(fixture)
    const binding = bindingFromFixture ? {
      current: h.api.shallowRef({
        phase: fixture.creation_setup.initial_phase,
        view: structuredClone(fixture.chart), element: structuredClone(fixture.creation_setup.element)
      })
    } : undefined
    s = await createRendererHarness({ storeHarness: h, fixture, binding, options })
    const prepared = await s.prepare()
    assert.equal(prepared.ok, true, 'REAL_COMPONENT_PREPARE_FAILED:' + label)
    result = await action({ h, s, prepared })
    result = {
      label, ...result, materialized_fixture: fixture,
      materialized_fixture_sha256: canonicalSha(fixture),
      prepare_inputs: s.observations.prepare_inputs,
      bundle_identity: s.observations.bundle_identity,
      source_refs: [...h.source_refs, ...s.source_refs]
    }
  } catch (error) {
    primary = error
    result = { label, execution_verdict: 'error', error: error.stack }
  } finally {
    if (h) {
      try { result.cleanup = await h.cleanup(primary) }
      catch (error) { result.cleanup = error.qualityReport; result.error = error.stack; primary = error }
    }
  }
  observations.push(result)
  if (primary) throw primary
}

const pictureOldTrace = registry.traces.find(trace => trace.parameters.slot_id === 'picture/carousel-interval')
const staticTrace = registry.traces.find(trace => trace.parameters.library === 'picture-group-static') ||
  registry.traces.find(trace => registry.materialized_fixtures[trace.fixture_id].selector === 'picture-group-static')
const staticPicture = structuredClone(registry.materialized_fixtures[staticTrace.fixture_id])
staticPicture.creation_setup = structuredClone(pictureCreationSetup)
const pictureFixtureBeforeSha256 = canonicalSha(staticPicture)
await withRenderer('picture-static-carousel-candidate', staticPicture, async ({ h, s, prepared }) => {
  const before = s.snapshot().carouselTimer
  const configured = structuredClone(s.binding.current.value.element)
  assert.equal(configured.id, pictureCreationSetup.element.id)
  assert.equal(configured.style.adaptation, pictureCreationSetup.element.style.adaptation)
  assert.deepEqual(configured.propValue.urlList, pictureCreationSetup.element.propValue.urlList)
  assert.deepEqual(configured.carousel, pictureCreationSetup.element.carousel)
  assert.equal(s.proxy.$props.showPosition, pictureCreationSetup.showPosition)
  s.binding.current.value = { ...s.binding.current.value, phase: staticPicture.creation_setup.adopt_phase }
  await drain(h.api)
  const timer = s.snapshot().carouselTimer
  assert.equal(before, null)
  assert.ok(timer, 'REAL_PICTURE_CAROUSEL_NOT_CREATED')
  prepared.handle.dispose()
  s.unmount()
  await drain(h.api)
  return {
    trace_ids: registry.traces.filter(trace => trace.parameters.slot_id === 'picture/carousel-interval').map(trace => trace.id),
    original_fixture_id: pictureOldTrace.fixture_id,
    classification: 'actual_creation_from_static_mode',
    threshold_enable: s.binding.current.value.view.senior.threshold.enable,
    showPosition: s.proxy.$props.showPosition,
    candidate_timer_absent: before === null, active_timer_created: !!timer,
    timer_after_dispose: s.snapshot().carouselTimer,
    element_explicit_fields_preserved: true, query_calls_expected: 0,
    fixture_original_unchanged: canonicalSha(staticPicture) === pictureFixtureBeforeSha256
  }
}, true)

for (const family of ['g2-owned', 'g2-legacy']) {
  const traces = registry.traces.filter(trace =>
    trace.parameters.slot_id === family + '/carousel-background-node' ||
    trace.parameters.slot_id === family + '/carousel-selection-raf')
  const fixture = registry.materialized_fixtures[traces[0].fixture_id]
  await withRenderer(family + '-carousel-creation', fixture, async ({ h, s, prepared }) => {
    s.binding.current.value = { ...s.binding.current.value, phase: 'active' }
    await s.proxy.renderChart(s.response)
    await s.snapshot().g2RenderQueue
    s.carouselControls.visible()
    s.startCarousel()
    const samples = []
    for (let index = 0; index < 700; index++) {
      const sample = s.carouselControls.state()
      if (sample && (!samples.length || sample.background_present || sample.selection_frames)) samples.push(sample)
      if (family === 'g2-legacy' && sample?.background_present && sample.selection_frames > 0) break
      await sleep(1)
    }
    assert.ok(samples.length, 'REAL_CAROUSEL_NOT_CREATED')
    const backgroundCreated = samples.some(sample => sample.background_present)
    const rafCreated = samples.some(sample => sample.selection_frames > 0)
    assert.equal(backgroundCreated, family === 'g2-legacy')
    assert.equal(rafCreated, family === 'g2-legacy')
    const actualOwner = s.snapshot().activeG2Scope ? 'active_scope' : 'legacy'
    assert.equal(actualOwner, family === 'g2-owned' ? 'active_scope' : 'legacy')
    prepared.handle.dispose()
    s.unmount()
    await drain(h.api)
    return {
      trace_ids: traces.map(trace => trace.id), classification: family === 'g2-owned' ? 'conditional_absence' : 'actual_creation_positive_counterpart',
      chart_type: s.binding.current.value.view.type, actual_owner: actualOwner,
      background_created: backgroundCreated, selection_raf_created: rafCreated,
      samples, after_disposal: s.carouselControls.state(),
      sdk_capability_setup: s.observations.sdk_capability_setup,
      fixture_original_unchanged: canonicalSha(fixture) === traces[0].fixture_sha256
    }
  }, false, { keepCarouselTimers: true })
}

for (const trace of registry.traces.filter(trace => trace.parameters.slot_id?.endsWith('/slider-pointerdown-off'))) {
  const fixture = registry.materialized_fixtures[trace.fixture_id]
  await withRenderer(trace.id, fixture, async ({ h, s, prepared }) => {
    s.startSliderDrag()
    const registered = s.sliderRegistrations().filter(item => item.callback)
    assert.ok(registered.length, 'REAL_SLIDER_POINTERDOWN_NOT_REGISTERED')
    for (const { target, callback, capture } of registered) {
      assert.equal(typeof target.removeEventListener, 'function', 'REMOVE_API_NOT_LOADED')
      assert.ok(target.eventRegistrations.some(item => item.name === 'pointerdown' && item.callback === callback && item.capture === capture && item.active))
    }
    if (trace.parameters.order === 'unmount-then-handle') { s.unmount(); prepared.handle.dispose() }
    else { prepared.handle.dispose(); s.unmount() }
    await drain(h.api)
    const retained = registered.filter(({ target, callback, capture }) => target.eventRegistrations.some(item => item.name === 'pointerdown' && item.callback === callback && item.capture === capture && item.active))
    const removals = registered.flatMap(({ target, callback, capture }) => (target.eventRemovalAttempts || []).filter(item => item.name === 'pointerdown' && item.callback === callback && item.capture === capture))
    assert.equal(retained.length, registered.length, 'COUNTEREXAMPLE_CALLBACK_NOT_RETAINED')
    assert.equal(removals.length, 0, 'COUNTEREXAMPLE_RELEASE_WAS_ATTEMPTED')
    const control = []
    for (const { target, callback, capture } of registered) {
      target.removeEventListener('pointerdown', callback, capture)
      const observed = target.eventRemovalAttempts.some(item => item.name === 'pointerdown' && item.callback === callback && item.capture === capture)
      const cleared = !target.eventRegistrations.some(item => item.name === 'pointerdown' && item.callback === callback && item.capture === capture && item.active)
      assert.ok(observed && cleared, 'REMOVE_OBSERVER_POSITIVE_CONTROL_FAILED')
      control.push({ matching_remove_observed: observed, callback_cleared: cleared })
    }
    return {
      trace_ids: [trace.id], classification: 'required_release_not_attempted_candidate',
      registered_target_count: registered.length, registration_identity_valid: true,
      dispose_and_unmount_completed: true, matching_remove_api_attempts_before_control: removals.length,
      retained_original_callback_count_before_control: retained.length,
      release_slot_completed_before_control: false,
      remove_api_observer_positive_control_after_measurement: control,
      injection: { hit_count: 0, status: 'required_release_not_attempted', exception_injected: false },
      before_effect_fault_path_verified: false, two_round_retry_verified: false,
      original_fixture_sha256: trace.fixture_sha256,
      fixture_original_unchanged: canonicalSha(fixture) === trace.fixture_sha256
    }
  })
}

const endSources = await readSources()
assert.deepEqual(startSources, endSources, 'PROBE_SOURCE_DRIFT')
const output = {
  schema_version: 's049_creation_rebaseline_probe_v1',
  claim_ceiling: '窄创建/条件缺席与slider未解绑候选反例，待独立核对',
  sdk_dom_boundary: '原SFC/原helper与真实Vue/Pinia/Store同bundle。图表SDK、DOM、图片解码与资源扫描为已声明seam，未运行真实浏览器或vendor内部释放。',
  harness_start_sources: startSources, harness_end_sources: endSources, source_stable: true,
  registry_sha256: registry.materialized_registry_sha256,
  picture_candidate_fixture_sha256: canonicalSha(staticPicture), observations,
  formal_733_execution: 'pending', real_54_regression: 'pending', production_admission: 'pending'
}
await writeFile(new URL('./creation-probe-r002.json', import.meta.url), JSON.stringify(output, null, 2) + '\n')
console.log(JSON.stringify(observations.map(({ label, classification, active_timer_created, background_created, selection_raf_created, retained_original_callback_count_before_control }) => ({ label, classification, active_timer_created, background_created, selection_raf_created, retained_original_callback_count_before_control }))))
