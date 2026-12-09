import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { createStoreHarness } from './harness.mjs'
import { loadRegistry, frontend } from './registry.mjs'
const self = fileURLToPath(import.meta.url)
async function childProbe(variant) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [self, '--probe', variant], {
      cwd: frontend,
      stdio: ['ignore', 'pipe', 'pipe']
    })
    let stdout = '',
      stderr = ''
    child.stdout.on('data', data => {
      stdout += data
    })
    child.stderr.on('data', data => {
      stderr += data
    })
    child.on('error', reject)
    child.on('close', (exit, signal) => {
      if (signal) return reject(Error('HARNESS_CHILD_SIGNAL:' + signal))
      let report
      try {
        report = JSON.parse(stdout)
      } catch {
        return reject(Error('HARNESS_PROBE_REPORT:' + stderr + stdout))
      }
      resolve({ exit, report })
    })
  })
}
async function probe(variant) {
  const registry = await loadRegistry(),
    fixture = registry.materialized_fixtures[registry.traces[0].fixture_id]
  let harness, primary, cleanup
  try {
    if (['trace-omission', 'trace-duplicate', 'trace-unknown'].includes(variant)) {
      harness = await createStoreHarness(fixture)
      const { validateTraceResults } = await import('./check.mjs')
      const results = registry.traces.map(trace => ({ id: trace.id }))
      if (variant === 'trace-omission') results.pop()
      if (variant === 'trace-duplicate') results.push({ ...results[0] })
      if (variant === 'trace-unknown') results[0] = { id: 'S049-CONTROLLED-UNKNOWN-TRACE' }
      validateTraceResults(registry.traces, results)
      throw Error('TRACE_COVERAGE_MUTATION_NOT_DETECTED')
    }
    if (
      ['request-contamination', 'store-contamination', 'snapshot-contamination'].includes(variant)
    ) {
      const { createWrapperHarness } = await import('./wrapper-traces.mjs')
      harness = await createWrapperHarness(fixture)
      const before = harness.capture(),
        queries = harness.queries.length
      if (variant === 'request-contamination') {
        await harness.port.getData({ ...harness.canonical }, { reportOutcome: true })
        assert.equal(harness.queries.length, queries, 'UNEXPECTED_QUERY_SIDE_EFFECT')
      } else if (variant === 'store-contamination') {
        harness.dv.setViewDataDetails(fixture.target_id, {
          data: { value: 'controlled-wrong-write' }
        })
        assert.deepEqual(harness.capture().data, before.data, 'UNEXPECTED_STORE_SIDE_EFFECT')
      } else {
        harness.snapshot.recordSnapshotCache('calcData', fixture.target_id)
        assert.equal(
          harness.snapshot.snapshotCacheTimes,
          before.times,
          'UNEXPECTED_SNAPSHOT_SIDE_EFFECT'
        )
      }
      throw Error('CONTROLLED_MUTATION_NOT_DETECTED')
    }
    harness = await createStoreHarness(fixture, {
      failAt: variant === 'load' ? 'load' : variant === 'after-import' ? 'after-import' : undefined,
      extraImport: variant === 'unknown-import' ? 'test:unlisted-import.vue' : undefined,
      scopeOptions: ['cleanup', 'assertion-cleanup'].includes(variant)
        ? { cleanupFailure: true }
        : variant === 'mount'
        ? { failAt: 'mount' }
        : {}
    })
    if (variant === 'missing-fixture')
      assert.ok(
        registry.materialized_fixtures['controlled-missing-fixture'],
        'CONTROLLED_MISSING_FIXTURE'
      )
    const api = harness.api
    const renderer = api.createRenderer({
      createElement: () => ({}),
      insert() {
        return undefined
      },
      remove() {
        return undefined
      },
      createText: () => ({}),
      createComment: () => ({}),
      setText() {
        return undefined
      },
      setElementText() {
        return undefined
      },
      patchProp() {
        return undefined
      },
      parentNode: () => null,
      nextSibling: () => null
    })
    harness.scope.mount(renderer.createApp({ render: () => api.h('div') }), {})
    if (variant === 'child-exit7') throw Error('CONTROLLED_CHILD_EXIT_7')
    if (['assertion', 'assertion-cleanup'].includes(variant))
      throw Error('CONTROLLED_ASSERTION_FAILURE')
    if (variant === 'report')
      await writeFile(harness.scope.temp, 'report output must fail on a directory')
  } catch (error) {
    primary = error
    cleanup = error.qualityReport
  } finally {
    if (harness) {
      try {
        cleanup = await harness.cleanup(primary)
      } catch (error) {
        primary = error
        cleanup = error.qualityReport
      }
    }
  }
  const report = {
    variant,
    error: primary?.message || null,
    error_name: primary?.name || null,
    error_code: primary?.code || null,
    cleanup,
    source_refs: harness?.source_refs || []
  }
  console.log(JSON.stringify(report))
  process.exitCode = variant === 'child-exit7' ? 7 : primary ? 1 : 0
}
export async function runHarnessTrace(trace) {
  const variant =
    {
      'mount-failure': 'mount',
      'assertion-failure': 'assertion',
      'cleanup-failure': 'cleanup',
      'reporter-failure': 'report'
    }[trace.variant_id] || trace.variant_id
  const concurrent = variant === 'concurrent'
  const selected = concurrent
    ? [
        'normal',
        'normal',
        'assertion',
        'assertion-cleanup',
        'unknown-import',
        'load',
        'after-import',
        'trace-omission',
        'trace-duplicate',
        'trace-unknown'
      ]
    : [variant === 'import' ? 'unknown-import' : variant, 'unknown-import']
  const children = await Promise.all(selected.map(childProbe))
  const reports = children.map(child => child.report),
    cleanups = reports.map(report => report.cleanup)
  assert.ok(cleanups.every(Boolean), 'HARNESS_PROBE_CLEANUP_NOT_REPORTED')
  const actual = {
    unique_tempdirs: new Set(cleanups.map(cleanup => cleanup.temp)).size === cleanups.length,
    all_registered_mounts_unmount_attempted: cleanups.every(
      cleanup => cleanup.registered === cleanup.unmount_attempts
    ),
    descriptors_equal_before: cleanups.every(cleanup => cleanup.descriptors_restored),
    tmp_removed: cleanups.every(cleanup => cleanup.temp_removed),
    unknown_import_fails: children.some(
      child =>
        child.report.variant === 'unknown-import' &&
        child.exit !== 0 &&
        /UNKNOWN_IMPORT/.test(child.report.error)
    ),
    error_exit_nonzero: children
      .filter(child => child.report.variant !== 'normal')
      .every(child => child.exit !== 0),
    primary_error_retained: children
      .filter(child => child.report.variant !== 'normal')
      .every(child => typeof child.report.error === 'string' && child.report.error.length > 0)
  }
  return {
    observations: { ...actual, predicates: actual, children },
    violations: Object.entries(trace.expected)
      .filter(([key, value]) => actual[key] !== value)
      .map(([predicate, expected]) => ({ predicate, expected, actual: actual[predicate] })),
    injection: {
      planned: selected,
      hit_count: children.filter(child => child.exit !== 0).length,
      sites: selected.filter(value => value !== 'normal')
    },
    cleanup: { children: cleanups },
    source_refs: []
  }
}
export { childProbe as runNegativeProbe }
if (process.argv[2] === '--probe') await probe(process.argv[3])
