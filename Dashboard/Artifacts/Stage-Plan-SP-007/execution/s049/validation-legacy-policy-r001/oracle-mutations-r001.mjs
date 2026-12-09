import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const output = path.dirname(fileURLToPath(import.meta.url))
const derivation = JSON.parse(await fs.readFile(path.join(output, 'independent-derivation-r001.json'), 'utf8'))
const helper = JSON.parse(await fs.readFile(path.join(output, 'helper-reference-control-result-r001.json'), 'utf8'))
const reentrant = JSON.parse(await fs.readFile(path.join(output, 'hv-reference-control-result-r001.json'), 'utf8'))
const clone = value => structuredClone(value)
const completed = report => report.items.filter(item => item.id !== 'g2:sdk').map(item => item.completion).sort()
const transcriptFor = id => {
  const simple = id.startsWith('G2OWN-')
  if (simple) {
    const row = helper.results.find(row => row.id === id)
    return {
      id, registrations: row.registrations.map(registration => ({ id: registration.id, attempts: registration.calls, errors: registration.errors })).sort((a, b) => a.id.localeCompare(b.id)),
      batches: row.notificationBatches, cleanupErrors: row.cleanupErrorIds,
      projection: row.projected, multiplicity: row.multiplicity,
      completions: completed(row.finalReport), terminal: row.finalReport.terminal,
      sdkAttempts: row.finalReport.items.find(item => item.id === 'g2:sdk').attempts,
      sdkCalls: row.multiplicity.destroy
    }
  }
  const row = reentrant.results.find(row => row.id === id).actual
  return {
    id, registrations: row.trace.registrations.map(registration => ({ id: registration.id, attempts: registration.attempts, errors: registration.errorsPerAttempt })).sort((a, b) => a.id.localeCompare(b.id)),
    batches: row.notificationBatches, cleanupErrors: row.resultCleanupErrors,
    replacementReturn: row.replacementReturn, nestedReturns: row.nestedReturns,
    callbackEvents: row.events, completions: completed(row.finalReport), terminal: row.finalReport.terminal,
    sdkAttempts: row.finalReport.items.find(item => item.id === 'g2:sdk').attempts,
    sdkCalls: row.counts.destroy
  }
}
function check(proof, transcript) {
  const expectedRegistrations = proof.registrations.map(registration => ({ id: registration.id, attempts: registration.attempts, errors: registration.errors_per_attempt })).sort((a, b) => a.id.localeCompare(b.id))
  assert.deepEqual(transcript.registrations, expectedRegistrations)
  assert.deepEqual(transcript.batches, proof.raw_notification_batches || proof.all_raw_notification_batches)
  assert.deepEqual(transcript.cleanupErrors, proof.result_cleanup_errors)
  assert.deepEqual(transcript.completions, proof.registrations.map(registration => registration.completion).sort())
  assert.equal(transcript.terminal, true)
  assert.equal(transcript.sdkAttempts, 1)
  assert.equal(transcript.sdkCalls, 1)
  if (proof.id.startsWith('G2OWN-')) {
    assert.deepEqual(transcript.projection, proof.first_attempt_projection)
    assert.deepEqual(transcript.multiplicity, proof.raw_event_multiplicity)
  } else {
    assert.deepEqual(transcript.replacementReturn, proof.replacement_return)
    assert.deepEqual(transcript.nestedReturns, proof.nested_returns_by_completion_order.map(entry => entry.returns))
    assert.deepEqual(transcript.callbackEvents, proof.full_callback_events_under_original_sync_disposes)
  }
}
const mutations = []
for (const proof of derivation.proofs) {
  const baseline = transcriptFor(proof.id)
  check(proof, baseline)
  const trials = [
    ['drop-final-attempt', value => { value.registrations.find(registration => registration.attempts === 2).attempts = 1 }],
    ['sdk-double-destroy', value => { value.sdkCalls = 2 }],
    ['omit-raw-notification', value => { value.batches.pop() }],
    ['replace-raw-error-identity', value => { value.registrations.find(registration => registration.errors.some(Boolean)).errors[0] = 'UNKNOWN_REPLACEMENT_ERROR' }],
    ['reset-resource-budget', value => { value.registrations.find(registration => registration.attempts === 2).attempts = 3 }],
    ['promote-exhausted-to-released', value => { value.completions[value.completions.indexOf('exhausted')] = 'released'; value.completions.sort() }]
  ]
  if (proof.id === 'HV001-003') {
    trials.push(['collapse-same-function-generations', value => { value.registrations = value.registrations.filter(registration => registration.id !== 'inner-2'); value.registrations.find(registration => registration.id === 'inner-1').attempts = 4 }])
    trials.push(['closed-nested-return-always-empty', value => { value.nestedReturns = value.nestedReturns.map(() => []) }])
    trials.push(['merge-late-notifications', value => { value.batches = [value.batches.flat()] }])
    trials.push(['reorder-closed-notifications', value => { [value.batches[1], value.batches[2]] = [value.batches[2], value.batches[1]] }])
  }
  if (proof.id === 'HV001-010') trials.push(['lose-setup-attempt-errors', value => { value.cleanupErrors = [] }])
  if (proof.id === 'G2OWN-023') trials.push(['lose-reporter-error', value => { value.cleanupErrors.pop() }])
  if (proof.id === 'HV001-008') trials.push(['lose-reporter-error', value => { value.replacementReturn.pop() }])
  trials.push(['dedupe-event-strings', value => {
    if (value.callbackEvents) value.callbackEvents = [...new Set(value.callbackEvents)]
    else value.multiplicity = Object.fromEntries(Object.keys(value.multiplicity).map(key => [key, 1]))
  }])
  for (const [name, mutate] of trials) {
    const transcript = clone(baseline)
    mutate(transcript)
    let rejected = false
    try { check(proof, transcript) }
    catch (error) { if (error.code !== 'ERR_ASSERTION') throw error; rejected = true }
    assert.equal(rejected, true, proof.id + ':' + name)
    mutations.push({ caseId: proof.id, name, rejected })
  }
}
const result = {
  scope: '独立冻结推导作为expected，对真实方法控制的规范化transcript执行受控单点变异。只证明这组精确谓词拒绝所列反例，后续正式测试仍须实际接线。原Error对象身份由上游真实方法控制的原断言/引用映射校验。',
  acceptedBaselines: derivation.proofs.length, rejectedMutations: mutations.length, mutations
}
await fs.writeFile(path.join(output, 'oracle-mutation-result-r001.json'), JSON.stringify(result, null, 2) + '\n')
process.stdout.write(JSON.stringify({ acceptedBaselines: result.acceptedBaselines, rejectedMutations: result.rejectedMutations }) + '\n')
