from pathlib import Path
base=Path('Dashboard/Artifacts/Stage-Plan-SP-007/execution/s050');out=Path('core/core-frontend/tests/quality/s050-query-observation');out.mkdir(parents=True,exist_ok=True)
s=(base/'design-output-r002/probe-sfc.mjs').read_text();s=s[:s.index('async function preparePendingVerification()')]
s=s.replace('import { realpathSync }', 'import { realpathSync, existsSync }')
s=s.replace('import { dirname, resolve }', 'import { dirname, resolve, extname }')
s=s.replace('from "/Users/xiaomei/Documents/projects/dataease/core/core-frontend/tests/quality/harness-scope.mjs"',"from '../harness-scope.mjs'")
s=s.replace('from "/Users/xiaomei/Documents/projects/dataease/core/core-frontend/node_modules/esbuild/lib/main.js"',"from 'esbuild'")
s=s.replace('from "/Users/xiaomei/Documents/projects/dataease/core/core-frontend/node_modules/@vue/compiler-sfc/dist/compiler-sfc.cjs.js"',"from '@vue/compiler-sfc'")
s=s.replace('from "/Users/xiaomei/Documents/projects/dataease/core/core-frontend/node_modules/vue/index.mjs"',"from 'vue'")
s=s.replace('// Preserve the existing witness body in place; avoid reformatting every original assertion.\n// prettier-ignore\n','')
s=s.replace('const frontendRoot = "/Users/xiaomei/Documents/projects/dataease/core/core-frontend"',"const frontendRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../../..')")
s=s.replace('const scope = await createHarnessScope("/Users/xiaomei/Documents/projects/dataease/Dashboard/Artifacts/Stage-Plan-SP-007/execution/s050/design-output-r002",',"const scope = await createHarnessScope(dirname(fileURLToPath(import.meta.url)),")
s=s.replace('await symlink("/Users/xiaomei/Documents/projects/dataease/core/core-frontend/node_modules",',"await symlink(resolve(frontendRoot, 'node_modules'),")
s=s.replace('const frontendRoot = resolve(dirname(fileURLToPath(import.meta.url)), \'../../..\')\nconst selectPath', 'const selectPath')
s=s.replace('let primary\ntry {',"let primary\nlet result\ntry {\nconst trace = options.trace\nconst spec = options.spec")
s=s.replace('if (options.mutateComponent) {',"if (options.mutateIdentity) {\n  const anchor = 'const observationRequestIsCurrent = (request: ObservationRequest) =>'\n  const start = selectSource.indexOf(anchor)\n  const end = selectSource.indexOf('\\nconst invalidateObservation', start)\n  assert.ok(start > 0 && end > start, 'IDENTITY_MUTATION_TARGET_DRIFT')\n  selectSource = selectSource.slice(0, start) + anchor + ' true\\n' + selectSource.slice(end)\n}\nif (options.mutateComponent) {")
s=s.replace("  './cascade-utils': `export const isCascadeParentCleared = () => false`,\n",'')
s=s.replace("  '@/utils/componentUtils': `export const filterValueEquals = (left, right) => left === right`,\n",'')
s=s.replace('import { h } from "/Users/xiaomei/Documents/projects/dataease/core/core-frontend/node_modules/vue/index.mjs";', "import { h } from 'vue';")
s=s.replace("if (!Object.hasOwn(mockModules, args.path)) throw Error(`UNKNOWN_MOCK_IMPORT: ${args.path}`)","""if (!Object.hasOwn(mockModules, args.path)) {
            const candidate = args.path.startsWith('@/') ? resolve(frontendRoot, 'src', args.path.slice(2)) : args.path.startsWith('.') ? resolve(args.resolveDir, args.path) : null
            if (candidate && candidate.startsWith(resolve(frontendRoot, 'src') + '/')) {
              const source = [candidate, candidate + '.ts'].find(file => existsSync(file) && extname(file) === '.ts')
              if (source) return { path: source }
            }
            throw Error(`UNKNOWN_MOCK_IMPORT: ${args.path}`)
          }""")
s=s.replace("const baseConfig = () => ({", "const baseConfig = () => ({")
a=s.index('const baseConfig =');b=s.index('\nasync function mountSelect',a);s=s[:a]+"const baseConfig = () => structuredClone(spec.async_fixture.component_config)\n"+s[b:]
a=s.index("  if (options.kind === 'no-default')");b=s.index('  const requests =',a)
s=s[:a]+"""  for (const [key, value] of Object.entries(trace.given.configuration_overrides || {})) {
    if (value && value.absent) delete rawConfig[key]
    else rawConfig[key] = value
  }
  const holder = reactive({ config: rawConfig })
  const config = holder.config
"""+s[b:]
a=s.index('  const cascadeItems =');b=s.index('\n  const effects',a)
s=s[:a]+"  const cascadeItems = reactive(structuredClone(trace.given.cascade_override?.[0] || spec.async_fixture.component_injections['cascade-list'][0]))"+s[b:]
s=s.replace('h(Select, { config, isConfig:', 'h(Select, { config: holder.config, isConfig:')
s=s.replace('    config,\n    requests,','    get config() { return holder.config },\n    originalConfig: config,\n    replaceConfig() { holder.config = structuredClone(rawConfig) },\n    requests,')
s=s.replace('        focus() {','        blur() { globalThis.document.activeElement = null },\n        focus() {')
projection=(base/'design-output-r002/probe-sfc.mjs').read_text();projection=projection[projection.index('function observedComponents'):projection.index("if (options.kind?.startsWith('unsupported-')) {",projection.index('function observedComponents'))]
s+='\nawait writeFile(bundlePath, bundle.outputFiles[0].text)\nconst scenario = await mountSelect()\nlet unmounted = false\n'+projection
s=s.replace("projection: projection(), config: scenario.config", "projection: unmounted ? null : projection(), originalConfig: scenario.originalConfig, config: scenario.config")
s+='''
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
  const modelPath = resolve(frontendRoot, 'src/custom-component/filter-copy/query-single-select-observation-async.ts')
  let source = await fs.readFile(modelPath, 'utf8')
  if (options.mutateModel) {
    const target = "values.includes(state.selectedValue) ? 'valid' : 'invalid'"
    assert.equal(source.split(target).length, 2, 'MODEL_MUTATION_TARGET_DRIFT')
    source = source.replace(target, "values.includes(state.selectedValue) ? 'invalid' : 'valid'")
  }
  const bundled = await build({ stdin: { contents: source, loader: 'ts', resolveDir: dirname(modelPath) }, bundle: true, write: false, format: 'esm', platform: 'node' })
  model = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'))
  modelState = hydrate(spec.async_fixture.model_state_at_initial_response)
  if (trace.given.model_design_override) modelState.design = structuredClone(trace.given.model_design_override)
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
      assert.equal(Object.hasOwn(scenario.config, 'defaultValue'), false, 'BOOTSTRAP_DEFAULT_KEY_ABSENT')
    }
  } else if (event.event === 'refresh' || event.event === 'repeat-refresh') {
    scenario.config.checkedFieldsMap[event.event === 'refresh' ? 'preload' : 'repeated'] = true
    await wait(350); await tick()
    if (event.event === 'refresh') { assert.equal(scenario.requests.length, 2); requests.r1 = scenario.requests[1] }
    else { assert.equal(scenario.requests.length, 4); staleBefore = snapshot() }
  } else if (event.event === 'pick') {
    scenario.pick(event.value); await tick()
    assert.equal(projection().selectedValue, event.value, 'REAL_PICK_VALUE')
  } else if (['resolve', 'reject'].includes(event.event)) {
    const call = requests[event.request]
    assert.ok(call, 'EVENT_REQUEST_NOT_CREATED_' + event.request)
    const before = snapshot()
    const configBefore = JSON.stringify(scenario.config)
    const effectsBefore = JSON.stringify(scenario.effects)
    if (trace.expected.old_verification_request && event.request === 'verification') assert.deepEqual(call.input, trace.expected.old_verification_request)
    if (event.event === 'resolve') call.resolve(rows(event.values))
    else call.reject(Error('network'))
    await tick()
    if (staleBefore) {
      assert.deepEqual(snapshot(), staleBefore, 'STALE_RESPONSE_NOOP')
      lateNoop = true
    } else {
      assert.equal(JSON.stringify(scenario.config), configBefore, 'RESPONSE_RUNTIME_OR_DESIGN_WRITE')
      assert.equal(JSON.stringify(scenario.effects), effectsBefore, 'RESPONSE_CALLBACK_WRITE')
    }
    if (event.request === 'r1' && scenario.requests.length === 3 && trace.domain === 'intersection') {
      requests.verification = scenario.requests[2]; verificationCount++
    } else if (event.request === 'r1' && scenario.requests.length === 3 && !trace.id.includes('unsupported-')) {
      requests.verification = scenario.requests[2]; verificationCount++
    }
    if (model) {
      const response = { values: event.event === 'resolve' ? [...event.values] : null, error: event.event === 'reject' ? 'network' : null }
      if (event.request === 'r1') {
        lastModel = model.handleInitialEnumResponse({ state: modelState, captured: modelCaptured, response })
        if (lastModel.verificationRequest) {
          const independent = { ...hydrate(spec.async_fixture.model_state_at_initial_response).identity, requestId: 3, runtimeGeneration: 2, selectedValue: 'C' }
          assert.deepEqual(lastModel.verificationRequest, independent, 'INDEPENDENT_CAPTURED_IDENTITY_ORACLE')
          modelCaptured = independent
        }
      } else lastModel = model.handleVerificationEnumResponse({ state: modelState, captured: modelCaptured, response })
      modelState = lastModel.state
      lastResponse = response
    }
  } else if (event.event === 'deliver-duplicate-transition') {
    const before = snapshot()
    requests.verification.resolve(rows(trace.events.findLast(item => item.request === 'verification' && item.event === 'resolve').values))
    await tick(); assert.deepEqual(snapshot(), before, 'DUPLICATE_SFC_NOOP')
    const duplicate = model.handleVerificationEnumResponse({ state: modelState, captured: modelCaptured, response: lastResponse })
    assert.equal(duplicate.applied, false); assert.equal(duplicate.state, modelState)
  } else if (event.event === 'configure') {
    const effectsBefore = { ...scenario.effects }
    applyUnsupported(event.field); await wait(350); await tick()
    const actual = projection()
    const expected = { ...trace.expected.legacy_projection_after_configure }
    delete expected.verification_requests; delete expected.confirmation_delta
    const actualMain = { ...actual }; delete actualMain.popup
    assert.deepEqual(actualMain, expected, 'LEGACY_LITERAL_PROJECTION')
    if (trace.expected.popup_projection) assert.deepEqual(actual.popup, trace.expected.popup_projection)
    const delta = Object.fromEntries(Object.keys(trace.expected.legal_effect_deltas).map(key => [key, scenario.effects[key] - effectsBefore[key]]))
    assert.deepEqual(delta, trace.expected.legal_effect_deltas)
    staleBefore = snapshot()
  } else if (event.event === 'dropdown-close') {
    assert.equal(typeof scenario.handlers.componentClick, 'function'); scenario.handlers.componentClick(); await tick()
  } else {
    switch (event.event) {
      case 'clear': scenario.pick(undefined); break
      case 'owner-close': case 'lifecycle-denied': scenario.flags.allowed = false; break
      case 'unmount': scenario.unmount(); unmounted = true; break
      case 'config-replace': scenario.replaceConfig(); break
      case 'condition-id-change': scenario.config.id = 'q2'; break
      case 'field-change': scenario.config.field.id = 'f-name-next'; break
      case 'display-change': scenario.config.displayId = 'f-label-next'; break
      case 'sort-change': scenario.config.sort = 'desc'; break
      case 'dataset-filter-change': scenario.cascadeItems[0].currentSelectValue = ['UP-B']; scenario.handlers['q1-select'](); break
      case 'runtime-change-during-verification': scenario.pick('D'); break
      default: throw Error('UNKNOWN_EVENT_' + event.event)
    }
    await wait(350); await tick()
    if (event.event === 'clear') assert.deepEqual({ value: projection().selectedValue, map: scenario.config.mapValue, loading: projection().loading }, { value: undefined, map: [], loading: false })
    if (event.event === 'runtime-change-during-verification') assert.equal(projection().selectedValue, 'D')
    if (trace.expected.new_current_request) { assert.equal(scenario.requests.length, trace.expected.request_count_after_change); assert.deepEqual(scenario.requests.at(-1).input, trace.expected.new_current_request) }
    staleBefore = snapshot()
  }
}
if (trace.expected.after_new_current_response) {
  const call = scenario.requests.at(-1)
  if (trace.expected.new_legacy_request_input) assert.deepEqual(call.input, trace.expected.new_legacy_request_input)
  call.resolve(rows(['A', 'C'])); await tick()
  const after = projection()
  assert.deepEqual({ selectedValue: after.selectedValue, options: after.options, loading: after.loading, defaultValue: after.defaultValue, mapValue: after.mapValue }, trace.expected.after_new_current_response)
}
if ('selectValue' in trace.expected) {
  const fields = { selectValue: 'selectedValue', validity: 'validity', options: 'options', loading: 'loading' }
  const expected = Object.fromEntries(Object.entries(fields).filter(([key]) => key in trace.expected).map(([key]) => [key, options.mutateExpected && key === 'validity' ? 'invalid-witness' : trace.expected[key]]))
  const actual = projection()
  const projected = Object.fromEntries(Object.entries(fields).filter(([key]) => key in expected).map(([key, source]) => [key, actual[source]]))
  if (model) {
    const modelActual = Object.fromEntries(Object.keys(expected).map(key => [key, key === 'selectValue' ? modelState.selectedValue : modelState[key]]))
    assert.deepEqual(modelActual, expected, 'MODEL_LITERAL_ORACLE')
    assert.deepEqual(projected, modelActual, 'REAL_SFC_MODEL_DIFFERENCE')
    assert.equal(modelState.effects.queryRefreshes, 0); assert.equal(modelState.effects.runtimeWrites, 0)
    if ('designDefaultPresent' in trace.expected) assert.equal(Object.hasOwn(modelState.design, 'defaultValue'), trace.expected.designDefaultPresent)
  }
  assert.deepEqual(projected, expected, 'SFC_LITERAL_ORACLE')
}
if ('verification_requests' in trace.expected) assert.equal(verificationCount, trace.expected.verification_requests, 'VERIFICATION_COUNT')
if (trace.expected.stale_application === false) assert.equal(lateNoop, true, 'STALE_RELATION_NOT_EVALUATED')
if ('designDefault' in trace.expected) assert.equal(scenario.config.defaultValue, trace.expected.designDefault)
if ('designDefaultPresent' in trace.expected) assert.equal(Object.hasOwn(scenario.config, 'defaultValue'), trace.expected.designDefaultPresent)
result = { id: trace.id, domain: trace.domain, projection: unmounted ? null : projection(), requests: scenario.requests.map(item => item.input), verificationCount, lateNoop, model: modelState ? { selectedValue: modelState.selectedValue, validity: modelState.validity, options: modelState.options, loading: modelState.loading } : null }
scenario.unmount()
} catch (error) { primary = error } finally { await scope.close(primary) }
return { ...result, cleanup: scope.report }
}
'''
(out/'harness.mjs').write_text(s)
