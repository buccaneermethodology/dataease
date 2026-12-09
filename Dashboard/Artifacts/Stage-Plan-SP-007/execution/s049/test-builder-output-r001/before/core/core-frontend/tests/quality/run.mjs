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
export function validateInventory(inventory) {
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
  return [
    ...inventory.entries,
    ...inventory.extensions_r001.flatMap(extension => extension.entries)
  ]
}
export function executeEntry(entry, cwd = root) {
  const [command, ...args] = entry.entry_command
  const result = spawnSync(command === 'node' ? process.execPath : command, args, {
    cwd,
    encoding: 'utf8',
    timeout: 120000,
    maxBuffer: 16 * 1024 * 1024
  })
  return {
    path: entry.path,
    group: entry.group,
    argv: entry.entry_command,
    exit: result.status,
    error: result.error?.message || null,
    signal: result.signal,
    stdout: result.stdout || '',
    stderr: result.stderr || ''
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
  const entries = validateInventory(JSON.parse(readFileSync(manifest, 'utf8')))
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
    ...(!group || group === 'quality'
      ? JSON.parse(readFileSync(manifest, 'utf8')).maintenance_entries
      : []),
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
    extension_source_count: 1,
    original_current_count: 50,
    maintenance_count: 2,
    selected: selected.length,
    passed: results.filter(x => x.exit === 0 && !x.error).length,
    results: results.map(({ stdout, stderr, ...x }) => x),
    claim:
      'current isolated checks only; no independent acceptance/browser/backend/real permissions'
  }
  if (output)
    writeFileSync(path.join(output, 'results.json'), JSON.stringify(report, null, 2) + '\n')
  console.log(JSON.stringify(report))
  return report.results.every(x => x.exit === 0 && !x.error) ? 0 : 1
}
if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    process.exitCode = await runSuite()
  } catch (error) {
    console.error(error)
    process.exitCode = 1
  }
}
