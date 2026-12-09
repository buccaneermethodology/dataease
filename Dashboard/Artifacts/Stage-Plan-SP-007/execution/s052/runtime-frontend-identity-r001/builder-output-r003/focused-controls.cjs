const fs = require('node:fs')
const vm = require('node:vm')
const assert = require('node:assert/strict')
const path = require('node:path')
const parser = require(path.resolve('core/core-frontend/node_modules/@babel/parser'))
const root = 'core/core-frontend/tests/quality/s052-tooling/frontend-identity/'
const beforePath = 'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s052/runtime-frontend-identity-r001/builder-output-r002/after/identity.spec.mjs'
const before = fs.readFileSync(beforePath, 'utf8')
const after = fs.readFileSync(root + 'identity.spec.mjs', 'utf8')
const parse = text => parser.parse(text, { sourceType: 'module', attachComment: false }).program
const oldTree = parse(before), tree = parse(after)
const functions = tree.body.filter(n => n.type === 'FunctionDeclaration')
const named = (ast, name) => ast.body.find(n => n.type === 'FunctionDeclaration' && n.id.name === name)
const walk = (node, visit) => {
  if (!node || typeof node !== 'object') return
  if (node.type) visit(node)
  for (const value of Object.values(node)) {
    if (Array.isArray(value)) value.forEach(x => walk(x, visit))
    else if (value && typeof value === 'object') walk(value, visit)
  }
}
const oldBootstrap = named(oldTree, 'bootstrap'), newBootstrap = named(tree, 'bootstrap')
let oldPredicate, newPredicate, snapshotInitializer
walk(oldBootstrap, n => { if (n.type === 'ReturnStatement' && n.argument?.type === 'LogicalExpression') oldPredicate = n.argument })
walk(newBootstrap, n => {
  if (n.type === 'VariableDeclarator' && n.id.name === 'ready' && n.init?.type === 'LogicalExpression') newPredicate = n.init
  if (n.type === 'VariableDeclarator' && n.id.name === 'snapshot') snapshotInitializer = n.init
})
assert(oldPredicate && newPredicate && snapshotInitializer)
const strip = node => {
  if (!node || typeof node !== 'object') return node
  if (node.type === 'AssignmentExpression' && node.operator === '=' && node.left.type === 'MemberExpression' && node.left.object.name === 'snapshot' && !node.left.computed) return strip(node.right)
  if (Array.isArray(node)) return node.map(strip)
  return Object.fromEntries(Object.entries(node).filter(([k]) => !['start', 'end', 'raw', 'extra', 'loc'].includes(k)).map(([k,v]) => [k, strip(v)]))
}
assert.deepEqual(strip(newPredicate), strip(oldPredicate))
const oldExpression = before.slice(oldPredicate.start, oldPredicate.end)
const newExpression = after.slice(newPredicate.start, newPredicate.end)
const makeSnapshot = expected => vm.runInNewContext('(' + after.slice(snapshotInitializer.start, snapshotInitializer.end) + ')', { expected })
const predicateRuns = []
for (const input of [
  { name: 'positive_exp_zero', expected: true, token: 'SAFE_SYNTHETIC_TOKEN' },
  { name: 'empty_success', expected: false, token: null },
  { name: 'uid_short_circuit', expected: true, token: 'SAFE_SYNTHETIC_TOKEN', uid: '2' },
  { name: 'cache_uid_short_circuit', expected: true, token: 'SAFE_SYNTHETIC_TOKEN', cacheUid: '2' },
  { name: 'empty_token_short_circuit', expected: true, token: '' },
  { name: 'nonfinite_time_short_circuit', expected: true, token: 'SAFE_SYNTHETIC_TOKEN', time: Infinity },
  { name: 'time_getter_throws', expected: true, token: 'SAFE_SYNTHETIC_TOKEN', throwTime: true },
  { name: 'empty_store_token_present', expected: false, token: null, storeToken: 'SAFE_SYNTHETIC_TOKEN' }
]) {
  const run = expression => {
    const trace = [], store = {}, snapshot = makeSnapshot(input.expected)
    const values = { getUid: input.uid ?? '1', getOid: '1', getToken: input.storeToken ?? input.token, getTime: input.time ?? 123, getExp: 0 }
    for (const key of Object.keys(values)) Object.defineProperty(store, key, { get() { trace.push('store.' + key); if (key === 'getTime' && input.throwTime) throw Error('synthetic'); return values[key] } })
    const wsCache = { get(key) { trace.push('cache.' + key); return { 'user.uid': input.cacheUid ?? '1', 'user.oid': '1', 'user.time': input.expected ? (input.time ?? 123) : null, 'user.exp': 0 }[key] } }
    let result, error = null
    try { result = vm.runInNewContext(expression, { store, wsCache, token: input.token, expected: input.expected, snapshot }) }
    catch (e) { error = e.message }
    return { result, error, trace, snapshot }
  }
  const a = run(oldExpression), b = run(newExpression)
  assert.deepEqual({ result: b.result, error: b.error, trace: b.trace }, { result: a.result, error: a.error, trace: a.trace })
  if (input.name === 'uid_short_circuit') assert.equal(b.snapshot.oidIsExpected, null)
  if (input.name === 'nonfinite_time_short_circuit') assert.equal(b.snapshot.storeExpMatchesCache, null)
  if (input.name === 'empty_success') assert.equal(b.snapshot.tokenIsNonemptyString, null)
  predicateRuns.push({ case: input.name, ready: b.result ?? null, caught: b.error !== null, accessTrace: b.trace })
}
const selected = ['classifyDiagnosticError', 'classifyRequestFailure', 'diagnosticIncrement', 'diagnosticPhase', 'networkDiagnostics', 'bootstrapDiagnostics', 'projectBootstrapSnapshot', 'guardedContext', 'closeContext', 'mutationPath', 'bootstrap']
const source = functions.filter(n => selected.includes(n.id.name)).map(n => after.slice(n.start,n.end)).join('\n')
const sandbox = { URL, Number, Object, Array, Error, AggregateError, requireTrue(value) { assert.equal(value, true) }, safeError: s => Error(s) }
vm.createContext(sandbox)
vm.runInContext(source, sandbox) // 仅显式纯函数片段；不import或注册整个spec。
const marker = 'PRIVATE_SYNTHETIC_DO_NOT_EMIT'
const classified = [
  sandbox.classifyDiagnosticError({ message: `The requested module '${marker}' does not provide an export named '${marker}'`, name: 'SyntaxError' }),
  sandbox.classifyDiagnosticError({ message: `Failed to fetch dynamically imported module: ${marker}` }),
  sandbox.classifyDiagnosticError({ message: marker, name: 'TypeError' }),
  sandbox.classifyDiagnosticError({ message: marker, name: 'TypeError_private' }),
  sandbox.classifyRequestFailure({ failure: () => ({ errorText: 'net::ERR_CONNECTION_REFUSED' }) }),
  sandbox.classifyRequestFailure({ failure: () => ({ errorText: marker }) }),
  sandbox.classifyRequestFailure({ failure: () => null })
]
assert.deepEqual(classified, ['module_export_unavailable','dynamic_module_load_failed','type_error','unclassified','net_connection_refused','other_transport_failure','unavailable'])
assert(!JSON.stringify(classified).includes(marker))
const valid = makeSnapshot(false); valid.ready = false
assert(sandbox.projectBootstrapSnapshot(valid))
assert.equal(sandbox.projectBootstrapSnapshot({ ...valid, extra: marker }), null)
assert.equal(sandbox.projectBootstrapSnapshot({ ...valid, ready: marker }), null)
assert.equal(sandbox.projectBootstrapSnapshot({ ...valid, importFailureKind: marker }), null)
const full = { value: Number.MAX_SAFE_INTEGER }, incomplete = { diagnosticIncomplete: false }
sandbox.diagnosticIncrement(full, 'value', incomplete)
assert.equal(full.value, Number.MAX_SAFE_INTEGER); assert.equal(incomplete.diagnosticIncomplete, true)
;(async () => {
  const events = {}, routes = {}, pageEvents = {}, fakeContext = {
    async route(pattern, handler) { routes.http = handler }, async routeWebSocket(pattern, handler) { routes.ws = handler },
    on(kind, handler) { events[kind] = handler }, async close() {}
  }
  const network = [], sampling = { phase: 'empty_real_bootstrap', eventOrdinal: 0, bootstrapAttemptOrdinal: 1 }
  const guarded = await sandbox.guardedContext({ newContext: async () => fakeContext }, { network_and_secret_evidence: { page_origins_allow: ['http://127.0.0.1:18348'] } }, network, sampling)
  const brokenRoute = { request() { throw Error(marker) }, url() { throw Error(marker) } }
  await routes.http(brokenRoute); await routes.ws(brokenRoute)
  events.requestfailed({ failure() { throw Error(marker) } })
  assert.equal(guarded.observation.requestFailureCount, 3)
  events.response({ url: () => 'http://127.0.0.1:18348/src/synthetic.ts', status: () => 404 })
  assert.equal(guarded.observation.moduleHttpFailureCount, 1)
  assert.equal(guarded.observation.requestFailureCount, 3)
  events.page({ on(kind, handler) { pageEvents[kind] = handler } })
  pageEvents.pageerror({ get message() { throw Error(marker) } })
  pageEvents.pageerror({ name: 'TypeError', message: marker })
  assert.equal(guarded.observation.pageErrorCount, 2)
  assert.equal(guarded.observation.diagnostics.firstPageerror.kind, 'unclassified')
  assert.equal(guarded.observation.diagnostics.firstPageerror.module_public_id, null)
  assert.equal(guarded.observation.diagnostics.diagnosticIncomplete, true)
  await sandbox.closeContext(fakeContext, network)
  await routes.http(brokenRoute); await routes.ws(brokenRoute)
  events.requestfailed({ failure: () => ({ errorText: 'net::ERR_ABORTED' }) })
  assert.equal(guarded.observation.teardownRequestFailureCount, 3)
  assert.deepEqual(JSON.parse(JSON.stringify(guarded.observation.diagnostics.failureSources)), { active: { requestfailed_event: 1, route_handler: 1, websocket_handler: 1 }, teardown: { requestfailed_event: 1, route_handler: 1, websocket_handler: 1 } })
  assert(!JSON.stringify(guarded.observation.diagnostics).includes(marker))
  const rejection = Error(marker), holder = sandbox.bootstrapDiagnostics()
  let calls = 0
  sandbox.expect = { poll(fn, options) { assert.equal(options.timeout, 30000); return { async toBe(value) { assert.equal(value, true); await fn(); await fn() } } } }
  await assert.rejects(sandbox.bootstrap({ goto: async () => {}, evaluate: async () => { calls++; if (calls === 1) return { ready: false, snapshot: valid }; throw rejection } }, { normal_identity_setup: { bootstrap_url: '/synthetic' } }, false, holder, sampling), e => e === rejection)
  assert.equal(calls, 2); assert.equal(holder.evaluationRejected, true); assert.equal(holder.lastCompletedSnapshot.ready, false)
  assert(holder.evaluationRejectedEventOrdinal > holder.lastCompletedEventOrdinal)
  const badHolder = sandbox.bootstrapDiagnostics()
  let returned
  sandbox.expect = { poll(fn) { return { async toBe() { returned = await fn() } } } }
  await sandbox.bootstrap({ goto: async () => {}, evaluate: async () => ({ ready: true, snapshot: { ...valid, extra: marker } }) }, { normal_identity_setup: { bootstrap_url: '/synthetic' } }, false, badHolder, sampling)
  assert.equal(returned, true); assert.equal(badHolder.diagnosticIncomplete, true); assert.equal(badHolder.lastCompletedSnapshot, null)
  // Browser内import分类函数与Node分类采用同一公开闭集；不执行动态import。
  let importKind
  walk(newBootstrap, n => { if (n.type === 'VariableDeclarator' && n.id.name === 'importKind') importKind = n.init })
  const browserClassifier = vm.runInNewContext('(' + after.slice(importKind.start,importKind.end) + ')')
  assert.equal(browserClassifier({ name: 'ReferenceError', message: marker }), 'reference_error')
  assert.equal(browserClassifier({ get message() { throw Error(marker) } }), 'unclassified')
  console.log(JSON.stringify({ status: 'pass', parser: 'installed @babel/parser 7.29.9', noSpecImport: true, strippedReadyAstEqual: true, predicateRuns, diagnostics: { finiteClassifications: classified, projectionNegativeControls: 3, activeAndTeardownSourcesPreserved: true, http404OnlyResponse: true, pageerrorCountFirstSampleAndClassifierFailure: true, rejectedEvaluationRethrownSameObject: true, badProjectionPreservesReady: true, overflowIncomplete: true, secretMarkerAbsentFromDiagnosticOutput: true }, scope: 'small extracted pure controls only; no runtime, schedule acceptance or FI pass' }, null, 2))
})().catch(error => { console.error(error); process.exitCode = 1 })
