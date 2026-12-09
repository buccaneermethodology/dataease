import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import { loadRegistry } from '../../../../../../core/core-frontend/tests/quality/s049-paste-reliability/registry.mjs'
import { createStoreHarness, drain } from '../../../../../../core/core-frontend/tests/quality/s049-paste-reliability/harness.mjs'
import { createRendererHarness } from '../../../../../../core/core-frontend/tests/quality/s049-paste-reliability/resource-harness.mjs'
import { createWrapperHarness } from '../../../../../../core/core-frontend/tests/quality/s049-paste-reliability/wrapper-traces.mjs'
import { generationState, compareGeneration } from '../../../../../../core/core-frontend/tests/quality/s049-paste-reliability/resource-traces.mjs'
import { recordBoundedRecoveryCheck, completeRecordedPredicates, applyPredicateApplicability, collectPolicyCoverage } from '../../../../../../core/core-frontend/tests/quality/s049-paste-reliability/observation-evidence.mjs'
const registry = await loadRegistry()
const rows = []
for (const [label, slotId, throughWrapper] of [
 ['renderer-g2-owned', 'g2-owned/resize-timer'],
 ['renderer-g2-legacy', 'g2-legacy/resize-timer'],
 ['renderer-s2', 's2/chart-destroy'],
 ['renderer-richtext', 'richtext/editor-remove'],
 ['renderer-picture', 'picture/carousel-interval'],
 ['renderer-l7', 'map/scene-destroy'],
 ['renderer-l7plot', 'map/view-destroy'],
 ['real-wrapper-and-thin-g2', 'g2-owned/resize-timer', true]
]) {
 let h, s
 try {
  const trace = registry.traces.find(value => value.parameters.slot_id === slotId)
  assert.ok(trace, label + ':TRACE_NOT_FOUND')
  const fixture = structuredClone(registry.materialized_fixtures[trace.fixture_id])
  let ready
  if (throughWrapper) {
   h = await createWrapperHarness(fixture)
   await h.run()
   s = h.children.at(-1)
   ready = { handle: s.handle }
   assert.equal(h.settlements.at(-1).ok, true)
  } else {
   h = await createStoreHarness(fixture)
   s = await createRendererHarness({ storeHarness: h, fixture })
   ready = await s.prepare()
   assert.equal(ready.ok, true)
   s.binding.current.value = { ...s.binding.current.value, phase: 'active' }
   await drain(h.api)
  }
  if (['g2', 'l7', 'l7plot', 's2'].includes(fixture.library)) s.resize()
  const before = generationState(s, ready)
  const normal = compareGeneration(before, generationState(s, ready), fixture)
  assert.equal(normal.unchanged, true, label + ':NORMAL_NOT_PRESERVED')
  const activeTimers = before.timers.filter(([, , captured]) => captured.running === true)
  const stopped = []
  for (const [name, handle, captured] of activeTimers) {
   assert.equal(captured.running, true)
   if (handle._repeat) clearInterval(handle)
   else clearTimeout(handle)
   const after = generationState(s, ready)
   const compared = compareGeneration(before, after, fixture)
   assert.equal(after.timers.find(([key]) => key === name)?.[1], handle)
   assert.equal(captured.running, true, 'CAPTURED_RUNNING_CHANGED')
   assert.equal(compared.checks['timer_running_' + name], false)
   assert.equal(compared.unchanged, false)
   stopped.push({ name, same_identity: true, captured_running: captured.running,
     actual_destroyed: handle._destroyed, compared })
  }
  rows.push({ label, trace_id: trace.id, execution: 'ok', normal,
   timers: before.timers.map(([name,,captured])=>({name,...captured})), stopped,
   applicability: activeTimers.length ? 'actual_running_timer_exercised' : 'no_running_timer_created_in_this_prepared_state',
   source_refs: s.source_refs })
 } catch (error) { rows.push({ label, execution: 'error', error: error.stack }) }
 finally { if (h) await h.cleanup() }
}
const u02 = registry.traces.filter(value => value.case_id === 'S049-U02')
const policy = []
for (const [name, evidence, expected] of [
 ['bounded-terminal', { attempts: 2, finite_limit: 2, pending_recovery: 0, terminal: true, unbounded_schedule: false }, 'pass'],
 ['over-budget', { attempts: 3, finite_limit: 2, pending_recovery: 0, terminal: true, unbounded_schedule: false }, 'fail'],
 ['unbounded-schedule', { unbounded_schedule: true }, 'fail'],
 ['missing-bound', { attempts: 2, terminal: true, pending_recovery: 0, unbounded_schedule: false }, 'not_observed'],
 ['invalid-count', { attempts: -1, finite_limit: 2, pending_recovery: 0, terminal: true, unbounded_schedule: false }, 'not_observed']
]) {
 const observed = u02.map(trace => {
  const observations = {}, violations = []
  recordBoundedRecoveryCheck(observations, violations, { ...evidence })
  const result = applyPredicateApplicability(trace, completeRecordedPredicates(trace, { observations, violations }))
  const original = result.predicate_results.find(value => value.predicate === 'infinite_recovery_promised')
  assert.equal(original.status, expected)
  return { ...result, id: trace.id, case_id: trace.case_id,
    run_id: 'synthetic-collector-control-' + name, test_source_fingerprint: 'synthetic-control-only' }
 })
 const coverage = collectPolicyCoverage(registry, u02, observed)
 const infinite = coverage.entries.find(value => value.predicate === 'infinite_recovery_promised')
 assert.equal(infinite.status, expected)
 policy.push({ name, synthetic_collector_control_only: true, evidence, infinite,
  original_predicates: observed.map(row=>({trace_id:row.id,predicate:row.predicate_results.find(value=>value.predicate==='infinite_recovery_promised')})) })
}
assert.ok(rows.filter(row=>row.stopped?.length).length >= 3, 'ACTUAL_TIMER_CONTROLS_TOO_FEW')
assert.ok(rows.every(row=>row.execution==='ok'))
await writeFile(new URL('./observer-controls-r001.json', import.meta.url), JSON.stringify({ rows, policy, all_expected: true }, null, 2)+'\n')
console.log(JSON.stringify({ all_expected: true, families: rows.length, actual_timer_controls: rows.reduce((sum,row)=>sum+row.stopped.length,0), policy_controls:policy.length }))
