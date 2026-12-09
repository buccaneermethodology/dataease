import { realpathSync } from 'node:fs'
import assert from 'node:assert/strict'
import { writeFile, symlink } from 'node:fs/promises'
import { createHarnessScope, harnessCLI } from "/Users/xiaomei/Documents/projects/dataease/core/core-frontend/tests/quality/harness-scope.mjs"
import { dirname, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { build } from "/Users/xiaomei/Documents/projects/dataease/core/core-frontend/node_modules/esbuild/lib/main.js"
import { parse, compileScript } from "/Users/xiaomei/Documents/projects/dataease/core/core-frontend/node_modules/@vue/compiler-sfc/dist/compiler-sfc.cjs.js"
import { createRenderer, h, nextTick, reactive } from "/Users/xiaomei/Documents/projects/dataease/core/core-frontend/node_modules/vue/index.mjs"

// Preserve the existing witness body in place; avoid reformatting every original assertion.
// prettier-ignore
export async function runHarness(options = {}) {
const frontendRoot = "/Users/xiaomei/Documents/projects/dataease/core/core-frontend"
const scope = await createHarnessScope("/Users/xiaomei/Documents/projects/dataease/Dashboard/Artifacts/Stage-Plan-SP-007/execution/s050/design-output-r001", 'observation', ['document', '__qobsEnumValueObj', '__qobsFocusCalls'], options)
let primary
try {
await symlink("/Users/xiaomei/Documents/projects/dataease/core/core-frontend/node_modules", resolve(scope.temp, 'node_modules'), 'dir')
const frontendRoot = "/Users/xiaomei/Documents/projects/dataease/core/core-frontend"
const selectPath = resolve(frontendRoot, 'src/custom-component/v-query/Select.vue')
let selectSource = await import('node:fs/promises').then(fs => fs.readFile(selectPath, 'utf8'))
if (options.mutateComponent) {
  const needle="found ? 'valid' : 'invalid'"
  assert.equal(selectSource.split(needle).length,2,'MUTATION_TARGET_DRIFT')
  selectSource=selectSource.replace(needle,"found ? 'invalid' : 'valid'")
}
const { descriptor } = parse(selectSource, { filename: selectPath })
const compiled = compileScript(descriptor, { id: 'qobs-component', inlineTemplate: true })
const bundlePath = resolve(scope.temp, 'component.mjs')
const mockModules = {
  '@/api/dataset': `export const enumValueObj = input => globalThis.__qobsEnumValueObj(input); export const getEnumValue = () => Promise.resolve([])`,
  '@/store/modules/data-visualization/dvMain': `export const dvMainStoreWithOut = () => ({ dvInfo: { type: '' } })`,
  '@/utils/eventBus': `export default { on() {}, off() {} }`,
  '@/hooks/web/useEmitt': `export const useEmitt = () => ({ emitter: { emit() {} } })`,
  '@/hooks/web/useI18n': `export const useI18n = () => ({ t: value => ({ 'v_query.observation_value_invalid': '当前值不在可用选项中', 'v_query.observation_value_unverified': '当前值尚未核实' }[value] || value) })`,
  '@/utils/color': `export const colorStringToHex = value => value; export const mixColor = () => ''`,
  '@/utils/utils': `export const isMobile = () => false`,
  './cascade-utils': `export const isCascadeParentCleared = () => false`,
  '@/utils/componentUtils': `export const filterValueEquals = (left, right) => left === right`,
  './Flat.vue': `export default { name: 'Flat', render: () => null }`,
  './VanPopupSelect.vue': `export default { name: 'VanPopupSelect', render: () => null }`,
  'element-plus-secondary': `import { h } from "/Users/xiaomei/Documents/projects/dataease/core/core-frontend/node_modules/vue/index.mjs"; export const ElMessage = () => {}; export const ElSelectV2 = { name: 'el-select-v2', props: ['modelValue', 'options'], emits: ['update:modelValue', 'change'], setup(props, { emit, expose }) { let root; expose({ pick(value) { emit('update:modelValue', value); emit('change', value) }, focus() { globalThis.__qobsFocusCalls += 1; globalThis.document.activeElement = root } }); return () => h('input', { ref: element => { root = element } }) } }`
}

const bundle = await build({
  stdin: {
    contents: compiled.content + (options.unknownImport ? '\nimport \"test:undeclared.vue\"' : ''),
    resolveDir: dirname(selectPath),
    sourcefile: selectPath,
    loader: 'ts'
  },
  bundle: true,
  write: false,
  format: 'esm',
  platform: 'node',
  external: ['vue', 'lodash-es'],
  plugins: [
    {
      name: 'component-boundary-stubs',
      setup(builder) {
        builder.onResolve({ filter: /.*/ }, args => {
          if (args.path.endsWith('/node_modules/vue/index.mjs')) return {path:args.path,external:true}; if (args.path === 'vue' || args.path === 'lodash-es') return
          if (!Object.hasOwn(mockModules, args.path)) throw Error(`UNKNOWN_MOCK_IMPORT: ${args.path}`)
          return { path: args.path, namespace: 'qobs-mock' }
        })
        builder.onLoad({ filter: /.*/, namespace: 'qobs-mock' }, args => ({
          contents:
            mockModules[args.path],
          loader: 'js'
        }))
      }
    }
  ]
})

const host = {
  createElement: type => {
    const node = { type, children: [], props: {} }
    node.contains = target => target === node
    return node
  },
  createText: text => ({ type: '#text', text }),
  createComment: text => ({ type: '#comment', text }),
  setText: (node, text) => {
    node.text = text
  },
  setElementText: (node, text) => {
    node.text = text
  },
  patchProp: (node, key, _previous, value) => {
    node.props[key] = value
  },
  insert(node, parent, anchor) {
    node.parent = parent
    const index = anchor ? parent.children.indexOf(anchor) : -1
    if (index < 0) parent.children.push(node)
    else parent.children.splice(index, 0, node)
  },
  remove(node) {
    if (!node.parent) return
    node.parent.children.splice(node.parent.children.indexOf(node), 1)
    node.parent = null
  },
  parentNode: node => node.parent || null,
  nextSibling(node) {
    if (!node.parent) return null
    return node.parent.children[node.parent.children.indexOf(node) + 1] || null
  }
}

const renderer = createRenderer(host)
const deferred = () => {
  let resolve
  let reject
  const promise = new Promise((yes, no) => {
    resolve = yes
    reject = no
  })
  return { promise, resolve, reject }
}
const wait = ms => new Promise(resolve => setTimeout(resolve, ms))
const tick = async () => {
  await wait(0)
  await nextTick()
}
const rows = values => values.map(value => ({ 'f-name': `${value}-code`, 'f-label': value }))
const snapshotOptions = options => options.map(option => ({ ...option }))
const baseConfig = () => ({
  id: 'q1',
  field: { id: 'f-name' },
  displayId: 'f-label',
  sort: 'asc',
  sortId: '',
  resultMode: 0,
  defaultValue: 'A',
  selectValue: 'A',
  defaultValueCheck: true,
  optionValueSource: 1,
  multiple: false,
  required: false,
  optionFilter: [],
  defaultValueFirstItem: false,
  displayFormat: 0,
  displayType: '0',
  showEmpty: false,
  checkedFields: [],
  checkedFieldsMap: {},
  valueSource: [],
  mapValue: [],
  defaultMapValue: [],
  dataset: { id: 'd1' }
})

async function mountSelect() {
  const { default: Select } = await import(pathToFileURL(options.failAt === 'import' ? bundlePath + '.missing' : bundlePath).href + `?run=${Math.random()}`)
  const config = reactive(baseConfig())
  const requests = []
  const cascadeItems = [
    {
      datasetId: 'ds--q1--f-name',
      selectValue: ['initial-map'],
      currentSelectValue: ['initial-map']
    }
  ]
  globalThis.__qobsEnumValueObj = input => {
    const call = deferred()
    requests.push({ input, ...call })
    return call.promise
  }
  globalThis.document = { querySelector: () => null, activeElement: null }
  globalThis.__qobsFocusCalls = 0
  const app = renderer.createApp({ render: () => h(Select, { config, isConfig: false }) })
  app.component('el-select-v2', {
    name: 'el-select-v2',
    props: ['modelValue', 'options'],
    emits: ['update:modelValue', 'change'],
    setup(_props, { emit, expose }) {
      let root
      expose({
        pick(value) {
          emit('update:modelValue', value)
          emit('change', value)
        },
        focus() {
          globalThis.__qobsFocusCalls += 1
          globalThis.document.activeElement = root
        }
      })
      return () => h('input', { ref: element => (root = element) })
    }
  })
  app.component('el-radio', { render: () => null })
  app.component('el-radio-group', { render: () => null })
  app.directive('loading', {})
  app
    .provide('unmount-select', { value: [] })
    .provide('placeholder', { value: { placeholderShow: false } })
    .provide('cascade-list', () => [cascadeItems])
    .provide('$custom-style-filter', { background: '#FFFFFF' })
  const container = { type: 'root', children: [] }
  const vm = scope.mount(app, container)
  await wait(350)
  await nextTick()
  const selectInstance = vm.$.subTree.component
  const rendered = () => {
    const seen = new Set()
    const visit = vnode => {
      if (!vnode || typeof vnode !== 'object' || seen.has(vnode)) return null
      seen.add(vnode)
      if (vnode.component?.type?.name === 'el-select-v2') return vnode
      const subtree = visit(vnode.component?.subTree)
      if (subtree) return subtree
      if (Array.isArray(vnode.children)) {
        for (const child of vnode.children) {
          const found = visit(child)
          if (found) return found
        }
      }
      return null
    }
    return visit(selectInstance.subTree)
  }
  return {
    app,
    config,
    requests,
    cascadeItems,
    rendered,
    focusSelect() {
      globalThis.document.activeElement = rendered().component.subTree.el
    },
    focusCalls() {
      return globalThis.__qobsFocusCalls
    },
    activeElement() {
      return globalThis.document.activeElement
    },
    pick(value) {
      rendered().component.exposed.pick(value)
    },
    unmount() {
      app.unmount()
    }
  }
}

async function preparePendingVerification() {
  const scenario = await mountSelect()
  scenario.requests[0].resolve(rows(['A', 'B']))
  await tick()
  scenario.config.checkedFieldsMap.preload = true
  await wait(350)
  await nextTick()
  assert.equal(scenario.requests.length, 2)
  scenario.pick('C')
  await nextTick()
  scenario.requests[1].resolve(rows(['A', 'X']))
  await tick()
  assert.equal(scenario.requests.length, 3)
  return scenario
}

await writeFile(bundlePath,bundle.outputFiles[0].text)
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
