import assert from 'node:assert/strict'
import {readFile,writeFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import path from 'node:path'
const mirror=path.join(path.dirname(new URL(import.meta.url).pathname),'replay-tree')
const frontend=path.join(mirror,'core/core-frontend')
const {build}=await import(pathToFileURL(path.join(frontend,'node_modules/esbuild/lib/main.js')))
const cases=JSON.parse(await readFile(path.join(mirror,'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s050/cases-r001.json'),'utf8'))
const bundle=await build({entryPoints:[path.join(frontend,'src/custom-component/filter-copy/query-single-select-observation-async.ts')],bundle:true,write:false,format:'esm',platform:'node'})
const model=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'))
const rows=[]
const freeze=(v,seen=new Set())=>{if(!v||typeof v!=='object'||seen.has(v))return;seen.add(v);Object.values(v).forEach(x=>freeze(x,seen));Object.freeze(v)}
for(const trace of cases.async_traces.filter(t=>t.domain==='model-only')){
 const pool=structuredClone(cases.async_fixture.model_reference_pool)
 const hydrate=v=>Array.isArray(v)?v.map(hydrate):v&&typeof v==='object'?Object.keys(v).length===1&&v.ref?pool[v.ref]:Object.fromEntries(Object.entries(v).map(([k,x])=>[k,hydrate(x)])):v
 const state=hydrate(cases.async_fixture.model_state_at_initial_response)
 const initial=trace.id.startsWith('S050-MODEL-initial')
 if(!initial)state.identity.requestId=3
 const captured=initial?hydrate(cases.async_fixture.model_captured_initial):{...state.identity,selectedValue:'C'}
 const field=trace.events.find(e=>e.event==='mismatch-captured').field
 captured[field]=field==='componentRaw'?pool['component-other']:field==='conditionRaw'?pool['condition-other']:typeof captured[field]==='number'?captured[field]+1:field==='selectedValue'?'D':'different'
 const input={state,captured,response:{values:['C'],error:null}}
 const before=JSON.stringify(input);freeze(input)
 const actual=(initial?model.handleInitialEnumResponse:model.handleVerificationEnumResponse)(input)
 assert.equal(actual.applied,false,trace.id);assert.equal(actual.state,state,trace.id);assert.equal(actual.verificationRequest,null,trace.id);assert.equal(JSON.stringify(input),before,trace.id)
 rows.push({id:trace.id,applied:actual.applied,state_reference_same:actual.state===state,no_input_mutation:true,passed:true})
}
await writeFile(new URL('./model-identity-result.json',import.meta.url),JSON.stringify({rows},null,2)+'\n')
console.log(JSON.stringify({total:rows.length,passed:rows.length}))
