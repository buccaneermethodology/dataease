import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { spawnSync } from 'node:child_process'
import path from 'node:path'

const root = fileURLToPath(new URL('../../../../../../', import.meta.url))
const base = path.join(root, 'core/core-frontend/tests/quality/s049-paste-reliability')
const { loadRegistry, sha } = await import(pathToFileURL(path.join(base, 'registry.mjs')))
const registry = await loadRegistry()
const sourceNames = ['resource-harness.mjs', 'resource-traces.mjs', 'c2-current.mjs', 'harness.mjs', 'check.mjs', 'registry.mjs']
const readSources = async () => Promise.all(sourceNames.map(async name => ({
  path: path.relative(root, path.join(base, name)),
  sha256: sha(await readFile(path.join(base, name)))
})))
if (process.argv[2] === '--trace') {
  const trace = registry.traces.find(row => row.id === process.argv[3])
  assert.ok(trace, 'FOCUSED_TRACE_UNKNOWN')
  const { runResourceTrace } = await import(pathToFileURL(path.join(base, 'resource-traces.mjs')))
  let row
  try {
    const result = await runResourceTrace(trace, registry.materialized_fixtures[trace.fixture_id], registry)
    row = {
      id: trace.id, fixture_id: trace.fixture_id, fixture_sha256: trace.fixture_sha256,
      contract_verdict: 'valid', execution_verdict: 'ok',
      behavior_verdict: result.violations.length ? 'fail' : 'pass',
      actual_fingerprint: result.violations.length ? trace.failure_fingerprint : null,
      ...result
    }
  } catch (error) {
    row = {
      id: trace.id, fixture_id: trace.fixture_id, fixture_sha256: trace.fixture_sha256,
      contract_verdict: 'valid', execution_verdict: 'error', behavior_verdict: 'not_observed',
      error: error.stack, observations: error.observations || null, cleanup: error.qualityReport || null
    }
  }
  console.log(JSON.stringify(row))
} else {
  const before = await readSources()
  const previous = JSON.parse(await readFile(new URL('../test-resource-builder-output-r001/focused-current-ten-r001.json', import.meta.url)))
  const selected = new Set(previous.results.map(row => row.trace_id))
  for (const trace of registry.traces) {
    if (trace.parameters.resource_applicability === 'conditional_absence' ||
      trace.parameters.slot_id === 'picture/carousel-interval' ||
      trace.parameters.slot_id?.endsWith('/slider-pointerdown-off')) selected.add(trace.id)
    if (trace.parameters.resource_applicability === 'conditional_absence')
      trace.parameters.positive_counterpart_trace_ids.forEach(id => selected.add(id))
  }
  const results = []
  for (const trace of registry.traces.filter(row => selected.has(row.id))) {
    const child = spawnSync(process.execPath, [fileURLToPath(import.meta.url), '--trace', trace.id], {
      cwd: root, encoding: 'utf8', timeout: 120000, maxBuffer: 16 * 1024 * 1024
    })
    let row
    try { row = JSON.parse(child.stdout) }
    catch { row = { id: trace.id, execution_verdict: 'error', error: String(child.error || child.signal || child.status), stdout: child.stdout, stderr: child.stderr } }
    results.push(row)
    process.stderr.write(trace.id + ' ' + row.execution_verdict + '/' + row.behavior_verdict + '\n')
  }
  const after = await readSources()
  assert.deepEqual(after, before, 'FOCUSED_SOURCE_DRIFT')
  const counts = {}
  for (const row of results) {
    const key = row.execution_verdict + '/' + row.behavior_verdict
    counts[key] = (counts[key] || 0) + 1
  }
  await writeFile(new URL('./focused-results-r001.json', import.meta.url), JSON.stringify({
    schema_version: 's049_resource_r005_focused_v1', run_id: 'resource-r005-focused-r001',
    registry_sha256: registry.materialized_registry_sha256,
    fixtures_sha256: registry.materialized_fixtures_sha256,
    trace_count: results.length, candidate_sources: before, source_stable: true, counts, results
  }, null, 2) + '\n')
  console.log(JSON.stringify(counts))
}
