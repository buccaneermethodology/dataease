import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import { loadRegistry } from '../../../../../../core/core-frontend/tests/quality/s049-paste-reliability/registry.mjs'
import { aggregateC2Rows } from '../../../../../../core/core-frontend/tests/quality/s049-paste-reliability/check.mjs'
import { recordPredicateCheck, recordBoundedRecoveryCheck, completeRecordedPredicates, applyPredicateApplicability, collectPolicyCoverage } from '../../../../../../core/core-frontend/tests/quality/s049-paste-reliability/observation-evidence.mjs'
const registry = await loadRegistry()
const controls = []
for (const [id, predicate, actual, oracle, original] of [
 ['S049-POSITIVE-G2/default', 'canonical_filter', { items: ['wrong'] }, { items: ['right'] }, 'customFilter'],
 ['S049-POST-ADOPT-ERRORS/old-first', 'cleanup_errors_reported_without_sensitive_data', false, true, 'cleanup_errors']
]) {
 const trace = registry.traces.find(value=>value.id===id)
 const observations = {}, violations = []
 recordPredicateCheck(observations, violations, predicate, actual, oracle)
 const result = applyPredicateApplicability(trace, completeRecordedPredicates(trace, {observations,violations}))
 assert.equal(result.predicate_results.find(value=>value.predicate===original).status,'fail')
 assert.ok(result.violations.some(value=>value.predicate===predicate))
 assert.ok(result.violations.some(value=>value.predicate===original))
 controls.push({name:'alias-preserves-real-failure',id,result})
}
const u02 = registry.traces.filter(value=>value.case_id==='S049-U02')
const mixed = u02.map((trace,index)=>{
 const observations={},violations=[]
 recordBoundedRecoveryCheck(observations,violations,{attempts:index===0?3:1,finite_limit:2,pending_recovery:0,terminal:true,unbounded_schedule:false})
 return {id:trace.id,case_id:trace.case_id,run_id:'synthetic-mixed',test_source_fingerprint:'synthetic-only',...applyPredicateApplicability(trace,completeRecordedPredicates(trace,{observations,violations}))}
})
const mixedCoverage=collectPolicyCoverage(registry,u02,mixed)
assert.equal(mixedCoverage.entries.find(value=>value.predicate==='infinite_recovery_promised').status,'fail')
controls.push({name:'one-budget-violation-among-valid-witnesses-is-rejected',synthetic_only:true,coverage:mixedCoverage})
const query=registry.traces.find(value=>value.id==='S049-CAPABILITY-QUERY-ADAPTER/static-picture')
const missing=applyPredicateApplicability(query,completeRecordedPredicates(query,{observations:{},violations:[]}))
assert.ok(missing.applicable_observation_gaps.some(value=>value.predicate==='static_picture_queries'))
assert.ok(missing.predicate_results.find(value=>value.predicate==='threshold_picture_wire').contribution==='not_contributed_by_this_sequence')
controls.push({name:'own-matrix-contribution-missing-is-unknown',result:missing})
const context={runId:'synthetic-current-c2-unknown',testSourceFingerprint:'synthetic-only'}
const c2=registry.traces.filter(value=>value.parameters.historical_case_id).map(trace=>({id:trace.id,fixture_id:trace.fixture_id,fixture_sha256:trace.fixture_sha256,run_id:context.runId,test_source_fingerprint:context.testSourceFingerprint,frozen_registry_sha256:registry.materialized_registry_sha256,fixtures_sha256:registry.materialized_fixtures_sha256,execution_verdict:'ok',behavior_verdict:'not_observed',observations:{},source_refs:[],predicate_results:[]}))
const summaryTrace=registry.traces.find(value=>value.id==='S049-REGRESSION-RESOURCE-HISTORY/c2-current50')
const raw=aggregateC2Rows(summaryTrace,registry,c2,context)
const result=applyPredicateApplicability(summaryTrace,completeRecordedPredicates(summaryTrace,raw))
assert.equal(result.violations.length,0)
assert.ok(result.applicable_observation_gaps.length>0)
controls.push({name:'all-current-c2-unknown-keeps-no-business-failure',synthetic_only:true,result})
await writeFile(new URL('./mapping-controls-r001.json',import.meta.url),JSON.stringify({all_expected:true,controls},null,2)+'\n')
console.log(JSON.stringify({all_expected:true,controls:controls.length}))
