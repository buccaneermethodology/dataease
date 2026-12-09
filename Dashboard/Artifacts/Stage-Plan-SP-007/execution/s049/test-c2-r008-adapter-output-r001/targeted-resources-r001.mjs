import assert from 'node:assert/strict'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import path from 'node:path'
import {pathToFileURL} from 'node:url'
import {spawnSync} from 'node:child_process'
import {createHash} from 'node:crypto'
const frontend=process.cwd()
const {loadRegistry,canonicalSha}=await import(pathToFileURL(path.join(frontend,'tests/quality/s049-paste-reliability/registry.mjs')))
const registry=await loadRegistry()
const selected=registry.traces.filter(trace=>trace.case_id.startsWith('S049-RESOURCE-')&&/instance-destroy|scene-destroy|view-destroy|dot-layer-destroy/.test(trace.id))
assert.equal(selected.length,24)
const output=process.argv[2]
await mkdir(output,{recursive:true})
const results=[]
for(const [index,trace] of selected.entries()) {
 const argv=['tests/quality/s049-paste-reliability/check.mjs','--case',trace.case_id,'--trace',trace.id]
 const child=spawnSync(process.execPath,argv,{cwd:frontend,encoding:'utf8',timeout:120000,maxBuffer:32*1024*1024})
 const stdout=path.join(output,String(index+1).padStart(2,'0')+'.stdout.log'),stderr=path.join(output,String(index+1).padStart(2,'0')+'.stderr.log')
 await writeFile(stdout,child.stdout||'');await writeFile(stderr,child.stderr||'')
 let report
 try{report=JSON.parse(child.stdout)}catch{throw Error('TARGETED_REPORT_JSON:'+trace.id+':'+child.stderr)}
 assert.equal(child.status,0,trace.id+': child exit')
 assert.equal(report.selected,1)
 assert.equal(report.results[0].id,trace.id)
 assert.equal(report.results[0].execution_verdict,'ok')
 assert.equal(report.results[0].behavior_verdict,'pass')
 assert.deepEqual(report.source_drift,[])
 results.push({id:trace.id,fixture_id:trace.fixture_id,fixture_sha256:trace.fixture_sha256,expected_sha256:canonicalSha(trace.expected),argv:[process.execPath,...argv],actual_exit:child.status,stdout,stdout_sha256:createHash('sha256').update(child.stdout).digest('hex'),stderr,execution_verdict:report.results[0].execution_verdict,behavior_verdict:report.results[0].behavior_verdict})
}
console.log(JSON.stringify({schema_version:'s049_c2_r008_targeted_resources_v1',selected:selected.length,passed:results.length,registry_sha256:registry.materialized_registry_sha256,fixtures_sha256:registry.materialized_fixtures_sha256,selection:'原resource SDK职责，G2 owned/legacy各两顺序和七地图scene/view/dot职责各两顺序',results}))
