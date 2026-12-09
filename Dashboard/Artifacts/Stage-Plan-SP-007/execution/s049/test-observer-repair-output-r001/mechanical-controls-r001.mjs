import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import { evaluatePredicates, completeRecordedPredicates, applyPredicateApplicability } from '../../../../../../core/core-frontend/tests/quality/s049-paste-reliability/observation-evidence.mjs'
import { createControlledClock } from '../../../../../../core/core-frontend/tests/quality/s049-paste-reliability/controlled-clock.mjs'
import { loadRegistry } from '../../../../../../core/core-frontend/tests/quality/s049-paste-reliability/registry.mjs'
import { runResourceTrace } from '../../../../../../core/core-frontend/tests/quality/s049-paste-reliability/resource-traces.mjs'
const rows = []
const trace = { case_id: 'mechanical-control', parameters: {}, expected: { real: true, missing: true } }
const evaluation = applyPredicateApplicability(trace, completeRecordedPredicates(trace, { observations: { real: false }, violations: [] }))
assert.equal(evaluation.predicate_results[0].status, 'fail')
assert.equal(evaluation.violations.length, 1)
assert.equal(evaluation.applicable_observation_gaps.length, 1)
assert.equal(evaluatePredicates({ max_retryable_attempts: 2 }, { max_retryable_attempts: 1 }).violations.length, 0)
rows.push({ control: 'tri-state-and-failure-propagation', evaluation })
const clock = createControlledClock()
let calls = 0
const handle = clock.schedule(() => calls++, 10000, 'real-deadline-control')
await clock.advanceTo(9999, async () => {})
assert.equal(calls, 0)
await clock.advanceTo(10000, async () => {})
assert.equal(calls, 1)
await clock.advanceTo(20000, async () => {})
assert.equal(calls, 1)
assert.equal(clock.controls(500), false)
assert.equal(clock.owns(handle), true)
const cleared = clock.schedule(() => calls++, 12000, 'cancel-control')
clock.clear(cleared)
await clock.advanceTo(32000, async () => {})
assert.equal(calls, 1)
rows.push({ control: 'clock-before-at-deadline-once-and-cancel', actual: clock.snapshot() })
const registry = await loadRegistry()
for (const trace of registry.traces.filter(value => value.parameters.slot_id === 'picture/carousel-interval')) {
 for (const mutation of [undefined, 'dispose', 'recreate-timer']) {
  const result = await runResourceTrace(trace, structuredClone(registry.materialized_fixtures[trace.fixture_id]), registry, mutation ? { picture_successor_mutation: mutation } : {})
  const observed = result.observations.picture_successor
  assert.equal(Object.keys(observed.checks).length, 9)
  assert.equal(observed.unchanged, !mutation)
  assert.equal(result.observations.no_new_generation_mutation, !mutation)
  assert.equal(result.violations.some(item => item.predicate === 'no_new_generation_mutation'), !!mutation)
  rows.push({ control: 'picture-nine-predicates', trace_id: trace.id, mutation: mutation || 'normal', observed, cleanup: result.cleanup })
 }
}
await writeFile(new URL('./mechanical-controls-r001.json', import.meta.url), JSON.stringify({ all_expected: true, rows }, null, 2) + '\n')
console.log(JSON.stringify({ all_expected: true, controls: rows.length }))
