import json
from pathlib import Path

root = Path.cwd()
session = root / 'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s050'
out = session / 'design-output-r002'
source = (session / 'design-output-r001/probe-component.mjs').read_text().split('await writeFile(bundlePath,bundle.outputFiles[0].text)')[0]
source = source.replace(str(session / 'design-output-r001'), str(out))
source = source.replace("['document', '__qobsEnumValueObj', '__qobsFocusCalls']", "['document', '__qobsEnumValueObj', '__qobsFocusCalls', '__qobsState']")
source = source.replace("const config = reactive(baseConfig())", """const rawConfig = baseConfig()
  if (options.kind === 'no-default') { rawConfig.defaultValueCheck = false; delete rawConfig.defaultValue }
  if (options.kind === 'optional-filter-absent') delete rawConfig.optionFilter
  if (options.kind === 'display-format-absent') delete rawConfig.displayFormat
  const config = reactive(rawConfig)""")
start = source.index('  const cascadeItems = [')
end = source.index('  globalThis.__qobsEnumValueObj', start)
source = source[:start] + '''  const cascadeItems = reactive(options.kind?.startsWith('upstream-') ? [
    { datasetId: 'ds--parent--f-upstream', selectValue: ['UP-A'], currentSelectValue: ['UP-A'] },
    { datasetId: 'ds--q1--f-name', selectValue: ['initial-map'], currentSelectValue: ['initial-map'] }
  ] : [{ datasetId: 'ds--q1--f-name', selectValue: ['initial-map'], currentSelectValue: ['initial-map'] }])
  const effects = { isConfirmSearch: 0, queryDataForId: 0, setCascadeDefault: 0, releaseSelect: 0, messages: 0, emitted: [] }
  const flags = reactive({ isConfig: false, mobile: false, allowed: true })
  const store = reactive({ dvInfo: { type: '' } })
  const unmountIds = reactive([])
  globalThis.__qobsState = { flags, store, effects, handlers: {}, unmountIds }
''' + source[end:]
source = source.replace("() => ({ dvInfo: { type: '' } })", "() => globalThis.__qobsState.store")
source = source.replace("export default { on() {}, off() {} }", "export default { on(name,callback) { globalThis.__qobsState.handlers[name]=callback }, off(name) { delete globalThis.__qobsState.handlers[name] } }")
source = source.replace("export const useEmitt = () => ({ emitter: { emit() {} } })", "export const useEmitt = options => { if(options?.name) globalThis.__qobsState.handlers[options.name]=options.callback; return { emitter: { emit(name,...args) { globalThis.__qobsState.effects.emitted.push({name,args}) } } } }")
source = source.replace("export const isMobile = () => false", "export const isMobile = () => globalThis.__qobsState.flags.mobile")
source = source.replace("export default { name: 'Flat', render: () => null }", "export default { name: 'Flat', props: ['options','activeItems','multiple'], render: () => null }")
source = source.replace("export default { name: 'VanPopupSelect', render: () => null }", "export const __esModule = true; export default { name: 'VanPopupSelect', props: ['options','selectValue','multiple'], render: () => null }")
source = source.replace("export const ElMessage = () => {};", "export const ElMessage = () => { globalThis.__qobsState.effects.messages += 1 };")
source = source.replace("h(Select, { config, isConfig: false })", "h(Select, { config, isConfig: flags.isConfig })")
source = source.replace(".provide('unmount-select', { value: [] })", ".provide('unmount-select', { value: unmountIds })\n    .provide('query-lifecycle-allowed', () => flags.allowed)\n    .provide('is-confirm-search', () => { effects.isConfirmSearch += 1 })\n    .provide('query-data-for-id', () => { effects.queryDataForId += 1 })\n    .provide('set-cascade-default', () => { effects.setCascadeDefault += 1 })\n    .provide('release-unmount-select', () => { effects.releaseSelect += 1 })")
source = source.replace('    cascadeItems,\n    rendered,', '    cascadeItems,\n    effects, flags, store, unmountIds,\n    handlers: globalThis.__qobsState.handlers,\n    rootVNode: () => selectInstance.subTree,\n    rendered,')
# The same source bootstrap and real pick sequence establish the initial capture.
source = source.replace("  scenario.config.checkedFieldsMap.preload = true", "  if (options.kind === 'no-default') {\n    assert.equal(scenario.rendered().component.props.modelValue, undefined, 'BOOTSTRAP_HAS_NO_DEFAULT_SELECTION')\n    assert.equal(Object.hasOwn(scenario.config, 'defaultValue'), false, 'NO_DEFAULT_KEY_BEFORE_PICK')\n    scenario.pick('A')\n    await tick()\n    assert.equal(scenario.rendered().component.props.modelValue, 'A', 'REAL_PICK_A_BEFORE_REFRESH')\n  }\n  scenario.config.checkedFieldsMap.preload = true")
source = source.replace("  scenario.requests[1].resolve(rows(['A', 'X']))", "  if (options.kind?.startsWith('unsupported-')) return scenario\n  scenario.requests[1].resolve(rows(['A', 'X']))")
source += '''await writeFile(bundlePath, bundle.outputFiles[0].text)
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
'''
(out / 'probe-sfc.mjs').write_text(source)
