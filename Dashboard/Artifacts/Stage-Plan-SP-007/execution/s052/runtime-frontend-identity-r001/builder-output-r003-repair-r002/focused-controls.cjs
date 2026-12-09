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
  if (node.type === 'SequenceExpression') {
    assert.equal(node.expressions.length, 2)
    const [reset, record] = node.expressions
    assert.equal(reset.type, 'AssignmentExpression'); assert.equal(reset.operator, '=')
    assert.equal(reset.left.object.name, 'snapshot'); assert.equal(reset.left.property.name, 'storeTimePositiveFinite')
    assert.equal(reset.left.computed, false); assert.equal(reset.right.type, 'NullLiteral')
    assert.equal(record.type, 'AssignmentExpression'); assert.equal(record.operator, '=')
    assert.equal(record.left.object.name, 'snapshot'); assert.equal(record.left.property.name, 'storeTimePositiveFinite')
    assert.equal(record.left.computed, false)
    return strip(record)
  }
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

const selected = ['diagnosticIncrement', 'projectBootstrapSnapshot', 'bootstrapDiagnostics', 'bootstrap']
const functionsSource = functions.filter(n => selected.includes(n.id.name)).map(n => after.slice(n.start,n.end)).join('\n')
const sandbox = { Number, Object, Array, Error }
vm.createContext(sandbox); vm.runInContext(functionsSource, sandbox)
let callback
walk(newBootstrap, n => { if (n.type === 'CallExpression' && n.callee.type === 'MemberExpression' && n.callee.object.name === 'page' && n.callee.property.name === 'evaluate') callback = n.arguments[0] })
assert(callback)
const seams = []
walk(callback, n => {
  if (n.type === 'CallExpression' && n.callee.type === 'Import') {
    const input = n.arguments[0].value
    assert(['/src/store/modules/user.ts','/src/hooks/web/useCache.ts'].includes(input))
    seams.push({ start: n.start-callback.start, end: n.end-callback.start, text: "fixtureImport('"+(input.includes('/user.ts')?'user':'cache')+"')" })
  }
})
assert.equal(seams.length, 2)
let callbackSource = after.slice(callback.start,callback.end)
for (const seam of seams.sort((a,b)=>b.start-a.start)) callbackSource = callbackSource.slice(0,seam.start)+seam.text+callbackSource.slice(seam.end)
const contract = JSON.parse(fs.readFileSync('Dashboard/Artifacts/Stage-Plan-SP-007/execution/s052/runtime-frontend-diagnostics-plan-r003/source-repair-entry-r002/completion-contract.json','utf8'))
const fixture = (id) => {
  const trace = [], store = {}, token = id === 'B01-empty-branch' ? null : 'SAFE_SYNTHETIC_TOKEN'
  let timeRead = 0
  const baseValues = { getUid: id === 'B01-earlier-short-circuit' ? '2' : '1', getOid: '1', getToken: token }
  for (const key of Object.keys(baseValues)) Object.defineProperty(store,key,{ get() {trace.push('store.'+key);return baseValues[key]} })
  Object.defineProperty(store,'getTime',{get(){
    trace.push('store.getTime');timeRead++
    if (id === 'B01-third-getter-throws' && timeRead === 3) throw Error('synthetic third getter')
    if (id === 'B01-positive-comparison-throws' && timeRead === 3) return Symbol('synthetic')
    if (id === 'B01-finite-false' && timeRead === 2) return Infinity
    if (id === 'B01-positive-false' && timeRead === 3) return 0
    return 123
  }})
  Object.defineProperty(store,'getExp',{get(){trace.push('store.getExp');if(id==='B01-later-exp-throws')throw Error('synthetic exp');return 0}})
  const wsCache = {get(key){trace.push('cache.'+key);return {'user.token':token,'user.uid':'1','user.oid':'1','user.time':id==='B01-empty-branch'?null:123,'user.exp':0}[key]}}
  return {trace,store,wsCache,token,expected:id!=='B01-empty-branch'}
}
;(async()=>{
  const bounded = []
  for (const c of contract.bounded_cases) {
    const originalFixture=fixture(c.id), directFixture=fixture(c.id), snapshot=makeSnapshot(directFixture.expected)
    let originalReady, wrappedReady, originalThrown=false, wrappedThrown=false
    try{originalReady=vm.runInNewContext(oldExpression,{store:originalFixture.store,wsCache:originalFixture.wsCache,token:originalFixture.token,expected:originalFixture.expected})}catch{originalThrown=true;originalReady=false}
    try{wrappedReady=vm.runInNewContext(newExpression,{store:directFixture.store,wsCache:directFixture.wsCache,token:directFixture.token,expected:directFixture.expected,snapshot})}catch{wrappedThrown=true;wrappedReady=false}
    assert.equal(originalReady,c.ready);assert.equal(wrappedReady,c.ready);assert.equal(wrappedThrown,originalThrown)
    assert.deepEqual(directFixture.trace,originalFixture.trace)
    assert.equal(snapshot.storeTimePositiveFinite,c.storeTimePositiveFinite)
    const browserFixture=fixture(c.id)
    const browserCallback = vm.runInNewContext('('+callbackSource+')',{fixtureImport:async name=>name==='user'?{useUserStoreWithOut:()=>browserFixture.store}:{useCache:()=>({wsCache:browserFixture.wsCache})}})
    const evaluated=await browserCallback(browserFixture.expected)
    assert.equal(evaluated.ready,c.ready);assert.equal(evaluated.snapshot.ready,c.ready)
    assert.equal(evaluated.snapshot.storeTimePositiveFinite,c.storeTimePositiveFinite)
    assert.deepEqual(browserFixture.trace,['cache.user.token',...originalFixture.trace])
    const projected=sandbox.projectBootstrapSnapshot(evaluated.snapshot)
    assert(projected);assert.equal(projected.storeTimePositiveFinite,c.storeTimePositiveFinite)
    const holder=sandbox.bootstrapDiagnostics(), sampling={eventOrdinal:0,bootstrapAttemptOrdinal:0}
    let returned, evaluations=0
    sandbox.expect={poll(fn,options){assert.equal(options.timeout,30000);return{async toBe(value){assert.equal(value,true);returned=await fn()}}}}
    await sandbox.bootstrap({goto:async()=>{},evaluate:async()=>{evaluations++;return evaluated}}, {normal_identity_setup:{bootstrap_url:'/synthetic'}},browserFixture.expected,holder,sampling)
    assert.equal(evaluations,1);assert.equal(returned,c.ready)
    assert.equal(holder.lastCompletedSnapshot.storeTimePositiveFinite,c.storeTimePositiveFinite)
    assert.equal(holder.lastCompletedSnapshot.ready,c.ready)
    assert.equal(holder.diagnosticIncomplete,false);assert.equal(holder.evaluationRejected,false)
    assert.equal(holder.lastCompletedSnapshot.importFailureKind,null)
    bounded.push({id:c.id,ready:returned,storeTimePositiveFinite:holder.lastCompletedSnapshot.storeTimePositiveFinite,diagnosticIncomplete:holder.diagnosticIncomplete,evaluationRejected:holder.evaluationRejected,originalPredicateThrew:originalThrown,readTrace:browserFixture.trace})
  }
  console.log(JSON.stringify({status:'pass',parser:'existing @babel/parser 7.29.9',strippedReadyAstEqual:true,recognizedReset:'only snapshot.storeTimePositiveFinite=null immediately before original >0 comparison',originalEightTraceCases:predicateRuns.length,boundedCases:bounded,actualCallbackUsed:true,actualProjectorAndNodeHolderUsed:true,syntheticSeam:'exact two dynamic imports replaced by fixture module factories; no spec import/test registration or runtime',scope:'8 original trace cases plus 8 frozen B01 cases; no events/classification matrix'},null,2))
})().catch(e=>{console.error(e);process.exitCode=1})
