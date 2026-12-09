import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
const root='/Users/xiaomei/Documents/projects/dataease'
const frontend=root+'/core/core-frontend'
const output=path.dirname(fileURLToPath(import.meta.url))
const require=createRequire(frontend+'/package.json')
const ts=require('typescript'),{parse}=require('@vue/compiler-sfc')
const {reactive,ref,shallowRef,watch}=require('vue')
const sha=x=>createHash('sha256').update(x).digest('hex')
const sources=[],checks=[]
function inspect(relative){
 const raw=fs.readFileSync(frontend+'/'+relative,'utf8')
 sources.push({path:relative,sha256:sha(raw)})
 const script=parse(raw).descriptor.scriptSetup.content
 const ast=ts.createSourceFile(relative,script,ts.ScriptTarget.Latest,true,ts.ScriptKind.TS)
 const declarations=new Map(),watches=[],calls=[]
 function visit(n){
  if(ts.isVariableDeclaration(n)&&n.initializer)declarations.set(n.name.getText(ast),n.initializer.getText(ast))
  if(ts.isCallExpression(n)){calls.push(n);if(n.expression.getText(ast)==='watch')watches.push(n.getText(ast))}
  ts.forEachChild(n,visit)
 }
 visit(ast)
 return {declarations,watches,calls,ast}
}
const cleanupPath=frontend+'/src/custom-component/filter-copy/mvp-filter-paste-cleanup.ts'
const cleanupRaw=fs.readFileSync(cleanupPath,'utf8')
sources.push({path:cleanupPath,sha256:sha(cleanupRaw)})
const module={exports:{}}
new Function('exports','console',ts.transpileModule(cleanupRaw,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText)(module.exports,{warn(){}})
const api=module.exports
const transpile=source=>ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText
const picture=inspect('src/custom-component/picture-group/Component.vue')
for(const kind of ['object','numeric']){
 const oldCarousel=kind==='object'?{old:'carousel'}:101,oldRefresh=kind==='object'?{old:'refresh'}:102
 const nextCarousel={next:'carousel'},nextRefresh={next:'refresh'},calls=[]
 let failed=false,cancelled=0
 const clearInterval=handle=>{calls.push(handle);if(handle===oldCarousel&&!failed){failed=true;throw Error('first-party-once')}}
 const subject=new Function('api','clearInterval','carousel','refresh','cancel',transpile(`
 const {createFilterPasteCleanupScope,mergeFilterPasteCleanupReports}=api;
 let pictureAlive=true,pictureCleanupCaptured=false,cancelImageWait=cancel,carouselTimer=carousel,innerRefreshTimer=refresh;
 const pictureCleanup=createFilterPasteCleanupScope(),imageWaitCleanups=[];
 const disposePicture=${picture.declarations.get('disposePicture')};
 return {dispose:disposePicture,state:()=>({pictureAlive,cancelImageWait,carouselTimer,innerRefreshTimer}),replace:(a,b)=>{carouselTimer=a;innerRefreshTimer=b;cancelImageWait=()=>{throw Error('successor-cancel')}}};
 `))(api,clearInterval,oldCarousel,oldRefresh,()=>cancelled++)
 subject.dispose();assert.deepEqual(subject.state(),{pictureAlive:false,cancelImageWait:null,carouselTimer:null,innerRefreshTimer:null})
 subject.replace(nextCarousel,nextRefresh);await Promise.resolve();const final=subject.dispose()
 assert.equal(subject.state().carouselTimer,nextCarousel);assert.equal(subject.state().innerRefreshTimer,nextRefresh)
 assert.equal(typeof subject.state().cancelImageWait,'function');assert.equal(cancelled,1)
 assert.deepEqual(calls,[oldCarousel,oldRefresh,oldCarousel]);assert.equal(final.terminal,true)
 checks.push('picture '+kind+' handles detached, same captured identity retried, successor retained')
}
const s2=inspect('src/views/chart/components/views/components/ChartComponentS2.vue')
for(const kind of ['object','numeric']){
 const oldTimer=kind==='object'?{old:'timer'}:201,oldScroll=kind==='object'?{old:'scroll'}:202
 const nextTimer={next:'timer'},nextScroll={next:'scroll'},nextObserver={next:'observer'}
 const events=[];let failed=false
 const oldObserver={disconnect(){events.push(['observer',oldObserver])}}
 const clearTimeout=handle=>{events.push(['timer',handle]);if(handle===oldTimer&&!failed){failed=true;throw Error('first-party-once')}}
 const subject=new Function('api','clearTimeout','oldTimer','oldScroll','oldObserver',transpile(`
 const {createFilterPasteCleanupScope,mergeFilterPasteCleanupReports}=api;
 let timer=oldTimer,scrollTimer=oldScroll,resizeObserver=oldObserver,s2Alive=true;
 let myChart=null,cancelS2Wait=undefined,strictS2Render=null;const resolveRenderChart=()=>{},debounceRender={cancel(){}};const layoutCleanups=[];
 const createS2Cleanup=${s2.declarations.get('createS2Cleanup')};const dispose=createS2Cleanup();
 return {dispose,state:()=>({timer,scrollTimer,resizeObserver,s2Alive}),replace:(a,b,c)=>{timer=a;scrollTimer=b;resizeObserver=c}};
 `))(api,clearTimeout,oldTimer,oldScroll,oldObserver)
 subject.dispose();assert.equal(subject.state().timer,null);assert.equal(subject.state().scrollTimer,null);assert.equal(subject.state().resizeObserver,undefined)
 subject.replace(nextTimer,nextScroll,nextObserver);await Promise.resolve();const final=subject.dispose()
 assert.equal(subject.state().timer,nextTimer);assert.equal(subject.state().scrollTimer,nextScroll);assert.equal(subject.state().resizeObserver,nextObserver)
 assert.equal(final.terminal,true);assert.equal(events.filter(e=>e[1]===oldTimer).length,2);assert.equal(events.filter(e=>e[1]===oldScroll).length,1);assert.equal(events.filter(e=>e[1]===oldObserver).length,1)
 checks.push('s2 '+kind+' timer/scroll/observer detached, captured retry and successor identities retained')
}
const rich=inspect('src/custom-component/rich-text/DeRichTextView.vue')
for(const kind of ['object','numeric']){
 const oldTimer=kind==='object'?{old:'paragraph'}:301,nextTimer={next:'paragraph'},calls=[];let failed=false
 const subject=new Function('api','oldTimer','clearTimeout',transpile(`
 const {createFilterPasteCleanupScope,mergeFilterPasteCleanupReports}=api;
 let richAlive=true,richCleanupCaptured=false,pendingPreparationFailure=undefined,fieldChannel=undefined,richEditor=undefined;
 let paragraphTimer,richTimerSequence=0;const richCleanup=createFilterPasteCleanupScope(),richTimerCleanup=createFilterPasteCleanupScope();
 const preparationCleanups=[],editorCleanupScopes=[],filterPasteBinding={value:false};
 const failEditorWaiters=()=>{},cleanupEditors=()=>{},richEmitter={off(){}},fieldSelect=()=>{};
 const setTimeout=()=>oldTimer;
 const scheduleRichTimer=${rich.declarations.get('scheduleRichTimer')};paragraphTimer=scheduleRichTimer(()=>{});
 const disposeRich=${rich.declarations.get('disposeRich')};
 return {dispose:disposeRich,state:()=>({paragraphTimer,richAlive}),replace:value=>{paragraphTimer=value}};
 `))(api,oldTimer,handle=>{calls.push(handle);if(!failed){failed=true;throw Error('once')}})
 subject.dispose();assert.equal(subject.state().paragraphTimer,undefined);assert.equal(subject.state().richAlive,false)
 subject.replace(nextTimer);await Promise.resolve();const final=subject.dispose();assert.equal(subject.state().paragraphTimer,nextTimer);assert.deepEqual(calls,[oldTimer,oldTimer]);assert.equal(final.terminal,true)
 checks.push('rich '+kind+' paragraph timer detached, creation-captured retry and successor retained')
}
const wrapper=inspect('src/views/chart/components/views/index.vue')
const rendererWatch=wrapper.watches.find(x=>x.includes('return node ? { node, component: node.renderer?.component } : null'))
assert.ok(rendererWatch)
const w=new Function('watch','shallowRef','ref',transpile(`
 const pasteNodes=shallowRef([]),pasteActiveKey=ref(''),chartComponent=shallowRef('legacy');let pasteAdoptionRunning=false;
 const stop=${rendererWatch};return {pasteNodes,pasteActiveKey,chartComponent,stop,setRunning:value=>{pasteAdoptionRunning=value}};
`))(watch,shallowRef,ref)
const live=reactive({key:'live',retired:false,renderer:{component:{name:'first'}}})
w.pasteNodes.value=[live];w.pasteActiveKey.value='live';assert.equal(w.chartComponent.value.name,'first')
live.renderer.component={name:'second'};assert.equal(w.chartComponent.value.name,'second')
live.renderer.component=undefined;assert.equal(w.chartComponent.value,undefined)
w.chartComponent.value='restored';w.pasteNodes.value=[];assert.equal(w.chartComponent.value,'restored')
w.pasteNodes.value=[reactive({key:'live',retired:true,renderer:{component:'retired'}})];assert.equal(w.chartComponent.value,'restored');w.stop()
checks.push('actual wrapper watcher rebinds existing renderer, supports undefined unload, preserves restored value on missing/retired node')
const prepare=wrapper.calls.find(n=>n.expression.getText(wrapper.ast)==='node.renderer.prepareFilterPaste')
assert.ok(prepare)
const eligible=prepare.arguments[2].getText(wrapper.ast)
const node={key:'a',retired:false,binding:{current:{value:{phase:'active'}}}}
const current=new Function('node','pasteActiveKey','pasteUnmounted','isCurrent','return ('+eligible+')')(node,{value:'a'},false,()=>true)
assert.equal(current(),true);node.retired=true;assert.equal(current(),false)
checks.push('actual passed node isCurrent callback becomes false when retired')
const makeOwners=new Function('op','node','pasteNodes',`const ownsCandidate=${wrapper.declarations.get('ownsCandidate')};const ownsRendererTransition=${wrapper.declarations.get('ownsRendererTransition')};return {ownsCandidate,ownsRendererTransition}`)
const candidate={key:'k'},op={node:candidate},nodes={value:[candidate]},owners=makeOwners(op,candidate,nodes)
assert.equal(owners.ownsRendererTransition(),true);nodes.value=[{key:'k'}];assert.equal(owners.ownsRendererTransition(),false)
nodes.value=[];assert.equal(owners.ownsRendererTransition(),true);op.node={key:'k'};assert.equal(owners.ownsCandidate(),false)
checks.push('actual private ownership predicates reject same-key successor renderer and replaced operation node')
const coordinatorPath=frontend+'/src/custom-component/filter-copy/mvp-filter-paste-coordinator.ts'
const coordinatorRaw=fs.readFileSync(coordinatorPath,'utf8');sources.push({path:coordinatorPath,sha256:sha(coordinatorRaw)})
const coordinator={exports:{}}
new Function('exports','require',transpile(coordinatorRaw))(coordinator.exports,require)
const guard={beginWrite(){},endWrite(){},aborted(){return false},beginCompensation(){},endCompensation(){},beginRestore(){}}
for(const foreign of ['none','same-key-value','same-key-ABA','successor-renderer','new-nodes']){
 const node={key:'own'},op={node},pasteNodes=shallowRef([node]),ownership=makeOwners(op,node,pasteNodes)
 const privateState=ref('old'),document=reactive({value:'document-old'});let rootCurrent=true,stop
 if(foreign==='same-key-ABA'){
  let once=false
  stop=watch(privateState,value=>{if(value==='next'&&!once){once=true;privateState.value='foreign';privateState.value='next'}},{flush:'sync'})
 }
 const nodesGuard=()=>ownership.ownsCandidate()&&pasteNodes.value.length===1&&pasteNodes.value[0]===node
 const nextNodes=[node]
 const writes=[{id:'private',target:privateState,key:'value',next:'next',persistent:false,canRestore:ownership.ownsRendererTransition},{id:'nodes',target:pasteNodes,key:'value',next:nextNodes,persistent:false,canRestore:nodesGuard},{id:'document',target:document,key:'value',next:'document-next'}]
 const steps=writes.map(write=>({writes:[write],projection:null,apply(){Reflect.set(write.target,write.key,write.next)}}))
 steps.push({writes:[],projection:null,apply(){rootCurrent=false;if(foreign==='same-key-value')privateState.value='foreign';if(foreign==='successor-renderer')pasteNodes.value=[{key:'own',renderer:'new'}];if(foreign==='new-nodes')nextNodes.splice(0,1,{key:'own',renderer:'new'});throw Error('owner-changed')}})
 const result=coordinator.exports.adoptPreparedFilterPaste({steps,isCurrentRoot:()=>rootCurrent},guard)
 assert.equal(result.currentRoot,foreign==='same-key-ABA');assert.equal(document.value,foreign==='same-key-ABA'?'document-old':'document-next')
 if(foreign==='none')assert.equal(privateState.value,'old')
 if(foreign==='same-key-value')assert.equal(privateState.value,'foreign')
 if(foreign==='same-key-ABA'||foreign==='successor-renderer'||foreign==='new-nodes')assert.equal(privateState.value,'next')
 if(foreign==='successor-renderer'||foreign==='new-nodes')assert.equal(pasteNodes.value[0].renderer,'new')
 stop?.();checks.push('actual coordinator private restoration with '+foreign+' preserves root and same-key ownership')
}
const result={status:'pass',checks,sources,layer:'实际组件方法/回调及Vue响应式watch，真实cleanup模块，timer和ResizeObserver具名受控seam。完整SFC挂载、浏览器堆与SDK初始化未执行。'}
fs.writeFileSync(output+'/component-controls-r001.json',JSON.stringify(result,null,2)+'\n')
console.log(JSON.stringify({status:result.status,checks}))
