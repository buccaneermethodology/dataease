import assert from 'node:assert/strict'
import {
  readFileSync,
  mkdtempSync,
  writeFileSync,
  copyFileSync,
  mkdirSync,
  rmSync,
  readdirSync
} from 'node:fs'
import { tmpdir } from 'node:os'
import childProcess, { spawnSync } from 'node:child_process'
import { syncBuiltinESMExports } from 'node:module'
import { createHash } from 'node:crypto'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  validateInventory,
  executeEntry,
  S049_EXTENSION_FINGERPRINT,
  S050_EXTENSION_FINGERPRINT,
  S051_EXTENSION_FINGERPRINT,
  isDirectExecution
} from './run.mjs'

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
  const inventorySchema = structuredClone(inventory)
  inventorySchema.schema_version = 'unknown'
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
  const hashDrift = structuredClone(inventory)
  hashDrift.extensions_r002[0].entries[0].entry_command.push('--injected')
  const maintenanceDuplicate = structuredClone(inventory)
  maintenanceDuplicate.extensions_r002[0].entries.push(
    structuredClone(inventory.maintenance_entries[0])
  )
  const missingSchema = structuredClone(inventory)
  delete missingSchema.extensions_r002[0].schema_version
  const missingEntries = structuredClone(inventory)
  delete missingEntries.extensions_r002[0].entries
  const emptyExtensions = structuredClone(inventory)
  emptyExtensions.extensions_r002 = []
  const unknownId = structuredClone(inventory)
  unknownId.extensions_r002[0].id = 'unknown'
  const missingLegacyExtension = structuredClone(inventory)
  delete missingLegacyExtension.extensions_r001
  const maintenanceOmission = structuredClone(inventory)
  maintenanceOmission.maintenance_entries.pop()
  const configuredLimits = inventory.extensions_r002[0].entries[0].execution_limits
  const limitsControls = [
    ['missing-limits', undefined, /S049_EXECUTION_LIMITS_SCHEMA/],
    ['limits-null', null, /S049_EXECUTION_LIMITS_SCHEMA/],
    ['limits-array', [], /S049_EXECUTION_LIMITS_SCHEMA/],
    ['limits-extra-key', { ...configuredLimits, unknown: true }, /S049_EXECUTION_LIMITS_SCHEMA/],
    [
      'limits-missing-timeout',
      { max_buffer_bytes: configuredLimits.max_buffer_bytes },
      /S049_EXECUTION_LIMITS_SCHEMA/
    ],
    [
      'limits-timeout-string',
      { ...configuredLimits, timeout_ms: '1200000' },
      /S049_TIMEOUT_INVALID/
    ],
    ['limits-timeout-zero', { ...configuredLimits, timeout_ms: 0 }, /S049_TIMEOUT_INVALID/],
    [
      'limits-buffer-string',
      { ...configuredLimits, max_buffer_bytes: '268435456' },
      /S049_BUFFER_INVALID/
    ],
    ['limits-buffer-zero', { ...configuredLimits, max_buffer_bytes: 0 }, /S049_BUFFER_INVALID/],
    [
      'limits-valid-tamper',
      { ...configuredLimits, timeout_ms: configuredLimits.timeout_ms + 1 },
      /S049_EXTENSION_OMISSION_OR_DRIFT/
    ]
  ].map(([id, limits, fingerprint]) => {
    const changed = structuredClone(inventory)
    changed.extensions_r002[0].entries[0].execution_limits = limits
    return [id, changed, fingerprint]
  })
  const legacyLimits = structuredClone(inventory)
  legacyLimits.entries[0].execution_limits = { ...configuredLimits }
  const maintenanceLimits = structuredClone(inventory)
  maintenanceLimits.maintenance_entries[0].execution_limits = { ...configuredLimits }
  const s048Limits = structuredClone(inventory)
  s048Limits.extensions_r001[0].entries[0].execution_limits = { ...configuredLimits }
  const duplicate = structuredClone(inventory)
  duplicate.extensions_r002[0].entries.push(structuredClone(duplicate.entries[0]))
  return [
    ['inventory-schema', inventorySchema, /UNKNOWN_INVENTORY_SCHEMA/],
    ['omission', omitted, /denominator/],
    ['order', reordered, /ORDER/],
    ['s048-omission', s048, /S048_EXTENSION/],
    ['s049-omission', s049, /S049_EXTENSION/],
    ['unknown-schema', schema, /UNKNOWN_EXTENSION_SCHEMA/],
    ['duplicate-path', duplicate, /DUPLICATE_PATH/],
    ['duplicate-maintenance-path', maintenanceDuplicate, /DUPLICATE_PATH/],
    ['extension-hash', hashDrift, /S049_EXTENSION_OMISSION_OR_DRIFT/],
    ['missing-schema', missingSchema, /UNKNOWN_EXTENSION_SCHEMA/],
    ['missing-entries', missingEntries, /S049_EXTENSION_ENTRIES_MISSING/],
    ['empty-extensions', emptyExtensions, /S049_EXTENSION_OMISSION_OR_DRIFT/],
    ['unknown-extension-id', unknownId, /UNKNOWN_EXTENSION_ID/],
    ['missing-s048-extension', missingLegacyExtension, /S048_EXTENSION_MISSING/],
    ['maintenance-omission', maintenanceOmission, /MAINTENANCE_ENTRY_DRIFT/],
    ['legacy-limits-injection', legacyLimits, /LEGACY_EXECUTION_LIMITS_DRIFT/],
    ['maintenance-limits-injection', maintenanceLimits, /MAINTENANCE_ENTRY_DRIFT/],
    ['s048-limits-injection', s048Limits, /S048_EXTENSION_OMISSION_OR_DRIFT/],
    ...limitsControls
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

function checkImportModes() {
  const temporary = mkdtempSync(path.join(tmpdir(), 'quality-entry-import-'))
  const observations = []
  try {
    const temporaryRoot = path.join(temporary, 'tmp')
    mkdirSync(temporaryRoot)
    for (const name of ['run.mjs', 'check-runner.mjs']) {
      const target = new URL(name, import.meta.url).href
      const script = [
        "import filesystem from 'node:fs'",
        "import childProcess from 'node:child_process'",
        "import { syncBuiltinESMExports } from 'node:module'",
        'let temporaryCalls = 0, childCalls = 0',
        'const originalTemporary = filesystem.mkdtempSync',
        'const originalChild = childProcess.spawnSync',
        'filesystem.mkdtempSync = (...args) => { temporaryCalls++; return originalTemporary(...args) }',
        'childProcess.spawnSync = (...args) => { childCalls++; return originalChild(...args) }',
        'syncBuiltinESMExports()',
        `const loaded = await import(${JSON.stringify(target)})`,
        "console.log(JSON.stringify({ marker: 'IMPORT_ONLY', temporaryCalls, childCalls, exports: Object.keys(loaded) }))"
      ].join('\n')
      const importer = path.join(temporary, name + '-importer.mjs')
      writeFileSync(importer, script)
      for (const cwd of [fileURLToPath(new URL('../../', import.meta.url)), temporary]) {
        for (const mode of ['stdin', 'eval', 'file']) {
          const argv =
            mode === 'file'
              ? [importer]
              : [
                  '--input-type=module',
                  mode === 'stdin' ? '-' : '-e',
                  ...(mode === 'eval' ? [script] : [])
                ]
          const result = spawnSync(process.execPath, argv, {
            cwd,
            input: mode === 'stdin' ? script : undefined,
            encoding: 'utf8',
            timeout: 10000,
            env: { ...process.env, TMPDIR: temporaryRoot, TMP: temporaryRoot, TEMP: temporaryRoot }
          })
          assert.equal(result.status, 0, `${name} ${mode} import: ${result.stderr}`)
          assert.equal(result.error, undefined)
          assert.equal(result.stderr, '')
          const report = JSON.parse(result.stdout)
          assert.equal(report.marker, 'IMPORT_ONLY')
          assert.equal(report.temporaryCalls, 0, 'IMPORT_STARTED_TEMPORARY_SELF_CHECK')
          assert.equal(report.childCalls, 0, 'IMPORT_STARTED_CHILD_SUITE')
          assert.ok(report.exports.includes(name === 'run.mjs' ? 'runSuite' : 'runRunnerChecks'))
          assert.deepEqual(readdirSync(temporaryRoot), [], 'IMPORT_LEFT_TEMPORARY_FILES')
          observations.push({
            name,
            mode,
            cwd,
            exit: result.status,
            temporary_calls: report.temporaryCalls,
            child_calls: report.childCalls
          })
        }
      }
    }
  } finally {
    rmSync(temporary, { recursive: true, force: true })
  }
  return observations
}

function checkExecutionLimits(inventory) {
  const selected = selectCurrentEntries(inventory)
  const legacy = selected.slice(0, 53)
  const current = selected.at(-1)
  assert.deepEqual(current.execution_limits, { timeout_ms: 1200000, max_buffer_bytes: 268435456 })
  const captured = []
  const original = childProcess.spawnSync
  childProcess.spawnSync = (command, args, options) => {
    captured.push({
      command,
      args,
      timeout_ms: options.timeout,
      max_buffer_bytes: options.maxBuffer
    })
    return original(command, args, options)
  }
  syncBuiltinESMExports()
  const controlled = (entry, script, options) => {
    const fixture = { ...entry, entry_command: ['node', '-e', script] }
    const result = executeEntry(fixture, undefined, options)
    const forwarded = captured.at(-1)
    assert.deepEqual(result.execution_limits, {
      timeout_ms: forwarded.timeout_ms,
      max_buffer_bytes: forwarded.max_buffer_bytes
    })
    return { result, forwarded }
  }
  try {
    for (const entry of legacy) {
      assert.equal(Object.hasOwn(entry, 'execution_limits'), false)
      const probe = controlled(entry, 'process.stdout.write("LEGACY_OK")')
      assert.equal(probe.result.exit, 0)
      assert.equal(probe.result.stdout, 'LEGACY_OK')
      assert.equal(probe.forwarded.timeout_ms, 120000)
      assert.equal(probe.forwarded.max_buffer_bytes, 16777216)
    }
    const bytes = 17 * 1024 * 1024
    const output = `process.stdout.write(Buffer.alloc(${bytes}, 120))`
    const oldBuffer = controlled(legacy[0], output)
    assert.equal(oldBuffer.result.error_code, 'ENOBUFS')
    assert.notEqual(oldBuffer.result.exit, 0)
    const large = controlled(current, output)
    assert.equal(large.result.exit, 0)
    assert.equal(large.result.error, null)
    assert.equal(large.result.stdout.length, bytes)
    assert.equal(large.forwarded.timeout_ms, 1200000)
    assert.equal(large.forwarded.max_buffer_bytes, 268435456)
    const failure = controlled(current, 'process.exitCode=7')
    assert.equal(failure.result.exit, 7)
    const signal = controlled(current, "process.kill(process.pid,'SIGTERM')")
    assert.equal(signal.result.signal, 'SIGTERM')
    const timeout = controlled(current, 'setInterval(()=>{},1000)', { timeoutMs: 30 })
    assert.equal(timeout.forwarded.timeout_ms, 30)
    assert.equal(timeout.forwarded.max_buffer_bytes, 268435456)
    assert.equal(timeout.result.error_code, 'ETIMEDOUT')
    const buffer = controlled(current, output, { maxBufferBytes: 1024 })
    assert.equal(buffer.forwarded.timeout_ms, 1200000)
    assert.equal(buffer.forwarded.max_buffer_bytes, 1024)
    assert.equal(buffer.result.error_code, 'ENOBUFS')
    return {
      synthetic_controls_only: true,
      legacy_entries: legacy.length,
      legacy_forwarded: { timeout_ms: 120000, max_buffer_bytes: 16777216 },
      s049_forwarded: large.result.execution_limits,
      large_output_bytes: large.result.stdout.length,
      old_buffer_error: oldBuffer.result.error_code,
      new_large_output_exit: large.result.exit,
      exit_failure: failure.result.exit,
      signal: signal.result.signal,
      explicit_timeout_error: timeout.result.error_code,
      explicit_buffer_error: buffer.result.error_code,
      timeout_override_forwarded: timeout.forwarded,
      buffer_override_forwarded: buffer.forwarded,
      actual_subprocesses: captured.length
    }
  } finally {
    childProcess.spawnSync = original
    syncBuiltinESMExports()
  }
}

function checkS050Version(inventory) {
  const previous = selectCurrentEntries(inventory, 's049-v1')
  const current = selectCurrentEntries(inventory, 's050-v1')
  assert.equal(previous.length, 54)
  assert.equal(current.length, 57)
  assert.deepEqual(current.slice(0, 54), previous, 'S050_OLD_54_IDENTITY')
  assert.deepEqual(
    current.slice(54).map(entry => entry.group),
    ['unit', 'component', 'types']
  )
  assert.equal(hash(JSON.stringify(inventory.extensions_r003)), S050_EXTENSION_FINGERPRINT)
  const controls = []
  for (const kind of ['omission', 'order', 'command', 'missing']) {
    const changed = structuredClone(inventory)
    if (kind === 'omission') changed.extensions_r003[0].entries.pop()
    if (kind === 'order') changed.extensions_r003[0].entries.reverse()
    if (kind === 'command') changed.extensions_r003[0].entries[0].entry_command.push('--injected')
    if (kind === 'missing') delete changed.extensions_r003
    assert.throws(() => validateInventory(changed, { version: 's050-v1' }), /S050_EXTENSION/)
    assert.deepEqual(
      selectCurrentEntries(changed, 's049-v1'),
      previous,
      'OLDER_VERSION_DEPENDS_ON_S050'
    )
    controls.push(kind)
  }
  for (const entry of current.slice(54)) {
    const actual = executeEntry({ ...entry, entry_command: ['node', '-e', 'process.exitCode=7'] })
    assert.equal(actual.exit, 7, 'S050_CHILD_FAILURE_NOT_FORWARDED')
  }
  return {
    current: 57,
    previous: 54,
    old_54_identity: true,
    negative_controls: controls,
    child_failures: 3
  }
}

function checkS051Version(inventory) {
  const previous = selectCurrentEntries(inventory, 's050-v1')
  const current = selectCurrentEntries(inventory, 's051-v1')
  assert.equal(previous.length, 57)
  assert.equal(current.length, 58)
  assert.deepEqual(current.slice(0, 57), previous, 'S051_OLD_57_IDENTITY')
  assert.equal(hash(JSON.stringify(inventory.extensions_r004)), S051_EXTENSION_FINGERPRINT)
  const controls = []
  for (const kind of ['omission', 'command', 'limits', 'missing']) {
    const changed = structuredClone(inventory)
    if (kind === 'omission') changed.extensions_r004[0].entries.pop()
    if (kind === 'command') changed.extensions_r004[0].entries[0].entry_command.push('--injected')
    if (kind === 'limits') changed.extensions_r004[0].entries[0].execution_limits.timeout_ms++
    if (kind === 'missing') delete changed.extensions_r004
    assert.throws(() => validateInventory(changed, { version: 's051-v1' }), /S051_EXTENSION/)
    assert.deepEqual(selectCurrentEntries(changed, 's050-v1'), previous)
    controls.push(kind)
  }
  const failed = executeEntry({
    ...current.at(-1),
    entry_command: ['node', '-e', 'process.exitCode=7']
  })
  assert.equal(failed.exit, 7, 'S051_CHILD_FAILURE_NOT_FORWARDED')
  return {
    previous: 57,
    current: 58,
    old_57_identity: true,
    negative_controls: controls,
    child_failure_exit: failed.exit
  }
}

export async function runRunnerChecks() {
  const inventory = readInventory()
  const observations = versionObservations(inventory)
  assert.equal(observations.current_count_if_single_new_entry, 54)
  assert.equal(observations.old_53_order_and_argv, 'exact')
  assert.equal(observations.old_52_prefix, 'exact')
  const versionCalls = [undefined, { version: 's048-v1' }, { version: 's049-v1' }]
  for (const options of versionCalls) {
    for (const [, changed, fingerprint] of negativeManifests(inventory))
      assert.throws(() => validateInventory(changed, options), fingerprint)
  }
  const oldInput = structuredClone(inventory)
  delete oldInput.extensions_r002
  assert.equal(validateInventory(oldInput).length, 57)
  assert.equal(validateInventory(oldInput, { version: 's048-v1' }).length, 57)
  assert.throws(() => validateInventory(oldInput, { version: 's049-v1' }), /S049_EXTENSION_MISSING/)
  assert.deepEqual(
    validateInventory(inventory),
    validateInventory(inventory, { version: 's048-v1' })
  )
  assert.equal(
    validateInventory(inventory).at(-1).path,
    'tests/quality/s048-lifecycle-save/check.mjs'
  )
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
  const executionLimits = checkExecutionLimits(inventory)
  const importModes = checkImportModes()
  const s050 = checkS050Version(inventory)
  const s051 = checkS051Version(inventory)
  return {
    s050,
    s051,
    import_modes: importModes,
    execution_limits_controls: executionLimits,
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
    negative_manifest_count: negativeManifests(inventory).length,
    validated_version_calls: 3,
    old_input_without_s049_compatible: true
  }
}

if (isDirectExecution(import.meta.url)) {
  console.log(JSON.stringify(await runRunnerChecks()))
}
