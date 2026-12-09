import { realpathSync } from 'node:fs'
import assert from 'node:assert/strict'
import { readFileSync, mkdirSync, writeFileSync, existsSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
const root = fileURLToPath(new URL('../../', import.meta.url))
const require = createRequire(import.meta.url)
export const ENTRY_FINGERPRINT = 'ff53b803786840f8653452a810c5fd7ba06f0400d6c9129593753fac51200f79'
export const S049_EXTENSION_FINGERPRINT =
  '916a5ca69077ac9c51561bafc9bb0c98bf6c1b6ee2c3e2f7c72c72c85bc81bb9'
export const S050_EXTENSION_FINGERPRINT =
  '765c15f359b9ecda8fad510a3cd1dd95fb2b9b4fc0ff4f14c97d46a68623deb3'
export const S051_EXTENSION_FINGERPRINT =
  '726e05a0335c476d83cf6f8758b9cbb64f93648737780e6b74e54187d6fed904'
export function validateInventory(inventory, { version = 's048-v1' } = {}) {
  assert.equal(inventory.schema_version, 'quality_inventory_v1', 'UNKNOWN_INVENTORY_SCHEMA')
  assert.ok(
    ['s048-v1', 's049-v1', 's050-v1', 's051-v1'].includes(version),
    'UNKNOWN_INVENTORY_VERSION'
  )
  assert.equal(inventory.entries.length, 56, 'original 56-source denominator')
  const commands = inventory.entries.map(({ path, group, entry_command }) => ({
    path,
    group,
    entry_command
  }))
  assert.equal(
    createHash('sha256').update(JSON.stringify(commands)).digest('hex'),
    ENTRY_FINGERPRINT,
    'INVENTORY_OMISSION_OR_ORDER_OR_COMMAND_DRIFT'
  )
  assert.equal(new Set(commands.map(x => x.path)).size, 56)
  assert.equal(commands.filter(x => ['unit', 'component'].includes(x.group)).length, 49)
  assert.equal(commands.filter(x => x.group === 'types').length, 1)
  assert.equal(
    createHash('sha256').update(JSON.stringify(inventory.maintenance_entries)).digest('hex'),
    '485c9a8352623eb6e4333d97640aad0f028037d9d4dbdc15a1eb89c78104e25c',
    'MAINTENANCE_ENTRY_DRIFT'
  )
  assert.ok(Array.isArray(inventory.extensions_r001), 'S048_EXTENSION_MISSING')
  assert.equal(
    createHash('sha256').update(JSON.stringify(inventory.extensions_r001)).digest('hex'),
    '4d456b41dac66e32ceae8f52555227022e2086898fd116587185b01370873069',
    'S048_EXTENSION_OMISSION_OR_DRIFT'
  )
  const legacy = [
    ...inventory.entries,
    ...inventory.extensions_r001.flatMap(extension => extension.entries)
  ]
  assert.ok(
    legacy.every(entry => !Object.hasOwn(entry, 'execution_limits')),
    'LEGACY_EXECUTION_LIMITS_DRIFT'
  )
  if (version === 's048-v1' && !Object.hasOwn(inventory, 'extensions_r002')) return legacy
  assert.ok(Array.isArray(inventory.extensions_r002), 'S049_EXTENSION_MISSING')
  for (const extension of inventory.extensions_r002) {
    assert.equal(extension.schema_version, 'quality_extension_v1', 'UNKNOWN_EXTENSION_SCHEMA')
    assert.equal(extension.id, 'SP007-S049-r001', 'UNKNOWN_EXTENSION_ID')
    assert.ok(Array.isArray(extension.entries), 'S049_EXTENSION_ENTRIES_MISSING')
  }
  const extensionEntries = inventory.extensions_r002.flatMap(extension => extension.entries)
  const latest = [...legacy, ...extensionEntries]
  const executable = [...latest, ...inventory.maintenance_entries]
  assert.equal(
    new Set(executable.map(entry => entry.path)).size,
    executable.length,
    'DUPLICATE_PATH'
  )
  for (const entry of extensionEntries) {
    const limits = entry.execution_limits
    assert.ok(
      limits && typeof limits === 'object' && !Array.isArray(limits),
      'S049_EXECUTION_LIMITS_SCHEMA'
    )
    assert.deepEqual(
      Object.keys(limits).sort(),
      ['max_buffer_bytes', 'timeout_ms'],
      'S049_EXECUTION_LIMITS_SCHEMA'
    )
    assert.ok(
      Number.isSafeInteger(limits.timeout_ms) && limits.timeout_ms > 0,
      'S049_TIMEOUT_INVALID'
    )
    assert.ok(
      Number.isSafeInteger(limits.max_buffer_bytes) && limits.max_buffer_bytes > 0,
      'S049_BUFFER_INVALID'
    )
  }
  assert.equal(
    createHash('sha256').update(JSON.stringify(inventory.extensions_r002)).digest('hex'),
    S049_EXTENSION_FINGERPRINT,
    'S049_EXTENSION_OMISSION_OR_DRIFT'
  )
  if (version === 's048-v1') return legacy
  if (version === 's049-v1') return latest
  assert.ok(Array.isArray(inventory.extensions_r003), 'S050_EXTENSION_MISSING')
  for (const extension of inventory.extensions_r003) {
    assert.equal(extension.schema_version, 'quality_extension_v1', 'S050_EXTENSION_SCHEMA')
    assert.equal(extension.id, 'SP007-S050-r001', 'S050_EXTENSION_ID')
    assert.ok(Array.isArray(extension.entries), 'S050_EXTENSION_ENTRIES')
  }
  const current = [...latest, ...inventory.extensions_r003.flatMap(extension => extension.entries)]
  const all = [...current, ...inventory.maintenance_entries]
  assert.equal(new Set(all.map(entry => entry.path)).size, all.length, 'DUPLICATE_PATH')
  assert.equal(
    createHash('sha256').update(JSON.stringify(inventory.extensions_r003)).digest('hex'),
    S050_EXTENSION_FINGERPRINT,
    'S050_EXTENSION_OMISSION_OR_ORDER_OR_COMMAND_DRIFT'
  )
  if (version === 's050-v1') return current
  assert.ok(Array.isArray(inventory.extensions_r004), 'S051_EXTENSION_MISSING')
  assert.equal(
    createHash('sha256').update(JSON.stringify(inventory.extensions_r004)).digest('hex'),
    S051_EXTENSION_FINGERPRINT,
    'S051_EXTENSION_OMISSION_OR_ORDER_OR_COMMAND_DRIFT'
  )
  for (const extension of inventory.extensions_r004) {
    assert.equal(extension.schema_version, 'quality_extension_v1', 'S051_EXTENSION_SCHEMA')
    assert.equal(extension.id, 'SP007-S051-r001', 'S051_EXTENSION_ID')
  }
  const extended = [
    ...current,
    ...inventory.extensions_r004.flatMap(extension => extension.entries)
  ]
  assert.equal(
    new Set([...extended, ...inventory.maintenance_entries].map(entry => entry.path)).size,
    extended.length + inventory.maintenance_entries.length,
    'DUPLICATE_PATH'
  )
  return extended
}
export function executeEntry(
  entry,
  cwd = root,
  {
    timeoutMs = entry.execution_limits?.timeout_ms ?? 120000,
    maxBufferBytes = entry.execution_limits?.max_buffer_bytes ?? 16 * 1024 * 1024
  } = {}
) {
  const [command, ...args] = entry.entry_command
  const result = spawnSync(command === 'node' ? process.execPath : command, args, {
    cwd,
    encoding: 'utf8',
    timeout: timeoutMs,
    maxBuffer: maxBufferBytes
  })
  return {
    path: entry.path,
    group: entry.group,
    argv: entry.entry_command,
    execution_limits: { timeout_ms: timeoutMs, max_buffer_bytes: maxBufferBytes },
    exit: result.status,
    error: result.error?.message || null,
    error_code: result.error?.code || null,
    signal: result.signal,
    stdout: result.stdout || '',
    stderr: result.stderr || ''
  }
}
export function isDirectExecution(moduleUrl, argv = process.argv) {
  const entry = argv[1]
  if (!entry || entry === '-') return false
  try {
    return realpathSync(entry) === fileURLToPath(moduleUrl)
  } catch (error) {
    if (['ENOENT', 'ENOTDIR'].includes(error.code)) return false
    throw error
  }
}

export async function runSuite(argv = process.argv.slice(2)) {
  let group,
    output,
    manifest = fileURLToPath(new URL('./inventory-r001.json', import.meta.url))
  for (let i = 0; i < argv.length; i++) {
    if (!['--group', '--output', '--manifest'].includes(argv[i]) || !argv[i + 1])
      throw Error(`UNKNOWN_OR_MISSING_OPTION: ${argv[i]}`)
    const key = argv[i++],
      value = argv[i]
    if (key === '--group') {
      if (group) throw Error('DUPLICATE_GROUP')
      group = value
    } else if (key === '--output') output = path.resolve(value)
    else manifest = path.resolve(value)
  }
  if (
    group &&
    !['unit', 'component', 'types', 'browser', 'deferred', 'support', 'quality'].includes(group)
  )
    throw Error(`UNKNOWN_GROUP: ${group}`)
  if (Number(process.versions.node.split('.')[0]) < 24)
    throw Error('Node >=24 required for current native TS runtime checks')
  for (const dependency of [
    'esbuild',
    'typescript',
    'vue',
    '@vue/compiler-sfc',
    'lodash-es',
    'pinia',
    '@babel/parser'
  ])
    require.resolve(dependency)
  const inventory = JSON.parse(readFileSync(manifest, 'utf8'))
  const entries = validateInventory(inventory, { version: 's051-v1' })
  for (const entry of entries)
    assert.ok(existsSync(path.join(root, entry.path)), `MISSING_INVENTORY_SOURCE: ${entry.path}`)
  if (group === 'browser') {
    require.resolve('playwright')
    throw Error(
      'BROWSER_REQUIRES_EXPLICIT_ISOLATED_SERVER_AND_DRIVER; see README; no browser acceptance claimed'
    )
  }
  if (group === 'support') throw Error('SUPPORT_IS_NOT_AN_EXECUTABLE_GROUP')
  const selected = [
    ...entries
      .slice(0, 56)
      .filter(x => (group ? x.group === group : ['unit', 'component', 'types'].includes(x.group))),
    ...(!group || group === 'quality' ? inventory.maintenance_entries : []),
    ...entries
      .slice(56)
      .filter(x => (group ? x.group === group : ['unit', 'component', 'types'].includes(x.group)))
  ]
  const results = []
  if (output) mkdirSync(output, { recursive: true })
  for (const entry of selected) {
    const result = executeEntry(entry)
    if (output) {
      const stem =
        String(results.length + 1).padStart(2, '0') + '-' + entry.path.replaceAll('/', '_')
      writeFileSync(path.join(output, stem + '.stdout'), result.stdout)
      writeFileSync(path.join(output, stem + '.stderr'), result.stderr)
    }
    results.push(result)
    console.log(
      JSON.stringify({
        index: results.length,
        path: entry.path,
        exit: result.exit,
        error: result.error
      })
    )
  }
  assert.deepEqual(
    results.map(x => x.path),
    selected.map(x => x.path),
    'every selected entry exactly once in frozen order'
  )
  const report = {
    schema_version: 'quality_suite_result_v1',
    node: process.version,
    group: group || 'current',
    source_count: 56,
    inventory_version: 's051-v1',
    extension_source_count: entries.length - 56,
    original_current_count: 50,
    maintenance_count: 2,
    selected: selected.length,
    passed: results.filter(x => x.exit === 0 && !x.error && !x.signal).length,
    results: results.map(({ stdout, stderr, ...x }) => x),
    claim:
      'current isolated checks only; no independent acceptance/browser/backend/real permissions'
  }
  if (output)
    writeFileSync(path.join(output, 'results.json'), JSON.stringify(report, null, 2) + '\n')
  console.log(JSON.stringify(report))
  return report.results.every(x => x.exit === 0 && !x.error && !x.signal) ? 0 : 1
}
if (isDirectExecution(import.meta.url)) {
  try {
    process.exitCode = await runSuite()
  } catch (error) {
    console.error(error)
    process.exitCode = 1
  }
}
