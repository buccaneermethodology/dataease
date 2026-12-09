import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { gzipSync } from 'node:zlib'
import { createHash } from 'node:crypto'
import { pathToFileURL } from 'node:url'
import path from 'node:path'

const root = process.cwd()
const mode = process.argv[2]
const destination = process.argv[3]
const sha = bytes => createHash('sha256').update(bytes).digest('hex')
const folder = path.join(root, 'core/core-frontend/tests/quality/s049-paste-reliability')
const registryModule = await import(pathToFileURL(path.join(folder, 'registry.mjs')))
const registry = await registryModule.loadRegistry()
const before = JSON.stringify(registry.s048_regression)
assert.ok(Object.isFrozen(registry.s048_regression) && Object.isFrozen(registry.s048_regression.source))
const actualSourceSha = sha(await readFile(path.join(root, registry.s048_regression.source.path)))
const helperSha = sha(await readFile(path.join(folder, 's048-source-binding.mjs')))
const module = await import(pathToFileURL(path.join(folder, 'check.mjs')))
const argv = ['--case', 'S049-REGRESSION-S048', '--trace', 'S049-REGRESSION-S048/default']
const { report, exit } = await module.run(argv)
assert.equal(JSON.stringify(registry.s048_regression), before, 'REGISTRY_PARENT_MUTATED')
assert.equal(registry.s048_regression.source.sha256, '77f257b4767f11beef33c1918aa5e77c9095902c9c8e74a346751cca47757c09')
assert.equal(report.total_registry, 733)
assert.equal(report.selected, 1)
assert.deepEqual(report.source_drift, [])
const row = report.results[0]
const controls = row.observations?.s048_source_binding_controls
if (mode === 'healthy') {
  assert.equal(exit, 0)
  assert.equal(row.behavior_verdict, 'pass')
  assert.equal(controls.executed, 23)
  assert.equal(controls.passed, 23)
  assert.equal(controls.tested_helper.path, 'core/core-frontend/tests/quality/s049-paste-reliability/s048-source-binding.mjs')
  assert.equal(controls.tested_helper.sha256, helperSha)
  assert.equal(controls.cleanup.temp_removed, true)
  const child = row.observations.report
  assert.equal(child.results.length, 39)
  assert.equal(child.results.reduce((sum, item) => sum + item.observations.subtraces.length, 0), 184)
  const evolution = child.results.find(item => item.id === 'S048-QUALITY-EXTENSION').observations.subtraces.find(item => item.label === 'dependency-evolution-positive-and-negative')
  assert.equal(evolution.trials.length, 9)
  assert.ok(evolution.trials.every(item => item.exit !== 0 && /EVOLUTION_|ENOENT/.test(item.stderr)))
} else if (mode === 'weak-unhooked') {
  assert.equal(exit, 0)
  assert.equal(row.behavior_verdict, 'pass')
  assert.equal(controls, undefined)
  assert.equal(actualSourceSha, '152324c9e622415ef43918ab2fcef66df3734cd3b1bc8c1d6b016e3857e456eb')
  assert.equal(row.source_refs.find(ref => ref.path === registry.s048_regression.source.path).sha256, actualSourceSha)
} else if (mode === 'weak-hooked') {
  assert.equal(exit, 2)
  assert.equal(row.execution_verdict, 'error')
  assert.equal(row.business_red, false)
  assert.ok(row.error.message.includes('SB-004-UNKNOWN-BYTE:MISSING_REJECTION'))
  assert.equal(controls.executed, 4)
  assert.equal(controls.passed, 3)
  assert.equal(controls.results.at(-1).id, 'SB-004-UNKNOWN-BYTE')
  assert.equal(controls.results.at(-1).input_sha256, actualSourceSha)
  assert.equal(controls.tested_helper.sha256, helperSha)
  assert.equal(controls.cleanup.temp_removed, true)
} else throw Error('UNKNOWN_PROBE_MODE')
for (const ref of row.source_refs || []) {
  assert.ok(!path.isAbsolute(ref.path) && !ref.path.startsWith('..'), 'NONPERSISTENT_REF')
  assert.equal(sha(await readFile(path.join(root, ref.path))), ref.sha256, 'PERSISTENT_REF_DRIFT')
  assert.ok(!ref.path.includes('s049-source-binding-controls-'), 'TEMPORARY_REF_ESCAPED')
}
const compressed = gzipSync(Buffer.from(JSON.stringify(report)))
await writeFile(destination + '.report.json.gz', compressed)
const witness = { mode, argv: [process.execPath, ...process.argv.slice(1)], default_entry_argv: ['node', 'tests/quality/s049-paste-reliability/check.mjs', ...argv], cwd: root, exit, target_fingerprint: mode === 'weak-hooked' ? row.error.message : 'pass', contract_verdict: row.contract_verdict, execution_verdict: row.execution_verdict, behavior_verdict: row.behavior_verdict, actual_source_sha256: actualSourceSha, actual_maintained_helper_sha256: helperSha, parent_unchanged: true, parent_source: registry.s048_regression.source, total_registry: 733, selected: 1, controls: controls ? { executed: controls.executed, passed: controls.passed, case_ids: controls.results.map(item => item.id), tested_helper: controls.tested_helper, cleanup: controls.cleanup, failed_input_sha256: controls.results.find(item => item.behavior_verdict === 'fail')?.input_sha256 } : null, source_drift: report.source_drift, source_refs: row.source_refs, test_source_refs: report.test_source_refs, test_source_fingerprint: report.test_source_fingerprint, report: { path: path.basename(destination + '.report.json.gz'), compressed_sha256: sha(compressed) }, result: 'EXPECTED_TARGET_OBSERVED' }
await writeFile(destination + '.json', JSON.stringify(witness, null, 2) + '\n')
console.error(JSON.stringify({ mode, exit, controls: witness.controls && { executed: witness.controls.executed, passed: witness.controls.passed }, target: witness.target_fingerprint, parent_unchanged: true }))
process.exitCode = exit
