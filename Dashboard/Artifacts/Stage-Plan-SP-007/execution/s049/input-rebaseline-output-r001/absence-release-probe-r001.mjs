import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath, pathToFileURL } from 'node:url'
import path from 'node:path'

const root = fileURLToPath(new URL('../../../../../../', import.meta.url))
const base = path.join(root, 'core/core-frontend/tests/quality/s049-paste-reliability')
const { loadRegistry, sha } = await import(pathToFileURL(path.join(base, 'registry.mjs')))
const { createStoreHarness, drain } = await import(pathToFileURL(path.join(base, 'harness.mjs')))
const { createRendererHarness, sleep } = await import(pathToFileURL(path.join(base, 'resource-harness.mjs')))
const registry = await loadRegistry()
const paths = ['harness.mjs', 'resource-harness.mjs'].map(name => path.join(base, name)).concat([
  path.join(root, 'core/core-frontend/src/views/chart/components/js/G2TooltipCarousel.ts'),
  path.join(root, 'core/core-frontend/src/views/chart/components/views/components/ChartComponentG2Plot.vue')
])
const readSources = async () => Promise.all(paths.map(async source => ({ path: path.relative(root, source), sha256: sha(await readFile(source)) })))
const beforeSources = await readSources()
const observations = []
for (const order of ['handle-then-unmount', 'unmount-then-handle']) {
  const trace = registry.traces.find(row => row.parameters.slot_id === 'g2-owned/carousel-background-node' && row.parameters.order === order)
  const fixture = registry.materialized_fixtures[trace.fixture_id]
  let h, s, primary, observation
  try {
    h = await createStoreHarness(fixture)
    const source = 'core/core-frontend/src/views/chart/components/js/G2TooltipCarousel.ts'
    s = await createRendererHarness({ storeHarness: h, fixture, options: {
      keepCarouselTimers: true,
      instrument: [
        { id: 'observe-background-remove', path: source, anchor: 'this.carouselBackground?.remove()', throws: 0 },
        { id: 'observe-selection-cancel', path: source, anchor: 'cancelAnimationFrame(id)', throws: 0 }
      ]
    } })
    const prepared = await s.prepare()
    assert.equal(prepared.ok, true)
    s.binding.current.value = { ...s.binding.current.value, phase: 'active' }
    await s.proxy.renderChart(s.response)
    await s.snapshot().g2RenderQueue
    s.carouselControls.visible()
    s.startCarousel()
    for (let index = 0; index < 400; index++) {
      const state = s.carouselControls.state()
      assert.ok(state && !state.background_present && state.selection_frames === 0)
      await sleep(1)
    }
    assert.ok(s.snapshot().activeG2Scope)
    assert.ok(s.injection.sites.some(site => site.id === 'observe-background-remove'))
    assert.ok(s.injection.sites.some(site => site.id === 'observe-selection-cancel'))
    s.armInjection()
    if (order === 'handle-then-unmount') { prepared.handle.dispose(); s.unmount() }
    else { s.unmount(); prepared.handle.dispose() }
    await drain(h.api)
    const actualCalls = s.injection.records.filter(record => record.resource_present)
    assert.equal(actualCalls.length, 0, 'ABSENT_RESOURCE_RELEASE_API_CALLED')
    observation = {
      order, background_created: false, selection_raf_created: false,
      actual_release_api_calls: actualCalls.length,
      optional_guard_evaluation_records: s.injection.records,
      instrumented_sites: s.injection.sites,
      exception_injected: false, observation_only: true,
      bundle_identity: s.observations.bundle_identity, source_refs: [...h.source_refs, ...s.source_refs]
    }
  } catch (error) { primary = error; observation = { order, error: error.stack } }
  finally {
    if (h) {
      try { observation.cleanup = await h.cleanup(primary) }
      catch (error) { observation.cleanup = error.qualityReport; primary = error }
    }
  }
  observations.push(observation)
  if (primary) throw primary
}
const afterSources = await readSources()
assert.deepEqual(beforeSources, afterSources, 'PROBE_SOURCE_DRIFT')
await writeFile(new URL('./absence-release-probe-r001.json', import.meta.url), JSON.stringify({
  schema_version: 's049_conditional_absence_release_observation_v1', beforeSources, afterSources,
  source_stable: true, observations,
  distinction: 'optional guard求值和真正资源API调用分别记录，未创建背景的optional remove求值不记释放调用。',
  sdk_dom_boundary: '真实SFC/轮播函数和Vue/Pinia/Store同bundle，DOM及SDK为seam。'
}, null, 2) + '\n')
console.log(JSON.stringify(observations.map(({ order, actual_release_api_calls }) => ({ order, actual_release_api_calls }))))
