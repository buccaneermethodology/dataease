import { readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import assert from 'node:assert/strict'
import { build } from '/Users/xiaomei/Documents/projects/dataease/core/core-frontend/node_modules/esbuild/lib/main.js'
const repo=process.cwd(), session=path.join(repo,'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s050')
const spec=JSON.parse(await readFile(path.join(session,'cases-r002.json'))), fixtures=JSON.parse(await readFile(path.join(session,'design-output-r001/fixtures-r001.json'))).fixtures
async function load(file,entry){const b=await build({entryPoints:[file],bundle:true,write:false,format:'esm',platform:'node'});return (await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64')))[entry]}
const rows=[]
for(const [mode,name,entry] of [['ordinary','query-ordinary-select-rebuild','rebuildOrdinarySelectConfig'],['single','query-single-select-rebuild','rebuildSingleSelectConfig'],['default','query-single-select-default-copy','copySingleSelectDefaultConfig']]){
 const fx=fixtures.find(f=>f.expected.ok && spec.cases.find(c=>c.fixture_id===f.id)?.module===mode)
 const input=structuredClone(fx.input),condition=input.source.propValue[0],key=condition.checkedFields[0],field=condition.checkedFieldsMap[key]
 condition.checkedFields=[key,key];condition.checkedFieldsMap=Object.fromEntries([[key,field],['unused-extra-id',field]])
 const ref=input.referencePlan.conditions[0].targetRefs[0];input.referencePlan.conditions[0].targetRefs=[structuredClone(ref),structuredClone(ref)]
 const current=await load(path.join(session,'validation-implementation-r002/probes/replay-tree/core/core-frontend/src/custom-component/filter-copy',name+'.ts'),entry)
 const before=await load(path.join(session,'builder-before-r001/core/core-frontend/src/custom-component/filter-copy',name+'.ts'),entry)
 const actual=current(input),historical=before(input);assert.deepEqual(actual,historical)
 rows.push({mode,input,expected_from_original_contract:{ok:false,reason:'UNSUPPORTED_SHAPE'},actual,historical,preexisting:actual.ok===true})
}
console.log(JSON.stringify({scope:'same-family optional investigation; original fixtures demand checkedFields unique/exact map keys',rows}))
