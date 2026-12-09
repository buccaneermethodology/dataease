import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

const output = path.dirname(new URL(import.meta.url).pathname)
const state = JSON.parse(fs.readFileSync(path.join(output, 'source-audit-r001.json')))
const testRoot = path.join(state.frontend, 'tests/quality/s049-paste-reliability')
const { createStoreHarness, drain } = await import(pathToFileURL(path.join(testRoot, 'harness.mjs')))
const { createRendererHarness } = await import(pathToFileURL(path.join(testRoot, 'resource-harness.mjs')))
const registry = JSON.parse(fs.readFileSync(path.join(output, 'independent-materialized-r005.json')))
const previous = JSON.parse(fs.readFileSync(path.join(output, 'independent-materialized-r004.json')))
const trace = registry.traces.find(row => row.parameters.slot_id === 'picture/carousel-interval')
const frozen = registry.materialized_fixtures[trace.fixture_id]
const oldTrace = previous.traces.find(row => row.id === trace.id)
const results = []
for (const [label, order, kind] of [
  ['static-handle-first', 'handle-then-unmount', 'static'],
  ['static-unmount-first', 'unmount-then-handle', 'static'],
  ['queried-threshold-control', 'handle-then-unmount', 'queried-control'],
  ['carousel-disabled-control', 'handle-then-unmount', 'disabled-control']
]) {
  const fixture = structuredClone(kind === 'queried-control' ? previous.materialized_fixtures[oldTrace.fixture_id] : frozen)
  fixture.creation_setup = structuredClone(frozen.creation_setup)
  if (kind === 'disabled-control') fixture.creation_setup.element.carousel.enable = false
  let h, renderer, result, primary
  try {
    h = await createStoreHarness(fixture)
    const binding = { current: h.api.shallowRef({ phase: fixture.creation_setup.initial_phase, view: structuredClone(fixture.chart), element: structuredClone(fixture.creation_setup.element) }) }
    renderer = await createRendererHarness({ storeHarness: h, fixture, binding })
    const prepared = await renderer.prepare()
    assert.equal(prepared.ok, true)
    assert.equal(renderer.snapshot().carouselTimer, null)
    binding.current.value = { ...binding.current.value, phase: fixture.creation_setup.adopt_phase }
    await drain(h.api)
    const timer = renderer.snapshot().carouselTimer
    assert.equal(!!timer, kind === 'static')
    if (timer) assert.equal(timer._repeat, 5000)
    if (order === 'handle-then-unmount') { prepared.handle.dispose(); renderer.unmount() }
    else { renderer.unmount(); prepared.handle.dispose() }
    await drain(h.api)
    assert.ok(!timer || timer._destroyed)
    result = { label, order, fixture_control: kind, frozen_r005_fixture_used: kind === 'static', candidate_timer_absent: true,
      active_timer_created: !!timer, timer_repeat_ms: timer?._repeat || null, timer_destroyed_after_actual_cleanup: timer?._destroyed ?? null,
      showPosition: renderer.proxy.$props.showPosition, threshold_enabled: binding.current.value.view.senior.threshold.enable,
      request_calls_observed: h.port.requests.length, source_refs: [...h.source_refs, ...renderer.source_refs] }
  } catch (error) { primary = error; result = { label, error: error.stack } }
  finally {
    if (h) {
      try { result.cleanup = await h.cleanup(primary) }
      catch (error) { result.cleanup = error.qualityReport; primary = error }
    }
  }
  results.push(result)
  fs.writeFileSync(path.join(output, 'independent-picture-results-r001.json'), JSON.stringify(results, null, 2))
  if (primary) throw primary
}
console.log(JSON.stringify(results.map(({ label, active_timer_created, timer_destroyed_after_actual_cleanup }) => ({ label, active_timer_created, timer_destroyed_after_actual_cleanup }))))
