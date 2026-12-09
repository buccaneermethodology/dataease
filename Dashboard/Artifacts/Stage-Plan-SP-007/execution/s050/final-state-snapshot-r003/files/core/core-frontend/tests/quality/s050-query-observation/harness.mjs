import { realpathSync, existsSync } from 'node:fs'
import assert from 'node:assert/strict'
import { writeFile, symlink } from 'node:fs/promises'
import { createHarnessScope, harnessCLI } from '../harness-scope.mjs'
import { dirname, resolve, extname } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { build } from 'esbuild'
import { parse, compileScript } from '@vue/compiler-sfc'
import { createRenderer, h, nextTick, reactive } from 'vue'

export async function runHarness(options = {}) {
  const frontendRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../../..')
  const scope = await createHarnessScope(
    dirname(fileURLToPath(import.meta.url)),
    'observation',
    ['document', '__qobsEnumValueObj', '__qobsFocusCalls', '__qobsState'],
    options
  )
  let primary
  let result
  try {
    const trace = options.trace
    const spec = options.spec
    await symlink(resolve(frontendRoot, 'node_modules'), resolve(scope.temp, 'node_modules'), 'dir')
    const selectPath = resolve(frontendRoot, 'src/custom-component/v-query/Select.vue')
    let selectSource = await import('node:fs/promises').then(fs => fs.readFile(selectPath, 'utf8'))
    if (options.mutateIdentity) {
      const anchor = 'const observationRequestIsCurrent = (request: ObservationRequest) =>'
      const start = selectSource.indexOf(anchor)
      const end = selectSource.indexOf('\nconst invalidateObservation', start)
      assert.ok(start > 0 && end > start, 'IDENTITY_MUTATION_TARGET_DRIFT')
      selectSource = selectSource.slice(0, start) + anchor + ' true\n' + selectSource.slice(end)
    }
    if (options.mutateComponent) {
      const needle = "found ? 'valid' : 'invalid'"
      assert.equal(selectSource.split(needle).length, 2, 'MUTATION_TARGET_DRIFT')
      selectSource = selectSource.replace(needle, "found ? 'invalid' : 'valid'")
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
      './Flat.vue': `export default { name: 'Flat', props: ['options','activeItems','multiple'], render: () => null }`,
      './VanPopupSelect.vue': `export const __esModule = true; export default { name: 'VanPopupSelect', props: ['options','selectValue','multiple'], render: () => null }`,
      'element-plus-secondary': `import { h } from 'vue'; export const ElMessage = () => { globalThis.__qobsState.effects.messages += 1 }; export const ElSelectV2 = { name: 'el-select-v2', props: ['modelValue', 'options'], emits: ['update:modelValue', 'change'], setup(props, { emit, expose }) { let root; expose({ pick(value) { emit('update:modelValue', value); emit('change', value) }, focus() { globalThis.__qobsFocusCalls += 1; globalThis.document.activeElement = root } }); return () => h('input', { ref: element => { root = element } }) } }`
    }

    const bundle = await build({
      stdin: {
        contents:
          compiled.content + (options.unknownImport ? '\nimport "test:undeclared.vue"' : ''),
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
              if (args.path.endsWith('/node_modules/vue/index.mjs'))
                return { path: args.path, external: true }
              if (args.path === 'vue' || args.path === 'lodash-es') return
              if (!Object.hasOwn(mockModules, args.path)) {
                const candidate = args.path.startsWith('@/')
                  ? resolve(frontendRoot, 'src', args.path.slice(2))
                  : args.path.startsWith('.')
                  ? resolve(args.resolveDir, args.path)
                  : null
                if (candidate && candidate.startsWith(resolve(frontendRoot, 'src') + '/')) {
                  const source = [candidate, candidate + '.ts'].find(
                    file => existsSync(file) && extname(file) === '.ts'
                  )
                  if (source) return { path: source }
                }
                throw Error(`UNKNOWN_MOCK_IMPORT: ${args.path}`)
              }
              return { path: args.path, namespace: 'qobs-mock' }
            })
            builder.onLoad({ filter: /.*/, namespace: 'qobs-mock' }, args => ({
              contents: mockModules[args.path],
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
    const baseConfig = () => structuredClone(spec.async_fixture.component_config)

    async function mountSelect() {
      const { default: Select } = await import(
        pathToFileURL(options.failAt === 'import' ? bundlePath + '.missing' : bundlePath).href +
          `?run=${Math.random()}`
      )
      const rawConfig = baseConfig()
      for (const [key, value] of Object.entries(trace.given.configuration_overrides || {})) {
        if (value && value.absent) delete rawConfig[key]
        else rawConfig[key] = value
      }
      const holder = reactive({ config: rawConfig })
      const config = holder.config
      const requests = []
      const cascadeItems = reactive(
        structuredClone(
          trace.given.cascade_override?.[0] ||
            spec.async_fixture.component_injections['cascade-list'][0]
        )
      )
      const effects = {
        isConfirmSearch: 0,
        queryDataForId: 0,
        setCascadeDefault: 0,
        releaseSelect: 0,
        messages: 0,
        emitted: []
      }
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
      const app = renderer.createApp({
        render: () => h(Select, { config: holder.config, isConfig: flags.isConfig })
      })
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
            blur() {
              globalThis.document.activeElement = null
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
        .provide('is-confirm-search', () => {
          effects.isConfirmSearch += 1
        })
        .provide('query-data-for-id', () => {
          effects.queryDataForId += 1
        })
        .provide('set-cascade-default', () => {
          effects.setCascadeDefault += 1
        })
        .provide('release-unmount-select', () => {
          effects.releaseSelect += 1
        })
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
        get config() {
          return holder.config
        },
        originalConfig: config,
        replaceConfig() {
          holder.config = structuredClone(rawConfig)
        },
        requests,
        cascadeItems,
        effects,
        flags,
        store,
        unmountIds,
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

    await writeFile(bundlePath, bundle.outputFiles[0].text)
    const scenario = await mountSelect()
    let unmounted = false
    function observedComponents(vnode, result = [], seen = new Set()) {
      if (!vnode || typeof vnode !== 'object' || seen.has(vnode)) return result
      seen.add(vnode)
      if (['el-select-v2', 'Flat', 'VanPopupSelect'].includes(vnode.component?.type?.name))
        result.push(vnode)
      observedComponents(vnode.component?.subTree, result, seen)
      if (Array.isArray(vnode.children))
        for (const child of vnode.children) observedComponents(child, result, seen)
      return result
    }
    function projection() {
      const components = observedComponents(scenario.rootVNode())
      const main = components.find(vnode => vnode.component.type.name !== 'VanPopupSelect')
      const name = main.component.type.name
      const props = main.component.props
      const mobile = components.find(vnode => vnode.component.type.name === 'VanPopupSelect')
      return {
        selector:
          name === 'Flat'
            ? 'Flat'
            : mobile
            ? 'single+VanPopupSelect'
            : main.key === 'multiple'
            ? 'multiple'
            : 'single',
        selectedValue: name === 'Flat' ? props.activeItems[0] : props.modelValue,
        options: props.options.filter(option => !option.disabled).map(option => option.value),
        loading: main.dirs?.[0]?.value,
        requests: scenario.requests.length,
        mapValue: [...scenario.config.mapValue],
        defaultValue: scenario.config.defaultValue,
        defaultValuePresent: Object.hasOwn(scenario.config, 'defaultValue'),
        validity: name === 'Flat' ? null : main.key?.replace('single-', ''),
        ...(mobile
          ? {
              popup: {
                selectedValue: mobile.component.props.selectValue,
                options: mobile.component.props.options.map(option => option.value),
                multiple: mobile.component.props.multiple
              }
            }
          : {})
      }
    }
    function snapshot() {
      return JSON.parse(
        JSON.stringify({
          projection: unmounted ? null : projection(),
          originalConfig: scenario.originalConfig,
          config: scenario.config,
          cascade: scenario.cascadeItems,
          effects: scenario.effects,
          inputs: scenario.requests.map(request => request.input)
        })
      )
    }
    function applyUnsupported(flag) {
      if (flag === 'isConfig') scenario.flags.isConfig = true
      else if (flag === 'isMobileDataV') {
        scenario.flags.mobile = true
        scenario.store.dvInfo.type = 'dataV'
      } else if (flag === 'isFromRemote') scenario.handlers['q1-select']()
      else if (flag === 'disabledFirstItem' || flag === 'defaultValueFirstItem')
        scenario.config.defaultValueFirstItem = true
      else if (flag === 'waitingForUnmount') scenario.unmountIds.push('q1')
      else if (flag === 'fieldId') scenario.config.field.id = ''
      else
        scenario.config[flag] = {
          multiple: true,
          displayFormat: 1,
          optionValueSource: 2,
          required: true,
          optionFilter: ['A']
        }[flag]
    }

    let modelState
    let modelCaptured
    let model
    const pool = structuredClone(spec.async_fixture.model_reference_pool)
    function hydrate(value) {
      if (Array.isArray(value)) return value.map(hydrate)
      if (value && typeof value === 'object') {
        if (Object.keys(value).length === 1 && value.ref) return pool[value.ref]
        return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, hydrate(item)]))
      }
      return value
    }
    if (trace.domain === 'intersection') {
      const fs = await import('node:fs/promises')
      const modelPath = resolve(
        frontendRoot,
        'src/custom-component/filter-copy/query-single-select-observation-async.ts'
      )
      let source = await fs.readFile(modelPath, 'utf8')
      if (options.mutateModel) {
        const target = "values.includes(state.selectedValue) ? 'valid' : 'invalid'"
        assert.equal(source.split(target).length, 2, 'MODEL_MUTATION_TARGET_DRIFT')
        source = source.replace(
          target,
          "values.includes(state.selectedValue) ? 'invalid' : 'valid'"
        )
      }
      const bundled = await build({
        stdin: { contents: source, loader: 'ts', resolveDir: dirname(modelPath) },
        bundle: true,
        write: false,
        format: 'esm',
        platform: 'node'
      })
      model = await import(
        'data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64')
      )
      modelState = hydrate(spec.async_fixture.model_state_at_initial_response)
      if (trace.given.model_design_override)
        modelState.design = structuredClone(trace.given.model_design_override)
      modelCaptured = hydrate(spec.async_fixture.model_captured_initial)
    }
    const requests = {}
    let verificationCount = 0
    let staleBefore
    let lateNoop = false
    let lastModel
    let lastResponse
    for (const event of trace.events) {
      if (event.event === 'bootstrap-enum') {
        assert.equal(scenario.requests.length, 1, 'BOOTSTRAP_REQUEST_COUNT')
        scenario.requests[0].resolve(rows(event.values))
        await tick()
        if (trace.expected.bootstrap_selected_value?.absent) {
          assert.equal(projection().selectedValue, undefined, 'BOOTSTRAP_HAS_NO_DEFAULT_SELECTION')
          assert.equal(
            Object.hasOwn(scenario.config, 'defaultValue'),
            false,
            'BOOTSTRAP_DEFAULT_KEY_ABSENT'
          )
        }
      } else if (event.event === 'refresh' || event.event === 'repeat-refresh') {
        scenario.config.checkedFieldsMap[event.event === 'refresh' ? 'preload' : 'repeated'] = true
        await wait(350)
        await tick()
        if (event.event === 'refresh') {
          assert.equal(scenario.requests.length, 2)
          requests.r1 = scenario.requests[1]
        } else {
          assert.equal(scenario.requests.length, 4)
          staleBefore = snapshot()
        }
      } else if (event.event === 'pick') {
        scenario.pick(event.value)
        await tick()
        assert.equal(projection().selectedValue, event.value, 'REAL_PICK_VALUE')
      } else if (['resolve', 'reject'].includes(event.event)) {
        const call = requests[event.request]
        assert.ok(call, 'EVENT_REQUEST_NOT_CREATED_' + event.request)
        const before = snapshot()
        const configBefore = JSON.stringify(scenario.config)
        const effectsBefore = JSON.stringify(scenario.effects)
        if (trace.expected.old_verification_request && event.request === 'verification')
          assert.deepEqual(call.input, trace.expected.old_verification_request)
        if (event.event === 'resolve') call.resolve(rows(event.values))
        else call.reject(Error('network'))
        await tick()
        if (staleBefore) {
          assert.deepEqual(snapshot(), staleBefore, 'STALE_RESPONSE_NOOP')
          lateNoop = true
        } else {
          assert.equal(
            JSON.stringify(scenario.config),
            configBefore,
            'RESPONSE_RUNTIME_OR_DESIGN_WRITE'
          )
          assert.equal(JSON.stringify(scenario.effects), effectsBefore, 'RESPONSE_CALLBACK_WRITE')
        }
        if (
          event.request === 'r1' &&
          scenario.requests.length === 3 &&
          trace.domain === 'intersection'
        ) {
          requests.verification = scenario.requests[2]
          verificationCount++
        } else if (
          event.request === 'r1' &&
          scenario.requests.length === 3 &&
          !trace.id.includes('unsupported-')
        ) {
          requests.verification = scenario.requests[2]
          verificationCount++
        }
        if (model) {
          const response = {
            values: event.event === 'resolve' ? [...event.values] : null,
            error: event.event === 'reject' ? 'network' : null
          }
          if (event.request === 'r1') {
            lastModel = model.handleInitialEnumResponse({
              state: modelState,
              captured: modelCaptured,
              response
            })
            if (lastModel.verificationRequest) {
              const independent = {
                ...hydrate(spec.async_fixture.model_state_at_initial_response).identity,
                requestId: 3,
                runtimeGeneration: 2,
                selectedValue: 'C'
              }
              assert.deepEqual(
                lastModel.verificationRequest,
                independent,
                'INDEPENDENT_CAPTURED_IDENTITY_ORACLE'
              )
              modelCaptured = independent
            }
          } else
            lastModel = model.handleVerificationEnumResponse({
              state: modelState,
              captured: modelCaptured,
              response
            })
          modelState = lastModel.state
          lastResponse = response
        }
      } else if (event.event === 'deliver-duplicate-transition') {
        const before = snapshot()
        requests.verification.resolve(
          rows(
            trace.events.findLast(
              item => item.request === 'verification' && item.event === 'resolve'
            ).values
          )
        )
        await tick()
        assert.deepEqual(snapshot(), before, 'DUPLICATE_SFC_NOOP')
        const duplicate = model.handleVerificationEnumResponse({
          state: modelState,
          captured: modelCaptured,
          response: lastResponse
        })
        assert.equal(duplicate.applied, false)
        assert.equal(duplicate.state, modelState)
      } else if (event.event === 'configure') {
        const effectsBefore = { ...scenario.effects }
        applyUnsupported(event.field)
        await wait(350)
        await tick()
        const actual = projection()
        const expected = { ...trace.expected.legacy_projection_after_configure }
        delete expected.verification_requests
        delete expected.confirmation_delta
        const actualMain = { ...actual }
        delete actualMain.popup
        assert.deepEqual(actualMain, expected, 'LEGACY_LITERAL_PROJECTION')
        if (trace.expected.popup_projection)
          assert.deepEqual(actual.popup, trace.expected.popup_projection)
        const delta = Object.fromEntries(
          Object.keys(trace.expected.legal_effect_deltas).map(key => [
            key,
            scenario.effects[key] - effectsBefore[key]
          ])
        )
        assert.deepEqual(delta, trace.expected.legal_effect_deltas)
        staleBefore = snapshot()
      } else if (event.event === 'dropdown-close') {
        assert.equal(typeof scenario.handlers.componentClick, 'function')
        scenario.handlers.componentClick()
        await tick()
      } else {
        switch (event.event) {
          case 'clear':
            scenario.pick(undefined)
            break
          case 'owner-close':
          case 'lifecycle-denied':
            scenario.flags.allowed = false
            break
          case 'unmount':
            scenario.unmount()
            unmounted = true
            break
          case 'config-replace':
            scenario.replaceConfig()
            break
          case 'condition-id-change':
            scenario.config.id = 'q2'
            break
          case 'field-change':
            scenario.config.field.id = 'f-name-next'
            break
          case 'display-change':
            scenario.config.displayId = 'f-label-next'
            break
          case 'sort-change':
            scenario.config.sort = 'desc'
            break
          case 'dataset-filter-change':
            scenario.cascadeItems[0].currentSelectValue = ['UP-B']
            scenario.handlers['q1-select']()
            break
          case 'runtime-change-during-verification':
            scenario.pick('D')
            break
          default:
            throw Error('UNKNOWN_EVENT_' + event.event)
        }
        await wait(350)
        await tick()
        if (event.event === 'clear')
          assert.deepEqual(
            {
              value: projection().selectedValue,
              map: scenario.config.mapValue,
              loading: projection().loading
            },
            { value: undefined, map: [], loading: false }
          )
        if (event.event === 'runtime-change-during-verification')
          assert.equal(projection().selectedValue, 'D')
        if (trace.expected.new_current_request) {
          assert.equal(scenario.requests.length, trace.expected.request_count_after_change)
          assert.deepEqual(scenario.requests.at(-1).input, trace.expected.new_current_request)
        }
        staleBefore = snapshot()
      }
    }
    if (trace.expected.after_new_current_response) {
      const call = scenario.requests.at(-1)
      if (trace.expected.new_legacy_request_input)
        assert.deepEqual(call.input, trace.expected.new_legacy_request_input)
      call.resolve(rows(['A', 'C']))
      await tick()
      const after = projection()
      assert.deepEqual(
        {
          selectedValue: after.selectedValue,
          options: after.options,
          loading: after.loading,
          defaultValue: after.defaultValue,
          mapValue: after.mapValue
        },
        trace.expected.after_new_current_response
      )
    }
    if ('selectValue' in trace.expected) {
      const fields = {
        selectValue: 'selectedValue',
        validity: 'validity',
        options: 'options',
        loading: 'loading'
      }
      const expected = Object.fromEntries(
        Object.entries(fields)
          .filter(([key]) => key in trace.expected)
          .map(([key]) => [
            key,
            options.mutateExpected && key === 'validity' ? 'invalid-witness' : trace.expected[key]
          ])
      )
      const actual = projection()
      const projected = Object.fromEntries(
        Object.entries(fields)
          .filter(([key]) => key in expected)
          .map(([key, source]) => [key, actual[source]])
      )
      if (model) {
        const modelActual = Object.fromEntries(
          Object.keys(expected).map(key => [
            key,
            key === 'selectValue' ? modelState.selectedValue : modelState[key]
          ])
        )
        assert.deepEqual(modelActual, expected, 'MODEL_LITERAL_ORACLE')
        assert.deepEqual(projected, modelActual, 'REAL_SFC_MODEL_DIFFERENCE')
        assert.equal(modelState.effects.queryRefreshes, 0)
        assert.equal(modelState.effects.runtimeWrites, 0)
        if ('designDefaultPresent' in trace.expected)
          assert.equal(
            Object.hasOwn(modelState.design, 'defaultValue'),
            trace.expected.designDefaultPresent
          )
      }
      assert.deepEqual(projected, expected, 'SFC_LITERAL_ORACLE')
    }
    if ('verification_requests' in trace.expected)
      assert.equal(verificationCount, trace.expected.verification_requests, 'VERIFICATION_COUNT')
    if (trace.expected.stale_application === false)
      assert.equal(lateNoop, true, 'STALE_RELATION_NOT_EVALUATED')
    if ('designDefault' in trace.expected)
      assert.equal(scenario.config.defaultValue, trace.expected.designDefault)
    if ('designDefaultPresent' in trace.expected)
      assert.equal(
        Object.hasOwn(scenario.config, 'defaultValue'),
        trace.expected.designDefaultPresent
      )
    result = {
      id: trace.id,
      domain: trace.domain,
      projection: unmounted ? null : projection(),
      requests: scenario.requests.map(item => item.input),
      verificationCount,
      lateNoop,
      model: modelState
        ? {
            selectedValue: modelState.selectedValue,
            validity: modelState.validity,
            options: modelState.options,
            loading: modelState.loading
          }
        : null
    }
    scenario.unmount()
  } catch (error) {
    primary = error
  } finally {
    await scope.close(primary)
  }
  return { ...result, cleanup: scope.report }
}
