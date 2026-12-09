import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { createWrapperHarness } from '/var/folders/l1/r6bpxxvj087bgky2q98zlqvh0000gn/T/s049-source-form-validator-wl2lp9rn/core/core-frontend/tests/quality/s049-paste-reliability/wrapper-traces.mjs'
import { loadRegistry } from '/var/folders/l1/r6bpxxvj087bgky2q98zlqvh0000gn/T/s049-source-form-validator-wl2lp9rn/core/core-frontend/tests/quality/s049-paste-reliability/registry.mjs'
import { runtimeGate } from '/var/folders/l1/r6bpxxvj087bgky2q98zlqvh0000gn/T/s049-source-form-validator-wl2lp9rn/core/core-frontend/tests/quality/s049-paste-reliability/check.mjs'
import { recordPredicateCheck, completeRecordedPredicates, applyPredicateApplicability, collectPolicyCoverage } from '/var/folders/l1/r6bpxxvj087bgky2q98zlqvh0000gn/T/s049-source-form-validator-wl2lp9rn/core/core-frontend/tests/quality/s049-paste-reliability/observation-evidence.mjs'
const registry=await loadRegistry()
const baseline=JSON.parse(await readFile(new URL('./baseline-dev.stdout',import.meta.url),'utf8'))
const sourceRows=baseline.source_constraints.items
assert.equal(sourceRows.length,5)
for(const item of sourceRows){
 assert.equal(item.expected,false)
 assert.equal(Object.hasOwn(item,'actual'),false)
 assert.equal(item.source_constraint_status,'pending_independent_source_review')
 assert.ok(item.review_owner.includes('S049')&&item.review_owner.includes('S053'))
 assert.equal(item.review_checkpoints.length,3)
}
assert.equal(runtimeGate(baseline).exit,0)
assert.equal(runtimeGate(baseline).overall_verdict,'pass')
const allAllow=baseline.results.find(row=>row.id.endsWith('/all-allow'))
const trace=registry.traces.find(value=>value.id===allAllow.id)
const controls=[]
for(const mode of ['runtime-fail','runtime-unknown','source-value-is-not-evidence']){
 const observations=structuredClone(allAllow.observations), violations=[]
 if(mode==='runtime-fail') recordPredicateCheck(observations,violations,'all_three_allow_dev_supported_dispatch',0,1)
 if(mode==='runtime-unknown'){
  delete observations.all_three_allow_dev_supported_dispatch
  delete observations.predicate_checks.all_three_allow_dev_supported_dispatch
 }
 observations.deferred_modules_wired=false
 const result=applyPredicateApplicability(trace,completeRecordedPredicates(trace,{observations,violations}))
 const original=result.predicate_results.find(value=>value.predicate==='deferred_modules_wired')
 assert.equal(original.status,'not_observed')
 assert.equal(Object.hasOwn(original,'actual'),false)
 const rows=baseline.results.map(row=>row.id===allAllow.id?{...row,...result}:row)
 const coverage=collectPolicyCoverage(registry,registry.traces.filter(value=>value.case_id===trace.case_id),rows)
 const report={selected:5,execution_errors:0,source_drift:[],business_red:result.violations.length,
  structural_gaps:0,applicable_observation_gap_traces:result.applicable_observation_gaps.length,
  policy_unobserved:coverage.unobserved.length,policy_failures:coverage.failures.length,
  source_constraints:baseline.source_constraints}
 const gate=runtimeGate(report)
 assert.equal(gate.exit,mode==='source-value-is-not-evidence'?0:1)
 assert.equal(gate.overall_verdict,mode==='runtime-fail'?'fail':mode==='runtime-unknown'?'not_observed':'pass')
 controls.push({mode,synthetic_gate_control_only:true,gate,source_constraint:original,violations:result.violations,
  applicable_observation_gaps:result.applicable_observation_gaps,coverage})
}
let truthTable=0
for(let bits=0;bits<128;bits++)for(const selected of [1,5]){
 const report={selected,execution_errors:bits&1?1:0,source_drift:bits&2?['controlled-drift']:[],
  business_red:bits&4?1:0,policy_failures:bits&8?1:0,structural_gaps:bits&16?1:0,
  applicable_observation_gap_traces:bits&32?1:0,policy_unobserved:bits&64?1:0}
 const oldOverall=report.execution_errors||report.source_drift.length?'execution_error':
  report.business_red||report.policy_failures?'fail':report.structural_gaps||report.applicable_observation_gap_traces||report.policy_unobserved?'not_observed':'pass'
 const oldExit=report.execution_errors||report.source_drift.length?2:report.business_red||report.policy_failures||report.structural_gaps||report.applicable_observation_gap_traces||(selected>1&&report.policy_unobserved)?1:0
 assert.equal(runtimeGate(report).overall_verdict,oldOverall)
 assert.equal(runtimeGate(report).exit,oldExit)
 truthTable++
}
const fixture=registry.materialized_fixtures[registry.traces.find(value=>value.id==='S049-POSITIVE-G2/default').fixture_id]
const compatibility=[]
for(const mode of ['without-callback','existing-first-argument-with-context']){
 let h,callbackCount=0
 try{
  h=await createWrapperHarness(fixture,mode==='without-callback'?{}:{
   readyTransform(ready,context){
    callbackCount++
    assert.equal(ready.handle,context.child.handle)
    assert.equal(context.input.kind,'queried')
    return ready
   }
  })
  await h.run()
  assert.equal(h.settlements[0].ok,true)
  compatibility.push({mode,callbackCount,result:structuredClone(h.settlements[0]),
   canonical_filter:JSON.parse(JSON.stringify(h.canonical.customFilter)),query_count:h.queries.length})
 }finally{if(h)await h.cleanup()}
}
assert.deepEqual(compatibility[0].result,compatibility[1].result)
assert.deepEqual(compatibility[0].canonical_filter,compatibility[1].canonical_filter)
assert.equal(compatibility[0].query_count,compatibility[1].query_count)
assert.equal(compatibility[1].callbackCount,1)
await writeFile(new URL('./independent-gate-callback-r001.json',import.meta.url),JSON.stringify({all_expected:true,
 runtime_pass_keeps_source_review_pending:true,original_source_constraint_count:sourceRows.length,
 controls,old_runtime_gate_truth_table_matches:truthTable,compatibility},null,2)+'\n')
console.log(JSON.stringify({all_expected:true,gate_controls:controls.length,old_gate_combinations:truthTable,callback_controls:compatibility.length}))
