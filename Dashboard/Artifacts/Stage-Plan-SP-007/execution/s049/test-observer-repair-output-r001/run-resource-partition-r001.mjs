import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'
import { loadRegistry, root, sha } from '../../../../../../core/core-frontend/tests/quality/s049-paste-reliability/registry.mjs'
import { executeTrace, readTestSources } from '../../../../../../core/core-frontend/tests/quality/s049-paste-reliability/check.mjs'

const registry = await loadRegistry()
const refs = await readTestSources(registry)
const context = { runId: randomUUID(), testSourceFingerprint: sha(JSON.stringify(refs)) }
const ids = JSON.parse(await readFile(new URL('../test-builder-output-r001/resource-trace-ids.json', import.meta.url)))
const results = []
for (const id of ids) {
  const trace = registry.traces.find(value => value.id === id)
  assert.ok(trace, 'UNKNOWN_FROZEN_TRACE')
  results.push(await executeTrace(trace, structuredClone(registry.materialized_fixtures[trace.fixture_id]), registry, { context }))
  await writeFile(new URL('./resource-partition-r001.progress.json', import.meta.url), JSON.stringify({ executed: results.length, total: ids.length, last: id }))
}
const drift = []
for (const ref of refs)
  if (sha(await readFile(root + '/' + ref.path)) !== ref.sha256) drift.push(ref.path)
const report = {
  schema_version: 's049_observer_repair_resource_partition_v1',
  run_id: context.runId,
  test_source_fingerprint: context.testSourceFingerprint,
  source_refs: refs,
  source_drift: drift,
  executed: results.length,
  passed: results.filter(row => row.behavior_verdict === 'pass').length,
  failed: results.filter(row => row.behavior_verdict === 'fail').length,
  not_observed: results.filter(row => row.behavior_verdict === 'not_observed').length,
  execution_errors: results.filter(row => row.execution_verdict !== 'ok').length,
  results
}
await writeFile(new URL('./resource-partition-r001.json', import.meta.url), JSON.stringify(report, null, 2) + '\n')
console.log(JSON.stringify({ ...report, results: undefined, source_refs: undefined }))
process.exitCode = drift.length || report.execution_errors ? 2 : 1
