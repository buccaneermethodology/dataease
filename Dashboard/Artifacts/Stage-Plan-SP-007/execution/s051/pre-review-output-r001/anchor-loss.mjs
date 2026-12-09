import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createHash } from 'node:crypto'

const out = path.dirname(fileURLToPath(import.meta.url))
const mode = process.argv.includes('--mode=red') ? 'red' : 'baseline'
const root = path.resolve(out, '../../../../../..')
const frontend = path.join(root, 'core/core-frontend')
const require = createRequire(path.join(frontend, 'package.json'))
const { compile } = require('@vue/compiler-dom')
const { createStoreHarness, drain } = await import(path.join(frontend, 'tests/quality/s049-paste-reliability/harness.mjs'))
const count = { clipboard_read_clone: 0, observation_read_clone: 0, response_capture_clone: 0, diagnostic_serialize: 0 }
const prior = Object.getOwnPropertyDescriptor(globalThis, '__s051Probe')
globalThis.__s051Probe = count
const instrumentSource = (name, raw) => {
  const replaceOnce = (from, to) => {
    assert.equal(raw.split(from).length, 2, 'INSTRUMENT_ANCHOR:' + name + ':' + from)
    raw = raw.replace(from, to)
  }
  if (name.endsWith('/mvp-chart-filter-copy.ts')) {
    replaceOnce('return freeze(cloneDeep(MISSING_ANCHOR))', 'globalThis.__s051Probe.clipboard_read_clone++; return freeze(cloneDeep(clip))')
    replaceOnce('return pasteObservation?.targetId === targetId ? cloneDeep(pasteObservation) : null', 'return pasteObservation?.targetId === targetId ? (globalThis.__s051Probe.observation_read_clone++, cloneDeep(pasteObservation)) : null')
    replaceOnce('observation.responseData = cloneDeep(data)', 'globalThis.__s051Probe.response_capture_clone++; observation.responseData = cloneDeep(data)')
  }
  if (name.endsWith('/useChartFilterCopyMvp.ts')) {
    replaceOnce('return JSON.stringify(', 'globalThis.__s051Probe.diagnostic_serialize++; return JSON.stringify(')
  }
  return raw
}
let harness, app
const results = []
const report = { schema_version: 's051_design_probe_v1', node: process.version, observation_layer: 'real Vue + production hook/modules + exact editor details template fragment; custom renderer/platform seams; no browser DOM/backend', fixture: { rows: 4096, columns: 8, seed: 's051-fixed-r001' }, execution_ok: false, results }
try {
  harness = await createStoreHarness(undefined, { instrumentSource })
  const { api, dv, port } = harness
  let now = 1000, sequence = 0
  const timers = new Map()
  const setTimer = (fn, delay, repeat) => { const id = ++sequence; timers.set(id, { fn, delay, repeat, due: now + delay }); return id }
  globalThis.performance = { now: () => now }
  globalThis.window = { setInterval: (fn, delay) => setTimer(fn, delay, true), clearInterval: id => timers.delete(id), setTimeout: (fn, delay) => setTimer(fn, delay, false), clearTimeout: id => timers.delete(id) }
  const advance = async target => {
    let iterations = 0
    while (true) {
      const next = [...timers].filter(([, t]) => t.due <= target).sort((a, b) => a[1].due - b[1].due)[0]
      if (!next) break
      assert.ok(++iterations < 20000, 'TIMER_SPIN')
      const [id, timer] = next
      now = timer.due
      if (timer.repeat) timer.due += timer.delay; else timers.delete(id)
      timer.fn()
      await drain(api)
    }
    now = target
    await drain(api)
  }
  const rawEditor = await readFile(path.join(frontend, 'src/views/chart/components/editor/index.vue'), 'utf8')
  const match = rawEditor.match(/<details\s+v-if="filterCopyEnabled"[\s\S]*?<\/details>/)
  assert.ok(match, 'EXACT_EDITOR_DETAILS_TEMPLATE')
  report.template_sha256 = createHash('sha256').update(match[0]).digest('hex')
  report.template = match[0]
  const render = new Function('Vue', compile(match[0], { mode: 'function', prefixIdentifiers: true }).code)(api)
  const node = (type, text = '') => ({ type, text, props: {}, children: [], parent: null })
  const renderer = api.createRenderer({
    createElement: type => node(type), createText: text => node('#text', text), createComment: text => node('#comment', text),
    setText: (n, text) => { n.text = text }, setElementText: (n, text) => { n.text = text; n.children = [] },
    patchProp: (n, key, _before, value) => { n.props[key] = value },
    insert(n, parent, anchor = null) { if (n.parent) { const i = n.parent.children.indexOf(n); if (i >= 0) n.parent.children.splice(i, 1) }; n.parent = parent; const i = anchor ? parent.children.indexOf(anchor) : -1; parent.children.splice(i < 0 ? parent.children.length : i, 0, n) },
    remove(n) { if (n.parent) n.parent.children.splice(n.parent.children.indexOf(n), 1); n.parent = null },
    parentNode: n => n.parent, nextSibling: n => n.parent?.children[n.parent.children.indexOf(n) + 1] || null
  })
  dv.dvInfo.id = 'resource'
  dv.editMode = 'edit'
  const view = api.ref({ id: 'target', tableId: 'dataset', type: 'bar', render: 'antv', customFilter: { logic: 'and', items: [] } })
  let hook
  app = renderer.createApp({ setup() { hook = api.useChartFilterCopyMvp(view); return { filterCopyEnabled: hook.enabled, filterCopyDiagnostic: hook.diagnostic, t: x => x } }, render })
  const container = node('root')
  app.mount(container)
  await drain(api)
  hook.permission.value = 'allow'
  const source = { tableId: 'dataset', fields: [{ id: 'city', deType: 0 }], fieldsReady: true, tree: { logic: 'and', items: [{ type: 'item', fieldId: 'city', filterType: 'enum', enumValue: ['北京'], subTree: null }] } }
  assert.equal(api.copyMvpChartFilter(source, true, 'allow', now), null, 'COPY_SETUP')
  const response = { rows: Array.from({ length: 4096 }, (_, r) => Array.from({ length: 8 }, (_, c) => `s051-${r}-${c}`)), extra: [0, null, false] }
  report.fixture.sha256 = createHash('sha256').update(JSON.stringify(response)).digest('hex')
  const token = api.beginMvpPasteObservation('target', 1)
  api.observeMvpPasteQuery(token, 'queried', view.value)
  api.observeMvpPasteResponse(token, response)
  api.settleMvpPasteObservation(token, { ok: true })
  await drain(api)
  const snap = () => ({ ...count })
  const delta = before => Object.fromEntries(Object.entries(count).map(([k,v]) => [k,v-before[k]]))
  const before = snap()
  await advance(now + 1000)
  const folded = delta(before)
  const details = container.children.find(n => n.type === 'details')
  assert.ok(details, 'REAL_TEMPLATE_RENDERED')
  assert.equal(Boolean(details.props.open), false, 'DETAILS_FOLDED')
  results.push({ case_id: 'S051-C01', phase: 'folded_no_revision_1000ms', counts: folded, expected: { observation_read_clone: 0, diagnostic_serialize: 0 }, actual_failure_fingerprint: folded.observation_read_clone > 0 && folded.diagnostic_serialize > 0 ? 'FOLDED_DIAGNOSTIC_RECLONED_AND_SERIALIZED_WITHOUT_REVISION' : null, verdict: folded.observation_read_clone === 0 && folded.diagnostic_serialize === 0 ? 'pass' : 'expected_red' })
  const captureBefore = count.response_capture_clone
  const pending = api.beginMvpPasteObservation('target', 2)
  api.observeMvpPasteResponse(pending, response)
  response.rows[0][0] = 'mutated-input'
  const readsBefore = count.observation_read_clone
  const read = api.getMvpPasteObservation('target')
  assert.notEqual(read.responseData.rows[0][0], 'mutated-input', 'CAPTURE_ISOLATION')
  read.responseData.rows[0][0] = 'mutated-output'
  assert.notEqual(api.getMvpPasteObservation('target').responseData.rows[0][0], 'mutated-output', 'GETTER_ISOLATION')
  assert.equal(count.response_capture_clone - captureBefore, 1)
  assert.equal(count.observation_read_clone - readsBefore, 2, 'OBSERVATION_COUNTER_POSITIVE_CONTROL')
  results.push({ case_id: 'S051-C07', phase: 'required_capture_and_public_getter_isolation', verdict: 'pass', response_capture_clone: 1 })
  const clipboard = api.getMvpFilterClipboard()
  now = clipboard.createdAt + 1800000 - 1
  assert.ok(api.getMvpFilterClipboard(), 'BEFORE_TTL')
  now = clipboard.createdAt + 1800000
  assert.equal(api.getMvpFilterClipboard(), null, 'AT_TTL')
  results.push({ case_id: 'S051-C03', phase: 'public_getter_TTL_before_and_exact', verdict: 'pass' })
  for (const timer of timers.values()) timer.due = now + timer.delay
  assert.equal(api.copyMvpChartFilter(source, true, 'allow', now), null)
  await drain(api)
  port.cache.set('user.token', 'synthetic-cache-only-drift')
  await advance(now + 250)
  assert.equal(api.getMvpFilterClipboard(), null, 'CACHE_ONLY_DRIFT_INVALIDATES')
  results.push({ case_id: 'S051-C04', phase: 'cache_only_identity_drift_250ms', verdict: 'pass' })
  app.unmount(); app = null
  assert.equal(timers.size, 0, 'HOOK_TIMERS_REMOVED')
  results.push({ case_id: 'S051-C09', phase: 'panel_unmount_timer_cleanup', verdict: 'pass' })
  report.execution_ok = true
  if (mode === 'red' && results.some(x => x.verdict === 'expected_red')) process.exitCode = 1
  report.expected_red_count = results.filter(x => x.verdict === 'expected_red').length
  report.source_refs = harness.source_refs
} catch (error) {
  report.error = { message: error.message, stack: error.stack }
  process.exitCode = 2
} finally {
  try { app?.unmount(); if (harness) report.cleanup = await harness.cleanup() } catch (error) { report.cleanup_error = error.message; process.exitCode = 2 }
  if (prior) Object.defineProperty(globalThis, '__s051Probe', prior); else delete globalThis.__s051Probe
  await writeFile(path.join(out, 'anchor-loss-result-' + mode + '.json'), JSON.stringify(report, null, 2) + '\n')
}
console.log(JSON.stringify({ execution_ok: report.execution_ok, expected_red_count: report.expected_red_count, results, error: report.error?.message, cleanup_error: report.cleanup_error }))
