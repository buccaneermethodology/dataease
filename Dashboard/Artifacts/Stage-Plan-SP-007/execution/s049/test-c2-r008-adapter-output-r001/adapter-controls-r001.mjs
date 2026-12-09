import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { createRequire } from 'node:module'
import { createHash } from 'node:crypto'
const frontend=process.cwd()
const require=createRequire(path.join(frontend,'package.json'))
const ts=require('typescript')
const {parse}=require('@vue/compiler-sfc')
const harness=await import(pathToFileURL(path.join(frontend,'tests/quality/s049-paste-reliability/resource-harness.mjs')))
const {vendorCleanupObservation}=await import(pathToFileURL(path.join(frontend,'tests/quality/s049-paste-reliability/observation-evidence.mjs')))
const sourcePath='src/views/chart/components/views/components/ChartComponentG2Plot.vue'
const source=await readFile(path.join(frontend,sourcePath),'utf8')
const script=parse(source).descriptor.scriptSetup.content
const ast=ts.createSourceFile(sourcePath,script,ts.ScriptTarget.Latest,true)
const declaration=name=>ast.statements.filter(ts.isVariableStatement).flatMap(statement=>statement.declarationList.declarations).find(item=>item.name.getText(ast)===name).initializer.getText(ast)
const original='const mapOwner='+declaration('mapOwner')+';const mapCleanupFor='+declaration('mapCleanupFor')
const plan={id:'receiver-control',path:sourcePath,anchor:'destroy.call(instance)',producer_roles:['chart:map-refresh:'],producer_role_suffix:':sdk',requireUniqueCallback:true,requireExactAnchor:true,beforeVendorEntry:true}
const observed=harness.instrumentExpressions(original,sourcePath,[plan])
assert.equal(observed.sites.length,1)
const code=ts.transpileModule(observed.contents,{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText
const loaded=await harness.loadG2Scope('g2')
const proofs=[]
for(const variant of ['persistent-before-marker','transient-before-marker','throw-after-marker']) {
 const sentinel=Error(variant),calls=[],faults=[]
 let scope,attempts=0
 const instance={destroy(...args){calls.push({receiver:this,args,entered:scope.report().items[0].callEntered});if(variant==='throw-after-marker')throw sentinel;return instance}}
 const invoke=(id,run,resource)=>{
  assert.equal(id,plan.id)
  assert.equal(resource,instance,'actual call receiver identity')
  attempts++
  if(variant==='persistent-before-marker'||(variant==='transient-before-marker'&&attempts===1)) {
   faults.push({attempt:attempts,before_marker:scope.report().items[0].callEntered===false})
   throw sentinel
  }
  return run()
 }
 const create=new Function('__resourceInvoke','createFilterPasteCleanupScope','const ordinaryMapInstances=new WeakSet();const preparedMapRetirements=new WeakMap();const mapOwnerCleanup=new WeakMap();let mapOwnerSequence=0;'+code+';return mapCleanupFor')(invoke,loaded.cleanup_api.createFilterPasteCleanupScope)
 scope=create(instance)
 scope.dispose();scope.dispose()
 for(let turn=0;turn<16;turn++)await Promise.resolve()
 scope.dispose()
 const item=scope.report().items[0]
 assert.equal(scope.errors()[0],sentinel,'original first Error identity')
 assert.equal(item.attempts,variant==='throw-after-marker'?1:2)
 assert.equal(item.callEntered,variant!=='persistent-before-marker')
 assert.equal(calls.length,variant==='persistent-before-marker'?0:1)
 assert.ok(calls.every(call=>call.receiver===instance&&call.args.length===0&&call.entered===true))
 assert.ok(faults.every(fault=>fault.before_marker))
 assert.equal(scope.report().terminal,true)
 proofs.push({variant,attempts:item.attempts,callEntered:item.callEntered,completion:item.completion,SDK_entries:calls.length,original_error_identity:true,receiver_and_arguments_preserved:true,before_marker_faults:faults})
}
const negatives=[]
function rejected(name,run,pattern){assert.throws(run,pattern);negatives.push({name,rejected:true,layer:'loader源锚点输入变异'})}
rejected('missing-exact-anchor',()=>harness.instrumentExpressions(original,sourcePath,[{...plan,anchor:'missing.destroy()'}]),/PRODUCTION_CLEANUP_ANCHOR_NOT_UNIQUE/)
rejected('ambiguous-callback',()=>harness.instrumentExpressions(original+';'+original.replaceAll('mapCleanupFor','otherCleanupFor').replaceAll('mapOwner','otherMapOwner'),sourcePath,[plan]),/AMBIGUOUS_CLEANUP_CALLBACK/)
rejected('missing-role',()=>harness.instrumentExpressions(original,sourcePath,[{...plan,producer_role_suffix:':missing'}]),/AMBIGUOUS_CLEANUP_CALLBACK/)
const ownership=harness.instrumentMapOwnerInspection(script,sourcePath)
assert.ok(ownership.includes('__s049CaptureMapRefreshReader'))
assert.ok(ownership.includes('__s049ObserveMapRefreshOwner'))
assert.ok(ownership.includes('__s049ObserveMapComponentReport'))
rejected('ownership-anchor-ambiguous',()=>harness.instrumentMapOwnerInspection(script+';ownerCleanup = instanceCleanup;',sourcePath),/MAP_REFRESH_OWNER_SCOPE_ANCHOR/)
const report=JSON.parse(await readFile(process.argv[2],'utf8'))
const row=report.results.find(row=>row.observations?.sdk_scope_bindings?.[0]?.ownership_edges?.length&&row.observations.local_release_attempt_count===2&&row.observations.sdk_body_count===0)
assert.ok(row,'actual persistent map observation required')
const binding=row.observations.sdk_scope_bindings[0]
const roles=['chart:map-refresh:']
const observe=value=>vendorCleanupObservation([] ,roles,{target_bindings:[value]})
assert.equal(observe(binding).other_items_attempted,true)
assert.ok(binding.owner_report_history.some(value=>value.report.terminal===false))
assert.equal(binding.report.terminal,true)
const mutations=[
 ['wrong-WeakMap-owner',value=>value.ownership_edges[0].actual_weakmap_owner=false],
 ['wrong-child-scope',value=>value.ownership_edges[0].child_scope_identity++],
 ['missing-parent-scope',value=>value.ownership_edges[0].parent_scope_identity=0],
 ['wrong-role',value=>{value.item_id='wrong:role';value.report.items[0].id='wrong:role'}]
]
for(const [name,mutate] of mutations){const value=structuredClone(binding);mutate(value);assert.ok(observe(value).unavailable);negatives.push({name,rejected:true,layer:'实际scope绑定观察字段变异'})}
const noOthers=structuredClone(binding);noOthers.owner_reports[0].items=noOthers.owner_reports[0].items.filter(item=>item.id===binding.item_id)
assert.equal(observe(noOthers).other_items_attempted,undefined)
negatives.push({name:'single-SDK-not-vacuously-all-others',rejected:true,layer:'实际复合report字段变异'})
const unattempted=structuredClone(binding);unattempted.owner_reports[0].items.find(item=>item.id!==binding.item_id).attempts=0
assert.equal(observe(unattempted).other_items_attempted,false)
negatives.push({name:'other-duty-not-attempted',rejected:true,layer:'实际复合report字段变异'})
assert.ok(vendorCleanupObservation([],roles,{target_bindings:[binding,binding]}).unavailable)
negatives.push({name:'duplicate-target-binding',rejected:true,layer:'实际scope绑定观察字段变异'})
const cloned=structuredClone(binding);cloned.owner_reports.push(cloned.owner_reports[0]);assert.ok(observe(cloned).unavailable)
negatives.push({name:'ambiguous-owner-report',rejected:true,layer:'实际复合report字段变异'})
console.log(JSON.stringify({schema_version:'s049_c2_r008_adapter_controls_v1',production_source:{path:sourcePath,sha256:createHash('sha256').update(source).digest('hex')},actual_cleanup_source_refs:loaded.source_refs,reference_proofs:proofs,negative_controls:negatives,actual_report_input:process.argv[2],stale_snapshot_retained:true,current_same_scope_terminal:true,original_case_denominator_contribution:0,claim_ceiling:'真实mapCleanupFor函数体与真实CleanupScope的入口控制，周边WeakMap为测试环境；绑定负例只变更实际观察记录字段'}))
