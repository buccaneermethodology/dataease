import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { access } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { runHarness as observation } from '../filter-copy-query-observation-component/check.mjs'
import { runHarness as paste } from '../filter-copy-mvp-paste/check.mjs'
import { createHarnessScope } from './harness-scope.mjs'
const root = fileURLToPath(new URL('../../', import.meta.url))
const results = []
for (const [label, run, globals] of [
  ['OBS', observation, ['document', '__qobsEnumValueObj', '__qobsFocusCalls']],
  ['PASTE', paste, ['performance', 'window']]
]) {
  // The caller reads descriptors in the SAME process after every thrown execution.
  const before = globals.map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)])
  for (const options of [
    { failAt: 'import' },
    { failAt: 'load' },
    { failAt: 'mount' },
    { failAt: 'mount', cleanupFailure: true },
    { unknownImport: true }
  ]) {
    let failure
    try {
      await run(options)
    } catch (error) {
      failure = error
    }
    assert.ok(failure, 'controlled failure cannot become success')
    const expected = options.unknownImport
      ? /UNKNOWN_MOCK_IMPORT/
      : options.failAt === 'import'
      ? /Cannot find module/
      : options.failAt === 'load'
      ? /CONTROLLED_LOAD_FAILURE/
      : /CONTROLLED_MOUNT_FAILURE/
    assert.match(failure.message, expected, 'original failure preserved')
    const report = failure.qualityReport
    assert.equal(report.descriptors_restored, true)
    assert.equal(report.temp_removed, true)
    assert.equal(report.registered, report.unmount_attempts)
    if (options.cleanupFailure)
      assert.ok(report.cleanup_errors.includes('CONTROLLED_CLEANUP_FAILURE'))
    for (const [key, descriptor] of before)
      assert.deepEqual(
        Object.getOwnPropertyDescriptor(globalThis, key),
        descriptor,
        `${label} same-process descriptor ${key}`
      )
    await assert.rejects(access(report.temp))
    results.push({ label, options, error: failure.message, report })
  }
  const filename =
    label === 'OBS' ? 'filter-copy-query-observation-component' : 'filter-copy-mvp-paste'
  const child = () =>
    new Promise((resolve, reject) => {
      const cp = spawn(process.execPath, [path.join(root, `tests/${filename}/check.mjs`)], {
        cwd: root,
        stdio: ['ignore', 'pipe', 'pipe']
      })
      let stdout = '',
        stderr = ''
      cp.stdout.on('data', x => (stdout += x))
      cp.stderr.on('data', x => (stderr += x))
      cp.on('error', reject)
      cp.on('close', exit => {
        try {
          assert.equal(exit, 0, stderr)
          const report = JSON.parse(stdout.trim().split('\n').at(-1)).harness_cleanup
          assert.equal(report.temp_removed, true)
          assert.equal(report.registered, report.unmount_attempts)
          resolve(report)
        } catch (error) {
          reject(error)
        }
      })
    })
  const reports = await Promise.all([child(), child()])
  assert.notEqual(reports[0].temp, reports[1].temp)
  results.push({ label, concurrent: reports })
}
// Exercise per-resource continuation after the first real unmount throws; restoring a
// pre-existing non-default descriptor is distinct from deleting an absent property.
const probe = '__qualityDescriptorProbe',
  previous = Object.getOwnPropertyDescriptor(globalThis, probe)
try {
  Object.defineProperty(globalThis, probe, {
    value: 42,
    configurable: true,
    writable: true,
    enumerable: false
  })
  const scope = await createHarnessScope(root, 'cleanup-probe', [probe], { cleanupFailure: true })
  const cleaned = []
  for (let index = 0; index < 3; index++)
    scope.mount({
      mount() {
        return undefined
      },
      unmount() {
        cleaned.push(index)
      }
    })
  globalThis[probe] = 99
  await assert.rejects(scope.close(Error('PRIMARY_FAILURE')), error => {
    assert.equal(error.message, 'PRIMARY_FAILURE')
    assert.deepEqual(cleaned, [0, 1, 2])
    assert.equal(error.qualityReport.descriptors_restored, true)
    return true
  })
  assert.equal(globalThis[probe], 42)
} finally {
  if (previous) Object.defineProperty(globalThis, probe, previous)
  else delete globalThis[probe]
}
console.log(
  JSON.stringify({
    suite: 'S047-harness-contract',
    results,
    cleanup_continuation: true,
    claim:
      'actual SFC with explicit ports; same-process cleanup plus process concurrency; no real browser'
  })
)
