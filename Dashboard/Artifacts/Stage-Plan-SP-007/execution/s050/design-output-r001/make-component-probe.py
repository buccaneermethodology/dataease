from pathlib import Path
import json
root=Path.cwd();out=root/'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s050/design-output-r001';front=root/'core/core-frontend'
s=(front/'tests/filter-copy-query-observation-component/check.mjs').read_text().split('await writeFile(bundlePath,')[0]
s=s.replace("import { writeFile } from 'node:fs/promises'","import { writeFile, symlink } from 'node:fs/promises'")
s=s.replace("'../quality/harness-scope.mjs'",json.dumps(str(front/'tests/quality/harness-scope.mjs')))
s=s.replace("'esbuild'",json.dumps(str(front/'node_modules/esbuild/lib/main.js'))).replace("'@vue/compiler-sfc'",json.dumps(str(front/'node_modules/@vue/compiler-sfc/dist/compiler-sfc.cjs.js'))).replace("from 'vue'","from "+json.dumps(str(front/'node_modules/vue/index.mjs')))
s=s.replace("resolve(dirname(fileURLToPath(import.meta.url)), '../..')",json.dumps(str(front)))
s=s.replace("createHarnessScope(frontendRoot, 'observation'","createHarnessScope("+json.dumps(str(out))+", 'observation'")
s=s.replace('let primary\ntry {','let primary\ntry {\nawait symlink('+json.dumps(str(front/'node_modules'))+", resolve(scope.temp, 'node_modules'), 'dir')")
s=s.replace("const selectSource = await import('node:fs/promises').then(fs => fs.readFile(selectPath, 'utf8'))","let selectSource = await import('node:fs/promises').then(fs => fs.readFile(selectPath, 'utf8'))\nif (options.mutateComponent) {\n  const needle=\"found ? 'valid' : 'invalid'\"\n  assert.equal(selectSource.split(needle).length,2,'MUTATION_TARGET_DRIFT')\n  selectSource=selectSource.replace(needle,\"found ? 'invalid' : 'valid'\")\n}")
s=s.replace("if (args.path === 'vue' || args.path === 'lodash-es') return", "if (args.path.endsWith('/node_modules/vue/index.mjs')) return {path:args.path,external:true}; if (args.path === 'vue' || args.path === 'lodash-es') return")
s+='''await writeFile(bundlePath,bundle.outputFiles[0].text)
const modelPath=resolve(frontendRoot,'src/custom-component/filter-copy/query-single-select-observation-async.ts')
let modelSource=await import('node:fs/promises').then(fs=>fs.readFile(modelPath,'utf8'))
if(options.mutateModel){
 const needle="values.includes(state.selectedValue) ? 'valid' : 'invalid'"
 assert.equal(modelSource.split(needle).length,2,'MODEL_MUTATION_TARGET_DRIFT')
 modelSource=modelSource.replace(needle,"values.includes(state.selectedValue) ? 'invalid' : 'valid'")
}
const modelBundle=await build({stdin:{contents:modelSource,loader:'ts',resolveDir:dirname(modelPath)},bundle:true,write:false,format:'esm',platform:'node'})
const model=await import('data:text/javascript;base64,'+Buffer.from(modelBundle.outputFiles[0].text).toString('base64'))
const scenario=await preparePendingVerification()
const frozenCases=JSON.parse(await import('node:fs/promises').then(fs=>fs.readFile(resolve(dirname(fileURLToPath(import.meta.url)),'../cases-r001.json'),'utf8')))
const frozen=frozenCases.async_fixture
const pool=JSON.parse(JSON.stringify(frozen.model_reference_pool))
const hydrate=value=>{if(Array.isArray(value))return value.map(hydrate);if(value&&typeof value==='object'){if(Object.keys(value).length===1&&value.ref)return pool[value.ref];return Object.fromEntries(Object.entries(value).map(([key,item])=>[key,hydrate(item)]))}return value}
const state=hydrate(frozen.model_state_at_initial_response)
const captured=hydrate(frozen.model_captured_initial)
const capturedVerification={...state.identity,requestId:3,runtimeGeneration:2,selectedValue:'C'}
const initial=model.handleInitialEnumResponse({state,captured,response:{values:['A','X'],error:null}})
const normalizeModel=result=>({selectedValue:result.state.selectedValue,validity:result.state.validity,options:result.state.options,loading:result.state.loading,defaultValue:result.state.design.defaultValue})
const normalizeComponent=()=>({selectedValue:scenario.rendered().component.props.modelValue,validity:scenario.rendered().key.replace('single-',''),options:scenario.rendered().component.props.options.filter(option=>!option.disabled).map(option=>option.value),loading:scenario.rendered().dirs?.[0]?.value,defaultValue:scenario.config.defaultValue})
assert.deepEqual(normalizeComponent(),{selectedValue:'C',validity:'pending',options:['A','B'],loading:true,defaultValue:'A'})
assert.deepEqual(normalizeModel(initial),{selectedValue:'C',validity:'pending',options:['A','B'],loading:true,defaultValue:'A'})
assert.deepEqual(initial.verificationRequest,capturedVerification,'INDEPENDENT_CAPTURED_IDENTITY_ORACLE')
const configBefore=JSON.stringify(scenario.config)
scenario.requests[2].resolve(rows(['A','C','X']))
await tick()
const final=model.handleVerificationEnumResponse({state:initial.state,captured:capturedVerification,response:{values:['A','C','X'],error:null}})
const expected={selectedValue:'C',validity:'valid',options:['A','C','X'],loading:false,defaultValue:'A'}
assert.deepEqual(normalizeModel(final),expected,'MODEL_LITERAL_ORACLE')
assert.deepEqual(normalizeComponent(),expected,'SFC_LITERAL_ORACLE')
assert.deepEqual(normalizeComponent(),normalizeModel(final),'REAL_SFC_MODEL_DIFFERENCE')
assert.equal(JSON.stringify(scenario.config),configBefore,'RESPONSE_RUNTIME_OR_DESIGN_WRITE')
assert.equal(scenario.requests.length,3,'EXTRA_VERIFICATION_REQUEST')
console.log(JSON.stringify({id:'S050-ASYNC-contains',model:normalizeModel(final),component:normalizeComponent(),model_mutation:!!options.mutateModel,component_mutation:!!options.mutateComponent,result:'PASS'}))
scenario.unmount()
} catch(error){primary=error}finally{await scope.close(primary)}
return scope.report
}
if(process.argv[1]&&realpathSync(process.argv[1])===fileURLToPath(import.meta.url))await harnessCLI(()=>runHarness({mutateModel:process.argv.includes('--mutate-model'),mutateComponent:process.argv.includes('--mutate-component')}))
'''
(out/'probe-component.mjs').write_text(s)
