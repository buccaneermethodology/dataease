import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { createDiagnosticHarness, drain, source, fixture } from '../../../../../../core/core-frontend/tests/quality/s051-diagnostic-cost/harness.mjs'

const out = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(out, '../../../../../..')
const require = createRequire(path.join(root, 'core/core-frontend/package.json'))
const { compile } = require('@vue/compiler-dom')
const report = { reviewer: '/root/s051_validator', results: [], errors: [], cleanups: [] }
let h, primary
try {
  h = await createDiagnosticHarness()
  const { api } = h
  api.copyMvpChartFilter(source(), true, 'allow', h.now)
  const t = api.beginMvpPasteObservation('target', 901)
  api.observeMvpPasteResponse(t, fixture())
  await drain(api)
  await h.toggle(true)
  const get = () => JSON.parse(h.hook.diagnostic.value)
  const receiverOff = api.registerMvpPasteReceiver('target', () => {})
  await drain(api)
  assert.equal(get().pasteReason, null)
  for (const role of h.hook.permissionRoles) {
    const before = h.snap()
    h.hook.permissions[role] = 'deny'
    await drain(api)
    assert.equal(get().permissions[role], 'deny')
    assert.equal(get().pasteReason, 'permission_denied')
    assert.equal(h.delta(before).observation_read_clone, 0)
    h.hook.permissions[role] = 'allow'
    await drain(api)
  }
  h.hook.diagnosticFields.value[0].deType = 7
  await drain(api)
  assert.equal(get().pasteReason, 'field_incompatible')
  h.hook.diagnosticFields.value[0].deType = 0
  await drain(api)
  h.hook.busy.value = true
  await drain(api)
  assert.equal(get().pasteReason, 'paste_busy')
  h.hook.busy.value = false
  receiverOff()
  await drain(api)
  assert.equal(get().pasteReason, 'preparation_unavailable')
  report.results.push({ id: 'V-C06-independent-reasons', verdict: 'pass', roles: 3, fields: true, busy: true, receiver: true })

  const raw = await readFile(path.join(root, 'core/core-frontend/src/custom-component/picture-group/Attr.vue'), 'utf8')
  const template = raw.match(/<details\s+v-if="enabled"[\s\S]*?<\/details>/)?.[0]
  assert.ok(template, 'REAL_PICTURE_ATTR_DETAILS')
  const render = new Function('Vue', compile(template, { mode: 'function', prefixIdentifiers: true }).code)(api)
  const node = type => ({ type, props: {}, children: [], parent: null })
  const renderer = api.createRenderer({
    createElement: node, createText: text => ({ ...node('#text'), text }), createComment: text => ({ ...node('#comment'), text }),
    setText: (n, text) => { n.text = text }, setElementText: (n, text) => { n.text = text; n.children = [] },
    patchProp: (n, key, _old, value) => { n.props[key] = value },
    insert(n, parent) { n.parent = parent; parent.children.push(n) },
    remove(n) { if (n.parent) n.parent.children.splice(n.parent.children.indexOf(n), 1); n.parent = null },
    parentNode: n => n.parent, nextSibling: () => null
  })
  let pictureHook
  const view = api.ref({ ...h.view.value, id: 'picture-target', type: 'picture-group', customFilter: { logic: 'and', items: [] } })
  const app = renderer.createApp({
    setup() {
      pictureHook = api.useChartFilterCopyMvp(view)
      return { enabled: pictureHook.enabled, diagnostic: pictureHook.diagnostic, t: x => x }
    }, render
  })
  const container = node('root')
  h.scope.mount(app, container)
  await drain(api)
  pictureHook.permission.value = 'allow'
  await drain(api)
  const detail = container.children.find(n => n.type === 'details')
  assert.ok(detail && !detail.props.open)
  const op = api.beginMvpPasteObservation('picture-target', 902)
  await drain(api)
  const before = h.snap()
  api.observeMvpPasteResponse(op, fixture())
  await drain(api)
  const counts = h.delta(before)
  const visible = detail.children.find(n => n.type === 'pre')?.text || ''
  assert.equal(counts.observation_read_clone, 1)
  assert.equal(counts.diagnostic_serialize, 1)
  assert.equal(JSON.parse(visible).queryObservation.responseData.rows.length, 4096)
  report.results.push({ id: 'V-Picture-folded-response', verdict: 'contract_counterexample', closed: true, counts, current_template: template, visible_payload_rows: 4096, observation_layer: '真实Attr原details模板/compiler-dom/真实hook/生产观测模块/Vue custom renderer；不是浏览器' })
  app.unmount()
} catch (error) {
  primary = error
  report.errors.push({ message: error.message, stack: error.stack })
} finally {
  if (h) {
    report.source_refs = h.source_refs
    try { report.cleanups.push(await h.cleanup(primary)) } catch (error) { primary = error; report.errors.push({ message: error.message }) }
  }
}
report.execution_ok = !primary
await writeFile(path.join(out, 'independent-probe-result-r001.json'), JSON.stringify(report, null, 2) + '\n')
console.log(JSON.stringify({ execution_ok: report.execution_ok, results: report.results, errors: report.errors }))
if (primary) process.exitCode = 2
