import assert from 'node:assert/strict'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
const source = relative => import(pathToFileURL(path.resolve('tests/quality/s049-paste-reliability/' + relative)))
const { loadRegistry } = await source('registry.mjs')
const { createStoreHarness, drain } = await source('harness.mjs')
const { createRendererHarness, sleep } = await source('resource-harness.mjs')
const registry = await loadRegistry()
const rows = []
for (const selector of ['map-flow', 'map-heat', 'map-symbolic', 'map-polygon', 'bubble-map-polygon', 'map-point', 'bubble-map-point', 'bar', 'line']) {
  const mapping = registry.c2_case_evolution.find(mapping => mapping.fixture === selector && mapping.current_trace_ids.some(id => id.endsWith('/normal')))
  const trace = registry.traces.find(trace => trace.id === mapping.current_trace_ids.find(id => id.endsWith('/normal')))
  const fixture = registry.materialized_fixtures[trace.fixture_id]
  const h = await createStoreHarness(fixture)
  let s, primary
  try {
    s = await createRendererHarness({ storeHarness: h, fixture, options: { historicalFixture: mapping.fixture, realScene: true } })
    const ready = await s.prepare()
    assert.equal(ready.ok, true)
    s.binding.current.value = { ...s.binding.current.value, phase: 'active' }
    await drain(h.api)
    await s.snapshot().g2RenderQueue
    const initial = s.snapshot()
    const old = initial.myChart
    const primaryOf = object => ['map-flow', 'map-heat', 'map-symbolic'].includes(selector) ? object.getScene() : object
    const oldPrimary = primaryOf(old)
    await s.proxy.renderChart(s.response)
    await sleep(20)
    await s.snapshot().g2RenderQueue
    const refreshed = s.snapshot()
    const current = refreshed.myChart
    assert.ok(current && current !== old)
    const currentPrimary = primaryOf(current)
    const beforeRetirement = { old_destroy_count: oldPrimary.destroyCount, current_destroy_count: currentPrimary.destroyCount,
      current_destroyed: currentPrimary.destroyed, same_prepared_cleanup: refreshed.preparedComponentCleanup === initial.preparedComponentCleanup,
      same_map_bridge: initial.mapPasteReady ? refreshed.mapPasteReady === initial.mapPasteReady : null,
      bridge_owner_initial_present: !!initial.mapPasteInstance,
      initial_chart_is_bridge_owner: initial.mapPasteInstance ? old === initial.mapPasteInstance : null,
      current_chart_is_initial_bridge_owner: initial.mapPasteInstance ? current === initial.mapPasteInstance : null,
      bridge_owner_reference_same_after_refresh: initial.mapPasteInstance ? refreshed.mapPasteInstance === initial.mapPasteInstance : null }
    ready.handle.dispose()
    s.unmount()
    await drain(h.api)
    const final = s.snapshot()
    rows.push({ original_trace_id: trace.id, fixture_sha256: trace.fixture_sha256, selector,
      before_retirement: beforeRetirement,
      after_retirement: { old_destroy_count: oldPrimary.destroyCount, current_destroy_count: currentPrimary.destroyCount,
        current_destroyed: currentPrimary.destroyed, my_chart_is_current: final.myChart === current,
        current_active_in_ledger: s.resourceLedger.capture().filter(item => item.kind === 'sdk-instance' && item.active).length },
      cleanup_reports: s.cleanupReports, cleanup_scope_observations: s.cleanupScopeStates(), source_refs: [...h.source_refs, ...s.source_refs] })
  } catch (error) { primary = error } finally { await h.cleanup(primary) }
  if (primary) throw primary
}
process.stdout.write(JSON.stringify({ schema_version: 's049_c2_refresh_resource_diagnosis_v1', original_case_denominator_contribution: 0,
  scope: '复用原C2 normal真实prepare、active、renderChart、handle dispose与unmount顺序，按当前SDK对象单列实际次数', rows }, null, 2) + '\n')
