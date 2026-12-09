import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'

const output = path.dirname(new URL(import.meta.url).pathname)
const audit = JSON.parse(fs.readFileSync(path.join(output, 'source-audit-r001.json')))
const frontend = audit.frontend
const candidate = path.join(frontend, 'tests/quality')
const original = '/Users/xiaomei/Documents/projects/dataease'
const baseline = path.join(original, 'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s049/test-runner-builder-output-r001/baseline/core/core-frontend/tests/quality/inventory-r001.json')
const inventory = JSON.parse(fs.readFileSync(path.join(candidate, 'inventory-r001.json')))
const legacyInventory = JSON.parse(fs.readFileSync(baseline))
const before = fs.readdirSync(process.env.TMPDIR || '/tmp').sort()
const oldLog = console.log
const importedLogs = []
console.log = (...args) => importedLogs.push(args)
const runner = await import(pathToFileURL(path.join(candidate, 'run.mjs')))
const checks = await import(pathToFileURL(path.join(candidate, 'check-runner.mjs')))
console.log = oldLog
assert.deepEqual(importedLogs, [])
assert.deepEqual(fs.readdirSync(process.env.TMPDIR || '/tmp').sort(), before)
const hash = value => createHash('sha256').update(JSON.stringify(value)).digest('hex')
const projection = entries => entries.map(({ path, group, entry_command }) => ({ path, group, entry_command }))
const independentlySelect = input => [
  ...input.entries.filter(entry => ['unit', 'component', 'types'].includes(entry.group)),
  ...input.maintenance_entries,
  ...input.extensions_r001.flatMap(item => item.entries),
  ...(input.extensions_r002 || []).flatMap(item => item.entries)
]
const latest = independentlySelect(inventory)
const legacy = independentlySelect(legacyInventory)
assert.equal(runner.validateInventory(inventory).length, 57)
assert.equal(runner.validateInventory(inventory, { version: 's049-v1' }).length, 58)
assert.equal(latest.length, 54)
assert.equal(legacy.length, 53)
assert.deepEqual(projection(latest.slice(0, 53)), projection(legacy))
assert.deepEqual(projection(checks.selectCurrentEntries(inventory)), projection(latest))
assert.equal(hash(inventory.entries.map(({ path, group, entry_command }) => ({ path, group, entry_command }))), runner.ENTRY_FINGERPRINT)

const changes = [
  ['inventory-schema', value => { value.schema_version = 'unknown' }],
  ['extension-schema', value => { value.extensions_r002[0].schema_version = 'unknown' }],
  ['extension-id', value => { value.extensions_r002[0].id = 'unknown' }],
  ['extension-missing', value => { delete value.extensions_r002 }],
  ['extension-empty', value => { value.extensions_r002 = [] }],
  ['extension-entry-missing', value => { value.extensions_r002[0].entries.pop() }],
  ['extension-command-drift', value => { value.extensions_r002[0].entries[0].entry_command.push('--unexpected') }],
  ['original-order', value => { value.entries.reverse() }],
  ['extension-duplicate-maintenance', value => { value.extensions_r002[0].entries.push(value.maintenance_entries[0]) }],
  ['extension-duplicate-original', value => { value.extensions_r002[0].entries.push(value.entries[0]) }]
]
const rejections = []
for (const [label, change] of changes) {
  const value = structuredClone(inventory)
  change(value)
  let error
  try { runner.validateInventory(value, { version: 's049-v1' }) } catch (caught) { error = caught }
  assert.ok(error, label)
  rejections.push({ label, message: error.message })
}
assert.throws(() => runner.validateInventory(inventory, { version: 'unknown' }), /UNKNOWN_INVENTORY_VERSION/)

// 使用完整真实 Runner 和固定 inventory，54 个实际子入口替换为验证者自有探针。
const synthetic = path.join(audit.temp, 'synthetic/core/core-frontend')
fs.mkdirSync(path.join(synthetic, 'tests/quality'), { recursive: true })
if (!fs.existsSync(path.join(synthetic, 'node_modules'))) fs.symlinkSync(path.join(original, 'core/core-frontend/node_modules'), path.join(synthetic, 'node_modules'), 'dir')
for (const name of ['run.mjs', 'inventory-r001.json']) {
  fs.copyFileSync(path.join(candidate, name), path.join(synthetic, 'tests/quality', name))
}
for (const item of runner.validateInventory(inventory, { version: 's049-v1' })) {
  const target = path.join(synthetic, item.path)
  fs.mkdirSync(path.dirname(target), { recursive: true })
  fs.writeFileSync(target, 'console.log("VALIDATOR_CHILD_REACHED")\n')
}
for (const item of inventory.maintenance_entries) {
  fs.writeFileSync(path.join(synthetic, item.path), 'console.log("VALIDATOR_CHILD_REACHED")\n')
}
for (const item of latest) {
  const target = path.join(synthetic, item.entry_command[1])
  fs.mkdirSync(path.dirname(target), { recursive: true })
  fs.writeFileSync(target, 'console.log("VALIDATOR_CHILD_REACHED")\n')
}
fs.writeFileSync(path.join(synthetic, latest[0].path), 'process.exitCode=7\n')
fs.writeFileSync(path.join(synthetic, latest[1].path), 'process.kill(process.pid,"SIGTERM")\n')
const result = spawnSync(process.execPath, [path.join(synthetic, 'tests/quality/run.mjs')], { cwd: '/private/tmp', encoding: 'utf8' })
fs.writeFileSync(path.join(output, 'logs/synthetic-default.stdout'), result.stdout)
fs.writeFileSync(path.join(output, 'logs/synthetic-default.stderr'), result.stderr)
assert.equal(result.status, 1)
const report = JSON.parse(result.stdout.trim().split('\n').at(-1))
assert.equal(report.selected, 54)
assert.equal(report.passed, 52)
assert.equal(report.results[0].exit, 7)
assert.equal(report.results[1].signal, 'SIGTERM')
assert.deepEqual(report.results.map(item => item.path), latest.map(item => item.path))
const summary = {
  legacy_sources: 57, current_sources: 58, actual_synthetic_default: report.selected,
  historical_prefix_52: 'exact', historical_prefix_53: 'exact',
  maintenance_hash: hash(inventory.maintenance_entries),
  extensions_r001_hash: hash(inventory.extensions_r001),
  extensions_r002_hash: hash(inventory.extensions_r002),
  import_stdout_count: importedLogs.length, import_tmp_unchanged: true,
  negative_controls: rejections, unknown_version_rejected: true,
  synthetic_exit: result.status, synthetic_passed: report.passed,
  actual_child_nonzero: report.results[0], actual_child_signal: report.results[1],
  all_54_actual_order_matches: true,
  caveat: '54个子进程为验证者构造的故障/成功探针，该运行只验证真实Runner选择、顺序及聚合失败传播。完整真实54项仍待整合。'
}
fs.writeFileSync(path.join(output, 'runner-observations-r001.json'), JSON.stringify(summary, null, 2))
console.log(JSON.stringify(summary))
