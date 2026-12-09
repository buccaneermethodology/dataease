import { build } from '/Users/xiaomei/Documents/projects/dataease/core/core-frontend/node_modules/esbuild/lib/main.js'
import fs from 'node:fs'
const root='/Users/xiaomei/Documents/projects/dataease/core/core-frontend'
const source=`
import assert from 'node:assert/strict'
import {reactive,shallowRef,watch} from 'vue'
import {createFilterPasteCleanupScope} from './src/custom-component/filter-copy/mvp-filter-paste-cleanup'
import {adoptPreparedFilterPaste} from './src/custom-component/filter-copy/mvp-filter-paste-coordinator'
const checks=[]
const guard={beginWrite(){},endWrite(){},aborted(){return false},beginCompensation(){},endCompensation(){},beginRestore(){}}
const run=(steps)=>adoptPreparedFilterPaste({steps,isCurrentRoot:()=>true},guard)
const step=(target,key,next,apply=()=>Reflect.set(target,key,next),persistent=true)=>({writes:[{id:String(key),target,key,next,persistent}],apply,projection:null})
{
 const state=reactive({value:'before'});const result=run([step(state,'value','after')]); assert.equal(result.succeeded,true);checks.push('normal reactive adoption')
}
{
 const state=shallowRef('before');const result=run([step(state,'value','after',()=>{state.value='after';throw Error('after')})]);assert.equal(result.restored,true);assert.equal(state.value,'before');checks.push('ref after-effect rollback')
}
{
 const state=reactive({first:0,last:0});const result=run([step(state,'first',1,()=>{state.first=1;state.last=7}),step(state,'last',2)]);assert.equal(result.succeeded,false);assert.equal(state.first,0);assert.equal(state.last,7);checks.push('future key external write preserved')
}
{
 let first=0,last=0;const scope=createFilterPasteCleanupScope();scope.add('first',()=>{first++;if(first===1)throw Error('once')});scope.add('last',()=>{last++});let report=scope.dispose();assert.equal(report.items[0].completion,'retryable_failed');assert.equal(last,1);await Promise.resolve();report=scope.report();assert.equal(first,2);assert.equal(last,1);assert.equal(report.terminal,true);scope.dispose();assert.equal(first,2);checks.push('two rounds independent first-party cleanup')
}
{
 let count=0;const scope=createFilterPasteCleanupScope();scope.add('sdk',inv=>{inv.enterVendor();count++;throw Error('internal')});scope.dispose();await Promise.resolve();scope.dispose();assert.equal(count,1);assert.equal(scope.report().items[0].completion,'partial_unknown');checks.push('vendor internal failure never replayed')
}
{
 const state=reactive({value:'old'});let external=false;const stop=watch(()=>state.value,value=>{if(value==='next'&&!external){external=true;state.value='other';state.value='next'}},{flush:'sync'});const result=run([step(state,'value','next',()=>{state.value='next';throw Error('fail')})]);assert.equal(result.restored,false);assert.equal(state.value,'next');stop();checks.push('same-key external ABA preserved')
}
console.log(JSON.stringify({checks,result:'pass'}))
`
const result=await build({stdin:{contents:source,resolveDir:root,sourcefile:'s049-core-selfcheck.ts',loader:'ts'},bundle:true,platform:'node',format:'esm',write:false,alias:{'@':root+'/src'},logLevel:'silent'})
fs.writeFileSync('/private/tmp/s049-core-selfcheck-bundle.mjs',result.outputFiles[0].contents)
await import('/private/tmp/s049-core-selfcheck-bundle.mjs?'+Date.now())
