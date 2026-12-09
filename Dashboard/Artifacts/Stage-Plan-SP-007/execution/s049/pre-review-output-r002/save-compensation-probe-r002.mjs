import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import path from 'node:path'
const { createHarness, clone, deferred, drain } = await import(pathToFileURL(path.resolve('core/core-frontend/tests/quality/s048-lifecycle-save/harness.mjs')))
const rows = []
for (const order of ['ack-before-compensation', 'ack-after-compensation']) {
  const harness = await createHarness()
  let row
  try {
    const ctx = harness.setup()
    const oldFilter = { logic: 'and', items: [{ fieldId: 'city', enumValue: ['上海'] }] }
    const adoptedFilter = { logic: 'and', items: [{ fieldId: 'city', enumValue: ['北京'] }] }
    ctx.dv.canvasViewInfo['chart-target'] = { id: 'chart-target', type: 'table-info', render: 'antv', customFilter: clone(oldFilter) }
    const initial = ctx.api.canvasSaveWithCompletion(null, () => {})
    await initial.publicCompletion
    await initial.terminal
    assert.equal(ctx.dv.querySingleSelectLifecycleState().dirty, false)
    const canonical = ctx.dv.canvasViewInfo['chart-target']
    const oldReference = canonical.customFilter
    canonical.customFilter = clone(adoptedFilter)
    ctx.snapshot.recordSnapshotCache('calcData', 'chart-target')
    const afterOwnMark = clone(ctx.dv.querySingleSelectLifecycleState())
    const requestGate = deferred()
    const originalRequest = ctx.port.request
    let sent = false
    let wirePayload
    ctx.port.request = options => {
      if (options.url.endsWith('/updateCanvas')) {
        sent = true
        wirePayload = clone(options.data)
        return requestGate.promise
      }
      return originalRequest(options)
    }
    const save = ctx.api.canvasSaveWithCompletion(null, () => {})
    for (let round = 0; round < 12 && !sent; round++) await drain(ctx.api)
    assert.equal(sent, true, 'REAL_SAVE_REQUEST_NOT_SENT')
    const pending = clone(ctx.dv.querySingleSelectLifecycleState())
    const token = ctx.captures.at(-1).token
    assert.equal(token.editGeneration, afterOwnMark.editGeneration)
    let afterAck
    if (order === 'ack-before-compensation') {
      requestGate.resolve({ data: { status: 2 } })
      await save.publicCompletion
      const terminal = await save.terminal
      assert.equal(terminal.application, 'clean')
      afterAck = clone(ctx.dv.querySingleSelectLifecycleState())
      assert.equal(afterAck.dirty, false)
      // This executes the r002 documented policy branch: compensate owned document fields,
      // preserve the owner editGeneration/dirty after the save-fact change.
      canonical.customFilter = oldReference
      row = { order, pending, after_ack: afterAck, after_compensation: clone(ctx.dv.querySingleSelectLifecycleState()), terminal }
      assert.equal(row.after_compensation.dirty, false)
      assert.deepEqual(canonical.customFilter, oldFilter)
      row.fingerprint = 'ACKED_TEMPORARY_DOCUMENT_COMPENSATED_BUT_OWNER_STAYS_CLEAN'
    } else {
      canonical.customFilter = oldReference
      const afterCompensation = clone(ctx.dv.querySingleSelectLifecycleState())
      requestGate.resolve({ data: { status: 2 } })
      await save.publicCompletion
      const terminal = await save.terminal
      afterAck = clone(ctx.dv.querySingleSelectLifecycleState())
      assert.equal(terminal.application, 'none')
      assert.equal(afterAck.dirty, true)
      row = { order, pending, after_compensation: afterCompensation, after_ack: afterAck, terminal, fingerprint: 'REAL_CURRENT_INTENT_DIGEST_PREVENTS_POST_COMPENSATION_ACK_CLEAR' }
    }
    row.wire_filter = wirePayload.canvasViewInfo['chart-target'].customFilter
    row.current_filter = clone(canonical.customFilter)
    assert.deepEqual(row.wire_filter, adoptedFilter)
    assert.deepEqual(row.current_filter, oldFilter)
    row.execution_verdict = 'ok'
    row.evidence_layer = 'real Pinia/dvMain/snapshot/owner/canvasSaveWithCompletion; deferred request seam; documented candidate compensation policy replayed with direct owned-field restore; candidate coordinator not implemented or executed'
    rows.push(row)
  } finally {
    await harness.cleanup()
    if (row) row.cleanup = harness.scope.report
  }
}
await writeFile(new URL('./save-compensation-result-r002.json', import.meta.url), JSON.stringify({ schema_version: 's049_save_compensation_policy_probe_v1', rows, formal_cases_executed: 0, candidate_guard_executed: false }, null, 2) + '\n')
console.log(JSON.stringify({ execution: 'ok', rows: rows.length, fingerprints: rows.map(row => row.fingerprint) }))
