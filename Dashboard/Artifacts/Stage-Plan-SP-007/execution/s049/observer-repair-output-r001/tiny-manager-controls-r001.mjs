import assert from 'node:assert/strict'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

const frontend = process.cwd()
const moduleAt = name => import(pathToFileURL(path.join(frontend, 'tests/quality/s049-paste-reliability', name)).href)
const { createTinyManagerPort, installVendorMethod, loadG2Scope } = await moduleAt('resource-harness.mjs')
const { loadRegistry } = await moduleAt('registry.mjs')
const registry = await loadRegistry()
const evidence = registry.adapter_evidence.find(row => row.id === 'tinymce')
const loaded = await loadG2Scope()
const controls = []

async function control({ id, owner, partial = false, eventFault = false, successor = false }) {
  const windowEvents = new Map()
  const port = await createTinyManagerPort({
    eventPort: {
      addEventListener(name, callback) { windowEvents.set(name, callback) },
      removeEventListener(name, callback) { if (windowEvents.get(name) === callback) windowEvents.delete(name) }
    },
    eventFault(name) { if (eventFault && name === 'RemoveEditor') throw Error('CONTROLLED_REMOVE_EVENT') }
  })
  const create = async outcome => {
    const body = { isConnected: true }
    const editor = { id: 'same-editor-id', editorManager: port.manager, getBody: () => body }
    const vendor = await installVendorMethod(editor, 'tinymce', evidence, outcome, {
      ownerPhase: port.phase, identity: port.identity
    })
    port.manager.add(editor)
    return { editor, body, vendor }
  }
  const old = await create(partial ? 'partial-internal-throw' : 'normal-api-return')
  const scope = loaded.cleanup_api.createFilterPasteCleanupScope()
  let localAttempts = 0
  scope.add('rich:sdk', invocation => {
    invocation.enterVendor()
    if (owner === 'manager') old.editor.editorManager.remove(old.editor)
    else old.editor.remove()
  })
  scope.add('rich:later-local', () => localAttempts++)
  port.setPhase('first-owner-dispose')
  const before = scope.dispose()
  let next
  if (successor) next = await create('normal-api-return')
  port.setPhase('tiny-vue-unmount-manager')
  port.manager.remove(old.editor)
  port.setPhase('repeated-owner-dispose')
  const after = scope.dispose()
  const sdk = after.items.find(item => item.id === 'rich:sdk')
  assert.equal(sdk.attempts, 1)
  assert.equal(sdk.completion, partial || eventFault ? 'partial_unknown' : 'api_returned')
  assert.equal(localAttempts, 1)
  if (successor) {
    assert.equal(port.manager.get(next.editor.id), next.editor)
    assert.equal(next.vendor.records.entries, 0)
    assert.equal(next.body.isConnected, true)
    assert.equal(old.vendor.records.entries, 3)
  } else {
    assert.equal(port.registry().length, 0)
    assert.equal(old.vendor.records.entries, eventFault ? 0 : owner === 'manager' ? 1 : 2)
  }
  const result = {
    id, owner, partial, event_fault: eventFault, successor,
    before, after, local_attempts: localAttempts,
    old_api_entries: old.vendor.records.entries,
    old_body_entries: old.vendor.records.body_entries,
    old_entry_events: old.vendor.records.entry_events,
    new_api_entries: next?.vendor.records.entries ?? null,
    successor_same_id: next ? next.editor.id === old.editor.id : null,
    successor_distinct_object: next ? next.editor !== old.editor : null,
    successor_registered_identity: next ? port.identity(port.manager.get(next.editor.id)) : null,
    registry: port.registry(), manager_events: port.events,
    extracted_method_sha256: port.extracted_method_sha256,
    assertions: 'pass'
  }
  controls.push(result)
}

await control({ id: 'direct-normal-recursion', owner: 'direct' })
await control({ id: 'direct-save-fault-framework-reentry', owner: 'direct', partial: true })
await control({ id: 'manager-normal', owner: 'manager' })
await control({ id: 'manager-save-fault', owner: 'manager', partial: true })
await control({ id: 'manager-remove-event-fault', owner: 'manager', eventFault: true })
await control({ id: 'manager-save-fault-same-id-successor', owner: 'manager', partial: true, successor: true })
console.log(JSON.stringify({
  schema_version: 's049_supplementary_tiny_manager_observer_controls_v1',
  layer: '固定生产cleanup与真实Tiny Manager/Editor方法体，加明确registry/DOM/event seam；完整Tiny Vue和浏览器待独立运行',
  original_case_denominator_contribution: 0,
  assertions: 'pass', controls, cleanup_source_refs: loaded.source_refs
}, null, 2))
