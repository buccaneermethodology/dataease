import assert from 'node:assert/strict'
import { readFile, writeFile, access, stat } from 'node:fs/promises'
import path from 'node:path'
import os from 'node:os'
import { createRequire } from 'node:module'
import { createHarnessScope } from '../harness-scope.mjs'
import { frontend, root, sha } from './registry.mjs'

const require = createRequire(path.join(frontend, 'package.json'))
const { build } = require('esbuild')
const { parse, compileScript } = require('@vue/compiler-sfc')
const { parse: parseAst } = require('@babel/parser')
export const clone = value => structuredClone(value)
export const drain = async api => {
  for (let index = 0; index < 8; index++) {
    await Promise.resolve()
    await api.nextTick()
  }
}
export function createBus() {
  const all = new Map()
  return {
    all,
    on(key, listener) {
      all.set(key, [...(all.get(key) || []), listener])
    },
    off(key, listener) {
      all.set(
        key,
        (all.get(key) || []).filter(value => value !== listener)
      )
    },
    emit(key, value) {
      for (const listener of [...(all.get(key) || [])]) listener(value)
    }
  }
}
const wrapperPath = 'src/views/chart/components/views/index.vue'
const knownChildren = new Set([
  '@/views/component/plugins-handler/ViewCategoryHandler.vue',
  '@/views/component/embedded-iframe/OpenHandler.vue',
  './components/ChartComponentG2Plot.vue',
  './ChartComponentG2Plot.vue',
  './ChartComponentS2.vue',
  '@/custom-component/indicator/DeIndicator.vue',
  '@/views/chart/components/views/components/DrillPath.vue',
  '@/views/chart/components/views/components/ChartComponentS2.vue',
  '@/custom-component/rich-text/DeRichTextView.vue',
  '@/custom-component/picture-group/Component.vue',
  './components/FilterPasteRenderer.vue',
  '@/views/chart/components/views/components/ChartEmptyInfo.vue',
  '@/components/visualization/DePreviewPopDialog.vue'
])
const knownIcons = new Set([
  '@/assets/svg/icon_info_outlined.svg',
  '@/assets/svg/icon_link-record_outlined.svg',
  '@/assets/svg/icon_viewinchat_outlined.svg',
  '@/assets/svg/icon_drilling_outlined.svg'
])

export async function createStoreHarness(fixture, options = {}) {
  const vueSetterKeys = ['__VUE_INSTANCE_SETTERS__', '__VUE_SSR_SETTERS__']
  const vueSettersBefore = new Map(
    vueSetterKeys.map(key => [key, Array.isArray(globalThis[key]) ? [...globalThis[key]] : []])
  )
  const vueAddedSetters = []

  const scope = await createHarnessScope(
    os.tmpdir(),
    's049-store',
    ['__s049Harness', 'window', 'document', 'performance', '__VUE_HMR_RUNTIME__', ...vueSetterKeys],
    options.scopeOptions
  )
  const source_refs = []
  const source = async relative => {
    const bytes = await readFile(path.join(frontend, relative), 'utf8')
    source_refs.push({ path: 'core/core-frontend/' + relative, sha256: sha(bytes) })
    return bytes
  }
  const port = {
    messages: [],
    events: [],
    requests: [],
    deletedKeys: [],
    bindingClears: 0,
    imageClears: 0,
    cache: new Map(),
    emitter: createBus(),
    route: { path: '/dashboard', query: {} },
    context: { filter: [], ...fixture?.request_context },
    userInfo: { id: 'user-a', oid: 'org-a', language: 'zh-CN' },
    request: async value => {
      port.requests.push(clone(value))
      return {
        data: value.url.endsWith('/saveCanvas')
          ? 'server-id'
          : value.url.endsWith('/updateCanvas')
          ? { status: 2 }
          : 'success'
      }
    },
    getData: async value => {
      throw Error('UNCONFIGURED_QUERY_SEAM:' + value.id)
    },
    writeOperation: (_site, operation) => operation(),
    point: (_site, operation) => operation(),
    observeMetadata: (_site, operation) => operation(),
    observeGuard: (_site, operation) => operation(),
    observeOwnerMark: (_token, operation) => operation(),
    observeOwnerEditRun: (_token, operation) => operation(),
    observeOwnerEditResult: value => value,
    restoreOperation: (_write, operation) => operation(),
    applyPreparedStep: (_step, operation) => operation(),
    writeSite: id => {
      throw Error('UNCONFIGURED_PREPARED_WRITE_OBSERVER:' + id)
    }
  }
  globalThis.__s049Harness = port
  globalThis.window = { setTimeout, clearTimeout, setInterval, clearInterval }
  globalThis.document = { getElementById: () => null, createElement: () => ({ content: {} }) }
  const bundle = path.join(scope.temp, 'chain.cjs')
  let loadedApi,
    loadedStores = []
  const close = async primary => {
    for (const store of loadedStores) {
      try {
        store.$dispose()
      } catch (error) {
        scope.report.cleanup_errors.push(error.message)
      }
    }
    if (loadedApi)
      scope.report.remaining_pinia_store_ids = [...loadedApi.getActivePinia()._s.keys()]
    try {
      const id = require.resolve(bundle),
        loaded = require.cache[id]
      if (loaded?.parent) {
        loaded.parent.children = loaded.parent.children.filter(child => child !== loaded)
        scope.report.parent_reference_removed = !loaded.parent.children.includes(loaded)
      }
      if (loaded) loaded.children.length = 0
      delete require.cache[id]
      scope.report.module_cache_removed = !require.cache[id]
    } catch {}
    for (const key of vueSetterKeys) {
      const array = globalThis[key]
      if (Array.isArray(array) && !vueAddedSetters.some(record => record.array === array))
        vueAddedSetters.push({
          key,
          array,
          added: array.filter(callback => !vueSettersBefore.get(key).includes(callback))
        })
    }
    let closed, closeError
    try {
      closed = await scope.close(primary)
    } catch (error) {
      closeError = error
    }
    for (const { array, added } of vueAddedSetters) {
      const retained = array.filter(callback => !added.includes(callback))
      array.splice(0, array.length, ...retained)
    }
    scope.report.vue_setters_restored = vueSetterKeys.every(key => {
      const before = vueSettersBefore.get(key),
        after = globalThis[key] || []
      return (
        before.length === after.length &&
        before.every((callback, index) => after[index] === callback)
      )
    })
    if (!scope.report.vue_setters_restored) {
      scope.report.cleanup_errors.push('VUE_GLOBAL_SETTERS_NOT_RESTORED')
      if (!closeError) {
        closeError = Error('VUE_GLOBAL_SETTERS_NOT_RESTORED')
        closeError.qualityReport = scope.report
      }
    }
    if (closeError) throw closeError
    return closed
  }
  try {
    // Reuse the frozen S048 boundary table verbatim. Its loader/control flow is untouched.
    const previous = await source('tests/quality/s048-lifecycle-save/harness.mjs')
    const tableStart = previous.indexOf('const constants =')
    const tableEnd = previous.indexOf('export async function createHarness')
    assert.ok(tableStart >= 0 && tableEnd > tableStart, 'S048_BOUNDARY_TABLE_ANCHOR')
    const mocks = new Function(previous.slice(tableStart, tableEnd) + '\nreturn mocks')()
    for (const key of Object.keys(mocks))
      mocks[key] = mocks[key].replaceAll('__s048Harness', '__s049Harness')
    delete mocks['@/custom-component/filter-copy/mvp-chart-filter-copy']
    mocks['@/hooks/web/useEmitt'] =
      'export const useEmitt=()=>({emitter:globalThis.__s049Harness.emitter})'
    mocks['@/utils/eventBus'] = 'export default globalThis.__s049Harness.emitter'
    mocks[
      '@/hooks/web/useCache'
    ] = `export const useCache=()=>({wsCache:{get:k=>globalThis.__s049Harness.cache.get(k),set:(k,v)=>globalThis.__s049Harness.cache.set(k,v),delete:k=>{globalThis.__s049Harness.deletedKeys.push(k);globalThis.__s049Harness.cache.delete(k)}}})`
    mocks['@/utils/platformBinding'] =
      'export const clearBindings=()=>{globalThis.__s049Harness.bindingClears++}'
    mocks['@/utils/resourceImageCache'] =
      'export const clearResourceImages=()=>{globalThis.__s049Harness.imageClears++}'
    mocks['@/views/visualized/data/dataset/options.js'] =
      'export const textOptions=[],dateOptions=[],valueOptions=[]'
    const utils = await source('src/utils/utils.ts')
    const declarations = parseAst(utils, { sourceType: 'module', plugins: ['typescript'] })
      .program.body.filter(node => node.type === 'ExportNamedDeclaration')
      .map(node => node.declaration)
    mocks['@/utils/utils'] =
      "import {ElMessage} from 'element-plus-secondary';\n" +
      ['deepCopy', 'nameTrim']
        .map(name => {
          const found = declarations.filter(
            node =>
              node?.id?.name === name || node?.declarations?.some(item => item.id.name === name)
          )
          assert.equal(found.length, 1, 'UTILITY_ANCHOR:' + name)
          return 'export ' + utils.slice(found[0].start, found[0].end)
        })
        .join('\n') +
      '\nexport const sanitizeHtml=x=>x;export const isMobile=()=>false;export const isISOMobile=()=>false'
    const rawWrapper = await source(wrapperPath)
    const wrapper = parse(
      options.instrumentSource ? options.instrumentSource(wrapperPath, rawWrapper) : rawWrapper,
      { filename: wrapperPath }
    )
    assert.deepEqual(wrapper.errors, [])
    const compiled = compileScript(wrapper.descriptor, { id: 's049-real-wrapper' }).content
    const thinPath = 'src/views/chart/components/views/components/FilterPasteRenderer.vue'
    const thinRaw = await source(thinPath)
    const thinCompiled = compileScript(
      parse(options.instrumentSource ? options.instrumentSource(thinPath, thinRaw) : thinRaw, {
        filename: thinPath
      }).descriptor,
      { id: 's049-real-thin' }
    ).content
    const extras = {
      '@/api/chart':
        'export const getData=(...args)=>globalThis.__s049Harness.getData(...args);export const getFieldByDQ=async()=>({dimensionList:[{id:"city",deType:0}],quotaList:[]})',
      '@/hooks/web/useChartRefreshTimer':
        "import {ref} from 'vue';export const isChartRefreshPreview=()=>false;export const useChartRefreshTimer=()=>ref(false)",
      '@/store/modules/app':
        'export const useAppStoreWithOut=()=>({getIsDataEaseBi:false,getIsIframe:false,getXpackValid:false})',
      '@/store/modules/embedded': 'export const useEmbedded=()=>({})',
      '@/components/plugin': 'export const PluginComponent={}',
      '@/views/chart/components/js/util.js':
        "export const hexColorToRGBA=()=>'';export const parseJson=x=>typeof x==='string'?JSON.parse(x):x",
      '@/hooks/web/useFilter':
        "import {reactive} from 'vue';const context=reactive(globalThis.__s049Harness.context);globalThis.__s049Harness.context=context;export const useFilter=()=>context",
      'vue-router_2':
        "import {reactive} from 'vue';const route=reactive(globalThis.__s049Harness.route);globalThis.__s049Harness.route=route;export const useRoute=()=>route",
      './renderChartAll':
        "export const isRenderChartAllPayload=()=>false;export const RENDER_CHART_ALL='renderChart-all',RENDER_CHART_ALL_ITEM_FINISH='finish',RENDER_CHART_ALL_ITEM_START='start'"
    }
    Object.assign(mocks, extras)
    mocks['@/config/axios/service'] += ';export const cancelRequestBatch=()=>{}'
    mocks['@/store/modules/appearance'] =
      'export const useAppearanceStoreWithOut=()=>({fontList:[],setCurrentFont(){}})'
    mocks['@/views/chart/components/editor/util/chart'] +=
      ";export const CHART_FONT_FAMILY_MAP={Arial:'Arial'};export const DEFAULT_TITLE_STYLE={fontFamily:'Arial'};export const CHART_TYPE_CONFIGS={}"
    mocks['element-plus-secondary'] = mocks['element-plus-secondary'].replace(
      'export const ElMessageBox={}',
      'export const ElMessageBox={confirm:()=>Promise.resolve()}'
    )
    mocks['element-plus-secondary'] += ';export const ElIcon={};export const ElInput={}'
    const managerRaw = await source('src/views/chart/components/js/panel/index.ts')
    const managerAst = parseAst(managerRaw, { sourceType: 'module', plugins: ['typescript'] })
    const managerClasses = managerAst.program.body.filter(
      node => node.type === 'ClassDeclaration' && node.id.name === 'ChartViewManager'
    )
    assert.equal(managerClasses.length, 1, 'REAL_CHART_MANAGER_CLASS_ANCHOR')
    const registrations = [
      ['antv', 'bar', 'g2'],
      ['antv', 'line', 'g2'],
      ['antv', 'table-info', 's2'],
      ['antv', 'table-normal', 's2'],
      ['custom', 'indicator', 'indicator'],
      ['custom', 'rich-text', 'rich-text'],
      ['custom', 'picture-group', 'picture-group'],
      ['antv', 'flow-map', 'l7'],
      ['antv', 'heat-map', 'l7'],
      ['antv', 'symbolic-map', 'l7'],
      ['antv', 'map', 'l7plot'],
      ['antv', 'bubble-map', 'l7plot']
    ]
    port.managerRegistrations = registrations
    mocks['@/views/chart/components/js/panel'] =
      managerRaw.slice(managerClasses[0].start, managerClasses[0].end) +
      '\nconst manager=new ChartViewManager();' +
      JSON.stringify(registrations) +
      '.forEach(([render,type,library])=>manager.registerChartView(render,type,{library,axisConfig:{},axis:["filter"]}));export default manager'

    const entry = `export {default as Wrapper} from 'test:wrapper';export {default as chartViewManager} from '@/views/chart/components/js/panel';export {default as Thin} from 'test:thin';export * from './src/custom-component/filter-copy/mvp-chart-filter-copy';export * from './src/custom-component/filter-copy/mvp-chart-filter-paste';export * from './src/custom-component/filter-copy/mvp-filter-paste-coordinator';export * from './src/custom-component/filter-copy/mvp-filter-paste-cleanup';export * from './src/custom-component/filter-copy/mvp-filter-paste-capability';export {dvMainStoreWithOut} from './src/store/modules/data-visualization/dvMain';export {snapshotStoreWithOut} from './src/store/modules/data-visualization/snapshot';export {useUserStoreWithOut} from './src/store/modules/user';export * from './src/utils/canvasSaveActivation';export * from './src/utils/canvasUtils';export {captureSave} from './src/custom-component/filter-copy/query-single-select-session';export {useChartFilterCopyMvp} from './src/views/chart/components/editor/filter/useChartFilterCopyMvp';export * from 'vue';export {storeToRefs,getActivePinia} from 'pinia';${
      options.extraImport ? 'import ' + JSON.stringify(options.extraImport) + ';' : ''
    }`
    const result = await build({
      stdin: { contents: entry, resolveDir: frontend, loader: 'ts' },
      bundle: true,
      write: false,
      platform: 'node',
      format: 'cjs',
      logLevel: 'silent',
      define: {
        'import.meta.env.DEV': JSON.stringify(fixture?.environment.DEV ?? true),
        'import.meta.env.VITE_FILTER_COPY_DEV_VALIDATION': JSON.stringify(
          fixture?.environment.flag ?? 'true'
        )
      },
      plugins: [
        {
          name: 's049-known-boundaries',
          setup(builder) {
            builder.onResolve({ filter: /.*/ }, async args => {
              if (args.path === 'test:wrapper') return { path: 'wrapper', namespace: 's049' }
              if (args.path === 'test:thin') return { path: 'thin', namespace: 's049' }
              if (Object.hasOwn(mocks, args.path)) return { path: args.path, namespace: 'boundary' }
              if (knownChildren.has(args.path) || knownIcons.has(args.path))
                return { path: 'child', namespace: 's049' }
              if (args.path.startsWith('@/')) {
                const base = path.join(frontend, 'src', args.path.slice(2))
                for (const extension of ['', '.ts', '.js', '/index.ts']) {
                  try {
                    if ((await stat(base + extension)).isFile()) return { path: base + extension }
                  } catch {}
                }
                throw Error('UNKNOWN_IMPORT:' + args.path)
              }
              if (/\.(vue|svg)$/.test(args.path) || args.path.startsWith('test:'))
                throw Error('UNKNOWN_IMPORT:' + args.path)
            })
            builder.onLoad({ filter: /.*/, namespace: 's049' }, args => ({
              contents:
                args.path === 'wrapper'
                  ? compiled
                  : args.path === 'thin'
                  ? thinCompiled
                  : 'export default {render:()=>null}',
              loader: 'ts',
              resolveDir: path.join(frontend, 'src/views/chart/components/views')
            }))
            builder.onLoad({ filter: /.*/, namespace: 'boundary' }, args => ({
              contents: mocks[args.path],
              loader: 'ts',
              resolveDir: frontend
            }))
            builder.onLoad({ filter: /\.[jt]s$/ }, async args => {
              if (args.path.includes('/node_modules/')) return
              const raw = await readFile(args.path, 'utf8')
              source_refs.push({ path: path.relative(root, args.path), sha256: sha(raw) })
              return {
                contents: options.instrumentSource
                  ? options.instrumentSource(path.relative(frontend, args.path), raw)
                  : raw,
                loader: args.path.endsWith('.ts') ? 'ts' : 'js',
                resolveDir: path.dirname(args.path)
              }
            })
          }
        }
      ]
    })
    await writeFile(
      bundle,
      (options.failAt === 'load' ? "throw Error('CONTROLLED_LOAD_FAILURE');\n" : '') +
        result.outputFiles[0].text
    )
    const api = require(bundle)
    loadedApi = api
    for (const key of vueSetterKeys) {
      const array = globalThis[key]
      if (Array.isArray(array))
        vueAddedSetters.push({
          key,
          array,
          added: array.filter(callback => !vueSettersBefore.get(key).includes(callback))
        })
    }
    if (options.failAt === 'after-import') throw Error('CONTROLLED_POST_IMPORT_FAILURE')
    const dv = api.dvMainStoreWithOut(),
      snapshot = api.snapshotStoreWithOut(),
      user = api.useUserStoreWithOut()
    loadedStores = [snapshot, dv, user]
    scope.report.pinia_identity = {
      dv: api.getActivePinia()._s.get(dv.$id) === dv,
      snapshot: api.getActivePinia()._s.get(snapshot.$id) === snapshot,
      user: api.getActivePinia()._s.get(user.$id) === user
    }
    user.setUid('user-a')
    user.setOid('org-a')
    user.setToken('synthetic-session')
    user.setTime(1)
    dv.updateCurDvInfo({
      id: null,
      pid: 'folder',
      dataState: 'prepare',
      contentId: 's049-content',
      name: 'Probe',
      type: 'dashboard',
      optType: null,
      status: 0
    })
    dv.setComponentData([])
    api.ensureCanvasSaveActivation(dv, user)
    dv.setDataPrepareState(fixture?.dataPrepareState ?? true)
    snapshot.initSnapShot()
    snapshot.snapshotDisableTime = 0
    if (fixture?.initial_owner.saveActive) {
      const begun = dv.beginQuerySingleSelectSession({
        resourceId: null,
        isTemplate: false,
        createInitCompleted: true,
        rootEmpty: true
      })
      assert.equal(begun.ok, true, 'OWNER_BEGIN_SETUP')
      if (fixture.initial_owner.dirty) dv.markQuerySingleSelectDocumentEdited()
    }
    await options.beforeInitialValidation?.({ api, dv, snapshot, user, scope, port, source_refs })
    if (fixture?.save_setup.kind === 'existing_unknown_update_before_transaction') {
      const created = api.canvasSaveWithCompletion(null, () => undefined)
      await created.publicCompletion
      const createTerminal = await created.terminal
      assert.equal(createTerminal.remote, 'success', 'INITIAL_EXISTING_RESOURCE_SAVE')
      const input = JSON.parse(
        JSON.stringify({
          componentData: dv.componentData,
          canvasStyleData: dv.canvasStyleData,
          canvasViewInfo: dv.canvasViewInfo,
          appData: null,
          queryDesignOverlay: null,
          dvInfo: dv.dvInfo,
          checkVersion: null,
          contentId: 's049-content'
        })
      )
      const captured = dv.captureQuerySingleSelectSave(input)
      assert.equal(captured.ok, true, 'INITIAL_UNKNOWN_CAPTURE')
      assert.equal(captured.capture.method, 'updateCanvas', 'INITIAL_UNKNOWN_MUST_BE_UPDATE')
      const markedSent = dv.markQuerySingleSelectSaveSent(captured.token)
      assert.equal(markedSent, true, 'INITIAL_UNKNOWN_SENT')
      const settled = dv.settleQuerySingleSelectSave(captured.token, {
        status: 'unknown',
        reason: 'fixture_preexisting_update'
      })
      assert.equal(settled.outcome, 'unknown', 'INITIAL_UNKNOWN_SETTLEMENT')
      port.initialSaveEvidence = {
        createTerminal,
        updateCapture: captured.capture,
        markedSent,
        settled,
        sequence: [
          'canvasSaveWithCompletion/create ACK',
          'captureQuerySingleSelectSave/update',
          'markQuerySingleSelectSaveSent',
          'settleQuerySingleSelectSave/unknown'
        ]
      }
    }
    if (fixture) {
      const owner = dv.querySingleSelectLifecycleState()
      assert.equal(
        owner.saveAuthenticated ?? false,
        fixture.initial_owner.saveActive,
        'FIXTURE_SAVEACTIVE'
      )
      assert.equal(owner.dirty ?? false, fixture.initial_owner.dirty, 'FIXTURE_DIRTY')
      assert.equal(dv.dataPrepareState, fixture.dataPrepareState, 'FIXTURE_PREPARE')
      const actual = {
        phase: owner.phase,
        saveActive: owner.saveAuthenticated ?? false,
        dirty: owner.dirty ?? false,
        pending_count: owner.pending?.length ?? 0,
        unknown_count: owner.outcomeUnknown?.length ?? 0
      }
      scope.report.initial_owner = {
        expected: fixture.initial_owner,
        actual,
        raw: clone(owner),
        mapping: {
          saveActive: 'saveAuthenticated (false when no owner)',
          dirty: 'dirty (false when no owner)',
          phase: 'raw lifecycle phase',
          pending_count: 'pending.length',
          unknown_count: 'outcomeUnknown.length'
        }
      }
      if (actual.phase !== fixture.initial_owner.phase) {
        const error = Error('FIXTURE_STATE_GAP:owner.phase')
        error.fixtureStateGap = scope.report.initial_owner
        throw error
      }
      assert.equal(
        actual.pending_count,
        fixture.initial_owner.pending_count,
        'FIXTURE_PENDING_COUNT'
      )
      assert.equal(
        actual.unknown_count,
        fixture.initial_owner.unknown_count,
        'FIXTURE_UNKNOWN_COUNT'
      )
    }
    return {
      api,
      dv,
      snapshot,
      user,
      scope,
      port,
      source_refs,
      cleanup: close
    }
  } catch (error) {
    await close(error)
    throw error
  }
}
