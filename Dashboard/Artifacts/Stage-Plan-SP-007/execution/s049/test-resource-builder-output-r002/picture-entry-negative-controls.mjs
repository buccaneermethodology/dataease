import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { pathToFileURL, fileURLToPath } from 'node:url'
import path from 'node:path'
const root = fileURLToPath(new URL('../../../../../../', import.meta.url))
const base = path.join(root, 'core/core-frontend/tests/quality/s049-paste-reliability')
const { loadRegistry, sha } = await import(pathToFileURL(path.join(base, 'registry.mjs')))
const { runResourceTrace } = await import(pathToFileURL(path.join(base, 'resource-traces.mjs')))
const registry = await loadRegistry()
const sourcePaths = ['resource-harness.mjs', 'resource-traces.mjs', 'c2-current.mjs'].map(name => path.join(base, name))
const readSources = async () => Promise.all(sourcePaths.map(async filename => ({ path: path.relative(root, filename), sha256: sha(await readFile(filename)) })))
const beforeSources = await readSources()
const results = []
for (const trace of registry.traces.filter(row => row.parameters.slot_id === 'picture/carousel-interval')) {
  for (const mutation of ['dispose', 'recreate-timer']) {
    const result = await runResourceTrace(trace, registry.materialized_fixtures[trace.fixture_id], registry, {
      picture_successor_mutation: mutation
    })
    const violation = result.violations.find(row => row.predicate === 'no_new_generation_mutation')
    assert.deepEqual(violation, { predicate: 'no_new_generation_mutation', expected: true, actual: false }, 'NEGATIVE_CONTROL_NOT_DETECTED')
    assert.equal(result.observations.picture_successor.controlled_mutation, mutation)
    const checks = result.observations.picture_successor.checks
    if (mutation === 'dispose') {
      assert.equal(checks.picture_alive, false)
      assert.equal(checks.timer_still_running, false)
    } else {
      assert.equal(checks.picture_alive, true)
      assert.equal(checks.timer_identity_preserved, false)
      assert.equal(checks.timer_still_running, true)
    }
    assert.equal(result.cleanup.temp_removed, true)
    assert.equal(result.cleanup.descriptors_restored, true)
    results.push({ trace_id: trace.id, fixture_id: trace.fixture_id, fixture_sha256: trace.fixture_sha256,
      controlled_mutation: mutation, control_verdict: 'pass', expected_violation: violation, ...result })
  }
}
const afterSources = await readSources()
assert.deepEqual(afterSources, beforeSources)
await writeFile(new URL('./picture-entry-negative-controls-r001.json', import.meta.url), JSON.stringify({
  schema_version: 's049_picture_maintained_entry_negative_controls_v1',
  registry_sha256: registry.materialized_registry_sha256, fixtures_sha256: registry.materialized_fixtures_sha256,
  beforeSources, afterSources, source_stable: true, results,
  claim_ceiling: '通过正式runResourceTrace相同分派执行真实下一代dispose或重建timer的负控，逐谓词拒绝受控破坏。'
}, null, 2) + '\n')
console.log(JSON.stringify({ controls: results.length, all_pass: true }))
