import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createStoreHarness, drain } from './harness.mjs'
import { createRendererHarness, sleep } from './resource-harness.mjs'
import { loadRegistry, root, sha, canonicalSha } from './registry.mjs'

const same = (left, right) => JSON.stringify(left) === JSON.stringify(right)
const compare = (expected, actual) =>
  Object.entries(expected)
    .filter(([key, value]) => !same(value, actual[key]))
    .map(([predicate, expected]) => ({ predicate, expected, actual: actual[predicate] ?? null }))
const sourcePath = 'core/core-frontend/src/views/chart/components/'
function localPlan(fixture, scenario) {
  if (!scenario.includes('local-before-invoke')) return []
  let source, anchor
  if (fixture === 'line') {
    source = sourcePath + 'views/components/g2-render-attempt.ts'
    anchor = 'ownedInstance.destroy()'
  } else if (fixture === 'bar') {
    source = sourcePath + 'views/components/ChartComponentG2Plot.vue'
    anchor = 'chart?.destroy()'
  } else {
    source = sourcePath + 'views/components/ChartComponentG2Plot.vue'
    anchor = 'chart?.destroy()'
  }
  return [
    {
      id: 'c2-local-before-invoke',
      path: source,
      anchor,
      throws: scenario.startsWith('persistent') ? 'always' : 1
    }
  ]
}

async function executeTrace(trace, registry) {
  const mapping = registry.c2_case_evolution.find(
    item => item.historical_case_id === trace.parameters.historical_case_id
  )
  assert.ok(mapping?.current_trace_ids.includes(trace.id), 'C2_MAPPING_TRACE_ID')
  const bytes = await readFile(path.join(root, mapping.historical_contract.path))
  assert.equal(sha(bytes), mapping.historical_contract.sha256, 'HISTORICAL_ORIGINAL_DRIFT')
  const contract = JSON.parse(bytes)
  const historical = [...contract.cases, ...contract.additional_control_cases].find(
    item => item.case_id === mapping.historical_case_id
  )
  assert.equal(canonicalSha(historical), mapping.historical_case_sha256, 'HISTORICAL_CASE_DRIFT')
  const fixture = registry.materialized_fixtures[trace.fixture_id]
  assert.equal(canonicalSha(fixture), trace.fixture_sha256, 'FIXTURE_DRIFT')
  let h, s, primaryError, result
  try {
    h = await createStoreHarness(fixture)
    const scenario = trace.parameters.scenario
    s = await createRendererHarness({
      storeHarness: h,
      fixture,
      options: {
        historicalFixture: mapping.fixture,
        realScene: true,
        instrument: localPlan(mapping.fixture, scenario)
      }
    })
    const before = JSON.stringify({ view: s.view, element: s.binding.current.value.element })
    const prepared = await s.prepare()
    assert.equal(
      prepared.ok,
      true,
      'HARNESS_PREPARE_NOT_READY:' + prepared.reason + ':' + s.error()?.message
    )
    s.binding.current.value = { ...s.binding.current.value, phase: 'active' }
    await drain(h.api)
    await s.snapshot().g2RenderQueue
    const initial = s.snapshot()
    assert.ok(initial.myChart, 'HARNESS_CURRENT_NOT_REACHED')
    if (historical.owner)
      assert.equal(!!initial.activeG2Scope, historical.owner === 'active_scope', 'ACTUAL_OWNER')
    const old = initial.myChart
    const isPrimary = object =>
      historical.owner ||
      ['map-polygon', 'map-point', 'bubble-map-polygon', 'bubble-map-point'].includes(
        mapping.fixture
      )
        ? object
        : object.getScene()
    const oldPrimary = isPrimary(old)
    if (historical.refresh) {
      await s.proxy.renderChart(s.response)
      await sleep(20)
      await s.snapshot().g2RenderQueue
      assert.ok(s.snapshot().myChart && s.snapshot().myChart !== old, 'HARNESS_REFRESH_CURRENT')
    }
    const current = s.snapshot().myChart
    const currentPrimary = isPrimary(current)
    const sdkBefore = currentPrimary.destroyCount
    const entries = s.instrument(
      current,
      'current-entry',
      scenario === 'historical-opaque-destroy-entry'
    )
    const active = s.snapshot().activeG2Scope
    if (active) s.observeScope(active)
    s.setSampling()
    s.armInjection()
    const escaped = []
    const handle = () => {
      try {
        return prepared.handle.dispose()
      } catch (error) {
        escaped.push({ phase: 'handle', sentinel: error === s.sentinel })
        if (error !== s.sentinel) throw error
      }
    }
    const unmount = () => {
      try {
        s.unmount()
      } catch (error) {
        escaped.push({ phase: 'unmount', sentinel: error === s.sentinel })
        if (error !== s.sentinel) throw error
      }
    }
    if (mapping.order === 'unmount_then_handle_dispose') {
      unmount()
      handle()
    } else {
      handle()
      unmount()
    }
    await drain(h.api)
    const bodyAfter = currentPrimary.destroyCount
    const entryAfter = entries()
    const otherCleanupComplete =
      s.localResources.observers.every(observer => observer.disconnectCount > 0) &&
      s.localResources.timers.size === 0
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
    const successorPrepared = await successor.prepare()
    assert.equal(successorPrepared.ok, true, 'SUCCESSOR_PREPARE_NOT_READY')
    const successorInstance = successor.snapshot().myChart
    const successorPrimary = isPrimary(successorInstance)
    const successorBefore = successorPrimary.destroyCount
    handle()
    unmount()
    await drain(h.api)
    const samples = [...s.sdkSamples, ...s.wrapperSamples]
    const reports = [...s.scopeResults]
    const cleanupReport = reports.find(
      value =>
        value &&
        typeof value === 'object' &&
        !Array.isArray(value) &&
        Object.hasOwn(value, 'completion')
    )
    const actual = {
      canonical_unchanged:
        JSON.stringify({ view: s.view, element: s.binding.current.value.element }) === before,
      new_generation_safe:
        successor.snapshot().myChart === successorInstance &&
        successorPrimary.destroyCount === successorBefore,
      active_reference_null_before_destroy: samples.every(
        item => item.current === null && item.activeScope === null
      ),
      query_store_writes: s.effects.filter(item => /^setView|^setPureCanvas|^query/.test(item[0]))
        .length,
      all_other_cleanup_attempted: otherCleanupComplete,
      primary_sdk_counts: historical.refresh
        ? [oldPrimary.destroyCount, currentPrimary.destroyCount]
        : [oldPrimary.destroyCount],
      destroy_success_repeat_count: currentPrimary.destroyCount - bodyAfter,
      local_release_attempt_count: s.injection.planned.length
        ? s.injection.records.length
        : entries(),
      current_destroy_entry_count: entries(),
      sdk_body_count: currentPrimary.destroyCount - sdkBefore,
      completion: cleanupReport?.completion ?? null,
      first_sentinel_identity_in_report: s.scopeResults.some(
        report => Array.isArray(report) && report.includes(s.sentinel)
      ),
      unmount_escape: escaped.some(item => item.phase === 'unmount')
    }
    if (s.injection.planned.length && !s.injection.hit_count)
      throw Error('RESOURCE_INJECTION_NOT_HIT:' + trace.id)
    result = {
      observations: {
        ...actual,
        entry_after_first_pair: entryAfter,
        escaped,
        scope_report_count: reports.length,
        owner: initial.activeG2Scope ? 'active_scope' : 'legacy_no_active_scope',
        hydration: s.observations.hydration,
        prepare_inputs: s.observations.prepare_inputs,
        bundle_identity: s.observations.bundle_identity
      },
      violations: compare(trace.expected, actual),
      injection: {
        planned: s.injection.planned,
        hit_count:
          scenario === 'historical-opaque-destroy-entry' ? entries() : s.injection.hit_count,
        sites: s.injection.sites
      },
      source_refs: [
        {
          path: mapping.historical_contract.path,
          sha256: sha(bytes),
          anchor: mapping.historical_case_id
        },
        ...h.source_refs,
        ...s.source_refs
      ]
    }
    assert.equal(canonicalSha(fixture), trace.fixture_sha256, 'FIXTURE_MUTATED')
  } catch (error) {
    primaryError = error
  } finally {
    s?.disarmInjection()
    if (h) {
      try {
        const cleanup = await h.cleanup(primaryError)
        if (result) result.cleanup = cleanup
      } catch (error) {
        primaryError = error
      }
    }
  }
  if (primaryError) throw primaryError
  return result
}

export async function runC2Trace(mapping, registry) {
  if (mapping.id && mapping.parameters) return executeTrace(mapping, registry)
  const selected = registry.traces.filter(trace => mapping.current_trace_ids.includes(trace.id))
  assert.equal(selected.length, mapping.current_trace_ids.length, 'C2_MAPPING_DENOMINATOR')
  const results = []
  for (const trace of selected) results.push(await executeTrace(trace, registry))
  return results
}

async function main() {
  const args = process.argv.slice(2)
  const value = name => {
    const at = args.indexOf(name)
    return at < 0 ? undefined : args[at + 1]
  }
  const seen = new Set()
  for (let index = 0; index < args.length; index += 2) {
    assert.ok(
      ['--case', '--scenario'].includes(args[index]) &&
        args[index + 1] &&
        !args[index + 1].startsWith('--'),
      'UNKNOWN_C2_ARGUMENT'
    )
    assert.ok(!seen.has(args[index]), 'DUPLICATE_C2_ARGUMENT')
    seen.add(args[index])
  }
  const registry = await loadRegistry()
  const runId = process.env.QUALITY_S049_RUN_ID || randomUUID()
  const runnerSha = sha(await readFile(fileURLToPath(import.meta.url)))
  const selected = registry.traces.filter(
    trace =>
      trace.case_id === 'S049-REGRESSION-RESOURCE-HISTORY' &&
      trace.parameters.historical_case_id &&
      (!value('--case') || trace.parameters.historical_case_id === value('--case')) &&
      (!value('--scenario') || trace.parameters.scenario === value('--scenario'))
  )
  assert.ok(selected.length, 'UNKNOWN_C2_CASE_OR_SCENARIO')
  const results = []
  for (const trace of selected) {
    try {
      const result = await runC2Trace(trace, registry)
      results.push({
        id: trace.id,
        trace_id: trace.id,
        fixture_id: trace.fixture_id,
        fixture_sha256: trace.fixture_sha256,
        contract_verdict: 'valid',
        execution_verdict: 'ok',
        behavior_verdict: result.violations.length ? 'fail' : 'pass',
        failure_fingerprint: result.violations.length ? trace.failure_fingerprint : null,
        ...result
      })
    } catch (error) {
      results.push({
        id: trace.id,
        trace_id: trace.id,
        fixture_id: trace.fixture_id,
        fixture_sha256: trace.fixture_sha256,
        contract_verdict: 'valid',
        execution_verdict: 'error',
        behavior_verdict: 'not_observed',
        error: error.stack,
        cleanup: error.qualityReport || null
      })
    }
  }
  console.log(
    JSON.stringify({
      schema_version: 's049_c2_current_results_v1',
      run_id: runId,
      frozen_registry_sha256: registry.materialized_registry_sha256,
      fixtures_sha256: registry.materialized_fixtures_sha256,
      runner_sha256: runnerSha,
      mapping_count: new Set(selected.map(trace => trace.parameters.historical_case_id)).size,
      trace_count: results.length,
      results
    })
  )
  process.exitCode = results.some(
    result => result.execution_verdict === 'error' || result.behavior_verdict === 'fail'
  )
    ? 1
    : 0
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url))
  await main()
