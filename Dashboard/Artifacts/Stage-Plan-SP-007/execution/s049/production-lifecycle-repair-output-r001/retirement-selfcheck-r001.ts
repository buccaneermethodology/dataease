import assert from 'node:assert/strict'
import {
  createFilterPasteCleanupScope,
  mergeFilterPasteCleanupReports,
  runFilterPasteRetirement,
  retireFilterPasteHandle,
  __inspectRetirement
} from '@/custom-component/filter-copy/mvp-filter-paste-cleanup'

const checks: string[] = []
const flush = async () => { await Promise.resolve(); await Promise.resolve(); await Promise.resolve() }
{
  let entries = 0
  let releases = 0
  const fault = new Error('known-before-helper')
  const handle = { dispose() { releases++ } }
  const first = runFilterPasteRetirement(handle, () => {
    entries++
    if (entries === 1) throw fault
    return retireFilterPasteHandle(handle)
  })
  assert.equal(first.retirement?.handleEntries, 0)
  assert.equal(first.items[0].completion, 'retryable_failed')
  await flush()
  const final = retireFilterPasteHandle(handle)!
  assert.equal(entries, 2)
  assert.equal(releases, 1)
  assert.equal(final.retirement?.attempts, 2)
  assert.equal(final.terminal, true)
  assert.equal(__inspectRetirement(handle).firstError, fault)
  assert.equal(__inspectRetirement(handle).invoke, null)
  assert.equal(__inspectRetirement(handle).listeners, 0)
  checks.push('known call-before fault retries exactly once with the same handle')
}
{
  let entries = 0
  let releases = 0
  let terminals = 0
  const handle = { dispose() { releases++ } }
  runFilterPasteRetirement(handle, () => { entries++; throw new Error('persistent-before-helper') }, () => { terminals++ })
  await flush()
  runFilterPasteRetirement(handle, () => { throw new Error('must-not-replace-original-thunk') })
  assert.equal(entries, 2)
  assert.equal(releases, 0)
  assert.equal(terminals, 1)
  const final = retireFilterPasteHandle(handle)!
  assert.equal(final.items[0].completion, 'exhausted')
  assert.equal(final.retirement?.attempts, 2)
  assert.equal(__inspectRetirement(handle).invoke, null)
  checks.push('persistent call-before fault exhausts the two-round budget')
}
{
  let entries = 0
  const fault = new Error('entered-opaque-handle')
  const handle = { dispose() { entries++; throw fault } }
  runFilterPasteRetirement(handle, () => retireFilterPasteHandle(handle))
  await flush()
  const final = retireFilterPasteHandle(handle)!
  assert.equal(entries, 1)
  assert.equal(final.items[0].completion, 'partial_unknown')
  assert.equal(final.retirement?.attempts, 1)
  assert.equal(__inspectRetirement(handle).firstError, fault)
  assert.equal(__inspectRetirement(handle).invoke, null)
  checks.push('entered handle throw remains unknown and is never blindly replayed')
}
{
  const scope = createFilterPasteCleanupScope()
  let vendor = 0
  let local = 0
  let delegates = 0
  scope.add('actual-child:sdk', invocation => { invocation.enterVendor(); vendor++; throw new Error('vendor-partial') })
  scope.add('actual-child:local', () => { local++; if (local === 1) throw new Error('local-once') })
  const handle = { dispose() { delegates++; return scope.dispose() } }
  runFilterPasteRetirement(handle, () => retireFilterPasteHandle(handle))
  await flush()
  const final = retireFilterPasteHandle(handle)!
  assert.equal(vendor, 1)
  assert.equal(local, 2)
  assert.equal(delegates, 2)
  assert.equal(final.retirement?.childReport?.items.find(item => item.id === 'actual-child:sdk')?.completion, 'partial_unknown')
  assert.equal(final.retirement?.childReport?.items.find(item => item.id === 'actual-child:local')?.completion, 'released')
  assert.equal(final.retirement?.attempts, 2)
  assert.equal(final.terminal, true)
  checks.push('returned child retry advances first-party resources while SDK unknown keeps its own budget')
}
{
  let entries = 0
  let reentrant
  const handle = { dispose() {
    entries++
    reentrant = runFilterPasteRetirement(handle, () => retireFilterPasteHandle(handle))
    return { liveness: 'invalidated', terminal: true, inProgress: false, items: [] }
  } }
  runFilterPasteRetirement(handle, () => retireFilterPasteHandle(handle))
  await flush()
  assert.equal(entries, 1)
  assert.equal(reentrant.inProgress, true)
  assert.equal(__inspectRetirement(handle).invoke, null)
  checks.push('same-handle reentrancy observes in-progress without recursion')
}
{
  let firstThunk = 0
  let otherThunk = 0
  let releases = 0
  const handle = { dispose() { releases++ } }
  runFilterPasteRetirement(handle, () => { firstThunk++; if (firstThunk === 1) throw new Error('first'); return retireFilterPasteHandle(handle) })
  runFilterPasteRetirement(handle, () => { otherThunk++; return retireFilterPasteHandle(handle) })
  await flush()
  assert.equal(firstThunk, 2)
  assert.equal(otherThunk, 0)
  assert.equal(releases, 1)
  assert.equal(__inspectRetirement(handle).attempts, 2)
  checks.push('another handle/unmount caller shares the original identity and budget')
}
{
  let releases = 0
  const first = { key: 'same-id', dispose() { releases++ } }
  const second = { key: 'same-id', dispose() { releases++ } }
  runFilterPasteRetirement(first, () => retireFilterPasteHandle(first))
  runFilterPasteRetirement(second, () => retireFilterPasteHandle(second))
  assert.equal(releases, 2)
  assert.equal(__inspectRetirement(first).attempts, 1)
  assert.equal(__inspectRetirement(second).attempts, 1)
  checks.push('same textual ID with a successor handle has an independent budget')
}
{
  const saved = console.warn
  let entries = 0
  let releases = 0
  const handle = { dispose() { releases++ } }
  try {
    console.warn = () => { throw new Error('reporter-fault') }
    runFilterPasteRetirement(handle, () => { entries++; if (entries === 1) throw new Error('before'); return retireFilterPasteHandle(handle) })
    await flush()
  } finally { console.warn = saved }
  assert.equal(releases, 1)
  assert.equal(entries, 2)
  checks.push('reporter failure cannot prevent the finite final round')
}
for (const failure of ['once', 'persistent', 'entered']) {
  let prefixCalls = 0
  let effects = 0
  let resolveChild
  const timers: Array<() => void> = []
  const child = new Promise(resolve => { resolveChild = resolve })
  const handle = { dispose() { effects++; if (failure === 'entered') throw new Error('opaque-after-entry') } }
  const controlledHelper = (owned: typeof handle) => {
    prefixCalls++
    if (failure === 'persistent' || (failure === 'once' && prefixCalls === 1)) throw new Error('late-ready-before-helper')
    return retireFilterPasteHandle(owned)
  }
  const factory = new Function('runFilterPasteRetirement', 'retireFilterPasteHandle', 'createFilterPasteCleanupScope', 'mergeFilterPasteCleanupReports', 'child', 'timers', globalThis.__s049ThinFactorySource)
  const actual = factory(runFilterPasteRetirement, controlledHelper, createFilterPasteCleanupScope, mergeFilterPasteCleanupReports, child, timers)
  const waiting = actual.prepareFilterPaste({}, {}, () => true)
  actual.unmount()
  assert.equal((await waiting).ok, false)
  resolveChild({ ok: true, handle })
  await flush()
  await flush()
  const final = retireFilterPasteHandle(handle)!
  assert.equal(prefixCalls, failure === 'entered' ? 1 : 2)
  assert.equal(effects, failure === 'persistent' ? 0 : 1)
  assert.equal(final.items[0].completion, failure === 'persistent' ? 'exhausted' : failure === 'entered' ? 'partial_unknown' : 'api_returned')
  assert.equal(__inspectRetirement(handle).invoke, null)
  checks.push(`actual FilterPasteRenderer late-ready after unmount ${failure}`)
}
console.log(JSON.stringify({ layer: 'real cleanup module plus actual Thin prepare/retire/unmount callbacks with controlled child boundary and read-only private inspection', checks, result: 'pass' }))
