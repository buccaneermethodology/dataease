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
const scope = await createHarnessScope("/Users/xiaomei/Documents/projects/dataease/Dashboard/Artifacts/Stage-Plan-SP-007/execution/s050/design-output-r002", 'observation', ['document', '__qobsEnumValueObj', '__qobsFocusCalls', '__qobsState'], options)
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
  '@/store/modules/data-visualization/dvMain': `export const dvMainStoreWithOut = () => globalThis.__qobsState.store`,
  '@/utils/eventBus': `export default { on(name,callback) { globalThis.__qobsState.handlers[name]=callback }, off(name) { delete globalThis.__qobsState.handlers[name] } }`,
  '@/hooks/web/useEmitt': `export const useEmitt = options => { if(options?.name) globalThis.__qobsState.handlers[options.name]=options.callback; return { emitter: { emit(name,...args) { globalThis.__qobsState.effects.emitted.push({name,args}) } } } }`,
  '@/hooks/web/useI18n': `export const useI18n = () => ({ t: value => ({ 'v_query.observation_value_invalid': '当前值不在可用选项中', 'v_query.observation_value_unverified': '当前值尚未核实' }[value] || value) })`,
  '@/utils/color': `export const colorStringToHex = value => value; export const mixColor = () => ''`,
  '@/utils/utils': `export const isMobile = () => globalThis.__qobsState.flags.mobile`,
  './cascade-utils': `export const isCascadeParentCleared = () => false`,
  '@/utils/componentUtils': `export const filterValueEquals = (left, right) => left === right`,
  './Flat.vue': `export default { name: 'Flat', props: ['options','activeItems','multiple'], render: () => null }`,
  './VanPopupSelect.vue': `export const __esModule = true; export default { name: 'VanPopupSelect', props: ['options','selectValue','multiple'], render: () => null }`,
  'element-plus-secondary': `import { h } from "/Users/xiaomei/Documents/projects/dataease/core/core-frontend/node_modules/vue/index.mjs"; export const ElMessage = () => { globalThis.__qobsState.effects.messages += 1 }; export const ElSelectV2 = { name: 'el-select-v2', props: ['modelValue', 'options'], emits: ['update:modelValue', 'change'], setup(props, { emit, expose }) { let root; expose({ pick(value) { emit('update:modelValue', value); emit('change', value) }, focus() { globalThis.__qobsFocusCalls += 1; globalThis.document.activeElement = root } }); return () => h('input', { ref: element => { root = element } }) } }`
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
  const rawConfig = baseConfig()
  if (options.kind === 'no-default') { rawConfig.defaultValueCheck = false; delete rawConfig.defaultValue }
  if (options.kind === 'optional-filter-absent') delete rawConfig.optionFilter
  if (options.kind === 'display-format-absent') delete rawConfig.displayFormat
  const config = reactive(rawConfig)
  const requests = []
  const cascadeItems = reactive(options.kind?.startsWith('upstream-') ? [
    { datasetId: 'ds--parent--f-upstream', selectValue: ['UP-A'], currentSelectValue: ['UP-A'] },
    { datasetId: 'ds--q1--f-name', selectValue: ['initial-map'], currentSelectValue: ['initial-map'] }
  ] : [{ datasetId: 'ds--q1--f-name', selectValue: ['initial-map'], currentSelectValue: ['initial-map'] }])
  const effects = { isConfirmSearch: 0, queryDataForId: 0, setCascadeDefault: 0, releaseSelect: 0, messages: 0, emitted: [] }
  const flags = reactive({ isConfig: false, mobile: false, allowed: true })
  const store = reactive({ dvInfo: { type: '' } })
  const unmountIds = reactive([])
  globalThis.__qobsState = { flags, store, effects, handlers: {}, unmountIds }
  globalThis.__qobsEnumValueObj = input => {
    const call = deferred()
    requests.push({ input, ...call })
    return call.promise
  }
  globalThis.document = { querySelector: () => null, activeElement: null }
  globalThis.__qobsFocusCalls = 0
  const app = renderer.createApp({ render: () => h(Select, { config, isConfig: flags.isConfig }) })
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
    .provide('unmount-select', { value: unmountIds })
    .provide('query-lifecycle-allowed', () => flags.allowed)
    .provide('is-confirm-search', () => { effects.isConfirmSearch += 1 })
    .provide('query-data-for-id', () => { effects.queryDataForId += 1 })
    .provide('set-cascade-default', () => { effects.setCascadeDefault += 1 })
    .provide('release-unmount-select', () => { effects.releaseSelect += 1 })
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
    effects, flags, store, unmountIds,
    handlers: globalThis.__qobsState.handlers,
    rootVNode: () => selectInstance.subTree,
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
  if (options.kind === 'no-default') {
    assert.equal(scenario.rendered().component.props.modelValue, undefined, 'BOOTSTRAP_HAS_NO_DEFAULT_SELECTION')
    assert.equal(Object.hasOwn(scenario.config, 'defaultValue'), false, 'NO_DEFAULT_KEY_BEFORE_PICK')
    scenario.pick('A')
    await tick()
    assert.equal(scenario.rendered().component.props.modelValue, 'A', 'REAL_PICK_A_BEFORE_REFRESH')
  }
  scenario.config.checkedFieldsMap.preload = true
  await wait(350)
  await nextTick()
  assert.equal(scenario.requests.length, 2)
  scenario.pick('C')
  await nextTick()
  if (options.kind?.startsWith('unsupported-')) return scenario
  scenario.requests[1].resolve(rows(['A', 'X']))
  await tick()
  assert.equal(scenario.requests.length, 3)
  return scenario
}

await writeFile(bundlePath, bundle.outputFiles[0].text)
const fs = await import('node:fs/promises')
const spec = JSON.parse(await fs.readFile(resolve(dirname(fileURLToPath(import.meta.url)), '../cases-r002.json'), 'utf8'))
const scenario = await preparePendingVerification()
function observedComponents(vnode, result = [], seen = new Set()) {
  if (!vnode || typeof vnode !== 'object' || seen.has(vnode)) return result
  seen.add(vnode)
  if (['el-select-v2', 'Flat', 'VanPopupSelect'].includes(vnode.component?.type?.name)) result.push(vnode)
  observedComponents(vnode.component?.subTree, result, seen)
  if (Array.isArray(vnode.children)) for (const child of vnode.children) observedComponents(child, result, seen)
  return result
}
function projection() {
  const components = observedComponents(scenario.rootVNode())
  const main = components.find(vnode => vnode.component.type.name !== 'VanPopupSelect')
  const name = main.component.type.name
  const props = main.component.props
  const mobile = components.find(vnode => vnode.component.type.name === 'VanPopupSelect')
  return {
    selector: name === 'Flat' ? 'Flat' : mobile ? 'single+VanPopupSelect' : main.key === 'multiple' ? 'multiple' : 'single',
    selectedValue: name === 'Flat' ? props.activeItems[0] : props.modelValue,
    options: props.options.filter(option => !option.disabled).map(option => option.value),
    loading: main.dirs?.[0]?.value,
    requests: scenario.requests.length,
    mapValue: [...scenario.config.mapValue],
    defaultValue: scenario.config.defaultValue,
    defaultValuePresent: Object.hasOwn(scenario.config, 'defaultValue'),
    validity: name === 'Flat' ? null : main.key?.replace('single-', ''),
    ...(mobile ? { popup: { selectedValue: mobile.component.props.selectValue, options: mobile.component.props.options.map(option => option.value), multiple: mobile.component.props.multiple } } : {})
  }
}
function snapshot() {
  return JSON.parse(JSON.stringify({ projection: projection(), config: scenario.config, cascade: scenario.cascadeItems, effects: scenario.effects, inputs: scenario.requests.map(request => request.input) }))
}
function applyUnsupported(flag) {
  if (flag === 'isConfig') scenario.flags.isConfig = true
  else if (flag === 'isMobileDataV') { scenario.flags.mobile = true; scenario.store.dvInfo.type = 'dataV' }
  else if (flag === 'isFromRemote') scenario.handlers['q1-select']()
  else if (flag === 'disabledFirstItem' || flag === 'defaultValueFirstItem') scenario.config.defaultValueFirstItem = true
  else if (flag === 'waitingForUnmount') scenario.unmountIds.push('q1')
  else if (flag === 'fieldId') scenario.config.field.id = ''
  else scenario.config[flag] = { multiple: true, displayFormat: 1, optionValueSource: 2, required: true, optionFilter: ['A'] }[flag]
}
if (options.kind?.startsWith('unsupported-')) {
  const flag = options.kind.slice('unsupported-'.length)
  const trace = spec.async_traces.find(item => item.id === 'S050-ASYNC-unsupported-' + flag)
  const effectsBefore = { ...scenario.effects }
  applyUnsupported(flag)
  await wait(350)
  await tick()
  const actual = projection()
  const expected = trace.expected.legacy_projection_after_configure
  const publicExpected = { ...expected }
  delete publicExpected.verification_requests
  delete publicExpected.confirmation_delta
  const publicActual = { ...actual }
  delete publicActual.popup
  assert.deepEqual(publicActual, publicExpected, 'F05_LEGACY_LITERAL_PROJECTION_' + flag)
  if (flag === 'isMobileDataV') assert.deepEqual(actual.popup, trace.expected.popup_projection, 'F05_MOBILE_POPUP')
  const effectDeltas = Object.fromEntries(Object.keys(trace.expected.legal_effect_deltas).map(key => [key, scenario.effects[key] - effectsBefore[key]]))
  assert.deepEqual(effectDeltas, trace.expected.legal_effect_deltas, 'F05_LEGAL_CONFIGURE_EFFECTS_' + flag)
  const beforeOldResponse = snapshot()
  scenario.requests[1].resolve(rows(['A', 'C']))
  await tick()
  assert.deepEqual(snapshot(), beforeOldResponse, 'F05_OLD_INITIAL_MUST_BE_NOOP_' + flag)
  if (flag === 'isFromRemote') {
    assert.deepEqual(scenario.requests[2].input, trace.expected.new_legacy_request_input, 'F05_REMOTE_CURRENT_REQUEST')
    scenario.requests[2].resolve(rows(['A', 'C']))
    await tick()
    const after = projection()
    assert.deepEqual({ selectedValue: after.selectedValue, options: after.options, loading: after.loading, defaultValue: after.defaultValue, mapValue: after.mapValue }, trace.expected.after_new_current_response, 'F05_REMOTE_LEGACY_SETTLEMENT')
  }
  console.log(JSON.stringify({ id: trace.id, projection: actual, effectDeltas, old_response_noop: true, result: 'PASS' }))
} else if (options.kind?.startsWith('upstream-')) {
  const outcome = options.kind.slice('upstream-'.length)
  const trace = spec.async_traces.find(item => item.id === 'S050-ASYNC-dataset-filter-change-' + outcome)
  assert.deepEqual(scenario.requests[2].input, trace.expected.old_verification_request, 'F02_OLD_FILTER_LITERAL')
  scenario.cascadeItems[0].currentSelectValue = ['UP-B']
  scenario.handlers['q1-select']()
  await wait(350)
  await tick()
  assert.equal(scenario.requests.length, 4, 'F02_NEW_CURRENT_REQUEST_COUNT')
  assert.deepEqual(scenario.requests[3].input, trace.expected.new_current_request, 'F02_NEW_FILTER_LITERAL')
  assert.notDeepEqual(scenario.requests[2].input.filter, scenario.requests[3].input.filter, 'F02_FILTER_MUST_REALLY_CHANGE')
  const beforeOldResponse = snapshot()
  if (outcome === 'success') scenario.requests[2].resolve(rows(['A', 'C']))
  else scenario.requests[2].reject(Error('network'))
  await tick()
  assert.deepEqual(snapshot(), beforeOldResponse, 'F02_OLD_VERIFICATION_MUST_BE_NOOP')
  scenario.requests[3].resolve(rows(['A', 'C']))
  await tick()
  const after = projection()
  assert.deepEqual({ selectedValue: after.selectedValue, options: after.options, loading: after.loading, defaultValue: after.defaultValue, mapValue: after.mapValue }, trace.expected.after_new_current_response, 'F02_NEW_CURRENT_LEGACY_SETTLEMENT')
  console.log(JSON.stringify({ id: trace.id, old_request: scenario.requests[2].input, new_request: scenario.requests[3].input, old_response_noop: true, after, result: 'PASS' }))
} else {
  const modelPath = resolve(frontendRoot, 'src/custom-component/filter-copy/query-single-select-observation-async.ts')
  let modelSource = await fs.readFile(modelPath, 'utf8')
  if (options.mutateModel) {
    const needle = "values.includes(state.selectedValue) ? 'valid' : 'invalid'"
    assert.equal(modelSource.split(needle).length, 2, 'MODEL_MUTATION_TARGET_DRIFT')
    modelSource = modelSource.replace(needle, "values.includes(state.selectedValue) ? 'invalid' : 'valid'")
  }
  const modelBundle = await build({ stdin: { contents: modelSource, loader: 'ts', resolveDir: dirname(modelPath) }, bundle: true, write: false, format: 'esm', platform: 'node' })
  const model = await import('data:text/javascript;base64,' + Buffer.from(modelBundle.outputFiles[0].text).toString('base64'))
  const frozen = spec.async_fixture
  const pool = JSON.parse(JSON.stringify(frozen.model_reference_pool))
  function hydrate(value) {
    if (Array.isArray(value)) return value.map(hydrate)
    if (value && typeof value === 'object') {
      if (Object.keys(value).length === 1 && value.ref) return pool[value.ref]
      return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, hydrate(item)]))
    }
    return value
  }
  const state = hydrate(frozen.model_state_at_initial_response)
  if (options.kind === 'no-default') state.design = { datasetId: 'd1' }
  const captured = hydrate(frozen.model_captured_initial)
  const verification = { ...state.identity, requestId: 3, runtimeGeneration: 2, selectedValue: 'C' }
  const initial = model.handleInitialEnumResponse({ state, captured, response: { values: ['A', 'X'], error: null } })
  assert.deepEqual(initial.verificationRequest, verification, 'INDEPENDENT_CAPTURED_IDENTITY_ORACLE')
  const beforeConfig = JSON.stringify(scenario.config)
  scenario.requests[2].resolve(rows(['A', 'C', 'X']))
  await tick()
  const final = model.handleVerificationEnumResponse({ state: initial.state, captured: verification, response: { values: ['A', 'C', 'X'], error: null } })
  const expected = { selectedValue: 'C', validity: 'valid', options: ['A', 'C', 'X'], loading: false, defaultValuePresent: options.kind !== 'no-default', ...(options.kind === 'no-default' ? {} : { defaultValue: 'A' }) }
  const modelActual = { selectedValue: final.state.selectedValue, validity: final.state.validity, options: final.state.options, loading: final.state.loading, defaultValuePresent: Object.hasOwn(final.state.design, 'defaultValue'), ...(Object.hasOwn(final.state.design, 'defaultValue') ? { defaultValue: final.state.design.defaultValue } : {}) }
  const projected = projection()
  const componentActual = { selectedValue: projected.selectedValue, validity: projected.validity, options: projected.options, loading: projected.loading, defaultValuePresent: projected.defaultValuePresent, ...(projected.defaultValuePresent ? { defaultValue: projected.defaultValue } : {}) }
  assert.deepEqual(modelActual, expected, 'MODEL_LITERAL_ORACLE')
  assert.deepEqual(componentActual, expected, 'SFC_LITERAL_ORACLE')
  assert.deepEqual(componentActual, modelActual, 'REAL_SFC_MODEL_DIFFERENCE')
  assert.equal(JSON.stringify(scenario.config), beforeConfig, 'RESPONSE_RUNTIME_OR_DESIGN_WRITE')
  assert.equal(scenario.requests.length, 3, 'EXTRA_VERIFICATION_REQUEST')
  console.log(JSON.stringify({ id: ['no-default','optional-filter-absent','display-format-absent'].includes(options.kind) ? 'S050-ASYNC-supported-' + options.kind : 'S050-ASYNC-contains', model: modelActual, component: componentActual, result: 'PASS' }))
}
scenario.unmount()
} catch (error) { primary = error } finally { await scope.close(primary) }
return scope.report
}
if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) await harnessCLI(() => runHarness({ kind: process.argv.find(arg => arg.startsWith('--kind='))?.slice(7) || 'healthy', mutateModel: process.argv.includes('--mutate-model'), mutateComponent: process.argv.includes('--mutate-component') }))
