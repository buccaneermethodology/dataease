import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createStoreHarness, drain } from './harness.mjs'
import {
  evaluatePredicates,
  observedFingerprint,
  vendorCleanupObservation
} from './observation-evidence.mjs'
import { generationState, compareGeneration } from './resource-traces.mjs'
import { createRendererHarness, sleep } from './resource-harness.mjs'
import { loadRegistry, root, sha, canonicalSha } from './registry.mjs'

const sourcePath = 'core/core-frontend/src/views/chart/components/'
function localPlan(fixture, scenario) {
  if (!scenario.includes('local-before-invoke')) return []
  let source, anchor, roles
  if (fixture === 'line') {
    source = sourcePath + 'views/components/g2-render-attempt.ts'
    anchor = 'ownedInstance.destroy()'
    roles = ['g2:sdk']
  } else if (fixture === 'bar') {
    source = sourcePath + 'views/components/ChartComponentG2Plot.vue'
    anchor = 'chart.destroy()'
    roles = ['chart:sdk']
  } else {
    source = sourcePath + 'js/panel/charts/map/filter-paste-ready.ts'
    anchor = 'invocation.enterVendor()'
    roles = ['map:resource:']
  }
  const plans = [
    {
      id: 'c2-local-before-invoke',
      path: source,
      anchor,
      producer_roles: roles,
      beforeVendorEntry: true,
      throws: scenario.startsWith('persistent') ? 'always' : 1
    }
  ]
  if (!['line', 'bar'].includes(fixture))
    plans.push({
      id: 'c2-local-before-invoke',
      path: sourcePath + 'views/components/ChartComponentG2Plot.vue',
      anchor: 'destroy.call(instance)',
      producer_roles: ['chart:map-refresh:'],
      producer_role_suffix: ':sdk',
      requireUniqueCallback: true,
      requireExactAnchor: true,
      beforeVendorEntry: true,
      throws: scenario.startsWith('persistent') ? 'always' : 1
    })
  return plans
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
    const wrapperEntries =
      current !== currentPrimary ? s.instrument(current, 'current-wrapper-entry') : null
    const entries = s.instrument(
      currentPrimary,
      'current-sdk-entry',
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
    const successorBefore = generationState(successor, successorPrepared)
    handle()
    unmount()
    await drain(h.api)
    const samples = [...s.sdkSamples, ...s.wrapperSamples]
    const reports = [...s.scopeResults]
    const sdkBindings = s.sdkCleanupObservations([current, currentPrimary])
    const errorReadbacks = s.cleanupErrorObservations()
    const reportObservation = vendorCleanupObservation(
      [...reports, ...s.cleanupReports],
      initial.activeG2Scope
        ? ['g2:sdk']
        : historical.owner
        ? ['chart:sdk']
        : ['map:resource:', 'chart:map-refresh:', 'chart:sdk'],
      { target_bindings: sdkBindings }
    )
    const cleanupReport = reportObservation.item
    const beforeEffectExhausted =
      cleanupReport?.completion === 'exhausted' &&
      cleanupReport.callEntered === false &&
      cleanupReport.attempts === 2 &&
      s.injection.records.length === 2 &&
      s.injection.records.every(
        record =>
          record.original_api_invoked === false &&
          record.error === 'RESOURCE_BEFORE_EFFECT_SENTINEL' &&
          record.cleanup_scope_identity === reportObservation.scope_identity &&
          record.cleanup_item_id === cleanupReport.id
      )
    const completion = beforeEffectExhausted ? 'exhausted_before_effect' : cleanupReport?.completion
    const successorObservation = compareGeneration(
      successorBefore,
      generationState(successor, successorPrepared),
      fixture
    )
    const actual = {
      canonical_unchanged:
        JSON.stringify({ view: s.view, element: s.binding.current.value.element }) === before,
      ...(typeof successorObservation.unchanged === 'boolean'
        ? { new_generation_safe: successorObservation.unchanged }
        : {}),
      ...(samples.length
        ? {
            active_reference_null_before_destroy: samples.every(
              item => item.current === null && item.activeScope === null
            )
          }
        : s.injection.records.length &&
          s.injection.records.every(
            item => item.owner_myChart_null !== null && item.owner_active_scope_null !== null
          )
        ? {
            active_reference_null_before_destroy: s.injection.records.every(
              item => item.owner_myChart_null && item.owner_active_scope_null
            )
          }
        : {}),
      query_store_writes: s.effects.filter(item => /^setView|^setPureCanvas|^query/.test(item[0]))
        .length,
      primary_sdk_counts: historical.refresh
        ? [oldPrimary.destroyCount, currentPrimary.destroyCount]
        : [oldPrimary.destroyCount],
      destroy_success_repeat_count: currentPrimary.destroyCount - bodyAfter,
      local_release_attempt_count: s.injection.planned.length
        ? s.injection.records.length
        : entries(),
      current_destroy_entry_count: entries(),
      sdk_body_count: currentPrimary.destroyCount - sdkBefore,
      ...(cleanupReport ? { completion } : {}),
      ...(typeof reportObservation.other_items_attempted === 'boolean'
        ? { all_other_cleanup_attempted: reportObservation.other_items_attempted }
        : {}),
      production_cleanup_report: reportObservation,
      ...(s.scopeResults.length || errorReadbacks.length
        ? {
            first_sentinel_identity_in_report:
              s.scopeResults.some(report => Array.isArray(report) && report.includes(s.sentinel)) ||
              errorReadbacks.some(readback => readback.errors.includes(s.sentinel))
          }
        : {}),
      unmount_escape: escaped.some(item => item.phase === 'unmount')
    }
    if (s.injection.planned.length && !s.injection.hit_count)
      throw Error('RESOURCE_INJECTION_NOT_HIT:' + trace.id)
    const evaluated = evaluatePredicates(trace.expected, actual, {
      ...(!Object.hasOwn(actual, 'all_other_cleanup_attempted')
        ? {
            all_other_cleanup_attempted: {
              kind: 'production_structure_absent',
              reason:
                reportObservation.unavailable || '完整cleanup item报告尚未与当前实例ledger唯一核对',
              future_entry: '真实cleanup items与原登记资源的实际释放尝试对账'
            }
          }
        : {}),
      ...(!s.scopeResults.length && !errorReadbacks.length
        ? {
            first_sentinel_identity_in_report: {
              kind: 'production_structure_absent',
              reason: '当前真实scope没有返回可核对首个错误身份的报告',
              future_entry: '实际scope清理报告及首个错误的对象身份'
            }
          }
        : {}),
      ...(!cleanupReport
        ? {
            completion: {
              kind: 'production_structure_absent',
              reason: '真实dispose/scope尚无具名completion报告',
              future_entry: '真实dispose返回或同scope内部CleanupReport'
            }
          }
        : {})
    })
    result = {
      ...evaluated,
      observations: {
        ...actual,
        successor: successorObservation,
        entry_after_first_pair: entryAfter,
        wrapper_entry_count: wrapperEntries?.() ?? null,
        primary_sdk_entry_count: entries(),
        sdk_scope_bindings: sdkBindings,
        raw_production_completion: cleanupReport?.completion ?? null,
        historical_completion_projection: beforeEffectExhausted
          ? {
              raw: cleanupReport.completion,
              historical: completion,
              callEntered: cleanupReport.callEntered,
              attempts: cleanupReport.attempts,
              evidence: '同scope/item两次明确原表达式前故障，SDK未进入'
            }
          : null,
        scope_error_readbacks: errorReadbacks.map(readback => ({
          scope_identity: readback.scope_identity,
          api: readback.api,
          sentinel_identity_preserved: readback.errors.includes(s.sentinel),
          errors: readback.errors.map(error => ({ name: error?.name, message: error?.message })),
          report: readback.report
        })),
        resource_identity_ledger: s.resourceLedger.capture(),
        escaped,
        scope_report_count: reports.length,
        owner: initial.activeG2Scope ? 'active_scope' : 'legacy_no_active_scope',
        hydration: s.observations.hydration,
        prepare_inputs: s.observations.prepare_inputs,
        bundle_identity: s.observations.bundle_identity
      },
      violations: evaluated.violations,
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
        behavior_verdict: result.violations.length
          ? 'fail'
          : result.observation_gaps?.length
          ? 'not_observed'
          : 'pass',
        expected_fingerprint: trace.failure_fingerprint,
        actual_fingerprint: observedFingerprint(trace, result.violations)?.value ?? null,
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
    result => result.execution_verdict === 'error' || result.behavior_verdict !== 'pass'
  )
    ? 1
    : 0
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url))
  await main()
