import assert from 'node:assert/strict'
import {readFile,writeFile} from 'node:fs/promises'
import {spawnSync} from 'node:child_process'
import {fileURLToPath,pathToFileURL} from 'node:url'
import path from 'node:path'
const root=fileURLToPath(new URL('../../../../../../',import.meta.url))
const base=path.join(root,'core/core-frontend/tests/quality/s049-paste-reliability')
const {loadRegistry,canonicalSha,sha,frozen}=await import(pathToFileURL(path.join(base,'registry.mjs')))
const {createStoreHarness}=await import(pathToFileURL(path.join(base,'harness.mjs')))
const {createRendererHarness}=await import(pathToFileURL(path.join(base,'resource-harness.mjs')))
const {runResourceTrace}=await import(pathToFileURL(path.join(base,'resource-traces.mjs')))
const registry=await loadRegistry()
const controls=[]
const fixture=Object.values(registry.materialized_fixtures).find(value=>value.selector==='line')
async function expectScopeFailure(id,options,factory){
  let h,caught
  try{
    h=await createStoreHarness(fixture,options)
    await factory?.(h)
    await h.cleanup()
  }catch(error){
    caught=error
    if(h){try{await h.cleanup(error)}catch(finalError){caught=finalError}}
  }
  assert.ok(caught,id+':EXPECTED_FAILURE_NOT_OBSERVED')
  assert.equal(caught.qualityReport.descriptors_restored,true,id+':DESCRIPTORS')
  assert.equal(caught.qualityReport.temp_removed,true,id+':TEMP')
  controls.push({id,verdict:'pass',observed_error:caught.message,cleanup:caught.qualityReport})
}
await expectScopeFailure('LOAD_FAILURE_FINALLY',{failAt:'load'})
await expectScopeFailure('MOUNT_FAILURE_FINALLY',{scopeOptions:{failAt:'mount',failMount:1}},h=>createRendererHarness({storeHarness:h,fixture}))
await expectScopeFailure('CLEANUP_FAILURE_REPORTED',{scopeOptions:{cleanupFailure:true}},h=>createRendererHarness({storeHarness:h,fixture}))
{
  const trace=registry.traces.find(value=>value.parameters.slot_id==='g2-owned/g2-timer')
  const faulty={...registry,resource_slots:registry.resource_slots.map(slot=>slot.id==='g2-owned/g2-timer'?{...slot,source:{...slot.source,anchor:'__INVALID_RESOURCE_ANCHOR_NEGATIVE_CONTROL__'}}:slot)}
  let caught
  try{await runResourceTrace(trace,registry.materialized_fixtures[trace.fixture_id],faulty)}catch(error){caught=error}
  assert.ok(caught?.message.includes('RESOURCE_INJECTION_ANCHOR_NOT_FOUND'),'INJECTION_NEGATIVE_CONTROL')
  assert.equal(caught.qualityReport.descriptors_restored,true)
  assert.equal(caught.qualityReport.temp_removed,true)
  controls.push({id:'INVALID_INJECTION_BINDING_REJECTED',verdict:'pass',observed_error:caught.message,mutation:'仅负控内存派生source锚；原件与expected未改',cleanup:caught.qualityReport})
}
const c2=path.join(base,'c2-current.mjs')
for(const [id,args,errorCode]of [
  ['C2_DUPLICATE_ARGUMENT',['--case','C2-RD-001','--case','C2-RD-001'],'DUPLICATE_C2_ARGUMENT'],
  ['C2_UNKNOWN_CASE',['--case','__UNKNOWN_CASE__'],'UNKNOWN_C2_CASE_OR_SCENARIO'],
  ['C2_UNKNOWN_SCENARIO',['--case','C2-RD-001','--scenario','__UNKNOWN_SCENARIO__'],'UNKNOWN_C2_CASE_OR_SCENARIO'],
  ['C2_EMPTY_ARGUMENT',['--case'],'UNKNOWN_C2_ARGUMENT']
]){
  const child=spawnSync(process.execPath,[c2,...args],{cwd:root,encoding:'utf8',maxBuffer:2*1024*1024})
  assert.notEqual(child.status,0,id)
  assert.ok(child.stderr.includes(errorCode),id+':WRONG_ERROR')
  controls.push({id,verdict:'pass',argv:['node',path.relative(root,c2),...args],exit_code:child.status,expected_error:errorCode,stderr_excerpt:child.stderr.split('\n').slice(0,4).join('\n')})
}
const candidates=[]
for(const name of ['resource-harness.mjs','resource-traces.mjs','c2-current.mjs']){
  const filename=path.join(base,name)
  const bytes=await readFile(filename)
  const syntax=spawnSync(process.execPath,['--check',filename],{encoding:'utf8'})
  assert.equal(syntax.status,0,name+':SYNTAX')
  candidates.push({path:path.relative(root,filename),sha256:sha(bytes),bytes:bytes.length})
}
const lint=spawnSync(path.join(root,'core/core-frontend/node_modules/.bin/eslint'),candidates.map(value=>value.path.replace('core/core-frontend/','')),{cwd:path.join(root,'core/core-frontend'),encoding:'utf8'})
assert.equal(lint.status,0,'FOCUSED_ESLINT:'+lint.stdout+lint.stderr)
const production=[]
for(const ref of new Map(registry.resource_slots.map(slot=>[slot.source.path,slot.source])).values()){
  const actual=sha(await readFile(path.join(root,ref.path)))
  assert.equal(actual,ref.sha256,'PRODUCTION_BASELINE_DRIFT:'+ref.path)
  production.push({path:ref.path,baseline_sha256:ref.sha256,observed_sha256:actual,unchanged:true})
}
const frozenInputs=[]
for(const [relative,expected]of Object.entries(frozen)){
  const actual=sha(await readFile(path.join(root,relative)))
  assert.equal(actual,expected,'FROZEN_INPUT_DRIFT')
  frozenInputs.push({path:relative,expected_sha256:expected,observed_sha256:actual,unchanged:true})
}
assert.equal(canonicalSha(fixture),Object.entries(registry.materialized_fixtures).find(([,value])=>value===fixture)[0].startsWith('F3-')?registry.traces.find(trace=>registry.materialized_fixtures[trace.fixture_id]===fixture).fixture_sha256:'INVALID')
const out=fileURLToPath(new URL('.',import.meta.url))
await writeFile(path.join(out,'focused-checks-r001.json'),JSON.stringify({schema_version:'s049_resource_focused_checks_v1',controls,syntax:'pass',eslint:'pass',candidate_sources:candidates},null,2)+'\n')
await writeFile(path.join(out,'baseline-bindings.json'),JSON.stringify({schema_version:'s049_resource_baseline_bindings_v1',observed_at:new Date().toISOString(),frozen_registry_sha256:registry.materialized_registry_sha256,fixtures_sha256:registry.materialized_fixtures_sha256,case_count:registry.cases.length,trace_count:registry.traces.length,fixture_count:Object.keys(registry.materialized_fixtures).length,resource_slot_count:registry.resource_slots.length,production,frozen_inputs:frozenInputs,candidate_sources:candidates},null,2)+'\n')
await writeFile(path.join(out,'candidate-files.json'),JSON.stringify({schema_version:'s049_resource_candidate_files_v1',write_scope:'原卡三个测试支持文件',files:candidates,production_changes:[],installations:[],git_writes:[]},null,2)+'\n')
console.log(JSON.stringify({controls:controls.length,syntax:'pass',eslint:'pass',production_bound_files:production.length,frozen_inputs:frozenInputs.length,candidate_sources:candidates}))
