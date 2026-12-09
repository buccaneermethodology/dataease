import assert from 'node:assert/strict'
import { access } from 'node:fs/promises'
const frontend = '/private/tmp/dataease-s047-independent-validator-r001/core/core-frontend'
const modules = [
 ['observation', '../filter-copy-query-observation-component/check.mjs', ['document','__qobsEnumValueObj','__qobsFocusCalls']],
 ['paste','../filter-copy-mvp-paste/check.mjs',['performance','window']]
]
const timerKeys=['setTimeout','clearTimeout','setInterval','clearInterval']
const native=Object.fromEntries(timerKeys.map(k=>[k,globalThis[k]]))
const live=new Set()
globalThis.setTimeout=(fn,ms,...args)=>{let t;t=native.setTimeout((...v)=>{live.delete(t);fn(...v)},ms,...args);live.add(t);return t}
globalThis.setInterval=(...args)=>{let t=native.setInterval(...args);live.add(t);return t}
globalThis.clearTimeout=t=>{live.delete(t);return native.clearTimeout(t)}
globalThis.clearInterval=t=>{live.delete(t);return native.clearInterval(t)}
const reports=[]
try{
 for(const [label,file,keys] of modules){
  const {runHarness}=await import(`${frontend}/tests/quality/${file}`)
  const descriptors=new Map([...keys,...timerKeys].map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]))
  let error
  try{await runHarness({failAt:'mount',failMount:3,cleanupFailure:true})}catch(e){error=e}
  assert.match(error.message,/CONTROLLED_MOUNT_FAILURE/)
  assert.equal(error.qualityReport.registered,3)
  assert.equal(error.qualityReport.unmount_attempts,3)
  assert.ok(error.qualityReport.cleanup_errors.includes('CONTROLLED_CLEANUP_FAILURE'))
  for(const [k,d]of descriptors)assert.deepEqual(Object.getOwnPropertyDescriptor(globalThis,k),d)
  await assert.rejects(access(error.qualityReport.temp))
  assert.equal(live.size,0,'outside observer sees no harness-owned native timer remaining')
  reports.push({label,report:error.qualityReport,external_live_timers:live.size})
 }
 const {createHarnessScope}=await import(`${frontend}/tests/quality/harness-scope.mjs`)
 const scope=await createHarnessScope(frontend,'validator-actual-unmount-throw',[])
 const calls=[]
 for(let i=0;i<3;i++)scope.mount({mount(){},unmount(){calls.push(i);if(i===0)throw Error('ACTUAL_ORIGINAL_UNMOUNT_THROW')}})
 setTimeout(()=>{throw Error('LEAKED_TIMEOUT')},5000)
 setInterval(()=>{throw Error('LEAKED_INTERVAL')},5000)
 await assert.rejects(scope.close(Error('PRIMARY_KEPT')),e=>{assert.equal(e.message,'PRIMARY_KEPT');assert.ok(e.qualityReport.cleanup_errors.includes('ACTUAL_ORIGINAL_UNMOUNT_THROW'));return true})
 assert.deepEqual(calls,[0,1,2]);assert.equal(live.size,0)
 reports.push({label:'actual-original-unmount-throw',calls,report:scope.report,external_live_timers:live.size})
 console.log(JSON.stringify({reports,claim:'same process descriptor/resource checks; isolated SFC only'}))
}finally{for(const k of timerKeys)globalThis[k]=native[k];for(const t of live){native.clearTimeout(t);native.clearInterval(t)}}
