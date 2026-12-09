import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { loadObservedG2 } from '../quality/s049-legacy-policy/observer.mjs'
let policyAdapter

const root = fileURLToPath(new URL('../../', import.meta.url))
const sourcePath = path.join(root, 'src/views/chart/components/views/components/g2-render-attempt.ts')
const hash = bytes => createHash('sha256').update(bytes).digest('hex')
const fixtures = [
  { id: 'HV001-001', scenario: 'nested_replace', expect: ['old', 'inner', 'outer', 'destroy'], errors: [] },
  { id: 'HV001-002', scenario: 'inner_throws', expect: ['old', 'inner', 'outer', 'destroy'], errors: ['inner'] },
  { id: 'HV001-003', scenario: 'two_levels_and_errors', expect: ['old', 'inner', 'deep', 'outer', 'destroy'], errors: ['old', 'inner', 'deep'] },
  { id: 'HV001-004', scenario: 'inner_disposes', expect: ['old', 'inner', 'sibling', 'destroy', 'outer'], errors: [] },
  { id: 'HV001-005', scenario: 'old_disposes_control', expect: ['old', 'inner', 'sibling', 'destroy', 'outer'], errors: [] },
  { id: 'HV001-006', scenario: 'remove_control', expect: ['old', 'inner', 'destroy'], errors: [] },
  { id: 'HV001-007', scenario: 'other_key_order', expect: ['old', 'inner', 'outer', 'b', 'a', 'destroy'], errors: [] },
  { id: 'HV001-008', scenario: 'inner_and_notify_throw', expect: ['old', 'inner', 'outer', 'destroy'], errors: ['inner', 'notify'] },
  { id: 'HV001-009', scenario: 'same_function_new_registration', expect: ['old', 'inner', 'inner', 'outer', 'destroy'], errors: [] },
  { id: 'HV001-010', scenario: 'setup_nested_replace', expect: ['old', 'inner', 'outer', 'destroy'], errors: ['inner'] }
]

function sameErrors(actual, expected, label) {
  assert.ok(Array.isArray(actual), `${label}: array required`)
  assert.equal(actual.length, expected.length, `${label}: length`)
  expected.forEach((error, index) => assert.equal(actual[index], error, `${label}: reference/order ${index}`))
}

async function execute(fixture, createAttempt) {
  const events = []
  const counts = new Map()
  const errors = Object.fromEntries(['old', 'inner', 'deep', 'notify'].map(id => [id, new Error(id)]))
  const batches = []
  const nestedReturns = []
  let nestedIndex = 0
  policyAdapter.setErrors(
    error => Object.entries(errors).find(([, sentinel]) => sentinel === error)?.[0]
  )
  let scope
  let replacementErrors
  const record = name => {
    events.push(name)
    counts.set(name, (counts.get(name) ?? 0) + 1)
  }
  const nestedRegister = (key, cleanup) => {
    const returned = policyAdapter.nested(() => scope.replaceCleanup(key, cleanup))
    nestedReturns.push(returned)
    const oracle = policyAdapter.policy()?.nested_returns_in_completion_order[nestedIndex++]
    sameErrors(returned, oracle ? oracle.returns.map(id => errors[id]) : [], 'nested registration')
  }
  const inner = () => {
    record('inner')
    if (fixture.scenario === 'two_levels_and_errors') {
      nestedRegister(
        'key',
        policyAdapter.label(() => {
          record('deep')
          throw errors.deep
        }, 'deep')
      )
    }
    if (fixture.scenario === 'same_function_new_registration' && counts.get('inner') === 1) {
      nestedRegister('key', inner)
    }
    if (fixture.scenario === 'inner_disposes') sameErrors(scope.dispose(), [], 'reentrant dispose')
    if (fixture.errors.includes('inner')) throw errors.inner
  }
  const old = () => {
    record('old')
    nestedRegister('key', inner)
    if (fixture.scenario === 'old_disposes_control') sameErrors(scope.dispose(), [], 'old reentrant dispose')
    if (fixture.errors.includes('old')) throw errors.old
  }
  const outer = () => record('outer')
  policyAdapter.label(inner, 'inner')
  policyAdapter.label(old, 'old')
  policyAdapter.label(outer, 'outer')
  const installAndReplace = currentScope => {
    scope = currentScope
    if (fixture.scenario.includes('disposes')) nestedRegister('sibling', () => record('sibling'))
    if (fixture.scenario === 'other_key_order') nestedRegister('a', () => record('a'))
    policyAdapter.withLabel('initial install', () => nestedRegister('key', old))
    if (fixture.scenario === 'other_key_order') nestedRegister('b', () => record('b'))
    replacementErrors = fixture.scenario === 'remove_control'
      ? scope.removeCleanup('key')
        : policyAdapter.withLabel('initial outer replace', () => scope.replaceCleanup('key', outer))
  }
  policyAdapter.phase(
    fixture.scenario === 'setup_nested_replace' ? 'initial_setup' : 'initial_open'
  )
  const result = await createAttempt({
    create: () => ({ kind: 'instance', instance: { destroy: () => record('destroy') } }),
    isCurrent: () => true,
    setup(currentScope) {
      if (fixture.scenario === 'setup_nested_replace') installAndReplace(currentScope)
    },
    render() {},
    afterRender() {},
    onCleanupErrors(cleanupErrors) {
      batches.push([...cleanupErrors])
      if (fixture.errors.includes('notify')) throw errors.notify
    }
  })
  policyAdapter.ready()
  assert.equal(result.status, 'ready')
  if (fixture.scenario !== 'setup_nested_replace') installAndReplace(result.scope)
  const expectedErrors = fixture.errors.map(id => errors[id])
  sameErrors(replacementErrors, expectedErrors, 'outer replace/remove return')
  sameErrors(result.cleanupErrors, fixture.scenario === 'setup_nested_replace' ? expectedErrors : [], 'attempt result return')
  const notified = fixture.errors.filter(id => id !== 'notify').map(id => errors[id])
  assert.equal(batches.length, notified.length ? 1 : 0, 'notification count')
  if (notified.length) sameErrors(batches[0], notified, 'notification error identity/order')
  policyAdapter.channel('outer_replace', replacementErrors)
  policyAdapter.channel('result', result.cleanupErrors)
  policyAdapter.phase('final_dispose_closed')
  const finalErrors = result.scope.dispose()
  sameErrors(finalErrors, [], 'final dispose')
  policyAdapter.channel('final', finalErrors)
  policyAdapter.phase('repeat_dispose_closed')
  const repeatErrors = result.scope.dispose()
  sameErrors(repeatErrors, [], 'repeat dispose')
  policyAdapter.channel('repeat', repeatErrors)
  assert.equal(result.scope.closed, true)
  assert.deepEqual(
    policyAdapter.policy() ? policyAdapter.projection(false) : events,
    fixture.expect,
    'no registered cleanup may be silently overwritten'
  )
  if (!policyAdapter.policy())
    assert.equal(
      counts.get('inner'),
      fixture.scenario === 'same_function_new_registration' ? 2 : 1,
      'inner cleanup count'
    )
  if (fixture.scenario !== 'remove_control') assert.equal(counts.get('outer'), 1, 'outer cleanup count')
  assert.equal(counts.get('destroy'), 1, 'destroy count')
  if (fixture.scenario === 'two_levels_and_errors' && !policyAdapter.policy())
    assert.equal(counts.get('deep'), 1)
  if (policyAdapter.policy()) {
    policyAdapter.phase('microtask_final')
    await policyAdapter.drain()
    const oracle = policyAdapter.policy()
    assert.deepEqual(
      events,
      oracle.fixed_callback_events_under_original_steps,
      'full F03 callback events'
    )
    assert.deepEqual(
      Object.fromEntries(counts),
      oracle.aggregate_callback_calls,
      'all registered callback counts'
    )
    assert.equal(nestedIndex, oracle.nested_returns_in_completion_order.length)
    assert.equal(
      batches.length,
      oracle.all_raw_notifications.length,
      'full actual notification callbacks'
    )
    oracle.all_raw_notifications.forEach((batch, index) =>
      sameErrors(
        batches[index],
        batch.raw_sentinel_ids.map(id => errors[id]),
        `actual raw notification[${index}]`
      )
    )
    policyAdapter.phase('post_terminal')
    const post = result.scope.dispose()
    sameErrors(post, [], 'post-terminal dispose')
    policyAdapter.channel('post_terminal', post)
    const observation = policyAdapter.verify()
    console.log(JSON.stringify({ legacy_policy_observation: observation }))
  }
  if (fixture.scenario === 'same_function_new_registration') {
    const registrations = policyAdapter.state.registrations.filter(row => row.family === 'inner')
    assert.equal(registrations.length, 2)
    assert.equal(registrations[0].callback, registrations[1].callback)
    assert.notEqual(registrations[0].scope, registrations[1].scope)
    assert.notEqual(registrations[0].item, registrations[1].item)
  }
  return { events, nested_calls: nestedReturns.length, replacement_error_ids: fixture.errors }
}

const summary = { scenarios: fixtures.length, executed: 0, passed: 0, assertion_failures: 0, execution_errors: 0, production_module_imported: false }
try {
  const module = await loadObservedG2({ sourcePath, frontendRoot: root })
  policyAdapter = module.observer
  assert.equal(typeof module.createG2RenderAttempt, 'function')
  summary.production_module_imported = true
  summary.source_sha256 = hash(await readFile(sourcePath))
  summary.observer_source_refs = module.sources
  summary.runner_sha256 = hash(await readFile(fileURLToPath(import.meta.url)))
  summary.fixture_identity_sha256 = hash(JSON.stringify(fixtures))
  for (const fixture of fixtures) {
    summary.executed++
    policyAdapter.begin(fixture.id, fixture)
    const row = { id: fixture.id, scenario: fixture.scenario, fixture_sha256: hash(JSON.stringify(fixture)) }
    try {
      row.observed = await execute(fixture, module.createG2RenderAttempt)
      row.status = 'PASS'
      summary.passed++
    } catch (error) {
      if (error?.code === 'ERR_ASSERTION') {
        row.status = 'ASSERTION_FAILURE'
        row.fingerprint = `${fixture.id}: REENTRANT_CLEANUP_CONTRACT`
        row.message = error.message
        summary.assertion_failures++
      } else {
        row.status = 'EXECUTION_ERROR'
        row.message = String(error?.stack ?? error)
        summary.execution_errors++
      }
    }
    console.log(JSON.stringify({ case: row }))
  }
} catch (error) {
  summary.execution_errors++
  console.error(error?.stack ?? error)
}
console.log(JSON.stringify({ summary }))
process.exitCode = summary.execution_errors ? 2 : summary.assertion_failures ? 1 : 0
