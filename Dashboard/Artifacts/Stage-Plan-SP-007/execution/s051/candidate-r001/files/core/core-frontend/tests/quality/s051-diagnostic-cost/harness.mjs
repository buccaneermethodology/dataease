import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { createHash } from 'node:crypto'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createStoreHarness, drain } from '../s049-paste-reliability/harness.mjs'
export { drain }
export const frontend = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..')
export const root = path.resolve(frontend, '../..')
export const sha = x => createHash('sha256').update(x).digest('hex')
const require = createRequire(path.join(frontend, 'package.json'))
const { compile } = require('@vue/compiler-dom')
export const fixture = () => ({
  rows: Array.from({ length: 4096 }, (_, r) =>
    Array.from({ length: 8 }, (_, c) => `s051-${r}-${c}`)
  ),
  extra: [0, null, false]
})
export const source = () => ({
  tableId: 'dataset',
  fields: [{ id: 'city', deType: 0 }],
  fieldsReady: true,
  tree: {
    logic: 'and',
    items: [
      { type: 'item', fieldId: 'city', filterType: 'enum', enumValue: ['北京'], subTree: null }
    ]
  }
})
export async function createDiagnosticHarness(options = {}) {
  const prior = Object.getOwnPropertyDescriptor(globalThis, '__s051Maintenance')
  const count = Object.fromEntries(
    [
      'clipboard_read_clone',
      'observation_read_clone',
      'response_capture_clone',
      'diagnostic_serialize',
      'light_projection_serialize',
      'full_output_compose'
    ].map(x => [x, 0])
  )
  const anchors = []
  const port = {
    count,
    meta: value => value,
    readObservation: value => value,
    heavy: value => {
      if (value !== null && options.disconnect !== 'diagnostic_serialize')
        count.diagnostic_serialize++
      return JSON.stringify(value)
    },
    light: value => {
      count.light_projection_serialize++
      return JSON.stringify(value)
    }
  }
  globalThis.__s051Maintenance = port
  let h,
    now = 1000,
    sequence = 0
  const timers = new Map(),
    apps = []
  const instrumentSource = (name, original) => {
    let raw = original
    const once = (from, to) => {
      assert.equal(raw.split(from).length, 2, 'INSTRUMENT_ANCHOR:' + name + ':' + from)
      anchors.push({ path: name, source_sha256: sha(original), anchor: from, replacement: to })
      raw = raw.replace(from, to)
    }
    if (name.endsWith('/mvp-chart-filter-copy.ts')) {
      once(
        'return freeze(cloneDeep(clip))',
        'globalThis.__s051Maintenance.count.clipboard_read_clone++; return freeze(cloneDeep(clip))'
      )
      once(
        'return pasteObservation?.targetId === targetId ? cloneDeep(pasteObservation) : null',
        'return pasteObservation?.targetId === targetId ? (' +
          (options.disconnect === 'observation_read_clone'
            ? ''
            : 'globalThis.__s051Maintenance.count.observation_read_clone++, ') +
          'globalThis.__s051Maintenance.readObservation(cloneDeep(pasteObservation))) : null'
      )
      once(
        'observation.responseData = cloneDeep(data)',
        'observation.responseData = cloneDeep(data); ' +
          (options.disconnect === 'response_capture_clone'
            ? ''
            : 'globalThis.__s051Maintenance.count.response_capture_clone++')
      )
    }
    if (name.endsWith('/useChartFilterCopyMvp.ts')) {
      once(
        '    diagnostic,\n    diagnosticOpen,',
        '    diagnosticFields: fields, diagnosticFieldsReady: fieldsReady,\n    diagnostic,\n    diagnosticOpen,'
      )
      once(
        'const meta = getMvpFilterDiagnosticMeta()',
        'const meta = globalThis.__s051Maintenance.meta(getMvpFilterDiagnosticMeta())'
      )
      once('JSON.stringify(observation)', 'globalThis.__s051Maintenance.heavy(observation)')
      once(
        'JSON.stringify(getMvpPasteObservation(view.value?.id))',
        'globalThis.__s051Maintenance.heavy(getMvpPasteObservation(view.value?.id))'
      )
      once('JSON.stringify(small)', 'globalThis.__s051Maintenance.light(small)')
      once(
        'JSON.stringify(smallProjection())',
        'globalThis.__s051Maintenance.light(smallProjection())'
      )
      once(
        'output = projectionJson.slice(0, -1)',
        'globalThis.__s051Maintenance.count.full_output_compose++; output = projectionJson.slice(0, -1)'
      )
    }
    if (
      options.environment &&
      (name.endsWith('/useChartFilterCopyMvp.ts') || name.endsWith('/mvp-chart-filter-copy.ts'))
    ) {
      raw = raw
        .replaceAll('import.meta.env.DEV', JSON.stringify(options.environment.DEV))
        .replaceAll(
          'import.meta.env.VITE_FILTER_COPY_DEV_VALIDATION',
          JSON.stringify(options.environment.flag)
        )
    }
    return options.missingAnchor && name.endsWith('/useChartFilterCopyMvp.ts')
      ? (() => {
          throw Error('INSTRUMENT_ANCHOR:controlled_missing')
        })()
      : raw
  }
  const restore = () => {
    if (prior) Object.defineProperty(globalThis, '__s051Maintenance', prior)
    else delete globalThis.__s051Maintenance
  }
  try {
    const environment = options.environment
    h = await createStoreHarness(undefined, {
      ...options,
      scopeOptions: { cleanupFailure: options.cleanupFailure },
      instrumentSource,
      ...(environment ? { beforeInitialValidation: undefined } : {})
    })
    // Environment defines are selected by the existing harness fixture, not a mock of the copy API.
    const { api, dv } = h
    const setTimer = (fn, delay, repeat) => {
      const id = ++sequence
      timers.set(id, { fn, delay, repeat, due: now + delay })
      return id
    }
    globalThis.performance = { now: () => now }
    globalThis.window = {
      setInterval: (fn, ms) => setTimer(fn, ms, true),
      clearInterval: id => timers.delete(id),
      setTimeout: (fn, ms) => setTimer(fn, ms, false),
      clearTimeout: id => timers.delete(id)
    }
    const raw = await readFile(
      path.join(frontend, 'src/views/chart/components/editor/index.vue'),
      'utf8'
    )
    const template = raw.match(/<details\s+v-if="filterCopyEnabled"[\s\S]*?<\/details>/)?.[0]
    assert.ok(template, 'EXACT_EDITOR_DETAILS_TEMPLATE')
    const render = new Function(
      'Vue',
      compile(template, { mode: 'function', prefixIdentifiers: true }).code
    )(api)
    const node = (type, text = '') => ({ type, text, props: {}, children: [], parent: null })
    const renderer = api.createRenderer({
      createElement: type => node(type),
      createText: text => node('#text', text),
      createComment: text => node('#comment', text),
      setText: (n, text) => {
        n.text = text
      },
      setElementText: (n, text) => {
        n.text = text
        n.children = []
      },
      patchProp: (n, k, _old, value) => {
        n.props[k] = value
      },
      insert(n, parent, anchor = null) {
        if (n.parent) {
          const i = n.parent.children.indexOf(n)
          if (i >= 0) n.parent.children.splice(i, 1)
        }
        n.parent = parent
        const i = anchor ? parent.children.indexOf(anchor) : -1
        parent.children.splice(i < 0 ? parent.children.length : i, 0, n)
      },
      remove(n) {
        if (n.parent) n.parent.children.splice(n.parent.children.indexOf(n), 1)
        n.parent = null
      },
      parentNode: n => n.parent,
      nextSibling: n => n.parent?.children[n.parent.children.indexOf(n) + 1] || null
    })
    dv.dvInfo.id = 'resource'
    dv.editMode = 'edit'
    const mount = () => {
      const view = api.ref({
        id: 'target',
        tableId: 'dataset',
        type: 'bar',
        render: 'antv',
        customFilter: { logic: 'and', items: [] }
      })
      let hook
      const app = renderer.createApp({
        setup() {
          hook = api.useChartFilterCopyMvp(view)
          return {
            filterCopyEnabled: hook.enabled,
            filterCopyDiagnostic: hook.diagnostic,
            filterCopyDiagnosticOpen: hook.diagnosticOpen,
            setFilterCopyDiagnosticOpen: hook.setDiagnosticOpen,
            t: x => x
          }
        },
        render
      })
      const container = node('root')
      h.scope.mount(app, container)
      apps.push(app)
      const detail = () => container.children.find(n => n.type === 'details')
      return {
        view,
        app,
        container,
        get hook() {
          return hook
        },
        async toggle(open) {
          const n = detail()
          assert.ok(n, 'REAL_DETAILS_NODE')
          n.props.onToggle({ currentTarget: { open } })
          await drain(api)
        },
        detail
      }
    }
    const mounted = mount()
    await drain(api)
    mounted.hook.permission.value = 'allow'
    await drain(api)
    const snap = () => ({ ...count })
    const delta = before =>
      Object.fromEntries(Object.entries(count).map(([k, v]) => [k, v - before[k]]))
    return {
      ...h,
      port: h.port,
      probe: port,
      count,
      anchors,
      template,
      template_sha256: sha(template),
      mount,
      ...mounted,
      snap,
      delta,
      timers,
      get now() {
        return now
      },
      setNow(value) {
        now = value
      },
      async advance(target) {
        let iterations = 0
        while (true) {
          const entry = [...timers]
            .filter(([, t]) => t.due <= target)
            .sort((a, b) => a[1].due - b[1].due)[0]
          if (!entry) break
          assert.ok(++iterations < 20000, 'TIMER_SPIN')
          const [id, t] = entry
          now = t.due
          if (t.repeat) t.due += t.delay
          else timers.delete(id)
          t.fn()
          await drain(api)
        }
        now = target
        await drain(api)
      },
      async cleanup(primary) {
        try {
          h.port.route.path = '/closed'
          const result = await h.cleanup(primary)
          assert.equal(timers.size, 0, 'HOOK_TIMER_LEAK')
          return result
        } finally {
          restore()
        }
      }
    }
  } catch (error) {
    try {
      if (h) await h.cleanup(error)
    } finally {
      restore()
    }
    throw error
  }
}
