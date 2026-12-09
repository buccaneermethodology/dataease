import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { loadRegistry } from '../../../../../../core/core-frontend/tests/quality/s049-paste-reliability/registry.mjs'
import { applyPredicateApplicability, completeRecordedPredicates } from '../../../../../../core/core-frontend/tests/quality/s049-paste-reliability/observation-evidence.mjs'
const out=path.dirname(fileURLToPath(import.meta.url))
const root=path.resolve(out,'../../../../../..')
const frontend=path.join(root,'core/core-frontend')
const require=createRequire(path.join(frontend,'package.json'))
const {parse}=require('@babel/parser')
const sha=value=>createHash('sha256').update(value).digest('hex')
const clean=value=>{
 if(Array.isArray(value))return value.map(clean)
 if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value)
  .filter(([key])=>!['start','end','loc','extra','comments','leadingComments','trailingComments','innerComments'].includes(key))
  .map(([key,item])=>[key,clean(item)]))
 return value
}
const topFunctions=raw=>{
 const ast=parse(raw,{sourceType:'module'})
 return Object.fromEntries(ast.program.body.flatMap(node=>{
  const declaration=node.type==='ExportNamedDeclaration'?node.declaration:node
  return declaration?.type==='FunctionDeclaration'?[[declaration.id.name,sha(JSON.stringify(clean(declaration)))]]:[]
 }))
}
const functionAudits=[]
for(const [name,allowed] of [
 ['wrapper-traces.mjs',['createWrapperHarness','runCapabilityTrace','observeMetadataIdentity','runMetadataIdentityTrace']],
 ['observation-evidence.mjs',['applyPredicateApplicability','collectPolicyCoverage','completeRecordedPredicates']],
 ['check.mjs',['executeTrace','run','runtimeGate']]
]){
 const relative='core/core-frontend/tests/quality/s049-paste-reliability/'+name
 const before=await readFile(path.join(out,'before',relative),'utf8'),after=await readFile(path.join(root,relative),'utf8')
 const a=topFunctions(before),b=topFunctions(after),names=[...new Set([...Object.keys(a),...Object.keys(b)])]
 const changed=names.filter(name=>a[name]!==b[name])
 assert.ok(changed.every(name=>allowed.includes(name)),name+':UNEXPECTED_FUNCTION_CHANGE')
 functionAudits.push({path:relative,before_sha256:sha(before),after_sha256:sha(after),changed_functions:changed,
  unchanged_functions:names.filter(name=>a[name]===b[name]).map(name=>({name,normalized_ast_sha256:a[name]}))})
}
const registry=await loadRegistry()
const affected=registry.traces.filter(trace=>trace.case_id==='S049-CAPABILITY-DEV-PERMISSION'||trace.id==='S049-CAPABILITY-QUERY-ADAPTER/metadata-mismatch')
assert.equal(affected.length,6)
const affectedIds=new Set(affected.map(trace=>trace.id))
const oldFile=path.join(root,'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s049/test-observer-repair-output-r002/full-733-r001/stdout')
const oldBytes=await readFile(oldFile),old=JSON.parse(oldBytes)
const reused=old.results.filter(row=>!affectedIds.has(row.id))
assert.equal(reused.length,727)
const keys=['predicate_results','violations','applicable_observation_gaps','policy_obligations','observation_gaps']
const projection=[]
for(const row of reused){
 const trace=registry.traces.find(value=>value.id===row.id)
 const result=applyPredicateApplicability(trace,completeRecordedPredicates(trace,structuredClone(row)))
 const before=JSON.stringify(Object.fromEntries(keys.map(key=>[key,row[key]])))
 const after=JSON.stringify(Object.fromEntries(keys.map(key=>[key,result[key]])))
 assert.equal(after,before,'UNCHANGED_TRACE_PROJECTION_DRIFT:'+row.id)
 projection.push({id:row.id,base_run_id:row.run_id,base_source_fingerprint:row.test_source_fingerprint,
  behavior_verdict:row.behavior_verdict,projection_sha256:sha(before)})
}
const report={schema_version:'s049_source_form_reuse_analysis_v1',
 base_archive_sha256:'d41e93d263bb366d784c962c27a6fbd4c8a0573b083f6edbc94eabaf31782214',
 base_full_run_id:old.run_id,base_test_source_fingerprint:old.test_source_fingerprint,base_stdout_sha256:sha(oldBytes),
 affected_trace_ids:affected.map(trace=>trace.id),reused_trace_count:727,
 function_audits:functionAudits,projection_control_only:true,
 reuse_reason:'六条之外的source-role分支不命中。既有runtime门256组合等价，原ready首参数/返回/try边界保留，新增第二上下文仅为metadata观察，既有调用方回调忽略。其它函数归一AST保持，原727投影逐值保持。版本变化单列，原运行仅绑定d41e93。',
 reused_traces:projection,
 c2_reason:'c2-current/resource-traces/harness/controlled-clock原字节相同，C2直接调用evaluatePredicates与observedFingerprint归一AST相同，新增DEV source角色分支不命中。旧86继续引用d41e93原限实际结果。',
 old52_reason:'原52入口、生产及其余候选字节保持，逆向S049入口仅C2桥。原legacy52-reuse及d41e93独立复核的来源责任沿用，当前四改文件均在S049域。',
 mixed_run_claim:false}
await writeFile(path.join(out,'reuse-analysis-r001.json'),JSON.stringify(report,null,2)+'\n')
console.log(JSON.stringify({affected:6,reused:727,projection_equal:true,function_changes:functionAudits.map(value=>[value.path,value.changed_functions])}))
