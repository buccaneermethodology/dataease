import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
const { createHarness, clone, deferred, drain } = await import(pathToFileURL(path.resolve(
  'core/core-frontend/tests/quality/s048-lifecycle-save/harness.mjs')))
const tree = city => ({ logic: 'and', items: [{ type: 'item', fieldId: 'city', field: null,
  filterType: 'enum', term: '', value: null, enumValue: [city], subTree: null, valueType: null }] })
const facts = state => ({ pending: state.pending, unknown: state.outcomeUnknown,
  lastAckSeq: state.lastAckSeq, archivedAckSeqs: state.archivedAckSeqs,
  targetId: state.targetId, saveOrderUncertain: state.saveOrderUncertain })
const rows = []
const scenarios = ['async-ack-before', 'async-ack-after', 'sync-ack-before',
  'replacement-owner', 'pending-preserved', 'unknown-preserved', 'no-document-change']
for (const scenario of scenarios) {
  const h = await createHarness()
  let row
  try {
    const ctx = h.setup()
    ctx.dv.canvasViewInfo['chart-target'] = { id: 'chart-target', type: 'table-info', render: 'antv',
      customFilter: tree('上海') }
    const initial = ctx.api.canvasSaveWithCompletion(null, () => {})
    await initial.publicCompletion
    await initial.terminal
    const canonical = ctx.dv.canvasViewInfo['chart-target']
    const oldTree = canonical.customFilter
    canonical.customFilter = tree('北京')
    ctx.snapshot.recordSnapshotCache('calcData', 'chart-target')
    const operationOwner = ctx.dv.querySingleSelectLifecycleState().epoch
    const capture = () => ctx.dv.captureQuerySingleSelectSave({
      componentData: clone(ctx.dv.componentData), canvasStyleData: clone(ctx.dv.canvasStyleData),
      canvasViewInfo: clone(ctx.dv.canvasViewInfo), appData: null, queryDesignOverlay: null,
      dvInfo: clone(ctx.dv.dvInfo), checkVersion: null, contentId: 'probe-content'
    })
    let acknowledgedPayload, terminal, save, gate
    if (scenario.startsWith('async-')) {
      gate = deferred()
      const original = ctx.port.request
      let sent = false
      ctx.port.request = options => {
        if (options.url.endsWith('/updateCanvas')) {
          sent = true
          acknowledgedPayload = clone(options.data)
          return gate.promise
        }
        return original(options)
      }
      save = ctx.api.canvasSaveWithCompletion(null, () => {})
      for (let i = 0; i < 12 && !sent; i++) await drain(ctx.api)
      assert.equal(sent, true)
      if (scenario === 'async-ack-before') {
        gate.resolve({ data: { status: 2 } })
        await save.publicCompletion
        terminal = await save.terminal
        assert.equal(terminal.application, 'clean')
      }
    } else {
      const captured = capture()
      assert.equal(captured.ok, true)
      acknowledgedPayload = clone(captured.capture.payload)
      assert.equal(ctx.dv.markQuerySingleSelectSaveSent(captured.token), true)
      if (scenario === 'unknown-preserved') {
        ctx.dv.settleQuerySingleSelectSave(captured.token, { status: 'unknown', reason: 'controlled' })
      } else if (scenario !== 'pending-preserved') {
        terminal = ctx.dv.settleQuerySingleSelectSave(captured.token, { status: 'success' }, captured.capture.intentDigest)
        assert.equal(terminal.application, 'clean')
      }
    }
    if (scenario === 'replacement-owner') {
      ctx.dv.invalidateQuerySingleSelectSession()
      ctx.dv.updateCurDvInfo({ ...clone(ctx.dv.dvInfo), id: null, name: 'replacement', dataState: 'prepare' })
      ctx.dv.setComponentData([])
      ctx.dv.canvasViewInfo = { replacement: { id: 'replacement', customFilter: tree('深圳') } }
      const begun = ctx.dv.beginQuerySingleSelectSession({ resourceId: null, isTemplate: false,
        createInitCompleted: true, rootEmpty: true })
      assert.equal(begun.ok, true)
    }
    const before = clone(ctx.dv.querySingleSelectLifecycleState())
    const sameOwner = before.epoch === operationOwner
    const changedDocument = sameOwner && scenario !== 'no-document-change'
    // 仅回放拟定的补偿尾部政策。新事务guard/coordinator尚不存在。
    if (scenario !== 'no-document-change') canonical.customFilter = oldTree
    let compensationEdits = 0
    if (sameOwner && changedDocument) {
      ctx.dv.markQuerySingleSelectDocumentEdited()
      compensationEdits++
    }
    const after = clone(ctx.dv.querySingleSelectLifecycleState())
    assert.deepEqual(facts(after), facts(before))
    if (sameOwner && changedDocument) {
      assert.equal(compensationEdits, 1)
      assert.equal(after.editGeneration, before.editGeneration + 1)
      assert.equal(after.dirty, true)
    } else {
      assert.equal(compensationEdits, 0)
      assert.deepEqual(after, before)
    }
    if (scenario === 'replacement-owner') assert.deepEqual(ctx.dv.canvasViewInfo.replacement.customFilter, tree('深圳'))
    if (scenario === 'async-ack-after') {
      gate.resolve({ data: { status: 2 } })
      await save.publicCompletion
      terminal = await save.terminal
      assert.equal(terminal.application, 'none')
      assert.equal(ctx.dv.querySingleSelectLifecycleState().dirty, true)
    }
    row = { scenario, execution_verdict: 'ok', operation_owner: operationOwner, same_owner: sameOwner,
      changed_current_document: changedDocument, compensation_edits: compensationEdits,
      before_compensation: before, after_compensation: after,
      final_owner: clone(ctx.dv.querySingleSelectLifecycleState()), terminal,
      captured_filter: acknowledgedPayload.canvasViewInfo['chart-target'].customFilter,
      current_filter: sameOwner ? clone(canonical.customFilter) : clone(ctx.dv.canvasViewInfo.replacement.customFilter),
      fingerprint: sameOwner && changedDocument ? 'COMPENSATION_DOCUMENT_EDIT_ADVANCES_GENERATION_PRESERVES_SAVE_FACTS' :
        'NO_CURRENT_DOCUMENT_EDIT_NO_NEW_OWNER_MUTATION',
      evidence_layer: '真实Pinia/dvMain/snapshot/owner与既有保存API seam，直接补偿字段并调用现有mark回放r003尾部政策',
      candidate_coordinator_executed: false, natural_sync_http_interleaving_proven: false }
    rows.push(row)
  } finally {
    await h.cleanup()
    if (row) row.cleanup = h.scope.report
  }
}
await writeFile(new URL('./compensation-policy-result-r003.json', import.meta.url),
  JSON.stringify({ schema_version: 's049_r003_policy_probe_v1', rows, formal_traces_executed: 0 }, null, 2) + '\n')
console.log(JSON.stringify({ execution: 'ok', rows: rows.length }))
