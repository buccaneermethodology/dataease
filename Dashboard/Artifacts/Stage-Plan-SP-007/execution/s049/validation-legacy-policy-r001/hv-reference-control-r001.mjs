import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'
import { createHash } from 'node:crypto'

const output = path.dirname(fileURLToPath(import.meta.url))
const repository = path.resolve(output, '../../../../../..')
const temporary = (await fs.readFile(path.join(output, 'tmp-location.txt'), 'utf8')).trim()
const frontend = path.join(temporary, 'source/core/core-frontend')
const require = createRequire(path.join(frontend, 'package.json'))
const ts = require('typescript')
const { build } = require('esbuild')
const sha = value => createHash('sha256').update(value).digest('hex')
const derivationBytes = await fs.readFile(path.join(output, 'independent-derivation-r001.json'))
const derivation = JSON.parse(derivationBytes)
assert.equal(sha(derivationBytes), '09a70ab2c9debe8aeeb505d47e252cf139a73321784b9f00f74bb714d7d94cbc')
const originalPath = path.join(repository, 'core/core-frontend/tests/g2-render-ownership/reentrant-replace-check.mjs')
const original = await fs.readFile(originalPath, 'utf8')
assert.equal(sha(original), '50f3c4788e10de38dde0af1896e8f1f250f2a500901e89e56246b9e98c74b999')
const ast = ts.createSourceFile(originalPath, original, ts.ScriptTarget.Latest, true)
let fixturesExpression, executeText
ts.forEachChild(ast, node => {
  if (ts.isVariableStatement(node)) {
    for (const declaration of node.declarationList.declarations) {
      if (declaration.name.getText(ast) === 'fixtures') fixturesExpression = declaration.initializer.getText(ast)
    }
  }
  if (ts.isFunctionDeclaration(node) && node.name?.text === 'execute') executeText = node.getText(ast)
})
const fixtures = new Function('return (' + fixturesExpression + ')')()
assert.ok(executeText)
executeText = executeText.replace('const batches = []', 'captureSentinels(errors)\n  const batches = []')
executeText = executeText.replace("assert.deepEqual(events, fixture.expect, 'no registered cleanup may be silently overwritten')", '')
executeText = executeText.replace("assert.equal(counts.get('inner'), fixture.scenario === 'same_function_new_registration' ? 2 : 1, 'inner cleanup count')", '')
executeText = executeText.replace("if (fixture.scenario === 'two_levels_and_errors') assert.equal(counts.get('deep'), 1)", '')
executeText = executeText.replace("assert.equal(result.scope.closed, true)", "assert.equal(result.scope.closed, true)\n  for (let turn = 0; turn < 4; turn++) await Promise.resolve()")
executeText = executeText.replace("return { events, nested_calls: nestedReturns.length, replacement_error_ids: fixture.errors }", `return {
  events, counts: Object.fromEntries(counts),
  nestedReturns: nestedReturns.map(labelErrors),
  replacementReturn: labelErrors(replacementErrors),
  resultCleanupErrors: labelErrors(result.cleanupErrors),
  notificationBatches: batches.map(labelErrors),
  finalReport: result.scope.cleanupReport(),
  instanceStable: result.scope.instance === initialInstance(),
  trace: getTrace()
}`)

const bundle = await build({
  entryPoints: [path.join(frontend, 'src/views/chart/components/views/components/g2-render-attempt.ts')],
  bundle: true, write: false, platform: 'node', format: 'esm', target: 'node18', logLevel: 'silent',
  plugins: [{ name: 'frozen-alias', setup(build) {
    build.onResolve({ filter: /^@\// }, args => ({ path: path.join(frontend, 'src', args.path.slice(2)) + '.ts' }))
  } }]
})
const production = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'))
const results = []
for (const id of ['HV001-002', 'HV001-003', 'HV001-008', 'HV001-010']) {
  const proof = derivation.proofs.find(proof => proof.id === id)
  const fixture = fixtures.find(fixture => fixture.id === id)
  let errorIds = new Map(), capturedInstance, active = null, nestedIndex = 0
  const registrations = [], apiReturns = [], unknownErrors = [], familyCounts = new Map()
  const labelError = error => errorIds.get(error) || ('UNKNOWN:' + error.name + ':' + error.message)
  const labelErrors = errors => errors.map(labelError)
  const sameErrors = (actual, expected, label) => {
    assert.ok(Array.isArray(actual))
    if (label === 'nested registration') {
      const oracle = proof.nested_returns_by_completion_order[nestedIndex++]
      assert.ok(oracle, 'UNEXPECTED_NESTED_RETURN')
      assert.deepEqual(labelErrors(actual), oracle.returns)
    } else {
      assert.equal(actual.length, expected.length, label)
      actual.forEach((error, index) => assert.equal(error, expected[index], label))
    }
  }
  const createAttempt = options => production.createG2RenderAttempt({
    ...options,
    setup(scope) {
      capturedInstance = scope.instance
      const replace = scope.replaceCleanup
      scope.replaceCleanup = (key, callback) => {
        const family = callback.name || 'deep'
        assert.ok(['old', 'inner', 'deep', 'outer'].includes(family))
        const serial = (familyCounts.get(family) || 0) + 1
        familyCounts.set(family, serial)
        const registration = { id: family + '-' + serial, family, parent: active?.id || null, parentAttempt: active?.attempt || null, attempts: 0, errorsPerAttempt: [] }
        registrations.push(registration)
        const closedAtCall = scope.closed
        const returned = replace(key, () => {
          registration.attempts++
          const previous = active
          active = { id: registration.id, attempt: registration.attempts }
          try {
            const result = callback()
            registration.errorsPerAttempt.push(null)
            return result
          } catch (error) {
            registration.errorsPerAttempt.push(labelError(error))
            if (!errorIds.has(error)) unknownErrors.push(labelError(error))
            throw error
          } finally { active = previous }
        })
        apiReturns.push({ argument: registration.id, closedAtCall, returned: labelErrors(returned) })
        return returned
      }
      return options.setup(scope)
    }
  })
  const execute = new Function('assert', 'sameErrors', 'captureSentinels', 'labelErrors', 'initialInstance', 'getTrace', executeText + '\nreturn execute')(
    assert, sameErrors,
    errors => { errorIds = new Map(Object.entries(errors).map(([id, error]) => [error, id])) },
    labelErrors, () => capturedInstance, () => ({ registrations, apiReturns, unknownErrors })
  )
  const actual = await execute(fixture, createAttempt)
  assert.deepEqual(actual.counts, proof.aggregate_callback_calls)
  assert.deepEqual(actual.events, proof.full_callback_events_under_original_sync_disposes)
  assert.deepEqual(actual.notificationBatches, proof.all_raw_notification_batches)
  assert.deepEqual(actual.replacementReturn, proof.replacement_return)
  assert.deepEqual(actual.resultCleanupErrors, proof.result_cleanup_errors)
  assert.equal(actual.finalReport.terminal, true)
  assert.equal(actual.instanceStable, true)
  assert.equal(actual.trace.unknownErrors.length, 0)
  assert.equal(nestedIndex, proof.nested_returns_by_completion_order.length)
  assert.equal(actual.trace.registrations.length, proof.registrations.length)
  for (const expected of proof.registrations) {
    const observed = actual.trace.registrations.find(registration => registration.id === expected.id)
    assert.equal(observed.attempts, expected.attempts)
    assert.deepEqual(observed.errorsPerAttempt, expected.errors_per_attempt)
  }
  results.push({ id, fixtureSha256: sha(JSON.stringify(fixture)), actual, matchesFrozenIndependentDerivation: true })
}
await fs.writeFile(path.join(output, 'hv-reference-control-result-r001.json'), JSON.stringify({
  executionLayer: '先冻结独立fixture/F03推导，再执行固定r006生产helper。原execute回调动作保留，仅在内存中把nested返回旧[]断言替换为冻结精确ledger，移除旧事件/计数oracle并独立比较新oracle，原文件未改。原其它Error[]/通知/closed断言保留。',
  derivationSha256: sha(derivationBytes), originalRunnerSha256: sha(original),
  productionArchiveSha256: 'c72edd3fbb614fe6c823ac86731b6a07013f74ce3504b4e535d2124ea9e5d566', results
}, null, 2) + '\n')
process.stdout.write(JSON.stringify(results.map(({ id, actual, matchesFrozenIndependentDerivation }) => ({ id, counts: actual.counts, notifications: actual.notificationBatches, nestedReturns: actual.nestedReturns, matchesFrozenIndependentDerivation }))) + '\n')
