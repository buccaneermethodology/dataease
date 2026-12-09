import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { aggregateC2Rows } from '../../../../../../core/core-frontend/tests/quality/s049-paste-reliability/check.mjs'
import { loadRegistry } from '../../../../../../core/core-frontend/tests/quality/s049-paste-reliability/registry.mjs'

const registry = await loadRegistry()
const trace = registry.traces.find(row => row.variant_id === 'c2-current50')
const expected = registry.traces.filter(row => row.parameters.historical_case_id)
const context = { runId: 'synthetic-mechanical-control', testSourceFingerprint: 'synthetic-source' }
const original = expected.map(row => ({
  id: row.id,
  fixture_id: row.fixture_id,
  fixture_sha256: row.fixture_sha256,
  run_id: context.runId,
  test_source_fingerprint: context.testSourceFingerprint,
  frozen_registry_sha256: registry.materialized_registry_sha256,
  fixtures_sha256: registry.materialized_fixtures_sha256,
  source_refs: [{ path: 'synthetic-production-source', sha256: 'synthetic-sha' }],
  execution_verdict: 'ok',
  behavior_verdict: 'pass'
}))
const controls = []
function rejected(name, mutate, fingerprint) {
  const rows = structuredClone(original)
  mutate(rows)
  assert.throws(() => aggregateC2Rows(trace, registry, rows, context), fingerprint)
  controls.push({ name, expected: 'reject', observed: 'reject', matched: true })
}
assert.equal(aggregateC2Rows(trace, registry, original, context).violations.length, 0)
controls.push({ name: 'complete-86', expected: 'accept', observed: 'accept', matched: true })
rejected('missing-id', rows => rows.pop(), /C2_SUMMARY_TRACE_IDENTITY/)
rejected('duplicate-id', rows => (rows[1] = rows[0]), /C2_SUMMARY_TRACE_IDENTITY/)
rejected('unknown-id', rows => (rows[0].id = 'UNKNOWN'), /C2_SUMMARY_TRACE_IDENTITY/)
rejected('cross-run', rows => (rows[0].run_id = 'other'), /C2_SUMMARY_CROSS_RUN/)
rejected('cross-test-source', rows => (rows[0].test_source_fingerprint = 'other'), /C2_SUMMARY_CROSS_SOURCE/)
rejected('cross-registry', rows => (rows[0].frozen_registry_sha256 = 'other'), /C2_SUMMARY_CROSS_REGISTRY/)
rejected('cross-fixture-registry', rows => (rows[0].fixtures_sha256 = 'other'), /C2_SUMMARY_CROSS_FIXTURE_REGISTRY/)
rejected('fixture-id', rows => (rows[0].fixture_id = 'other'), /C2_SUMMARY_FIXTURE_ID/)
rejected('fixture-sha', rows => (rows[0].fixture_sha256 = 'other'), /C2_SUMMARY_FIXTURE_SHA/)
rejected('production-source-disagreement', rows => (rows[0].source_refs[0].sha256 = 'other'), /C2_SUMMARY_SOURCE_DISAGREEMENT/)
rejected('execution-error-propagation', rows => (rows[0].execution_verdict = 'error'), /C2_SUMMARY_EXECUTION_ERRORS/)
const failed = structuredClone(original)
failed[0].behavior_verdict = 'fail'
const propagated = aggregateC2Rows(trace, registry, failed, context)
assert.ok(propagated.violations.some(row => row.predicate === 'current_c2_policy_all_traces'))
controls.push({ name: 'behavior-failure-propagation', expected: 'violation', observed: 'violation', matched: true })
const report = {
  schema_version: 's049_c2_summary_mechanical_controls_v1',
  evidence_classification: 'synthetic_mechanical_control_only',
  actual_c2_execution: false,
  trace_count: expected.length,
  frozen_registry_sha256: registry.materialized_registry_sha256,
  controls,
  all_expected: controls.every(row => row.matched)
}
await writeFile(path.join(path.dirname(fileURLToPath(import.meta.url)), 'c2-summary-controls-r001.json'), JSON.stringify(report, null, 2) + '\n')
console.log(JSON.stringify(report))
