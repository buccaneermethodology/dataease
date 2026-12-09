import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
const root='/Users/xiaomei/Documents/projects/dataease'
const front=root+'/core/core-frontend'
const output=path.dirname(fileURLToPath(import.meta.url))
const require=createRequire(front+'/package.json'),ts=require('typescript')
const relative='src/views/chart/components/views/components/g2-render-attempt.ts'
const cleanupRelative='src/custom-component/filter-copy/mvp-filter-paste-cleanup.ts'
const raw=fs.readFileSync(front+'/'+relative,'utf8'),cleanupRaw=fs.readFileSync(front+'/'+cleanupRelative,'utf8')
const transpile=source=>ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText
const cleanup={exports:{}}
new Function('exports','console',transpile(cleanupRaw))(cleanup.exports,{warn(){}})
const module={exports:{}}
new Function('exports','require',transpile(raw))(module.exports,name=>{assert.equal(name,'@/custom-component/filter-copy/mvp-filter-paste-cleanup');return cleanup.exports})
const {createG2RenderAttempt}=module.exports,checks=[]
for(const mode of ['normal','sdk-partial-unknown','local-once','local-persistent','setup-stale','setup-throw','render-throw','after-render-throw']){
 let current=true,sdkEntries=0,localEntries=0,captured
 const fault=Error(mode),instance={destroy(){sdkEntries++;if(mode==='sdk-partial-unknown')throw fault}}
 const options={create:()=>({kind:'instance',instance}),isCurrent:()=>current,setup(scope){captured=scope;assert.equal(scope.instance,instance);if(mode.startsWith('local-'))scope.replaceCleanup('controlled',()=>{localEntries++;if(mode==='local-persistent'||localEntries===1)throw fault});if(mode==='setup-stale')current=false;if(mode==='setup-throw')throw fault},render(scope){assert.equal(scope.instance,instance);if(mode==='render-throw')throw fault},afterRender(scope){assert.equal(scope.instance,instance);if(mode==='after-render-throw')throw fault}}
 let result,error
 try{result=await createG2RenderAttempt(options)}catch(caught){error=caught}
 if(mode.endsWith('throw')){assert.equal(error.originalError,fault);assert.equal(captured.closed,true)}
 else if(mode==='setup-stale')assert.equal(result.status,'stale')
 else{assert.equal(result.status,'ready');captured.dispose()}
 await Promise.resolve();captured.dispose();assert.equal(captured.instance,instance);assert.equal(captured.closed,true);assert.equal(captured.isCurrent(),false);assert.equal(sdkEntries,1)
 const report=captured.cleanupReport();assert.equal(report.terminal,true)
 if(mode==='sdk-partial-unknown')assert.equal(report.items.find(item=>item.id==='g2:sdk').completion,'partial_unknown')
 if(mode.startsWith('local-')){assert.equal(localEntries,2);assert.equal(report.items.find(item=>item.id.startsWith('g2:controlled')).completion,mode==='local-once'?'released':'exhausted')}
 checks.push({mode,stable_public_instance:true,sdkEntries,localEntries,report})
}
const sha=x=>createHash('sha256').update(x).digest('hex')
assert.equal(fs.readFileSync(front+'/'+relative,'utf8'),raw)
const result={status:'pass',checks,sources:[{path:relative,sha256:sha(raw)},{path:cleanupRelative,sha256:sha(cleanupRaw)}],layer:'真实G2RenderAttempt与真实cleanup模块，SDK与first-party故障为具名受控方法边界；公开T/instance identity、原Error、预算和unknown分列，完整组件挂载由匹配测试继续。'}
fs.writeFileSync(output+'/g2-compatibility-controls-r001.json',JSON.stringify(result,null,2)+'\n')
console.log(JSON.stringify({status:result.status,count:checks.length,modes:checks.map(c=>c.mode)}))
