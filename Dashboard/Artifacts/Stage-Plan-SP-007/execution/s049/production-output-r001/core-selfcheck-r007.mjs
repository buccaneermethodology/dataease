import { build } from '/Users/xiaomei/Documents/projects/dataease/core/core-frontend/node_modules/esbuild/lib/main.js'
import fs from 'node:fs'
const root='/Users/xiaomei/Documents/projects/dataease/core/core-frontend'
const source=`
import assert from 'node:assert/strict'
import {reactive,shallowRef,watch,toRaw} from 'vue'
import {createPinia,defineStore,setActivePinia} from 'pinia'
import {captureSave,createQuerySingleSelectLifecycleOwner} from './src/custom-component/filter-copy/query-single-select-session'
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

{
 const raw={};const state=reactive(raw);const result=run([step(state,'missing','next',()=>{throw Error('before')})]);assert.equal(result.restored,true);assert.equal(Object.hasOwn(raw,'missing'),false);checks.push('missing before-effect failure remains absent')
}
{
 const raw={value:undefined};const before=Object.getOwnPropertyDescriptor(raw,'value');const state=reactive(raw);const result=run([step(state,'value','next',()=>{state.value='next';throw Error('after')})]);assert.equal(result.restored,true);assert.deepEqual(Object.getOwnPropertyDescriptor(raw,'value'),before);checks.push('own undefined descriptor restored exactly')
}
{
 let backing='old';let writes=[];const raw={};const get=()=>backing;const set=value=>{backing=value;writes.push(value);if(value==='old')throw Error('rollback-after')};Object.defineProperty(raw,'value',{get,set,enumerable:true,configurable:true});const state=reactive(raw);const result=run([step(state,'value','next',()=>{state.value='next';throw Error('forward')})]);assert.equal(result.succeeded,false);assert.equal(result.restored,false);assert.equal(result.documentChanged,true);assert.equal(backing,'old');assert.equal(Object.getOwnPropertyDescriptor(raw,'value').get,get);assert.equal(Object.getOwnPropertyDescriptor(raw,'value').set,set);assert.deepEqual(writes,['next','old']);checks.push('custom accessor and after-effect compensation original error preserved')
}
{
 setActivePinia(createPinia());const useState=defineStore('selfcheck-state',{state:()=>({count:0,map:{}})});const state=useState();const before=Object.getOwnPropertyDescriptor(toRaw(state.$state),'count');const result=run([step(state,'count',1)]);assert.equal(result.succeeded,true);assert.equal(state.count,1);assert.equal(state.$state.count,1);assert.deepEqual(Object.getOwnPropertyDescriptor(toRaw(state.$state),'count'),{...before,value:1});checks.push('real Pinia public state forwarding preserved')
}
{
 const state=reactive({customFilter:{city:'old'}});const next={city:'next'};let capture;const input=()=>JSON.parse(JSON.stringify({componentData:[],canvasStyleData:{},canvasViewInfo:{chart:state},appData:null,queryDesignOverlay:null,dvInfo:{id:'saved',name:'saved'},checkVersion:null,contentId:'selfcheck'}));const result=run([step(state,'customFilter',next,()=>{state.customFilter=next;capture=captureSave(input());throw Error('save-visible')})]);assert.equal(capture.ok,true);assert.equal(capture.value.payload.canvasViewInfo.chart.customFilter.city,'next');assert.equal(state.customFilter.city,'old');checks.push('JSON roundtrip real save capture sees temporary document and descriptor is restored')
}

{
 const owner=createQuerySingleSelectLifecycleOwner();owner.beginSession({resourceId:null,isTemplate:false,createInitCompleted:true,rootEmpty:true});const result=owner.withFilterPasteDocumentEdit(token=>{owner.markDocumentEdited(token);return{value:'failed',succeeded:false,restored:true,documentChanged:true,currentRoot:true}});assert.equal(result.ownerRestored,true);assert.equal(owner.getState().editGeneration,0);assert.equal(owner.getState().dirty,false);checks.push('owner exact own-token generation rollback')
}
{
 const owner=createQuerySingleSelectLifecycleOwner();owner.beginSession({resourceId:null,isTemplate:false,createInitCompleted:true,rootEmpty:true});const result=owner.withFilterPasteDocumentEdit(token=>{owner.markDocumentEdited();owner.markDocumentEdited(token);return{value:'failed',succeeded:false,restored:true,documentChanged:true,currentRoot:true}});assert.equal(result.ownerRestored,false);assert.equal(owner.getState().editGeneration,2);assert.equal(owner.getState().dirty,true);checks.push('owner no-token external edit survives rollback')
}
{
 const owner=createQuerySingleSelectLifecycleOwner();const app={generation:0,tuple:[null,null,null,null,null]};owner.beginSession({resourceId:null,isTemplate:false,createInitCompleted:true,rootEmpty:true});let beforeCompensation;const result=owner.withFilterPasteDocumentEdit(token=>{owner.markDocumentEdited(token);const capture=owner.captureSaveIntent({componentData:[],canvasStyleData:{},canvasViewInfo:{chart:{city:'next'}},appData:null,queryDesignOverlay:null,dvInfo:{id:'saved',name:'saved'},checkVersion:null,contentId:'selfcheck'},app);assert.equal(capture.ok,true);owner.markSaveSent(capture.token,app);const settled=owner.settleSave(capture.token,{status:'success'},capture.token.intentDigest,app);assert.equal(settled.application,'clean');beforeCompensation=owner.getState();return{value:'failed',succeeded:false,restored:true,documentChanged:true,currentRoot:true}});assert.equal(result.saveFactsChanged,true);assert.equal(owner.getState().editGeneration,beforeCompensation.editGeneration+1);assert.equal(owner.getState().dirty,true);assert.equal(owner.getState().lastAckSeq,beforeCompensation.lastAckSeq);assert.deepEqual(owner.getState().pending,beforeCompensation.pending);checks.push('ACK-before-compensation registers one new edit while preserving ACK and pending')
}
console.log(JSON.stringify({checks,result:'pass'}))
`
const result=await build({stdin:{contents:source,resolveDir:root,sourcefile:'s049-core-selfcheck.ts',loader:'ts'},bundle:true,platform:'node',format:'esm',write:false,alias:{'@':root+'/src'},logLevel:'silent',banner:{js:"import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);"}})
fs.writeFileSync('/private/tmp/s049-core-selfcheck-bundle.mjs',result.outputFiles[0].contents)
await import('/private/tmp/s049-core-selfcheck-bundle.mjs?'+Date.now())
