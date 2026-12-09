'use strict'
const assert = require('node:assert/strict')
const { readFileSync, existsSync } = require('node:fs')
const { join, resolve } = require('node:path')
const vm = require('node:vm')
const repo = process.cwd()
const source = readFileSync(join(repo, 'core/core-frontend/tests/quality/s052-tooling/frontend-identity/identity.spec.mjs'), 'utf8')
const before = readFileSync(join(repo, 'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s052/runtime-frontend-identity-r001/builder-output-r003-repair-r002/after/identity.spec.mjs'), 'utf8')
const controls = []
const record = (id, detail = true) => controls.push({ id, passed: true, detail })
function part(name, next) {
  const start = source.indexOf(`async function ${name}(`) >= 0 ? source.indexOf(`async function ${name}(`) : source.indexOf(`function ${name}(`)
  const end = next === 'test' ? source.indexOf('\ntest(', start) : source.indexOf(`\n${next}`, start)
  assert.ok(start >= 0 && end > start)
  return source.slice(start, end)
}
const guarded = part('guardedContext', 'function assertNetwork')
const network = part('assertNetwork', 'async function closeContext')
const runCase = part('runIdentityCase', 'test')
const safe = source.split('\n').filter(line => line.startsWith('const safeError =') || line.startsWith('const requireTrue =')).join('\n')
const added = [
  "    result.emptyContextLocaleMatchesFixture = await page.evaluate(expectedLocale => navigator.language === expectedLocale, contract.locale_fixture_r004.fixture_locale)\n",
  "    requireTrue(result.emptyContextLocaleMatchesFixture, 'EMPTY_CONTEXT_LOCALE_MISMATCH')\n",
  "      result.restoredContextLocaleMatchesFixture = await restored.evaluate(expectedLocale => navigator.language === expectedLocale, contract.locale_fixture_r004.fixture_locale)\n",
  "      requireTrue(result.restoredContextLocaleMatchesFixture, 'RESTORED_CONTEXT_LOCALE_MISMATCH')\n"
]
let restoredSource = source.replace(", locale: contract.locale_fixture_r004.fixture_locale", '')
for (const line of added) { assert.equal(restoredSource.split(line).length, 2); restoredSource = restoredSource.replace(line, '') }
assert.equal(restoredSource, before)
record('entire_spec_only_declared_locale_and_four_observation_lines')
const names = ['classifyDiagnosticError','classifyRequestFailure','diagnosticIncrement','diagnosticPhase','networkDiagnostics','bootstrapDiagnostics','projectBootstrapSnapshot','classifyPrimaryFailure','privateRegular','ownPassword','startupLogGate','backendReadiness','resolvedConfigObservation','mutationPath','assertNetwork','closeContext','bootstrap','realLogin']
record('all_other_spec_functions_byte_invariant', names)
const contract = {
  locale_fixture_r004: { fixture_locale: 'zh-CN' },
  network_and_secret_evidence: { page_origins_allow: ['http://127.0.0.1:18348'] },
  paths: { secret_auth_state: '/synthetic-only/positive.storage-state.json', evidence: '/synthetic-only/evidence' }
}
async function optionsCase(statePath) {
  let captured, routes = 0, socketRoutes = 0
  const events = []
  const context = { route: async () => { routes++ }, routeWebSocket: async () => { socketRoutes++ }, on: key => { events.push(key) } }
  const aggregate = []
  const sandbox = { networkDiagnostics: () => ({}), closeContext: async () => { throw Error('not expected') }, safeError: code => Error(code) }
  const fn = vm.runInNewContext(`${guarded}; guardedContext`, sandbox)
  const result = await fn({ newContext: async options => { captured = options; return context } }, contract, aggregate, {}, statePath)
  assert.equal(captured.locale, 'zh-CN'); assert.equal(captured.serviceWorkers, 'block')
  assert.equal(Object.prototype.hasOwnProperty.call(captured, 'storageState'), !!statePath)
  if (statePath) assert.equal(captured.storageState, statePath)
  assert.equal(Object.keys(captured).length, statePath ? 3 : 2)
  assert.equal(result.context, context); assert.equal(aggregate.length, 1)
  assert.equal(routes, 1); assert.equal(socketRoutes, 1); assert.deepEqual(events, ['requestfailed', 'response', 'page'])
  record(statePath ? 'actual_guarded_context_restored_options' : 'actual_guarded_context_empty_options')
}
async function identityCase(id, languages, expectedStage, failureCount = 0) {
  let result, loginCalls = 0, evalCalls = 0, bootstrapCalls = 0, closeCalls = 0, storageCalls = 0
  const snapshots = []
  const sandbox = {
    bootstrapDiagnostics: () => ({}), classifyPrimaryFailure: () => 'unclassified',
    guardedContext: async (_browser, _contract, aggregate) => {
      const ordinal = snapshots.length
      const observation = { deniedBusinessMutationCount: 0, deniedExternalCount: 0, requestFailureCount: ordinal === 0 ? failureCount : 0, moduleHttpFailureCount: 0, pageErrorCount: 0, loginPostCount: 1, loginResponseCount: 1, loginResponseHttpOkCount: 1, dekeyResponseHttpOkCount: 1 }
      const context = { newPage: async () => ({ evaluate: async (callback, expectedLocale) => {
        evalCalls++
        const value = languages[ordinal]
        if (value === 'THROW') throw Error('synthetic evaluation rejection')
        // Execute the actual source callback in a browser-like global with only native language.
        return vm.runInNewContext(`(${callback.toString()})(expectedLocale)`, { navigator: { language: value }, expectedLocale })
      } }), storageState: async () => { storageCalls++ } }
      snapshots.push(context); aggregate.push({ context, observation, paths: new Map() }); return { context, observation }
    },
    bootstrap: async () => { bootstrapCalls++ }, ownPassword: () => 'synthetic-own-password',
    randomBytes: () => ({ toString: () => 'synthetic-incorrect-password' }),
    realLogin: async (_page, _password, negative) => {
      loginCalls++
      return { modulesLoaded: true, dekeyReady: true, encryptionReady: true, actualLoginResolved: !negative, tokenReturned: !negative, cacheWrittenByRealModule: !negative, applicationRejected: negative, wrongPasswordMessageMatched: negative, cacheTokenAbsent: negative }
    },
    existsSync: () => false, privateRegular: () => {}, closeContext: async () => { closeCalls++ },
    writePrivateOnce: (_path, value) => { result = JSON.parse(JSON.stringify(value)) }, join
  }
  const fn = vm.runInNewContext(`${safe}\n${network}\n${runCase}\nrunIdentityCase`, sandbox)
  let thrown = false
  try { await fn(id, {}, contract) } catch { thrown = true }
  assert.ok(result)
  if (expectedStage) { assert.equal(thrown, true); assert.equal(result.actualResult, 'not_ready'); assert.equal(result.primaryFailureStage, expectedStage) }
  else { assert.equal(thrown, false); assert.equal(result.actualResult, 'observed_pass_bounded_case_candidate'); assert.equal(result.primaryFailureStage, null) }
  if (languages[0] === 'zh-CN') assert.equal(result.emptyContextLocaleMatchesFixture, true)
  if (languages[0] === 'en-US') { assert.equal(result.emptyContextLocaleMatchesFixture, false); assert.equal(loginCalls, 0); assert.equal(storageCalls, 0) }
  if (languages[0] === 'THROW') { assert.equal(Object.hasOwn(result, 'emptyContextLocaleMatchesFixture'), false); assert.equal(loginCalls, 0) }
  if (languages.length === 2 && languages[1] === 'en-US') assert.equal(result.restoredContextLocaleMatchesFixture, false)
  if (languages.length === 2 && languages[1] === 'THROW') assert.equal(Object.hasOwn(result, 'restoredContextLocaleMatchesFixture'), false)
  if (!expectedStage && id === 'FI01') { assert.equal(result.restoredContextLocaleMatchesFixture, true); assert.equal(storageCalls, 1); assert.equal(evalCalls, 2) }
  if (!expectedStage && id === 'FI02') { assert.equal(Object.hasOwn(result, 'restoredContextLocaleMatchesFixture'), false); assert.equal(storageCalls, 0); assert.equal(evalCalls, 1) }
  assert.ok(closeCalls >= 1)
  record(`actual_run_case_${id}_${languages.join('_')}_${failureCount}`, { expectedStage: expectedStage || null, evalCalls, bootstrapCalls, loginCalls, storageCalls, closeCalls })
}
;(async () => {
  await optionsCase(); await optionsCase('/synthetic-only/state.json')
  await identityCase('FI01', ['zh-CN','zh-CN'], null)
  await identityCase('FI02', ['zh-CN'], null)
  await identityCase('FI01', ['en-US'], 'empty_real_bootstrap')
  await identityCase('FI02', ['en-US'], 'empty_real_bootstrap')
  await identityCase('FI01', ['zh-CN','en-US'], 'new_context_real_bootstrap')
  await identityCase('FI01', ['THROW'], 'empty_real_bootstrap')
  await identityCase('FI01', ['zh-CN','THROW'], 'new_context_real_bootstrap')
  await identityCase('FI01', ['zh-CN','zh-CN'], 'network_boundary', 8)
  assert.equal(existsSync(resolve(repo,'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s052/runtime-frontend-identity-r001/run-r004')), false)
  record('run_r004_remains_absent')
  process.stdout.write(JSON.stringify({ status: 'passed_bounded_source_controls_not_runtime', controls }, null, 2)+'\n')
})().catch(error => { process.stderr.write(error.stack+'\n'); process.exitCode = 1 })
