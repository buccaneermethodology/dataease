import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { build } from 'esbuild'
import { runHarness } from './harness.mjs'

const frontend = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..')
const repo = path.resolve(frontend, '../..')
const frozen = path.join(repo, 'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s050')
const sha = bytes => createHash('sha256').update(bytes).digest('hex')
const specBytes = await readFile(path.join(frozen, 'cases-r002.json'))
assert.equal(
  sha(specBytes),
  '5dcf5db8ee08424457915a406f3f93885ff68c850c2a8441104f8340a722bcd8',
  'FROZEN_CASE_DRIFT'
)
const spec = JSON.parse(specBytes)
const modelPath = path.join(
  frontend,
  'src/custom-component/filter-copy/query-single-select-observation-async.ts'
)
const bundle = await build({
  entryPoints: [modelPath],
  bundle: true,
  write: false,
  format: 'esm',
  platform: 'node'
})
const model = await import(
  'data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64')
)
function modelOnly(trace) {
  const pool = structuredClone(spec.async_fixture.model_reference_pool)
  const hydrate = value =>
    Array.isArray(value)
      ? value.map(hydrate)
      : value && typeof value === 'object'
      ? Object.keys(value).length === 1 && value.ref
        ? pool[value.ref]
        : Object.fromEntries(Object.entries(value).map(([key, item]) => [key, hydrate(item)]))
      : value
  let state = hydrate(spec.async_fixture.model_state_at_initial_response)
  let captured = hydrate(spec.async_fixture.model_captured_initial)
  const initial = trace.events[0].event === 'start-initial-late-selection'
  if (!initial) {
    const next = model.handleInitialEnumResponse({
      state,
      captured,
      response: { values: ['A', 'X'], error: null }
    })
    captured = { ...state.identity, requestId: 3, runtimeGeneration: 2, selectedValue: 'C' }
    assert.deepEqual(next.verificationRequest, captured, 'INDEPENDENT_MODEL_CAPTURE')
    state = next.state
  }
  const field = trace.events[1].field
  captured = {
    ...captured,
    [field]:
      field === 'componentRaw'
        ? pool['component-other']
        : field === 'conditionRaw'
        ? pool['condition-other']
        : typeof captured[field] === 'number'
        ? captured[field] + 1
        : 'different'
  }
  const before = JSON.stringify({ state, captured })
  const result = model[initial ? 'handleInitialEnumResponse' : 'handleVerificationEnumResponse']({
    state,
    captured,
    response: { values: trace.events.at(-1).values, error: null }
  })
  assert.equal(result.applied, trace.expected.applied)
  assert.equal(result.state === state, trace.expected.state_reference_same)
  assert.equal(JSON.stringify({ state, captured }), before)
  return {
    id: trace.id,
    domain: trace.domain,
    mismatch: field,
    applied: result.applied,
    state_reference_same: result.state === state,
    no_input_mutation: true
  }
}
const results = []
const selected = process.argv.find(arg => arg.startsWith('--case='))?.slice(7)
for (const trace of spec.async_traces.filter(item => !selected || item.id === selected)) {
  try {
    const actual =
      trace.domain === 'model-only' ? modelOnly(trace) : await runHarness({ trace, spec })
    results.push({
      id: trace.id,
      contract_verdict: 'valid',
      execution_verdict: 'ok',
      behavior: 'pass',
      actual
    })
  } catch (error) {
    results.push({
      id: trace.id,
      contract_verdict: 'valid',
      execution_verdict: error.code === 'ERR_ASSERTION' ? 'ok' : 'error',
      behavior: error.code === 'ERR_ASSERTION' ? 'fail' : 'not_evaluated',
      fingerprint: error.message,
      cleanup: error.qualityReport || null
    })
  }
}
const controls = []
if (!selected) {
  for (const control of spec.controls) {
    const ids = control.id === 'S050-CTRL-IMPORT' ? ['S050-ASYNC-contains'] : control.must_reject
    const witnesses = []
    for (const id of ids) {
      const trace = spec.async_traces.find(item => item.id === id)
      let thrown
      try {
        await runHarness({
          trace,
          spec,
          mutateModel: control.id === 'S050-CTRL-MODEL',
          mutateComponent: control.id === 'S050-CTRL-SFC',
          mutateIdentity: control.id === 'S050-CTRL-IDENTITY',
          unknownImport: control.id === 'S050-CTRL-IMPORT',
          mutateExpected: control.id === 'S050-CTRL-ASSERT'
        })
      } catch (error) {
        thrown = error
      }
      assert.ok(thrown, control.id + '_WAS_NOT_REJECTED_' + id)
      if (control.execution_expected === 'error')
        assert.match(thrown.message, /UNKNOWN_MOCK_IMPORT: test:undeclared.vue/)
      else {
        assert.equal(thrown.code, 'ERR_ASSERTION', 'CONTROL_EXECUTION_MUST_BE_OK')
        assert.match(
          thrown.message,
          control.id === 'S050-CTRL-MODEL'
            ? /MODEL_LITERAL_ORACLE/
            : control.id === 'S050-CTRL-SFC'
            ? /REAL_SFC_MODEL_DIFFERENCE|SFC_LITERAL_ORACLE/
            : control.id === 'S050-CTRL-IDENTITY'
            ? /STALE_RESPONSE_NOOP/
            : /MODEL_LITERAL_ORACLE|SFC_LITERAL_ORACLE/
        )
      }
      assert.equal(thrown.qualityReport.descriptors_restored, true)
      assert.equal(thrown.qualityReport.temp_removed, true)
      witnesses.push({ id, fingerprint: thrown.message, cleanup: thrown.qualityReport })
    }
    controls.push({
      id: control.id,
      contract_verdict: 'valid',
      execution_verdict: control.execution_expected,
      behavior: control.behavior_expected,
      rejected: true,
      witnesses
    })
  }
}
const sources = await Promise.all(
  [
    'src/custom-component/v-query/Select.vue',
    'src/custom-component/filter-copy/query-single-select-observation-async.ts',
    'src/custom-component/v-query/cascade-utils.ts',
    'src/utils/componentUtils.ts',
    'tests/quality/s050-query-observation/harness.mjs',
    'tests/quality/s050-query-observation/check.mjs'
  ].map(async file => ({
    path: 'core/core-frontend/' + file,
    sha256: sha(await readFile(path.join(frontend, file))),
    serialization: 'raw_bytes'
  }))
)
const failed = results.filter(item => item.behavior !== 'pass')
console.log(
  JSON.stringify({
    argv: process.argv,
    cwd: process.cwd(),
    node: process.version,
    cases_sha256: sha(specBytes),
    sources,
    total: results.length,
    passed: results.length - failed.length,
    failed: failed.length,
    results,
    controls,
    boundary:
      '完整真实Select SFC的隔离Vue渲染/Promise/watch/生命周期；SDK/Store/UI/平台工具为显式mock，内部cascade与componentUtils及所有新增helper真实解析；模型独立输入。未证明浏览器视觉、网络或保存持久化。'
  })
)
process.exitCode = failed.length ? 1 : 0
