import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { pathToFileURL, fileURLToPath } from 'node:url'
import path from 'node:path'
const root = fileURLToPath(new URL('../../../../../../', import.meta.url))
const base = path.join(root, 'core/core-frontend/tests/quality/s049-paste-reliability')
const { loadRegistry, canonicalSha, sha } = await import(pathToFileURL(path.join(base, 'registry.mjs')))
const { createStoreHarness, drain } = await import(pathToFileURL(path.join(base, 'harness.mjs')))
const { createRendererHarness } = await import(pathToFileURL(path.join(base, 'resource-harness.mjs')))
const registry = await loadRegistry()
const sourcePaths = ['resource-harness.mjs', 'resource-traces.mjs', 'c2-current.mjs', 'harness.mjs', 'registry.mjs', 'check.mjs'].map(name => path.join(base, name))
const readSources = async () => Promise.all(sourcePaths.map(async filename => ({ path: path.relative(root, filename), sha256: sha(await readFile(filename)) })))
const beforeSources = await readSources()
const observations = []
for (const trace of registry.traces.filter(row => row.parameters.slot_id === 'picture/carousel-interval')) {
  const fixture = registry.materialized_fixtures[trace.fixture_id]
  const slot = registry.resource_slots.find(row => row.id === trace.parameters.slot_id)
  let h, s, primary, result
  try {
    h = await createStoreHarness(fixture)
    const newBinding = () => ({ current: h.api.shallowRef({
      phase: fixture.creation_setup.initial_phase,
      view: structuredClone(fixture.chart), element: structuredClone(fixture.creation_setup.element)
    }) })
    s = await createRendererHarness({ storeHarness: h, fixture, binding: newBinding(), options: {
      mountProps: { showPosition: fixture.creation_setup.showPosition },
      instrument: [{ id: slot.id, path: slot.source.path, anchor: slot.source.anchor, throws: 1 }]
    } })
    const original = await s.prepare({ kind: 'local' })
    assert.equal(original.ok, true)
    s.binding.current.value = { ...s.binding.current.value, phase: fixture.creation_setup.adopt_phase }
    await drain(h.api)
    const oldTimer = s.snapshot().carouselTimer
    assert.equal(oldTimer?._idleTimeout, 5000)
    const escaped = []
    const dispose = () => {
      try { original.handle.dispose() }
      catch (error) { if (error !== s.sentinel) throw error; escaped.push('handle') }
    }
    const unmount = () => {
      try { s.unmount() }
      catch (error) { if (error !== s.sentinel) throw error; escaped.push('unmount') }
    }
    s.armInjection()
    if (trace.parameters.order === 'unmount-then-handle') { unmount(); dispose() }
    else { dispose(); unmount() }
    await drain(h.api)
    assert.equal(oldTimer._destroyed, true)
    const nextBinding = newBinding()
    const next = s.mount({ binding: nextBinding, key: 'candidate-1' })
    const nextPrepared = await next.prepare({ kind: 'local' })
    assert.equal(nextPrepared.ok, true)
    nextBinding.current.value = { ...nextBinding.current.value, phase: fixture.creation_setup.adopt_phase }
    await drain(h.api)
    const nextTimer = next.snapshot().carouselTimer
    assert.ok(nextTimer)
    assert.notEqual(nextTimer, oldTimer)
    assert.equal(nextTimer._idleTimeout, 5000)
    assert.equal(nextTimer._destroyed, false)
    assert.equal(next.snapshot().pictureAlive, true)
    const beforeEffects = JSON.stringify(s.effects)
    const beforeRequests = h.port.requests.length
    const beforeHits = s.injection.hit_count
    dispose(); unmount()
    await drain(h.api)
    const nextAfter = next.snapshot()
    const actual = {
      old_timer_stopped: oldTimer._destroyed,
      distinct_new_timer_created: nextTimer !== oldTimer,
      next_picture_alive_after_old_repeat: nextAfter.pictureAlive,
      next_timer_identity_preserved: nextAfter.carouselTimer === nextTimer,
      next_timer_running_after_old_repeat: !nextTimer._destroyed,
      next_interval_ms: nextTimer._idleTimeout,
      no_late_query: h.port.requests.length === beforeRequests && s.effects.filter(effect => effect[0] === 'query').length === 0,
      effects_unchanged_after_old_repeat: JSON.stringify(s.effects) === beforeEffects,
      no_additional_old_cleanup_api_attempt: s.injection.hit_count === beforeHits
    }
    assert.equal(actual.next_picture_alive_after_old_repeat, true)
    assert.equal(actual.next_timer_identity_preserved, true)
    assert.equal(actual.next_timer_running_after_old_repeat, true)
    assert.equal(actual.no_late_query, true)
    assert.equal(actual.effects_unchanged_after_old_repeat, true)
    assert.equal(actual.no_additional_old_cleanup_api_attempt, true)
    result = {
      trace_id: trace.id, fixture_id: trace.fixture_id, fixture_sha256: trace.fixture_sha256,
      execution_verdict: 'ok', observed_predicate: 'no_new_generation_mutation', actual,
      injected_old_generation_records: s.injection.records.map(record => ({ ...record })),
      escaped, prepare_inputs: s.observations.prepare_inputs,
      bundle_identity: s.observations.bundle_identity, source_refs: [...h.source_refs, ...s.source_refs]
    }
    nextPrepared.handle.dispose()
    next.unmount()
    await drain(h.api)
    result.actual.next_timer_stopped_by_own_cleanup = nextTimer._destroyed
    assert.equal(nextTimer._destroyed, true)
    assert.equal(canonicalSha(fixture), trace.fixture_sha256)
  } catch (error) { primary = error; result = { trace_id: trace.id, execution_verdict: 'error', error: error.stack } }
  finally {
    s?.disarmInjection()
    if (h) {
      try { result.cleanup = await h.cleanup(primary) }
      catch (error) { primary = error; result.cleanup = error.qualityReport; result.error = error.stack }
    }
  }
  observations.push(result)
  if (primary) throw primary
}
const afterSources = await readSources()
assert.deepEqual(afterSources, beforeSources, 'SUPPLEMENT_SOURCE_DRIFT')
await writeFile(new URL('./picture-next-generation-probe-r001.json', import.meta.url), JSON.stringify({
  schema_version: 's049_picture_next_generation_observation_v1', registry_sha256: registry.materialized_registry_sha256,
  fixtures_sha256: registry.materialized_fixtures_sha256, beforeSources, afterSources, source_stable: true,
  claim_ceiling: '冻结源码与相同F5输入的补充实际下一代状态观察，正式733行仍保留原比较边界。', observations
}, null, 2) + '\n')
console.log(JSON.stringify(observations.map(({ trace_id, execution_verdict, actual }) => ({ trace_id, execution_verdict, actual }))))
