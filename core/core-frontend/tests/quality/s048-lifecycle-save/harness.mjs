import { createHarnessScope } from '../harness-scope.mjs'
import { createRequire } from 'node:module'
import { readFile, writeFile, mkdtemp, rm, access } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import os from 'node:os'
export const frontend = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..')
export const root = path.resolve(frontend, '../..')
const req = createRequire(path.join(frontend, 'package.json'))
const { build } = req('esbuild')
const { parse, compileScript, compileTemplate } = req('@vue/compiler-sfc')
export const clone = value => JSON.parse(JSON.stringify(value))
export const deferred = () => {
  let resolve, reject
  const promise = new Promise((a, b) => {
    resolve = a
    reject = b
  })
  return { promise, resolve, reject }
}
export const drain = async api => {
  for (let i = 0; i < 8; i++) {
    await Promise.resolve()
    await api.nextTick()
  }
}
const constants = names =>
  names
    .split(' ')
    .map(name => `export const ${name} = {label:{color:'probe'}};`)
    .join('\n')
const mocks = {
  '@/utils/utils': `export const deepCopy = value => JSON.parse(JSON.stringify(value)); export const nameTrim = value => { value.name = value.name.trim() }`,
  '@/views/chart/components/editor/util/chart':
    constants(
      'BASE_VIEW_CONFIG DEFAULT_COLOR_CASE_DARK DEFAULT_COLOR_CASE_LIGHT DEFAULT_INDICATOR_NAME_STYLE DEFAULT_INDICATOR_STYLE SENIOR_STYLE_SETTING_LIGHT'
    ) + ' export const getViewConfig = () => ({});',
  '@/views/chart/components/editor/util/dataVisualization':
    constants(
      'DEFAULT_CANVAS_STYLE_DATA_DARK DEFAULT_CANVAS_STYLE_DATA_LIGHT DEFAULT_CANVAS_STYLE_DATA_SCREEN_DARK'
    ) + 'export const BASE_THEMES={light:{},dark:{}}',
  '@/hooks/web/useEmitt': `export const useEmitt = () => ({emitter:{emit(){}}})`,
  '@/utils/eventBus': `export default {emit(){},on(){},off(){}}`,
  '@/views/chart/components/js/panel': 'export default {}',
  '@/views/chart/components/js/panel/types': 'export const ChartLibraryType = {}',
  '@/custom-component/component-list':
    'export default [];' +
    constants(
      'COMMON_COMPONENT_BACKGROUND_DARK COMMON_COMPONENT_BACKGROUND_LIGHT defaultStyleValue ACTION_SELECTION BASE_CAROUSEL BASE_EVENTS COMMON_TAB_COMPONENT_BACKGROUND_DARK COMMON_TAB_COMPONENT_BACKGROUND_LIGHT COMMON_TAB_TITLE_BACKGROUND MULTI_DIMENSIONAL'
    ) +
    'export const findBaseDeFaultAttr = () => ({})',
  '@/utils/viewUtils': 'export const checkIsSameDs=()=>false; export const viewFieldTimeTrans=x=>x',
  '@/store/modules/appearance': 'export const useAppearanceStoreWithOut=()=>({setCurrentFont(){}})',
  'element-plus-secondary':
    'export const ElMessage={error: (...args)=>globalThis.__s048Harness.messages.push(args), warning: (...args)=>globalThis.__s048Harness.messages.push(args)}; export const ElMessageBox={}',
  '@/hooks/web/useI18n': 'export const useI18n=()=>({t:x=>x})',
  '@/utils/componentUtils':
    'export const filterEnumParams=x=>x; export const filterEnumParamsReduce=x=>x; export const filterParamsOptions=x=>x',
  '@/views/chart/components/js/formatter': 'export const formatterItem={}',
  '@/custom-component/v-query/QueryUtils': 'export const checkFilterRemove=()=>{}',
  '@/api/visualization/linkage':
    'export const getPanelAllLinkageInfo=()=>Promise.resolve({data:{}})',
  '@/api/visualization/linkJump':
    'export const queryVisualizationJumpInfo=()=>Promise.resolve({data:{}})',
  '@/views/visualized/data/dataset/form/util': 'export const guid=()=>"probe-content"',
  '@/components/visualization/component-background/Types':
    'export const ShorthandMode={Uniform:"uniform"}',
  '@/utils/changeComponentsSizeWithScale':
    'export const changeRefComponentsSizeWithScalePointCircle=()=>{}',
  '@/hooks/web/useCache': 'export const useCache=()=>({wsCache:{get:()=>null,set(){},delete(){}}})',
  '@/utils/ModelUtil': 'export const isDesktop=()=>false'
}
for (const name of [
  'more_v',
  'icon_add_outlined',
  'icon_drag_outlined',
  'icon_visible_outlined',
  'de_pwd_invisible',
  'dv-folder',
  'icon_dataset',
  'icon_delete-trash_outlined',
  'icon_warning_filled',
  'icon_info_outlined',
  'icon_edit_outlined'
])
  mocks['@/assets/svg/' + name + '.svg'] = 'export default "probe-icon"'
for (const name of [
  './CustomSortFilter.vue',
  './QueryCascade.vue',
  '@/components/empty-background/src/EmptyBackground.vue',
  '@/custom-component/v-query/TreeFieldDialog.vue',
  '@/custom-component/v-query/ConditionDefaultConfiguration.vue',
  'vuedraggable'
])
  mocks[name] = 'export default {render:()=>null}'
Object.assign(mocks, {
  '@/views/visualized/data/dataset/form/CreatDsGroup.vue': 'export const Tree={}',
  '@/api/dataset':
    'export const enumValueObj=()=>Promise.resolve({data:[]}); export const getDsDetailsWithPerm=()=>Promise.resolve({data:{}}); export const getSqlParams=()=>Promise.resolve({data:[]}); export const listFieldsWithPermissions=()=>Promise.resolve({data:[]}); export const getDatasetTree=()=>Promise.resolve({data:[]})',
  '@/utils/attr': 'export const fieldType={}',
  '@/components/icon-group/chart-list': 'export const iconChartMap={}',
  '@/components/icon-group/field-list': 'export const iconFieldMap={}',
  '@/config/axios/service': 'export const cancelAllRequest=()=>{}'
})
mocks['@/views/visualized/data/dataset/form/util.js'] =
  mocks['@/views/visualized/data/dataset/form/util']
mocks['element-plus-secondary'] += '; export const ElSelect={render:()=>null}'

mocks[
  '@/config/axios'
] = `export default {post: options=>globalThis.__s048Harness.request(options), get: options=>globalThis.__s048Harness.request(options)}`
mocks['@/utils/resourceImageCache'] = 'export const clearResourceImages=()=>{}'
mocks['@/utils/platformBinding'] = 'export const clearBindings=()=>{}'
mocks['@/custom-component/filter-copy/mvp-chart-filter-copy'] =
  'export const invalidateMvpFilterSession=()=>{}'
mocks['@/store/modules/locale'] =
  'export const useLocaleStoreWithOut=()=>({getCurrentLocale:{lang:"zh-CN"},setLang(){}})'
mocks['./locale'] = mocks['@/store/modules/locale']
mocks['@/hooks/web/useLocale'] = 'export const useLocale=()=>({changeLocale(){}})'
mocks['@/api/user'] =
  'export const userInfo=()=>Promise.resolve({data:globalThis.__s048Harness.userInfo})'

export async function createHarness(options = {}) {
  const scope = await createHarnessScope(
    os.tmpdir(),
    's048-chain',
    ['__s048Harness', 'document'],
    options.scopeOptions
  )
  const temp = scope.temp
  const output = path.join(temp, 'chain.cjs')
  try {
    const sfc = path.join(frontend, 'src/custom-component/v-query/QueryConditionConfiguration.vue')
    const originalRaw = await readFile(sfc, 'utf8')
    const raw = options.transform ? options.transform(sfc, originalRaw) : originalRaw
    const { descriptor } = parse(raw, { filename: sfc })
    const buttons = []
    const visit = node => {
      if (
        node.tag === 'el-button' &&
        node.props?.some(
          p =>
            p.type === 7 &&
            p.name === 'on' &&
            p.arg?.content === 'click' &&
            p.exp?.content === 'confirmClick'
        )
      )
        buttons.push(node)
      for (const child of node.children || []) visit(child)
    }
    visit(descriptor.template.ast)
    if (buttons.length !== 1) throw Error('CONFIRM_BUTTON_WIRING_MISSING_OR_DUPLICATE')
    const script = compileScript(descriptor, { id: 's048-chain' })
    // The original unique button AST node is compiled by Vue; only its surrounding UI is isolated.
    const template = compileTemplate({
      source: buttons[0].loc.source,
      filename: sfc,
      id: 's048-chain',
      compilerOptions: {
        bindingMetadata: script.bindings,
        isCustomElement: tag => tag === 'el-button'
      }
    })
    if (template.errors.length) throw Error(String(template.errors))
    const compiled =
      script.content.replace('export default', 'const __component =') +
      '\n' +
      template.code.replace('export function render', 'function __render') +
      '\n__component.render=__render;export default __component;'
    const utilsRaw = await readFile(path.join(frontend, 'src/utils/utils.ts'), 'utf8')
    const utilsAst = req('@babel/parser').parse(utilsRaw, {
      sourceType: 'module',
      plugins: ['typescript']
    })
    const utilityDeclarations = utilsAst.program.body
      .filter(n => n.type === 'ExportNamedDeclaration')
      .map(n => n.declaration)
    const utilityNames = ['deepCopy', 'nameTrim']
    const actualUtils =
      "import { ElMessage } from 'element-plus-secondary';\n" +
      utilityNames
        .map(name => {
          const nodes = utilityDeclarations.filter(
            n => n?.id?.name === name || n?.declarations?.some(d => d.id.name === name)
          )
          if (nodes.length !== 1) throw Error('UTILITY_AST_IDENTITY:' + name)
          return 'export ' + utilsRaw.slice(nodes[0].start, nodes[0].end)
        })
        .join('\n')
    const activeMocks = { ...mocks, '@/utils/utils': actualUtils }
    const activation = path.join(frontend, 'src/utils/canvasSaveActivation.ts')
    let hasActivation = true
    try {
      await access(activation)
    } catch {
      hasActivation = false
    }
    const entry = `${
      options.extraImport ? 'import ' + JSON.stringify(options.extraImport) + ';' : ''
    }export * from './src/utils/canvasUtils'; export {dvMainStoreWithOut} from './src/store/modules/data-visualization/dvMain'; export {snapshotStoreWithOut} from './src/store/modules/data-visualization/snapshot'; export {useUserStoreWithOut} from './src/store/modules/user'; export {toRaw,isProxy,createRenderer,h,nextTick} from 'vue'; export {default as QueryConfirmation} from './src/custom-component/v-query/QueryConditionConfiguration.vue'; ${
      hasActivation ? "export * from './src/utils/canvasSaveActivation';" : ''
    }`
    const result = await build({
      stdin: { contents: entry, resolveDir: frontend, loader: 'ts' },
      bundle: true,
      write: false,
      platform: 'node',
      format: 'cjs',
      plugins: [
        {
          name: 'strict-real-chain',
          setup(b) {
            b.onResolve({ filter: /.*/ }, async args => {
              if (Object.hasOwn(activeMocks, args.path))
                return { path: args.path, namespace: 'boundary' }
              if (args.path.startsWith('@/')) {
                const base = path.join(frontend, 'src', args.path.slice(2))
                for (const ext of ['', '.ts', '.js', '/index.ts']) {
                  try {
                    await access(base + ext)
                    return { path: base + ext }
                  } catch {}
                }
                throw Error('UNKNOWN_IMPORT:' + args.path)
              }
              if (
                args.path.endsWith('.vue') &&
                !args.path.endsWith('QueryConditionConfiguration.vue')
              )
                throw Error('UNKNOWN_IMPORT:' + args.path)
            })
            b.onLoad({ filter: /QueryConditionConfiguration\.vue$/ }, () => ({
              contents: compiled,
              loader: 'ts',
              resolveDir: path.dirname(sfc)
            }))
            b.onLoad({ filter: /.*/, namespace: 'boundary' }, args => ({
              contents: options.boundaryOverrides?.[args.path] ?? activeMocks[args.path],
              loader: 'ts'
            }))
            if (options.transform)
              b.onLoad({ filter: /\.ts$/ }, async args => ({
                contents: options.transform(args.path, await readFile(args.path, 'utf8')),
                loader: 'ts',
                resolveDir: path.dirname(args.path)
              }))
          }
        }
      ]
    })
    await writeFile(output, result.outputFiles[0].text)
    const api = req(output)
    const fixture = JSON.parse(
      await readFile(
        path.join(frontend, 'tests/quality/s048-lifecycle-save/fixtures-r001.json'),
        'utf8'
      )
    ).query
    function setup({ managed = true, update = false } = {}) {
      globalThis.__s048Harness = {
        messages: [],
        events: [],
        requests: [],
        userInfo: { id: 'user-a', oid: 'org-a', language: 'zh-CN' },
        request: async o => {
          globalThis.__s048Harness.requests.push(clone(o))
          return {
            data: o.url.endsWith('/saveCanvas')
              ? 'server-id'
              : o.url.endsWith('/updateCanvas')
              ? { status: 2 }
              : 'success'
          }
        }
      }
      const dv = api.dvMainStoreWithOut(),
        snapshot = api.snapshotStoreWithOut(),
        user = api.useUserStoreWithOut()
      const trace = [],
        captures = []
      for (const store of [dv, snapshot, user])
        store.$onAction(({ name, after, onError }) => {
          trace.push({ store: store.$id, action: name, event: 'start' })
          after(result => {
            trace.push({ store: store.$id, action: name, event: 'end' })
            if (name === 'captureQuerySingleSelectSave' && result.ok) captures.push(result)
          })
          onError(() => trace.push({ store: store.$id, action: name, event: 'error' }))
        })
      user.setUid('user-a')
      user.setOid('org-a')
      dv.updateCurDvInfo({
        id: null,
        pid: 'folder',
        dataState: 'prepare',
        contentId: 'old-content',
        name: 'Probe',
        type: 'dashboard',
        optType: null,
        status: 0
      })
      dv.setComponentData([
        {
          id: 'query-1',
          canvasId: 'canvas-main',
          component: 'VQuery',
          innerType: 'VQuery',
          propValue: [],
          cascade: [],
          style: { width: 550 }
        }
      ])
      dv.setDataPrepareState(true)
      snapshot.snapshotData = []
      snapshot.snapshotIndex = -1
      snapshot.snapshotDisableTime = 0
      if (managed) {
        const begun = dv.beginQuerySingleSelectSession({
          resourceId: null,
          isTemplate: false,
          createInitCompleted: true,
          rootEmpty: true
        })
        if (!begun.ok) throw Error('SESSION_SETUP:' + begun.reason)
        dv.registerPendingQuerySingleSelect(dv.componentData[0])
      }
      function confirm() {
        const before = dv.querySingleSelectLifecycleState()
        const p = dv.prepareQuerySingleSelectConfirmation({
          component: dv.componentData[0],
          queryRoot: clone(fixture),
          outerRoot: clone(dv.componentData),
          componentId: 'query-1',
          expectedRevision: before.revision
        })
        if (!p.ok) throw Error('PREPARE_SETUP:' + p.reason)
        return dv.commitQuerySingleSelectConfirmation(p, before.revision, {
          replaceRoot: r => dv.setComponentData(r),
          select: c => dv.setCurComponent({ component: c, index: 0 }),
          publishEvents() {}
        })
      }
      if (managed) confirm()
      function mount(conditions = clone(fixture.propValue)) {
        const renderer = api.createRenderer({
          createElement: type => ({ type, props: {}, children: [] }),
          createText: text => ({ text }),
          createComment: () => ({}),
          setText() {},
          setElementText() {},
          patchProp(el, key, prev, next) {
            el.props[key] = next
          },
          insert(el, parent) {
            parent.children?.push(el)
          },
          remove() {},
          parentNode: () => null,
          nextSibling: () => null
        })
        const container = { children: [] }
        const vnode = api.h(api.QueryConfirmation, {
          queryElement: dv.componentData[0],
          onQueryData: () => globalThis.__s048Harness.events.push('queryData'),
          onReRenderAll: () => globalThis.__s048Harness.events.push('reRenderAll')
        })
        scope.mount({
          mount: () => renderer.render(vnode, container),
          unmount: () => renderer.render(null, container)
        })
        const state = vnode.component.setupState
        state.fields = []
        state.conditions = conditions
        state.dialogVisible = true
        const unmount = () => renderer.render(null, container)
        return { state, click: () => container.children[0].props.onClick(), unmount }
      }
      return {
        api,
        dv,
        snapshot,
        user,
        confirm,
        mount,
        trace,
        captures,
        subtraces: [],
        port: globalThis.__s048Harness
      }
    }
    return {
      api,
      setup,
      scope,
      cleanup: async () => {
        delete req.cache[req.resolve(output)]
        await scope.close()
      }
    }
  } catch (error) {
    await scope.close(error)
    throw error
  }
}

/** Extracts the actual SFC function AST, without reproducing its control flow. */
export async function extractSfcFunction(relative, name, ports, sourceOverride) {
  const filename = path.join(frontend, relative)
  const raw = sourceOverride ?? (await readFile(filename, 'utf8'))
  const { descriptor } = parse(raw, { filename })
  const script = descriptor.scriptSetup.content
  const ast = req('@babel/parser').parse(script, { sourceType: 'module', plugins: ['typescript'] })
  const declarations = ast.program.body
    .flatMap(n => (n.type === 'VariableDeclaration' ? n.declarations : []))
    .filter(d => d.id.name === name)
  if (declarations.length !== 1) throw Error('FUNCTION_AST_IDENTITY:' + name)
  const expression = script.slice(declarations[0].init.start, declarations[0].init.end)
  const { code } = await req('esbuild').transform('const extracted = ' + expression, {
    loader: 'ts',
    format: 'cjs'
  })
  return new Function(...Object.keys(ports), code + '\nreturn extracted')(...Object.values(ports))
}
