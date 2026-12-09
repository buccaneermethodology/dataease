import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

const root = process.cwd()
const frontend = path.join(root, 'core/core-frontend')
const require = createRequire(path.join(frontend, 'package.json'))
const { createHarness, extractSfcFunction, clone } = await import(
  pathToFileURL(path.join(frontend, 'tests/quality/s048-lifecycle-save/harness.mjs'))
)
const lodash = await import(pathToFileURL(require.resolve('lodash-es')))
const { build } = require('esbuild')
const rows = []
const harness = await createHarness()
let primary
try {
  const ctx = harness.setup()
  const chart = {
    id: 'chart-target', type: 'table-info', render: 'antv', tableId: 'dataset',
    customFilter: { logic: 'and', items: [{ type: 'item', fieldId: 'city', field: null,
      filterType: 'enum', term: '', value: null, enumValue: ['上海'], subTree: null, valueType: null }] },
    calParams: [{ id: 'p', value: 'old' }],
    customAttr: { basicStyle: { tablePageStyle: 'general' } }
  }
  const element = { id: chart.id, propValue: {} }
  ctx.dv.canvasViewInfo[chart.id] = chart
  const canonical = ctx.dv.canvasViewInfo[chart.id]
  const pasted = { logic: 'and', items: [{ type: 'item', fieldId: 'city', field: null,
    filterType: 'enum', term: '', value: null, enumValue: ['北京'], subTree: null, valueType: null }] }
  const response = { ...clone(chart), data: { value: 'new-data' }, calParams: [{ id: 'p', value: 'new' }] }
  const refs = {
    pasteNodes: { value: [] }, pasteActiveKey: { value: '' },
    chartComponent: { value: { prepareFilterPaste() {} } },
    chartExtRequest: { value: { old: true } }, state: { drillFilters: ['old'] }
  }
  const settlements = []
  const before = {
    filter: clone(canonical.customFilter),
    lifecycle: clone(ctx.dv.querySingleSelectLifecycleState()),
    snapshotTimes: ctx.snapshot.snapshotCacheTimes,
    cache: clone(ctx.snapshot.cacheViewIdInfo)
  }
  let disposeCount = 0
  const snapshotPort = {
    recordSnapshotCache(...args) {
      ctx.snapshot.recordSnapshotCache(...args)
      throw Error('INJECT_AFTER_REAL_SNAPSHOT_WRITE')
    }
  }
  const receive = await extractSfcFunction('src/views/chart/components/views/index.vue', 'receiveFilterPaste', {
    beginMvpPasteObservation: () => 1, settleMvpPasteObservation() {},
    observeMvpPasteQuery() {}, observeMvpPasteResponse() {},
    pasteOperation: null, loading: { value: false }, pasteUnmounted: false,
    view: { value: canonical }, element: { value: element }, curComponent: { value: element },
    editMode: { value: 'edit' }, showPosition: { value: 'canvas' },
    chartViewManager: { getChartView: () => ({ library: 's2' }) },
    ...refs, cloneDeep: lodash.cloneDeep, sameMvpPasteInput: lodash.isEqual,
    filter: () => ({ filter: [] }), pasteGeneration: 0, pasteContextGeneration: 0,
    getMvpFilterSessionToken: () => ({ editSessionId: 1 }), getMvpFilterClipboard: () => ({ revision: 1 }),
    pasteSequence: 0, dvMainStore: ctx.dv, parseJson: x => x,
    getData: async () => ({ ok: true, value: response }),
    prepareMvpCommitDto: lodash.cloneDeep, shallowRef: value => ({ value }),
    nextTick: async () => {
      const node = refs.pasteNodes.value.at(-1)
      node.renderer = {
        component: { marker: 'prepared-renderer' },
        prepareFilterPaste: async () => ({ ok: true, handle: {
          key: node.key, binding: node.binding, instance: { marker: 's2' },
          metadata: { kind: 's2', drillFilters: [], pageInfo: { pageSize: 20 }, publishPure: true },
          dispose() { disposeCount++ }
        } })
      }
    },
    publishingOperationId: null, snapshotStore: snapshotPort,
    emitter: { emit() {} }, eventBus: { emit() {} }
  })
  await receive({ targetId: chart.id, editSessionId: 1, operationId: 1, candidateTree: pasted,
    isCurrent: () => true, resolve: r => settlements.push(r) })
  const after = {
    filter: clone(canonical.customFilter), calParams: clone(canonical.calParams),
    data: clone(ctx.dv.canvasViewDataInfo[chart.id]),
    lifecycle: clone(ctx.dv.querySingleSelectLifecycleState()),
    snapshotTimes: ctx.snapshot.snapshotCacheTimes, cache: clone(ctx.snapshot.cacheViewIdInfo),
    activeKey: refs.pasteActiveKey.value, nodeCount: refs.pasteNodes.value.length,
    disposeCount
  }
  assert.deepEqual(settlements, [{ ok: false, reason: 'paste_failed' }])
  assert.deepEqual(after.filter, pasted)
  assert.equal(after.lifecycle.editGeneration, before.lifecycle.editGeneration + 1)
  assert.equal(after.snapshotTimes, before.snapshotTimes + 1)
  assert.ok(after.activeKey)
  rows.push({ id: 'S049-BASE-PUBLISH-AFTER-SNAPSHOT', contract_verdict: 'valid', execution_verdict: 'ok',
    behavior: 'red', fingerprint: 'FAILED_RESULT_WITH_PUBLISHED_ROOT_AND_EDIT_GENERATION', before, after,
    evidence_layer: '真实Pinia/snapshot与未改写wrapper函数，renderer/API为显式seam' })

  const s2Calls = []
  let throwCancel = true
  const s2 = await extractSfcFunction('src/views/chart/components/views/components/ChartComponentS2.vue', 'prepareFilterPaste', {
    filterPasteBinding: { value: null }, chartComponentUnmounted: false,
    cancelS2Wait: () => { s2Calls.push('cancel'); if (throwCancel) throw Error('INJECT_CANCEL') },
    strictS2Render: null, debounceRender: { cancel: () => s2Calls.push('debounce') },
    clearTimeout: () => s2Calls.push('timer'), timer: null, scrollTimer: null,
    mouseMove: () => s2Calls.push('mouse'),
    myChart: { destroy: () => s2Calls.push('destroy'), facet: { cancelScrollFrame: () => s2Calls.push('frame') } },
    cloneDeep: lodash.cloneDeep, chartData: { value: null }, normalizeChartData: x => x,
    state: { pageInfo: {} }, isError: { value: false }, renderChart: async () => {},
    setTimeout, props: { suffixId: 's2-node' }
  })
  const prepared = await s2({ kind: 'queried', response: { data: {} }, request: { chartExtRequest: {} } },
    { current: { value: { phase: 'candidate' } } }, () => true)
  assert.equal(prepared.ok, true)
  assert.throws(() => prepared.handle.dispose(), /INJECT_CANCEL/)
  throwCancel = false
  prepared.handle.dispose()
  assert.equal(s2Calls.includes('destroy'), false)
  assert.equal(s2Calls.filter(x => x === 'cancel').length, 1)
  rows.push({ id: 'S049-BASE-S2-DISPOSE', contract_verdict: 'valid', execution_verdict: 'ok', behavior: 'red',
    fingerprint: 'DEAD_FLAG_SKIPS_RETRY_AND_LATER_RESOURCES', calls: s2Calls,
    evidence_layer: '原SFC prepare/dispose控制流，第三方资源为受控seam' })

  const cleanupCalls = []
  const editor = {}
  const map = new Map([[editor, [() => { cleanupCalls.push('first'); throw Error('INJECT_OFF') }, () => cleanupCalls.push('second')]]])
  const cleanup = await extractSfcFunction('src/custom-component/rich-text/DeRichTextView.vue', 'cleanupEditor', { documentCleanups: map })
  assert.throws(() => cleanup(editor), /INJECT_OFF/)
  cleanup(editor)
  assert.deepEqual(cleanupCalls, ['first'])
  assert.equal(map.has(editor), false)
  rows.push({ id: 'S049-BASE-RICH-CLEANUP', contract_verdict: 'valid', execution_verdict: 'ok', behavior: 'red',
    fingerprint: 'FIRST_CLEANUP_SKIPS_REST_AND_DROPS_RETRY_REFERENCE', calls: cleanupCalls,
    evidence_layer: '原SFC cleanupEditor函数与显式编辑器seam' })

  const modules = [
    'src/custom-component/filter-copy/mvp-chart-filter-copy.ts',
    'src/custom-component/filter-copy/mvp-chart-filter-paste.ts'
  ]
  const bus = { all: new Map(), on(key, fn) { this.all.set(key, [...(this.all.get(key) || []), fn]) },
    off(key, fn) { this.all.set(key, (this.all.get(key) || []).filter(x => x !== fn)) } }
  for (const relative of modules) {
    const result = await build({
      stdin: { contents: await readFile(path.join(frontend, relative), 'utf8'), resolveDir: frontend, loader: 'ts' },
      bundle: true, write: false, format: 'cjs', platform: 'node',
      define: { 'import.meta.env.DEV': 'false', 'import.meta.env.VITE_FILTER_COPY_DEV_VALIDATION': '"false"' },
      plugins: [{ name: 'strict-boundaries', setup(b) {
        b.onResolve({ filter: /^@\// }, args => {
          if (!['@/hooks/web/useEmitt', '@/views/visualized/data/dataset/options.js'].includes(args.path))
            throw Error('UNKNOWN_IMPORT:' + args.path)
          return { path: args.path, namespace: 'boundary' }
        })
        b.onLoad({ filter: /.*/, namespace: 'boundary' }, args => ({ loader: 'js', contents:
          args.path === '@/hooks/web/useEmitt' ? 'export const useEmitt=()=>({emitter:globalThis.__s049Bus})' :
            'export const textOptions=[],dateOptions=[],valueOptions=[]' }))
      } }]
    })
    const output = path.join(harness.scope.temp, path.basename(relative) + '.cjs')
    await writeFile(output, result.outputFiles[0].text)
    const busDescriptor = Object.getOwnPropertyDescriptor(globalThis, '__s049Bus')
    globalThis.__s049Bus = bus
    try {
      const api = require(output)
      if (relative.endsWith('-copy.ts')) {
        assert.equal(api.checkMvpFilterTree(pasted, [{ id: 'city', deType: 0 }]), null)
        const calls = []
        const a = api.subscribeMvpFilterClipboard(() => { calls.push('first'); throw Error('INJECT_LISTENER') })
        const b = api.subscribeMvpFilterClipboard(() => calls.push('second'))
        try {
          assert.throws(() => api.invalidateMvpFilterSession(), /INJECT_LISTENER/)
          assert.deepEqual(calls, ['first'])
          assert.equal(api.getMvpFilterClipboard(), null)
          rows.push({ id: 'S049-BASE-CLIPBOARD-NOTIFY', contract_verdict: 'valid', execution_verdict: 'ok', behavior: 'red',
            fingerprint: 'LISTENER_ABORTS_NOTIFICATION_AFTER_IDENTITY_INVALIDATED', calls,
            evidence_layer: '真实clipboard模块与受控订阅者，未执行真实登出' })
        } finally { a(); b() }
      } else {
        const stop = api.subscribeMvpPasteReceivers(() => { throw Error('INJECT_RECEIVER_LISTENER') })
        try {
          assert.throws(() => api.registerMvpPasteReceiver('target', () => {}), /INJECT_RECEIVER_LISTENER/)
          assert.equal(api.hasMvpPasteReceiver('target'), true)
          rows.push({ id: 'S049-BASE-RECEIVER-NOTIFY', contract_verdict: 'valid', execution_verdict: 'ok', behavior: 'red',
            fingerprint: 'RECEIVER_REGISTERED_WITHOUT_RETURNED_UNREGISTER',
            evidence_layer: '真实receiver模块与显式mitt等价最小bus边界' })
        } finally { stop(); bus.all.clear() }
      }
      delete require.cache[require.resolve(output)]
    } finally {
      if (busDescriptor) Object.defineProperty(globalThis, '__s049Bus', busDescriptor)
      else delete globalThis.__s049Bus
    }
  }
} catch (error) {
  primary = error
} finally {
  await harness.cleanup()
}
if (primary) throw primary
const report = { schema_version: 's049_design_probe_v1', producer: 'design', rows,
  cleanup: harness.scope.report, claim_ceiling: '设计隔离受控故障基线，未证明真实库抛错/浏览器/权限/业务数据库或独立验收' }
await writeFile(new URL('./baseline-result-r001.json', import.meta.url), JSON.stringify(report, null, 2) + '\n')
console.log(JSON.stringify({ execution: 'ok', behavior_red: rows.length, cleanup: report.cleanup }))
