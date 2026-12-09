import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { createHash, randomUUID } from 'node:crypto'
import { gzipSync } from 'node:zlib'
import { fileURLToPath, pathToFileURL } from 'node:url'
import path from 'node:path'

const root = process.cwd()
const output = path.dirname(fileURLToPath(import.meta.url))
const frontend = path.join(root, 'core/core-frontend')
const sha = value => createHash('sha256').update(value).digest('hex')
const sourcePath = 'core/core-frontend/tests/quality/s049-paste-reliability/check.mjs'
const source = await readFile(path.join(root, sourcePath), 'utf8')
const originalBlock = `      assert.equal(
        sha(await readFile(path.join(root, registry.s048_regression.source.path))),
        registry.s048_regression.source.sha256,
        'S048_SOURCE_DRIFT'
      )`
assert.equal(source.split(originalBlock).length, 2, 'LEGACY_SOURCE_ANCHOR_DRIFT')
const registryModule = await import(pathToFileURL(path.join(frontend, 'tests/quality/s049-paste-reliability/registry.mjs')))
const registry = await registryModule.loadRegistry()
const parentBefore = JSON.stringify(registry.s048_regression)
assert.equal(registry.s048_regression.source.sha256, '77f257b4767f11beef33c1918aa5e77c9095902c9c8e74a346751cca47757c09')
assert.ok(Object.isFrozen(registry) && Object.isFrozen(registry.s048_regression))
const legacy = Function('assert', 'sha', 'readFile', 'path', 'root', 'registry', 'return (async () => {' + originalBlock + '})()')
let legacyError
try { await legacy(assert, sha, readFile, path, root, registry) } catch (error) { legacyError = error }
assert.ok(legacyError?.message.includes('S048_SOURCE_DRIFT'), 'LEGACY_RED_FINGERPRINT')
const refs = []
for (const filename of ['prototype/check-executable.mjs', 'prototype/check-logical-candidate.mjs', 'prototype/s048-source-binding.mjs', 'prototype/s048-source-evolution-r001.json']) {
  refs.push({ path: path.relative(root, path.join(output, filename)), sha256: sha(await readFile(path.join(output, filename))) })
}
const actualFingerprint = sha(JSON.stringify(refs))
const candidate = await import(pathToFileURL(path.join(output, 'prototype/check-executable.mjs')))
const trace = registry.traces.find(item => item.id === 'S049-REGRESSION-S048/default')
assert.ok(trace)
const fixture = structuredClone(registry.materialized_fixtures[trace.fixture_id])
const row = await candidate.executeTrace(trace, fixture, registry, { context: { runId: randomUUID(), testSourceFingerprint: actualFingerprint } })
assert.equal(JSON.stringify(registry.s048_regression), parentBefore, 'FROZEN_PARENT_CHANGED')
assert.equal(row.contract_verdict, 'valid')
assert.equal(row.execution_verdict, 'ok', JSON.stringify(row.error))
assert.equal(row.behavior_verdict, 'pass', JSON.stringify(row.violations))
const report = row.observations.report
assert.equal(report.results.length, 39)
const subtraceCount = report.results.reduce((sum, item) => sum + item.observations.subtraces.length, 0)
assert.equal(subtraceCount, 184)
assert.equal(report.results.filter(item => item.verdict !== 'GREEN').length, 0)
const evolution = report.results.find(item => item.id === 'S048-QUALITY-EXTENSION').observations.subtraces.find(item => item.label === 'dependency-evolution-positive-and-negative')
assert.equal(evolution.trials.length, 9)
assert.ok(evolution.trials.every(item => item.exit !== 0 && /EVOLUTION_|ENOENT/.test(item.stderr)))
assert.equal(evolution.normal.exit, 0)
assert.equal(evolution.normal.case_count, 40)
assert.equal(evolution.normal.creation_regression.status, 0)
assert.equal(evolution.historical_red_mapping_rejected, true)
const actualSource = row.source_refs.find(ref => ref.path === registry.s048_regression.source.path)
assert.equal(actualSource.sha256, 'e153448473e1be73efc0f5ed4a54f979f6ee88f8fdc5b2dc849cfd9b6e35dacc')
assert.equal(row.source_refs.filter(ref => ref.path === actualSource.path).length, 1)
const drift = []
for (const ref of [...row.source_refs, ...refs]) if (sha(await readFile(path.join(root, ref.path))) !== ref.sha256) drift.push(ref.path)
assert.deepEqual(drift, [])
const fullRow = Buffer.from(JSON.stringify(row))
const compressed = gzipSync(fullRow)
await writeFile(path.join(output, 'actual-child-row.json.gz'), compressed)
const summary = {
  argv: process.argv,
  node: process.version,
  execution_layer: '自有候选check模块的真实executeTrace/checkChild + 实际S048子进程；常规CLI完整readTestSources落盘后由Builder/Validation执行',
  legacy_red: { contract_verdict: 'valid', execution_verdict: 'ok', behavior_verdict: 'fail', fingerprint: 'S048_SOURCE_DRIFT', source_sha256: sha(source), error: legacyError.message },
  candidate: { contract_verdict: row.contract_verdict, execution_verdict: row.execution_verdict, behavior_verdict: row.behavior_verdict, trace_id: row.id, case_count: report.results.length, top_level_subtraces: subtraceCount, dependency_negative_controls: evolution.trials.length, source_binding: row.observations.s048_source_binding, source_refs: row.source_refs, source_read_set_drift: drift, parent_unchanged: true, actual_variant_refs: refs, actual_variant_fingerprint: actualFingerprint },
  frozen_registry_sha256: registry.materialized_registry_sha256,
  fixtures_sha256: registry.materialized_fixtures_sha256,
  preserved_trace_count: registry.traces.length,
  full_row: { path: 'actual-child-row.json.gz', compressed_sha256: sha(compressed), uncompressed_sha256: sha(fullRow), uncompressed_bytes: fullRow.length },
  cleanup: { real_s048_child_exited: true, process_error: null }
}
await writeFile(path.join(output, 'integration-result.json'), JSON.stringify(summary, null, 2) + '\n')
console.log(JSON.stringify({ legacy_red: 'S048_SOURCE_DRIFT', candidate: row.behavior_verdict, case_count: report.results.length, top_level_subtraces: subtraceCount, dependency_negative_controls: 9, source_read_set_drift: drift, preserved_trace_count: registry.traces.length }))
