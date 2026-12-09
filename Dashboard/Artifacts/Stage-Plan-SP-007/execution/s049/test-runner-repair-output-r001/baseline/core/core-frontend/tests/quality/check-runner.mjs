import assert from 'node:assert/strict'
import {
  readFileSync,
  mkdtempSync,
  writeFileSync,
  copyFileSync,
  mkdirSync,
  rmSync,
  realpathSync
} from 'node:fs'
import { tmpdir } from 'node:os'
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { validateInventory, executeEntry, S049_EXTENSION_FINGERPRINT } from './run.mjs'

const inventoryPath = new URL('./inventory-r001.json', import.meta.url)
const readInventory = () => JSON.parse(readFileSync(inventoryPath, 'utf8'))
const hash = value => createHash('sha256').update(value).digest('hex')

export function selectCurrentEntries(inventory, version = 's049-v1') {
  const entries = validateInventory(inventory, { version })
  return [
    ...entries.slice(0, 56).filter(entry => ['unit', 'component', 'types'].includes(entry.group)),
    ...inventory.maintenance_entries,
    ...entries.slice(56).filter(entry => ['unit', 'component', 'types'].includes(entry.group))
  ]
}

function negativeManifests(inventory) {
  const omitted = structuredClone(inventory)
  omitted.entries.pop()
  const reordered = structuredClone(inventory)
  ;[reordered.entries[0], reordered.entries[1]] = [reordered.entries[1], reordered.entries[0]]
  const s048 = structuredClone(inventory)
  s048.extensions_r001[0].entries.pop()
  const s049 = structuredClone(inventory)
  s049.extensions_r002[0].entries.pop()
  const schema = structuredClone(inventory)
  schema.extensions_r002[0].schema_version = 'unknown-extension'
  const duplicate = structuredClone(inventory)
  duplicate.extensions_r002[0].entries.push(structuredClone(duplicate.entries[0]))
  return [
    ['omission', omitted, /denominator/],
    ['order', reordered, /ORDER/],
    ['s048-omission', s048, /S048_EXTENSION/],
    ['s049-omission', s049, /S049_EXTENSION/],
    ['unknown-schema', schema, /UNKNOWN_EXTENSION_SCHEMA/],
    ['duplicate-path', duplicate, /DUPLICATE_PATH/]
  ]
}

function versionObservations(inventory) {
  const legacySources = validateInventory(inventory)
  const legacy = selectCurrentEntries(inventory, 's048-v1')
  const latest = selectCurrentEntries(inventory)
  assert.equal(legacySources.length, 57, 'LEGACY_VALIDATE_RETURN_COUNT')
  assert.equal(legacy.length, 53, 'LEGACY_SELECTED_COUNT')
  const old52 = [
    ...legacySources
      .slice(0, 56)
      .filter(entry => ['unit', 'component', 'types'].includes(entry.group)),
    ...inventory.maintenance_entries
  ]
  const projection = entries => entries.map(({ path, entry_command }) => ({ path, entry_command }))
  return {
    old_53_order_and_argv:
      JSON.stringify(projection(latest.slice(0, 53))) === JSON.stringify(projection(legacy))
        ? 'exact'
        : 'drift',
    old_52_prefix:
      JSON.stringify(projection(latest.slice(0, 52))) === JSON.stringify(projection(old52))
        ? 'exact'
        : 'drift',
    extensions_r001_bytes_hash:
      hash(JSON.stringify(inventory.extensions_r001)) ===
      '4d456b41dac66e32ceae8f52555227022e2086898fd116587185b01370873069'
        ? 'unchanged'
        : 'drift',
    new_extension_schema_and_hash_pinned:
      inventory.extensions_r002.every(item => item.schema_version === 'quality_extension_v1') &&
      hash(JSON.stringify(inventory.extensions_r002)) === S049_EXTENSION_FINGERPRINT,
    no_duplicate_path: new Set(latest.map(entry => entry.path)).size === latest.length,
    current_count_if_single_new_entry: latest.length
  }
}

export async function runRunnerTrace(trace) {
  const inventory = readInventory()
  let observations
  if (trace.case_id === 'S049-RUNNER-VERSION') {
    observations = versionObservations(inventory)
  } else {
    const negative = negativeManifests(inventory).find(([id]) => id === trace.parameters.id)
    if (!negative) throw Error('UNKNOWN_RUNNER_TRACE:' + trace.id)
    const [id, changed, fingerprint] = negative
    let error
    try {
      validateInventory(changed, { version: 's049-v1' })
    } catch (caught) {
      error = caught
    }
    const predicate = {
      's048-omission': 's048_omission_rejected',
      's049-omission': 's049_omission_rejected',
      'unknown-schema': 'unknown_extension_schema_rejected',
      'duplicate-path': 'duplicate_path_rejected'
    }[id]
    if (!predicate) throw Error('UNKNOWN_RUNNER_PREDICATE:' + trace.id)
    observations = {
      [predicate]: !!error && fingerprint.test(error.message),
      rejection: error?.message || null
    }
  }
  const violations = Object.entries(observations)
    .filter(
      ([key, actual]) =>
        Object.hasOwn(trace.expected, key) &&
        JSON.stringify(actual) !== JSON.stringify(trace.expected[key])
    )
    .map(([predicate, actual]) => ({ predicate, expected: trace.expected[predicate], actual }))
  return {
    observations,
    violations,
    injection: {
      planned: trace.case_id === 'S049-RUNNER-VERSION' ? 0 : 1,
      hit_count: trace.case_id === 'S049-RUNNER-VERSION' ? 0 : 1,
      sites: [trace.id]
    },
    cleanup: {
      registered: 0,
      unmount_attempts: 0,
      descriptors_restored: true,
      temp_removed: true,
      cleanup_errors: []
    },
    source_refs: ['run.mjs', 'inventory-r001.json', 'check-runner.mjs'].map(name => ({
      path: 'core/core-frontend/tests/quality/' + name,
      sha256: hash(readFileSync(new URL(name, import.meta.url)))
    }))
  }
}

export async function runRunnerChecks() {
  const inventory = readInventory()
  const observations = versionObservations(inventory)
  assert.equal(observations.current_count_if_single_new_entry, 54)
  assert.equal(observations.old_53_order_and_argv, 'exact')
  assert.equal(observations.old_52_prefix, 'exact')
  for (const [, changed, fingerprint] of negativeManifests(inventory))
    assert.throws(() => validateInventory(changed, { version: 's049-v1' }), fingerprint)
  const unknown = structuredClone(inventory)
  unknown.schema_version = 'unknown'
  assert.throws(() => validateInventory(unknown), /UNKNOWN_INVENTORY_SCHEMA/)
  assert.throws(
    () => validateInventory(inventory, { version: 'future' }),
    /UNKNOWN_INVENTORY_VERSION/
  )
  const child = executeEntry({
    path: 'controlled-child',
    entry_command: ['node', '-e', 'process.exitCode=7']
  })
  assert.equal(child.exit, 7)
  const signal = executeEntry({
    path: 'controlled-signal',
    entry_command: ['node', '-e', "process.kill(process.pid,'SIGTERM')"]
  })
  assert.equal(signal.signal, 'SIGTERM')
  assert.equal(signal.exit, null)
  const timeout = executeEntry(
    { path: 'controlled-timeout', entry_command: ['node', '-e', 'setInterval(()=>{},1000)'] },
    undefined,
    { timeoutMs: 30 }
  )
  assert.equal(timeout.error_code, 'ETIMEDOUT')
  assert.notEqual(timeout.exit, 0)
  const executable = executeEntry({
    path: 'missing-executable',
    entry_command: ['quality-intentionally-absent-executable']
  })
  assert.equal(executable.error_code, 'ENOENT')
  const runner = fileURLToPath(new URL('./run.mjs', import.meta.url))
  for (const argv of [['--group', 'missing'], ['--unknown'], ['--group']])
    assert.notEqual(spawnSync(process.execPath, [runner, ...argv], { encoding: 'utf8' }).status, 0)
  const temp = mkdtempSync(path.join(tmpdir(), 'quality-runner-negative-'))
  try {
    for (const [label, value] of negativeManifests(inventory)) {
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
  return {
    case_ids: [
      'S047-SUITE-CHILD-FAILURE',
      'S047-SUITE-OMISSION-ORDER',
      'S049-RUNNER-VERSION',
      'S049-NEGATIVE-CONTROLS'
    ],
    original_sources: 56,
    legacy_sources: 57,
    current_sources: 58,
    ...observations,
    child_exit: child.exit,
    child_signal: signal.signal,
    timeout: timeout.error_code,
    missing_executable: executable.error_code,
    unknown_group: true,
    missing_dependency: true,
    missing_fixture: true,
    negative_manifest_count: 6
  }
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  console.log(JSON.stringify(await runRunnerChecks()))
}
