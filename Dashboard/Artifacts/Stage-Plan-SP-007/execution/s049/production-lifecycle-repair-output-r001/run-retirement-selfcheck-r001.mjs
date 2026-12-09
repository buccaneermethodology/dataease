import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'
const root='/Users/xiaomei/Documents/projects/dataease'
const frontend=root+'/core/core-frontend'
const output=path.dirname(fileURLToPath(import.meta.url))
const require=createRequire(frontend+'/package.json')
const ts=require('typescript')
const {parse}=require('@vue/compiler-sfc')
const {build}=require('esbuild')
const file=frontend+'/src/views/chart/components/views/components/FilterPasteRenderer.vue'
const raw=fs.readFileSync(file,'utf8')
const source=parse(raw).descriptor.scriptSetup.content
const ast=ts.createSourceFile('Thin.ts',source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TS)
const declarations=new Map();let unmount
function visit(node){
 if(ts.isVariableDeclaration(node)&&['retireHandle','prepareFilterPaste','retireRenderPreparation','retireRenderPreparations'].includes(node.name.getText(ast)))declarations.set(node.name.getText(ast),node.initializer.getText(ast))
 if(ts.isCallExpression(node)&&node.expression.getText(ast)==='onBeforeUnmount')unmount=node.arguments[0].getText(ast)
 ts.forEachChild(node,visit)
}
visit(ast)
const factory=`
 let alive=true,renderError=false,rejectRender=null;const renderPreparations=new Set();
 const retireRenderPreparation=${declarations.get('retireRenderPreparation')};
 const retireRenderPreparations=${declarations.get('retireRenderPreparations')};
 const inputs={value:{phase:'candidate',view:{render:'antv',type:'table-info'}}};
 const renderer={value:{}},component={value:{prepareFilterPaste:()=>child}};
 const chartViewManager={getChartView:()=>({library:'s2'})};
 const setTimeout=callback=>{timers.push(callback);return timers.length};const clearTimeout=()=>undefined;
 const retireHandle=${declarations.get('retireHandle')};
 const prepareFilterPaste=${declarations.get('prepareFilterPaste')};
 const unmount=${unmount};return {prepareFilterPaste,unmount};
`
globalThis.__s049ThinFactorySource=ts.transpileModule(factory,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText
const cleanup=frontend+'/src/custom-component/filter-copy/mvp-filter-paste-cleanup.ts'
const cleanupRaw=fs.readFileSync(cleanup,'utf8')
const plugin={name:'readonly-retirement-inspection',setup(builder){builder.onLoad({filter:/mvp-filter-paste-cleanup\.ts$/},args=>({loader:'ts',contents:fs.readFileSync(args.path,'utf8')+`\nexport const __inspectRetirement=(handle: {dispose():unknown})=>{const record=retirements.get(handle)!;return {attempts:record.attempts,invoke:record.invoke,listeners:record.listeners.size,firstError:record.firstError}}\n`}))}}
const result=await build({stdin:{contents:fs.readFileSync(output+'/retirement-selfcheck-r001.ts','utf8'),resolveDir:frontend,sourcefile:'retirement-selfcheck.ts',loader:'ts'},bundle:true,platform:'node',format:'esm',write:false,alias:{'@':frontend+'/src'},plugins:[plugin],logLevel:'silent'})
const bundle='/private/tmp/s049-lifecycle-retirement-selfcheck-bundle.mjs'
fs.writeFileSync(bundle,result.outputFiles[0].contents)
await import(bundle+'?'+Date.now())
const sha=value=>createHash('sha256').update(value).digest('hex')
fs.writeFileSync(output+'/retirement-selfcheck-bindings-r001.json',JSON.stringify({sources:[{path:file,sha256:sha(raw)},{path:cleanup,sha256:sha(cleanupRaw)}],actual_thin_methods:Object.fromEntries([...declarations].map(([name,source])=>[name,sha(source)])),unmount_sha256:sha(unmount),inspection:'only adds a read-only probe in an ephemeral bundle; production files were not rewritten'},null,2)+'\n')
