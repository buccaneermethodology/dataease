import { build } from '/Users/xiaomei/Documents/projects/dataease/core/core-frontend/node_modules/esbuild/lib/main.js'
import fs from 'node:fs'
const root=process.env.S049_SELFCHECK_ROOT || '/Users/xiaomei/Documents/projects/dataease/core/core-frontend'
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
 const owner=createQuerySingleSelectLifecycleOwner();owner.beginSession({resourceId:null,isTemplate:false,createInitCompleted:true,rootEmpty:true});const result=owner.withFilterPasteDocumentEdit(token=>{owner.markDocumentEdited(token);return{value:'failed',succeeded:false,restored:true,documentChanged:true,residualOwnDocumentState:'none',currentRoot:true}});assert.equal(result.ownerRestored,true);assert.equal(owner.getState().editGeneration,0);assert.equal(owner.getState().dirty,false);checks.push('owner exact own-token generation rollback')
}
{
 const owner=createQuerySingleSelectLifecycleOwner();owner.beginSession({resourceId:null,isTemplate:false,createInitCompleted:true,rootEmpty:true});const result=owner.withFilterPasteDocumentEdit(token=>{owner.markDocumentEdited();owner.markDocumentEdited(token);return{value:'failed',succeeded:false,restored:true,documentChanged:true,residualOwnDocumentState:'none',currentRoot:true}});assert.equal(result.ownerRestored,false);assert.equal(owner.getState().editGeneration,2);assert.equal(owner.getState().dirty,true);checks.push('owner no-token external edit survives rollback')
}
{
 const owner=createQuerySingleSelectLifecycleOwner();const app={generation:0,tuple:[null,null,null,null,null]};owner.beginSession({resourceId:null,isTemplate:false,createInitCompleted:true,rootEmpty:true});let beforeCompensation;const result=owner.withFilterPasteDocumentEdit(token=>{owner.markDocumentEdited(token);const capture=owner.captureSaveIntent({componentData:[],canvasStyleData:{},canvasViewInfo:{chart:{city:'next'}},appData:null,queryDesignOverlay:null,dvInfo:{id:'saved',name:'saved'},checkVersion:null,contentId:'selfcheck'},app);assert.equal(capture.ok,true);owner.markSaveSent(capture.token,app);const settled=owner.settleSave(capture.token,{status:'success'},capture.token.intentDigest,app);assert.equal(settled.application,'clean');beforeCompensation=owner.getState();return{value:'failed',succeeded:false,restored:true,documentChanged:true,residualOwnDocumentState:'none',currentRoot:true}});assert.equal(result.saveFactsChanged,true);assert.equal(owner.getState().editGeneration,beforeCompensation.editGeneration+1);assert.equal(owner.getState().dirty,true);assert.equal(owner.getState().lastAckSeq,beforeCompensation.lastAckSeq);assert.deepEqual(owner.getState().pending,beforeCompensation.pending);checks.push('ACK-before-compensation registers one new edit while preserving ACK and pending')
}
const ownerSession=()=>{const owner=createQuerySingleSelectLifecycleOwner();assert.equal(owner.beginSession({resourceId:null,isTemplate:false,createInitCompleted:true,rootEmpty:true}).ok,true);return owner}
const ownRun=(owner,document,steps,options={})=>owner.withFilterPasteDocumentEdit((token,isOwnerCurrent)=>{
 const result=adoptPreparedFilterPaste({steps:steps(token),isCurrentRoot:()=>isOwnerCurrent()&&(options.currentRoot?.()??true)}, {...guard,...options.guard})
 return {...result,value:result.outcome}
})
for(const order of ['external-first','external-last']) {
 const owner=ownerSession();const document=reactive({filter:'old',style:'old-style'});let external=0,stop
 const install=()=>{stop=watch(()=>document.filter,value=>{if(value==='next'&&!external){external++;document.style='external-style';owner.markDocumentEdited()}},{flush:'sync'})}
 if(order==='external-first')install()
 let installed=order==='external-first'
 const result=ownRun(owner,document,()=>[step(document,'filter','next')],{guard:{...guard,beginWrite(){if(!installed){installed=true;install()}},aborted:()=>external>0}})
 stop?.();assert.equal(result.value.phase,'restore_failed');assert.equal(result.saveFactsChanged,false);assert.equal(document.filter,'old');assert.equal(document.style,'external-style');assert.equal(owner.getState().editGeneration,1,'STYLE_COMPENSATION_ADDS_EXTRA_EDIT '+order);assert.equal(owner.getState().dirty,true);checks.push('style ownDelta0 preserves exactly one external edit '+order)
}
{
 const owner=ownerSession();const document=reactive({filter:'old'});let observation
 const result=owner.withFilterPasteDocumentEdit((token,isOwnerCurrent)=>{
  observation=adoptPreparedFilterPaste({steps:[step(document,'filter','next'),{writes:[],projection:null,apply(){owner.markDocumentEdited(token);owner.markDocumentEdited();throw Error('after-own-and-external')}}],isCurrentRoot:isOwnerCurrent},guard)
  return {...observation,value:observation.outcome}
 });assert.equal(observation.residualOwnDocumentState,'none');assert.equal(owner.getState().editGeneration,2);assert.equal(owner.getState().dirty,true);assert.equal(result.ownerRestored,false);checks.push('external and own token edits preserve current generation without an extra mark')
}
{
 const owner=ownerSession();let backing='old';const compensationError=Error('before-compensation');const raw={};Object.defineProperty(raw,'filter',{enumerable:true,configurable:true,get(){return backing},set(next){if(next==='old')throw compensationError;backing=next}});const document=reactive(raw);let observation
 owner.withFilterPasteDocumentEdit((token,isOwnerCurrent)=>{observation=adoptPreparedFilterPaste({steps:[step(document,'filter','next',()=>{document.filter='next';throw Error('forward')})],isCurrentRoot:isOwnerCurrent},guard);return{...observation,value:observation.outcome}})
 assert.equal(observation.documentChanged,false);assert.equal(observation.residualOwnDocumentState,'changed');assert.equal(observation.restored,false);assert.ok(observation.errors.includes(compensationError));assert.equal(backing,'next');assert.equal(owner.getState().editGeneration,1);assert.equal(owner.getState().dirty,true);checks.push('true persistent residual before any own mark records one dirty edit')
}
{
 const owner=ownerSession();let backing='old';const raw={};Object.defineProperty(raw,'filter',{enumerable:true,configurable:true,get(){return backing},set(next){if(next==='old')throw Error('blocked');backing=next}});const document=reactive(raw);let observation
 owner.withFilterPasteDocumentEdit((token,isOwnerCurrent)=>{owner.markDocumentEdited(token);observation=adoptPreparedFilterPaste({steps:[step(document,'filter','next',()=>{document.filter='next';throw Error('forward')})],isCurrentRoot:isOwnerCurrent},guard);return{...observation,value:observation.outcome}})
 assert.equal(observation.residualOwnDocumentState,'changed');assert.equal(owner.getState().editGeneration,1);assert.equal(owner.getState().dirty,true);checks.push('persistent residual with an existing own mark keeps its generation')
}
{
 const owner=ownerSession();let backing='old';const afterEffect=Error('compensation-after');const raw={};Object.defineProperty(raw,'filter',{enumerable:true,configurable:true,get(){return backing},set(next){backing=next;if(next==='old')throw afterEffect}});const document=reactive(raw);let observation
 owner.withFilterPasteDocumentEdit((token,isOwnerCurrent)=>{observation=adoptPreparedFilterPaste({steps:[step(document,'filter','next',()=>{document.filter='next';throw Error('forward')})],isCurrentRoot:isOwnerCurrent},guard);return{...observation,value:observation.outcome}})
 assert.equal(observation.documentChanged,true);assert.equal(observation.residualOwnDocumentState,'none');assert.equal(observation.restored,false);assert.ok(observation.errors.includes(afterEffect));assert.equal(owner.getState().editGeneration,0);assert.equal(owner.getState().dirty,false);checks.push('after-effect compensation error with restored values does not invent a residual edit')
}
{
 const owner=ownerSession();let backing='old',unreadable=false;const readError=Error('residual-inspection');const raw={};Object.defineProperty(raw,'filter',{enumerable:true,configurable:true,get(){if(unreadable)throw readError;return backing},set(next){backing=next}});const document=reactive(raw);let observation
 owner.withFilterPasteDocumentEdit((token,isOwnerCurrent)=>{observation=adoptPreparedFilterPaste({steps:[step(document,'filter','next',()=>{document.filter='next';throw Error('forward')})],isCurrentRoot:isOwnerCurrent},{...guard,endCompensation(){unreadable=true}});return{...observation,value:observation.outcome}})
 assert.equal(observation.residualOwnDocumentState,'unobservable');assert.equal(observation.restored,false);assert.ok(observation.errors.includes(readError));assert.ok(observation.outcome.residualSlots.includes('filter'));assert.equal(backing,'old');assert.equal(owner.getState().editGeneration,1);assert.equal(owner.getState().dirty,true);checks.push('actual terminal read failure is retained and conservatively stays dirty')
}
{
 const owner=ownerSession();const oldDocument=reactive({filter:'old'});let current=oldDocument,observation
 owner.withFilterPasteDocumentEdit((token,isOwnerCurrent)=>{observation=adoptPreparedFilterPaste({steps:[step(oldDocument,'filter','next'),{writes:[],projection:null,apply(){owner.invalidate();owner.beginSession({resourceId:null,isTemplate:false,createInitCompleted:true,rootEmpty:true});current=reactive({filter:'new-owner'});throw Error('owner-changed')}}],isCurrentRoot:()=>isOwnerCurrent()&&current===oldDocument},guard);return{...observation,value:observation.outcome}})
 assert.equal(observation.currentRoot,false);assert.equal(observation.residualOwnDocumentState,'none');assert.equal(current.filter,'new-owner');assert.equal(owner.getState().editGeneration,0);assert.equal(owner.getState().dirty,false);checks.push('new owner and new document retain their actual generation and values')
}
{
 const owner=ownerSession();const document=reactive({filter:'old'});let observation
 owner.withFilterPasteDocumentEdit((token,isOwnerCurrent)=>{observation=adoptPreparedFilterPaste({steps:[step(document,'filter','next',()=>{document.filter='next';document.filter='foreign';owner.markDocumentEdited();throw Error('external')})],isCurrentRoot:isOwnerCurrent},guard);return{...observation,value:observation.outcome}})
 assert.equal(document.filter,'foreign');assert.equal(observation.residualOwnDocumentState,'none');assert.equal(owner.getState().editGeneration,1);assert.equal(owner.getState().dirty,true);checks.push('external same-key value is excluded from residual own edits')
}
const application={generation:0,tuple:[null,null,null,null,null]}
const saveInput=document=>JSON.parse(JSON.stringify({componentData:[],canvasStyleData:{},canvasViewInfo:{chart:document},appData:null,queryDesignOverlay:null,dvInfo:{id:'saved',name:'saved'},checkVersion:null,contentId:'repair'}))
for(const order of ['ack-before-compensation','ack-after-compensation']) {
 const owner=ownerSession();const document=reactive({filter:'old'});let capture,observation,beforeCompensation
 owner.withFilterPasteDocumentEdit((token,isOwnerCurrent)=>{observation=adoptPreparedFilterPaste({steps:[step(document,'filter','next'),{writes:[],projection:null,apply(){owner.markDocumentEdited(token);capture=owner.captureSaveIntent(saveInput(document),application);assert.equal(capture.ok,true);assert.equal(owner.markSaveSent(capture.token,application),true);if(order==='ack-before-compensation'){assert.equal(owner.settleSave(capture.token,{status:'success'},capture.token.intentDigest,application).application,'clean')}beforeCompensation=owner.getState();throw Error('after-save-fact')}}],isCurrentRoot:isOwnerCurrent},guard);return{...observation,value:observation.outcome}})
 assert.equal(observation.documentChanged,true);assert.equal(observation.residualOwnDocumentState,'none');assert.equal(document.filter,'old');assert.equal(owner.getState().editGeneration,beforeCompensation.editGeneration+1);assert.equal(owner.getState().dirty,true)
 if(order==='ack-after-compensation'){const current=captureSave(saveInput(document));assert.equal(current.ok,true);assert.equal(owner.settleSave(capture.token,{status:'success'},current.value.intentDigest,application).application,'none')}
 assert.equal(owner.getState().lastAckSeq,1);assert.deepEqual(owner.getState().pending,[]);assert.equal(owner.getState().dirty,true);checks.push('save facts and exactly one compensation edit '+order)
}
{
 const owner=ownerSession();const document=reactive({filter:'old'});const cache=reactive({data:'old'});let observation
 owner.withFilterPasteDocumentEdit((token,isOwnerCurrent)=>{observation=adoptPreparedFilterPaste({steps:[step(cache,'data','next',()=>{cache.data='next';owner.markDocumentEdited(token);const capture=owner.captureSaveIntent(saveInput(document),application);owner.markSaveSent(capture.token,application);assert.equal(owner.settleSave(capture.token,{status:'success'},capture.token.intentDigest,application).application,'clean');throw Error('cache-only')},false)],isCurrentRoot:isOwnerCurrent},guard);return{...observation,value:observation.outcome}})
 assert.equal(observation.documentChanged,false);assert.equal(observation.residualOwnDocumentState,'none');assert.equal(cache.data,'old');assert.equal(owner.getState().editGeneration,1);assert.equal(owner.getState().dirty,false);checks.push('save facts without persistent compensation preserve the actual clean state')
}

for(const order of ['create-ack-before-compensation','create-ack-after-compensation']) {
 const owner=ownerSession();const document=reactive({filter:'old'});let capture,observation,beforeCompensation
 const input=()=>({...saveInput(document),dvInfo:{id:null,name:'new-canvas'}})
 owner.withFilterPasteDocumentEdit((token,isOwnerCurrent)=>{observation=adoptPreparedFilterPaste({steps:[step(document,'filter','next'),{writes:[],projection:null,apply(){owner.markDocumentEdited(token);capture=owner.captureSaveIntent(input(),application);assert.equal(capture.ok,true);assert.equal(capture.token.method,'saveCanvas');assert.equal(owner.markSaveSent(capture.token,application),true);if(order==='create-ack-before-compensation'){assert.equal(owner.settleSave(capture.token,{status:'success',resourceId:'created-canvas'},capture.token.intentDigest,application).application,'clean')}beforeCompensation=owner.getState();throw Error('after-create-save-fact')}}],isCurrentRoot:isOwnerCurrent},guard);return{...observation,value:observation.outcome}})
 assert.equal(observation.documentChanged,true);assert.equal(observation.residualOwnDocumentState,'none');assert.equal(document.filter,'old');assert.equal(owner.getState().editGeneration,beforeCompensation.editGeneration+1);assert.equal(owner.getState().dirty,true)
 if(order==='create-ack-after-compensation'){const current=captureSave(input());assert.equal(current.ok,true);assert.equal(owner.settleSave(capture.token,{status:'success',resourceId:'created-canvas'},current.value.intentDigest,application).application,'identity_only')}
 assert.equal(owner.getState().targetId,'created-canvas');assert.equal(owner.getState().lastAckSeq,1);assert.deepEqual(owner.getState().pending,[]);assert.equal(owner.getState().dirty,true);checks.push('create identity and exactly one compensation edit '+order)
}
{
 const owner=ownerSession();const document=reactive({filter:'old'});let beforeCompensation,observation
 owner.withFilterPasteDocumentEdit((token,isOwnerCurrent)=>{observation=adoptPreparedFilterPaste({steps:[step(document,'filter','next'),{writes:[],projection:null,apply(){owner.markDocumentEdited(token);const capture=owner.captureSaveIntent(saveInput(document),application);assert.equal(capture.ok,true);owner.markSaveSent(capture.token,application);owner.settleSave(capture.token,{status:'unknown',reason:'test-transport'},undefined,application);beforeCompensation=owner.getState();throw Error('after-unknown')}}],isCurrentRoot:isOwnerCurrent},guard);return{...observation,value:observation.outcome}})
 assert.equal(document.filter,'old');assert.equal(observation.documentChanged,true);assert.equal(observation.residualOwnDocumentState,'none');assert.equal(owner.getState().editGeneration,beforeCompensation.editGeneration+1);assert.deepEqual(owner.getState().outcomeUnknown,beforeCompensation.outcomeUnknown);assert.deepEqual(owner.getState().pending,beforeCompensation.pending);assert.equal(owner.getState().lastAckSeq,beforeCompensation.lastAckSeq);assert.equal(owner.getState().dirty,true);checks.push('unknown save facts remain while compensation registers exactly one new edit')
}

console.log(JSON.stringify({checks,result:'pass'}))
`
const result=await build({stdin:{contents:source,resolveDir:root,sourcefile:'s049-core-selfcheck.ts',loader:'ts'},bundle:true,platform:'node',format:'esm',write:false,alias:{'@':root+'/src'},logLevel:'silent',banner:{js:"import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);"}})
fs.writeFileSync('/private/tmp/s049-lifecycle-core-selfcheck-final-r001.mjs',result.outputFiles[0].contents)
await import('/private/tmp/s049-lifecycle-core-selfcheck-final-r001.mjs?'+Date.now())
