import { readFileSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const base = 'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s048/'
const actual = JSON.parse(readFileSync(base + 'pre-review-output/replayed-production-chain-baseline-r001.json', 'utf8')).results
const source = JSON.parse(readFileSync(base + 'design-output/design-production-chain-baseline-r001.json', 'utf8')).results
assert.deepEqual(actual, source, 'replay observation drift')
const checks = [
 ['S048-PINIA-UNDO', 'S048-PINIA-UNDO-BASELINE', a => assert.equal(a.after_phase, 'open')],
 ['S048-HISTORY-PUBLISHED-ROOT', 'S048-HISTORY-PUBLISHED-ROOT-BASELINE', a => assert.equal(a.allows, true)],
 ['S048-CONFIRM-MULTIPLE', 'S048-COMPONENT-MULTIPLE-CONFIRM-BASELINE', a => assert.equal(a.dialog_visible, false)],
 ['S048-PRECHECK-CONFIRM', 'S048-PRECHECK-CONFIRM-BASELINE', a => assert.deepEqual(a.owner.pending, [])],
 ['S048-CREATE-SCALAR', 'S048-CREATE-SCALAR-BASELINE', a => assert.equal(a.owner.targetId, a.dvInfo.id)]
]
const cases = JSON.parse(readFileSync(base + 'cases-r001.json', 'utf8')).cases
const results = checks.map(([id, observation, check]) => {
 const value = actual.find(a => a.id === observation)
 const contract = cases.find(a => a.id === id)
 assert.ok(value && contract, 'missing execution or case')
 let error = null
 try { check(value) } catch (caught) { if(caught.code !== 'ERR_ASSERTION') throw caught; error = caught.message }
 return { id, execution_ok: true, contract_valid: true, result: error ? 'RED' : 'GREEN', expected_fingerprint: contract.expected_failure_fingerprint, assertion: error }
})
const report = { independent_reviewer: '/root/s048_pre_review', probe_execution_exit_code: 0, observation_equal_to_design_baseline: true, expected_failure_count: 5, actual_failure_count: results.filter(a => a.result === 'RED').length, scope: '仅五条真实模块基线重放；不是39案全量RED或修复验收', results }
writeFileSync(base + 'pre-review-output/independent-five-case-assert-result-r001.json', JSON.stringify(report, null, 2) + '\n')
console.log(JSON.stringify({ failure_count: report.actual_failure_count, expected_failure_count: 5, execution_ok: true }))
process.exitCode = report.actual_failure_count ? 1 : 0
