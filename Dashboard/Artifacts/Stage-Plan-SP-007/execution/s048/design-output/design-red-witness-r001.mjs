import { spawnSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
const target=path.resolve('Dashboard/Artifacts/Stage-Plan-SP-007/execution/s048')
const run=spawnSync(process.execPath,[path.join(target,'design-output/design-production-chain-probe-r001.mjs')],{encoding:'utf8'})
if(run.status!==0) { process.stderr.write(run.stderr); throw Error('EXECUTION_FAILURE_IS_NOT_RED') }
const actual=JSON.parse(readFileSync(path.join(target,'design-output/design-production-chain-baseline-r001.json'),'utf8')).results
const cases=JSON.parse(readFileSync(path.join(target,'cases-r001.json'),'utf8')).cases
const checks=[
 ['S048-PINIA-UNDO','S048-PINIA-UNDO-BASELINE',a=>assert.equal(a.after_phase,'open')],
 ['S048-HISTORY-PUBLISHED-ROOT','S048-HISTORY-PUBLISHED-ROOT-BASELINE',a=>assert.equal(a.allows,true)],
 ['S048-CONFIRM-MULTIPLE','S048-COMPONENT-MULTIPLE-CONFIRM-BASELINE',a=>assert.equal(a.dialog_visible,false)],
 ['S048-PRECHECK-CONFIRM','S048-PRECHECK-CONFIRM-BASELINE',a=>assert.deepEqual(a.owner.pending,[])],
 ['S048-CREATE-SCALAR','S048-CREATE-SCALAR-BASELINE',a=>assert.equal(a.owner.targetId,a.dvInfo.id)]
]
const results=checks.map(([id,baseline,check])=>{
 const contract=cases.find(c=>c.id===id); const observed=actual.find(c=>c.id===baseline)
 assert.ok(contract&&observed,'CONTRACT_OR_EXECUTION_CASE_MISSING')
 let assertion
 try { check(observed) } catch(error) { if(error.code!=='ERR_ASSERTION')throw error; assertion=error.message }
 return {id,contract_valid:true,execution_ok:true,expected_fingerprint:contract.expected_failure_fingerprint,result:assertion?'RED':'GREEN',test_exit:assertion?1:0,assertion:assertion||null,observed}
})
const report={scope:'仅五个已实际执行关键反例；不替代39案完整测试、真实API/browser或独立Validation',command:'node design-red-witness-r001.mjs',execution_ok:true,results}
writeFileSync(path.join(target,'design-output/design-red-witness-result-r001.json'),JSON.stringify(report,null,2)+'\n')
process.stdout.write(JSON.stringify(results.map(({id,result,expected_fingerprint})=>({id,result,expected_fingerprint})),null,2)+'\n')
process.exitCode=results.some(x=>x.result==='RED')?1:0
