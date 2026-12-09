import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
const root='/Users/xiaomei/Documents/projects/dataease'
const front=root+'/core/core-frontend'
const output=path.dirname(fileURLToPath(import.meta.url))
const require=createRequire(front+'/package.json')
const ts=require('typescript'),{parse}=require('@vue/compiler-sfc'),mitt=require('mitt')
const sources=[],checks=[]
const sha=x=>createHash('sha256').update(x).digest('hex')
const transpile=source=>ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText
function inspect(relative){
 const raw=fs.readFileSync(front+'/'+relative,'utf8');sources.push({path:relative,sha256:sha(raw)})
 const script=relative.endsWith('.vue')?parse(raw).descriptor.scriptSetup.content:raw
 const ast=ts.createSourceFile(relative,script,ts.ScriptTarget.Latest,true,ts.ScriptKind.TS)
 const declarations=new Map(),functions=new Map(),calls=[]
 function visit(n){
  if(ts.isVariableDeclaration(n)&&n.initializer)declarations.set(n.name.getText(ast),n.initializer.getText(ast))
  if(ts.isFunctionDeclaration(n)&&n.name)functions.set(n.name.getText(ast),n.getText(ast).replace(/^export /,''))
  if(ts.isCallExpression(n))calls.push(n)
  ts.forEachChild(n,visit)
 }
 visit(ast);return {declarations,functions,calls,ast,raw}
}
const cleanup=inspect('src/custom-component/filter-copy/mvp-filter-paste-cleanup.ts')
const module={exports:{}};new Function('exports','console',transpile(cleanup.raw))(module.exports,{warn(){}})
const api=module.exports
const paste=inspect('src/custom-component/filter-copy/mvp-chart-filter-paste.ts')
const wrapper=inspect('src/views/chart/components/views/index.vue')
const watcher=wrapper.calls.find(n=>n.expression.getText(wrapper.ast)==='watch'&&n.getText(wrapper.ast).includes('const generation = ++pasteReceiverGeneration'))
const watchBody=watcher.arguments[1].getText(wrapper.ast)
const unmount=wrapper.calls.find(n=>n.expression.getText(wrapper.ast)==='onBeforeUnmount'&&n.getText(wrapper.ast).includes('pasteUnmounted = true')).arguments[0].getText(wrapper.ast)
const receiverFactorySource=`
 const {createFilterPasteCleanupScope,notifyFilterPasteSubscribers}=api;
 const receiverListeners=new Set();const receiverKey=id=>'receiver-'+id;
 ${paste.functions.get('registerMvpPasteReceiver')}
 let unregisterPaste=null,pasteReceiverCleanup=null,pasteReceiverGeneration=0,pasteUnmounted=false;
 let pasteActiveKey={value:''},pasteNodes={value:[{id:'one'},{id:'two'}]},chartComponent={value:null};
 const view={value:{id:'first',type:'bar',render:'antv',isPlugin:false}},editMode={value:'edit'},showPosition={value:'canvas'},curComponent={value:{id:'first'}};
 const chartViewManager={getChartView:()=>({library:'g2'})};const supportsMvpFilterPaste=()=>true;
 const receiveFilterPaste=()=>{};const invalidatePaste=()=>events.push('invalidate');const retirePasteNode=node=>events.push('retire:'+node.id);
 const retirePasteReceiver=${wrapper.declarations.get('retirePasteReceiver')};
 const change=${watchBody.replace('import.meta.env.DEV','true')};
 const unmount=${unmount};
 return {change,unmount,fields:()=>({unregisterPaste,pasteReceiverCleanup,pasteReceiverGeneration,pasteUnmounted}),changeId:id=>{view.value.id=id;curComponent.value.id=id},currentCallback:()=>unregisterPaste};
`
for(const failure of ['none','once-before','persistent-before','once-after']){
 const emitter=mitt(),original=emitter.off,events=[],offCalls=[],fault=Error(failure);let failed=false
 emitter.off=(key,listener)=>{offCalls.push({key,listener});if(failure==='persistent-before'||failure==='once-before'&&!failed){failed=true;throw fault}original(key,listener);if(failure==='once-after'&&!failed){failed=true;throw fault}}
 const subject=new Function('api','emitter','events',transpile(receiverFactorySource))(api,emitter,events)
 subject.change();const old=subject.currentCallback();assert.equal(typeof old,'function')
 subject.unmount();assert.equal(subject.fields().unregisterPaste,null);assert.equal(subject.fields().pasteReceiverCleanup,null)
 assert.deepEqual(events,['invalidate','invalidate','retire:one','retire:two'])
 await Promise.resolve();subject.unmount();assert.equal(offCalls.length,failure==='none'?1:2)
 assert.equal(emitter.all.get('receiver-first')?.length||0,failure==='persistent-before'?1:0)
 checks.push({name:'receiver real registration '+failure+' unmount and independent node retirement',attempts:offCalls.length,oldListenerRemaining:emitter.all.get('receiver-first')?.length||0})
}
for(const transition of ['different-key','same-key','unmount-before-final']){
 const emitter=mitt(),original=emitter.off,events=[];let first=true
 emitter.off=(...args)=>{if(first){first=false;throw Error('once-before')}return original(...args)}
 const subject=new Function('api','emitter','events',transpile(receiverFactorySource))(api,emitter,events)
 subject.change();const old=subject.currentCallback()
 if(transition==='different-key')subject.changeId('second')
 subject.change();assert.equal(subject.fields().unregisterPaste,null)
 if(transition==='unmount-before-final')subject.unmount()
 await Promise.resolve();await Promise.resolve()
 if(transition==='unmount-before-final'){assert.equal(subject.fields().unregisterPaste,null);assert.equal(emitter.all.get('receiver-first')?.length||0,0)}
 else{const current=subject.currentCallback();assert.equal(typeof current,'function');assert.notEqual(current,old);old();assert.equal(emitter.all.get('receiver-'+(transition==='different-key'?'second':'first'))?.length,1);subject.unmount();await Promise.resolve()}
 checks.push({name:'receiver exact generation and callback identity '+transition})
}
// 实际off发生效果后抛错，再登记同key后继，旧callback只能精确清旧listener。
{
 const emitter=mitt(),events=[],original=emitter.off;let first=true
 const factory=new Function('api','emitter',transpile(`const {notifyFilterPasteSubscribers}=api;const receiverListeners=new Set(),receiverKey=id=>'receiver-'+id;${paste.functions.get('registerMvpPasteReceiver')};return registerMvpPasteReceiver;`))
 const register=factory(api,emitter),old=register('same',()=>{})
 emitter.off=(...args)=>{original(...args);if(first){first=false;throw Error('after-effect')}}
 assert.throws(old);const next=register('same',()=>{});assert.equal(typeof next,'function');old();assert.equal(emitter.all.get('receiver-same').length,1);next();assert.equal(emitter.all.get('receiver-same').length,0)
 checks.push({name:'actual off after-effect failure followed by same-key successor preserves exact listener'})
}
for(const faultKind of ['none','cancel-once','cancel-persistent','off-once','off-persistent','both-once']){
 const emitter=mitt(),off=emitter.off,oldListener=()=>{},nextListener=()=>{},cancelFault=Error('cancel'),offFault=Error('off');let cancels=0,offs=0
 emitter.on('old-channel',oldListener)
 emitter.off=(key,listener)=>{offs++;if(faultKind==='off-persistent'||(['off-once','both-once'].includes(faultKind)&&offs===1))throw offFault;off(key,listener)}
 const cancel=()=>{cancels++;if(faultKind==='cancel-persistent'||(['cancel-once','both-once'].includes(faultKind)&&cancels===1))throw cancelFault}
 const queryFactory=`const {createFilterPasteCleanupScope}=api;let registeredQueryEvent='old-channel',queryLifecycleCaptured=false;const queryLifecycleCleanup=createFilterPasteCleanupScope();const queryDataDebounced={cancel},queryDataFromSelect=oldListener;const disposeQueryLifecycle=${wrapper.declarations.get('disposeQueryLifecycle')};return {disposeQueryLifecycle,scope:queryLifecycleCleanup,state:()=>registeredQueryEvent,replace:()=>{registeredQueryEvent='new-channel'}};`
 const subject=new Function('api','emitter','cancel','oldListener',transpile(queryFactory))(api,emitter,cancel,oldListener)
 subject.disposeQueryLifecycle();assert.equal(subject.state(),'');assert.ok(offs>=1,'debounce failure cannot skip off')
 emitter.on('old-channel',nextListener);subject.replace();await Promise.resolve();const report=subject.disposeQueryLifecycle()
 assert.equal(subject.state(),'new-channel');assert.equal(report.terminal,true);assert.ok(emitter.all.get('old-channel').includes(nextListener));assert.equal(cancels,faultKind.startsWith('cancel')||faultKind==='both-once'?2:1);assert.equal(offs,faultKind.startsWith('off')||faultKind==='both-once'?2:1)
 if(faultKind.includes('cancel')||faultKind==='both-once')assert.ok(subject.scope.errors().includes(cancelFault))
 if(faultKind.includes('off')||faultKind==='both-once')assert.ok(subject.scope.errors().includes(offFault))
 checks.push({name:'actual query lifecycle independent callbacks '+faultKind,report})
}
for(const reporterThrows of [false,true]){
 const reports=[],notificationFault=Error('private-sensitive-tree'),reporterFault=Error('reporter');let called=0
 const actualNotify=new Function('console',transpile(`return (${wrapper.declarations.get('notify')});`))({warn(...args){reports.push(args);if(reporterThrows)throw reporterFault}})
 actualNotify('chart-data-change',()=>{called++;throw notificationFault})
 actualNotify('rich-fields',()=>{called++;throw notificationFault})
 assert.equal(called,2);assert.equal(reports.length,2);assert.equal(JSON.stringify(reports).includes('private-sensitive-tree'),false)
 checks.push({name:'actual post-adoption notify sanitized reporting reporterThrows='+reporterThrows})
}
const thin=inspect('src/views/chart/components/views/components/FilterPasteRenderer.vue')
const thinError=thin.calls.find(n=>n.expression.getText(thin.ast)==='onErrorCaptured').arguments[0].getText(thin.ast)
const thinUnmount=thin.calls.find(n=>n.expression.getText(thin.ast)==='onBeforeUnmount').arguments[0].getText(thin.ast)
const thinFactorySource=`
 const {createFilterPasteCleanupScope,mergeFilterPasteCleanupReports,runFilterPasteRetirement,retireFilterPasteHandle}=api;
 let alive=true,renderError=false,rejectRender=null;const renderPreparations=new Set();
 const inputs={value:{phase:'candidate',view:{render:'antv',type:'bar'}}};const renderer={value:{}};
 const chartViewManager={getChartView:()=>({library:'g2'})};const component={value:{prepareFilterPaste:()=>nextChild()}};
 const retireRenderPreparation=${thin.declarations.get('retireRenderPreparation')};
 const retireRenderPreparations=${thin.declarations.get('retireRenderPreparations')};
 const retireHandle=${thin.declarations.get('retireHandle')};
 const prepareFilterPaste=${thin.declarations.get('prepareFilterPaste')};
 const error=${thinError};const unmount=${thinUnmount};
 return {prepareFilterPaste,error,unmount,state:()=>({alive,renderError,rejectRender,liveScopes:renderPreparations.size}),scopeSet:renderPreparations};
`
function deferred(){let resolve;const promise=new Promise(done=>resolve=done);return {promise,resolve}}
for(const resource of ['renderer:race-timer','renderer:render-error-reject'])for(const failure of ['once','persistent']){
 const child=deferred(),records=[],timers=[],clears=[],fault=Error(resource+'-'+failure);let attempts=0,body=0
 const controlled={...api,createFilterPasteCleanupScope(){const scope=api.createFilterPasteCleanupScope(),add=scope.add;scope.add=(id,release,...args)=>{if(id===resource)add(id,inv=>{attempts++;if(failure==='persistent'||attempts===1)throw fault;body++;release(inv)},...args);else add(id,release,...args)};records.push(scope);return scope}}
 const subject=new Function('api','nextChild','setTimeout','clearTimeout',transpile(thinFactorySource))(controlled,()=>child.promise,callback=>{const timer={callback};timers.push(timer);return timer},timer=>clears.push(timer))
 const result=subject.prepareFilterPaste({}, {},()=>true);subject.unmount();await Promise.resolve();await Promise.resolve()
 child.resolve({ok:true,handle:{dispose(){}}});const settled=await result;await Promise.resolve()
 assert.equal(settled.ok,false);assert.equal(attempts,2);assert.equal(body,failure==='once'?1:0);assert.equal(subject.state().liveScopes,0);assert.equal(subject.state().rejectRender,null)
 const targetScope=records.find(scope=>scope.report().items.some(item=>item.id===resource));const report=targetScope.report();assert.equal(report.terminal,true);assert.equal(report.items.find(i=>i.id===resource).completion,failure==='once'?'released':'exhausted');assert.equal(targetScope.errors()[0],fault)
 if(resource==='renderer:race-timer'&&failure==='once')assert.equal(clears[0],timers[0])
 checks.push({name:'Thin actual callback '+resource+' '+failure,report})
}
for(const order of ['normal-finally','render-error','timeout','two-prepares-old-finally','reentrant-unmount']){
 const children=[deferred(),deferred()],timers=[],clears=[],records=[];let index=0,subject,entered=false
 const controlled={...api,createFilterPasteCleanupScope(){const scope=api.createFilterPasteCleanupScope();records.push(scope);return scope}}
 const clear=timer=>{clears.push(timer);if(order==='reentrant-unmount'&&!entered){entered=true;subject.unmount()}}
 subject=new Function('api','nextChild','setTimeout','clearTimeout',transpile(thinFactorySource))(controlled,()=>children[index++].promise,callback=>{const timer={callback};timers.push(timer);return timer},clear)
 const first=subject.prepareFilterPaste({}, {},()=>true);let second
 if(order==='two-prepares-old-finally')second=subject.prepareFilterPaste({}, {},()=>true)
 if(order==='render-error')subject.error()
 if(order==='timeout')timers[0].callback()
 children[0].resolve({ok:false,reason:'child-failed'});await first
 if(second){assert.equal(typeof subject.state().rejectRender,'function');assert.equal(subject.state().liveScopes,1);children[1].resolve({ok:false,reason:'child-failed'});await second}
 subject.unmount();await Promise.resolve();assert.equal(subject.state().liveScopes,0);assert.equal(subject.state().rejectRender,null)
 assert.equal(clears.length,second?2:1);assert.equal(new Set(clears).size,clears.length);assert.ok(records.every(s=>s.report().terminal))
 checks.push({name:'Thin actual lifecycle '+order})
}
for(const trigger of ['unmount','render-error']){
 const child=deferred(),timers=[],clears=[],scopes=[],fault=Error('persistent-reject');let attempts=0
 const controlled={...api,createFilterPasteCleanupScope(){const scope=api.createFilterPasteCleanupScope(),add=scope.add;scope.add=(id,release,...args)=>add(id,id==='renderer:render-error-reject'?()=>{attempts++;throw fault}:release,...args);scopes.push(scope);return scope}}
 const subject=new Function('api','nextChild','setTimeout','clearTimeout',transpile(thinFactorySource))(controlled,()=>child.promise,callback=>{const timer={callback};timers.push(timer);return timer},timer=>clears.push(timer))
 const result=subject.prepareFilterPaste({}, {},()=>true)
 subject[trigger==='unmount'?'unmount':'error']();await Promise.resolve();await Promise.resolve()
 assert.equal(attempts,2);assert.equal(clears.length,0);assert.equal(scopes[0].report().items[0].completion,'exhausted');assert.equal(scopes[0].errors()[0],fault)
 timers[0].callback();const settled=await result;assert.equal(settled.ok,false);assert.equal(clears[0],timers[0]);assert.equal(subject.state().liveScopes,0)
 assert.ok(scopes.every(s=>s.report().terminal));checks.push({name:'Thin persistent rejection keeps original bounded deadline '+trigger})
}
const g2=inspect('src/views/chart/components/views/components/ChartComponentG2Plot.vue')
for(const kind of ['object','numeric'])for(const mode of ['owned','legacy','map-pending']){
 const oldG2=kind==='object'?{kind:'old-g2'}:501,oldMap=kind==='object'?{kind:'old-map'}:502,nextG2={kind:'next-g2'},nextMap={kind:'next-map'},calls=[];let failed=false,resizeCalls=0,intersectionCalls=0
 const oldResize={disconnect(){resizeCalls++;if(resizeCalls===1)throw Error('resize-once')}},oldIntersection={disconnect(){intersectionCalls++}},nextResize={disconnect(){throw Error('successor-resize')}},nextIntersection={disconnect(){throw Error('successor-intersection')}}
 const clear=timer=>{calls.push(timer);if(timer===(mode==='map-pending'?oldMap:oldG2)&&!failed){failed=true;throw Error('once')}}
 const source=`const {createFilterPasteCleanupScope,mergeFilterPasteCleanupReports,retainFilterPasteCleanupReport}=api;
 let g2RenderVersion=0,g2Timer=oldG2,mapTimer=oldMap,activeG2Scope=${mode==='owned'?'{dispose(){},cleanupReport:()=>({liveness:"invalidated",terminal:true,inProgress:false,items:[]})}':'null'},myChart=null,mapPasteReady=undefined,cancelMapPreparation=undefined,mapPasteInstance=undefined,currentResizeCleanup=undefined,finishG2Schedule=undefined;
 let g2SliderCleanup=undefined,assistLineCleanup=undefined,g2TiledLegendCleanup=undefined,g2LegendPaginationCleanup=undefined,resizeObserver=oldResize,intersectionObserver=oldIntersection;
 const resizeCleanupReports=[],containerId='controlled',reportG2CleanupErrors=()=>{};
 const G2TooltipCarousel={cleanupForChart(){return Object.assign(()=>{},{cleanupReport:()=>({liveness:'invalidated',terminal:true,inProgress:false,items:[]})})}};
 const createComponentCleanup=${g2.declarations.get('createComponentCleanup')};const dispose=createComponentCleanup();return {dispose,state:()=>({g2Timer,mapTimer,resizeObserver,intersectionObserver}),replace:(a,b,c,d)=>{g2Timer=a;mapTimer=b;resizeObserver=c;intersectionObserver=d}};`
 const subject=new Function('api','oldG2','oldMap','oldResize','oldIntersection','clearTimeout',transpile(source))(api,oldG2,oldMap,oldResize,oldIntersection,clear)
 subject.dispose();assert.equal(subject.state().g2Timer,undefined);assert.equal(subject.state().mapTimer,undefined)
 assert.equal(subject.state().resizeObserver,undefined);assert.equal(subject.state().intersectionObserver,undefined);subject.replace(nextG2,nextMap,nextResize,nextIntersection);await Promise.resolve();const final=subject.dispose()
 assert.equal(subject.state().g2Timer,nextG2);assert.equal(subject.state().mapTimer,nextMap);assert.equal(subject.state().resizeObserver,nextResize);assert.equal(subject.state().intersectionObserver,nextIntersection);assert.equal(resizeCalls,2);assert.equal(intersectionCalls,1);assert.equal(final.terminal,true)
 assert.equal(calls.filter(x=>x===oldG2).length,mode==='map-pending'?1:2);assert.equal(calls.filter(x=>x===oldMap).length,mode==='map-pending'?2:1)
 checks.push({name:'G2/map actual cleanup '+kind+' '+mode,report:final})
}
for(const ownership of ['same-active','same-closed','distinct-active','distinct-closed','distinct-partial-unknown']){
 let oldDestroyed=0,currentDestroyed=0,successorDestroyed=0
 const oldChart={destroy(){oldDestroyed++;if(ownership==='distinct-partial-unknown')throw Error('old-sdk-partial')}}
 const currentChart=ownership.startsWith('same')?oldChart:{destroy(){currentDestroyed++}}
 const successor={destroy(){successorDestroyed++}}
 const child=api.createFilterPasteCleanupScope();child.add('old-map:sdk',inv=>{inv.enterVendor();oldChart.destroy()})
 const bridge={dispose:()=>child.dispose(),cleanupReport:()=>child.report()}
 if(ownership.endsWith('closed')||ownership==='distinct-partial-unknown')bridge.dispose()
 const source=`const {createFilterPasteCleanupScope,mergeFilterPasteCleanupReports,retainFilterPasteCleanupReport}=api;
 let g2RenderVersion=0,activeG2Scope=null,myChart=currentChart,mapPasteReady=bridge,mapPasteInstance=oldChart,cancelMapPreparation=undefined,currentResizeCleanup=undefined,finishG2Schedule=undefined,g2Timer=undefined,mapTimer=undefined;
 let g2SliderCleanup=undefined,assistLineCleanup=undefined,g2TiledLegendCleanup=undefined,g2LegendPaginationCleanup=undefined,resizeObserver=undefined,intersectionObserver=undefined;
 const resizeCleanupReports=[],containerId='controlled',reportG2CleanupErrors=()=>{};
 const G2TooltipCarousel={cleanupForChart(){return Object.assign(()=>{},{cleanupReport:()=>({liveness:'invalidated',terminal:true,inProgress:false,items:[]})})}};
 const createComponentCleanup=${g2.declarations.get('createComponentCleanup')};const dispose=createComponentCleanup();return {dispose,current:()=>myChart,replace:value=>{myChart=value}};`
 const subject=new Function('api','bridge','oldChart','currentChart','clearTimeout',transpile(source))(api,bridge,oldChart,currentChart,()=>{})
 subject.dispose();subject.replace(successor);await Promise.resolve();const final=subject.dispose();assert.equal(subject.current(),successor)
 assert.equal(oldDestroyed,1);assert.equal(currentDestroyed,ownership.startsWith('same')?0:1);assert.equal(successorDestroyed,0);assert.equal(final.terminal,true)
 if(ownership==='distinct-partial-unknown')assert.equal(final.items.find(item=>item.id==='old-map:sdk').completion,'partial_unknown')
 checks.push({name:'actual cleanup map bridge/chart object ownership '+ownership,report:final})
}
for(const r of sources)assert.equal(sha(fs.readFileSync(front+'/'+r.path)),r.sha256)
const result={status:'pass',checks,sources,layer:'真实registerMvpPasteReceiver与已装mitt、真实wrapper watcher/unmount、Thin prepare/error/unmount、G2 createComponentCleanup方法体以及真实CleanupScope，资源调用前/后故障和timer/DOM以具名seam控制；完整SFC挂载/浏览器未执行。'}
fs.writeFileSync(output+'/lifecycle-controls-r001.json',JSON.stringify(result,null,2)+'\n')
console.log(JSON.stringify({status:result.status,count:checks.length,checks:checks.map(c=>c.name)}))
