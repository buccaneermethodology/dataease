import fs from 'node:fs/promises'
import path from 'node:path'
import { pathToFileURL, fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'

const output = path.dirname(fileURLToPath(import.meta.url))
const temporary = (await fs.readFile(path.join(output, 'tmp-location.txt'), 'utf8')).trim()
const tests = path.join(temporary, 'source/core/core-frontend/tests/quality/s049-paste-reliability')
const { loadRegistry } = await import(pathToFileURL(path.join(tests, 'registry.mjs')))
const { createWrapperHarness } = await import(pathToFileURL(path.join(tests, 'wrapper-traces.mjs')))
const registry = await loadRegistry()
const results = []

for (const mode of ['compensation-W16', 'session-ABA']) {
  const traceId = mode === 'session-ABA'
    ? 'S049-OWNER-FOREIGN-EDIT/session-ABA/external-first'
    : 'S049-U01/compensation-fails-W16'
  const trace = registry.traces.find(trace => trace.id === traceId)
  const fixture = registry.materialized_fixtures[trace.fixture_id]
  const events = []
  const identities = new WeakMap()
  let identitySequence = 0
  const identity = value => {
    if (value === undefined) return 'undefined'
    if (value === null) return 'null'
    if (typeof value !== 'object' && typeof value !== 'function') return String(value)
    if (!identities.has(value)) identities.set(value, 'object-' + ++identitySequence)
    return identities.get(value)
  }
  let harness, primary, stop, armed = false, failed = false, replaced = false
  const snapshot = state => ({
    component: identity(state.chartComponent.value),
    activeKey: state.pasteActiveKey.value,
    nodeKeys: state.pasteNodes.value.map(node => node.key)
  })
  try {
    harness = await createWrapperHarness(fixture, {
      afterMount({ store, state }) {
        stop = store.api.watch(() => state.chartComponent.value, (next, previous) => {
          if (armed) events.push({ kind: 'component-watch', next: identity(next), previous: identity(previous), ...snapshot(state), stack: new Error().stack.split('\n').slice(1, 13) })
        }, { flush: 'sync' })
      },
      onWrite(site, stage, context) {
        if (!armed) return
        events.push({ kind: 'write', site, stage, compensation: context.compensation, ...snapshot(context.state) })
        if (mode === 'session-ABA' && site === 'W16' && stage === 'after' && !replaced) {
          replaced = true
          const dv = context.store.dv
          dv.invalidateQuerySingleSelectSession()
          dv.updateCurDvInfo({ ...JSON.parse(JSON.stringify(dv.dvInfo)), id: null, name: 'replacement', dataState: 'prepare' })
          dv.canvasViewInfo = { replacement: { id: 'replacement', customFilter: { logic: 'and', items: [] } } }
          dv.setComponentData([])
          assert.equal(dv.beginQuerySingleSelectSession({ resourceId: null, isTemplate: false, createInitCompleted: true, rootEmpty: true }).ok, true)
          events.push({ kind: 'owner-replaced', ...snapshot(context.state) })
          failed = true
          throw Error('CONTROLLED_FORWARD_FAILURE:W16')
        }
        if (mode === 'compensation-W16' && !context.compensation && site === 'W22' && stage === 'after' && !failed) {
          failed = true
          throw Error('CONTROLLED_FORWARD_FAILURE:W22')
        }
        if (mode === 'compensation-W16' && failed && context.compensation && site === 'W16' && stage === 'before') {
          throw Error('CONTROLLED_FORWARD_FAILURE:compensation-W16')
        }
      }
    })
    const before = snapshot(harness.state)
    const oldComponent = harness.state.chartComponent.value
    armed = true
    const settlement = await harness.run()
    for (let count = 0; count < 4; count++) await harness.api.nextTick()
    const after = snapshot(harness.state)
    results.push({
      mode, traceId, fixtureId: trace.fixture_id,
      before, after, settlement, events,
      componentRestored: harness.state.chartComponent.value === oldComponent,
      currentComponentIsUndefined: harness.state.chartComponent.value === undefined,
      children: harness.children.map(child => ({
        component: identity(child.component),
        handleComponent: identity(child.handle?.component),
        handleHasOwnComponent: Object.hasOwn(child.handle || {}, 'component'),
        disposalCount: child.handleDisposals,
        matchesComponent: harness.state.chartComponent.value === child.component,
        matchesHandleComponent: harness.state.chartComponent.value === child.handle?.component
      })),
      compensationAttempts: harness.writes.filter(write => write.compensation)
    })
  } catch (error) {
    primary = error
  } finally {
    armed = false
    stop?.()
    if (harness) await harness.cleanup(primary)
  }
  if (primary) throw primary
}
const result = { executionLayer: '冻结r003真实wrapper/Pinia/renderer入口，复用r002 harness。仅新增只读sync watcher及与原轨迹一致的故障/owner替换回调。原源码与expected保持。', results }
await fs.writeFile(path.join(output, 'renderer-observation-result-r001.json'), JSON.stringify(result, null, 2) + '\n')
process.stdout.write(JSON.stringify(results.map(({ mode, before, after, componentRestored, currentComponentIsUndefined, children }) => ({ mode, before, after, componentRestored, currentComponentIsUndefined, children }))) + '\n')
