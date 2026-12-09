import {spawn} from 'node:child_process'
import {readFile} from 'node:fs/promises'
import {fileURLToPath,pathToFileURL} from 'node:url'
import path from 'node:path'
const root=fileURLToPath(new URL('../../../../../../',import.meta.url))
const base=path.join(root,'core/core-frontend/tests/quality/s049-paste-reliability')
const {loadRegistry,sha}=await import(pathToFileURL(path.join(base,'registry.mjs')))
const registry=await loadRegistry()
const moduleSources={}
for(const name of ['resource-harness.mjs','resource-traces.mjs','c2-current.mjs','harness.mjs','wrapper-traces.mjs'])moduleSources[name]=sha(await readFile(path.join(base,name)))
if(process.argv[2]==='--trace'){
  const trace=registry.traces.find(item=>item.id===process.argv[3])
  const {runResourceTrace}=await import(pathToFileURL(path.join(base,'resource-traces.mjs')))
  let result
  try{
    const executed=await runResourceTrace(trace,registry.materialized_fixtures[trace.fixture_id],registry)
    result={trace_id:trace.id,fixture_sha256:trace.fixture_sha256,contract_verdict:'valid',execution_verdict:'ok',behavior_verdict:executed.violations.length?'fail':'pass',failure_fingerprint:executed.violations.length?trace.failure_fingerprint:null,...executed}
  }catch(error){result={trace_id:trace.id,fixture_sha256:trace.fixture_sha256,contract_verdict:'valid',execution_verdict:'error',behavior_verdict:'not_observed',error:error.stack,observations:error.observations||null,cleanup:error.qualityReport||null}}
  console.log(JSON.stringify({...result,module_sources:moduleSources}))
}else{
  let ids=JSON.parse(await readFile(path.join(root,'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s049/test-builder-output-r001/resource-trace-ids.json')))
  if(process.argv[2]==='--errors-from'){const previous=JSON.parse(await readFile(process.argv[3]));const errors=new Set(previous.results.filter(item=>item.execution_verdict==='error').map(item=>item.trace_id));ids=ids.filter(id=>errors.has(id))}
  const results=new Array(ids.length)
  let next=0,done=0
  async function worker(){
    while(next<ids.length){
      const index=next++
      const child=spawn(process.execPath,[fileURLToPath(import.meta.url),'--trace',ids[index]],{cwd:root,stdio:['ignore','pipe','pipe']})
      let stdout='',stderr=''
      child.stdout.on('data',chunk=>stdout+=chunk)
      child.stderr.on('data',chunk=>stderr+=chunk)
      const code=await new Promise(resolve=>child.on('close',resolve))
      try{results[index]=JSON.parse(stdout)}catch{results[index]={trace_id:ids[index],contract_verdict:'valid',execution_verdict:'error',behavior_verdict:'not_observed',error:'WORKER_EXIT:'+code,stdout,stderr}}
      done++
      if(done%25===0)process.stderr.write(done+'\n')
    }
  }
  await Promise.all([worker(),worker(),worker()])
  const counts={}
  for(const row of results){const key=row.execution_verdict+'/'+row.behavior_verdict;counts[key]=(counts[key]||0)+1}
  console.log(JSON.stringify({schema_version:'s049_resource_isolated_results_v1',trace_count:results.length,module_sources:moduleSources,counts,results}))
}
