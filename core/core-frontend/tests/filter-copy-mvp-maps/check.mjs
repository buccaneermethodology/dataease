import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'
import { createHash } from 'node:crypto'
import { parse, compileScript } from '@vue/compiler-sfc'
import ts from 'typescript'
import * as Vue from 'vue'
import * as lodash from 'lodash-es'
const root = fileURLToPath(new URL('../../', import.meta.url))
const require = createRequire(import.meta.url)
const artifacts = path.resolve(root, '../../Dashboard/Artifacts')
const owner = (await fs.readdir(artifacts)).find(n => n.startsWith('DT_DM-478391'))
const artifact = path.join(artifacts, owner, 'S02-F01/MVP-20261027')
const fixtures = JSON.parse(
  await fs.readFile(path.join(artifact, 'UiC234ConcreteFixtures-r001.json'), 'utf8')
)
const files = { g2: 'src/views/chart/components/views/components/ChartComponentG2Plot.vue' }
const mapClasses = {
  'flow-map': ['flow-map', 'FlowMap'],
  'heat-map': ['heat-map', 'HeatMap'],
  'symbolic-map': ['symbolic-map', 'SymbolicMap'],
  map: ['map', 'Map'],
  'bubble-map': ['bubble-map', 'BubbleMap']
}
const snapshots = new Map()
const before = process.argv.includes('--before')
const typesOnly = process.argv.includes('--types')
const sceneBefore = process.argv.includes('--scene-before')
const sceneTypes = process.argv.includes('--scene-types')
const repairBefore = process.argv.includes('--repair-before') || sceneBefore
const repairTypes = process.argv.includes('--repair-types') || sceneTypes
const repairManifest =
  process.argv
    .find(arg => arg.startsWith('--repair-manifest='))
    ?.slice('--repair-manifest='.length) ??
  (sceneBefore || sceneTypes
    ? path.join(artifact, 'c2-scene-before-r001/manifest.json')
    : undefined)
if (repairBefore || repairTypes) {
  assert.ok(repairManifest, '--repair-manifest=<写前保全manifest绝对路径> 必需')
  for (const item of JSON.parse(await fs.readFile(repairManifest, 'utf8'))) {
    if (!item.source.startsWith('core/core-frontend/src/')) continue
    const bytes = await fs.readFile(item.snapshot)
    assert.equal(createHash('sha256').update(bytes).digest('hex'), item.sha256)
    snapshots.set(path.resolve(root, '../..', item.source), bytes.toString())
  }
}
if (before || typesOnly) {
  const manifest = JSON.parse(
    await fs.readFile(path.join(artifact, 'c234-before-r001/manifest.json'), 'utf8')
  )
  for (const item of manifest) {
    const filename = path.resolve(root, '../..', item.source)
    const bytes = await fs.readFile(path.resolve(root, '../..', item.snapshot))
    assert.equal(createHash('sha256').update(bytes).digest('hex'), item.sha256)
    snapshots.set(filename, bytes.toString())
  }
}
const sleep = ms => new Promise(r => setTimeout(r, ms))
const noop = () => undefined
if (typesOnly || repairTypes) {
  const card = JSON.parse(
    await fs.readFile(
      path.join(artifact, '../planning/s02-mvp-c2-maps-builder-r001-card.json'),
      'utf8'
    )
  )
  const names = (
    repairTypes
      ? [
          'core/core-frontend/src/views/chart/components/js/panel/charts/map/filter-paste-ready.ts',
          'core/core-frontend/src/views/chart/components/views/components/ChartComponentG2Plot.vue'
        ]
      : card.write_scope
  )
    .filter(name => name.startsWith('core/core-frontend/src/'))
    .map(name => path.resolve(root, '../..', name))
  const config = ts.readConfigFile(path.join(root, 'tsconfig.json'), ts.sys.readFile)
  const parsed = ts.parseJsonConfigFileContent(config.config, ts.sys, root)
  const check = old => {
    const virtual = new Map()
    for (const name of names) {
      if (old && !snapshots.has(name)) continue
      const source = old ? snapshots.get(name) : require('node:fs').readFileSync(name, 'utf8')
      virtual.set(
        name.endsWith('.vue') ? name + '.scope.ts' : name,
        name.endsWith('.vue')
          ? compileScript(parse(source).descriptor, { id: 'map-type-check' }).content
          : source
      )
    }
    const options = { ...parsed.options, allowJs: true }
    const host = ts.createCompilerHost(options),
      read = host.readFile,
      exists = host.fileExists
    host.readFile = name =>
      virtual.get(name) ?? (old ? snapshots.get(name) : undefined) ?? read(name)
    host.fileExists = name => virtual.has(name) || exists(name)
    const program = ts.createProgram(
      [...virtual.keys(), ...parsed.fileNames.filter(n => n.endsWith('.d.ts'))],
      options,
      host
    )
    return ts
      .getPreEmitDiagnostics(program)
      .filter(d => d.file && virtual.has(d.file.fileName))
      .map(d => ({
        file: path.basename(d.file.fileName),
        code: d.code,
        message: ts.flattenDiagnosticMessageText(d.messageText, ' ')
      }))
  }
  const old = check(true),
    current = check(false),
    counts = new Map(),
    key = d => d.file + '|' + d.code + '|' + d.message
  for (const d of old) counts.set(key(d), (counts.get(key(d)) || 0) + 1)
  const added = current.filter(d => {
    const n = counts.get(key(d)) || 0
    if (n) {
      counts.set(key(d), n - 1)
      return false
    }
    return true
  })
  console.log(
    JSON.stringify({
      before: old.length,
      current: current.length,
      added,
      claim: '仅本C2写域的真实TS语义诊断差异，非全项目通过'
    })
  )
  process.exit(added.length ? 1 : 0)
}
// getMapScene使用当前生产完整函数体，SDK/其余设施仍为明确double。
const commonFile = path.join(root, 'src/views/chart/components/js/panel/common/common_antv.ts')
const commonSource = await fs.readFile(commonFile, 'utf8')
const commonAst = ts.createSourceFile(commonFile, commonSource, ts.ScriptTarget.Latest, true)
const mapSceneFunction = commonAst.statements
  .find(s => ts.isFunctionDeclaration(s) && s.name?.text === 'getMapScene')
  .getText(commonAst)
  .replace(/^export\s+/, '')
const mapSceneCode =
  ts.transpileModule('const selected = ' + mapSceneFunction, {
    compilerOptions: { target: ts.ScriptTarget.ES2022 }
  }).outputText + '\nselected'
async function load(fixtureId, fault, options = {}) {
  const kind = 'g2'
  const fixture = fixtures.fixtures[fixtureId]
  const geo = lodash.cloneDeep(
    fixtures.geojson[fixture.geo_ref?.split('/').at(-1)] || fixtures.geojson.polygon
  )
  const effects = [],
    trace = [],
    nodes = new Map()
  let current = true
  let armed = false
  let releaseDraw
  let drawOptions
  let nextDrawGate
  let nextTimerHeld = false
  const heldTimers = []
  const drawCalls = []
  const diagnosticRejections = []
  const observeDiagnosticRejection = error => {
    if (options.throwDiagnostics && error?.message === 'fixture:diagnostic-failed') diagnosticRejections.push(error)
    else throw error
  }
  if (options.refreshControls) process.on('unhandledRejection', observeDiagnosticRejection)
  const controlledSetTimeout = (callback, delay) => {
    if (options.refreshControls && nextTimerHeld && delay === 500) {
      nextTimerHeld = false
      const timer = { callback, cancelled: false }
      heldTimers.push(timer)
      return timer
    }
    return setTimeout(callback, delay >= 10000 ? 80 : delay >= 300 ? 0 : delay)
  }
  const controlledClearTimeout = timer => {
    if (heldTimers.includes(timer)) timer.cancelled = true
    else clearTimeout(timer)
  }
  class Node {
    constructor(tag = 'div', text = '') {
      this.tag = tag
      this.text = text
      this.children = []
      this.parent = null
      this.props = {}
      this.style = {}
      this.isRoot = false
    }
    get textContent() {
      return this.text + this.children.map(n => n.textContent).join('')
    }
    set textContent(value) {
      this.text = value
      this.children = []
    }
    appendChild(child) {
      child.remove()
      child.parent = this
      this.children.push(child)
      return child
    }
    setAttribute(key, value) {
      this.props[key] = value
    }
    getAttribute(key) {
      return this.props[key]
    }
    get classList() {
      return {
        add: value => {
          this.props.class = ((this.props.class || '') + ' ' + value).trim()
        }
      }
    }
    querySelectorAll(selector) {
      return this.children
        .flatMap(n => [
          n.tag === selector || n.props.class?.split(' ').includes(selector.slice(1)) ? n : null,
          ...n.querySelectorAll(selector)
        ])
        .filter(Boolean)
    }
    getBBox() {
      return { x: 0, y: 0, width: this.textContent.length * 8, height: 14 }
    }
    get isConnected() {
      return this.isRoot || !!this.parent?.isConnected
    }

    get clientWidth() {
      return 640
    }
    get clientHeight() {
      return 360
    }
    get offsetWidth() {
      return 640
    }
    get offsetHeight() {
      return 360
    }
    getBoundingClientRect() {
      return { width: options.emptySize ? 0 : 640, height: options.emptySize ? 0 : 360, x: 0, y: 0 }
    }
    querySelector(selector) {
      return (
        this.children.find(n => n.props.class?.split(' ').includes(selector.slice(1))) ||
        this.children.map(n => n.querySelector(selector)).find(Boolean)
      )
    }
    closest() {
      return null
    }
    remove() {
      if (this.parent) this.parent.children = this.parent.children.filter(n => n !== this)
      this.parent = null
    }
  }
  const renderer = Vue.createRenderer({
    createElement: tag => new Node(tag),
    createText: text => new Node('#text', text),
    createComment: text => new Node('#comment', text),
    setText: (n, text) => {
      n.text = text
    },
    setElementText: (n, text) => {
      if (armed && fault === 'vue') throw new Error('fixture:vue')
      n.text = text
      n.children = []
    },
    insert: (n, parent, anchor) => {
      n.remove()
      n.parent = parent
      const i = parent.children.indexOf(anchor)
      parent.children.splice(i < 0 ? parent.children.length : i, 0, n)
    },
    remove: n => n.remove(),
    parentNode: n => n.parent,
    nextSibling: n => n.parent?.children[n.parent.children.indexOf(n) + 1],
    patchProp: (n, key, old, value) => {
      n.props[key] = value
      if (key === 'id') nodes.set(value, n)
    }
  })
  const store = Vue.reactive({
    dvInfo: { type: 'dashboard' },
    canvasStyleData: {
      dashboard: {},
      component: { seniorStyleSetting: { pagerColor: '#ffffff', pagerSize: 14 } }
    },
    nowPanelTrackInfo: {},
    nowPanelJumpInfo: {},
    mobileInPc: false,
    inMobile: false,
    embeddedCallBack: 'no'
  })
  for (const name of [
    'setViewDataDetails',
    'setViewOriginData',
    'setViewInstanceInfo',
    'setPureCanvasViewDataInfo',
    'setViewPageInfo'
  ])
    store[name] = (...args) => effects.push([name, ...args])
  const layers = [],
    plots = [],
    dots = [],
    scenes = []
  let host
  const resizeCallbacks = []
  class Events {
    constructor() {
      this.events = new Map()
      this.destroyed = false
      this.destroyCount = 0
    }
    on(key, callback) {
      const a = this.events.get(key) || []
      a.push({ callback, once: false })
      this.events.set(key, a)
      return this
    }
    once(key, callback) {
      const a = this.events.get(key) || []
      a.push({ callback, once: true })
      this.events.set(key, a)
      return this
    }
    off(key, callback) {
      this.events.set(
        key,
        (this.events.get(key) || []).filter(x => x.callback !== callback)
      )
      return this
    }
    emit(key, ...args) {
      for (const x of [...(this.events.get(key) || [])]) {
        if (x.once) this.off(key, x.callback)
        x.callback(...args)
      }
    }
    destroy() {
      this.destroyCount++
      this.destroyed = true
      this.emit('destroy')
      trace.push('destroy')
      this.events.clear()
    }
  }
  class Layer extends Events {
    constructor(options = {}) {
      super()
      this.options = options
      layers.push(this)
    }
    source(data, options = {}) {
      this.sourceOption = { data: lodash.cloneDeep(data), ...lodash.cloneDeep(options) }
      return this
    }
  }
  for (const key of [
    'size',
    'shape',
    'color',
    'style',
    'active',
    'animate',
    'select',
    'filter',
    'scale',
    'texture'
  ])
    Layer.prototype[key] = function (...args) {
      this[key + 'Args'] = args
      return this
    }
  class Scene extends Events {
    constructor() {
      super()
      this.loaded = fault !== 'scene-wait'
      this.layers = []
      scenes.push(this)
      this.map = new Events()
      Object.assign(this.map, {
        getContainer: () => host,
        getCanvasContainer: () => host,
        _canvasContainer: { lastElementChild: { style: {} } },
        keyboard: { disable: noop },
        fitBounds: noop,
        getZoom: () => 7,
        getCenter: () => ({ lng: 113.5, lat: 22.5 })
      })
    }
    addLayer(layer) {
      trace.push('addLayer')
      this.layers.push(layer)
    }
    getLayers() {
      return this.layers
    }
    async removeAllLayer() {
      for (const layer of [...this.layers]) layer.destroy()
      this.layers = []
    }
    setPitch() {
      return undefined
    }
    setMapStyle() {
      return undefined
    }
    setZoomAndCenter() {
      return undefined
    }
    lngLatToContainer([lng, lat]) {
      return { x: 80 + (lng - 112.5) * 240, y: 300 - (lat - 21.5) * 100 }
    }
    getMapService() {
      return this.map
    }
  }
  class Plot extends Events {
    constructor(container, options) {
      super()
      this.options = options
      this.source = { data: { dataArray: lodash.cloneDeep(options.source?.data || []) } }
      this.scene = new Scene()
      this.currentDistrictData = lodash.cloneDeep(geo)
      this.tooltip = { hideTooltip: noop }
      plots.push(this)
    }
  }
  class Dot extends Events {
    constructor(options) {
      super()
      this.options = options
      this.tooltip = { hideTooltip: noop }
      dots.push(this)
    }
    addToScene(scene) {
      trace.push('dot.addToScene')
      this.scene = scene
      this.addHadListeners =
        // Current production waits for L7Plot.loaded, with error subscribed before addToScene.
        // Installed L7Plot core/plot does not emit the former synthetic 'add' event.
        (this.events.get('error') || []).length > 0 && (this.events.get('loaded') || []).length > 0
      return this
    }
  }
  const instance = null
  let callbackFault = fault === 'callback'
  const completedCallback = () => {
    trace.push('callback')
    if (callbackFault) {
      callbackFault = false
      throw new Error('fixture:map_callback')
    }
  }
  const mapStore = {
    mapKeyLoaded: true,
    mapKey: { mapType: 'amap', key: '', securityCode: '' },
    mapCache: { 156: geo }
  }
  const helper = {
    installG2AssistLineVisibility: () => noop,
    installG2TiledLegendStateAdapter: () => noop,
    installG2SliderAdapter: () => noop,
    installG2SideLegendPaginationAdapter: () => noop,
    replayG2TiledLegendSelection: noop
  }
  const cache = new Map()
  function moduleAt(filename) {
    if (cache.has(filename)) return cache.get(filename)
    const source = snapshots.get(filename) ?? require('node:fs').readFileSync(filename, 'utf8')
    let contents = filename.endsWith('.vue')
      ? compileScript(parse(source).descriptor, { id: 'renderer-witness', inlineTemplate: true })
          .content
      : source
    if (options.refreshControls && filename.endsWith('ChartComponentG2Plot.vue')) {
      const ast = ts.createSourceFile(filename, contents, ts.ScriptTarget.Latest, true)
      const calls = []
      const visit = node => {
        if (ts.isCallExpression(node) && node.expression.getText(ast) === '__expose') calls.push(node)
        ts.forEachChild(node, visit)
      }
      visit(ast)
      assert.equal(calls.length, 1, 'REFRESH_READ_ONLY_EXPOSE_ANCHOR')
      const fields = calls[0].arguments[0]
      assert.ok(ts.isObjectLiteralExpression(fields))
      const offset = fields.getStart(ast) + 1
      const observation = `
__mapRefreshWitness: () => myChart,
__mapRefreshCleanupErrors: instance => typeof mapOwnerCleanup === 'undefined' ? [] : mapOwnerCleanup.get(mapOwner(instance))?.errors() || [],
`
      contents = contents.slice(0, offset) + observation + contents.slice(offset)
    }
    const code = ts.transpileModule(contents.replaceAll('import.meta.env.DEV', 'false'), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 }
    }).outputText
    const m = { exports: {} }
    cache.set(filename, m.exports)
    const importModule = spec => {
      if (spec === '@antv/l7plot-component/dist/esm/legend/category/constants') return moduleAt(require.resolve(spec))
      if (spec === '@turf/centroid') return require(spec)
      if (spec === '@antv/dom-util/esm/create-dom') return moduleAt(require.resolve(spec))
      if (spec === 'vue') return Vue
      if (spec === 'element-plus-secondary')
        return { ElMessage: { error: value => trace.push(['message:error', value]) } }
      if (spec === 'lodash-es') return lodash
      if (spec === 'pinia')
        return {
          storeToRefs: object =>
            Object.fromEntries(Object.entries(object).map(([key]) => [key, Vue.toRef(object, key)]))
        }
      if (spec.endsWith('/js/panel'))
        return {
          default: {
            getChartView: (render, type) => {
              const n = mapClasses[type]
              if (options.refreshControls && type === 's049-g2-empty-successor')
                return { library: 'g2', drawChart: async () => undefined }
              if (!n) throw new Error('fixture:unknown-map-type')
              const handler = new (moduleAt(
                path.join(root, 'src/views/chart/components/js/panel/charts/map/' + n[0] + '.ts')
              )[n[1]])()
              if (options.refreshControls) {
                const draw = handler.drawChart.bind(handler)
                handler.drawChart = async (...args) => {
                  drawCalls.push({ library: handler.library, options: args[0] })
                  const gate = nextDrawGate
                  nextDrawGate = undefined
                  const result = await draw(...args)
                  if (gate) {
                    gate.result = result
                    gate.enteredResolve()
                    await gate.promise
                    if (gate.reject) throw gate.reject
                  }
                  return result
                }
              }
              return handler
            }
          },
          __esModule: true
        }
      if (spec.endsWith('/useI18n')) return { useI18n: () => ({ t: value => value }) }
      if (spec.endsWith('/dvMain')) return { dvMainStoreWithOut: () => store }
      if (spec.endsWith('/modules/map')) return { useMapStoreWithOut: () => mapStore }
      if (spec.endsWith('/modules/app')) return { useAppStoreWithOut: () => ({}) }
      if (spec.endsWith('/useEmitt'))
        return {
          useEmitt: () => ({ emitter: { emit: (...args) => effects.push(['emit', ...args]) } })
        }
      if (spec.endsWith('/api/chart'))
        return {
          getData: async () => {
            if (!before) throw new Error('fixture:unexpected-query')
            return lodash.cloneDeep(response)
          }
        }
      if (spec.endsWith('/api/map'))
        return {
          getCustomGeoArea: () => {
            throw new Error('fixture:unexpected-custom-geo-query')
          }
        }
      if (spec.endsWith('/sysParameter'))
        return {
          queryMapKeyApi: () => {
            throw new Error('fixture:unexpected-key-query')
          }
        }
      if (spec.endsWith('/utils/utils'))
        return { deepCopy: lodash.cloneDeep, isMobile: () => false, isISOMobile: () => false }
      if (spec.endsWith('/canvasUtils'))
        return { isDashboard: () => true, isTabCanvas: () => false, trackBarStyleCheck: noop }
      if (spec.endsWith('/canvasStyle')) return { recursionTransObj: noop }
      if (spec.endsWith('/js/formatter') || spec === '../../../formatter')
        return { valueFormatter: value => String(value) }
      if (spec.endsWith('/js/util'))
        return {
          parseJson: value => (typeof value === 'string' ? JSON.parse(value) : value),
          flow:
            (...steps) =>
            (chart, options, context, thisArg) =>
              steps.reduce((o, f) => f.call(thisArg, chart, o, context), options),
          hexColorToRGBA: value => value,
          getGeoJsonFile: async id => {
            if (id !== '156') throw new Error('fixture:unexpected-geo-id')
            trace.push('getGeoJsonFile')
            const gate = options.geoGate
            options.geoGate = undefined
            if (gate) {
              gate.enteredResolve()
              await gate.promise
              throw gate.error
            }
            if (options.emptyGeo) return undefined
            return lodash.cloneDeep(geo)
          }
        }
      if (spec.endsWith('/common_antv'))
        return {
          getMapCenter: () => [113.5, 22.5],
          getMapStyle: () => 'normal',
          getMapScene: options.realScene
            ? (...args) =>
                vm.runInNewContext(mapSceneCode, {
                  CUSTOM_TILE_MAP_TYPE: 'customTile',
                  isCustomOnlineMapScene: () => false,
                  Scene,
                  mapRendering: noop,
                  mapRendered: noop,
                  getMapObject: () => ({})
                })(...args)
            : async () => new Scene(),
          mapRendering: noop,
          mapRendered: completedCallback,
          qqMapRendered: completedCallback,
          configL7Zoom: noop,
          configL7PlotZoom: noop,
          configL7Label: () => ({ field: '_DE_LABEL_' }),
          configL7Tooltip: () => ({ showComponent: false }),
          configL7Style: () => ({}),
          configL7Legend: () => ({}),
          handleGeoJson: noop,
          bindMapHoverTooltipRefresh: noop,
          configEmptyDataStyle: noop
        }
      if (spec.endsWith('/tooltip-carousel'))
        return { configCarouselTooltip: noop, escapeTooltipHtml: value => value }
      if (spec === '@antv/l7-scene') return { Scene }
      if (spec === '@antv/l7-layers' || spec === '@antv/l7')
        return {
          LineLayer: Layer,
          PointLayer: Layer,
          HeatmapLayer: Layer,
          LayerPopup: class {},
          Popup: class {}
        }
      if (spec === '@antv/l7plot' || spec === '@antv/l7plot/dist/esm/plots/choropleth')
        return { Dot, Choropleth: Plot }
      if (spec.endsWith('/G2TooltipCarousel'))
        return moduleAt(path.join(root, 'src/views/chart/components/js/G2TooltipCarousel.ts'))
      if (spec === './chart-refresh-mock') return { createChartRefreshMock: () => undefined }
      if ([
        '@/components/visualization/ViewTrackBar.vue',
        '@/views/chart/components/views/components/ChartError.vue'
      ].includes(spec)) return { default: { render: () => null }, __esModule: true }
      if (
        spec.includes('g2-assist-line') ||
        spec.includes('g2-legend') ||
        spec.endsWith('/barUtil')
      )
        return helper
      if (spec.endsWith('/impl/g2')) return { G2ChartView: class {} }
      const resolved = spec.startsWith('@/')
        ? path.join(root, 'src', spec.slice(2))
        : spec.startsWith('.')
        ? path.resolve(path.dirname(filename), spec)
        : null
      if (resolved) {
        const full = path.extname(resolved)
          ? resolved
          : require('node:fs').existsSync(resolved + '/index.ts')
          ? resolved + '/index.ts'
          : resolved + '.ts'
        if (require('node:fs').existsSync(full)) return moduleAt(full)
      }
      throw new Error(`UNDECLARED_MAP_IMPORT: ${spec} from ${filename}`)
    }
    vm.runInNewContext(`(function(require,module,exports){${code}\n})`, {
      queueMicrotask,
      Error,
      console: {
        ...console,
        error: (...args) => {
          if (options.throwDiagnostics) throw new Error('fixture:diagnostic-failed')
          trace.push(['error', ...args])
        },
        warn: (...args) => {
          if (options.throwDiagnostics) throw new Error('fixture:diagnostic-failed')
          console.warn(...args)
        }
      },
      setTimeout: controlledSetTimeout,
      clearTimeout: controlledClearTimeout,
      requestAnimationFrame: fn => setTimeout(fn, 0),
      cancelAnimationFrame: clearTimeout,
      window: { AMap: {}, setTimeout: controlledSetTimeout, clearTimeout: controlledClearTimeout },
      document: {
        getElementById: id => nodes.get(id),
        createElementNS: (ns, tag) => new Node(tag)
      },
      SVGSVGElement: class {},
      ResizeObserver: class {
        constructor(callback) {
          resizeCallbacks.push(callback)
        }
        observe() {
          return undefined
        }
        disconnect() {
          return undefined
        }
      },
      IntersectionObserver: class {
        observe() {
          return undefined
        }
        disconnect() {
          return undefined
        }
      },
      Node
    })(importModule, m, m.exports)
    return m.exports
  }
  const component = moduleAt(path.join(root, files[kind])).default
  const base = moduleAt(
    path.join(root, 'src/views/chart/components/editor/util/chart.ts')
  ).BASE_VIEW_CONFIG
  const view = lodash.cloneDeep(base)
  for (const [key, value] of Object.entries(fixture.view_assignments))
    lodash.set(view, key, lodash.cloneDeep(value))
  const response = lodash.cloneDeep(view)
  response.data = lodash.cloneDeep(fixture.response_data)
  for (const [key, value] of Object.entries(fixture.response_assignments))
    lodash.set(response, key, lodash.cloneDeep(value))
  const element = lodash.cloneDeep(fixture.element)
  const binding = { current: Vue.shallowRef({ phase: 'candidate', view, element }) }
  host = new Node()
  host.isRoot = true
  let vueError = null
  const app = renderer.createApp(component, {
    view,
    element,
    suffixId: 'candidate-1',
    pasteBinding: binding,
    ...(options.refreshControls ? { onResetLoading: () => trace.push('resetLoading') } : {})
  })
  app.config.errorHandler = error => {
    vueError = error
  }
  app.config.warnHandler = noop
  app.provide('chartExtRequest', Vue.shallowRef({}))
  const proxy = app.mount(host)
  armed = true
  let mounted = true
  return {
    proxy,
    drawCalls,
    diagnosticRejections,
    setEmptySize: value => { options.emptySize = value },
    setEmptyGeo: value => { options.emptyGeo = value },
    setDiagnosticFailure: value => { options.throwDiagnostics = value },
    gateNextGeo: error => {
      let enteredResolve
      let release
      const entered = new Promise(resolve => { enteredResolve = resolve })
      const promise = new Promise(resolve => { release = resolve })
      options.geoGate = { enteredResolve, promise, error }
      return { entered, release }
    },
    holdNextMapTimer: () => { nextTimerHeld = true },
    releaseMapTimers: () => {
      for (const timer of heldTimers.splice(0)) if (!timer.cancelled) timer.callback()
    },
    gateNextDraw: () => {
      let release
      let enteredResolve
      const promise = new Promise(resolve => { release = resolve })
      const entered = new Promise(resolve => { enteredResolve = resolve })
      nextDrawGate = { promise, enteredResolve, release }
      return { entered, release, record: nextDrawGate }
    },
    resize: () => resizeCallbacks[0]([{ borderBoxSize: [{ inlineSize: 900, blockSize: 700 }] }]),
    legacyDraw: async chartObj => {
      const [file, name] = mapClasses[response.type]
      const handler = new (moduleAt(
        path.join(root, 'src/views/chart/components/js/panel/charts/map/' + file + '.ts')
      )[name])()
      const wrapper = await handler.drawChart({
        chartObj,
        container: [...nodes.keys()].find(n => n.startsWith('container-')),
        chart: { ...lodash.cloneDeep(response), data: lodash.cloneDeep(response.data) },
        action: {}
      })
      wrapper.render()
      return wrapper
    },
    layers,
    plots,
    dots,
    scenes,
    mapStore,
    view,
    response,
    binding,
    instance,
    trace,
    effects,
    host,
    drawOptions: () => drawOptions,
    releaseDraw: () => releaseDraw?.(),
    error: () => vueError,
    invalidate: () => {
      current = false
    },
    prepare: () =>
      !before && proxy.prepareFilterPaste
        ? proxy.prepareFilterPaste(
            { kind: 'queried', request: view, response },
            binding,
            () => current
          )
        : (async () => {
            const info = mapClasses[response.type]
            const chart = new (moduleAt(
              path.join(root, 'src/views/chart/components/js/panel/charts/map/' + info[0] + '.ts')
            )[info[1]])()
            const instance = await chart.drawChart({
              chart: response,
              chartObj: undefined,
              container: 'container-canvas-' + view.id + '-candidate-1',
              areaId: '156',
              action: noop
            })
            instance?.render?.()
            return { ok: true }
          })(),
    unmount: () => {
      if (mounted) {
        mounted = false
        app.unmount()
        if (options.refreshControls) process.off('unhandledRejection', observeDiagnosticRejection)
      }
    }
  }
}

let passed = 0,
  failed = 0,
  execution = 0
const records = []
if (!process.argv.includes('--map-refresh-only')) {
for (const id of [
  'map-flow',
  'map-heat',
  'map-symbolic',
  'map-polygon',
  'bubble-map-polygon',
  'map-point',
  'bubble-map-point'
])
  for (const fault of ['normal', 'callback', 'timeout', 'scene-wait', 'error', 'discard']) {
    let s
    try {
      s = await load(id, fault)
      let settled = false
      let output
      const pending = s.prepare().then(
        value => {
          settled = true
          output = value
        },
        error => {
          settled = true
          output = { error }
        }
      )
      await sleep(15)
      if (output?.error) throw output.error
      const expected = fixtures.fixtures[id].expected
      if (before) {
        const errors = s.trace.filter(item => Array.isArray(item) && item[0] === 'error')
        if (errors.length)
          throw new Error('fixture:old-map-body-error ' + String(errors[0][2]?.stack || errors[0]))
        if (expected.configList_length && s.layers.length !== expected.configList_length)
          throw new Error('fixture:layers-not-created ' + s.layers.length)
        if (!expected.configList_length && s.plots.length !== 1)
          throw new Error('fixture:plot-not-created ' + s.plots.length)
      }
      assert.equal(settled, false, 'MAP_READY_BEFORE_REQUIRED_EVENTS')
      if (fault === 'timeout' || fault === 'discard') {
        if (fault === 'discard') s.unmount()
        await pending
        assert.equal(output.ok, false)
        const count = s.trace.filter(x => x === 'callback').length
        for (const layer of s.layers) layer.emit('inited')
        for (const plot of s.plots) plot.emit('loaded')
        for (const dot of s.dots) {
          dot.emit('add')
          dot.emit('loaded')
        }
        assert.equal(
          s.trace.filter(x => x === 'callback').length,
          count,
          '迟到ready不得执行旧callback'
        )
      } else if (fault === 'error') {
        ;(s.layers[0] || s.plots[0]).emit('error', new Error('fixture:sdk_error'))
        await pending
        assert.equal(output.ok, false)
      } else {
        if (fault === 'scene-wait' && s.layers.length) {
          assert.equal(s.scenes[0].layers.length, 0)
          s.scenes[0].loaded = true
          s.scenes[0].emit('loaded')
        }
        if (s.layers.length) {
          for (let i = 0; i < s.layers.length; i++) {
            s.layers[i].emit('inited')
            await Vue.nextTick()
            if (i < s.layers.length - 1 && fault === 'normal')
              assert.equal(settled, false, 'MAP_READY_BEFORE_LAST_LAYER')
          }
        }
        for (const p of s.plots) p.emit('loaded')
        if (s.dots.length) {
          await Vue.nextTick()
          if (fault !== 'callback') assert.equal(settled, false, 'MAP_READY_BEFORE_DOT_EVENTS')
          for (const d of s.dots) {
            if (fault !== 'callback' || d.scene) assert.equal(d.addHadListeners, true)
            d.emit('add')
            d.emit('loaded')
          }
        }
        await pending
        assert.equal(output.ok, fault !== 'callback')
        if (output.ok) {
          if (id === 'map-symbolic')
            assert.equal(
              JSON.stringify(s.layers[1].sourceOption.data.map(x => x.textLayerContent)),
              JSON.stringify(fixtures.fixtures[id].expected.textLayerContent)
            )
          if (id.includes('polygon') || id.includes('point'))
            assert.equal(
              JSON.stringify(s.host.querySelectorAll('text').map(x => x.textContent)),
              JSON.stringify(fixtures.fixtures[id].expected.label_names)
            )
          output.handle.dispose()
        }
      }
      assert.equal(s.effects.length, 0)
      passed++
      records.push({ id, fault, verdict: 'PASS', layers: s.layers.length, dots: s.dots.length })
    } catch (error) {
      if (error instanceof assert.AssertionError) {
        failed++
        records.push({
          id,
          fault,
          verdict: 'SEMANTIC_FAIL',
          message: error.message,
          layers: s?.layers.length,
          plots: s?.plots.length
        })
      } else {
        execution++
        records.push({ id, fault, verdict: 'EXECUTION_ERROR', message: error.stack })
      }
    } finally {
      s?.unmount()
    }
  }
if (!before)
  for (const id of [
    'map-flow',
    'map-heat',
    'map-symbolic',
    'map-polygon',
    'bubble-map-polygon',
    'map-point',
    'bubble-map-point'
  ]) {
    let state
    try {
      state = await load(id, 'normal')
      if (id === 'map-flow' || id === 'map-heat' || id === 'map-symbolic')
        state.mapStore.mapKeyLoaded = false
      else state.mapStore.mapCache = {}
      assert.equal(state.proxy.canPrepareFilterPaste(), false)
      const result = await state.prepare()
      assert.equal(result.ok, false)
      assert.equal(result.reason, 'map_infrastructure_unavailable')
      assert.equal(state.scenes.length, 0)
      assert.equal(state.effects.length, 0)
      passed++
      records.push({ id, fault: 'prewarm-missing', verdict: 'PASS' })
    } catch (error) {
      if (error instanceof assert.AssertionError) {
        failed++
        records.push({
          id,
          fault: 'prewarm-missing',
          verdict: 'SEMANTIC_FAIL',
          message: error.message
        })
      } else {
        execution++
        records.push({
          id,
          fault: 'prewarm-missing',
          verdict: 'EXECUTION_ERROR',
          message: error.stack
        })
      }
    } finally {
      state?.unmount()
    }
  }
// C2独立第1轮18反例：不改原49期待；另补微任务与旧handle.dispose当前实例边界。
if (!before) {
  const check = async (id, fault, run, options = {}) => {
    let state
    try {
      state = await load(id, 'normal', options)
      await run(state)
      passed++
      records.push({ id, fault, verdict: 'PASS' })
    } catch (error) {
      if (error instanceof assert.AssertionError) {
        failed++
        records.push({ id, fault, verdict: 'SEMANTIC_FAIL', message: error.message })
      } else {
        execution++
        records.push({ id, fault, verdict: 'EXECUTION_ERROR', message: error.stack })
      }
    } finally {
      state?.unmount()
    }
  }
  const complete = s => {
    if (s.layers.length) for (const layer of s.layers) layer.emit('inited')
    else {
      for (const plot of s.plots) plot.emit('loaded')
      for (const dot of s.dots) {
        dot.emit('add')
        dot.emit('loaded')
      }
    }
  }
  const maps = [
    'map-flow',
    'map-heat',
    'map-symbolic',
    'map-polygon',
    'bubble-map-polygon',
    'map-point',
    'bubble-map-point'
  ]
  for (const timing of ['same-turn', 'microtask'])
    for (const event of ['error', 'destroy'])
      for (const id of maps)
        await check(id, `C2V001-ready-${timing}-${event}`, async s => {
          const pending = s.prepare()
          await sleep(15)
          complete(s)
          const fail = () =>
            (s.layers[0] || s.plots[0]).emit(event, new Error('after-final-event-before-adoption'))
          if (timing === 'same-turn') fail()
          else await Promise.resolve().then(fail)
          const result = await pending
          assert.equal(result.ok, false, 'MAP_KNOWN_FAILED_MUST_NOT_PREPARE_OK')
          assert.equal(s.effects.length, 0)
          const resource = s.layers.length ? s.scenes[0] : s.plots[0]
          assert.equal(resource.destroyed, true)
          assert.equal(resource.destroyCount, 1, 'FAILED_MAP_RELEASE_ONCE')
        })
  for (const event of ['error', 'destroy'])
    for (const id of maps)
      await check(id, `C2V001-handle-before-adopt-${event}`, async s => {
        const pending = s.prepare()
        await sleep(15)
        complete(s)
        const result = await pending
        assert.equal(result.ok, true)
        ;(s.layers[0] || s.plots[0]).emit(
          event,
          new Error('after-prepare-before-metadata-adoption')
        )
        assert.throws(
          () => result.handle.metadata,
          /paste_map_cancelled/,
          'FAILED_HANDLE_MUST_NOT_PROVIDE_ADOPTION_METADATA'
        )
        assert.equal(s.effects.length, 0)
        result.handle.dispose()
      })
  for (let depth = 0; depth <= 12; depth++)
    for (const event of ['error', 'destroy'])
      for (const id of maps)
        await check(id, `C2V001-depth${depth}-${event}`, async s => {
          const pending = s.prepare()
          await sleep(15)
          complete(s)
          let fault = Promise.resolve()
          for (let n = 0; n < depth; n++) fault = fault.then(() => undefined)
          fault = fault.then(() =>
            (s.layers[0] || s.plots[0]).emit(event, new Error('depth-' + depth))
          )
          const result = await pending
          await fault
          if (result.ok) {
            assert.throws(() => result.handle.metadata, /paste_map_cancelled/)
            result.handle.dispose()
          }
          assert.equal(s.effects.length, 0)
        })
  for (const action of ['dispose', 'unmount', 'stale'])
    for (const id of maps)
      await check(id, `C2V001-handle-${action}`, async s => {
        const pending = s.prepare()
        await sleep(15)
        complete(s)
        const result = await pending
        assert.equal(result.ok, true)
        const metadata = result.handle.metadata
        assert.equal(result.handle.metadata, metadata)
        if (action === 'dispose') result.handle.dispose()
        if (action === 'unmount') s.unmount()
        if (action === 'stale') s.invalidate()
        assert.throws(() => result.handle.metadata, /paste_map_cancelled/)
        assert.equal(s.effects.length, 0)
        result.handle.dispose()
      })
  for (const trigger of ['renderChart', 'resize'])
    for (const release of ['unmount', 'handle-dispose'])
      for (const id of maps.slice(0, 3))
        await check(
          id,
          `C2V004-${trigger}-${release}`,
          async s => {
            const pending = s.prepare()
            await sleep(15)
            complete(s)
            const result = await pending
            assert.equal(result.ok, true)
            s.binding.current.value = { ...s.binding.current.value, phase: 'active' }
            if (trigger === 'renderChart') await s.proxy.renderChart(s.response)
            else s.resize()
            await sleep(15)
            assert.equal(s.error(), null)
            const current = s.scenes.at(-1)
            assert.equal(
              current.destroyed,
              false,
              'ACTIVE_CURRENT_SCENE_MUST_SURVIVE_ORDINARY_REFRESH'
            )
            const noRedraw = id === 'map-symbolic' && trigger === 'resize'
            assert.equal(s.scenes.length, noRedraw ? 1 : 2, 'STRICT_OWNER_RELEASE_THEN_FRESH_SCENE')
            for (const old of s.scenes.slice(0, -1)) assert.equal(old.destroyCount, 1)
            if (!noRedraw) {
              await s.proxy.renderChart(s.response)
              await sleep(15)
              assert.equal(s.scenes.length, 2, 'LATER_LEGACY_REFRESH_REUSES_NORMAL_SCENE')
              assert.equal(s.scenes.at(-1), current)
              assert.equal(current.destroyed, false)
            }
            if (release === 'unmount') s.unmount()
            else result.handle.dispose()
            s.unmount()
            for (const scene of s.scenes)
              assert.equal(scene.destroyCount, 1, 'EACH_SCENE_RELEASE_ONCE')
          },
          { realScene: true }
        )
  for (const id of maps.slice(0, 3))
    await check(
      id,
      'C2V004-LEGACY-DRAW-REUSE',
      async s => {
        const first = await s.legacyDraw()
        const second = await s.legacyDraw(first)
        assert.equal(s.scenes.length, 1)
        assert.equal(second.getScene(), first.getScene())
        assert.equal(s.scenes[0].destroyed, false)
        second.destroy()
        assert.equal(s.scenes[0].destroyCount, 1)
      },
      { realScene: true }
    )
  for (const release of ['unmount', 'handle-dispose'])
    for (const id of maps.filter(id => id.includes('polygon') || id.includes('point')))
      await check(id, `C2V002-adopt-refresh-${release}`, async s => {
        const pending = s.prepare()
        await sleep(15)
        complete(s)
        const result = await pending
        assert.equal(result.ok, true)
        s.binding.current.value = { ...s.binding.current.value, phase: 'active' }
        await s.proxy.renderChart(s.response)
        await sleep(15)
        assert.equal(s.plots.length, 2)
        if (release === 'unmount') s.unmount()
        else result.handle.dispose()
        assert.equal(
          JSON.stringify(s.plots.map(p => p.destroyed)),
          '[true,true]',
          'CURRENT_REFRESHED_PLOT_MUST_RELEASE'
        )
        assert.equal(
          JSON.stringify(s.plots.map(p => p.destroyCount)),
          '[1,1]',
          'MAP_INSTANCES_RELEASE_ONCE'
        )
        s.unmount()
        assert.equal(
          JSON.stringify(s.plots.map(p => p.destroyCount)),
          '[1,1]',
          'UNMOUNT_AFTER_DISPOSE_MUST_NOT_REPEAT_RELEASE'
        )
      })
}
}
const refreshRecords = []
const refreshControls = []
const mapRefreshFixtures = [
  'map-flow', 'map-heat', 'map-symbolic', 'map-polygon',
  'bubble-map-polygon', 'map-point', 'bubble-map-point'
]
const completeRefreshPreparation = subject => {
  if (subject.layers.length) subject.layers.forEach(layer => layer.emit('inited'))
  else {
    subject.plots.forEach(plot => plot.emit('loaded'))
    subject.dots.forEach(dot => { dot.emit('add'); dot.emit('loaded') })
  }
}
const prepareActiveRefresh = async subject => {
  const pending = subject.prepare()
  await sleep(15)
  completeRefreshPreparation(subject)
  const result = await pending
  assert.equal(result.ok, true, 'REFRESH_PREPARATION_REQUIRED')
  subject.binding.current.value = { ...subject.binding.current.value, phase: 'active' }
  return result.handle
}
const refreshOwners = subject => subject.plots.length ? subject.plots : subject.scenes
const refreshSnapshot = subject => ({
  drawCalls: subject.drawCalls.length,
  owners: refreshOwners(subject).map(owner => ({ destroyed: owner.destroyed, destroyCount: owner.destroyCount })),
  resetLoading: subject.trace.filter(value => value === 'resetLoading').length,
  currentOwnerPresent: !!subject.proxy.__mapRefreshWitness(),
  diagnosticRejections: subject.diagnosticRejections.map(error => error.message)
})
async function checkMapRefresh(collection, id, fixtureId, body) {
  let subject
  try {
    subject = await load(fixtureId, 'normal', { realScene: true, refreshControls: true })
    await body(subject)
    assert.equal(subject.diagnosticRejections.length, 0, 'LATE_DIAGNOSTIC_EXCEPTION_MUST_BE_ISOLATED')
    collection.push({ id, fixture_id: fixtureId, verdict: 'PASS', observation: refreshSnapshot(subject) })
  } catch (error) {
    const executionError = error.name !== 'AssertionError'
    collection.push({ id, fixture_id: fixtureId, verdict: executionError ? 'EXECUTION_ERROR' : 'FAIL', error: error.message, observation: subject && refreshSnapshot(subject) })
  } finally {
    subject?.releaseMapTimers()
    subject?.unmount()
  }
}
if (!before && !repairBefore) {
  for (const window of ['pending_timer', 'draw_return_held'])
    for (const fixtureId of mapRefreshFixtures)
      for (const retirement of ['handle_only', 'unmount_only'])
        await checkMapRefresh(refreshRecords, `S049-MAP-REFRESH/${fixtureId}/${window}/${retirement}`, fixtureId, async subject => {
          const handle = await prepareActiveRefresh(subject)
          const oldMetadata = handle.metadata
          const callbacks = []
          let gate
          const beforeDraw = subject.drawCalls.length
          if (window === 'pending_timer') subject.holdNextMapTimer()
          else gate = subject.gateNextDraw()
          await subject.proxy.renderChart(subject.response, () => callbacks.push('old'))
          if (gate) await gate.entered
          if (retirement === 'handle_only') handle.dispose()
          else subject.unmount()
          if (gate) assert.equal(handle.dispose().terminal, false, 'AWAITED_LATE_RESOURCE_MUST_REMAIN_PENDING')
          const loadingBeforeLate = refreshSnapshot(subject).resetLoading
          subject.releaseMapTimers()
          gate?.release()
          await sleep(20)
          assert.equal(subject.drawCalls.length, beforeDraw + (gate ? 1 : 0), 'RETIRED_PENDING_TIMER_MUST_NOT_DRAW')
          assert.equal(callbacks.length, 0, 'RETIRED_MAP_CALLBACK_MUST_NOT_NOTIFY')
          assert.equal(refreshSnapshot(subject).resetLoading, loadingBeforeLate, 'RETIRED_MAP_MUST_NOT_RESET_SUCCESSOR_LOADING')
          assert.equal(subject.proxy.__mapRefreshWitness(), null, 'RETIRED_MAP_MUST_NOT_PUBLISH')
          assert.throws(() => handle.metadata, /paste_map_cancelled/, 'OLD_METADATA_REMAINS_INVALID')
          assert.ok(oldMetadata)
          const report = handle.dispose()
          assert.equal(report.terminal, true, 'LATE_MAP_CLEANUP_MUST_SETTLE')
          assert.ok(refreshOwners(subject).every(owner => owner.destroyCount === 1), 'ALL_DISTINCT_MAP_OWNERS_RELEASE_ONCE')
          subject.unmount()
          handle.dispose()
          assert.ok(refreshOwners(subject).every(owner => owner.destroyCount === 1), 'REPEATED_RETIREMENT_MUST_NOT_REENTER_SDK')
        })
  for (const fixtureId of mapRefreshFixtures)
    await checkMapRefresh(refreshRecords, `S049-MAP-REFRESH/${fixtureId}/successor_first/final_retirement`, fixtureId, async subject => {
      const handle = await prepareActiveRefresh(subject)
      const callbacks = []
      const gate = subject.gateNextDraw()
      await subject.proxy.renderChart(subject.response, () => callbacks.push('first'))
      await gate.entered
      await subject.proxy.renderChart(subject.response, () => callbacks.push('second'))
      await sleep(15)
      const current = subject.proxy.__mapRefreshWitness()
      assert.ok(current, 'HEALTHY_SUCCESSOR_REQUIRED')
      const loading = refreshSnapshot(subject).resetLoading
      gate.release()
      await sleep(15)
      assert.equal(subject.proxy.__mapRefreshWitness(), current, 'LATE_MAP_MUST_NOT_REPLACE_SUCCESSOR')
      assert.deepEqual(callbacks, ['second'], 'OLD_CALLBACK_MUST_NOT_NOTIFY_SUCCESSOR')
      assert.equal(refreshSnapshot(subject).resetLoading, loading, 'OLD_LOADING_MUST_NOT_NOTIFY_SUCCESSOR')
      assert.equal(refreshOwners(subject).at(-1).destroyCount, 0, 'SUCCESSOR_OWNER_STAYS_LIVE')
      const report = handle.dispose()
      assert.equal(report.terminal, true)
      assert.ok(refreshOwners(subject).every(owner => owner.destroyCount === 1), 'DISTINCT_SUCCESSOR_AND_LATE_OWNERS_RELEASE_ONCE')
      subject.unmount()
      assert.ok(refreshOwners(subject).every(owner => owner.destroyCount === 1))
    })
  for (const fixtureId of ['map-flow', 'map-heat', 'map-symbolic'])
    await checkMapRefresh(refreshControls, `S049-MAP-REFRESH-CONTROL/${fixtureId}/shared-current-scene`, fixtureId, async subject => {
      const handle = await prepareActiveRefresh(subject)
      await subject.proxy.renderChart(subject.response)
      await sleep(15)
      const gate = subject.gateNextDraw()
      await subject.proxy.renderChart(subject.response)
      await gate.entered
      await subject.proxy.renderChart(subject.response)
      await sleep(15)
      const current = subject.proxy.__mapRefreshWitness()
      const scene = current.getScene()
      assert.equal(gate.record.result.getScene(), scene, 'ACTUAL_WRAPPERS_MUST_SHARE_SCENE')
      gate.release()
      await sleep(15)
      assert.equal(subject.proxy.__mapRefreshWitness(), current)
      assert.equal(scene.destroyCount, 0, 'STALE_WRAPPER_MUST_PRESERVE_CURRENT_SCENE')
      handle.dispose()
      subject.unmount()
      assert.equal(scene.destroyCount, 1, 'SHARED_SCENE_FINAL_SDK_ENTRY_ONCE')
    })
  await checkMapRefresh(refreshControls, 'S049-MAP-REFRESH-CONTROL/retired-shared-scene', 'map-flow', async subject => {
    const handle = await prepareActiveRefresh(subject)
    await subject.proxy.renderChart(subject.response)
    await sleep(15)
    const scene = subject.proxy.__mapRefreshWitness().getScene()
    const gate = subject.gateNextDraw()
    await subject.proxy.renderChart(subject.response)
    await gate.entered
    handle.dispose()
    gate.release()
    await sleep(15)
    handle.dispose()
    subject.unmount()
    assert.equal(scene.destroyCount, 1, 'RETIRED_SCENE_WRAPPER_MUST_NOT_REENTER_SDK')
  })
  for (const fixtureId of ['map-flow', 'map-polygon'])
    await checkMapRefresh(refreshControls, `S049-MAP-REFRESH-CONTROL/${fixtureId}/normal-resize`, fixtureId, async subject => {
      const handle = await prepareActiveRefresh(subject)
      const metadata = handle.metadata
      const callbacks = []
      await subject.proxy.renderChart(subject.response, () => callbacks.push('normal'))
      await sleep(15)
      subject.resize()
      await sleep(15)
      assert.deepEqual(callbacks, ['normal'])
      assert.ok(subject.proxy.__mapRefreshWitness(), 'NORMAL_MAP_RESIZE_REMAINS_AVAILABLE')
      assert.ok(metadata, 'ACTIVE_PRE_REFRESH_METADATA_REQUIRED')
      handle.dispose()
      subject.unmount()
      assert.ok(refreshOwners(subject).every(owner => owner.destroyCount === 1))
    })
  for (const target of ['map', 's049-g2-empty-successor'])
    await checkMapRefresh(refreshControls, `S049-MAP-REFRESH-CONTROL/cross-library/${target}`, 'map-flow', async subject => {
      const handle = await prepareActiveRefresh(subject)
      const gate = subject.gateNextDraw()
      const callbacks = []
      await subject.proxy.renderChart(subject.response, () => callbacks.push('old'))
      await gate.entered
      await subject.proxy.renderChart({ ...subject.response, type: target }, () => callbacks.push('successor'))
      await sleep(15)
      const current = subject.proxy.__mapRefreshWitness()
      const loading = refreshSnapshot(subject).resetLoading
      gate.release()
      await sleep(15)
      assert.equal(subject.proxy.__mapRefreshWitness(), current, 'CROSS_LIBRARY_OLD_MAP_MUST_NOT_PUBLISH')
      assert.deepEqual(callbacks, ['successor'])
      assert.equal(refreshSnapshot(subject).resetLoading, loading)
      handle.dispose()
      subject.unmount()
      assert.ok(refreshOwners(subject).every(owner => owner.destroyCount === 1))
    })
  await checkMapRefresh(refreshControls, 'S049-MAP-REFRESH-CONTROL/empty-area', 'map-polygon', async subject => {
    const handle = await prepareActiveRefresh(subject)
    const response = lodash.cloneDeep(subject.response)
    response.customAttr.map.id = ''
    const callbacks = []
    await subject.proxy.renderChart(response, () => callbacks.push('settled'))
    await sleep(15)
    assert.deepEqual(callbacks, ['settled'])
    assert.equal(subject.proxy.__mapRefreshWitness(), undefined)
    assert.equal(handle.dispose().terminal, true)
  })
  for (const failure of ['sdk-entered', 'first-party-before-sdk'])
    await checkMapRefresh(refreshControls, `S049-MAP-REFRESH-CONTROL/late-cleanup/${failure}`, 'map-flow', async subject => {
      const handle = await prepareActiveRefresh(subject)
      const gate = subject.gateNextDraw()
      await subject.proxy.renderChart(subject.response)
      await gate.entered
      const instance = gate.record.result
      const original = instance.destroy
      let attempts = 0
      const sentinel = new Error('fixture:late-cleanup-sentinel')
      if (failure === 'sdk-entered') instance.destroy = () => {
        attempts++
        original.call(instance)
        throw sentinel
      }
      else Object.defineProperty(instance, 'destroy', { get() {
        attempts++
        if (attempts === 1) throw sentinel
        return original
      } })
      handle.dispose()
      subject.setDiagnosticFailure(true)
      gate.release()
      await sleep(15)
      const report = handle.dispose()
      const matching = report.items.filter(item => item.id.includes('map-refresh') && item.firstErrorCode)
      assert.ok(matching.length, 'LATE_RESOURCE_REPORT_MUST_BE_VISIBLE')
      assert.ok(subject.proxy.__mapRefreshCleanupErrors(instance).includes(sentinel), 'ORIGINAL_CLEANUP_ERROR_IDENTITY_RETAINED')
      assert.ok(matching.some(item => item.completion === (failure === 'sdk-entered' ? 'partial_unknown' : 'api_returned')))
      assert.equal(attempts, failure === 'sdk-entered' ? 1 : 2, 'ORIGINAL_FINITE_CLEANUP_BUDGET')
      subject.unmount()
      handle.dispose()
      assert.equal(attempts, failure === 'sdk-entered' ? 1 : 2)
    })
  for (const empty of ['zero-size', 'missing-geo'])
    await checkMapRefresh(refreshControls, `S049-MAP-REFRESH-CONTROL/${empty}`, empty === 'zero-size' ? 'map-flow' : 'map-polygon', async subject => {
      const handle = await prepareActiveRefresh(subject)
      const ownersBefore = refreshOwners(subject).length
      if (empty === 'zero-size') subject.setEmptySize(true)
      else subject.setEmptyGeo(true)
      const callbacks = []
      await subject.proxy.renderChart(subject.response, () => callbacks.push('settled'))
      await sleep(15)
      assert.deepEqual(callbacks, ['settled'], 'EMPTY_MAP_REFRESH_MUST_SETTLE')
      assert.equal(refreshOwners(subject).length, ownersBefore, 'EMPTY_RESULT_MUST_NOT_FAKE_NEW_SDK_OWNER')
      assert.equal(handle.dispose().terminal, true)
      subject.unmount()
      assert.ok(refreshOwners(subject).every(owner => owner.destroyCount === 1))
    })
  await checkMapRefresh(refreshControls, 'S049-MAP-REFRESH-CONTROL/late-geo-error-and-diagnostic', 'map-polygon', async subject => {
    const handle = await prepareActiveRefresh(subject)
    const gate = subject.gateNextGeo(new Error('fixture:late-geo'))
    const callbacks = []
    await subject.proxy.renderChart(subject.response, () => callbacks.push('old'))
    await gate.entered
    await subject.proxy.renderChart(subject.response, () => callbacks.push('successor'))
    await sleep(15)
    const current = subject.proxy.__mapRefreshWitness()
    const loading = refreshSnapshot(subject).resetLoading
    subject.setDiagnosticFailure(true)
    gate.release()
    await sleep(15)
    assert.equal(subject.proxy.__mapRefreshWitness(), current)
    assert.deepEqual(callbacks, ['successor'])
    assert.equal(refreshSnapshot(subject).resetLoading, loading)
    handle.dispose()
    subject.unmount()
    assert.ok(refreshOwners(subject).every(owner => owner.destroyCount === 1))
  })
}
const refreshSummary = collection => ({
  passed: collection.filter(row => row.verdict === 'PASS').length,
  failed: collection.filter(row => row.verdict === 'FAIL').length,
  execution: collection.filter(row => row.verdict === 'EXECUTION_ERROR').length,
  records: collection
})
if (!before && !repairBefore) {
  const contractBytes = await fs.readFile(path.resolve(root, '../../Dashboard/Artifacts/Stage-Plan-SP-007/execution/s049/map-refresh-cases-r001.json'))
  assert.equal(createHash('sha256').update(contractBytes).digest('hex'), 'fe7f9e213917722df9f17ff6bf372fb121dd8388ae734349d101f064aed99a93', 'FROZEN_REFRESH_ADDENDUM_DRIFT')
  const contract = JSON.parse(contractBytes)
  assert.deepEqual(refreshRecords.map(row => row.id), contract.cases.map(row => row.id), 'REFRESH_CASE_ID_OMISSION_OR_ORDER')
}
const refresh = refreshSummary(refreshRecords)
const supplemental = refreshSummary(refreshControls)
console.log(JSON.stringify({ passed, failed, execution, records, map_refresh: refresh, supplemental_controls: supplemental,
  refresh_evidence: '真实SFC/实际map handlers，SDK与DOM具名seam；Promise gate只持有真实draw返回，AST只读暴露myChart。跨G2控制使用显式空返回G2端口，真实G2回归另由原runner承担。'
}, null, 2))
process.exitCode = failed || execution || refresh.failed || refresh.execution || supplemental.failed || supplemental.execution ? 1 : 0
