import assert from 'node:assert/strict'
import path from 'node:path'
import fs from 'node:fs'
import { pathToFileURL } from 'node:url'
import { createRequire } from 'node:module'
import { createHash } from 'node:crypto'
const require = createRequire(path.resolve('package.json'))
const mitt = require('mitt').default || require('mitt')
const { loadRegistry } = await import(pathToFileURL(path.resolve('tests/quality/s049-paste-reliability/registry.mjs')))
const { createStoreHarness } = await import(pathToFileURL(path.resolve('tests/quality/s049-paste-reliability/harness.mjs')))
const registry = await loadRegistry()
const trace = registry.traces.find(trace => trace.id === 'S049-RESOURCE-WRAPPER/receiver-unregister/wrapper-s2/handle-then-unmount')
const fixture = registry.materialized_fixtures[trace.fixture_id]
const h = await createStoreHarness(fixture, { beforeInitialValidation: context => Object.assign(context.port.emitter, mitt()) })
const bus = h.port.emitter
const originalOff = bus.off
const controls = []
let primary
try {
  for (const mode of ['before-once', 'before-persistent', 'after-effect', 'reentrant', 'old-after-successor', 'same-id-successor']) {
    const id = 's049-mitt-control-' + mode
    const key = 'paste-chart-filter-' + id
    const sentinel = Error('REAL_MITT_' + mode)
    const unregister = h.api.registerMvpPasteReceiver(id, request => request.resolve({ ok: true }))
    assert.equal(typeof unregister, 'function')
    const oldListener = bus.all.get(key)[0]
    const entries = []
    let calls = 0
    bus.off = (event, listener) => {
      calls++
      entries.push({ call: calls, same_key: event === key, same_old_listener: listener === oldListener })
      if (mode === 'before-persistent' || (mode === 'before-once' && calls === 1)) throw sentinel
      if (mode === 'reentrant') unregister()
      originalOff(event, listener)
      if (mode === 'after-effect' && calls === 1) throw sentinel
    }
    const errors = []
    const invoke = () => { try { unregister() } catch (error) { assert.equal(error, sentinel); errors.push(error.message) } }
    invoke()
    const firstRegistered = h.api.hasMvpPasteReceiver(id)
    if (mode === 'before-once' || mode === 'before-persistent') assert.equal(firstRegistered, true)
    else assert.equal(firstRegistered, false)
    let nextCalls = 0
    let nextListener
    let unregisterNext
    if (mode === 'after-effect') {
      unregisterNext = h.api.registerMvpPasteReceiver(id, request => { nextCalls++; request.resolve({ ok: true }) })
      assert.equal(typeof unregisterNext, 'function')
      nextListener = bus.all.get(key)[0]
      assert.notEqual(nextListener, oldListener)
    }
    if (mode === 'before-once' || mode === 'before-persistent' || mode === 'after-effect') invoke()
    const afterTargetAttempts = h.api.hasMvpPasteReceiver(id)
    if (mode === 'before-persistent') {
      assert.equal(calls, 2)
      assert.equal(afterTargetAttempts, true)
      originalOff(key, oldListener)
    } else {
      if (mode === 'after-effect') assert.equal(bus.all.get(key)[0], nextListener)
      else assert.equal(afterTargetAttempts, false)
      if (!unregisterNext) {
        unregisterNext = h.api.registerMvpPasteReceiver(id, request => { nextCalls++; request.resolve({ ok: true }) })
        assert.equal(typeof unregisterNext, 'function')
        nextListener = bus.all.get(key)[0]
      }
      const beforeOld = calls
      unregister()
      assert.equal(calls, beforeOld)
      assert.equal(bus.all.get(key)[0], nextListener)
      const result = await h.api.requestMvpFilterPaste({ operationId: 1, targetId: id, editSessionId: 1, candidateTree: {}, isCurrent: () => true })
      assert.equal(result.ok, true)
      assert.equal(nextCalls, 1)
    }
    if (mode === 'reentrant') assert.equal(calls, 1)
    controls.push({ mode, off_entries: entries, first_registered: firstRegistered, registered_after_target_attempts: afterTargetAttempts,
      errors, error_identity_preserved: true, next_calls: nextCalls, successor_listener_preserved: nextListener ? bus.all.get(key)[0] === nextListener : null })
    bus.off = originalOff
    unregisterNext?.()
    for (const listener of [...(bus.all.get(key) || [])]) originalOff(key, listener)
  }
} catch (error) { primary = error } finally { bus.off = originalOff }
const sourceRefs = h.source_refs
const cleanup = await h.cleanup(primary)
if (primary) throw primary
const mittPath = require.resolve('mitt')
process.stdout.write(JSON.stringify({ schema_version: 's049_receiver_mitt_controls_v1', original_case_denominator_contribution: 0,
  assertions: 'pass', layer: '真实registerMvpPasteReceiver函数、真实request与已安装mitt方法，注入只包裹实际off入口',
  mitt: { path: mittPath, sha256: createHash('sha256').update(fs.readFileSync(mittPath)).digest('hex') },
  controls, source_refs: sourceRefs, cleanup }, null, 2) + '\n')
