import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import path from 'node:path'
const { createHarness, clone } = await import(pathToFileURL(path.resolve('core/core-frontend/tests/quality/s048-lifecycle-save/harness.mjs')))
const harness = await createHarness()
let report
try {
  const ctx = harness.setup()
  const oldFilter = { logic: 'and', items: [{ fieldId: 'city', enumValue: ['上海'] }] }
  const temporaryFilter = { logic: 'and', items: [{ fieldId: 'city', enumValue: ['北京'] }] }
  ctx.dv.canvasViewInfo['chart-target'] = { id: 'chart-target', type: 'table-info', render: 'antv', customFilter: clone(oldFilter) }
  const initial = ctx.api.canvasSaveWithCompletion(null, () => {})
  await initial.publicCompletion
  await initial.terminal
  const canonical = ctx.dv.canvasViewInfo['chart-target']
  const oldReference = canonical.customFilter
  // All operations from own mark through compensation run in one synchronous call stack.
  canonical.customFilter = clone(temporaryFilter)
  ctx.snapshot.recordSnapshotCache('calcData', 'chart-target')
  const captured = ctx.dv.captureQuerySingleSelectSave({
    componentData: clone(ctx.dv.componentData), canvasStyleData: clone(ctx.dv.canvasStyleData),
    canvasViewInfo: clone(ctx.dv.canvasViewInfo), appData: null, queryDesignOverlay: null,
    dvInfo: clone(ctx.dv.dvInfo), checkVersion: null, contentId: 'probe-content'
  })
  assert.equal(captured.ok, true)
  assert.equal(ctx.dv.markQuerySingleSelectSaveSent(captured.token), true)
  const beforeAck = clone(ctx.dv.querySingleSelectLifecycleState())
  const outcome = ctx.dv.settleQuerySingleSelectSave(captured.token, { status: 'success' }, captured.capture.intentDigest)
  assert.equal(outcome.application, 'clean')
  const afterAck = clone(ctx.dv.querySingleSelectLifecycleState())
  canonical.customFilter = oldReference
  const afterCompensation = clone(ctx.dv.querySingleSelectLifecycleState())
  assert.equal(afterCompensation.dirty, false)
  assert.deepEqual(captured.capture.payload.canvasViewInfo['chart-target'].customFilter, temporaryFilter)
  assert.deepEqual(canonical.customFilter, oldFilter)
  report = { schema_version: 's049_sync_owner_ack_policy_probe_v1', execution_verdict: 'ok', fingerprint: 'DECLARED_SYNC_ACK_THEN_COMPENSATION_PRESERVES_FALSE_CLEAN', before_ack: beforeAck, after_ack: afterAck, after_compensation: afterCompensation, outcome, acknowledged_capture_filter: captured.capture.payload.canvasViewInfo['chart-target'].customFilter, compensated_current_filter: clone(canonical.customFilter), evidence_layer: 'real Pinia/dvMain/snapshot/owner; controlled synchronous owner ACK event explicitly declared in r002 U01 scope; direct field compensation replays r002 policy; no real remote save or candidate coordinator execution', natural_async_ack_interleaving_proven: false, formal_cases_executed: 0 }
} finally {
  await harness.cleanup()
  if (report) report.cleanup = harness.scope.report
}
await writeFile(new URL('./sync-owner-ack-result-r002.json', import.meta.url), JSON.stringify(report, null, 2) + '\n')
console.log(JSON.stringify({ execution: 'ok', fingerprint: report.fingerprint }))
