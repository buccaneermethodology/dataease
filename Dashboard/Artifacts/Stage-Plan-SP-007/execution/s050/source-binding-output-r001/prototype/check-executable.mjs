import assert from 'node:assert/strict'
import { resolveS048SourceBinding } from 'file:///Users/xiaomei/Documents/projects/dataease/Dashboard/Artifacts/Stage-Plan-SP-007/execution/s050/source-binding-output-r001/prototype/s048-source-binding.mjs'
import { isDirectExecution } from 'file:///Users/xiaomei/Documents/projects/dataease/core/core-frontend/tests/quality/run.mjs'
import { randomUUID } from 'node:crypto'
import {
  observedFingerprint,
  completeRecordedPredicates,
  applyPredicateApplicability,
  collectPolicyCoverage,
  recordPredicateCheck
} from 'file:///Users/xiaomei/Documents/projects/dataease/core/core-frontend/tests/quality/s049-paste-reliability/observation-evidence.mjs'
import { readFile, mkdir, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { spawnSync } from 'node:child_process'
import path from 'node:path'
import {
  loadRegistry,
  selectTraces,
  frontend,
  root,
  authority,
  sha,
  canonicalSha,
  frozen
} from 'file:///Users/xiaomei/Documents/projects/dataease/core/core-frontend/tests/quality/s049-paste-reliability/registry.mjs'

export function parseOptions(argv) {
  const result = {}
  const keys = { '--case': 'caseId', '--trace': 'traceId', '--output': 'output' }
  for (let index = 0; index < argv.length; index++) {
    const key = keys[argv[index]]
    assert.ok(
      key && argv[index + 1] && !argv[index + 1].startsWith('--'),
      'UNKNOWN_OR_MISSING_OPTION'
    )
    assert.ok(!Object.hasOwn(result, key), 'DUPLICATE_OPTION')
    result[key] = argv[++index]
  }
  return result
}
const checkChild = async (trace, registry) => {
  let s048SourceBinding
  const [command, ...args] = trace.child_argv
  const child = spawnSync(command === 'node' ? process.execPath : command, args, {
    cwd: frontend,
    encoding: 'utf8',
    timeout: 180000,
    maxBuffer: 32 * 1024 * 1024
  })
  if (child.error || child.signal)
    throw Error('CHILD_EXECUTION:' + String(child.error?.message || child.signal))
  let childReport
  try {
    childReport = JSON.parse(child.stdout)
  } catch {
    for (const line of child.stdout.split('\n').reverse()) {
      try {
        childReport = JSON.parse(line)
        break
      } catch {}
    }
  }
  if (!childReport) throw Error('CHILD_REPORT_NOT_JSON:' + trace.id)
  const violations = []
  const observedChecks = {}
  const check = (predicate, actual, expected) =>
    recordPredicateCheck(observedChecks, violations, predicate, actual, expected)
  if (trace.case_id === 'S049-NEGATIVE-CONTROLS') {
    check('child_exit', child.status, trace.expected.child_exit)
    const row = childReport.results?.find(row => row.id === trace.expected.business_case)
    assert.ok(row, 'NEGATIVE_CHILD_CASE_NOT_EXECUTED')
    check('business_case', row.id, trace.expected.business_case)
    check('execution_ok', row.execution_ok, trace.expected.execution_ok)
    check('classification', row.evidence_classification, trace.expected.classification)
    check(
      'original_4_controls',
      child.status === 1 &&
        row.execution_ok === true &&
        row.evidence_classification === 'bounded_negative_control_assertion',
      true
    )
  } else {
    if (
      childReport.results?.some(
        row =>
          row.verdict === 'EXECUTION_ERROR' ||
          row.verdict === 'HARNESS_ERROR' ||
          row.execution_ok === null
      )
    )
      throw Error('REGRESSION_CHILD_EXECUTION_ERROR:' + trace.id)
    check('child_exit', child.status, 0)
    if (trace.case_id === 'S049-REGRESSION-RESOURCE-HISTORY') {
      if (trace.variant_id === 'owner40')
        check('original_40_7_9', childReport.case_results?.length, 40)
      if (trace.variant_id === 'shape7')
        check('original_40_7_9', childReport.identity?.api_shape_guard_self_test_count, 7)
      if (trace.variant_id === 'evolution9') {
        const extension = childReport.results?.find(row => row.id === 'S048-QUALITY-EXTENSION')
        const evolution = extension?.observations.subtraces.find(
          row => row.label === 'dependency-evolution-positive-and-negative'
        )
        const faults = [
          'missing-record',
          'dependency-byte',
          'wrong-old',
          'wrong-new',
          'wrong-scope-source',
          'wrong-original-bytes',
          'unknown-second-mapping',
          'scope-byte',
          'missing-source'
        ]
        check(
          'original_40_7_9',
          {
            faults: evolution?.trials.map(row => row.fault),
            rejected_with_expected_error: evolution?.trials.every(
              row => row.exit !== 0 && /EVOLUTION_|ENOENT/.test(row.stderr)
            ),
            normal_exit: evolution?.normal.exit,
            normal_case_count: evolution?.normal.case_count,
            normal_creation_regression_exit: evolution?.normal.creation_regression.status,
            historical_red_mapping_rejected: evolution?.historical_red_mapping_rejected
          },
          {
            faults,
            rejected_with_expected_error: true,
            normal_exit: 0,
            normal_case_count: 40,
            normal_creation_regression_exit: 0,
            historical_red_mapping_rejected: true
          }
        )
      }
    }
    if (trace.case_id === 'S049-REGRESSION-S048') {
      check('case_count', childReport.results?.length, 39)
      check('denominator', childReport.denominator, 39)
      s048SourceBinding = await resolveS048SourceBinding(root, registry.s048_regression)
      check('case_sha256', childReport.case_sha256, registry.s048_regression.case_sha256)
      const actualLabels = childReport.results.map(row => ({
        case_id: row.id,
        verdict: row.verdict,
        subtrace_count: row.observations.subtraces.length,
        labels: row.observations.subtraces.map(trace => trace.label)
      }))
      check(
        'original_184_subtrace_count',
        actualLabels.reduce((sum, row) => sum + row.subtrace_count, 0),
        184
      )
      check('original_case_subtrace_labels', actualLabels, registry.s048_regression.cases)
      check(
        'frozen_assets_modified',
        childReport.case_sha256 !== registry.s048_regression.case_sha256,
        false
      )

      check('failed', childReport.results?.filter(row => row.verdict !== 'GREEN').length, 0)
      const original = JSON.parse(
        await readFile(
          path.join(root, 'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s048/cases-r001.json'),
          'utf8'
        )
      )
      check(
        'case_ids',
        childReport.results.map(row => row.id),
        original.cases.map(row => row.id)
      )
    }
  }
  return {
    observations: {
      ...observedChecks,
      ...(s048SourceBinding ? { s048_source_binding: s048SourceBinding.identity } : {}),
      child_argv: trace.child_argv,
      exit: child.status,
      report: childReport,
      stdout_sha256: sha(child.stdout),
      stderr_sha256: sha(child.stderr)
    },
    violations,
    injection: { planned: null, hit_count: 0, sites: [] },
    cleanup: { child_exited: true },
    source_refs:
      trace.case_id === 'S049-REGRESSION-S048'
        ? s048SourceBinding.source_refs
        : []
  }
}

export function aggregateC2Rows(trace, registry, rows, context) {
  const expected = registry.traces.filter(row => row.parameters.historical_case_id)
  assert.deepEqual(
    rows.map(row => row.id),
    expected.map(row => row.id),
    'C2_SUMMARY_TRACE_IDENTITY'
  )
  assert.equal(new Set(rows.map(row => row.id)).size, expected.length, 'C2_SUMMARY_DUPLICATE_TRACE')
  for (let index = 0; index < rows.length; index++) {
    const row = rows[index],
      identity = expected[index]
    assert.equal(row.fixture_id, identity.fixture_id, 'C2_SUMMARY_FIXTURE_ID')
    assert.equal(row.fixture_sha256, identity.fixture_sha256, 'C2_SUMMARY_FIXTURE_SHA')
    assert.equal(row.run_id, context.runId, 'C2_SUMMARY_CROSS_RUN')
    assert.equal(
      row.test_source_fingerprint,
      context.testSourceFingerprint,
      'C2_SUMMARY_CROSS_SOURCE'
    )
    assert.equal(
      row.frozen_registry_sha256,
      registry.materialized_registry_sha256,
      'C2_SUMMARY_CROSS_REGISTRY'
    )
    assert.equal(
      row.fixtures_sha256,
      registry.materialized_fixtures_sha256,
      'C2_SUMMARY_CROSS_FIXTURE_REGISTRY'
    )
  }
  const sourceVersions = new Map()
  for (const ref of rows.flatMap(row => row.source_refs || [])) {
    if (!sourceVersions.has(ref.path)) sourceVersions.set(ref.path, new Set())
    sourceVersions.get(ref.path).add(ref.sha256)
  }
  assert.ok(
    [...sourceVersions.values()].every(versions => versions.size === 1),
    'C2_SUMMARY_SOURCE_DISAGREEMENT'
  )
  const executionErrors = rows.filter(row => row.execution_verdict !== 'ok')
  if (executionErrors.length)
    throw Error('C2_SUMMARY_EXECUTION_ERRORS:' + executionErrors.map(row => row.id).join(','))
  const violations = []
  const observations = {}
  const check = (predicate, actual, expected) =>
    recordPredicateCheck(observations, violations, predicate, actual, expected)
  const normalRows = rows.filter(
    row => registry.traces.find(value => value.id === row.id).parameters.scenario === 'normal'
  )
  observations.normal_sdk_success_counts = normalRows.map(row => ({
    id: row.id,
    counts: row.observations?.primary_sdk_counts,
    repeat_count: row.observations?.destroy_success_repeat_count
  }))
  if (
    normalRows.length &&
    observations.normal_sdk_success_counts.every(
      value =>
        Array.isArray(value.counts) &&
        value.counts.length > 0 &&
        typeof value.repeat_count === 'number'
    )
  )
    check(
      'normal_success_once',
      observations.normal_sdk_success_counts.every(
        value =>
          value.counts?.length > 0 &&
          value.counts.every(count => count === 1) &&
          value.repeat_count === 0
      ),
      true
    )
  check('case_evolution_count', registry.c2_case_evolution.length, 50)
  if (
    registry.c2_case_evolution.every(mapping =>
      rows.some(row => row.source_refs?.some(ref => ref.path === mapping.historical_contract.path))
    )
  )
    check(
      'historical_originals_preserved',
      registry.c2_case_evolution.every(mapping =>
        rows.some(row =>
          row.source_refs?.some(
            ref =>
              ref.path === mapping.historical_contract.path &&
              ref.sha256 === mapping.historical_contract.sha256
          )
        )
      ),
      true
    )
  const retryPredicates = rows.flatMap(row =>
    (row.predicate_results || [])
      .filter(item =>
        [
          'local_release_attempt_count',
          'current_destroy_entry_count',
          'sdk_body_count',
          'completion'
        ].includes(item.predicate)
      )
      .map(item => ({ trace_id: row.id, ...item }))
  )
  observations.current_retry_witnesses = retryPredicates
  if (retryPredicates.some(item => item.status === 'fail'))
    check('failure_retry_observed', false, true)
  else if (retryPredicates.length && retryPredicates.every(item => item.status === 'pass'))
    check('failure_retry_observed', true, true)
  const sentinelPredicates = rows.flatMap(row =>
    (row.predicate_results || []).filter(
      item => item.predicate === 'first_sentinel_identity_in_report'
    )
  )
  if (sentinelPredicates.some(item => item.status === 'fail'))
    check('sentinel_identity_in_report', false, true)
  else if (sentinelPredicates.length && sentinelPredicates.every(item => item.status === 'pass'))
    check('sentinel_identity_in_report', true, true)
  if (registry.c2_case_evolution.length !== 50)
    violations.push({
      predicate: 'case_evolution_count',
      expected: 50,
      actual: registry.c2_case_evolution.length
    })
  if (rows.some(row => row.behavior_verdict === 'fail'))
    violations.push({ predicate: 'current_c2_policy_all_traces', expected: true, actual: false })
  return {
    observations: {
      ...observations,
      mapping_count: registry.c2_case_evolution.length,
      trace_count: rows.length,
      passed: rows.filter(row => row.behavior_verdict === 'pass').length,
      failed: rows.filter(row => row.behavior_verdict === 'fail').length,
      not_observed: rows.filter(row => row.behavior_verdict === 'not_observed').length,
      execution_strategy: 'aggregate_same_run_trace_results',
      dependency_ids: rows.map(row => row.id),
      run_id: context.runId,
      test_source_fingerprint: context.testSourceFingerprint
    },
    violations,
    injection: { planned: null, hit_count: 0, sites: [] },
    cleanup: { aggregation_only: true },
    source_refs: [
      ...new Map(rows.flatMap(row => row.source_refs || []).map(ref => [ref.path, ref])).values()
    ]
  }
}

async function checkC2Summary(trace, registry, options) {
  if (options.c2Results) return aggregateC2Rows(trace, registry, options.c2Results, options.context)
  const filename = path.join(frontend, 'tests/quality/s049-paste-reliability/c2-current.mjs')
  const child = spawnSync(process.execPath, [filename], {
    cwd: frontend,
    env: { ...process.env, QUALITY_S049_RUN_ID: options.context.runId },
    encoding: 'utf8',
    timeout: 240000,
    maxBuffer: 64 * 1024 * 1024
  })
  if (child.error || child.signal)
    throw Error('C2_SUMMARY_CHILD_EXECUTION:' + String(child.error?.message || child.signal))
  const report = JSON.parse(child.stdout)
  assert.ok([0, 1].includes(child.status), 'C2_SUMMARY_UNEXPECTED_CHILD_EXIT')
  if (
    child.status !== 0 &&
    report.results.every(row => row.execution_verdict === 'ok' && row.behavior_verdict === 'pass')
  )
    throw Error('C2_SUMMARY_NONZERO_WITH_PASS_REPORT')
  assert.equal(report.run_id, options.context.runId, 'C2_SUMMARY_CHILD_RUN')
  assert.equal(
    report.frozen_registry_sha256,
    registry.materialized_registry_sha256,
    'C2_SUMMARY_CHILD_REGISTRY'
  )
  assert.equal(
    report.fixtures_sha256,
    registry.materialized_fixtures_sha256,
    'C2_SUMMARY_CHILD_FIXTURES'
  )
  assert.equal(report.runner_sha256, sha(await readFile(filename)), 'C2_SUMMARY_CHILD_SOURCE')
  const rows = report.results.map(row => ({
    ...row,
    id: row.id || row.trace_id,
    run_id: report.run_id,
    test_source_fingerprint: options.context.testSourceFingerprint,
    frozen_registry_sha256: report.frozen_registry_sha256,
    fixtures_sha256: report.fixtures_sha256
  }))
  const result = aggregateC2Rows(trace, registry, rows, options.context)
  result.observations.execution_strategy = 'standalone_current_c2_cli'
  result.observations.child_exit = child.status
  result.observations.stdout_sha256 = sha(child.stdout)
  result.observations.stderr_sha256 = sha(child.stderr)
  return result
}

export async function executeTrace(trace, fixture, registry, options = {}) {
  const row = {
    id: trace.id,
    case_id: trace.case_id,
    fixture_id: trace.fixture_id,
    fixture_sha256: trace.fixture_sha256,
    argv: trace.argv,
    cwd: trace.cwd,
    contract_verdict: 'valid',
    execution_verdict: 'not_run',
    behavior_verdict: 'not_observed',
    expected_fingerprint: trace.failure_fingerprint,
    run_id: options.context?.runId,
    test_source_fingerprint: options.context?.testSourceFingerprint,
    frozen_registry_sha256: registry.materialized_registry_sha256,
    fixtures_sha256: registry.materialized_fixtures_sha256
  }
  const started = Date.now()
  try {
    assert.equal(canonicalSha(fixture), trace.fixture_sha256, 'FIXTURE_DRIFT')
    let result
    if (trace.case_id.startsWith('S049-RESOURCE-') || trace.case_id === 'S049-U02') {
      const { runResourceTrace } = await import('file:///Users/xiaomei/Documents/projects/dataease/core/core-frontend/tests/quality/s049-paste-reliability/resource-traces.mjs')
      result = await runResourceTrace(trace, fixture, registry)
    } else if (trace.case_id === 'S049-PICTURE-FINISH') {
      const { runPictureFinishTrace } = await import('file:///Users/xiaomei/Documents/projects/dataease/core/core-frontend/tests/quality/s049-paste-reliability/resource-traces.mjs')
      result = await runPictureFinishTrace(trace, fixture, registry)
    } else if (trace.parameters.historical_case_id) {
      const { runC2Trace } = await import('file:///Users/xiaomei/Documents/projects/dataease/core/core-frontend/tests/quality/s049-paste-reliability/c2-current.mjs')
      result = await runC2Trace(trace, registry)
    } else if (['NOTIFY', 'IDENTITY', 'RECEIVER'].includes(trace.case_id.split('-')[1])) {
      const { runNotificationTrace } = await import('file:///Users/xiaomei/Documents/projects/dataease/core/core-frontend/tests/quality/s049-paste-reliability/notification-traces.mjs')
      result = await runNotificationTrace(trace, fixture, registry)
    } else if (trace.case_id === 'S049-HARNESS-RELIABILITY') {
      const { runHarnessTrace } = await import('file:///Users/xiaomei/Documents/projects/dataease/core/core-frontend/tests/quality/s049-paste-reliability/check-harness.mjs')
      result = await runHarnessTrace(trace, fixture, registry)
    } else if (trace.case_id === 'S049-TYPE-STAGES') {
      const { runTypeTrace } = await import('file:///Users/xiaomei/Documents/projects/dataease/core/core-frontend/tests/quality/s049-paste-reliability/types-check.mjs')
      result = await runTypeTrace(trace, fixture, registry)
    } else if (
      trace.case_id === 'S049-REGRESSION-RESOURCE-HISTORY' &&
      trace.variant_id === 'c2-current50'
    ) {
      result = await checkC2Summary(trace, registry, options)
    } else if (trace.child_argv) result = await checkChild(trace, registry)
    else if (
      trace.case_id === 'S049-RUNNER-VERSION' ||
      (trace.case_id === 'S049-NEGATIVE-CONTROLS' &&
        ['s048-omission', 's049-omission', 'unknown-schema', 'duplicate-path'].includes(
          trace.variant_id
        ))
    ) {
      const { runRunnerTrace } = await import('file:///Users/xiaomei/Documents/projects/dataease/core/core-frontend/tests/quality/check-runner.mjs')
      assert.equal(typeof runRunnerTrace, 'function', 'RUNNER_TRACE_EXPORT_MISSING')
      result = await runRunnerTrace(trace, fixture, registry)
    } else {
      const { runWrapperTrace } = await import('file:///Users/xiaomei/Documents/projects/dataease/core/core-frontend/tests/quality/s049-paste-reliability/wrapper-traces.mjs')
      result = await runWrapperTrace(trace, fixture, registry)
    }
    assert.ok(Array.isArray(result.violations), 'DRIVER_RESULT_VIOLATIONS_MISSING')
    result = applyPredicateApplicability(trace, completeRecordedPredicates(trace, result))
    row.execution_verdict = 'ok'
    row.behavior_verdict = result.structural_gap
      ? 'not_observed'
      : result.violations.length
      ? 'fail'
      : result.applicable_observation_gaps?.length
      ? 'not_observed'
      : 'pass'
    row.business_red = !result.structural_gap && result.violations.length > 0
    row.evidence_classification = result.structural_gap
      ? 'type_structure_gap'
      : row.business_red
      ? 'business_oracle_failure'
      : result.applicable_observation_gaps?.length
      ? result.resource_structure_gap
        ? 'resource_structure_gap'
        : 'observation_incomplete'
      : result.policy_obligations?.length
      ? 'observed_local_sequence'
      : 'observed_pass'
    row.fingerprint_observation = observedFingerprint(trace, result.violations)
    row.actual_fingerprint = row.fingerprint_observation?.value ?? null
    row.behavior_scope = result.policy_obligations?.length
      ? 'current_sequence_only'
      : 'current_sequence'
    Object.assign(row, result)
    if (result.source_constraints?.length)
      row.evidence_scope = 'runtime_behavior_and_runtime_policy_with_separate_source_constraints'
    assert.equal(canonicalSha(fixture), trace.fixture_sha256, 'DRIVER_MUTATED_FROZEN_FIXTURE')
  } catch (error) {
    row.execution_verdict = 'error'
    row.behavior_verdict = 'not_observed'
    row.business_red = false
    row.evidence_classification = error.fixtureStateGap ? 'fixture_state_gap' : 'execution_error'
    if (error.fixtureStateGap) {
      row.contract_verdict = 'fixture_state_gap'
      row.fixture_state_gap = error.fixtureStateGap
    }
    row.error = {
      name: error.name,
      message: error.message,
      stack: error.stack?.split('\n').slice(0, 6)
    }
    if (error.qualityReport) row.cleanup = error.qualityReport
    if (error.observations) row.observations = error.observations
  }
  row.elapsed_ms = Date.now() - started
  return row
}

function isolatedTrace(trace, context) {
  const filename = fileURLToPath(import.meta.url)
  const argv = [filename, '--case', trace.case_id, '--trace', trace.id]
  const child = spawnSync(process.execPath, argv, {
    cwd: frontend,
    env: { ...process.env, QUALITY_S049_RUN_ID: context.runId },
    encoding: 'utf8',
    timeout: 240000,
    maxBuffer: 64 * 1024 * 1024
  })
  const worker = {
    argv: [process.execPath, ...argv],
    exit: child.status,
    signal: child.signal,
    stdout_sha256: sha(child.stdout || ''),
    stderr_sha256: sha(child.stderr || '')
  }
  if (child.error || child.signal)
    return {
      id: trace.id,
      case_id: trace.case_id,
      fixture_id: trace.fixture_id,
      fixture_sha256: trace.fixture_sha256,
      argv: trace.argv,
      contract_verdict: 'valid',
      execution_verdict: 'error',
      behavior_verdict: 'not_observed',
      business_red: false,
      evidence_classification: 'execution_error',
      error: { message: 'ISOLATED_CHILD:' + String(child.error?.message || child.signal) },
      worker
    }
  let observedReport
  try {
    const report = JSON.parse(child.stdout)
    observedReport = report
    assert.equal(report.executed, 1, 'ISOLATED_CHILD_RESULT_COUNT')
    const row = report.results[0]
    assert.equal(row.id, trace.id, 'ISOLATED_CHILD_TRACE_ID')
    assert.equal(row.fixture_sha256, trace.fixture_sha256, 'ISOLATED_CHILD_FIXTURE_ID')
    assert.equal(report.frozen_registry_sha256, context.registrySha, 'ISOLATED_CHILD_REGISTRY')
    assert.equal(report.run_id, context.runId, 'ISOLATED_CHILD_RUN_ID')
    assert.equal(
      report.test_source_fingerprint,
      context.testSourceFingerprint,
      'ISOLATED_CHILD_SOURCE'
    )
    assert.equal(report.fixtures_sha256, context.fixturesSha, 'ISOLATED_CHILD_FIXTURE_REGISTRY')
    assert.ok([0, 1, 2].includes(child.status), 'ISOLATED_CHILD_UNEXPECTED_EXIT')
    if (child.status === 2 && row.execution_verdict !== 'error')
      throw Error('ISOLATED_CHILD_FAILURE_WITHOUT_ROW_ERROR')
    return { ...row, worker }
  } catch (error) {
    return {
      id: trace.id,
      case_id: trace.case_id,
      fixture_id: trace.fixture_id,
      fixture_sha256: trace.fixture_sha256,
      argv: trace.argv,
      contract_verdict: 'valid',
      execution_verdict: 'error',
      behavior_verdict: 'not_observed',
      business_red: false,
      evidence_classification: 'execution_error',
      error: { message: error.message, stderr: child.stderr.slice(-2000) },
      observed_child_report: observedReport,
      worker
    }
  }
}

export function validateTraceResults(selected, results) {
  assert.equal(new Set(results.map(row => row.id)).size, results.length, 'DUPLICATE_RESULT_TRACE')
  assert.deepEqual(
    results.map(row => row.id),
    selected.map(trace => trace.id),
    'TRACE_OMISSION_OR_ORDER_OR_UNKNOWN'
  )
}

export async function readTestSources(registry) {
  const files = [
    'registry.mjs',
    's048-source-binding.mjs',
    's048-source-evolution-r001.json',
    'check-s048-source-binding.mjs',
    'harness.mjs',
    'wrapper-traces.mjs',
    'notification-traces.mjs',
    'check.mjs',
    'check-harness.mjs',
    'resource-harness.mjs',
    'resource-traces.mjs',
    'c2-current.mjs',
    'types-check.mjs',
    'stages.typecheck.ts',
    'types.typecheck.ts',
    'tsconfig.json',
    'fixtures-r001.json',
    'observation-evidence.mjs',
    'controlled-clock.mjs',
    '../run.mjs',
    '../check-runner.mjs'
  ]
  const refs = []
  for (const filename of files) {
    const relative = path.posix.normalize(
      'core/core-frontend/tests/quality/s049-paste-reliability/' + filename
    )
    refs.push({ path: relative, sha256: sha(await readFile(path.join(root, relative))) })
  }
  refs.push(registry.s048_regression.readback)
  refs.push(
    ...Object.entries(frozen).map(([relative, digest]) => ({ path: relative, sha256: digest }))
  )
  return refs
}

export function runtimeGate(report) {
  const executionError = report.execution_errors || report.source_drift.length
  const failure = report.business_red || report.policy_failures
  const observationGap = report.structural_gaps || report.applicable_observation_gap_traces
  return {
    overall_verdict: executionError
      ? 'execution_error'
      : failure
      ? 'fail'
      : observationGap || report.policy_unobserved
      ? 'not_observed'
      : 'pass',
    exit: executionError
      ? 2
      : failure || observationGap || (report.selected > 1 && report.policy_unobserved)
      ? 1
      : 0,
    evidence_scope: 'runtime_behavior_and_runtime_policy'
  }
}

export async function run(argv = process.argv.slice(2)) {
  const options = parseOptions(argv),
    registry = await loadRegistry(),
    selected = selectTraces(registry, options)
  const testSourceRefs = await readTestSources(registry)
  const context = {
    runId: process.env.QUALITY_S049_RUN_ID || randomUUID(),
    testSourceFingerprint: sha(JSON.stringify(testSourceRefs)),
    registrySha: registry.materialized_registry_sha256,
    fixturesSha: registry.materialized_fixtures_sha256
  }
  const c2Ids = registry.traces
    .filter(trace => trace.parameters.historical_case_id)
    .map(trace => trace.id)
  const selectedIds = new Set(selected.map(trace => trace.id))
  const deferC2Summary = c2Ids.every(id => selectedIds.has(id))
  const started_at = new Date().toISOString(),
    results = []
  for (const trace of selected) {
    const isSummary =
      trace.case_id === 'S049-REGRESSION-RESOURCE-HISTORY' && trace.variant_id === 'c2-current50'
    const result =
      isSummary && deferC2Summary
        ? { id: trace.id, execution_verdict: 'deferred' }
        : selected.length > 1
        ? isolatedTrace(trace, context)
        : await executeTrace(
            trace,
            structuredClone(registry.materialized_fixtures[trace.fixture_id]),
            registry,
            { context }
          )
    results.push(result)
    if (options.output) {
      await mkdir(options.output, { recursive: true })
      await writeFile(
        path.join(options.output, 'progress.json'),
        JSON.stringify(
          { executed: results.length, total: selected.length, last: result.id },
          null,
          2
        ) + '\n'
      )
    }
  }
  if (deferC2Summary) {
    const at = selected.findIndex(
      trace =>
        trace.case_id === 'S049-REGRESSION-RESOURCE-HISTORY' && trace.variant_id === 'c2-current50'
    )
    if (at >= 0) {
      const trace = selected[at]
      results[at] = await executeTrace(
        trace,
        structuredClone(registry.materialized_fixtures[trace.fixture_id]),
        registry,
        { context, c2Results: results.filter(row => c2Ids.includes(row.id)) }
      )
    }
  }
  validateTraceResults(selected, results)
  const source_drift = []
  const sourceVersions = new Map()
  for (const ref of results.flatMap(row => row.source_refs || [])) {
    if (!sourceVersions.has(ref.path)) sourceVersions.set(ref.path, new Set())
    sourceVersions.get(ref.path).add(ref.sha256)
  }
  for (const [relative, versions] of sourceVersions)
    if (versions.size > 1) source_drift.push(relative)

  const sourceReadSet = new Map(
    [...results.flatMap(row => row.source_refs || []), ...testSourceRefs].map(entry => [
      entry.path,
      entry
    ])
  )
  for (const entry of sourceReadSet.values())
    if (sha(await readFile(path.join(root, entry.path))) !== entry.sha256)
      source_drift.push(entry.path)
  for (const [relative, expected] of Object.entries(frozen))
    assert.equal(sha(await readFile(path.join(root, relative))), expected)
  const policyCoverage = collectPolicyCoverage(registry, selected, results)
  const report = {
    schema_version: 's049_test_baseline_v1',
    version: 's049-v1',
    run_id: context.runId,
    test_source_fingerprint: context.testSourceFingerprint,
    test_source_refs: testSourceRefs,
    started_at,
    finished_at: new Date().toISOString(),
    actual_argv: [process.execPath, fileURLToPath(import.meta.url), ...argv],
    node: process.version,
    frozen_registry_sha256: registry.materialized_registry_sha256,
    fixtures_sha256: registry.materialized_fixtures_sha256,
    total_registry: 733,
    selected: selected.length,
    executed: results.length,
    passed: results.filter(row => row.behavior_verdict === 'pass').length,
    business_red: results.filter(row => row.business_red).length,
    structural_gaps: results.filter(row => row.structural_gap).length,
    observation_gap_traces: results.filter(row => row.observation_gaps?.length).length,
    applicable_observation_gap_traces: results.filter(
      row => row.applicable_observation_gaps?.length
    ).length,
    resource_structure_gap_traces: results.filter(row => row.resource_structure_gap).length,
    policy_coverage: policyCoverage,
    policy_unobserved: policyCoverage.unobserved.length,
    policy_failures: policyCoverage.failures.length,
    evidence_scope: 'runtime_behavior_and_runtime_policy',
    source_constraints: {
      state: results.some(row => row.source_constraints?.length)
        ? 'pending_independent_source_review'
        : 'none_declared_in_selected_sequences',
      items: results.flatMap(row =>
        (row.source_constraints || []).map(item => ({
          trace_id: row.id,
          run_id: row.run_id,
          test_source_fingerprint: row.test_source_fingerprint,
          ...item
        }))
      ),
      completion_authority: 'S049生产准入/最终独立source-diff接线审查及S053完整对账'
    },
    fixture_state_gaps: results.filter(row => row.fixture_state_gap).length,
    execution_errors: results.filter(row => row.execution_verdict === 'error').length,
    source_drift,
    source_verification: 'actual_read_set_before_after',
    source_read_set_count: sourceReadSet.size,
    results,
    claim_ceiling: '正式测试候选与未修基线观察，待独立核对，CR/QAC/S049/Goal均未关闭'
  }
  const gate = runtimeGate(report)
  report.overall_verdict = gate.overall_verdict
  if (options.output)
    await writeFile(
      path.join(options.output, 'results.json'),
      JSON.stringify(report, null, 2) + '\n'
    )
  console.log(JSON.stringify(report, null, 2))
  return { report, exit: gate.exit }
}
if (isDirectExecution(import.meta.url)) {
  try {
    process.exitCode = (await run()).exit
  } catch (error) {
    console.error(error)
    process.exitCode = 2
  }
}
