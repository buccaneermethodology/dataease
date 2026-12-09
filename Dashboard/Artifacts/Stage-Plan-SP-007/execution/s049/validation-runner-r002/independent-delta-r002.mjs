import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { spawnSync } from 'node:child_process'

const output = path.dirname(new URL(import.meta.url).pathname)
const state = JSON.parse(fs.readFileSync(path.join(output, 'source-audit-r002.json')))
const quality = path.join(state.frontend, 'tests/quality')
const previous = path.join(state.base, 'core/core-frontend/tests/quality')
const runner = await import(pathToFileURL(path.join(quality, 'run.mjs')))
const oldRunner = await import(pathToFileURL(path.join(previous, 'run.mjs')))
const inventory = JSON.parse(fs.readFileSync(path.join(quality, 'inventory-r001.json')))
const rows = []
const mutations = [
  ['schema', value => { value.extensions_r002[0].schema_version = 'unknown' }, /UNKNOWN_EXTENSION_SCHEMA/],
  ['hash', value => { value.extensions_r002[0].entries[0].entry_command.push('--unexpected') }, /S049_EXTENSION_OMISSION_OR_DRIFT/],
  ['duplicate', value => { value.extensions_r002[0].entries.push(value.entries[0]) }, /DUPLICATE_PATH/],
  ['inventory-schema', value => { value.schema_version = 'unknown' }, /UNKNOWN_INVENTORY_SCHEMA/],
  ['original-omission', value => { value.entries.pop() }, /denominator/],
  ['original-order', value => { value.entries.reverse() }, /ORDER/],
  ['legacy-extension-omission', value => { value.extensions_r001[0].entries.pop() }, /S048_EXTENSION/],
  ['legacy-extension-missing', value => { delete value.extensions_r001 }, /S048_EXTENSION/],
  ['maintenance-omission', value => { value.maintenance_entries.pop() }, /MAINTENANCE/],
  ['extension-omission', value => { value.extensions_r002[0].entries.pop() }, /S049_EXTENSION/],
  ['extension-missing-schema', value => { delete value.extensions_r002[0].schema_version }, /UNKNOWN_EXTENSION_SCHEMA/],
  ['extension-missing-entries', value => { delete value.extensions_r002[0].entries }, /ENTRIES_MISSING/],
  ['extension-empty', value => { value.extensions_r002 = [] }, /S049_EXTENSION/],
  ['extension-unknown-id', value => { value.extensions_r002[0].id = 'unknown' }, /UNKNOWN_EXTENSION_ID/],
  ['duplicate-maintenance', value => { value.extensions_r002[0].entries.push(value.maintenance_entries[0]) }, /DUPLICATE_PATH/]
]
const calls = [['default', undefined], ['s048-v1', { version: 's048-v1' }], ['s049-v1', { version: 's049-v1' }]]
for (const [label, mutate, fingerprint] of mutations) {
  const changed = structuredClone(inventory)
  mutate(changed)
  const row = { label, after: [] }
  if (['schema', 'hash', 'duplicate'].includes(label)) {
    row.original_counterexample_return = oldRunner.validateInventory(changed).length
    assert.equal(row.original_counterexample_return, 57)
  }
  for (const [mode, options] of calls) {
    let error
    try { runner.validateInventory(changed, options) } catch (caught) { error = caught }
    assert.ok(error, label + ' ' + mode)
    assert.match(error.message, fingerprint)
    row.after.push({ mode, rejected: true, message: error.message })
  }
  rows.push(row)
}
const oldInput = structuredClone(inventory)
delete oldInput.extensions_r002
assert.equal(runner.validateInventory(oldInput).length, 57)
assert.equal(runner.validateInventory(oldInput, { version: 's048-v1' }).length, 57)
assert.throws(() => runner.validateInventory(oldInput, { version: 's049-v1' }), /S049_EXTENSION_MISSING/)
assert.throws(() => runner.validateInventory(inventory, { version: 'future' }), /UNKNOWN_INVENTORY_VERSION/)
assert.equal(runner.validateInventory(inventory).length, 57)
assert.equal(runner.validateInventory(inventory, { version: 's049-v1' }).length, 58)
assert.deepEqual(runner.validateInventory(inventory), oldRunner.validateInventory(inventory))

const importRoot = path.join(state.temp, 'import-observer')
fs.rmSync(importRoot, { recursive: true, force: true })
fs.mkdirSync(importRoot)
const emptyTemporary = path.join(importRoot, 'tmp')
fs.mkdirSync(emptyTemporary)
const imports = []
for (const name of ['run.mjs', 'check-runner.mjs']) {
  const target = pathToFileURL(path.join(quality, name)).href
  const script = `
import fs from 'node:fs'
import cp from 'node:child_process'
import { syncBuiltinESMExports } from 'node:module'
const calls = { mkdtemp: 0, mkdir: 0, write: 0, remove: 0, spawn: 0 }
for (const [name, key] of [['mkdtempSync','mkdtemp'],['mkdirSync','mkdir'],['writeFileSync','write'],['rmSync','remove']]) {
  const original = fs[name]
  fs[name] = (...args) => { calls[key]++; return original(...args) }
}
const originalSpawn = cp.spawnSync
cp.spawnSync = (...args) => { calls.spawn++; return originalSpawn(...args) }
syncBuiltinESMExports()
const loaded = await import(${JSON.stringify(target)})
console.log(JSON.stringify({ marker: 'INDEPENDENT_IMPORT', exports: Object.keys(loaded), calls }))
`
  const importer = path.join(importRoot, name + '-caller.mjs')
  fs.writeFileSync(importer, script)
  for (const cwd of [state.tree, importRoot]) {
    for (const mode of ['stdin', 'eval', 'file']) {
      const argv = mode === 'stdin' ? ['--input-type=module', '-'] : mode === 'eval' ? ['--input-type=module', '-e', script] : [importer]
      const result = spawnSync(process.execPath, argv, { cwd, input: mode === 'stdin' ? script : undefined, encoding: 'utf8', timeout: 10000, env: { ...process.env, TMPDIR: emptyTemporary, TMP: emptyTemporary, TEMP: emptyTemporary } })
      assert.equal(result.status, 0, result.stderr)
      assert.equal(result.stderr, '')
      assert.equal(result.error, undefined)
      const report = JSON.parse(result.stdout)
      assert.equal(report.marker, 'INDEPENDENT_IMPORT')
      assert.ok(report.exports.includes(name === 'run.mjs' ? 'runSuite' : 'runRunnerTrace'))
      assert.ok(Object.values(report.calls).every(value => value === 0))
      assert.deepEqual(fs.readdirSync(emptyTemporary), [])
      imports.push({ name, mode, cwd, argv, exit: result.status, observations: report })
    }
  }
}
const oldImports = []
for (const name of ['run.mjs', 'check-runner.mjs']) {
  const result = spawnSync(process.execPath, ['--input-type=module', '-'], { cwd: importRoot, input: `await import(${JSON.stringify(pathToFileURL(path.join(previous, name)).href)})`, encoding: 'utf8' })
  assert.equal(result.status, 1)
  assert.match(result.stderr, /ENOENT/)
  oldImports.push({ name, exit: result.status, stderr: result.stderr })
}
const moduleUrl = pathToFileURL(fs.realpathSync(path.join(quality, 'run.mjs'))).href
const symlink = path.join(importRoot, 'run-link.mjs')
fs.symlinkSync(path.join(quality, 'run.mjs'), symlink)
const file = path.join(importRoot, 'ordinary-file')
fs.writeFileSync(file, '验证者自有文件')
const helperCases = [
  [[], false], [['node', '-'], false], [['node', path.join(importRoot, 'missing.mjs')], false],
  [['node', file + '/child.mjs'], false], [['node', path.join(quality, 'run.mjs')], true], [['node', symlink], true]
]
for (const [argv, expected] of helperCases) assert.equal(runner.isDirectExecution(moduleUrl, argv), expected)
const result = { manifest_mutations: rows, rejection_count: rows.length * calls.length, old_input_compatible: true, default_sources: 57, latest_sources: 58, old_sources_and_order_equal: true, unknown_version_rejected: true, import_combinations: imports, original_stdin_counterexamples: oldImports, helper_cases: helperCases, exports_family: { run: 'isDirectExecution(import.meta.url)', check_runner: 'imports and uses same helper' } }
fs.writeFileSync(path.join(output, 'independent-observations-r002.json'), JSON.stringify(result, null, 2))
console.log(JSON.stringify({ rejection_count: result.rejection_count, import_combinations: imports.length, original_stdin_reproduced: oldImports.length, helper_cases: helperCases.length }))
