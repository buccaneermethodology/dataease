import assert from 'node:assert/strict'
import {readFile,writeFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import path from 'node:path'
const mirror=path.join(path.dirname(new URL(import.meta.url).pathname),'replay-tree')
const frontend=path.join(mirror,'core/core-frontend')
const {build}=await import(pathToFileURL(path.join(frontend,'node_modules/esbuild/lib/main.js')))
const fixtures=JSON.parse(await readFile(path.join(mirror,'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s050/design-output-r001/fixtures-r001.json'),'utf8')).fixtures
const modules={ordinary:['query-ordinary-select-rebuild','rebuildOrdinarySelectConfig'],single:['query-single-select-rebuild','rebuildSingleSelectConfig'],default:['query-single-select-default-copy','copySingleSelectDefaultConfig'],carrier:['query-single-select-carrier','prepareQuerySingleSelectCarrier'],target:['query-single-select-target-rebuild','rebuildSingleSelectTarget']}
const rows=[]
for(const [name,[file,entry]] of Object.entries(modules)){
 const bundle=await build({entryPoints:[path.join(frontend,'src/custom-component/filter-copy',file+'.ts')],bundle:true,write:false,format:'esm',platform:'node'})
 const fn=(await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64')))[entry]
 const suffix=['ordinary','single','default'].includes(name)?`S050-EMPTY-${name}-F1M1R1S1P1`:`S050-CARRIER-${name}-F1M1`
 const baseline=fixtures.find(f=>f.id==='FX-'+suffix)
 for(const variant of ['null-prototype','shared-reference']){
  const input=structuredClone(baseline.input);const root=input.source||input;const c=root.propValue[0]
  if(variant==='null-prototype')root.propValue[0]=Object.assign(Object.create(null),c)
  else {const shared=[];c.valueSource=shared;c.parameters=shared;assert.equal(c.valueSource,c.parameters)}
  const actual=fn(input)
  const expected=variant==='null-prototype'&&name==='carrier'?{ok:false,reason:'INVALID_INPUT'}:variant==='null-prototype'&&name==='target'?{ok:false,stage:'ENVELOPE',reason:'INVALID_INPUT'}:baseline.expected
  assert.deepEqual(actual,expected,`${name}:${variant}`)
  if(actual.ok){const sourceObjects=new Set();const visit=(v,out)=>{if(!v||typeof v!=='object'||out.has(v))return;out.add(v);for(const child of Object.values(v))visit(child,out)};visit(input,sourceObjects);const outputObjects=new Set();visit(actual.value,outputObjects);assert.equal([...outputObjects].some(o=>sourceObjects.has(o)),false)}
  rows.push({module:name,variant,actual:actual.ok?{ok:true}:actual,expected_matched:true})
 }
}
await writeFile(new URL('./compatibility-result.json',import.meta.url),JSON.stringify({rows},null,2)+'\n')
console.log(JSON.stringify({total:rows.length,passed:rows.length}))
