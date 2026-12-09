import assert from 'node:assert/strict'
import { readFileSync, mkdtempSync, writeFileSync, copyFileSync, mkdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { spawnSync } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { validateInventory, executeEntry } from './run.mjs'
const inventory = JSON.parse(
  readFileSync(new URL('./inventory-r001.json', import.meta.url), 'utf8')
)
validateInventory(inventory)
const omitted = structuredClone(inventory)
omitted.entries.pop()
assert.throws(() => validateInventory(omitted), /denominator/)
const extensionOmitted = structuredClone(inventory)
extensionOmitted.extensions_r001[0].entries.pop()
assert.throws(() => validateInventory(extensionOmitted), /S048_EXTENSION/)
const reordered = structuredClone(inventory)
;[reordered.entries[0], reordered.entries[1]] = [reordered.entries[1], reordered.entries[0]]
assert.throws(() => validateInventory(reordered), /ORDER/)
const child = executeEntry({
  path: 'controlled-child',
  entry_command: ['node', '-e', 'process.exitCode=7']
})
assert.equal(child.exit, 7)
const runner = fileURLToPath(new URL('./run.mjs', import.meta.url))
for (const argv of [['--group', 'missing'], ['--unknown'], ['--group']])
  assert.notEqual(spawnSync(process.execPath, [runner, ...argv], { encoding: 'utf8' }).status, 0)
const temp = mkdtempSync(path.join(tmpdir(), 'quality-runner-negative-'))
try {
  for (const [label, value] of [
    ['omission', omitted],
    ['order', reordered],
    ['s048-extension-omission', extensionOmitted]
  ]) {
    const file = path.join(temp, label + '.json')
    writeFileSync(file, JSON.stringify(value))
    const failed = spawnSync(process.execPath, [runner, '--manifest', file], { encoding: 'utf8' })
    assert.notEqual(failed.status, 0, label + ' must fail CLI')
  }
  const q = path.join(temp, 'tests/quality')
  mkdirSync(q, { recursive: true })
  for (const name of ['run.mjs', 'inventory-r001.json'])
    copyFileSync(fileURLToPath(new URL(name, import.meta.url)), path.join(q, name))
  const missing = spawnSync(process.execPath, [path.join(q, 'run.mjs')], { encoding: 'utf8' })
  assert.notEqual(missing.status, 0)
  assert.match(missing.stderr, /Cannot find module 'esbuild'/)
  const fixture = executeEntry({
    path: 'missing-fixture',
    entry_command: [
      'node',
      '-e',
      `require('node:fs').readFileSync(${JSON.stringify(path.join(temp, 'absent-fixture.json'))})`
    ]
  })
  assert.notEqual(fixture.exit, 0)
  assert.match(fixture.stderr, /ENOENT/)
} finally {
  rmSync(temp, { recursive: true, force: true })
}
console.log(
  JSON.stringify({
    case_ids: ['S047-SUITE-CHILD-FAILURE', 'S047-SUITE-OMISSION-ORDER'],
    original_sources: 56,
    current_node: 49,
    types: 1,
    omission: true,
    order: true,
    child_exit: child.exit,
    unknown_group: true,
    missing_dependency: true,
    missing_fixture: true
  })
)
