import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import path from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
const {vendorCleanupObservation}=await import(pathToFileURL(path.join(process.cwd(),'tests/quality/s049-paste-reliability/observation-evidence.mjs')))
const load=async file=>JSON.parse(await readFile(file,'utf8'))
const [healthyPath,beforePath,afterPath]=process.argv.slice(2)
const healthy=await load(healthyPath),before=await load(beforePath),after=await load(afterPath)
const badId='S049-REGRESSION-RESOURCE-HISTORY/C2-RD-THROW-01-unmount_then_handle_dispose/persistent-local-before-invoke'
const beforeRow=before.results.find(row=>row.id===badId),afterRow=after.results.find(row=>row.id===badId),healthyRow=healthy.results.find(row=>row.id===badId)
assert.equal(beforeRow.behavior_verdict,'pass')
assert.equal(afterRow.execution_verdict,'ok')
assert.equal(afterRow.behavior_verdict,'not_observed')
assert.equal(afterRow.observations.production_cleanup_report.unavailable_code,'MAP_COMPONENT_ANCESTRY_MISSING')
assert.equal(afterRow.observations.production_cleanup_report.other_items_attempted,undefined)
assert.equal(healthyRow.behavior_verdict,'pass')
const binding=healthyRow.observations.sdk_scope_bindings[0]
const roles=['chart:map-refresh:']
const observe=value=>vendorCleanupObservation([],roles,{target_bindings:[value]})
assert.equal(observe(binding).other_items_attempted,true)
assert.equal(binding.ownership_edges.length,1)
assert.equal(binding.ownership_edges[0].component_parent_scope_identities.length,1)
assert.equal(binding.component_report_sources.length,1)
assert.equal(binding.component_report_sources[0].original_reader_absorbed,true)
const mutations=[
 ['empty-ownership-edges',value=>value.ownership_edges=[]],
 ['empty-component-parent-set',value=>value.ownership_edges[0].component_parent_scope_identities=[]],
 ['missing-component-parent-set',value=>delete value.ownership_edges[0].component_parent_scope_identities],
 ['duplicate-component-parent',value=>value.ownership_edges[0].component_parent_scope_identities.push(value.ownership_edges[0].component_parent_scope_identities[0])],
 ['multiple-component-parents',value=>value.ownership_edges[0].component_parent_scope_identities.push(999)],
 ['duplicate-refresh-ownership',value=>value.ownership_edges.push(value.ownership_edges[0])],
 ['missing-original-reader-source',value=>delete value.component_report_sources],
 ['reader-not-absorbed',value=>value.component_report_sources[0].original_reader_absorbed=false],
 ['multiple-component-sources',value=>value.component_report_sources.push(value.component_report_sources[0])],
 ['missing-component-report',value=>value.owner_reports=[]],
 ['wrong-component-source-parent',value=>value.component_report_sources[0].component_parent_scope_identity++],
 ['wrong-component-report-index',value=>value.component_report_sources[0].owner_report_index=1]
]
const results=[]
for(const [name,mutate] of mutations){const changed=structuredClone(binding);mutate(changed);const result=observe(changed);assert.equal(result.unavailable_code,'MAP_COMPONENT_ANCESTRY_MISSING',name);assert.equal(result.other_items_attempted,undefined);results.push({name,rejected:true,layer:'健康实际scope/组件reader来源观察字段变异',unavailable_code:result.unavailable_code})}
const inputFiles=[]
for(const file of [healthyPath,beforePath,afterPath])inputFiles.push({path:file,sha256:createHash('sha256').update(await readFile(file)).digest('hex')})
console.log(JSON.stringify({schema_version:'s049_component_ancestry_controls_v1',input_files:inputFiles,real_single_mutation:{trace_id:badId,before_behavior:beforeRow.behavior_verdict,after_behavior:afterRow.behavior_verdict,healthy_behavior:healthyRow.behavior_verdict,after_code:afterRow.observations.production_cleanup_report.unavailable_code},healthy_component_sources:binding.component_report_sources,negative_controls:results,original_case_denominator_contribution:0,claim_ceiling:'一个真实生产坏实现集成反例与12个实际观察字段最小控制；真实生产变异只在独立tmp执行'}))
