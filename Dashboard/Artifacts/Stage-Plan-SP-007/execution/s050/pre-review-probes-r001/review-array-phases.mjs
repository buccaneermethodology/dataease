import assert from 'node:assert/strict'
import {readFile,writeFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import path from 'node:path'
const mirror=path.join(path.dirname(new URL(import.meta.url).pathname),'replay-tree')
const frontend=path.join(mirror,'core/core-frontend')
const {build}=await import(pathToFileURL(path.join(frontend,'node_modules/esbuild/lib/main.js')))
const session=path.join(mirror,'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s050')
const cases=JSON.parse(await readFile(path.join(session,'cases-r001.json'),'utf8'))
const fixtures=JSON.parse(await readFile(path.join(session,'design-output-r001/fixtures-r001.json'),'utf8')).fixtures
const modules={ordinary:['query-ordinary-select-rebuild','rebuildOrdinarySelectConfig'],single:['query-single-select-rebuild','rebuildSingleSelectConfig'],default:['query-single-select-default-copy','copySingleSelectDefaultConfig']}
const rows=[]
for(const [name,[file,entry]] of Object.entries(modules)){
 const source=await readFile(path.join(frontend,'src/custom-component/filter-copy',file+'.ts'),'utf8')
 const fieldStart=source.indexOf('  for (const condition of sourceConditions)',source.indexOf('// Unknown or incomplete'))
 const fieldEnd=source.indexOf('  for (const chain of sourceNodes)',fieldStart)
 const shapeStart=source.indexOf('  for (const condition of sourceConditions)',source.indexOf('// The supported slice'))
 const shapeEnd=source.indexOf('  for (const chain of sourceNodes)',shapeStart)
 const fieldLoop=source.slice(fieldStart,fieldEnd)
 const shapeLoop=source.slice(shapeStart,shapeEnd)
 assert.ok(fieldLoop.endsWith('  }\n'));assert.ok(shapeLoop.endsWith('  }\n'))
 const shapeBody=shapeLoop.slice(shapeLoop.indexOf('{')+1,shapeLoop.lastIndexOf('  }'))
 const combined=fieldLoop.slice(0,fieldLoop.lastIndexOf('  }'))+shapeBody+'  }\n'
 const mutantSource=source.slice(0,fieldStart)+combined+source.slice(fieldEnd,shapeStart)+source.slice(shapeEnd)
 const load=async contents=>{const result=await build({stdin:{contents,loader:'ts',resolveDir:frontend},bundle:true,write:false,format:'esm',platform:'node'});return(await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].text).toString('base64')))[entry]}
 const fn=await load(source);const mutant=await load(mutantSource)
 const invoke=(f,input)=>{try{return{result:f(input)}}catch(error){return{thrown:{name:error.name,message:error.message}}}}
 const baseline=fixtures.find(f=>f.id===`FX-S050-EMPTY-${name}-F1M1R1S1P1`)
 const emptyInput={source:{propValue:[],cascade:[]},referencePlan:{conditions:[],chains:[]},targetComponents:[]}
 const emptyActual=fn(emptyInput);assert.deepEqual(emptyActual,{ok:true,value:{propValue:[],cascade:[]}})
 rows.push({module:name,variant:'whole-empty-root',actual:emptyActual,source_basis:'原合同未规定propValue/cascade整体非空，当前三公开入口接受空转换'})
 let survived=0
 for(const c of cases.cases.filter(c=>c.module===name)){
  const fx=fixtures.find(f=>f.id===c.fixture_id);const input=structuredClone(fx.input)
  for(const change of fx.representation){const condition=input.source.propValue[0];switch(change.kind){case'getter':Object.defineProperty(condition,'name',{enumerable:true,get(){return'name'}});break;case'symbol':condition[Symbol('bad')]=1;break;case'sparse-array':input.source.cascade=new Array(1);break;case'undefined':condition.name=undefined;break;case'cycle':condition.self=condition;break;case'null-prototype':input.source.propValue[0]=Object.assign(Object.create(null),condition);break;default:throw Error('UNKNOWN_REPRESENTATION')}}
  assert.deepEqual(invoke(mutant,input),invoke(fn,input),c.id);survived++
 }
 const cross=structuredClone(baseline.input);cross.source.propValue[0].field.type='INT';delete cross.source.propValue[1].displayId
 const actual=fn(cross);const mutated=mutant(cross)
 assert.deepEqual(actual,{ok:false,reason:'UNSUPPORTED_FIELD'});assert.deepEqual(mutated,{ok:false,reason:'UNSUPPORTED_SHAPE'})
 const node=structuredClone(baseline.input);node.source.propValue[0].field.type='INT';delete node.source.cascade[0][1].placeholder
 assert.deepEqual(fn(node),{ok:false,reason:'UNSUPPORTED_FIELD'})
 rows.push({module:name,variant:'cross-condition-field-before-shape',actual,mutated,frozen_module_cases_same_actual_with_mutant:survived,mutant_behavior:'全部condition字段+形态改为逐condition字段后立即形态，阶段跨数组优先级丢失',node_key_before_condition_shape:fn(node)})
}
await writeFile(new URL('./array-phases-result.json',import.meta.url),JSON.stringify({rows},null,2)+'\n');console.log(JSON.stringify({rows}))
