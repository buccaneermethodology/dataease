import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { loadObservedG2, verifySnapshot } from './observer.mjs'

const frontend = fileURLToPath(new URL('../../../', import.meta.url))
const sourcePath = path.join(
  frontend,
  'src/views/chart/components/views/components/g2-render-attempt.ts'
)
if (process.argv.includes('--unknown-import-child')) {
  await loadObservedG2({
    sourcePath,
    frontendRoot: frontend,
    extraImport: 's049-unknown-import-control'
  })
  throw Error('UNKNOWN_IMPORT_WAS_ACCEPTED')
}
const projection = JSON.parse(await readFile(new URL('./current-oracles.json', import.meta.url)))
const policies = new Map(projection.entries.map(entry => [entry.id, entry.proposed_current]))
const observations = new Map(),
  inputs = []
for (let index = 2; index < process.argv.length; index += 2) {
  assert.equal(process.argv[index], '--observations')
  const filename = process.argv[index + 1]
  const bytes = await readFile(filename)
  inputs.push({ path: filename, sha256: createHash('sha256').update(bytes).digest('hex') })
  for (const line of bytes.toString('utf8').split('\n')) {
    let record
    try {
      record = JSON.parse(line)
    } catch {
      continue
    }
    if (record.legacy_policy_observation)
      observations.set(record.legacy_policy_observation.id, record.legacy_policy_observation)
  }
}
assert.equal(observations.size, 8)
for (const [id, snapshot] of observations) verifySnapshot(snapshot, policies.get(id))
const mutations = []
const reject = (name, id, mutate) => {
  const snapshot = structuredClone(observations.get(id))
  mutate(snapshot)
  assert.throws(() => verifySnapshot(snapshot, policies.get(id)), { code: 'ERR_ASSERTION' }, name)
  mutations.push({
    name,
    case_id: id,
    layer: '实际运行transcript或比较器输入字段变异',
    rejected: true
  })
}
for (const [id, snapshot] of observations) {
  for (const channel of Object.keys(snapshot.channels)) {
    reject('delete-return-channel/' + channel, id, value => {
      delete value.channels[channel]
    })
  }
  for (const registration of snapshot.registrations) {
    if (registration.attempts.length === 2) {
      reject('delete-final-attempt/' + registration.id, id, value =>
        value.registrations.find(row => row.id === registration.id).attempts.pop()
      )
      reject('exceed-budget/' + registration.id, id, value =>
        value.registrations
          .find(row => row.id === registration.id)
          .attempts.push({ ...registration.attempts[1], attempt: 3 })
      )
      reject('replace-retry-sentinel/' + registration.id, id, value => {
        value.registrations.find(row => row.id === registration.id).attempts[1].thrown =
          'SUBSTITUTED'
      })
      reject('replace-first-sentinel/' + registration.id, id, value => {
        value.registrations.find(row => row.id === registration.id).first_error = 'SUBSTITUTED'
      })
    } else {
      reject('released-reinvoked/' + registration.id, id, value =>
        value.registrations
          .find(row => row.id === registration.id)
          .attempts.push({ ...registration.attempts[0], attempt: 2 })
      )
    }
  }
  reject('SDK-second-entry', id, value => {
    value.SDK[0].delegate_entries = 2
  })
  reject('retained-after-terminal', id, value => {
    value.scopes[0].items[0].retained = true
  })
  reject('queued-after-terminal', id, value => {
    value.scopes[0].queued = true
  })
}
reject('HV003-closed-returns-empty', 'HV001-003', value => {
  value.nested_returns[3].returns = []
})
reject('HV003-drop-deep-generation', 'HV001-003', value => {
  value.registrations = value.registrations.filter(row => row.id !== 'deep-4')
})
reject('HV003-wrong-parent-attempt', 'HV001-003', value => {
  value.registrations.find(row => row.id === 'deep-4').parent.attempt = 1
})
reject('HV003-merge-same-key-error-family', 'HV001-003', value => {
  value.registrations = value.registrations.filter(
    row => !['deep-2', 'deep-3', 'deep-4'].includes(row.id)
  )
})
reject('HV003-drop-late-batch', 'HV001-003', value => value.raw_notifications.pop())
reject('HV003-reorder-batches', 'HV001-003', value => {
  ;[value.raw_notifications[0], value.raw_notifications[1]] = [
    value.raw_notifications[1],
    value.raw_notifications[0]
  ]
})
reject('HV003-deduplicate-sentinel-batches', 'HV001-003', value => {
  value.raw_notifications = value.raw_notifications.filter(
    (batch, index) => index < 2 || batch.errors[0] !== 'deep'
  )
})
reject('HV008-reporter-in-raw-batch', 'HV001-008', value =>
  value.raw_notifications[0].errors.push('notify')
)
reject('G2OWN022-operation-return-deleted', 'G2OWN-022', value => {
  value.channels['operation:replace:key:new'] = []
})
reject('HV003-final-return-corrupted', 'HV001-003', value => {
  value.channels.final = ['deep']
})
reject('HV008-reporter-throw-observation-missing', 'HV001-008', value => {
  value.raw_notifications[0].reporter_throw = null
})
reject('HV003-scope-identity-merged', 'HV001-003', value => {
  value.registrations[1].scope_identity = value.registrations[0].scope_identity
})
reject('HV008-reporter-missing-from-return', 'HV001-008', value => {
  value.channels.outer_replace = ['inner']
})
reject('HV010-ready-errors-lost', 'HV001-010', value => {
  value.channels.result = []
})
reject('G2OWN023-error-return-reordered', 'G2OWN-023', value => value.channels.result.reverse())
reject('HV003-wrong-actual-phase', 'HV001-003', value => {
  const retry = value.phase_ledger.find(row => row.registration === 'old-1' && row.attempt === 2)
  assert.equal(retry.phase, 'final_dispose_closed')
  retry.phase = 'initial_open'
})
reject('callback-reference-replaced', 'HV001-002', value => {
  value.registrations[0].attempts[0].original_callback_reference = false
})
reject('callback-receiver-replaced', 'HV001-002', value => {
  value.registrations[0].attempts[0].original_receiver = false
})
reject('callback-argument-replaced', 'HV001-002', value => {
  value.registrations[0].attempts[0].invocation_argument = false
})

const beforeGlobals = Object.getOwnPropertyNames(globalThis).filter(key =>
  key.startsWith('__legacyPolicy_')
)
const loaded = await loadObservedG2({ sourcePath, frontendRoot: frontend })
const observer = loaded.observer
observer.begin('REFERENCE-CONTROL')
const token = {},
  calls = [],
  instance = {
    count: 0,
    destroy() {
      this.count++
    }
  }
function shared(invocation) {
  calls.push({ receiver: this, invocation })
  return token
}
assert.equal(observer.label(shared, 'shared'), shared)
const ready = await loaded.createG2RenderAttempt({
  create: () => ({ kind: 'instance', instance }),
  isCurrent: () => true,
  setup(scope) {
    scope.replaceCleanup('key', shared)
  },
  render() {
    return undefined
  },
  afterRender() {
    return undefined
  }
})
assert.deepEqual(ready.scope.replaceCleanup('key', shared), [])
assert.deepEqual(ready.scope.dispose(), [])
await observer.drain()
const registrations = observer.state.registrations.filter(row => row.family === 'shared')
assert.equal(registrations.length, 2)
assert.notEqual(registrations[0].scope, registrations[1].scope)
assert.notEqual(registrations[0].item, registrations[1].item)
registrations.forEach((registration, index) => {
  assert.equal(registration.callback, shared)
  assert.equal(registration.attempts.length, 1)
  const attempt = registration.attempts[0]
  assert.equal(attempt.callback, shared)
  assert.equal(calls[index].receiver, registration.item)
  assert.equal(calls[index].invocation, attempt.arguments[0])
  assert.equal(attempt.value, token)
})
assert.equal(instance.count, 1)
assert.equal(ready.scope.instance, instance)
assert.equal(ready.scope.closed, true)
assert.equal(ready.scope.isCurrent(), false)
const referenceProof = {
  original_callback_strict_identity: true,
  same_function_distinct_scopes_and_items: true,
  actual_receiver_and_argument_identity: true,
  actual_return_identity: true,
  SDK_calls: instance.count
}

observer.begin('THROW-REFERENCE-CONTROL')
const sentinel = Error('original controlled throw'),
  thrown = []
observer.setErrors(error => (error === sentinel ? 'sentinel' : null))
function originalThrow(invocation) {
  thrown.push({ receiver: this, invocation })
  throw sentinel
}
observer.label(originalThrow, 'thrower')
const throwing = await loaded.createG2RenderAttempt({
  create: () => ({
    kind: 'instance',
    instance: {
      destroy() {
        return undefined
      }
    }
  }),
  isCurrent: () => true,
  setup(scope) {
    scope.replaceCleanup('key', originalThrow)
  },
  render() {
    return undefined
  },
  afterRender() {
    return undefined
  }
})
assert.deepEqual(throwing.scope.dispose(), [sentinel])
await observer.drain()
const failed = observer.state.registrations.find(row => row.family === 'thrower')
const assertOriginalThrows = () =>
  failed.attempts.forEach((attempt, index) => {
    assert.equal(attempt.callback, originalThrow)
    assert.equal(attempt.thrown, sentinel)
    assert.equal(attempt.caught, sentinel)
    assert.equal(thrown[index].receiver, failed.item)
    assert.equal(thrown[index].invocation, attempt.arguments[0])
  })
assert.equal(failed.attempts.length, 2)
assertOriginalThrows()
const saved = failed.attempts[1].thrown
failed.attempts[1].thrown = Error(sentinel.message)
assert.throws(assertOriginalThrows, { code: 'ERR_ASSERTION' })
failed.attempts[1].thrown = saved
assertOriginalThrows()
const throwProof = {
  actual_callback_throw_and_production_catch_same_original_reference: true,
  attempts: 2,
  cloned_retry_Error_rejected: true,
  mutation_layer: '实际观察记录的Error引用字段变异，未改生产item或函数体'
}
assert.deepEqual(
  Object.getOwnPropertyNames(globalThis).filter(key => key.startsWith('__legacyPolicy_')),
  beforeGlobals
)
const child = spawnSync(
  process.execPath,
  [fileURLToPath(import.meta.url), '--unknown-import-child'],
  { cwd: frontend, encoding: 'utf8', timeout: 30000, maxBuffer: 1024 * 1024 }
)
assert.notEqual(child.status, 0)
assert.ok(child.stderr.includes('UNKNOWN_LEGACY_POLICY_IMPORT:s049-unknown-import-control'))
console.log(
  JSON.stringify({
    schema_version: 's049_legacy_policy_controls_v1',
    source_refs: loaded.sources,
    input_observations: inputs,
    accepted_actual_transcripts: observations.size,
    rejected_mutations: mutations.length,
    mutations,
    referenceProof,
    throwProof,
    unknown_import: {
      layer: 'loader输入变异',
      actual_exit: child.status,
      rejected: true,
      stdout: child.stdout,
      stderr_sha256: createHash('sha256').update(child.stderr).digest('hex')
    },
    global_slot_restored: true,
    original_case_denominator_contribution: 0,
    claim_ceiling: '正式观察接线、原回调保真和有界反例控制，transcript变异不等同于实际生产变异'
  })
)
