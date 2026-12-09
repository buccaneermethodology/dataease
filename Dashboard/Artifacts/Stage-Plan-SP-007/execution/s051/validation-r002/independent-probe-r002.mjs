import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { createDiagnosticHarness, drain, source, fixture } from '../../../../../../core/core-frontend/tests/quality/s051-diagnostic-cost/harness.mjs'
const report = { reviewer: '/root/s051_validator', results: [], controls: [], cleanups: [], source_refs: [] }
for (const mutation of [null, 'gate', 'toggle']) {
  let h, failure
  try {
    h = await createDiagnosticHarness({ caller: 'picture', templateMutation: mutation })
    const { api } = h
    assert.equal(h.callerBinding.hook_input, 'pictureView')
    assert.match(h.callerBinding.actual_view_computed, /canvasViewInfo.value\[curComponent.value\?\.id\]/)
    api.copyMvpChartFilter(source(), true, 'allow', h.now)
    const token = api.beginMvpPasteObservation('target', 8801)
    await drain(api)
    const b = h.snap()
    api.observeMvpPasteResponse(token, fixture())
    await drain(api)
    await h.advance(h.now + 1000)
    const d = h.delta(b)
    assert.equal(d.observation_read_clone, 0, 'V2_FOLDED_READ_ZERO')
    assert.equal(d.diagnostic_serialize, 0, 'V2_FOLDED_SERIALIZE_ZERO')
    assert.equal(d.response_capture_clone, 1)
    assert.ok(!h.detail().children.some(n => n.type === 'pre'))
    const open = h.snap()
    await h.toggle(true)
    assert.equal(h.delta(open).observation_read_clone, 1, 'V2_OPEN_READ_ONCE')
    assert.equal(h.delta(open).diagnostic_serialize, 1, 'V2_OPEN_SERIALIZE_ONCE')
    assert.equal(JSON.parse(h.hook.diagnostic.value).queryObservation.responseData.rows.length, 4096)
    h.dv.canvasViewInfo.B = { ...h.view.value, id: 'B', customFilter: { logic: 'and', items: [] } }
    h.dv.curComponent = { id: 'B' }
    await drain(api)
    assert.equal(h.view.value.id, 'B', 'V2_REAL_PINIA_SELECTION')
    assert.equal(JSON.parse(h.hook.diagnostic.value).queryObservation, null)
    const comeback = h.snap()
    h.dv.curComponent = { id: 'target' }
    await drain(api)
    assert.equal(h.view.value.id, 'target')
    assert.equal(h.delta(comeback).observation_read_clone, 1)
    assert.equal(JSON.parse(h.hook.diagnostic.value).queryObservation.responseData.rows.length, 4096)
    report.results.push({ id: 'V2-picture-closed-open-real-pinia-switch', verdict: 'pass', folded: d, caller_binding: h.callerBinding, real_pinia_switch: true })
    await h.toggle(false)
    const next = h.snap()
    const payload = fixture(); payload.rows[0][0] = 'independent-new'
    api.observeMvpPasteResponse(token, payload)
    await drain(api)
    assert.equal(h.delta(next).observation_read_clone, 0)
    const reopen = h.snap()
    await h.toggle(true)
    assert.equal(h.delta(reopen).observation_read_clone, 1)
    assert.equal(JSON.parse(h.hook.diagnostic.value).queryObservation.responseData.rows[0][0], 'independent-new')
    h.app.unmount()
    assert.equal(h.timers.size, 0)
    assert.ok(api.getMvpFilterClipboard())
    report.results.push({ id: 'V2-picture-closed-revision-reopen-cleanup', verdict: 'pass', timers: 0, clipboard_preserved: true })
  } catch (e) { failure = e }
  finally {
    if (h) {
      report.source_refs.push(...h.source_refs)
      report.cleanups.push(await h.cleanup())
    }
  }
  if (mutation) {
    assert.ok(failure instanceof assert.AssertionError, 'V2_CONTROL_MUST_REACH_TARGET_ASSERTION')
    assert.match(failure.message, mutation === 'gate' ? /V2_FOLDED_READ_ZERO/ : /V2_OPEN_READ_ONCE/)
    report.controls.push({ mutation, classification: 'target_assertion_rejected', execution_ok: true, message: failure.message })
  } else if (failure) throw failure
}
report.source_refs = [...new Map(report.source_refs.map(r => [r.path, r])).values()]
report.execution_ok = true
await writeFile(path.join(path.dirname(fileURLToPath(import.meta.url)), 'independent-probe-result-r002.json'), JSON.stringify(report, null, 2) + '\n')
console.log(JSON.stringify({ execution_ok: true, results: report.results.map(x => x.id), controls: report.controls, cleanups: report.cleanups.map(x => ({ descriptor: x.descriptors_restored, temp: x.temp_removed, module: x.module_cache_removed, vue: x.vue_setters_restored, pinia: x.remaining_pinia_store_ids, errors: x.cleanup_errors })) }))
