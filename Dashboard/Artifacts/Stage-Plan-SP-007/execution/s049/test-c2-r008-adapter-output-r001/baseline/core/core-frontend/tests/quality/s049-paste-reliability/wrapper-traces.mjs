import assert from 'node:assert/strict'
import { createControlledClock } from './controlled-clock.mjs'
import {
  evaluatePredicates,
  recordPredicateCheck,
  observeCleanupCallback
} from './observation-evidence.mjs'
import { cloneDeep } from 'lodash-es'
import { createRequire } from 'node:module'
import path from 'node:path'
import { readFile } from 'node:fs/promises'
import { frontend, canonicalSha, sha } from './registry.mjs'
import { createStoreHarness, drain } from './harness.mjs'
import {
  instrumentCleanupInspection,
  instrumentRetirementCalls,
  createRetirementInspection,
  retirementInspectionBridge
} from './resource-harness.mjs'

const require = createRequire(path.join(frontend, 'package.json'))
const { parse: parseAst } = require('@babel/parser')
const { parse: parseSfc } = require('@vue/compiler-sfc')
const { parse: parseTemplate, compile: compileTemplate } = require('@vue/compiler-dom')
const clone = value => cloneDeep(value)
const same = (left, right) => {
  try {
    assert.deepEqual(left, right)
    return true
  } catch {
    return false
  }
}
const walk = (node, visit, ancestors = []) => {
  if (!node || typeof node !== 'object') return
  visit(node, ancestors)
  for (const [key, value] of Object.entries(node)) {
    if (['loc', 'start', 'end', 'extra'].includes(key)) continue
    if (Array.isArray(value)) for (const child of value) walk(child, visit, [...ancestors, node])
    else if (value && typeof value === 'object') walk(value, visit, [...ancestors, node])
  }
}

// Every injected expression retains its original source body and result. These seams
// observe/throw around an existing expression, and supply no rollback implementation.
export function createInstrumentation() {
  const anchors = []
  const transform = (relative, raw) => {
    const originalSha = sha(raw)
    if (
      relative.endsWith('/mvp-filter-paste-cleanup.ts') ||
      relative.endsWith('/views/index.vue') ||
      relative.endsWith('/FilterPasteRenderer.vue')
    ) {
      const script = relative.endsWith('.vue') ? parseSfc(raw).descriptor.scriptSetup : null
      const observed = instrumentRetirementCalls(script?.content ?? raw, retirementInspectionBridge)
      raw = script
        ? raw.slice(0, script.loc.start.offset) + observed + raw.slice(script.loc.end.offset)
        : observed
    }
    if (relative.endsWith('/mvp-filter-paste-cleanup.ts'))
      return instrumentCleanupInspection(raw, relative, {
        captureScope: 'globalThis.__s049Harness.captureCleanupScope',
        observeTransition: 'globalThis.__s049Harness.observeCleanupTransition',
        observeItemEntry: 'globalThis.__s049Harness.observeCleanupItemEntry'
      })
    if (relative.endsWith('/mvp-filter-paste-coordinator.ts')) {
      const ast = parseAst(raw, { sourceType: 'module', plugins: ['typescript'] })
      const edits = []
      walk(ast, node => {
        if (node.type !== 'CallExpression' || node.callee.type !== 'MemberExpression') return
        const member = node.callee
        let replacement, site
        if (
          member.object.name === 'Reflect' &&
          ['set', 'deleteProperty'].includes(member.property.name) &&
          node.arguments[0]?.type === 'MemberExpression' &&
          node.arguments[0].property.name === 'target'
        ) {
          const entry = raw.slice(node.arguments[0].object.start, node.arguments[0].object.end)
          replacement = `globalThis.__s049Harness.restoreOperation(${entry},()=>(${raw.slice(
            node.start,
            node.end
          )}))`
          site = 'journal-restore'
        } else if (member.property.name === 'apply' && member.object.name === 'step') {
          replacement = `globalThis.__s049Harness.applyPreparedStep(step,()=>(${raw.slice(
            node.start,
            node.end
          )}))`
          site = 'prepared-step-apply'
        }
        if (replacement) {
          edits.push({ start: node.start, end: node.end, replacement })
          anchors.push({
            path: 'core/core-frontend/' + relative,
            source_sha256: originalSha,
            site,
            expression: raw.slice(node.start, node.end)
          })
        }
      })
      for (const edit of edits.sort((a, b) => b.start - a.start))
        raw = raw.slice(0, edit.start) + edit.replacement + raw.slice(edit.end)
      return raw
    }
    if (
      ![
        'src/views/chart/components/views/index.vue',
        'src/store/modules/data-visualization/dvMain.ts',
        'src/store/modules/data-visualization/snapshot.ts',
        'src/custom-component/filter-copy/query-single-select-session.ts'
      ].includes(relative)
    )
      return raw
    if (relative.endsWith('query-single-select-session.ts')) {
      const ast = parseAst(raw, { sourceType: 'module', plugins: ['typescript'] })
      let owner
      walk(ast, node => {
        if (
          node.type === 'VariableDeclarator' &&
          node.id.name === 'createQuerySingleSelectLifecycleOwner'
        )
          owner = node.init
      })
      assert.ok(owner, 'OWNER_FACTORY_ANCHOR')
      const returns = owner.body.body.filter(
        node => node.type === 'ReturnStatement' && node.argument?.type === 'ObjectExpression'
      )
      assert.equal(returns.length, 1, 'OWNER_INSPECTION_RETURN_ANCHOR')
      const offset = returns[0].start
      const edits = [
        {
          start: offset,
          end: offset,
          replacement:
            `globalThis.__s049Harness.ownerInspect=()=>clone({session,pending:[...pending.values()],unknown:[...unknown.values()],saveSequence,overlappingScopes:[...overlappingScopes],archivedAcks:[...archivedAcks],externalEditVersion,saveFactsVersion});\n` +
            `globalThis.__s049Harness.ownerEditInspect=token=>{const edit=token&&pasteEdits.get(token);return edit?{ownDelta:edit.ownDelta,consumed:edit.consumed,active:edit.active,sameOwner:edit.owner===session}:null};\n`
        }
      ]
      walk(owner, (node, ancestors) => {
        if (
          node.type === 'VariableDeclarator' &&
          node.id.name === 'markDocumentEdited' &&
          node.init?.body?.type === 'BlockStatement'
        ) {
          const body = node.init.body
          edits.push({
            start: body.start,
            end: body.end,
            replacement: `{return globalThis.__s049Harness.observeOwnerMark(token,()=>${raw.slice(
              body.start,
              body.end
            )})}`
          })
        }
        const method = ancestors.find(
          parent =>
            parent.type === 'ObjectMethod' && parent.key.name === 'withFilterPasteDocumentEdit'
        )
        if (
          method &&
          node.type === 'CallExpression' &&
          node.callee.name === 'run' &&
          node.arguments[0]?.name === 'token'
        )
          edits.push({
            start: node.start,
            end: node.end,
            replacement: `globalThis.__s049Harness.observeOwnerEditRun(token,()=>(${raw.slice(
              node.start,
              node.end
            )}))`
          })
        if (method && node.type === 'CallExpression' && node.callee.name === 'markDocumentEdited')
          edits.push({
            start: node.start,
            end: node.end,
            replacement: `globalThis.__s049Harness.writeOperation('W18',()=>(${raw.slice(
              node.start,
              node.end
            )}))`
          })
        if (
          method &&
          node.type === 'ReturnStatement' &&
          node.argument?.type === 'ObjectExpression' &&
          node.argument.properties.some(property => property.key?.name === 'ownerRestored')
        )
          edits.push({
            start: node.argument.start,
            end: node.argument.end,
            replacement: `globalThis.__s049Harness.observeOwnerEditResult(${raw.slice(
              node.argument.start,
              node.argument.end
            )})`
          })
      })
      anchors.push({
        path: 'core/core-frontend/' + relative,
        source_sha256: originalSha,
        site: 'owner-inspection-and-token',
        offset
      })
      for (const edit of edits.sort((a, b) => b.start - a.start))
        raw = raw.slice(0, edit.start) + edit.replacement + raw.slice(edit.end)
      return raw
    }
    const isWrapper = relative.endsWith('.vue')
    const script = isWrapper ? parseSfc(raw).descriptor.scriptSetup : null
    const code = script?.content ?? raw
    const offset = script?.loc.start.offset ?? 0
    const ast = parseAst(code, { sourceType: 'module', plugins: ['typescript'] })
    const receive = []
    if (isWrapper)
      walk(ast, node => {
        if (node.type !== 'VariableDeclarator' || !node.init) return
        const requestEntry = node.init.params?.some(
          parameter =>
            parameter.typeAnnotation?.typeAnnotation?.type === 'TSTypeReference' &&
            parameter.typeAnnotation.typeAnnotation.typeName.name === 'FilterPasteRequest'
        )
        if (node.id.name === 'receiveFilterPaste' || requestEntry) receive.push(node.init)
      })
    let usesJournal = false
    if (isWrapper)
      walk(ast, node => {
        if (node.type === 'CallExpression' && node.callee.name === 'adoptPreparedFilterPaste')
          usesJournal = true
      })
    const replacements = []
    const seen = new Map()
    const add = (node, site, kind = 'writeOperation') => {
      const original = code.slice(node.start, node.end)
      replacements.push({
        start: node.start + offset,
        end: node.end + offset,
        wrap: inner => `globalThis.__s049Harness.${kind}(${JSON.stringify(site)},()=>(${inner}))`
      })
      anchors.push({
        path: 'core/core-frontend/' + relative,
        source_sha256: originalSha,
        site,
        expression: original,
        offset: node.start + offset
      })
      seen.set(site, (seen.get(site) || 0) + 1)
    }
    walk(isWrapper ? receive : ast, node => {
      if (node.type === 'AssignmentExpression') {
        const left = code.slice(node.left.start, node.left.end)
        let site
        if (isWrapper && !usesJournal) {
          site = {
            'canonicalView.customFilter': 'W01',
            'node.binding.current.value': 'W02',
            'chartExtRequest.value': 'W03',
            'state.drillFilters': 'W07',
            'canonicalElement.propValue.innerType': 'W09',
            'canonicalElement.propValue.render': 'W10',
            'pasteActiveKey.value': 'W16',
            'chartComponent.value': 'W17'
          }[left]
          if (left === 'canonicalView.curFields') site = seen.has('W08') ? 'W11' : 'W08'
          if (left === 'pasteOperation' && node.right.type === 'NullLiteral' && !seen.has('W21'))
            site = 'W21'
          if (
            left === 'pasteNodes.value' &&
            node.right.type === 'ArrayExpression' &&
            node.right.elements.length === 1
          )
            site = 'W22'
        } else if (relative.endsWith('dvMain.ts')) {
          site = {
            'this.lastViewRequestInfo[viewId]': 'W04',
            'this.canvasViewDataInfo[viewId]': 'W05',
            "this.canvasViewInfo[viewId]['calParams']": 'W06',
            'this.canvasViewOriginDataInfo[viewId]': 'W12',
            'this.pureCanvasViewDataInfo[viewId]': 'W13',
            'this.canvasViewInfo[viewId].pageInfo': 'W14',
            'this.canvasViewInstanceInfo[viewId]': 'W15'
          }[left]
        }
        if (
          !isWrapper &&
          relative.endsWith('snapshot.ts') &&
          left === 'this.cacheViewIdInfo.snapshotCacheViewCalc'
        )
          site = 'W19'
        if (site) add(node, site)
      }
      if (
        relative.endsWith('dvMain.ts') &&
        node.type === 'CallExpression' &&
        code.slice(node.callee.start, node.callee.end) ===
          'querySingleSelectLifecycle.markDocumentEdited'
      )
        add(node, 'W18')
      if (
        relative.endsWith('snapshot.ts') &&
        node.type === 'CallExpression' &&
        code.slice(node.callee.start, node.callee.end) ===
          'this.cacheViewIdInfo.snapshotCacheViewCalc.push'
      )
        add(node, 'W19')
      if (
        relative.endsWith('snapshot.ts') &&
        node.type === 'UpdateExpression' &&
        code.slice(node.argument.start, node.argument.end) === 'this.snapshotCacheTimes'
      )
        add(node, 'W20')
      if (
        isWrapper &&
        node.type === 'MemberExpression' &&
        code.slice(node.start, node.end) === 'ready.handle.metadata'
      )
        add(node, 'renderer-metadata', 'observeMetadata')
      if (
        isWrapper &&
        node.type === 'CallExpression' &&
        node.callee.type === 'MemberExpression' &&
        node.callee.object.name === 'Reflect' &&
        node.callee.property.name === 'set' &&
        node.arguments[0]?.name === 'target' &&
        node.arguments[1]?.name === 'key'
      ) {
        replacements.push({
          start: node.start + offset,
          end: node.end + offset,
          wrap: inner =>
            `globalThis.__s049Harness.writeOperation(globalThis.__s049Harness.writeSite(id),()=>(${inner}))`
        })
        anchors.push({
          path: 'core/core-frontend/' + relative,
          source_sha256: originalSha,
          site: 'prepared-write-setter',
          expression: code.slice(node.start, node.end)
        })
      }
      if (isWrapper && node.type === 'CallExpression') {
        const expression = code.slice(node.start, node.end)
        const points = {
          'cloneDeep(canonicalView)': 'candidate-view-clone',
          'cloneDeep(canonicalElement)': 'candidate-element-clone',
          'cloneDeep(request.candidateTree)': seen.has('candidate-tree-clone')
            ? 'publish-tree-clone'
            : 'candidate-tree-clone',
          'filter(false, false)': 'filter-read',
          'prepareMvpCommitDto(response, canonicalView)': 'prepare-dto'
        }
        let point = points[expression]
        if (expression === 'cloneDeep(canonicalView)' && !seen.has('view-clone'))
          point = 'view-clone'
        if (expression === 'cloneDeep(canonicalElement)' && !seen.has('element-clone'))
          point = 'element-clone'
        if (expression === 'cloneDeep(filter(false, false))') point = 'context-clone'
        // Nested expressions are left to their outer point so replacements never overlap.
        if (point) add(node, point, 'point')
      }
    })
    const apply = (start, end, edits) => {
      const ordered = [...edits].sort(
        (left, right) => left.start - right.start || right.end - left.end
      )
      let text = '',
        cursor = start
      while (ordered.length) {
        const outer = ordered.shift()
        assert.ok(
          outer.start >= cursor && outer.end <= end,
          'OVERLAPPING_INSTRUMENTATION:' + relative
        )
        const nested = []
        while (ordered.length && ordered[0].start < outer.end) {
          const child = ordered.shift()
          assert.ok(child.end <= outer.end, 'CROSSING_INSTRUMENTATION')
          nested.push(child)
        }
        text += raw.slice(cursor, outer.start) + outer.wrap(apply(outer.start, outer.end, nested))
        cursor = outer.end
      }
      return text + raw.slice(cursor, end)
    }
    raw = apply(0, raw.length, replacements)
    return raw
  }
  return { transform, anchors }
}

function rendererHost(api) {
  return api.createRenderer({
    createElement: type => ({ type, children: [] }),
    insert(node, parent) {
      parent.children?.push(node)
    },
    remove() {
      return undefined
    },
    createText: text => ({ text }),
    createComment: () => ({}),
    setText() {
      return undefined
    },
    setElementText() {
      return undefined
    },
    patchProp() {
      return undefined
    },
    parentNode: () => null,
    nextSibling: () => null
  })
}

function initializeWrapperDocument(fixture, { api, dv }) {
  const chart = {
    ...clone(fixture.chart),
    customFilter: clone(fixture.old_filter),
    calParams: clone(fixture.old_calParams),
    chartExtRequest: {},
    drillFields: [],
    customStyle: { text: { show: false, fontFamily: 'Arial', fontSize: 12, hPosition: 'left' } },
    ...clone(fixture.chart)
  }
  const element = api.reactive({
    id: chart.id,
    component: 'UserView',
    canvasId: 'canvas-main',
    style: { width: 640, height: 360 },
    multiDimensional: { x: 0, y: 0, z: 0 },
    propValue: { innerType: 'old', render: 'old', urlList: [] },
    linkageFilters: [],
    outerParamsFilters: [],
    webParamsFilters: []
  })
  dv.canvasViewInfo[chart.id] = chart
  dv.canvasViewDataInfo[chart.id] = clone(fixture.old_data)
  dv.canvasViewInfo[fixture.other_chart.id] = clone(fixture.other_chart)
  dv.setComponentData([element])
  dv.setCurComponent({ component: element, index: 0 })
  dv.setEditMode('edit')
  const canonical = dv.canvasViewInfo[chart.id]
  return { chart, element, canonical }
}

export async function createWrapperHarness(fixture, options = {}) {
  const instrumentation = createInstrumentation()
  const retirementInspection = createRetirementInspection()
  const store = await createStoreHarness(fixture, {
    ...options,
    beforeInitialValidation: async context => {
      Object.assign(context.port, retirementInspection.port)
      context.port.wrapperDocument = initializeWrapperDocument(fixture, context)
      await options.beforeInitialValidation?.(context)
    },
    instrumentSource: (relative, raw) => {
      const transformed = instrumentation.transform(relative, raw)
      return options.instrumentSource
        ? options.instrumentSource(relative, transformed)
        : transformed
    }
  })
  const { api, dv, snapshot, port } = store
  let primary
  try {
    const { chart, element, canonical } = port.wrapperDocument
    const props = api.reactive({
      view: canonical,
      element,
      showPosition: 'canvas',
      scale: 1,
      suffixId: 'common',
      fontFamily: 'Arial',
      commonParams: {},
      active: true,
      searchCount: 0,
      disabled: false,
      themes: 'light'
    })
    const signals = [],
      vueErrors = []
    let state
    options.beforeMount?.({ store, canonical, element })
    const app = rendererHost(api).createApp({
      setup() {
        state = api.Wrapper.setup(props, {
          expose() {
            return undefined
          },
          emit: (...values) => signals.push(values)
        })
        return () => api.h('div')
      }
    })
    app.config.errorHandler = error => vueErrors.push(error)
    app.config.warnHandler = () => {
      return undefined
    }
    store.scope.mount(app, { children: [] })
    state.queryDataDebounced.cancel()
    state.loading.value = false
    api.syncMvpFilterSession('resource', true, ['synthetic-only'])
    assert.equal(
      api.copyMvpChartFilter(
        {
          tableId: fixture.dataset_id,
          fields: fixture.fields,
          fieldsReady: true,
          tree: fixture.copied_filter
        },
        true,
        'allow'
      ),
      null,
      'WRAPPER_CLIPBOARD_FIXTURE'
    )
    const token = api.getMvpFilterSessionToken()
    const queries = [],
      settlements = [],
      rawSettlements = [],
      children = [],
      writes = [],
      timerSchedule = [],
      timerScheduleDetails = [],
      markCalls = [],
      ownerMarkEvents = [],
      ownerEditRuns = [],
      ownerEditResults = [],
      preparedStepEvents = [],
      guardEvents = []
    const observedOwnTokens = []
    const ownTokenIds = new WeakMap()
    let tokenSequence = 0,
      rendererMetadata,
      restoringWrite
    const stopMarks = dv.$onAction(({ name, args, after }) => {
      if (name === 'markQuerySingleSelectDocumentEdited') {
        const record = {
          args: clone(args),
          opaque_token_id:
            args[0] && typeof args[0] === 'object' ? ownTokenIds.get(args[0]) ?? null : null,
          argument_kind:
            args.length === 0
              ? 'no_argument'
              : args[0] === undefined
              ? 'explicit_undefined'
              : 'object_or_value'
        }
        markCalls.push(record)
        after(result => {
          record.result = result
        })
      }
    })
    let current = true,
      candidate,
      factory
    const active = api.markRaw({
      prepareFilterPaste() {
        throw Error('ACTIVE_RENDERER_SHOULD_NOT_PREPARE')
      },
      canPrepareFilterPaste: () => fixture.features.map_prewarmed,
      calcData() {
        return undefined
      },
      renderChart() {
        return undefined
      },
      trackMenu: []
    })
    state.chartComponent.value = active
    const { createRendererHarness } = await import('./resource-harness.mjs')
    // Preload an actual SFC factory before the original nextTick candidate mount.
    const seed = {
      current: api.shallowRef({ phase: 'candidate', view: clone(chart), element: clone(element) })
    }
    factory = await createRendererHarness({
      storeHarness: store,
      fixture,
      binding: seed,
      key: 'preload-only',
      options: { deferMount: true, fault: options.rendererFault, ...options.rendererOptions }
    })
    assert.equal(typeof factory.mount, 'function', 'RENDERER_FACTORY_SYNC_MOUNT_REQUIRED')
    const initialHydration = []
    const fillInitial = (target, defaults, prefix) => {
      for (const [key, value] of Object.entries(defaults)) {
        const field = prefix + '.' + key
        if (!Object.hasOwn(target, key)) {
          target[key] = clone(value)
          initialHydration.push(field)
        } else if (
          target[key] &&
          value &&
          typeof target[key] === 'object' &&
          typeof value === 'object' &&
          !Array.isArray(target[key]) &&
          !Array.isArray(value)
        )
          fillInitial(target[key], value, field)
      }
    }
    fillInitial(canonical, seed.current.value.view, 'canonical')
    fillInitial(element, seed.current.value.element, 'element')

    const legacyTemplateSources = []
    const oldFactories = [],
      oldChildren = [],
      oldDisposals = [],
      cleanupReports = []
    const cleanupReportReaders = new Set()
    const oldCount = options.oldCount || 1
    const oldNodes = []
    for (let index = 0; index < oldCount; index++) {
      const oldKey = 'old-renderer-' + index
      const oldBinding = {
        current: api.shallowRef({ phase: 'candidate', view: clone(chart), element: clone(element) })
      }
      const oldFactory = await createRendererHarness({
        storeHarness: store,
        fixture,
        binding: oldBinding,
        key: oldKey,
        options: { deferMount: true, ...options.oldRendererOptions }
      })
      oldFactories.push(oldFactory)
      const oldChild = oldFactory.mount({ binding: oldBinding, key: oldKey })
      oldChildren.push(oldChild)
      const oldInput =
        fixture.query.kind === 'static-picture'
          ? { kind: 'static-picture', local: clone(chart) }
          : {
              kind: 'queried',
              request: clone(chart),
              response: { ...clone(chart), data: clone(fixture.old_data), drillFilters: [] }
            }
      const oldReady = await oldChild.prepare(oldInput, () => true)
      assert.equal(
        oldReady.ok,
        true,
        'OLD_RENDERER_FIXTURE_NOT_READY:' +
          fixture.selector +
          ':' +
          oldReady.reason +
          ':' +
          oldChild.error()?.message
      )
      oldChild.handle = oldReady.handle
      const originalDispose = oldReady.handle.dispose
      if (typeof originalDispose.cleanupReport === 'function')
        cleanupReportReaders.add(() => originalDispose.cleanupReport())
      const dispatchDispose = function (...args) {
        oldDisposals.push(index)
        options.onOldDispose?.(index)
        return originalDispose.apply(this, args)
      }
      if (typeof originalDispose.cleanupReport === 'function')
        Object.defineProperty(dispatchDispose, 'cleanupReport', {
          value: () => originalDispose.cleanupReport()
        })
      oldReady.handle.dispose = observeCleanupCallback(dispatchDispose, returned => {
        if (returned && typeof returned === 'object' && !Array.isArray(returned))
          cleanupReports.push(returned)
      })
      oldBinding.current.value = { phase: 'active', view: canonical, element }
      oldNodes.push({
        key: oldKey,
        binding: oldBinding,
        handle: oldReady.handle,
        renderer: api.markRaw({
          component: oldChild.component,
          prepareFilterPaste: oldChild.component.prepareFilterPaste
        })
      })
    }
    state.pasteNodes.value = oldNodes
    state.pasteActiveKey.value = oldNodes[0].key
    state.chartComponent.value = oldChildren[0].component
    options.afterMount?.({ store, state, canonical, element })
    const mountedNodes = new Map(oldNodes.map((node, index) => [node, oldChildren[index]]))
    const stop = api.watch(
      () => state.pasteNodes.value,
      nodes => {
        for (const [mountedNode, mountedChild] of mountedNodes) {
          if (!nodes.includes(mountedNode)) {
            mountedNodes.delete(mountedNode)
            api.queuePostFlushCb(() => mountedChild.unmount())
          }
        }

        const node = nodes.find(
          value => value.binding.current.value.phase === 'candidate' && !value.renderer
        )
        if (!node) return
        candidate = node
        let thinState
        const wrapDefinition = definition => ({
          props: definition.props,
          setup(childProps, context) {
            let exposed
            const thinProps = api.shallowReactive({
              binding: node.binding,
              suffixId: node.key,
              scale: 1,
              showPosition: 'canvas',
              fontFamily: 'Arial',
              themes: 'light',
              commonParams: {},
              active: false,
              drillLength: 0,
              editMode: 'edit',
              disabled: false,
              dynamicAreaId: ''
            })
            const thin = api.Thin.setup(thinProps, {
              expose: value => {
                exposed = value
              },
              emit: (...args) => signals.push(args)
            })
            thinState = thin
            context.expose({
              ...exposed,
              get __c2Snapshot() {
                return thin.component.value?.__c2Snapshot
              }
            })
            const actualDefinition = options.mountRenderFault
              ? {
                  ...definition,
                  setup(props, context) {
                    const render = definition.setup(props, context)
                    assert.equal(typeof render, 'function', 'ORIGINAL_SFC_RENDER_FUNCTION')
                    return (...args) => {
                      options.mountRenderFault()
                      return render(...args)
                    }
                  }
                }
              : definition
            return () =>
              api.h(actualDefinition, {
                ...childProps,
                ref: instance => {
                  thin.component.value = instance
                  if (instance) options.onActualChild?.(instance)
                }
              })
          }
        })
        const child = factory.mount({ binding: node.binding, key: node.key, wrapDefinition })
        children.push(child)
        mountedNodes.set(node, child)
        child.thinState = thinState
        options.onCandidateMount?.(child)
        node.renderer = api.markRaw({
          get component() {
            return child.component.component
          },
          prepareFilterPaste: async (...args) => {
            options.onPrepare?.(child)
            child.isCurrent = args[2]
            let ready, preparedInput
            try {
              preparedInput = child.hydrateInput(args[0])
              ready = await child.component.prepareFilterPaste(preparedInput, args[1], args[2])
            } catch (error) {
              child.prepareError = { message: error.message, stack: error.stack }
              throw error
            }
            if (ready.ok) {
              child.handle = ready.handle
              child.rendererComponentIdentity = child.component?.component
              child.handleDisposals = 0
              const dispose = ready.handle.dispose
              if (typeof dispose.cleanupReport === 'function')
                cleanupReportReaders.add(() => dispose.cleanupReport())
              const dispatchDispose = function (...args) {
                child.handleDisposals++
                return dispose.apply(this, args)
              }
              if (typeof dispose.cleanupReport === 'function')
                Object.defineProperty(dispatchDispose, 'cleanupReport', {
                  value: () => dispose.cleanupReport()
                })
              ready.handle.dispose = observeCleanupCallback(dispatchDispose, returned => {
                if (returned && typeof returned === 'object' && !Array.isArray(returned))
                  cleanupReports.push(returned)
              })
            }
            return options.readyTransform
              ? options.readyTransform(ready, { input: preparedInput, child })
              : ready
          }
        })
      },
      { flush: 'sync' }
    )
    port.getData = async (input, queryOptions) => {
      queries.push({ input: clone(input), options: clone(queryOptions) })
      const response = {
        ...clone(input),
        data: clone(fixture.prepared_data),
        drillFilters: clone(fixture.metadata.drillFilters),
        calParams: [{ id: 'p', value: 'server' }]
      }
      if (options.query) return options.query(input, response)
      return { ok: true, value: response }
    }
    const roleSites = {
      customFilter: 'W01',
      binding: 'W02',
      chartExtRequest: 'W03',
      lastRequest: 'W04',
      data: 'W05',
      calParams: 'W06',
      drillFilters: 'W07',
      innerType: 'W09',
      render: 'W10',
      origin: 'W12',
      pure: 'W13',
      pageInfo: 'W14',
      instance: 'W15',
      activeKey: 'W16',
      component: 'W17',
      snapshotCalc: 'W19',
      snapshotTimes: 'W20',
      operation: 'W21',
      nodes: 'W22'
    }
    port.writeSite = id => {
      if (id === 'curFields') {
        assert.ok(
          ['rich-text', 'picture-group'].includes(rendererMetadata?.kind),
          'CUR_FIELDS_ACTUAL_RENDERER_KIND'
        )
        return rendererMetadata.kind === 'rich-text' ? 'W08' : 'W11'
      }
      assert.ok(Object.hasOwn(roleSites, id), 'UNKNOWN_PRODUCTION_WRITE_RESPONSIBILITY:' + id)
      return roleSites[id]
    }
    port.observeMetadata = (_site, operation) => {
      const value = operation()
      rendererMetadata = value
      return value
    }
    port.applyPreparedStep = (step, operation) => {
      preparedStepEvents.push({
        writes: step.writes.map(write => ({
          role: write.id,
          key: String(write.key),
          persistent: write.persistent === true
        }))
      })
      return operation()
    }
    port.observeGuard = (site, operation) => {
      const value = operation()
      guardEvents.push({ site, value })
      return value
    }
    const compensationAttempts = new Map()
    port.restoreOperation = (write, operation) => {
      const previous = restoringWrite
      const site = port.writeSite(write.id)
      const attempt = (compensationAttempts.get(site) || 0) + 1
      compensationAttempts.set(site, attempt)
      restoringWrite = { site, attempt, role: write.id, compensation: true }
      try {
        return port.writeOperation(site, operation)
      } finally {
        restoringWrite = previous
      }
    }
    port.writeOperation = (site, operation) => {
      const context = {
        store,
        state,
        canonical,
        element,
        compensation: !!restoringWrite,
        attempt: restoringWrite?.attempt,
        role: restoringWrite?.role
      }
      const compensation = restoringWrite && { ...restoringWrite, stage: 'before' }
      if (compensation) writes.push(compensation)
      try {
        options.onWrite?.(site, 'before', context)
        const value = operation()
        if (compensation) {
          compensation.stage = 'after'
          compensation.returned = true
        } else writes.push({ site, stage: 'after' })
        options.onWrite?.(site, 'after', context)
        return value
      } catch (error) {
        if (compensation) {
          compensation.error = error.message
          compensation.returned = false
        }
        throw error
      }
    }
    port.observeOwnerEditRun = (token, operation) => {
      assert.ok(token && typeof token === 'object', 'OWNER_EDIT_TOKEN_NOT_OPAQUE_OBJECT')
      if (!ownTokenIds.has(token)) ownTokenIds.set(token, ++tokenSequence)
      observedOwnTokens.push(token)
      const record = {
        token_id: ownTokenIds.get(token),
        before_owner: clone(dv.querySingleSelectLifecycleState()),
        before_edit: port.ownerEditInspect(token)
      }
      ownerEditRuns.push(record)
      try {
        const value = operation()
        record.callback_result = {
          succeeded: value.succeeded,
          restored: value.restored,
          documentChanged: value.documentChanged,
          residualOwnDocumentState: value.residualOwnDocumentState,
          currentRoot: value.currentRoot,
          outcome: clone(value.value),
          errors: value.errors?.map(error => ({ name: error?.name, message: error?.message }))
        }
        record.error_identities_distinct =
          value.errors?.length > 1 ? new Set(value.errors).size === value.errors.length : null
        return value
      } finally {
        record.after_edit = port.ownerEditInspect(token)
        record.after_owner = clone(dv.querySingleSelectLifecycleState())
      }
    }
    port.observeOwnerEditResult = value => {
      ownerEditResults.push({
        ...clone(value),
        owner_after: clone(dv.querySingleSelectLifecycleState())
      })
      return value
    }
    port.observeOwnerMark = (token, operation) => {
      const editBefore = port.ownerEditInspect?.(token)
      const record = {
        token_id: token && typeof token === 'object' ? ownTokenIds.get(token) ?? null : null,
        argument_is_undefined: token === undefined,
        before_owner: clone(dv.querySingleSelectLifecycleState()),
        before_edit: editBefore
      }
      ownerMarkEvents.push(record)
      try {
        const value = operation()
        record.result = value
        return value
      } finally {
        record.after_owner = clone(dv.querySingleSelectLifecycleState())
        record.after_edit = port.ownerEditInspect?.(token)
        record.own_token_consumed =
          record.token_id !== null &&
          editBefore?.active === true &&
          editBefore.consumed === false &&
          record.after_edit?.consumed === true &&
          record.after_edit.ownDelta === editBefore.ownDelta + 1
      }
    }
    port.point = (site, operation) => {
      options.onPoint?.(site)
      return operation()
    }
    const emit = port.emitter.emit.bind(port.emitter)
    port.emitter.emit = (key, value) => {
      if (key === 'paste-chart-filter-' + chart.id) {
        const resolve = value.resolve
        value = {
          ...value,
          resolve: result => {
            rawSettlements.push(clone(result))
            return resolve(result)
          }
        }
      }
      return emit(key, value)
    }
    const trackedTimeout = globalThis.setTimeout
    const trackedClearTimeout = globalThis.clearTimeout
    globalThis.setTimeout = (fn, ms, ...args) => {
      timerSchedule.push(ms)
      if (options.clock?.controls(ms)) {
        timerScheduleDetails.push({ requested_ms: ms, clock_domain: 'controlled-safety-deadline' })
        return options.clock.schedule(fn, ms, 'wrapper-request-or-thin', ...args)
      }
      const actualDelay =
        options.clockScale && (ms >= 10000 || ms === 500)
          ? ms * options.clockScale
          : ms >= 15000
          ? 1500
          : ms
      timerScheduleDetails.push({ requested_ms: ms, host_delay_ms: actualDelay })
      return trackedTimeout(fn, actualDelay, ...args)
    }
    if (options.clock)
      globalThis.clearTimeout = timer =>
        options.clock.owns(timer) ? options.clock.clear(timer) : trackedClearTimeout(timer)
    const request = {
      operationId: 1,
      targetId: chart.id,
      editSessionId: token.editSessionId,
      candidateTree: clone(fixture.copied_filter),
      isCurrent: () => current,
      resolve: result => settlements.push(clone(result))
    }
    const capture = () => ({
      canonical: clone(canonical),
      canonicalRef: canonical,
      documentRootRef: dv.canvasViewInfo,
      componentRootRef: dv.componentData,
      filterRef: canonical.customFilter,
      element: clone(element),
      elementRef: element,
      propRef: element.propValue,
      data: clone(dv.canvasViewDataInfo),
      dataRef: dv.canvasViewDataInfo,
      dataTargetRef: dv.canvasViewDataInfo[chart.id],
      originTargetRef: dv.canvasViewOriginDataInfo[chart.id],
      pureTargetRef: dv.pureCanvasViewDataInfo[chart.id],
      lastTargetRef: dv.lastViewRequestInfo[chart.id],
      instanceTargetRef: dv.canvasViewInstanceInfo[chart.id],
      calParamsRef: canonical.calParams,
      pageInfoRef: canonical.pageInfo,
      origin: clone(dv.canvasViewOriginDataInfo),
      originRef: dv.canvasViewOriginDataInfo,
      pure: clone(dv.pureCanvasViewDataInfo),
      pureRef: dv.pureCanvasViewDataInfo,
      instanceKeys: Object.keys(dv.canvasViewInstanceInfo),
      instanceRef: dv.canvasViewInstanceInfo,
      last: clone(dv.lastViewRequestInfo),
      lastRef: dv.lastViewRequestInfo,
      owner: clone(dv.querySingleSelectLifecycleState()),
      cache: clone(snapshot.cacheViewIdInfo),
      cacheRef: snapshot.cacheViewIdInfo,
      calcRef: snapshot.cacheViewIdInfo.snapshotCacheViewCalc,
      times: snapshot.snapshotCacheTimes,
      activeRef: state.chartComponent.value,
      activeKey: state.pasteActiveKey.value,
      nodes: state.pasteNodes.value,
      chartExt: clone(state.chartExtRequest.value),
      chartExtRef: state.chartExtRequest.value,
      drillFilters: clone(state.state.drillFilters),
      drillFiltersRef: state.state.drillFilters,
      fieldsRef: canonical.curFields,
      other: clone(dv.canvasViewInfo[fixture.other_chart.id]),
      otherRef: dv.canvasViewInfo[fixture.other_chart.id]
    })
    return {
      ...store,
      state,
      canonical,
      element,
      props,
      queries,
      settlements,
      rawSettlements,
      timerSchedule,
      timerScheduleDetails,
      hostClockPolicy: {
        request_timer_cap_ms: 1500,
        explicit_scale: options.clockScale ?? null,
        wall_clock_timing_claim: false
      },
      markCalls,
      ownerMarkEvents,
      ownerEditRuns,
      ownerEditResults,
      observedOwnTokens,
      preparedStepEvents,
      guardEvents,
      children,
      oldChildren,
      oldDisposals,
      get cleanupReports() {
        return [
          ...cleanupReports,
          ...retirementInspection.reports(),
          ...[...cleanupReportReaders].map(read => read()),
          ...oldChildren.flatMap(child => child.cleanupReports),
          ...children.flatMap(child => child.cleanupReports)
        ]
      },
      wrapperCleanupScopeStates: retirementInspection.scopeStates,
      wrapperCleanupTransitions: retirementInspection.cleanupTransitions,
      retirementObservations: retirementInspection.observations,
      retirementForHandle: retirementInspection.forHandle,
      async mountLegacyRendererFromTemplate() {
        const relative = 'src/views/chart/components/views/index.vue'
        const raw = await readFile(path.join(frontend, relative), 'utf8')
        const template = parseSfc(raw).descriptor.template
        const ast = parseTemplate(template.content)
        const regions = []
        const find = node => {
          if (
            node.tag === 'div' &&
            node.children?.some(
              child =>
                child.tag === 'template' &&
                child.props.some(
                  prop =>
                    prop.type === 7 && prop.name === 'if' && prop.exp?.content === '!pasteActiveKey'
                )
            )
          )
            regions.push(node)
          node.children?.forEach(find)
        }
        find(ast)
        assert.equal(regions.length, 1, 'ACTUAL_RENDERER_TEMPLATE_REGION_ANCHOR')
        const fragment = regions[0].loc.source
        const enumPath = 'src/views/chart/components/js/panel/types/index.ts'
        const enumSource = await readFile(path.join(frontend, enumPath), 'utf8')
        const enumAst = parseAst(enumSource, { sourceType: 'module', plugins: ['typescript'] })
        const enumNode = enumAst.program.body.find(
          node =>
            node.type === 'ExportNamedDeclaration' &&
            node.declaration?.type === 'TSEnumDeclaration' &&
            node.declaration.id.name === 'ChartLibraryType'
        )
        assert.ok(enumNode, 'ACTUAL_CHART_LIBRARY_ENUM_ANCHOR')
        const enumDeclaration = enumSource.slice(enumNode.start, enumNode.end)
        const ts = require('typescript'),
          exported = {}
        const enumCode = ts.transpileModule(enumDeclaration, {
          compilerOptions: { module: ts.ModuleKind.CommonJS }
        }).outputText
        new Function('exports', enumCode)(exported)
        Object.assign(state.ChartLibraryType, exported.ChartLibraryType)
        legacyTemplateSources.push({
          path: 'core/core-frontend/' + enumPath,
          sha256: sha(enumSource),
          declaration_sha256: sha(enumDeclaration),
          source_entry: '真实ChartLibraryType声明，填入继承harness的空枚举边界对象'
        })
        const compiled = compileTemplate(fragment, { mode: 'function' })
        const render = new Function('Vue', compiled.code)(api)
        const legacyBinding = {
          current: api.shallowRef({ phase: 'active', view: canonical, element })
        }
        const legacyFactory = await createRendererHarness({
          storeHarness: store,
          fixture,
          binding: legacyBinding,
          key: 'legacy-after-type-switch',
          options: {
            deferMount: true,
            configureApp(app, definition) {
              app.component('chart-component-s2', definition)
            }
          }
        })
        const mounted = legacyFactory.mount({
          binding: legacyBinding,
          key: 'legacy-after-type-switch',
          wrapDefinition: () => ({ setup: () => ({ ...api.toRefs(props), ...state }), render })
        })
        await drain(api)
        if (mounted.error()) throw mounted.error()
        const instance = state.chartComponent.value
        assert.ok(
          instance && instance.$ && typeof instance.calcData === 'function',
          'ACTUAL_LEGACY_S2_TEMPLATE_NOT_MOUNTED:' +
            JSON.stringify({
              instance: !!instance,
              has_vue_instance: !!instance?.$,
              calc_data_type: typeof instance?.calcData,
              active_key: state.pasteActiveKey.value,
              chart_area_show: api.unref(state.chartAreaShow),
              show_empty: api.unref(state.showEmpty),
              is_plugin: canonical.isPlugin,
              s2_enum: state.ChartLibraryType?.S2,
              s2_selected: state.showChartView(state.ChartLibraryType?.S2),
              root_type: String(mounted.component.$.subTree.type),
              child_types: Array.isArray(mounted.component.$.subTree.children)
                ? mounted.component.$.subTree.children.map(child =>
                    typeof child.type === 'object'
                      ? child.type.__name || child.type.name || 'object'
                      : String(child.type)
                  )
                : []
            })
        )
        const source = {
          path: 'core/core-frontend/' + relative,
          sha256: sha(raw),
          source_sha256: sha(raw),
          fragment_sha256: sha(fragment),
          fragment_line: template.loc.start.line + regions[0].loc.start.line - 1,
          fragment_scope:
            '原wrapper完整图库renderer区域，包含真实outer v-if、legacy分支及候选v-for',
          selected_library: api.chartViewManager.getChartView(canonical.render, canonical.type)
            ?.library,
          plugin_branch_selected: !!canonical.plugin?.isPlugin && !!state.loadPlugin?.value
        }
        legacyTemplateSources.push(...legacyFactory.source_refs, source)
        return {
          instance,
          source,
          mounted,
          observe: () => ({
            same_parent_reference: state.chartComponent.value === instance,
            component_unmounted: instance.$.isUnmounted,
            actual_s2_setup:
              typeof instance.prepareFilterPaste === 'function' &&
              typeof instance.renderChart === 'function',
            active_key: state.pasteActiveKey.value,
            paste_node_count: state.pasteNodes.value.length
          })
        }
      },
      writes,
      instrumentation,
      signals,
      vueErrors,
      request,
      capture,
      get source_refs() {
        return [
          ...new Map(
            [
              ...store.source_refs,
              ...legacyTemplateSources,
              ...oldChildren.flatMap(child => child.source_refs),
              ...children.flatMap(child => child.source_refs)
            ].map(entry => [entry.path, entry])
          ).values()
        ]
      },
      get candidate() {
        return candidate
      },
      invalidate() {
        current = false
      },
      unmountWrapper: () => {
        app.unmount()
        for (const child of [...oldChildren, ...children]) child.unmount()
      },
      unmountParent: () => {
        app.unmount()
        for (const child of [...oldChildren, ...children]) child.unmount()
      },
      run: () =>
        api
          .requestMvpFilterPaste(
            {
              operationId: request.operationId,
              targetId: request.targetId,
              editSessionId: request.editSessionId,
              candidateTree: request.candidateTree,
              isCurrent: request.isCurrent
            },
            ['l7', 'l7plot'].includes(fixture.library) ? 35000 : 15000
          )
          .then(result => {
            settlements.push(clone(result))
            return result
          }),
      async cleanup(error) {
        stop()
        stopMarks()
        state.queryDataDebounced.cancel()
        for (const child of [...children, ...oldChildren]) {
          try {
            child.unmount()
          } catch (caught) {
            error ||= caught
          }
        }
        try {
          factory.unmount?.()
        } catch (caught) {
          error ||= caught
        }
        return store.cleanup(error)
      }
    }
  } catch (error) {
    primary = error
  }
  await store.cleanup(primary)
}

function compareUnchanged(before, after, check) {
  check(
    'canonical_value_and_root_identity',
    same(before.canonical, after.canonical) &&
      before.canonicalRef === after.canonicalRef &&
      before.filterRef === after.filterRef,
    true
  )
  check(
    'element_prop_value_and_root_identity',
    same(before.element, after.element) &&
      before.elementRef === after.elementRef &&
      before.propRef === after.propRef,
    true
  )
  check(
    'target_store_keys_values_and_identity',
    same(before.data, after.data) &&
      before.dataRef === after.dataRef &&
      before.dataTargetRef === after.dataTargetRef &&
      before.originTargetRef === after.originTargetRef &&
      before.pureTargetRef === after.pureTargetRef &&
      before.lastTargetRef === after.lastTargetRef &&
      before.instanceTargetRef === after.instanceTargetRef &&
      before.calParamsRef === after.calParamsRef &&
      before.pageInfoRef === after.pageInfoRef &&
      same(before.origin, after.origin) &&
      same(before.pure, after.pure) &&
      same(before.last, after.last) &&
      same(before.instanceKeys, after.instanceKeys),
    true
  )
  check(
    'other_chart_sentinel',
    same(before.other, after.other) && before.otherRef === after.otherRef,
    true
  )
  check(
    'snapshot_cache_arrays_times_and_identity',
    same(before.cache, after.cache) &&
      before.cacheRef === after.cacheRef &&
      before.calcRef === after.calcRef &&
      before.times === after.times,
    true
  )
  check('owner_editGeneration_dirty_pending_unknown_ack', same(before.owner, after.owner), true)
  check(
    'active_renderer_and_nodes',
    before.activeRef === after.activeRef &&
      before.activeKey === after.activeKey &&
      before.nodes === after.nodes,
    true
  )
}

export async function runWrapperTrace(trace, fixture, registry) {
  if (trace.case_id.startsWith('S049-LIFECYCLE-')) return runLifecycleTrace(trace, fixture)
  if (trace.case_id.startsWith('S049-OWNER-') || trace.case_id === 'S049-U01')
    return runOwnerTrace(trace, fixture)
  if (trace.case_id === 'S049-POST-ADOPT-ERRORS') return runPostAdoptTrace(trace, fixture)
  if (
    trace.case_id.startsWith('S049-CAPABILITY-') &&
    trace.case_id !== 'S049-CAPABILITY-CONNECTION'
  )
    return runCapabilityTrace(trace, fixture)
  if (trace.case_id === 'S049-NEGATIVE-CONTROLS') return runContaminationTrace(trace, fixture)
  const observations = {},
    violations = []
  const injection = { planned: trace.parameters, hit_count: 0, sites: [] }
  const unhandled = []
  const unhandledListener = error => unhandled.push(String(error?.message || error))
  process.on('unhandledRejection', unhandledListener)
  const check = (predicate, actual, expected) => {
    recordPredicateCheck(observations, violations, predicate, actual, expected)
  }
  const faultSite = trace.case_id.startsWith('S049-ADOPT-')
    ? trace.case_id.slice(-3)
    : trace.parameters.fault_point
  let harness,
    primary,
    result,
    armed = false
  const fault = site => {
    injection.hit_count++
    injection.sites.push(site)
    throw Error('CONTROLLED_S049_FAULT:' + site)
  }
  try {
    harness = await createWrapperHarness(fixture, {
      onWrite(site, stage, context) {
        if (
          armed &&
          !context.compensation &&
          injection.hit_count === 0 &&
          site === faultSite &&
          stage === (trace.parameters.throw_timing === 'before-write' ? 'before' : 'after')
        )
          fault(site)
      },
      onPoint(site) {
        const target =
          {
            'S049-PREP-CLONE-VIEW': 'view-clone',
            'S049-PREP-CLONE-ELEMENT': 'element-clone',
            'S049-PREP-DTO': 'prepare-dto',
            'S049-PREP-PACKAGE-CLONE': 'candidate-element-clone'
          }[trace.case_id] || trace.parameters.fault_point
        if (armed && site === target) fault(site)
      },
      query(input, response) {
        if (trace.case_id === 'S049-PREP-QUERY') {
          injection.hit_count++
          return { ok: false, reason: 'controlled-query' }
        }
        if (trace.case_id === 'S049-PREP-RESPONSE-ID') {
          injection.hit_count++
          response[trace.parameters.response_mismatch_field] = 'wrong'
        }
        return { ok: true, value: response }
      },
      mountRenderFault:
        trace.case_id === 'S049-PREP-MOUNT' ? () => fault('actual-child-render') : undefined,
      onPrepare() {
        if (armed && trace.case_id === 'S049-PREP-PREPARE') fault('renderer-prepare')
      },
      readyTransform(ready) {
        if (!ready.ok) return ready
        if (trace.case_id === 'S049-PREP-METADATA-GETTER') {
          Object.defineProperty(ready.handle, 'metadata', { get: () => fault('metadata-getter') })
        }
        if (trace.case_id === 'S049-PREP-METADATA-KIND') {
          injection.hit_count++
          ready.handle.metadata = { kind: 'mismatch' }
        }
        return ready
      }
    })
    const before = harness.capture()
    armed = true
    let escape
    try {
      await harness.run()
    } catch (error) {
      escape = error
    }
    await drain(harness.api)
    const after = harness.capture()
    const prepareError = harness.children.find(child => child.prepareError)?.prepareError
    if (prepareError) throw Error('RENDERER_BOUNDARY_EXECUTION:' + prepareError.message)
    observations.request_result = harness.settlements
    observations.raw_settlement_attempts = harness.rawSettlements
    observations.timer_schedule_ms = harness.timerSchedule
    observations.host_clock_policy = harness.hostClockPolicy
    observations.timer_schedule_details = harness.timerScheduleDetails
    observations.unhandled_rejections = unhandled
    observations.caller_escape = escape?.message ?? null
    observations.write_calls = harness.writes
    observations.query_calls = harness.queries.length
    observations.before_owner = before.owner
    observations.after_owner = after.owner
    observations.owner_edit_runs = clone(harness.ownerEditRuns)
    observations.owner_edit_results = clone(harness.ownerEditResults)
    observations.owner_mark_events = clone(harness.ownerMarkEvents)
    observations.guard_events = clone(harness.guardEvents)
    observations.prepared_step_events = clone(harness.preparedStepEvents)
    if (trace.case_id.startsWith('S049-PREP-') || trace.case_id.startsWith('S049-ADOPT-')) {
      compareUnchanged(before, after, check)
      check('request_settlements', harness.settlements.length, trace.expected.request_settlements)
      check('no_unhandled_rejection', unhandled.length === 0, true)
      check('result_ok', harness.settlements[0]?.ok ?? null, trace.expected.result_ok)
      check(
        'adopted',
        harness.state.pasteActiveKey.value !== before.activeKey,
        trace.expected.adopted
      )
      check('operation_busy', !!harness.state.pasteOperation, false)
      check(
        'candidate_liveness',
        harness.children.every(child => !child.isCurrent?.()),
        true
      )
      if (trace.expected.old_renderer_dispose_count !== undefined)
        check(
          'old_renderer_dispose_count',
          harness.oldDisposals.length,
          trace.expected.old_renderer_dispose_count
        )
      if (trace.expected.restore)
        check(
          'restore',
          Object.entries(observations)
            .filter(([key]) =>
              [
                'canonical_value_and_root_identity',
                'element_prop_value_and_root_identity',
                'target_store_keys_values_and_identity',
                'other_chart_sentinel',
                'snapshot_cache_arrays_times_and_identity',
                'owner_editGeneration_dirty_pending_unknown_ack',
                'active_renderer_and_nodes'
              ].includes(key)
            )
            .every(([, value]) => value)
            ? 'complete'
            : 'incomplete',
          trace.expected.restore
        )
      if (trace.expected.failed_candidate_cleanup)
        check(
          'failed_candidate_cleanup',
          harness.children.every(child => !child.handle || (child.handleDisposals || 0) > 0)
            ? 'attempt_all'
            : 'not_all_attempted',
          trace.expected.failed_candidate_cleanup
        )
      if (!injection.hit_count) throw Error('INJECTION_NOT_REACHED:' + trace.id)
    } else if (
      trace.case_id.startsWith('S049-POSITIVE-') ||
      trace.case_id === 'S049-CAPABILITY-CONNECTION'
    ) {
      check('result_ok', harness.settlements[0]?.ok, true)
      check('canonical_filter', clone(harness.canonical.customFilter), fixture.copied_filter)
      check('query_calls', harness.queries.length, fixture.query.logical_calls)
      check(
        'metadata_kind',
        harness.candidate?.handle?.metadata?.kind ?? null,
        fixture.metadata.kind
      )
      check('renderer_connected', harness.children.length > 0, true)
      check(
        'canonical_binding_identity',
        harness.candidate?.binding.current.value.view === harness.canonical &&
          harness.candidate?.binding.current.value.element === harness.element,
        true
      )
      check('request_result', harness.settlements[0], { ok: true })
      check('settlements', harness.settlements.length, 1)
      check('old_nodes_retired', harness.oldDisposals.length === harness.oldChildren.length, true)
      check(
        'active_candidate_disposed',
        harness.children.some(child => (child.handleDisposals || 0) > 0),
        false
      )
      check('snapshot_delta', after.times - before.times, fixture.dataPrepareState ? 1 : 0)
      check(
        'owner_edit_generation_delta_if_managed',
        (after.owner.editGeneration ?? 0) - (before.owner.editGeneration ?? 0),
        fixture.initial_owner.saveActive && fixture.dataPrepareState ? 1 : 0
      )
      check('other_chart_sentinel', same(before.other, after.other), true)
      if (trace.case_id === 'S049-CAPABILITY-CONNECTION') {
        check(
          'supported_libraries_exactly',
          [...new Set(harness.port.managerRegistrations.map(row => row[2]))].sort(),
          [...trace.expected.supported_libraries_exactly].sort()
        )
        check(
          'library_to_renderer_matches',
          harness.api.chartViewManager.getChartView(fixture.chart.render, fixture.chart.type)
            ?.library === fixture.library,
          true
        )
        check('prepare_called', harness.children.length > 0, trace.expected.prepare_called)
        check(
          'expected_metadata_matches',
          harness.candidate?.handle?.metadata.kind === fixture.metadata.kind,
          true
        )
        const queries = harness.queries.length
        harness.canonical.isPlugin = true
        const plugin = await harness.run()
        harness.canonical.isPlugin = false
        harness.canonical.type = 'controlled-unknown-chart-type'
        const unknown = await harness.run()
        check(
          'plugin_or_unknown_accepted',
          plugin.ok || unknown.ok || harness.queries.length !== queries,
          trace.expected.plugin_or_unknown_accepted
        )
        observations.unsupported_results = { plugin, unknown }
      }
    } else if (trace.case_id === 'S049-OWNER-PREPARE-OFF') {
      check(
        'write_counts',
        Object.fromEntries(
          ['W18', 'W19', 'W20'].map(site => [
            site,
            harness.writes.filter(x => x.site === site).length
          ])
        ),
        trace.expected.write_counts
      )
      check(
        'owner_and_snapshot_cache',
        same(before.owner, after.owner) &&
          same(before.cache, after.cache) &&
          before.times === after.times,
        true
      )
      check('injected_fault_hits', injection.hit_count, trace.expected.injected_fault_hits)
      check(
        'otherwise_eligible_adoption',
        harness.settlements[0]?.ok,
        trace.expected.otherwise_eligible_adoption
      )
      check('settlements', harness.settlements.length, trace.expected.settlements)
    } else if (trace.case_id === 'S049-OWNER-UNMANAGED' && trace.variant_id === 'mark-noop') {
      check(
        'owner_write_counts',
        {
          editGeneration: (after.owner.editGeneration ?? 0) - (before.owner.editGeneration ?? 0),
          dirty: before.owner.dirty === after.owner.dirty ? 0 : 1
        },
        trace.expected.owner_write_counts
      )
      check('snapshot_cache_delta', after.times - before.times, trace.expected.snapshot_cache_delta)
      check(
        'mark_result',
        harness.dv.markQuerySingleSelectDocumentEdited(),
        trace.expected.mark_result
      )
    } else {
      throw Error('WRAPPER_TRACE_DRIVER_PENDING:' + trace.id)
    }
    result = {
      observations,
      violations,
      injection,
      source_refs: harness.source_refs,
      instrumentation: harness.instrumentation.anchors,
      fixture_sha256: canonicalSha(fixture),
      renderer_observations: [...harness.oldChildren, ...harness.children].map(
        rendererObservations
      ),
      initial_hydration: harness.initialHydration
    }
  } catch (error) {
    primary = error
  } finally {
    if (harness) {
      try {
        await harness.cleanup(primary)
      } catch (error) {
        primary = error
      }
    }
    process.removeListener('unhandledRejection', unhandledListener)
  }
  if (primary) throw primary
  result.cleanup = harness.scope.report
  return result
}

const deferred = () => {
  let resolve, reject
  const promise = new Promise((yes, no) => {
    resolve = yes
    reject = no
  })
  return { promise, resolve, reject }
}
async function runLifecycleTrace(trace, fixture) {
  let harness,
    primary,
    result,
    readyCount = 0,
    readyGuardTimer,
    lifecycleTarget,
    latestOwnershipBeforeLateReady
  const arrived = deferred(),
    release = deferred(),
    unhandled = []
  const listener = error => unhandled.push(String(error?.message || error))
  process.on('unhandledRejection', listener)
  const observations = {},
    violations = [],
    injection = { planned: trace.parameters, hit_count: 0, sites: [] }
  const check = (predicate, actual, expected) => {
    recordPredicateCheck(observations, violations, predicate, actual, expected)
  }
  try {
    const isType = trace.case_id === 'S049-LIFECYCLE-TYPE-SWITCH'
    const busy = trace.case_id === 'S049-LIFECYCLE-BUSY'
    const cleanupEscapes = []
    const lifecyclePlan = {
      id: 'lifecycle-cleanup',
      path: 'core/core-frontend/src/views/chart/components/views/components/ChartComponentS2.vue',
      anchor: 'debounceRender.cancel()',
      producer_roles: ['s2:debounce'],
      throws: 1
    }
    harness = await createWrapperHarness(fixture, {
      rendererOptions: { instrument: [lifecyclePlan] },
      oldRendererOptions: busy ? { instrument: [lifecyclePlan] } : undefined,
      readyTransform(ready) {
        readyCount++
        if (readyCount === 1 && !busy) {
          lifecycleTarget = harness.children[0]
          lifecycleTarget.armInjection()
        }
        if (isType || readyCount > 1) return ready
        arrived.resolve(ready)
        return release.promise.then(() => ready)
      }
    })
    if (busy) {
      lifecycleTarget = harness.oldChildren[0]
      lifecycleTarget.armInjection()
    }
    const before = harness.capture()
    const first = harness.run().catch(error => {
      if (error !== lifecycleTarget?.sentinel) throw error
      cleanupEscapes.push(error.message)
    })
    if (isType) {
      await first
      harness.canonical.isPlugin = true
      injection.hit_count++
      injection.sites.push('active-view-type-watch')
    } else {
      const ready = await Promise.race([
        arrived.promise,
        new Promise(
          (_, reject) =>
            (readyGuardTimer = setTimeout(() => reject(Error('LIFECYCLE_READY_NOT_REACHED')), 4000))
        )
      ])
      clearTimeout(readyGuardTimer)
      assert.equal(ready.ok, true, 'LIFECYCLE_ORIGINAL_PREPARE_NOT_READY')
      switch (trace.case_id) {
        case 'S049-LIFECYCLE-CANCEL':
          harness.invalidate()
          harness.state.invalidatePaste()
          break
        case 'S049-LIFECYCLE-TIMEOUT':
          await first
          break
        case 'S049-LIFECYCLE-TARGET-SWITCH':
          harness.dv.setCurComponent({
            component: { ...clone(harness.element), id: 'other-target' },
            index: 0
          })
          break
        case 'S049-LIFECYCLE-CONTEXT-SWITCH':
          harness.port.context.filter.push({ foreign: 'context' })
          break
        case 'S049-LIFECYCLE-UNMOUNT':
          harness.unmountWrapper()
          break
        case 'S049-LIFECYCLE-OUT-OF-ORDER': {
          harness.state.invalidatePaste()
          harness.request.operationId++
          await harness.run()
          latestOwnershipBeforeLateReady = harness.capture()
          break
        }
        case 'S049-LIFECYCLE-BUSY': {
          harness.request.operationId++
          await harness.run()
          latestOwnershipBeforeLateReady = harness.capture()
          break
        }
        default:
          throw Error('UNKNOWN_LIFECYCLE_TRACE')
      }
      injection.hit_count++
      injection.sites.push(trace.case_id)
      release.resolve()
      await first
    }
    await drain(harness.api)
    let legacyTemplate
    if (isType) {
      legacyTemplate = await harness.mountLegacyRendererFromTemplate()
      observations.legacy_template_before_old_cleanup = legacyTemplate.observe()
      for (const child of harness.children) child.handle?.dispose()
      harness.state.invalidatePaste()
      await drain(harness.api)
      observations.legacy_template_after_old_cleanup = legacyTemplate.observe()
      observations.legacy_template_source = legacyTemplate.source
    }
    const after = harness.capture()
    const failure = lifecycleTarget?.injection.records.find(record => record.failure_sequence)
    assert.ok(failure, 'LIFECYCLE_REAL_CLEANUP_FAILURE_NOT_REACHED')
    const localKinds = ['timeout', 'interval', 'observer', 'dom-listener', 'document-listener']
    const remaining = failure.registered_at_failure.filter(
      item => item.active && localKinds.includes(item.kind)
    )
    const finalResources = lifecycleTarget.resourceLedger.capture()
    const cleanupItems = remaining.map(item => ({
      before: item,
      after: finalResources.find(value => value.identity === item.identity)
    }))
    observations.cleanup_failure = {
      source: '原S2 s2:debounce第一方cancel真实表达式前',
      failure_sequence: failure.failure_sequence,
      escapes: cleanupEscapes,
      remaining_registered_items: cleanupItems
    }
    if (cleanupItems.length)
      check(
        'remaining_cleanup_attempted_after_error',
        cleanupItems.every(item => item.after.last_release_sequence > failure.failure_sequence),
        trace.expected.remaining_cleanup_attempted_after_error
      )
    else
      observations.cleanup_remaining_gap =
        '该实际序列未登记可作为后续项的第一方资源，保留原谓词待验'
    const latestValid = ['S049-LIFECYCLE-BUSY', 'S049-LIFECYCLE-OUT-OF-ORDER'].includes(
      trace.case_id
    )
    const noStale = isType
      ? after.activeKey === ''
      : latestValid
      ? same(after.canonical.customFilter, fixture.copied_filter)
      : same(after.canonical.customFilter, before.canonical.customFilter)
    check('stale_candidate_published', !noStale, trace.expected.stale_candidate_published)
    check(
      'settlements_per_request',
      harness.settlements.length / (latestValid ? 2 : 1),
      trace.expected.settlements_per_request
    )
    check(
      'busy_eventually_false',
      harness.state.pasteOperation === null,
      trace.expected.busy_eventually_false
    )
    check(
      'late_ready_disposed',
      isType
        ? harness.children.every(child => child.handleDisposals > 0)
        : latestValid && trace.case_id === 'S049-LIFECYCLE-BUSY'
        ? harness.settlements.some(value => value.reason === 'paste_busy')
        : (harness.children[0]?.handleDisposals || 0) > 0,
      trace.expected.late_ready_disposed
    )
    check('unhandled_rejection', unhandled.length > 0, trace.expected.unhandled_rejection)
    if (!latestValid && !isType)
      check(
        'old_current_ownership',
        harness.state.chartComponent.value === before.activeRef &&
          harness.state.pasteActiveKey.value === before.activeKey,
        'preserved' === trace.expected.old_current_ownership
      )
    if (latestValid) {
      const relevant =
        trace.case_id === 'S049-LIFECYCLE-BUSY' ? before : latestOwnershipBeforeLateReady
      const observedAt =
        trace.case_id === 'S049-LIFECYCLE-BUSY' ? latestOwnershipBeforeLateReady : after
      check(
        'old_current_ownership',
        observedAt.activeRef === relevant.activeRef && observedAt.activeKey === relevant.activeKey,
        true
      )
      observations.ownership_observation_time =
        trace.case_id === 'S049-LIFECYCLE-BUSY'
          ? 'busy第二请求结算后，首个有效请求采用前'
          : '新请求已采用后，旧请求迟到前后'
    }
    if (isType) {
      const legacy = legacyTemplate.observe()
      observations.legacy_template_contract_text = trace.expected.old_current_ownership
      check(
        'old_current_ownership',
        legacy.same_parent_reference &&
          !legacy.component_unmounted &&
          legacy.actual_s2_setup &&
          harness.state.pasteActiveKey.value === '' &&
          [
            ...harness.oldChildren.map(child => child.component),
            ...harness.children.map(child => child.rendererComponentIdentity)
          ]
            .filter(Boolean)
            .every(instance => instance !== legacyTemplate.instance),
        true
      )
      check(
        'old_paste_retired',
        harness.state.pasteActiveKey.value === '' && harness.oldDisposals.length > 0,
        true
      )
    }
    observations.settlements = harness.settlements
    observations.raw_settlements = harness.rawSettlements
    observations.dispose_counts = harness.children.map(child => child.handleDisposals || 0)
    observations.unhandled = unhandled
    observations.source_before_owner = before.owner
    observations.source_after_owner = after.owner
    result = {
      observations,
      violations,
      injection,
      source_refs: harness.source_refs,
      renderer_observations: [...harness.oldChildren, ...harness.children].map(
        rendererObservations
      ),
      initial_hydration: harness.initialHydration
    }
  } catch (error) {
    primary = error
  } finally {
    release.resolve()
    lifecycleTarget?.disarmInjection()
    clearTimeout(readyGuardTimer)
    if (harness) {
      try {
        await harness.cleanup(primary)
      } catch (error) {
        primary = error
      }
    }
    process.removeListener('unhandledRejection', listener)
  }
  if (primary) throw primary
  result.cleanup = harness.scope.report
  return result
}

function rendererObservations(child) {
  const value = child.observations
  return JSON.parse(
    JSON.stringify(
      {
        trace: value.trace,
        effects: value.effects,
        warnings: value.warnings,
        hydration: value.hydration,
        hydration_sources: value.hydration_sources,
        prepare_inputs: value.prepare_inputs,
        timer_schedule_ms: value.timer_schedule_ms
      },
      (_key, item) => (item instanceof Error ? { name: item.name, message: item.message } : item)
    )
  )
}

function captureInput(harness) {
  return JSON.parse(
    JSON.stringify({
      componentData: clone(harness.dv.componentData),
      canvasStyleData: clone(harness.dv.canvasStyleData),
      canvasViewInfo: clone(harness.dv.canvasViewInfo),
      appData: null,
      queryDesignOverlay: null,
      dvInfo: clone(harness.dv.dvInfo),
      checkVersion: null,
      contentId: 's049-content'
    })
  )
}
function captureSave(harness) {
  const captured = harness.dv.captureQuerySingleSelectSave(captureInput(harness))
  assert.equal(captured.ok, true, 'REAL_SAVE_CAPTURE_NOT_REACHED:' + captured.reason)
  return captured
}
function saveFacts(harness) {
  const raw = harness.port.ownerInspect()
  return {
    pending: raw.pending,
    unknown: raw.unknown,
    saveSequence: raw.saveSequence,
    overlappingScopes: raw.overlappingScopes,
    archivedAcks: raw.archivedAcks,
    session: raw.session
      ? {
          saveSeq: raw.session.saveSeq,
          lastAckSeq: raw.session.lastAckSeq,
          scope: raw.session.scope,
          scopeGeneration: raw.session.scopeGeneration,
          saveOrderUncertain: raw.session.saveOrderUncertain,
          targetId: raw.session.targetId
        }
      : null
  }
}
async function runOwnerTrace(trace, fixture) {
  let harness,
    primary,
    result,
    armed = false,
    eventDone = false,
    eventAfter,
    externalAfterEvent,
    ownerAfterEvent,
    saveCapture,
    saveTerminal
  let externalMarks = 0,
    pendingSave,
    saveGate,
    asyncSavePayload,
    unwatch,
    eventError
  const observations = {},
    violations = [],
    injection = { planned: trace.parameters, hit_count: 0, sites: [], compensation_hits: 0 }
  const check = (predicate, actual, expected) => {
    recordPredicateCheck(observations, violations, predicate, actual, expected)
  }
  const scenario = trace.parameters.compensation_scenario
  const ownerFault = trace.case_id.startsWith('S049-OWNER-') ? trace.parameters.fault_point : null
  const writeFault =
    trace.parameters.failure === 'compensation-persistent'
      ? trace.parameters.fault_point
      : ownerFault
  const eventSite = scenario
    ? scenario.document_changed
      ? 'W18'
      : 'W01'
    : trace.parameters.event_point?.replace('after-', '')
  const mainFaultSite =
    trace.parameters.failure === 'compensation-persistent'
      ? 'W22'
      : writeFault || eventSite || 'W20'
  let forwardFailed = false
  const fault = site => {
    injection.hit_count++
    injection.sites.push(site)
    throw Error('CONTROLLED_FORWARD_FAILURE:' + site)
  }
  const performEvent = (context, event) => {
    const local = {
      ...context.store,
      canonical: context.canonical,
      element: context.element,
      state: context.state
    }
    const { dv, api } = local
    if (event === 'existing-unknown') {
      assert.equal(
        dv.querySingleSelectLifecycleState().outcomeUnknown.length,
        1,
        'PREEXISTING_UNKNOWN_NOT_CREATED'
      )
    } else if (event === 'style-edit') {
      context.canonical.externalStyle = 'foreign'
      dv.markQuerySingleSelectDocumentEdited()
      externalMarks++
    } else if (event === 'same-field')
      context.canonical.customFilter = { logic: 'and', items: [], external: 'foreign-filter' }
    else if (event === 'session-ABA') {
      dv.invalidateQuerySingleSelectSession()
      dv.updateCurDvInfo({
        ...clone(dv.dvInfo),
        id: null,
        name: 'replacement',
        dataState: 'prepare'
      })
      dv.canvasViewInfo = {
        replacement: { id: 'replacement', customFilter: { logic: 'and', items: [] } }
      }
      dv.setComponentData([])
      const begun = dv.beginQuerySingleSelectSession({
        resourceId: null,
        isTemplate: false,
        createInitCompleted: true,
        rootEmpty: true
      })
      assert.equal(begun.ok, true, 'REPLACEMENT_OWNER_NOT_REACHED')
    } else {
      saveCapture = captureSave(local)
      if (
        !['capture-new-pending', 'scope-change'].includes(event) &&
        scenario?.save_state !== 'pending'
      ) {
        const sent = dv.markQuerySingleSelectSaveSent(saveCapture.token)
        assert.equal(sent, true, 'SAVE_SENT_EVENT_NOT_REACHED')
      }
      if (
        ['settle-unknown', 'existing-unknown', 'late-ack-unknown'].includes(event) ||
        scenario?.save_state === 'unknown'
      )
        saveTerminal = dv.settleQuerySingleSelectSave(saveCapture.token, {
          status: 'unknown',
          reason: 'controlled-transport'
        })
      if (
        ['settle-success-clean', 'pending-settle', 'late-ack-unknown'].includes(event) ||
        (scenario?.save_state === 'success' && !scenario.order.includes('after-compensation'))
      )
        saveTerminal = dv.settleQuerySingleSelectSave(
          saveCapture.token,
          { status: 'success', ...(saveCapture.token.isCreate ? { resourceId: 'server-id' } : {}) },
          saveCapture.capture.intentDigest
        )
      if (
        saveCapture?.token.isCreate &&
        saveTerminal?.outcome === 'success' &&
        saveTerminal.application !== 'none'
      )
        assert.equal(
          dv.bindCreatedResourceIdentity(saveCapture.token, 'server-id'),
          true,
          'SYNC_CREATE_IDENTITY_BIND'
        )
    }
    if (scenario?.owner === 'replaced') {
      dv.invalidateQuerySingleSelectSession()
      dv.updateCurDvInfo({
        ...clone(dv.dvInfo),
        id: null,
        name: 'replacement',
        dataState: 'prepare'
      })
      dv.canvasViewInfo = {
        replacement: { id: 'replacement', customFilter: { logic: 'and', items: [] } }
      }
      dv.setComponentData([])
      assert.equal(
        dv.beginQuerySingleSelectSession({
          resourceId: null,
          isTemplate: false,
          createInitCompleted: true,
          rootEmpty: true
        }).ok,
        true,
        'REPLACEMENT_AFTER_SAVE'
      )
    }
    eventAfter = saveFacts(local)
    ownerAfterEvent = clone(dv.querySingleSelectLifecycleState())
    observations.event_current_document = clone(dv.canvasViewInfo)
    observations.event_owner = ownerAfterEvent
    observations.event_save_facts = eventAfter
    externalAfterEvent = {
      style: context.canonical.externalStyle,
      tree: clone(context.canonical.customFilter),
      tree_ref: context.canonical.customFilter,
      document: clone(dv.canvasViewInfo),
      document_ref: dv.canvasViewInfo
    }
    eventDone = true
  }
  try {
    const noop = trace.variant_id === 'snapshot-noop' || trace.variant_id === 'mark-noop'
    const hook = trace.parameters.hook
    const actionTrace = []
    const installHook = context => {
      const { api, dv, port } = context.store
      const external = () => {
        if (!armed || eventDone) return
        eventDone = true
        dv.markQuerySingleSelectDocumentEdited()
        externalMarks++
      }
      if (hook?.startsWith('pinia-')) {
        unwatch = dv.$onAction(({ name, args, after }) => {
          if (name !== 'markQuerySingleSelectDocumentEdited' || !armed) return
          actionTrace.push({
            hook,
            registration_order: trace.parameters.registration_order,
            args: args.length,
            event: 'start'
          })
          if (hook === 'pinia-before-action') external()
          else
            after(() => {
              actionTrace.push({ hook, event: 'after' })
              external()
            })
        })
      } else if (hook) {
        const reader =
          hook === 'wrapper-context-watcher'
            ? () => port.context
            : hook === 'ui-target-watcher'
            ? () => dv.curComponent
            : () => context.canonical
        unwatch = api.watch(reader, external, { deep: true, flush: 'sync' })
      }
    }
    harness = await createWrapperHarness(fixture, {
      beforeMount:
        trace.parameters.registration_order === 'external-first' ? installHook : undefined,
      afterMount: trace.parameters.registration_order === 'external-last' ? installHook : undefined,
      onWrite(site, stage, context) {
        if (!armed) return
        if (
          forwardFailed &&
          context.compensation &&
          trace.parameters.failure === 'compensation-persistent' &&
          site === writeFault &&
          stage === 'before'
        ) {
          injection.compensation_hits++
          fault('compensation-' + site)
        }
        if (hook && !eventDone && site === 'W18' && stage === 'before') {
          if (hook === 'wrapper-context-watcher')
            context.store.port.context.filter.push({ event: 'external-context' })
          if (hook === 'ui-target-watcher') context.store.dv.curComponent.externalTargetEvent = true
        }
        if (
          eventSite === site &&
          stage === (scenario && !scenario.document_changed ? 'before' : 'after') &&
          !eventDone
        )
          try {
            performEvent(
              context,
              trace.parameters.event ||
                (scenario?.save_state === 'pending' ? 'capture-new-pending' : 'document-save')
            )
          } catch (error) {
            eventError = error
            throw error
          }
        if (
          !noop &&
          !context.compensation &&
          !forwardFailed &&
          site === mainFaultSite &&
          stage === (scenario && !scenario.document_changed ? 'before' : 'after')
        ) {
          forwardFailed = true
          fault(site)
        }
      }
    })
    if (fixture.save_setup.kind === 'update') {
      const init = harness.api.canvasSaveWithCompletion(null, () => {
        return undefined
      })
      await init.publicCompletion
      await init.terminal
      if (fixture.initial_owner.dirty && !harness.dv.querySingleSelectLifecycleState().dirty)
        harness.dv.markQuerySingleSelectDocumentEdited()
      assert.equal(
        harness.dv.querySingleSelectLifecycleState().dirty,
        fixture.initial_owner.dirty,
        'UPDATE_FIXTURE_DIRTY'
      )
    }
    if (trace.case_id === 'S049-OWNER-PENDING-SAVE') {
      saveGate = deferred()
      const request = harness.port.request
      let sent = false
      harness.port.request = value => {
        if (value.url.endsWith('/saveCanvas') || value.url.endsWith('/updateCanvas')) {
          sent = true
          asyncSavePayload = clone(value.data)
          return saveGate.promise
        }
        return request(value)
      }
      pendingSave = harness.api.canvasSaveWithCompletion(null, () => {
        return undefined
      })
      for (let count = 0; count < 20 && !sent; count++) await drain(harness.api)
      assert.equal(sent, true, 'PENDING_SAVE_REQUEST_NOT_SENT')
    }
    const before = harness.capture(),
      factsBefore = saveFacts(harness)
    armed = true
    await harness.run()
    await drain(harness.api)
    const after = harness.capture(),
      factsAfter = saveFacts(harness)
    observations.before_owner = before.owner
    observations.after_owner = after.owner
    observations.owner_edit_runs = clone(harness.ownerEditRuns)
    observations.owner_edit_results = clone(harness.ownerEditResults)
    observations.owner_mark_events = clone(harness.ownerMarkEvents)
    observations.guard_events = clone(harness.guardEvents)
    observations.prepared_step_events = clone(harness.preparedStepEvents)
    observations.forward_writes = clone(harness.writes)
    observations.owner_mark_events = clone(harness.ownerMarkEvents)
    observations.owner_edit_runs = clone(harness.ownerEditRuns)
    observations.owner_edit_results = clone(harness.ownerEditResults)
    observations.prepared_step_events = clone(harness.preparedStepEvents)
    observations.initial_save_evidence = harness.port.initialSaveEvidence || null
    observations.action_watch_order = actionTrace
    observations.raw_settlements = harness.settlements
    if (typeof trace.expected.settlements === 'number')
      check('settlements', harness.settlements.length, trace.expected.settlements)
    else observations.settlements = harness.settlements
    observations.before_save_facts = factsBefore
    observations.after_save_facts = factsAfter
    if (eventError) throw eventError
    if (scenario) {
      assert.equal(eventDone, true, 'COMPENSATION_SAVE_EVENT_NOT_REACHED')
      const replaced = scenario.owner === 'replaced'
      const generationDelta =
        (after.owner.editGeneration ?? 0) - (ownerAfterEvent.editGeneration ?? 0)
      check('compensation_edit_count', generationDelta, trace.expected.compensation_edit_count)
      check(
        'generation_delta_at_compensation',
        generationDelta,
        trace.expected.generation_delta_at_compensation
      )
      check(
        'dirty_after_compensation',
        after.owner.dirty,
        trace.expected.dirty_after_compensation === 'equal_current_owner_before_compensation'
          ? ownerAfterEvent.dirty
          : trace.expected.dirty_after_compensation
      )
      check(
        'new_owner_unchanged',
        replaced && same(after.owner, ownerAfterEvent),
        trace.expected.new_owner_unchanged
      )
      check(
        'save_facts_preserved',
        same(factsAfter, eventAfter),
        trace.expected.save_facts_preserved
      )
      const pure = harness.api.captureSave(captureInput(harness))
      assert.equal(pure.ok, true, 'PURE_DIGEST_CAPTURE_FAILED')
      const comparison = replaced
        ? 'new_owner_separate'
        : same(pure.value.payload.canvasViewInfo, saveCapture.capture.payload.canvasViewInfo)
        ? 'equal'
        : 'different'
      check('capture_vs_current', comparison, trace.expected.capture_vs_current)
      if (scenario.order.includes('after-compensation')) {
        const beforeAck = {
          document: clone(harness.dv.canvasViewInfo),
          owner: clone(harness.dv.querySingleSelectLifecycleState())
        }
        saveTerminal = harness.dv.settleQuerySingleSelectSave(
          saveCapture.token,
          { status: 'success', ...(saveCapture.token.isCreate ? { resourceId: 'server-id' } : {}) },
          pure.value.intentDigest
        )
        const beforeBind = clone(harness.dv.querySingleSelectLifecycleState())
        const identityBound =
          saveCapture.token.isCreate && saveTerminal.application === 'identity_only'
            ? harness.dv.bindCreatedResourceIdentity(saveCapture.token, 'server-id')
            : null
        const afterAck = clone(harness.dv.querySingleSelectLifecycleState())
        const documentApplication = saveTerminal.application === 'clean' ? 'applied' : 'none'
        observations.post_compensation_ack_witness = {
          interpretation:
            'S049 design-r003 line54 document application clarified against S048 create identity_only contract; independent validation required',
          method: saveCapture.token.method,
          is_create: saveCapture.token.isCreate,
          captured_target_id: saveCapture.token.targetId,
          api_application: saveTerminal.application,
          document_application: documentApplication,
          identity_bound: identityBound,
          owner_before_ack: beforeAck.owner,
          owner_before_bind: beforeBind,
          owner_after_ack: afterAck,
          document_before_ack: beforeAck.document,
          document_after_ack: clone(harness.dv.canvasViewInfo)
        }
        check(
          'post_compensation_ack_application',
          documentApplication === 'none' &&
            same(beforeAck.document, harness.dv.canvasViewInfo) &&
            afterAck.dirty === (scenario.owner === 'replaced' ? beforeAck.owner.dirty : true) &&
            (!saveCapture.token.isCreate ||
              scenario.owner === 'replaced' ||
              (saveTerminal.application === 'identity_only' &&
                identityBound === true &&
                afterAck.targetId === 'server-id' &&
                harness.dv.dvInfo.id === 'server-id')),
          true
        )
      } else {
        const capturedSequence = saveCapture.token.seq
        const beforeFact = eventAfter.archivedAcks.find(([seq]) => seq === capturedSequence)
        const afterFact = factsAfter.archivedAcks.find(([seq]) => seq === capturedSequence)
        const pendingBefore = eventAfter.pending.find(token => token.seq === capturedSequence)
        const pendingAfter = factsAfter.pending.find(token => token.seq === capturedSequence)
        const unknownBefore = eventAfter.unknown.find(token => token.seq === capturedSequence)
        const unknownAfter = factsAfter.unknown.find(token => token.seq === capturedSequence)
        const savedFactPreserved = beforeFact
          ? same(beforeFact, afterFact)
          : pendingBefore
          ? same(pendingBefore, pendingAfter)
          : unknownBefore
          ? same(unknownBefore, unknownAfter)
          : false
        observations.post_compensation_ack_witness = {
          window: '未增加ACK调用；原ACK/pending/unknown事实在补偿前后独立保持',
          api_application_at_event: saveTerminal?.application ?? null,
          captured_sequence: capturedSequence,
          ack_before: beforeFact ?? null,
          ack_after: afterFact ?? null,
          pending_before: pendingBefore ?? null,
          pending_after: pendingAfter ?? null,
          unknown_before: unknownBefore ?? null,
          unknown_after: unknownAfter ?? null
        }
        observations.recorded_save_fact_preserved_without_new_ack = savedFactPreserved
      }
      observations.captured_payload = saveCapture?.capture.payload
      observations.current_document = clone(harness.dv.canvasViewInfo)
      observations.save_terminal = saveTerminal
      observations.pending_unknown_witness = {
        at_event: eventAfter,
        after_compensation: factsAfter
      }
      check('pending_unknown_policy', same(factsAfter, eventAfter), true)
      observations.interleaving_driver = {
        kind: 'synchronous_on_write_policy_event',
        natural_http_event: false
      }
      check('natural_sync_http_interleaving_claim', false, false)
    } else if (noop) {
      if (trace.variant_id === 'snapshot-noop') {
        check(
          'write_counts',
          Object.fromEntries(
            ['W18', 'W19', 'W20'].map(site => [
              site,
              harness.writes.filter(write => write.site === site).length
            ])
          ),
          trace.expected.write_counts
        )
        check(
          'owner_and_snapshot_cache',
          same(before.owner, after.owner) &&
            same(before.cache, after.cache) &&
            before.times === after.times,
          true
        )
        check('injected_fault_hits', injection.hit_count, 0)
        check('otherwise_eligible_adoption', harness.settlements[0]?.ok, true)
      } else {
        check(
          'owner_write_counts',
          {
            editGeneration: (after.owner.editGeneration ?? 0) - (before.owner.editGeneration ?? 0),
            dirty: before.owner.dirty === after.owner.dirty ? 0 : 1
          },
          trace.expected.owner_write_counts
        )
        check(
          'snapshot_cache_delta',
          after.times - before.times,
          trace.expected.snapshot_cache_delta
        )
        check(
          'mark_result',
          harness.dv.markQuerySingleSelectDocumentEdited(),
          trace.expected.mark_result
        )
      }
    } else if (trace.case_id === 'S049-OWNER-PENDING-SAVE') {
      saveGate.resolve({ data: trace.parameters.method === 'create' ? 'server-id' : { status: 2 } })
      await pendingSave.publicCompletion
      saveTerminal = await pendingSave.terminal
      check('save_outcome', saveTerminal.remote, trace.expected.save_outcome)
      check(
        'pending',
        harness.dv.querySingleSelectLifecycleState().pending.length,
        trace.expected.pending
      )
      check(
        'owner_and_snapshot_after_rollback',
        same(before.canonical, after.canonical) && before.times === after.times,
        true
      )
      const currentCapture = harness.api.captureSave(captureInput(harness))
      const currentMatchesSent =
        currentCapture.ok &&
        same(currentCapture.value.payload.canvasViewInfo, asyncSavePayload.canvasViewInfo)
      observations.current_intent_matches_sent_document = currentMatchesSent
      check(
        'clean_if_same_intent',
        !currentMatchesSent || harness.dv.querySingleSelectLifecycleState().dirty === false,
        true
      )
      observations.save_payload = asyncSavePayload
      observations.save_terminal = saveTerminal
      const settledFacts = saveFacts(harness)
      const saveScope = factsBefore.pending.find(
        token => token.seq === factsBefore.session?.saveSeq
      )?.scope
      assert.equal(typeof saveScope, 'string', 'PENDING_SAVE_SCOPE_NOT_OBSERVED')
      const unrelated = facts => ({
        pending: facts.pending.filter(token => token.scope !== saveScope),
        unknown: facts.unknown.filter(token => token.scope !== saveScope),
        overlappingScopes: facts.overlappingScopes.filter(scope => scope !== saveScope),
        archivedAcks: facts.archivedAcks.filter(([, ack]) => ack.scope !== saveScope),
        session: factsBefore.session?.scope === saveScope ? null : facts.session
      })
      observations.unrelated_scope_witness = {
        settled_scope: saveScope,
        before: unrelated(factsBefore),
        after_rollback: unrelated(factsAfter),
        after_settlement: unrelated(settledFacts)
      }
      check(
        'unrelated_scope_facts',
        same(unrelated(factsBefore), unrelated(factsAfter)) &&
          same(unrelated(factsBefore), unrelated(settledFacts)),
        true
      )
    } else if (
      trace.case_id === 'S049-OWNER-CLEAN' ||
      trace.case_id === 'S049-OWNER-DIRTY' ||
      trace.case_id === 'S049-OWNER-UNMANAGED'
    ) {
      check('owner_state', same(before.owner, after.owner), true)
      check('snapshot', same(before.cache, after.cache) && before.times === after.times, true)
      check(
        'new_checkpoint_serialized',
        Object.keys(after.canonical).some(key => /checkpoint|rollback/i.test(key)),
        false
      )
      if (trace.expected.existing_no_argument_mark_behavior) {
        const probeArmed = armed
        armed = false
        const probeBefore = harness.dv.querySingleSelectLifecycleState()
        const marked = harness.dv.markQuerySingleSelectDocumentEdited()
        const probeAfter = harness.dv.querySingleSelectLifecycleState()
        const expected = fixture.initial_owner.saveActive
        check(
          'existing_no_argument_mark_behavior',
          marked === expected &&
            (probeAfter.editGeneration ?? 0) - (probeBefore.editGeneration ?? 0) ===
              (expected ? 1 : 0) &&
            (expected ? probeAfter.dirty === true : probeAfter.dirty === probeBefore.dirty),
          true
        )
        armed = probeArmed
        observations.no_argument_mark_probe = {
          before: probeBefore,
          result: marked,
          after: probeAfter
        }
      }
    } else {
      check(
        'result',
        harness.settlements[0],
        trace.expected.result || { ok: false, reason: 'paste_failed' }
      )
      const restored =
        same(before.canonical, after.canonical) &&
        same(before.data, after.data) &&
        same(before.cache, after.cache)
      const sameCurrentOwner = !ownerAfterEvent || after.owner.epoch === ownerAfterEvent.epoch
      const saveFactsChanged = eventAfter && !same(eventAfter, factsBefore)
      const replacedOwner = ownerAfterEvent && ownerAfterEvent.epoch !== before.owner.epoch
      const ownDelta = harness.ownerEditRuns.at(-1)?.after_edit?.ownDelta ?? 0
      const recovery = harness.ownerEditRuns.at(-1)?.callback_result
      const incompleteRecovery =
        recovery?.restored === false && (recovery?.outcome?.residualSlots?.length ?? 0) > 0
      const expectedGeneration = replacedOwner
        ? ownerAfterEvent.editGeneration ?? 0
        : saveFactsChanged
        ? (ownerAfterEvent.editGeneration ?? 0) + 1
        : (before.owner.editGeneration ?? 0) +
          externalMarks +
          (externalMarks > 0 || incompleteRecovery ? ownDelta : 0)
      const expectedDirty = replacedOwner
        ? ownerAfterEvent.dirty
        : saveFactsChanged
        ? true
        : externalMarks > 0 || (incompleteRecovery && ownDelta > 0)
        ? true
        : before.owner.dirty
      const ownerRestored =
        sameCurrentOwner &&
        (after.owner.editGeneration ?? 0) === expectedGeneration &&
        after.owner.dirty === expectedDirty
      if (eventAfter || hook) check('applicable_owner_policy', ownerRestored, true)
      const slotRestored = {
        W01:
          same(before.canonical.customFilter, after.canonical.customFilter) &&
          before.filterRef === after.filterRef,
        W02: harness.children.every(child => !child.isCurrent?.()),
        W03: same(before.chartExt, after.chartExt) && before.chartExtRef === after.chartExtRef,
        W04: same(before.last, after.last) && before.lastTargetRef === after.lastTargetRef,
        W05: same(before.data, after.data) && before.dataTargetRef === after.dataTargetRef,
        W06:
          same(before.canonical.calParams, after.canonical.calParams) &&
          before.calParamsRef === after.calParamsRef,
        W07:
          same(before.drillFilters, after.drillFilters) &&
          before.drillFiltersRef === after.drillFiltersRef,
        W08:
          same(before.canonical.curFields, after.canonical.curFields) &&
          before.fieldsRef === after.fieldsRef,
        W09: before.element.propValue.innerType === after.element.propValue.innerType,
        W10: before.element.propValue.render === after.element.propValue.render,
        W11:
          same(before.canonical.curFields, after.canonical.curFields) &&
          before.fieldsRef === after.fieldsRef,
        W12: same(before.origin, after.origin) && before.originTargetRef === after.originTargetRef,
        W13: same(before.pure, after.pure) && before.pureTargetRef === after.pureTargetRef,
        W14:
          same(before.canonical.pageInfo, after.canonical.pageInfo) &&
          before.pageInfoRef === after.pageInfoRef,
        W15: before.instanceTargetRef === after.instanceTargetRef,
        W16: before.activeKey === after.activeKey,
        W17: before.activeRef === after.activeRef,
        W18: ownerRestored,
        W19: same(before.cache, after.cache) && before.calcRef === after.calcRef,
        W20: before.times === after.times,
        W21: harness.state.pasteOperation === null,
        W22: before.nodes === after.nodes
      }
      const otherSlots = [
        ...new Set(harness.writes.filter(write => !write.compensation).map(write => write.site))
      ].filter(
        site =>
          site !== 'W18' &&
          site !== writeFault &&
          !(trace.parameters.event === 'same-field' && site === 'W01')
      )
      const documentRootPreserved =
        harness.dv.canvasViewInfo === before.documentRootRef &&
        harness.dv.componentData === before.componentRootRef
      const allForwardOtherSlots = [...otherSlots]
      if (!documentRootPreserved || replacedOwner) {
        const uiSlots = new Set(['W16', 'W17', 'W21', 'W22'])
        otherSlots.splice(0, otherSlots.length, ...otherSlots.filter(site => uiSlots.has(site)))
      }
      const currentNodeKeys = harness.state.pasteNodes.value.map(node => node.key)
      const activeKeyDangling =
        !!harness.state.pasteActiveKey.value &&
        !currentNodeKeys.includes(harness.state.pasteActiveKey.value)
      const activeRenderer = harness.state.chartComponent.value
      const retiredCandidatePointer =
        activeRenderer != null &&
        harness.children.some(
          child =>
            child.handleDisposals > 0 &&
            [child.rendererComponentIdentity, child.handle?.instance, child.component].some(
              identity => identity != null && activeRenderer === identity
            )
        )
      observations.current_root_and_renderer_witness = {
        document_root_preserved: documentRootPreserved,
        owner_replaced: !!replacedOwner,
        current_root_same_as_external_event: externalAfterEvent
          ? harness.dv.canvasViewInfo === externalAfterEvent.document_ref
          : null,
        all_forward_other_slots: allForwardOtherSlots,
        still_owned_private_slots: otherSlots,
        active_key: harness.state.pasteActiveKey.value,
        current_node_keys: currentNodeKeys,
        active_key_dangling: activeKeyDangling,
        retired_candidate_pointer: retiredCandidatePointer,
        children: harness.children.map(child => ({
          disposals: child.handleDisposals ?? 0,
          is_current: child.isCurrent?.() ?? null,
          component_unmounted: child.component?.$?.isUnmounted ?? null,
          renderer_identity_captured: child.rendererComponentIdentity != null,
          active_renderer_matches_public:
            activeRenderer != null &&
            child.rendererComponentIdentity != null &&
            activeRenderer === child.rendererComponentIdentity,
          active_renderer_matches_instance:
            activeRenderer != null &&
            child.handle?.instance != null &&
            activeRenderer === child.handle.instance
        }))
      }
      if (replacedOwner) {
        check(
          'private_renderer_after_owner_replacement',
          !activeKeyDangling && !retiredCandidatePointer,
          true
        )
        slotRestored.W16 = !activeKeyDangling
        slotRestored.W17 = !retiredCandidatePointer
      }
      assert.ok(
        otherSlots.every(site => Object.hasOwn(slotRestored, site)),
        'UNMAPPED_REAL_WRITE_SITE'
      )
      observations.restoration_by_slot = slotRestored
      observations.other_owned_slots = otherSlots
      const compensationWrites = harness.writes.filter(write => write.compensation)
      observations.compensation_attempts = compensationWrites
      if (otherSlots.length)
        check(
          'other_owned_slot_values_restored',
          otherSlots.every(site => slotRestored[site]),
          true
        )
      if (compensationWrites.length) {
        const observedRecovery = harness.ownerEditRuns.at(-1)
        if (observedRecovery?.callback_result?.errors?.length > 1)
          check(
            'main_and_compensation_errors_separate',
            observedRecovery.error_identities_distinct,
            trace.expected.main_and_compensation_errors_separate
          )
        if (typeof trace.expected.compensation_per_owned_slot_max === 'number')
          check(
            'compensation_per_owned_slot_max',
            Math.max(...compensationWrites.map(write => write.attempt)) <=
              trace.expected.compensation_per_owned_slot_max,
            true
          )
        check(
          'other_compensations_continue',
          otherSlots.every(site =>
            replacedOwner
              ? slotRestored[site]
              : compensationWrites.some(write => write.site === site)
          ),
          true
        )
      } else {
        observations.recovery_predicates_pending = [
          'compensation_per_owned_slot_max',
          'other_compensations_continue',
          'main_and_compensation_errors_separate'
        ]
        observations.recovery_observation_entry =
          '真实withFilterPasteDocumentEdit返回及生产补偿写点/错误记录；当前恢复路径尚未到达'
      }
      check('save_facts', same(factsAfter, eventAfter || factsBefore), true)
      if (trace.expected.owner_policy) {
        observations.owner_policy_witness = {
          same_current_owner: sameCurrentOwner,
          replaced_owner: !!replacedOwner,
          save_facts_changed: !!saveFactsChanged,
          external_marks: externalMarks,
          own_delta: ownDelta,
          expected_generation: expectedGeneration,
          actual_generation: after.owner.editGeneration ?? 0,
          expected_dirty: expectedDirty,
          actual_dirty: after.owner.dirty,
          current_save_facts_preserved: same(factsAfter, eventAfter || factsBefore)
        }
        check('owner_policy', ownerRestored && same(factsAfter, eventAfter || factsBefore), true)
      }
      if (trace.expected.owned_other_slots) {
        const attemptsBySlot = Object.fromEntries(
          otherSlots.map(site => [
            site,
            compensationWrites.filter(write => write.site === site).length
          ])
        )
        observations.owned_other_slots_witness = {
          journal_slots: otherSlots,
          attempts_by_slot: attemptsBySlot,
          restored_by_slot: Object.fromEntries(otherSlots.map(site => [site, slotRestored[site]])),
          owner_scope_observed_separately: 'owner_policy_witness'
        }
        check(
          'owned_other_slots',
          otherSlots.every(
            site =>
              slotRestored[site] &&
              (replacedOwner ? attemptsBySlot[site] <= 1 : attemptsBySlot[site] === 1)
          ),
          true
        )
      }
      if (trace.expected.result_reason)
        check('result_reason', harness.settlements[0]?.reason, trace.expected.result_reason)
      if (Object.hasOwn(trace.expected, 'foreign_fields_and_save_facts_preserved'))
        check(
          'foreign_fields_and_save_facts_preserved',
          same(before.other, after.other) &&
            before.otherRef === after.otherRef &&
            same(factsAfter, eventAfter || factsBefore) &&
            (!hook ||
              hook !== 'ui-target-watcher' ||
              harness.dv.curComponent.externalTargetEvent === true),
          true
        )
      if (Object.hasOwn(trace.expected, 'restored_only_if_all_owned_values_and_owner_restored'))
        check(
          'restored_only_if_all_owned_values_and_owner_restored',
          recovery?.restored === false ||
            (recovery?.restored === true &&
              Object.values(slotRestored).every(Boolean) &&
              ownerRestored),
          true
        )
      if (Object.hasOwn(trace.expected, 'new_human_approval_required'))
        check(
          'new_human_approval_required',
          harness.settlements.length === 0 || harness.state.pasteOperation !== null,
          false
        )
      if (trace.expected.guard)
        check(
          'guard',
          same(factsAfter, eventAfter) &&
            (!same(eventAfter, factsBefore) ||
              (trace.parameters.event === 'existing-unknown' &&
                factsBefore.unknown.length > 0 &&
                same(factsBefore.unknown, factsAfter.unknown))),
          true
        )
      if (Object.hasOwn(trace.expected, 'compensation_edit_count')) {
        const generationDelta =
          (after.owner.editGeneration ?? 0) - (ownerAfterEvent.editGeneration ?? 0)
        check('compensation_edit_count', generationDelta, trace.expected.compensation_edit_count)
        check(
          'generation_delta_at_compensation',
          generationDelta,
          trace.expected.generation_delta_at_compensation
        )
        check(
          'dirty_after_compensation',
          after.owner.dirty,
          trace.expected.dirty_after_compensation
        )
        const current = harness.api.captureSave(captureInput(harness))
        assert.equal(current.ok, true, 'CURRENT_DOCUMENT_CAPTURE_FAILED')
        const comparison = same(
          current.value.payload.canvasViewInfo,
          saveCapture.capture.payload.canvasViewInfo
        )
          ? 'equal'
          : 'different'
        observations.ack_capture_witness = {
          captured: saveCapture.capture.payload,
          current: current.value.payload
        }
        check(
          'ack_capture_vs_current_document',
          comparison,
          trace.expected.ack_capture_vs_current_document
        )
        check('save_facts_preserved', same(factsAfter, eventAfter), true)
      }
      if (trace.case_id === 'S049-OWNER-FOREIGN-EDIT') {
        const event = trace.parameters.event
        const eventField = {
          'style-edit': 'style',
          'session-ABA': 'session',
          'pending-settle': 'save-success',
          'scope-change': 'save-capture',
          'same-field': 'tree'
        }[event]
        const fieldsPreserved =
          event === 'style-edit'
            ? harness.canonical.externalStyle === externalAfterEvent.style
            : event === 'same-field'
            ? harness.canonical.customFilter === externalAfterEvent.tree_ref &&
              same(harness.canonical.customFilter, externalAfterEvent.tree)
            : event === 'session-ABA'
            ? harness.dv.canvasViewInfo === externalAfterEvent.document_ref &&
              same(harness.dv.canvasViewInfo, externalAfterEvent.document) &&
              same(after.owner, ownerAfterEvent)
            : same(factsAfter, eventAfter)
        observations.external_field_witness = {
          event,
          event_field: eventField,
          fields_preserved: fieldsPreserved
        }
        check('external_field', eventField, trace.expected.external_field)
        check('external_fields', fieldsPreserved, true)
      }
      if (hook) {
        check(
          'own_token_consumptions',
          harness.ownerMarkEvents.filter(call => call.own_token_consumed === true).length,
          trace.expected.own_token_consumptions
        )
        check('external_noarg_marks', externalMarks, trace.expected.external_noarg_marks)
        check(
          'external_generation_preserved',
          (after.owner.editGeneration ?? 0) >= (before.owner.editGeneration ?? 0) + externalMarks,
          true
        )
      }
      observations.restoration_observed = restored
      if (trace.case_id === 'S049-OWNER-FOREIGN-EDIT')
        check(
          'restored',
          restored && same(before.owner, after.owner) && same(factsBefore, factsAfter),
          trace.expected.restored
        )

      observations.compensation_fault_reachable = injection.compensation_hits > 0
      observations.secondary_fault_coverage = injection.compensation_hits
        ? 'injected'
        : 'not_reached_after_forward_failure_no_recovery_observed'
      observations.mark_call_arguments = harness.markCalls
      if (Object.hasOwn(trace.expected, 'reused_or_wrong_token_is_own')) {
        const wasArmed = armed
        armed = false
        const probes = []
        for (const token of [harness.observedOwnTokens.at(-1), Object.freeze({})]) {
          const beforeProbe = clone(harness.dv.querySingleSelectLifecycleState())
          const eventIndex = harness.ownerMarkEvents.length
          const returned = harness.dv.markQuerySingleSelectDocumentEdited(token)
          const event = harness.ownerMarkEvents[eventIndex]
          probes.push({
            before: beforeProbe,
            returned,
            event,
            after: clone(harness.dv.querySingleSelectLifecycleState())
          })
        }
        observations.reused_wrong_token_probe = probes
        observations.reused_wrong_token_probe_window =
          '主场景before/after与保存/恢复比较完成后的独立负探针；不回写主场景快照'
        check(
          'reused_or_wrong_token_is_own',
          probes.some(probe => probe.event?.own_token_consumed === true),
          false
        )
        armed = wasArmed
      }
    }
    if (!noop && injection.hit_count === 0)
      throw Error('OWNER_FORWARD_FAULT_NOT_REACHED:' + trace.id)
    const unavailablePredicates = {}
    if (trace.case_id === 'S049-U01' && injection.compensation_hits === 0)
      for (const predicate of [
        'compensation_per_owned_slot_max',
        'other_compensations_continue',
        'main_and_compensation_errors_separate',
        'restored_only_if_all_owned_values_and_owner_restored',
        'new_human_approval_required',
        'owner_policy'
      ])
        if (!observations.predicate_checks?.[predicate])
          unavailablePredicates[predicate] = {
            kind: 'production_recovery_not_reached',
            reason: '本次前向错误后未观察到真实补偿写入/报告，原恢复子义务保留',
            future_entry: '实际withFilterPasteDocumentEdit结果、真实补偿写点与主错/补偿错记录'
          }
    result = {
      observations,
      unavailable_predicates: unavailablePredicates,
      violations,
      injection,
      source_refs: harness.source_refs,
      instrumentation: harness.instrumentation.anchors,
      renderer_observations: [...harness.oldChildren, ...harness.children].map(
        rendererObservations
      ),
      initial_hydration: harness.initialHydration
    }
  } catch (error) {
    primary = error
  } finally {
    armed = false
    unwatch?.()
    if (saveGate) saveGate.resolve({ data: { status: 2 } })
    if (pendingSave) {
      try {
        await pendingSave.terminal
      } catch {}
    }
    if (harness) {
      try {
        await harness.cleanup(primary)
      } catch (error) {
        primary = error
      }
    }
  }
  if (primary) throw primary
  result.cleanup = harness.scope.report
  return result
}

async function runPostAdoptTrace(trace, fixture) {
  const observations = {},
    violations = [],
    reports = []
  const injection = { planned: trace.parameters, hit_count: 0, sites: [] }
  const check = (predicate, actual, expected) => {
    recordPredicateCheck(observations, violations, predicate, actual, expected)
  }
  let harness,
    primary,
    result,
    armed = false,
    reporterCalls = 0
  const warn = console.warn,
    error = console.error
  const failure = site => {
    injection.hit_count++
    injection.sites.push(site)
    throw Error('CONTROLLED_POST_ADOPT:' + site)
  }
  console.warn = console.error = (...values) => {
    reporterCalls++
    reports.push(values.map(value => String(value)))
    if (trace.variant_id === 'error-reporter') throw Error('CONTROLLED_REPORTER_FAILURE')
  }
  try {
    const failedIndex = { 'old-first': 0, 'old-middle': 1, 'old-last': 2, 'error-reporter': 0 }[
      trace.variant_id
    ]
    harness = await createWrapperHarness(fixture, {
      oldCount: 3,
      onOldDispose(index) {
        if (armed && index === failedIndex) failure('old-dispose-' + index)
      }
    })
    const event =
      trace.variant_id === 'rich-fields-event'
        ? 'initCurFields-' + fixture.target_id
        : 'chart-data-change'
    if (['chart-data-event', 'rich-fields-event'].includes(trace.variant_id))
      harness.port.emitter.on(event, () => failure(event))
    armed = true
    await harness.run()
    await drain(harness.api)
    check('request_result', harness.settlements[0], trace.expected.request_result)
    check('settlements', harness.settlements.length, trace.expected.settlements)
    check(
      'active_state',
      same(harness.canonical.customFilter, fixture.copied_filter) &&
        harness.candidate?.binding.current.value.view === harness.canonical,
      true
    )
    check(
      'all_old_nodes_attempted',
      new Set(harness.oldDisposals).size === 3,
      trace.expected.all_old_nodes_attempted
    )
    check(
      'active_candidate_disposed',
      harness.children.some(child => (child.handleDisposals || 0) > 0),
      trace.expected.active_candidate_disposed
    )
    check(
      'cleanup_errors_reported_without_sensitive_data',
      reports.length > 0 && reports.every(values => !JSON.stringify(values).includes('北京')),
      true
    )
    check('error_reporter_escape', false, trace.expected.error_reporter_escape)
    check('busy', harness.state.pasteOperation !== null, trace.expected.busy)
    assert.ok(injection.hit_count > 0, 'POST_ADOPT_FAULT_NOT_REACHED')
    observations.old_dispose_attempts = harness.oldDisposals
    observations.raw_resolve_attempts = harness.rawSettlements
    observations.reporter_calls = reporterCalls
    observations.reports = reports
    result = {
      observations,
      violations,
      injection,
      source_refs: harness.source_refs,
      renderer_observations: [...harness.oldChildren, ...harness.children].map(
        rendererObservations
      ),
      initial_hydration: harness.initialHydration
    }
  } catch (error) {
    primary = error
  } finally {
    armed = false
    console.warn = warn
    console.error = error
    if (harness) {
      try {
        await harness.cleanup(primary)
      } catch (error) {
        primary = error
      }
    }
  }
  if (primary) throw primary
  result.cleanup = harness.scope.report
  return result
}

export async function observeMetadataIdentity(fixture, options = {}) {
  let harness,
    primary,
    result,
    recording = false
  let queryIdentityValid
  const events = []
  const record = event => {
    if (recording) events.push(Object.freeze({ sequence: events.length + 1, ...event }))
  }
  try {
    harness = await createWrapperHarness(fixture, {
      instrumentSource: options.instrumentSource,
      query(input, response) {
        if (options.invalidResponseIdentity) response.id = 'controlled-invalid-response-identity'
        queryIdentityValid =
          response.id === input.id &&
          response.type === input.type &&
          response.render === input.render
        record({ boundary: 'query_outcome_return', identity_fields_match: queryIdentityValid })
        return { ok: true, value: response }
      },
      onPrepare() {
        record({ boundary: 'actual_prepare_entry' })
      },
      readyTransform(ready, context) {
        record({ boundary: 'actual_ready_return', ok: ready.ok, prepared_kind: context.input.kind })
        if (!ready.ok) return ready
        const descriptor = Object.getOwnPropertyDescriptor(ready.handle, 'metadata')
        assert.ok(descriptor?.configurable, 'METADATA_GETTER_OBSERVER_DESCRIPTOR_UNAVAILABLE')
        Object.defineProperty(ready.handle, 'metadata', {
          configurable: true,
          enumerable: descriptor.enumerable,
          get() {
            record({
              boundary: 'production_metadata_get',
              response_identity_fields_match: queryIdentityValid
            })
            const metadata = descriptor.get ? descriptor.get.call(this) : descriptor.value
            return { ...metadata, kind: 'wrong' }
          }
        })
        return ready
      }
    })
    recording = true
    await harness.run()
    await drain(harness.api)
    recording = false
    const frozenEvents = Object.freeze([...events])
    const metadataReads = frozenEvents.filter(event => event.boundary === 'production_metadata_get')
    const prepares = frozenEvents.filter(event => event.boundary === 'actual_prepare_entry')
    const readyReturns = frozenEvents.filter(event => event.boundary === 'actual_ready_return')
    result = {
      invalid_response_identity: options.invalidResponseIdentity === true,
      response_identity_fields_match: queryIdentityValid,
      events: frozenEvents,
      metadata_get_count: metadataReads.length,
      actual_prepare_count: prepares.length,
      actual_ready_count: readyReturns.length,
      result: clone(harness.settlements[0]),
      query_count: harness.queries.length,
      valid_identity_reaches_metadata:
        queryIdentityValid === true &&
        prepares.length > 0 &&
        readyReturns.some(event => event.ok) &&
        metadataReads.length > 0 &&
        metadataReads.every(event => event.response_identity_fields_match === true),
      invalid_identity_rejected_before_ready:
        queryIdentityValid === false &&
        prepares.length === 0 &&
        readyReturns.length === 0 &&
        metadataReads.length === 0 &&
        harness.settlements[0]?.reason === 'paste_response_invalid',
      recording_closed_before_diagnostics: recording === false,
      source_refs: harness.source_refs,
      scope:
        '真实请求/prepare/ready/metadata属性访问边界。query字段匹配记录事实，先拒绝性由实际未到达ready/getter对照检验'
    }
  } catch (error) {
    primary = error
  } finally {
    recording = false
    if (harness) {
      try {
        await harness.cleanup(primary)
      } catch (error) {
        primary = error
      }
    }
  }
  if (primary) throw primary
  result.cleanup = harness.scope.report
  return result
}

async function runMetadataIdentityTrace(trace, fixture) {
  const valid = await observeMetadataIdentity(fixture)
  const invalid = await observeMetadataIdentity(fixture, { invalidResponseIdentity: true })
  const observations = {
      metadata_identity_controls: { valid, invalid },
      settlements: [valid.result],
      query_calls: valid.query_count
    },
    violations = []
  recordPredicateCheck(
    observations,
    violations,
    'metadata_mismatch_refused',
    valid.result?.reason,
    'paste_response_invalid'
  )
  recordPredicateCheck(
    observations,
    violations,
    'response_identity_before_metadata_check',
    valid.valid_identity_reaches_metadata && invalid.invalid_identity_rejected_before_ready,
    true
  )
  return {
    observations,
    violations,
    injection: {
      planned: trace.parameters,
      hit_count: valid.metadata_get_count,
      sites: ['真实ready返回后的metadata getter wrong-kind', '真实query返回无效身份']
    },
    cleanup: { valid: valid.cleanup, invalid: invalid.cleanup },
    source_refs: [...valid.source_refs, ...invalid.source_refs]
  }
}

async function runCapabilityTrace(trace, fixture) {
  if (trace.case_id === 'S049-CAPABILITY-TIMEOUT') return runTimeoutTrace(trace, fixture)
  if (trace.variant_id === 'metadata-mismatch') return runMetadataIdentityTrace(trace, fixture)
  let harness, primary, result, control
  const observations = {},
    violations = [],
    injection = { planned: trace.parameters, hit_count: 0, sites: [] }
  const check = (predicate, actual, expected) => {
    recordPredicateCheck(observations, violations, predicate, actual, expected)
  }
  try {
    harness = await createWrapperHarness(fixture)
    if (trace.case_id === 'S049-CAPABILITY-DEV-PERMISSION') {
      const saved = harness.api.canvasSaveWithCompletion(null, () => {
        return undefined
      })
      await saved.publicCompletion
      await saved.terminal
      const app = rendererHost(harness.api).createApp({
        setup() {
          control = harness.api.useChartFilterCopyMvp(harness.api.ref(harness.canonical))
          return () => harness.api.h('div')
        }
      })
      harness.scope.mount(app, { children: [] })
      Object.assign(control.permissions, fixture.environment.permissions)
      await drain(harness.api)
      harness.api.copyMvpChartFilter(
        {
          tableId: fixture.dataset_id,
          fields: fixture.fields,
          fieldsReady: true,
          tree: fixture.copied_filter
        },
        true,
        'allow'
      )
      await control.paste()
      await drain(harness.api)
      const expected =
        fixture.environment.DEV &&
        fixture.environment.flag === 'true' &&
        Object.values(fixture.environment.permissions).every(value => value === 'allow')
          ? 1
          : 0
      check('actual_dispatch_count', harness.queries.length, expected)
      check(
        'enabled_matches_fixture',
        control.enabled,
        fixture.environment.DEV && fixture.environment.flag === 'true'
      )
      observations.permissions = { ...control.permissions }
      observations.ui_status = control.status.value
      observations.paste_reason = control.pasteReason.value
      observations.production_permission_service_calls = harness.port.requests.filter(request =>
        /permission/.test(request.url)
      ).length
      if (['production', 'dev-flag-false'].includes(trace.variant_id))
        check('production_or_flag_false_dispatch', harness.queries.length, 0)
      if (['unknown', 'deny'].includes(trace.variant_id))
        check('unknown_or_deny_dispatch', harness.queries.length, 0)
      if (trace.variant_id === 'all-allow')
        check('all_three_allow_dev_supported_dispatch', harness.queries.length, 1)
      check(
        'real_permission_service_added',
        observations.production_permission_service_calls > 0,
        false
      )
      observations.capability_source_versions = harness.source_refs.map(({ path, sha256 }) => ({
        path,
        sha256
      }))
      observations.capability_source_version_role =
        '当前装载版本事实，实际模块/能力分派与请求仅贡献其Node层级'
      harness.port.route.path = '/closed'
    } else {
      const originalResultMode = harness.canonical.resultMode
      await harness.run()
      await drain(harness.api)
      const input = harness.queries[0]?.input
      const envelope = harness.children[0]?.observations.prepare_inputs?.at(-1)?.input
      switch (trace.variant_id) {
        case 'static-picture':
          check(
            'static_picture_queries',
            harness.queries.length,
            trace.expected.static_picture_queries
          )
          break
        case 'threshold-picture':
          check(
            'threshold_picture_wire',
            Object.fromEntries(['type', 'render', 'resultCount'].map(key => [key, input?.[key]])),
            trace.expected.threshold_picture_wire
          )
          check(
            'picture_response_restored_type',
            envelope?.response?.type + '/' + envelope?.response?.render,
            trace.expected.picture_response_restored_type
          )
          break
        case 'rich-normal':
          check(
            'rich_without_compare',
            { resultCount: input?.resultCount, resultMode: input?.resultMode },
            trace.expected.rich_without_compare
          )
          break
        case 'rich-compare':
          observations.original_result_mode_before_query = originalResultMode
          check('rich_compare_original_result_mode', input?.resultMode, originalResultMode)
          break
        case 's2-general':
          check(
            's2_general_page_default',
            input?.chartExtRequest.pageSize,
            trace.expected.s2_general_page_default
          )
          break
        case 's2-non-general':
          check(
            'non_general_has_page_size',
            Object.hasOwn(input?.chartExtRequest || {}, 'pageSize'),
            false
          )
          break
        case 'calParams-falsy':
          check(
            'falsy_parameter_uses_server',
            harness.canonical.calParams.find(item => item.id === 'p')?.value,
            'server'
          )
          break
        default:
          throw Error('UNKNOWN_QUERY_ADAPTER_TRACE')
      }
      observations.actual_query = input
      observations.actual_prepare = envelope
      observations.settlements = harness.settlements
      observations.canonical = clone(harness.canonical)
    }
    result = {
      observations,
      violations,
      injection,
      source_refs: harness.source_refs,
      renderer_observations: [...harness.oldChildren, ...harness.children].map(
        rendererObservations
      ),
      initial_hydration: harness.initialHydration
    }
  } catch (error) {
    primary = error
  } finally {
    if (harness) {
      try {
        await harness.cleanup(primary)
      } catch (error) {
        primary = error
      }
    }
  }
  if (primary) throw primary
  result.cleanup = harness.scope.report
  return result
}

async function runContaminationTrace(trace) {
  const { runNegativeProbe } = await import('./check-harness.mjs')
  const child = await runNegativeProbe(trace.variant_id)
  const detected = child.exit === 1 && child.report.error_code === 'ERR_ASSERTION'
  return {
    observations: {
      injected_request_store_snapshot_writes_rejected: detected,
      child_exit: child.exit,
      report: child.report,
      observer_detected_contamination: detected
    },
    violations: detected
      ? []
      : [
          {
            predicate: 'injected_request_store_snapshot_writes_rejected',
            expected: true,
            actual: false
          }
        ],
    injection: { planned: trace.variant_id, hit_count: 1, sites: [trace.variant_id] },
    cleanup: child.report.cleanup,
    source_refs: child.report.source_refs
  }
}

async function runTimeoutTrace(trace, fixture) {
  let harness,
    primary,
    result,
    heldReady,
    lateDisposals = 0
  const release = deferred()
  const seen = new WeakSet()
  const observations = {},
    violations = []
  const injection = { planned: trace.parameters, hit_count: 0, sites: [] }
  const check = (predicate, actual, expected) =>
    recordPredicateCheck(observations, violations, predicate, actual, expected)
  const layer = trace.parameters.timer_layer
  const map = ['l7', 'l7plot'].includes(fixture.library)
  const clock = createControlledClock()
  let componentGateReached = false
  const stall = { g2: 'draw', s2: 'layout', 'rich-text': 'editor', 'picture-group': 'image' }[
    fixture.library
  ]
  try {
    harness = await createWrapperHarness(fixture, {
      clock,
      rendererOptions: {
        clock,
        stall: layer === 'component' ? stall : undefined,
        manualReady: layer === 'bridge' && map,
        holdComponentAfterMapReady: layer === 'component' && map,
        componentGate: () => {
          componentGateReached = true
          return release.promise
        },
        ...(layer === 'component' && fixture.library === 'picture-group'
          ? { historicalFixture: 'picture-on' }
          : {})
      },
      query(input, response) {
        if (layer !== 'request') return { ok: true, value: response }
        injection.hit_count++
        injection.sites.push('query-response-held')
        return release.promise.then(() => ({ ok: true, value: response }))
      },
      onActualChild(instance) {
        if (layer !== 'renderer' || seen.has(instance)) return
        seen.add(instance)
        const prepare = instance.prepareFilterPaste.bind(instance)
        instance.prepareFilterPaste = (...args) =>
          prepare(...args).then(ready => {
            heldReady = ready
            injection.hit_count++
            injection.sites.push('actual-prepared-result-held')
            if (ready.ok) {
              const dispose = ready.handle.dispose.bind(ready.handle)
              ready.handle.dispose = () => {
                lateDisposals++
                return dispose()
              }
            }
            return release.promise.then(() => ready)
          })
      }
    })
    const before = harness.capture()
    const pending = harness.run()
    pending.catch(() => undefined)
    const target = await clock.waitFor(trace.parameters.deadline_ms, () => drain(harness.api))
    if (layer === 'renderer' || (layer === 'component' && map)) {
      for (
        let attempt = 0;
        attempt < 500 && !(layer === 'renderer' ? heldReady : componentGateReached);
        attempt++
      ) {
        await new Promise(resolve => setTimeout(resolve, 10))
        await drain(harness.api)
      }
      if (layer === 'renderer')
        assert.equal(heldReady?.ok, true, 'TIMEOUT_REAL_READY_POSITIVE_CONTROL')
      else assert.equal(componentGateReached, true, 'MAP_BRIDGE_READY_BEFORE_COMPONENT_GATE')
    }
    await clock.advanceTo(target.due_at - 1, () => drain(harness.api))
    const beforeDeadline = {
      time: clock.now,
      fired: target.fired,
      settlements: harness.settlements.length
    }
    check('deadline_minus_one_pending', !target.fired && harness.settlements.length === 0, true)
    await clock.advanceTo(target.due_at, () => drain(harness.api))
    const atDeadline = {
      time: clock.now,
      fired: target.fired,
      settlements: harness.settlements.length
    }
    check('deadline_callback_entered', target.fired, true)
    check('deadline_settlement_observed', harness.settlements.length > 0, true)
    await pending
    release.resolve()
    harness.children.forEach(child => child.releaseDraw?.())
    await drain(harness.api)
    const after = harness.capture()
    observations.controlled_clock = {
      before_deadline: beforeDeadline,
      at_deadline: atDeadline,
      records: clock.snapshot()
    }
    observations.clock_domains = {
      safety_deadlines: 'controlled',
      SDK_and_debounce: 'original real asynchronous callbacks',
      wall_clock_timing_claim: false
    }
    observations.map_component_bridge_positive_control = componentGateReached
    observations.held_ready = heldReady?.ok ?? null
    observations.late_disposals = lateDisposals
    observations.actual_settlements = harness.settlements
    const schedules = [
      ...harness.timerSchedule,
      ...harness.children.flatMap(child => child.observations.timer_schedule_ms || [])
    ]
    observations.runtime_timer_schedule_ms = schedules
    const deadlineNames = {
      g2_s2_component_ms: 10000,
      default_renderer_ms: 12000,
      default_request_ms: 15000,
      map_bridge_ms: 30000,
      map_component_ms: 31000,
      map_renderer_ms: 32000,
      map_ui_ms: 35000
    }
    for (const [name, ms] of Object.entries(deadlineNames))
      if (schedules.includes(ms))
        check(
          name,
          schedules.find(value => value === ms),
          trace.expected[name]
        )
    check(
      'late_publish',
      !same(before.canonical.customFilter, after.canonical.customFilter),
      trace.expected.late_publish
    )
    if (layer === 'request')
      check('request_timeout_result', harness.settlements[0]?.reason, 'paste_timeout')
    if (map) {
      const count = harness.queries.length
      harness.oldChildren[0].mapStore.mapKeyLoaded = false
      harness.oldChildren[0].mapStore.mapCache = {}
      const unavailable = harness.run()
      unavailable.catch(() => undefined)
      await drain(harness.api)
      await clock.advanceTo(clock.now + 35000, () => drain(harness.api))
      await unavailable
      check(
        'map_not_prewarmed_query_count',
        harness.queries.length - count,
        trace.expected.map_not_prewarmed_query_count
      )
    }
    const unavailablePredicates = {}
    for (const predicate of Object.keys(trace.expected))
      if (!observations.predicate_checks?.[predicate])
        unavailablePredicates[predicate] = {
          kind: 'not_created_in_this_sequence',
          reason:
            '冻结expected携带跨family/层级整张策略表，本条steps仅推进指定timer，未创建该配置对应timer',
          future_entry:
            '同源22条中实际创建该family/层级timer的对应轨迹；保留原expected交独立Delta核映射'
        }
    result = {
      observations,
      unavailable_predicates: unavailablePredicates,
      violations,
      injection,
      source_refs: harness.source_refs,
      renderer_observations: [...harness.oldChildren, ...harness.children].map(
        rendererObservations
      ),
      initial_hydration: harness.initialHydration
    }
  } catch (error) {
    primary = error
  } finally {
    release.resolve()
    harness?.children.forEach(child => child.releaseDraw?.())
    if (harness) {
      try {
        await harness.cleanup(primary)
      } catch (error) {
        primary = error
      }
    }
    clock.dispose()
  }
  if (primary) throw primary
  result.cleanup = harness.scope.report
  return result
}
