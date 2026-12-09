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
assert.equal(sha(derivationBytes), '09a70ab2c9debe8aeeb505d47e252cf139a73321784b9f00f74bb714d7d94cbc')
const derivation = JSON.parse(derivationBytes)
const runner = await fs.readFile(path.join(repository, 'core/core-frontend/tests/g2-render-ownership/check.mjs'), 'utf8')
assert.equal(sha(runner), '0155a4e0e0a9dac40046c044b21410d4121b1177542604d48fb5e43a1d01d21f')
const ast = ts.createSourceFile('check.mjs', runner, ts.ScriptTarget.Latest, true)
const functions = []
ts.forEachChild(ast, node => { if (ts.isFunctionDeclaration(node)) functions.push(node.getText(ast)) })
const original = new Function('assert', functions.join('\n') + '\nreturn {environment,captureInvocation,driveDeferred,bounded,requireExpectedFailure,assertResultChannel,applyOperations,assertOperationChannels,assertNotificationChannel}') (assert)
const candidate = JSON.parse(await fs.readFile(path.join(output, '../legacy-policy-candidate-r001.json'), 'utf8'))
const caseFile = path.join(repository, candidate.sources[0].path)
const caseBytes = await fs.readFile(caseFile)
assert.equal(sha(caseBytes), 'f4348c739094943db73872ebc974d9b5048186d627c5022df2fa9c33d5fd2bba')
const cases = JSON.parse(caseBytes).cases
const bundle = await build({
  entryPoints: [path.join(frontend, 'src/views/chart/components/views/components/g2-render-attempt.ts')],
  bundle: true, write: false, platform: 'node', format: 'esm', target: 'node18', logLevel: 'silent',
  plugins: [{ name: 'frozen-alias', setup(build) {
    build.onResolve({ filter: /^@\// }, args => ({ path: path.join(frontend, 'src', args.path.slice(2)) + '.ts' }))
  } }]
})
const production = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'))
const results = []
for (const id of ['G2OWN-020', 'G2OWN-021', 'G2OWN-022', 'G2OWN-023']) {
  const proof = derivation.proofs.find(proof => proof.id === id)
  const item = cases.find(item => item.id === id)
  const state = original.environment(item)
  const registrations = [], attempts = []
  const createAttempt = options => production.createG2RenderAttempt({
    ...options,
    setup(scope) {
      const replace = scope.replaceCleanup
      scope.replaceCleanup = (key, callback) => {
        const registration = { key, id: null, calls: 0, errors: [] }
        registrations.push(registration)
        return replace(key, () => {
          const index = state.events.length
          registration.calls++
          try {
            const result = callback()
            registration.errors.push(null)
            return result
          } catch (error) {
            registration.errors.push(state.errorIds.get(error) || 'UNKNOWN_ERROR')
            throw error
          } finally {
            const family = state.events[index]?.replace('cleanup:', '')
            registration.id ||= family + '-1'
            attempts.push({ id: registration.id, attempt: registration.calls, eventIndex: index })
          }
        })
      }
      return options.setup(scope)
    }
  })
  const settled = original.captureInvocation(createAttempt, state)
  if (item.arrange.stale_at?.endsWith('_deferred'))
    assert.equal(await original.driveDeferred(state, settled, item.arrange.stale_at.replace('_deferred', '')), true)
  const captured = await original.bounded(settled, id)
  original.requireExpectedFailure(captured, item, state)
  original.assertResultChannel(item, state, captured)
  if (item.arrange.operation) original.applyOperations(state, captured.result, item.arrange.operation)
  original.assertOperationChannels(item, state)
  original.assertNotificationChannel(item, state)
  for (let turn = 0; turn < 4; turn++) await Promise.resolve()
  const retryIndexes = new Set(attempts.filter(attempt => attempt.attempt > 1).map(attempt => attempt.eventIndex))
  const projection = state.events.filter((_, index) => !retryIndexes.has(index))
  const multiplicity = {}
  for (const event of state.events) {
    if (event.startsWith('cleanup:') || event === 'destroy' || event.startsWith('notify:'))
      multiplicity[event] = (multiplicity[event] || 0) + 1
  }
  const projected = projection.filter(event => event.startsWith('cleanup:') || event === 'destroy' || event.startsWith('notify:'))
  const label = errors => errors.map(error => state.errorIds.get(error) || 'UNKNOWN_ERROR')
  const cleanupErrors = captured.ok ? captured.result.cleanupErrors : captured.error.cleanupErrors
  assert.deepEqual(projected, proof.first_attempt_projection)
  assert.deepEqual(multiplicity, proof.raw_event_multiplicity)
  assert.deepEqual(label(cleanupErrors), proof.result_cleanup_errors)
  assert.deepEqual(state.notificationBatches.map(label), proof.raw_notification_batches)
  assert.equal(state.scope.instance, state.instance)
  assert.equal(state.scope.closed, true)
  assert.equal(state.scope.cleanupReport().terminal, true)
  assert.equal(state.destroyCount, proof.sdk_destroy_calls)
  assert.equal(registrations.length, proof.registrations.length)
  for (const expected of proof.registrations) {
    const observed = registrations.find(registration => registration.id === expected.id)
    assert.equal(observed.calls, expected.attempts)
    assert.deepEqual(observed.errors, expected.errors_per_attempt)
  }
  assert.deepEqual(state.scope.dispose(), [])
  results.push({ id, events: state.events, projected, multiplicity, cleanupErrorIds: label(cleanupErrors), notificationBatches: state.notificationBatches.map(label), registrations, attempts, finalReport: state.scope.cleanupReport(), originalNonEventAssertionsKept: true, matchesFrozenIndependentDerivation: true })
}
await fs.writeFile(path.join(output, 'helper-reference-control-result-r001.json'), JSON.stringify({
  executionLayer: '固定r006生产helper，复用原check.mjs原environment与原Error[]/通知/primary cause/返回断言。只按独立registration实际attempt标记投影第二轮事件，不按字符串去重。原文件和候选保持。',
  derivationSha256: sha(derivationBytes), results
}, null, 2) + '\n')
process.stdout.write(JSON.stringify(results.map(({ id, registrations, matchesFrozenIndependentDerivation }) => ({ id, registrations, matchesFrozenIndependentDerivation }))) + '\n')
