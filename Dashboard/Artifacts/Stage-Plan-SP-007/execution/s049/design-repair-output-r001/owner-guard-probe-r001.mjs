import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
const root = process.cwd()
const { createHarness, clone } = await import(pathToFileURL(path.join(root,
  'core/core-frontend/tests/quality/s048-lifecycle-save/harness.mjs')))
const rows = []
for (const event of ['capture', 'sent', 'unknown', 'success']) {
  const h = await createHarness()
  try {
    const ctx = h.setup()
    const initialSave = ctx.api.canvasSaveWithCompletion(null, () => {})
    await initialSave.publicCompletion
    await initialSave.terminal
    const capture = () => ctx.dv.captureQuerySingleSelectSave({
      componentData: clone(ctx.dv.componentData), canvasStyleData: clone(ctx.dv.canvasStyleData),
      canvasViewInfo: clone(ctx.dv.canvasViewInfo), appData: null, queryDesignOverlay: null,
      dvInfo: clone(ctx.dv.dvInfo), checkVersion: null, contentId: 'probe-content'
    })
    let token
    if (event !== 'capture') {
      const captured = capture()
      assert.equal(captured.ok, true)
      token = captured.token
    }
    const before = clone(ctx.dv.querySingleSelectLifecycleState())
    let result
    if (event === 'capture') result = capture()
    if (event === 'sent') result = ctx.dv.markQuerySingleSelectSaveSent(token)
    if (event === 'unknown') result = ctx.dv.settleQuerySingleSelectSave(token,
      { status: 'unknown', reason: 'controlled_transport' })
    if (event === 'success') result = ctx.dv.settleQuerySingleSelectSave(token,
      { status: 'success' }, token.intentDigest)
    const after = clone(ctx.dv.querySingleSelectLifecycleState())
    assert.equal(after.editGeneration, before.editGeneration)
    if (event === 'capture') assert.equal(after.pending.length, before.pending.length + 1)
    if (event === 'sent') assert.equal(result, true)
    if (event === 'unknown') assert.equal(after.outcomeUnknown.length, before.outcomeUnknown.length + 1)
    if (event === 'success') {
      assert.ok(after.lastAckSeq > before.lastAckSeq)
      assert.equal(after.dirty, false)
    }
    rows.push({ event, execution_verdict: 'ok', before, after,
      result: event === 'sent' ? result : { ok: result.ok, outcome: result.outcome || null },
      fingerprint: 'SAVE_FACT_CHANGED_WITHOUT_EDIT_GENERATION_CHANGE' })
  } finally {
    await h.cleanup()
    if (rows.at(-1)?.event === event) rows.at(-1).cleanup = h.scope.report
  }
}
await writeFile(new URL('./owner-guard-result-r001.json', import.meta.url),
  JSON.stringify({ schema_version: 's049_owner_guard_design_probe_v1', rows,
    evidence_layer: '真实Pinia/dvMain/owner/保存API wrapper，request为既有S048显式边界',
    candidate_recovery_executed: false }, null, 2) + '\n')
console.log(JSON.stringify({ execution: 'ok', rows: rows.length }))
