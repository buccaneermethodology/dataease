import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { createHash } from 'node:crypto'
import {
  createHarness,
  clone,
  deferred,
  drain,
  frontend,
  root,
  extractSfcFunction
} from './harness.mjs'
const casesPath = path.join(
  root,
  'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s048/cases-r002.json'
)
const casesBytes = await readFile(casesPath)
assert.equal(
  createHash('sha256').update(casesBytes).digest('hex'),
  '930e7362dfd5c56378a5dc27102baabec37d964dc402ff658b4435337ed3341d',
  'FROZEN_CASE_DRIFT'
)
const cases = JSON.parse(casesBytes).cases
const fixtures = JSON.parse(
  await readFile(new URL('./fixtures-r001.json', import.meta.url), 'utf8')
)
assert.equal(
  createHash('sha256')
    .update(await readFile(path.join(root, fixtures.source)))
    .digest('hex'),
  fixtures.source_sha256
)
assert.equal(
  fixtures.source_sha256,
  '03613abf4395405162baa736a7592dcaa1bc5be706b7b56960cd96860d93e371'
)
assert.deepEqual(
  fixtures.query,
  JSON.parse(await readFile(path.join(root, fixtures.source), 'utf8')).cases[0].input,
  'S048_FIXTURE_LINEAGE_DRIFT'
)
const tests = new Map()
const frozenIds = cases.map(c => c.id)
assert.equal(new Set(frozenIds).size, 39, 'FROZEN_CASE_DUPLICATE')
const registerCase = (registry, id, fn) => {
  assert.ok(frozenIds.includes(id), 'UNKNOWN_CASE_ID:' + id)
  assert.ok(!registry.has(id), 'DUPLICATE_CASE_ID:' + id)
  registry.set(id, fn)
}
const test = (id, fn) => registerCase(tests, 'S048-' + id, fn)
const validateCaseRegistry = registry =>
  assert.deepEqual([...registry.keys()], frozenIds, 'CASE_IDENTITY_OR_ORDER_MISMATCH')
const saveRequests = ctx =>
  ctx.port.requests.filter(x => /\/(saveCanvas|updateCanvas)$/.test(x.url))
const state = ctx => ctx.dv.querySingleSelectLifecycleState()
const start = (ctx, cb = () => {}, params = null) =>
  ctx.api.canvasSaveWithCompletion
    ? ctx.api.canvasSaveWithCompletion(params, cb)
    : { publicCompletion: ctx.api.canvasSaveWithParams(params, cb), terminal: null }
const finish = async execution => {
  let value, error
  try {
    value = await execution.publicCompletion
  } catch (e) {
    error = e
  }
  const terminal = execution.terminal ? await execution.terminal : null
  return { value, error, terminal }
}
const prepareHistory = ctx => {
  ctx.snapshot.recordSnapshot('one')
  ctx.dv.componentData[0].style.width = 580
  ctx.snapshot.recordSnapshot('two')
}
const edit = (ctx, kind) => {
  if (kind === 'CONFIRM') {
    ctx.confirm()
  } else if (kind === 'STYLE-EDIT') {
    ctx.dv.componentData[0].style.width = 777
    ctx.dv.markQuerySingleSelectDocumentEdited()
  } else {
    ctx.snapshot.snapshotDisableTime = 0
    ctx.snapshot[kind.toLowerCase()]()
  }
}
const captured = ctx =>
  ctx.dv.captureQuerySingleSelectSave({
    componentData: clone(ctx.dv.componentData),
    canvasStyleData: clone(ctx.dv.canvasStyleData),
    canvasViewInfo: clone(ctx.dv.canvasViewInfo),
    appData: null,
    queryDesignOverlay: null,
    dvInfo: clone(ctx.dv.dvInfo),
    checkVersion: null,
    contentId: 'captured-content'
  })
const makeUpdate = async ctx => {
  const e = start(ctx)
  await finish(e)
  assert.equal(ctx.dv.dvInfo.id, 'server-id')
  ctx.dv.markQuerySingleSelectDocumentEdited()
  ctx.snapshot.styleChangeTimes = 4
}
test('PINIA-UNDO', async ctx => {
  prepareHistory(ctx)
  const n = ctx.snapshot.snapshotData.length
  ctx.snapshot.undo()
  assert.equal(state(ctx).phase, 'open')
  assert.equal(ctx.dv.componentData[0].style.width, 550)
  assert.equal(ctx.dv.readQuerySingleSelectDesign(ctx.dv.componentData[0]).ok, true)
  assert.equal(ctx.dv.querySingleSelectAllows(ctx.dv.componentData[0]), true)
  ctx.snapshot.redo()
  assert.equal(state(ctx).phase, 'open')
  assert.equal(ctx.dv.componentData[0].style.width, 580)
  assert.equal(ctx.snapshot.snapshotData.length, n)
})
test('HISTORY-PUBLISHED-ROOT', async ctx => {
  ctx.snapshot.recordSnapshot('one')
  const p = ctx.dv.prepareQuerySingleSelectHistory(
    ctx.api.toRaw(ctx.snapshot.snapshotData[0]),
    ctx.dv.dvInfo
  )
  assert.equal(p.ok, true)
  let events
  ctx.dv.commitQuerySingleSelectHistory(p, {
    moveIndex() {},
    publishSnapshot: v => {
      events = ctx.snapshot.snapshotPublish(v, true)
    },
    publishSelection() {},
    publishEvents: () => events?.()
  })
  assert.equal(ctx.api.toRaw(ctx.dv.curComponent), ctx.api.toRaw(ctx.dv.componentData[0]))
  assert.equal(ctx.dv.querySingleSelectAllows(ctx.dv.componentData[0]), true)
  assert.equal(ctx.dv.readQuerySingleSelectDesign(ctx.dv.componentData[0]).ok, true)
})
test('MANIFEST-OWNERSHIP', async ctx => {
  ctx.snapshot.recordSnapshot('one')
  const before = state(ctx).revision
  ctx.snapshot.undo()
  ctx.snapshot.redo()
  assert.equal(state(ctx).revision, before)
  const raw = {
    componentData: clone(ctx.dv.componentData),
    dvInfo: { id: 'fake', contentId: 'fake' },
    canvasStyleData: { width: 9 }
  }
  assert.equal(ctx.dv.recordQuerySingleSelectManifest(raw, false), false)
  const p = ctx.dv.prepareQuerySingleSelectHistory(clone(raw), ctx.dv.dvInfo)
  assert.equal(p.reason, 'MANIFEST_UNAVAILABLE')
  assert.equal(p.fallback.dvInfo.id, null)
  assert.equal(p.fallback.dvInfo.contentId, 'old-content')
})
for (const kind of ['DATE', 'MULTIPLE', 'MULTI-CONDITION', 'MANAGED-POSITIVE', 'MANAGED-REJECT'])
  test('CONFIRM-' + kind, async ctx => {
    const q = clone(fixtures.query.propValue)
    if (kind === 'DATE') {
      q[0].displayType = '1'
      q[0].field.deType = 1
      q[0].defaultValueCheck = false
    }
    if (kind === 'MULTIPLE') {
      q[0].multiple = true
      q[0].defaultValueCheck = false
      q[0].defaultMapValue = []
    }
    if (kind === 'MULTI-CONDITION') {
      q.push({ ...clone(q[0]), id: 'query-condition-2' })
    }
    if (kind === 'MANAGED-REJECT') q[0].unknownCandidateField = 'reject'
    const mounted = ctx.mount(q)
    const before = clone(ctx.dv.componentData),
      cache = ctx.snapshot.snapshotCacheTimes
    mounted.click()
    await drain(ctx.api)
    if (kind === 'MANAGED-REJECT') {
      assert.equal(mounted.state.dialogVisible, true)
      assert.deepEqual(clone(ctx.dv.componentData), before)
      assert.equal(ctx.port.events.length, 0)
      assert.ok(ctx.port.messages.length > 0)
      mounted.click()
      await drain(ctx.api)
      assert.deepEqual(clone(ctx.dv.componentData), before)
      assert.equal(ctx.port.events.length, 0)
    } else {
      assert.equal(mounted.state.dialogVisible, false)
      assert.equal(ctx.snapshot.snapshotCacheTimes, cache + 1)
      assert.deepEqual(ctx.port.events, ['reRenderAll', 'queryData'])
      if (kind === 'DATE') assert.equal(ctx.dv.componentData[0].propValue[0].displayType, '1')
      if (kind === 'MULTIPLE') assert.equal(ctx.dv.componentData[0].propValue[0].multiple, true)
      if (kind === 'MULTI-CONDITION') assert.equal(ctx.dv.componentData[0].propValue.length, 2)
      if (kind === 'MANAGED-POSITIVE') {
        assert.equal(state(ctx).phase, 'open')
        assert.equal(ctx.dv.readQuerySingleSelectDesign(ctx.dv.componentData[0]).ok, true)
      }
    }
    mounted.unmount()
  })
for (const kind of ['CONFIRM', 'UNDO', 'REDO'])
  test('PRECHECK-' + kind, async ctx => {
    prepareHistory(ctx)
    if (kind === 'REDO') ctx.snapshot.undo()
    ctx.dv.appData = { datasetFolderPid: 'folder', datasetFolderName: 'datasets' }
    const gate = deferred()
    const original = ctx.port.request
    ctx.port.request = o => (o.url.endsWith('/appCanvasNameCheck') ? gate.promise : original(o))
    let callbacks = 0
    const e = start(ctx, () => callbacks++)
    edit(ctx, kind)
    const rootBefore = clone(ctx.dv.componentData)
    gate.resolve({ data: 'success' })
    await finish(e)
    assert.equal(saveRequests(ctx).length, 1)
    assert.notDeepEqual(JSON.parse(saveRequests(ctx)[0].data.componentData), [])
    assert.deepEqual(state(ctx).pending, [])
    assert.equal(callbacks, 0)
    assert.equal(state(ctx).dirty, true)
    assert.deepEqual(clone(ctx.dv.componentData), rootBefore)
    assert.equal(ctx.dv.dvInfo.id, 'server-id')
    assert.equal(state(ctx).targetId, 'server-id')
  })
test('CREATE-SCALAR', async ctx => {
  let callbacks = 0
  const e = start(ctx, () => callbacks++)
  const r = await finish(e)
  assert.equal(callbacks, 1)
  assert.equal(ctx.dv.dvInfo.id, 'server-id')
  assert.equal(state(ctx).targetId, 'server-id')
  assert.deepEqual(state(ctx).pending, [])
  assert.deepEqual(state(ctx).outcomeUnknown, [])
  assert.equal(state(ctx).dirty, false)
  assert.notEqual(ctx.dv.dvInfo.contentId, 'old-content')
  ctx.dv.markQuerySingleSelectDocumentEdited()
  await finish(start(ctx))
  assert.equal(saveRequests(ctx)[1].url, '/dataVisualization/updateCanvas')
  assert.equal(state(ctx).dirty, false)
  if (e.terminal) assert.equal(r.terminal.application, 'clean')
})
for (const kind of ['CONFIRM', 'UNDO', 'STYLE-EDIT'])
  test('INFLIGHT-CREATE-' + kind, async ctx => {
    prepareHistory(ctx)
    const gate = deferred()
    ctx.port.request = o => {
      ctx.port.requests.push(clone(o))
      return gate.promise
    }
    let callbacks = 0
    const e = start(ctx, () => callbacks++)
    await drain(ctx.api)
    assert.equal(saveRequests(ctx).length, 1)
    edit(ctx, kind)
    const current = clone(ctx.dv.componentData)
    gate.resolve({ data: 'server-id' })
    await finish(e)
    assert.equal(ctx.dv.dvInfo.id, 'server-id')
    assert.equal(state(ctx).targetId, 'server-id')
    assert.equal(ctx.dv.dvInfo.contentId, 'old-content')
    assert.equal(callbacks, 0)
    assert.equal(state(ctx).dirty, true)
    assert.deepEqual(clone(ctx.dv.componentData), current)
    ctx.port.request = async o => {
      ctx.port.requests.push(clone(o))
      return { data: { status: 2 } }
    }
    await finish(start(ctx))
    assert.equal(saveRequests(ctx)[1].url, '/dataVisualization/updateCanvas')
  })
for (const mode of ['CREATE', 'UPDATE']) {
  test('UNSENT-' + mode, async ctx => {
    if (mode === 'UPDATE') await makeUpdate(ctx)
    ctx.dv.appData = { datasetFolderPid: 'x', datasetFolderName: 'x' }
    let callbacks = 0
    const before = saveRequests(ctx).length
    ctx.port.request = async () => ({ data: 'repeat' })
    await finish(start(ctx, () => callbacks++))
    assert.equal(saveRequests(ctx).length, before)
    assert.deepEqual(state(ctx).pending, [])
    assert.deepEqual(state(ctx).outcomeUnknown, [])
    assert.equal(state(ctx).dirty, true)
    assert.equal(callbacks, 0)
  })
  test('UNKNOWN-' + mode, async ctx => {
    if (mode === 'UPDATE') await makeUpdate(ctx)
    ctx.port.request = async o => {
      ctx.port.requests.push(clone(o))
      if (o.url.endsWith('nameCheck')) return { data: 'success' }
      throw Error('controlled transport failure')
    }
    let callbacks = 0
    await finish(start(ctx, () => callbacks++))
    assert.deepEqual(state(ctx).pending, [])
    assert.equal(state(ctx).outcomeUnknown.length, 1)
    assert.equal(state(ctx).dirty, true)
    assert.equal(callbacks, 0)
    if (mode === 'CREATE') {
      const before = saveRequests(ctx).length
      await finish(start(ctx))
      assert.equal(saveRequests(ctx).length, before)
    }
  })
  test('DEFINITE-FAILURE-' + mode, async ctx => {
    if (mode === 'UPDATE') await makeUpdate(ctx)
    const p = captured(ctx)
    assert.equal(p.ok, true)
    assert.equal(ctx.dv.markQuerySingleSelectSaveSent(p.token), true)
    assert.equal(
      ctx.dv.settleQuerySingleSelectSave(p.token, { status: 'definitely_not_written' }).ok,
      true
    )
    assert.deepEqual(state(ctx).pending, [])
    assert.deepEqual(state(ctx).outcomeUnknown, [])
    assert.equal(state(ctx).dirty, true)
    await finish(start(ctx))
    assert.equal(state(ctx).dirty, false)
  })
}
test('CREATE-MISSING-ID', async ctx => {
  ctx.port.request = async o => {
    ctx.port.requests.push(clone(o))
    return { data: { id: 'malformed' } }
  }
  let callbacks = 0
  await finish(start(ctx, () => callbacks++))
  assert.equal(ctx.dv.dvInfo.id, null)
  assert.equal(state(ctx).targetId, null)
  assert.equal(state(ctx).outcomeUnknown.length, 1)
  assert.equal(callbacks, 0)
  assert.ok(ctx.port.messages.length > 0)
})
// Identity trajectories use a known update seed to isolate ABA from the independent create-ID defect.
const seedUpdate = ctx => {
  const p = captured(ctx)
  assert.equal(p.ok, true)
  ctx.dv.settleQuerySingleSelectSave(
    p.token,
    { status: 'success', resourceId: 'seed-id' },
    p.capture.intentDigest
  )
  ctx.dv.updateCurDvInfo({ ...clone(ctx.dv.dvInfo), id: 'seed-id', optType: null })
  ctx.dv.markQuerySingleSelectDocumentEdited()
}
for (const axis of ['TARGET', 'OPTTYPE', 'IDENTITY', 'UNMOUNT'])
  for (const timing of ['PRECHECK', 'INFLIGHT'])
    test(timing + '-' + axis, async ctx => {
      seedUpdate(ctx)
      const gate = deferred()
      let callbacks = 0
      const original = ctx.port.request
      ctx.dv.appData =
        timing === 'PRECHECK' ? { datasetFolderPid: 'folder', datasetFolderName: 'datasets' } : null
      ctx.port.request = o => {
        if (
          (timing === 'PRECHECK' && o.url.endsWith('/appCanvasNameCheck')) ||
          (timing === 'INFLIGHT' && o.url.endsWith('/updateCanvas'))
        ) {
          ctx.port.requests.push(clone(o))
          return gate.promise
        }
        return original(o)
      }
      const e = start(ctx, () => callbacks++)
      await drain(ctx.api)
      const oldInfo = clone(ctx.dv.dvInfo),
        oldRoot = clone(ctx.dv.componentData),
        content = ctx.dv.dvInfo.contentId
      if (axis === 'TARGET') {
        ctx.dv.dvInfo.id = 'foreign-id'
        ctx.dv.dvInfo.id = oldInfo.id
      }
      if (axis === 'OPTTYPE') {
        ctx.dv.dvInfo.optType = 'copy'
        ctx.dv.dvInfo.optType = oldInfo.optType
      }
      if (axis === 'IDENTITY') {
        ctx.user.setUid('user-b')
        ctx.user.setUid('user-a')
        ctx.user.setOid('org-b')
        ctx.user.setOid('org-a')
      }
      if (axis === 'UNMOUNT') ctx.dv.invalidateQuerySingleSelectSession()
      gate.resolve({ data: timing === 'PRECHECK' ? 'success' : { status: 2 } })
      await finish(e)
      assert.equal(callbacks, 0)
      assert.deepEqual(state(ctx).pending, [])
      assert.deepEqual(clone(ctx.dv.componentData), oldRoot)
      assert.equal(ctx.dv.dvInfo.contentId, content)
      if (timing === 'PRECHECK') assert.equal(saveRequests(ctx).length, 0)
      if (timing === 'INFLIGHT' && axis !== 'UNMOUNT')
        assert.ok(state(ctx).archivedAckSeqs.length > 0)
    })
test('UPDATE-OVERLAP-ORDERS', async ctx => {
  await makeUpdate(ctx)
  const gates = [deferred(), deferred()]
  let n = 0,
    callbacks = 0
  ctx.port.request = o => {
    ctx.port.requests.push(clone(o))
    return o.url.endsWith('/updateCanvas')
      ? gates[n++].promise
      : Promise.resolve({ data: 'success' })
  }
  const a = start(ctx, () => callbacks++),
    b = start(ctx, () => callbacks++)
  await drain(ctx.api)
  assert.equal(n, 2)
  gates[1].resolve({ data: { status: 2 } })
  await finish(b)
  gates[0].resolve({ data: { status: 2 } })
  await finish(a)
  assert.equal(callbacks, 0)
  assert.equal(state(ctx).dirty, true)
  assert.equal(state(ctx).saveOrderUncertain, true)
  assert.deepEqual(state(ctx).pending, [])
  ctx.port.request = async () => ({ data: { status: 2 } })
  await finish(start(ctx, () => callbacks++))
  assert.equal(callbacks, 1)
  assert.equal(state(ctx).dirty, false)
})
test('UNKNOWN-LATE-ACK', async ctx => {
  const p = captured(ctx)
  ctx.dv.markQuerySingleSelectSaveSent(p.token)
  ctx.dv.settleQuerySingleSelectSave(p.token, { status: 'unknown' })
  const before = state(ctx).outcomeUnknown
  const r = ctx.dv.settleQuerySingleSelectSave(p.token, {
    status: 'success',
    resourceId: 'late-id'
  })
  assert.equal(r.ok, false)
  assert.deepEqual(state(ctx).outcomeUnknown, before)
  assert.equal(ctx.dv.dvInfo.id, null)
  assert.equal(state(ctx).blocksCreate, true)
})
test('TOKEN-REPLAY', async ctx => {
  const p = captured(ctx)
  ctx.dv.markQuerySingleSelectSaveSent(p.token)
  assert.equal(
    ctx.dv.settleQuerySingleSelectSave(
      { ...p.token, intentDigest: 'forged' },
      { status: 'success', resourceId: 'bad' }
    ).ok,
    false
  )
  assert.deepEqual(state(ctx).pending, [p.token.seq])
  assert.equal(
    ctx.dv.settleQuerySingleSelectSave(
      p.token,
      { status: 'success', resourceId: 'good' },
      p.capture.intentDigest
    ).ok,
    true
  )
  const before = clone(state(ctx))
  assert.equal(
    ctx.dv.settleQuerySingleSelectSave(p.token, { status: 'success', resourceId: 'bad' }).ok,
    false
  )
  assert.deepEqual(clone(state(ctx)), before)
})
test('UNKNOWN-SCOPE', async ctx => {
  ctx.api.ensureCanvasSaveActivation?.(ctx.dv, ctx.user)
  const p = captured(ctx)
  ctx.dv.markQuerySingleSelectSaveSent(p.token)
  ctx.dv.settleQuerySingleSelectSave(p.token, { status: 'unknown' })
  const unknown = state(ctx).outcomeUnknown
  ctx.dv.createInit('dashboard', null, 'folder', null, 'Probe')
  assert.equal(state(ctx).blocksCreate, true)
  ctx.user.clear()
  assert.deepEqual(state(ctx).outcomeUnknown, unknown)
  assert.equal(state(ctx).blocksCreate, true)
  ctx.user.setUid('another-user')
  assert.equal(state(ctx).blocksCreate, false)
  ctx.user.setUid('user-a')
  assert.equal(state(ctx).blocksCreate, true)
})
test('LOCAL-THROW', async ctx => {
  let callbacks = 0
  const e = start(ctx, () => {
    callbacks++
    throw Error('controlled local failure')
  })
  const r = await finish(e)
  assert.ok(r.error)
  assert.equal(callbacks, 1)
  assert.deepEqual(state(ctx).pending, [])
  assert.deepEqual(state(ctx).outcomeUnknown, [])
  assert.equal(state(ctx).targetId, 'server-id')
  assert.ok(ctx.port.messages.length > 0)
  if (e.terminal) {
    assert.equal(r.terminal.remote, 'success')
    assert.equal(r.terminal.local, 'error')
  }
})
test('SAVE-COMPATIBILITY', async ctx => {
  const gate = deferred(),
    callbackGate = deferred()
  const original = ctx.port.request
  ctx.port.request = o => (o.url.endsWith('/saveCanvas') ? gate.promise : original(o))
  let callbackStarted = 0,
    publicDone = false,
    terminalDone = false
  const e = start(ctx, () => {
    callbackStarted++
    return callbackGate.promise
  })
  e.publicCompletion.then(() => {
    publicDone = true
  })
  e.terminal?.then(() => {
    terminalDone = true
  })
  await drain(ctx.api)
  assert.equal(publicDone, false)
  gate.resolve({ data: 'server-id' })
  await drain(ctx.api)
  assert.equal(publicDone, true)
  assert.equal(callbackStarted, 1)
  assert.equal(terminalDone, false)
  callbackGate.resolve()
  const r = await finish(e)
  assert.equal(r.value.data, 'server-id')
  assert.equal(r.terminal?.application, 'clean')
})
test('TOOLBAR-CALLER-EFFECTS', async ctx => {
  let lease = 0,
    releases = 0,
    publish = 0,
    nav = 0
  ctx.snapshot.styleChangeTimes = 5
  ctx.dv.appData = { datasetFolderPid: 'folder', datasetFolderName: 'datasets' }
  ctx.port.request = async () => ({ data: 'repeat' })
  const file = 'src/components/dashboard/DbToolbar.vue'
  const ports = {
    wsCache: { delete() {} },
    dvInfo: {
      get value() {
        return ctx.dv.dvInfo
      }
    },
    styleChangeTimes: { value: 5 },
    dvMainStore: ctx.dv,
    queryList: { value: [] },
    useEmitt: () => ({ emitter: { emit() {} } }),
    permissionStore: { getCurrentPath: 'isolated' },
    tryShowLoading: () => {
      lease++
    },
    tryHideLoading: () => {
      lease--
      releases++
    },
    canvasSaveWithParams: ctx.api.canvasSaveWithParams,
    canvasSaveWithCompletion: ctx.api.canvasSaveWithCompletion,
    snapshotStore: ctx.snapshot,
    embeddedStore: { baseUrl: null },
    router: {
      replace: async () => {
        nav++
      }
    },
    appData: { value: null },
    initCanvasData() {},
    resourceAppOptShow: { value: false },
    resourceAppOpt: { value: { close() {} } },
    nextTick: ctx.api.nextTick,
    publishStatusChange: async () => {
      publish++
    },
    ElMessage: { success() {} },
    t: x => x
  }
  const save = await extractSfcFunction(
    file,
    'saveResource',
    ports,
    baselineSources.get(path.join(frontend, file))
  )
  save({ withPublish: true, status: 1 })
  await drain(ctx.api)
  assert.equal(lease, 0)
  assert.equal(releases, 1)
  assert.equal(publish, 0)
  assert.equal(nav, 0)
  assert.ok(ctx.snapshot.styleChangeTimes > 0)
})
test('SHARED-FLOW-USED', async ctx => {
  assert.equal(typeof ctx.api.canvasSaveWithCompletion, 'function')
  let callbacks = 0
  const r = await ctx.api.canvasSave(() => callbacks++)
  assert.equal(r, undefined)
  assert.equal(callbacks, 1)
  assert.equal(saveRequests(ctx).length, 1)
  const source = await readFile(path.join(frontend, 'src/utils/canvasUtils.ts'), 'utf8')
  assert.equal((source.match(/method\(capture.payload\)/g) || []).length, 1)
  assert.ok(source.includes('canvasSaveWithCompletion(params, callBack).publicCompletion'))
})
test('QUALITY-EXTENSION', async ctx => {
  const { validateInventory, executeEntry } = await import('../run.mjs')
  const inventory = JSON.parse(
    await readFile(path.join(frontend, 'tests/quality/inventory-r001.json'), 'utf8')
  )
  const entries = validateInventory(inventory)
  assert.equal(entries.length, 57)
  assert.equal(entries.at(-1).path, 'tests/quality/s048-lifecycle-save/check.mjs')
  const missingCase = new Map(tests)
  missingCase.delete(frozenIds[0])
  missingCase.set('S048-UNKNOWN-REPLACEMENT', () => {})
  assert.equal(missingCase.size, 39)
  assert.throws(() => validateCaseRegistry(missingCase), /CASE_IDENTITY/)
  assert.throws(() => registerCase(new Map(), 'S048-UNKNOWN-REPLACEMENT', () => {}), /UNKNOWN_CASE/)
  assert.throws(
    () => registerCase(new Map([[frozenIds[0], () => {}]]), frozenIds[0], () => {}),
    /DUPLICATE_CASE/
  )
  const omitted = clone(inventory)
  delete omitted.extensions_r001
  assert.throws(() => validateInventory(omitted), /S048_EXTENSION/)
  assert.equal(
    executeEntry({ path: 'controlled', entry_command: ['node', '-e', 'process.exitCode=7'] }).exit,
    7
  )
  await assert.rejects(
    createHarness({ extraImport: '@/s048-intentionally-unknown' }),
    /UNKNOWN_IMPORT/
  )
  const old = Object.getOwnPropertyDescriptor(globalThis, '__s048Harness')
  const nested = await createHarness({ scopeOptions: { failAt: 'mount' } })
  let failure
  try {
    const c = nested.setup()
    c.mount()
  } catch (error) {
    failure = error
    assert.match(error.message, /CONTROLLED_MOUNT_FAILURE/)
  } finally {
    await nested.cleanup()
  }
  assert.ok(failure)
  assert.equal(nested.scope.report.temp_removed, true)
  assert.equal(nested.scope.report.unmount_attempts, 1)
  assert.deepEqual(Object.getOwnPropertyDescriptor(globalThis, '__s048Harness'), old)
})
const extend = (name, fn) => {
  const id = 'S048-' + name
  const original = tests.get(id)
  assert.ok(original, 'EXTEND_MISSING_CASE:' + id)
  tests.set(id, async ctx => {
    await original(ctx)
    await fn(ctx)
  })
}
const fresh = async (parent, label, fn, settings = {}, options = {}) => {
  const h = await createHarness(options)
  let c
  try {
    c = h.setup(settings)
    await fn(c)
    parent.subtraces.push({ label, verdict: 'GREEN', observations: observations(c) })
  } catch (error) {
    parent.subtraces.push({
      label,
      verdict: error.code === 'ERR_ASSERTION' ? 'RED' : 'EXECUTION_ERROR',
      evidence_classification:
        c?.repairEvidence && error.code === 'ERR_ASSERTION'
          ? 'business_oracle_failure'
          : error.code === 'ERR_ASSERTION'
          ? 'witness_assertion_unclassified'
          : 'execution_error',
      actual: error.message,
      observations: c ? observations(c) : null
    })
    throw error
  } finally {
    await h.cleanup()
  }
}
extend('CONFIRM-MANAGED-REJECT', async parent => {
  for (const variant of ['display', 'field', 'value', 'raw', 'revision'])
    await fresh(parent, variant, async ctx => {
      const q = clone(fixtures.query.propValue)
      if (variant === 'display') q[0].displayType = 'garbage'
      if (variant === 'field') q[0].field.deType = 999
      if (variant === 'value') q[0].defaultMapValue = [{ illegal: true }]
      const mounted = ctx.mount(q)
      if (variant === 'raw') ctx.confirm()
      // A captured candidate is stale after a real intervening commit; both stale axes remain rejected.
      if (variant === 'revision') {
        const before = state(ctx)
        const p = ctx.dv.prepareQuerySingleSelectConfirmation({
          component: ctx.dv.componentData[0],
          queryRoot: clone(fixtures.query),
          outerRoot: clone(ctx.dv.componentData),
          componentId: 'query-1',
          expectedRevision: before.revision
        })
        ctx.confirm()
        assert.equal(
          ctx.dv.commitQuerySingleSelectConfirmation(p, before.revision, {
            replaceRoot() {
              throw Error('forbidden')
            },
            select() {},
            publishEvents() {}
          }).ok,
          false
        )
        mounted.unmount()
        return
      }
      const before = clone(ctx.dv.componentData)
      mounted.click()
      await drain(ctx.api)
      mounted.click()
      await drain(ctx.api)
      assert.deepEqual(clone(ctx.dv.componentData), before)
      assert.equal(mounted.state.dialogVisible, true)
      assert.equal(ctx.port.events.length, 0)
      assert.ok(ctx.port.messages.length > 0)
    })
})
for (const name of ['PRECHECK-CONFIRM', 'INFLIGHT-CREATE-CONFIRM'])
  extend(name, async parent =>
    fresh(parent, 'ordinary-multiple-confirm-during-create', async ctx => {
      ctx.dv.appData = name.startsWith('PRECHECK')
        ? { datasetFolderPid: 'folder', datasetFolderName: 'datasets' }
        : null
      const gate = deferred(),
        original = ctx.port.request
      ctx.port.request = o => {
        if (o.url.endsWith(name.startsWith('PRECHECK') ? '/appCanvasNameCheck' : '/saveCanvas')) {
          ctx.port.requests.push(clone(o))
          return gate.promise
        }
        return original(o)
      }
      let callbacks = 0
      const e = start(ctx, () => callbacks++)
      await drain(ctx.api)
      const q = clone(fixtures.query.propValue)
      q[0].multiple = true
      q[0].defaultValueCheck = false
      q[0].defaultMapValue = []
      const mounted = ctx.mount(q)
      mounted.click()
      await drain(ctx.api)
      assert.equal(mounted.state.dialogVisible, false)
      gate.resolve({ data: name.startsWith('PRECHECK') ? 'success' : 'server-id' })
      await finish(e)
      assert.equal(ctx.dv.dvInfo.id, 'server-id')
      assert.equal(state(ctx).targetId, 'server-id')
      assert.equal(callbacks, 0)
      assert.equal(state(ctx).dirty, true)
      assert.equal(ctx.dv.componentData[0].propValue[0].multiple, true)
    })
  )
for (const mode of ['CREATE', 'UPDATE'])
  extend('UNSENT-' + mode, async parent => {
    for (const fault of ['precheck-reject', 'target-invalid', 'markSent-repeated'])
      await fresh(parent, fault, async ctx => {
        if (mode === 'UPDATE') await makeUpdate(ctx)
        const gate = deferred(),
          original = ctx.port.request
        ctx.dv.appData = { datasetFolderPid: 'folder', datasetFolderName: 'datasets' }
        ctx.port.request = o => (o.url.endsWith('/appCanvasNameCheck') ? gate.promise : original(o))
        const before = saveRequests(ctx).length
        const e = start(ctx)
        if (fault === 'precheck-reject') gate.reject(Error('controlled check failure'))
        else {
          if (fault === 'target-invalid') ctx.dv.dvInfo.optType = 'foreign'
          else assert.equal(ctx.dv.markQuerySingleSelectSaveSent(ctx.captures.at(-1).token), true)
          gate.resolve({ data: 'success' })
        }
        await finish(e)
        assert.equal(saveRequests(ctx).length, before)
        assert.deepEqual(state(ctx).pending, [])
        assert.deepEqual(state(ctx).outcomeUnknown, [])
      })
  })
extend('CREATE-MISSING-ID', async parent => {
  for (const value of [null, '', 22, [], { id: 'wrong' }])
    await fresh(parent, JSON.stringify(value), async ctx => {
      ctx.port.request = async () => ({ data: value })
      let calls = 0
      await finish(start(ctx, () => calls++))
      assert.equal(ctx.dv.dvInfo.id, null)
      assert.equal(state(ctx).targetId, null)
      assert.equal(state(ctx).outcomeUnknown.length, 1)
      assert.equal(calls, 0)
      assert.ok(ctx.port.messages.length > 0)
    })
})
for (const timing of ['PRECHECK', 'INFLIGHT'])
  extend(timing + '-IDENTITY', async parent => {
    for (const axis of ['setUser', 'clear', 'same-createInit'])
      await fresh(parent, axis, async ctx => {
        seedUpdate(ctx)
        const gate = deferred(),
          original = ctx.port.request
        ctx.dv.appData =
          timing === 'PRECHECK' ? { datasetFolderPid: 'f', datasetFolderName: 'd' } : null
        ctx.port.request = o => {
          if (o.url.endsWith(timing === 'PRECHECK' ? '/appCanvasNameCheck' : '/updateCanvas')) {
            ctx.port.requests.push(clone(o))
            return gate.promise
          }
          return original(o)
        }
        let callbacks = 0
        const e = start(ctx, () => callbacks++)
        await drain(ctx.api)
        if (axis === 'setUser') {
          ctx.port.userInfo = { id: 'user-b', oid: 'org-b', language: 'zh-CN' }
          await ctx.user.setUser()
          ctx.port.userInfo = { id: 'user-a', oid: 'org-a', language: 'zh-CN' }
          await ctx.user.setUser()
        }
        if (axis === 'clear') ctx.user.clear()
        if (axis === 'same-createInit')
          ctx.dv.createInit('dashboard', 'seed-id', 'folder', null, 'Probe')
        const current = clone(ctx.dv.dvInfo)
        gate.resolve({ data: timing === 'PRECHECK' ? 'success' : { status: 2 } })
        await finish(e)
        assert.equal(callbacks, 0)
        assert.deepEqual(clone(ctx.dv.dvInfo), current)
        assert.deepEqual(state(ctx).pending, [])
      })
  })
extend('PRECHECK-TARGET', async parent =>
  fresh(parent, 'same-tuple-snapshot-is-not-activation', async ctx => {
    prepareHistory(ctx)
    const gate = deferred(),
      original = ctx.port.request
    ctx.dv.appData = { datasetFolderPid: 'f', datasetFolderName: 'd' }
    ctx.port.request = o => (o.url.endsWith('/appCanvasNameCheck') ? gate.promise : original(o))
    const e = start(ctx)
    const before = ctx.api.readCanvasSaveActivation().generation
    const same = clone(ctx.dv.dvInfo)
    ctx.dv.updateCurDvInfo(same)
    assert.equal(ctx.api.readCanvasSaveActivation().generation, before)
    gate.resolve({ data: 'success' })
    await finish(e)
    assert.equal(ctx.dv.dvInfo.id, 'server-id')
  })
)
extend('UNKNOWN-SCOPE', async parent =>
  fresh(parent, 'pending-create-cannot-be-bypassed-by-pid-edit', async ctx => {
    const gate = deferred(),
      original = ctx.port.request
    ctx.dv.appData = { datasetFolderPid: 'f', datasetFolderName: 'd' }
    ctx.port.request = o => (o.url.endsWith('/appCanvasNameCheck') ? gate.promise : original(o))
    const first = start(ctx)
    ctx.dv.dvInfo.pid = 'edited-folder'
    const second = start(ctx)
    await finish(second)
    assert.equal(ctx.captures.length, 1)
    assert.equal(saveRequests(ctx).length, 0)
    gate.resolve({ data: 'success' })
    await finish(first)
    assert.equal(saveRequests(ctx).length, 1)
  })
)
extend('LOCAL-THROW', async parent => {
  for (const fault of ['async-callback', 'snapshot', 'current-capture'])
    await fresh(parent, fault, async ctx => {
      const gate = deferred(),
        original = ctx.port.request
      ctx.port.request = o => (o.url.endsWith('/saveCanvas') ? gate.promise : original(o))
      let callbacks = 0
      const e = start(ctx, () => {
        callbacks++
        return fault === 'async-callback' ? Promise.reject(Error('async local failure')) : undefined
      })
      await drain(ctx.api)
      if (fault === 'snapshot')
        ctx.snapshot.resetStyleChangeTimes = () => {
          throw Error('controlled snapshot failure')
        }
      const rawComponent = ctx.api.toRaw(ctx.dv.componentData[0])
      if (fault === 'current-capture')
        Object.defineProperty(rawComponent, 'localCaptureFault', {
          configurable: true,
          enumerable: true,
          get() {
            throw Error('current capture failure')
          }
        })
      gate.resolve({ data: 'server-id' })
      let r
      try {
        r = await finish(e)
      } finally {
        if (fault === 'current-capture') Reflect.deleteProperty(rawComponent, 'localCaptureFault')
      }
      assert.deepEqual(state(ctx).pending, [])
      assert.deepEqual(state(ctx).outcomeUnknown, [])
      assert.equal(r.terminal.remote, 'success')
      assert.equal(r.terminal.local, 'error')
      assert.equal(callbacks, fault === 'async-callback' ? 1 : 0)
      assert.ok(ctx.port.messages.length === 1)
      if (fault === 'async-callback') assert.equal(r.error, undefined)
      else assert.ok(r.error)
    })
})
extend('SAVE-COMPATIBILITY', async parent => {
  for (const entry of ['canvasSave', 'canvasSaveWithParams'])
    for (const mode of ['managed', 'legacy'])
      await fresh(
        parent,
        entry + '/' + mode,
        async ctx => {
          const gate = deferred(),
            original = ctx.port.request
          ctx.dv.dvInfo.watermarkInfo = { legacy: 'not-for-save' }
          ctx.port.request = o => {
            if (o.url.endsWith('/saveCanvas')) {
              ctx.port.requests.push(clone(o))
              return gate.promise
            }
            return original(o)
          }
          let callbacks = 0,
            settled = false
          const p =
            entry === 'canvasSave'
              ? ctx.api.canvasSave(() => callbacks++)
              : ctx.api.canvasSaveWithParams(null, () => callbacks++)
          p.then(() => {
            settled = true
          })
          await drain(ctx.api)
          assert.equal(settled, mode === 'legacy')
          assert.equal(saveRequests(ctx).length, 1)
          assert.notEqual(saveRequests(ctx)[0].data.contentId, 'old-content')
          assert.equal(saveRequests(ctx)[0].data.watermarkInfo, null)
          gate.resolve({ data: 'server-id' })
          const value = await p
          await drain(ctx.api)
          assert.equal(callbacks, 1)
          assert.equal(
            entry === 'canvasSave' || mode === 'legacy' ? value : value.data,
            entry === 'canvasSave' || mode === 'legacy' ? undefined : 'server-id'
          )
        },
        { managed: mode === 'managed' }
      )
})
const toolbarTrajectory = async (
  ctx,
  file,
  { managed = true, kind = 'clean', withPublish = true } = {}
) => {
  const gate = deferred(),
    publishGate = deferred()
  let lease = 0,
    releases = 0,
    publishes = 0,
    navigations = 0,
    execution
  const timeline = []
  const note = event => timeline.push({ event, lease })
  const original = ctx.port.request
  ctx.port.request = o => {
    if (/\/(saveCanvas|updateCanvas)$/.test(o.url)) {
      ctx.port.requests.push(clone(o))
      note('http_start')
      return gate.promise
    }
    return original(o)
  }
  const ports = {
    saveToolbarState: { active: true },
    wsCache: { delete() {} },
    dvInfo: {
      get value() {
        return ctx.dv.dvInfo
      }
    },
    styleChangeTimes: { value: 5 },
    dvMainStore: ctx.dv,
    queryList: { value: [] },
    eventBus: { emit() {} },
    useEmitt: () => ({ emitter: { emit() {} } }),
    permissionStore: { getCurrentPath: 'isolated' },
    tryShowLoading: () => {
      lease++
      note('lease_acquire')
    },
    tryHideLoading: () => {
      lease--
      releases++
      note('release')
    },
    canvasSaveWithParams: ctx.api.canvasSaveWithParams,
    canvasSaveWithCompletion: (params, cb) => {
      execution = ctx.api.canvasSaveWithCompletion(params, cb)
      execution.publicCompletion.then(
        () => note('public_settle'),
        () => note('public_reject')
      )
      execution.terminal.then(() => note('terminal'))
      return execution
    },
    snapshotStore: ctx.snapshot,
    embeddedStore: { baseUrl: null },
    router: {
      replace: async () => {
        navigations++
        note('navigate')
      }
    },
    appData: { value: null },
    initCanvasData() {},
    resourceAppOptShow: { value: false },
    resourceAppOpt: { value: { close() {} } },
    nextTick: ctx.api.nextTick,
    publishStatusChange: () => {
      publishes++
      note('publish_start')
      return publishGate.promise.then(() => note('publish_end'))
    },
    ElMessage: {
      success() {
        note('success_message')
      }
    },
    t: x => x
  }
  const source = await readFile(path.join(frontend, file), 'utf8')
  const save = await extractSfcFunction(
    file,
    'saveResource',
    ports,
    mutation === 'toolbar'
      ? source.replace(
          'execution.terminal.then(releaseOnce)',
          'execution.publicCompletion.finally(releaseOnce)'
        )
      : undefined
  )
  ctx.snapshot.styleChangeTimes = 5
  save({ withPublish, status: 1 })
  await drain(ctx.api)
  assert.equal(lease, withPublish ? 1 : 0)
  assert.ok(execution)
  if (!managed) {
    assert.ok(timeline.some(x => x.event === 'public_settle'))
    assert.equal(lease, withPublish ? 1 : 0)
  }
  if (kind === 'identity') {
    ctx.dv.componentData[0].style.width = 778
    ctx.dv.markQuerySingleSelectDocumentEdited()
  }
  if (kind === 'none') {
    ctx.user.setUid('foreign')
    ctx.user.setUid('user-a')
  }
  if (kind === 'unknown') gate.reject(Error('controlled network failure'))
  else {
    note('http_settle')
    gate.resolve({ data: 'server-id' })
  }
  await drain(ctx.api)
  const clean = kind === 'clean' || kind === 'publish-reject'
  if (clean && withPublish) {
    assert.equal(publishes, 1)
    assert.equal(lease, 1)
    if (kind === 'publish-reject') publishGate.reject(Error('controlled publish failure'))
    else publishGate.resolve()
  } else {
    assert.equal(publishes, 0)
    publishGate.resolve()
  }
  const result = await finish(execution)
  await drain(ctx.api)
  assert.equal(lease, 0)
  assert.equal(releases, withPublish ? 1 : 0)
  assert.equal(navigations, clean ? 1 : 0)
  if (kind === 'publish-reject') assert.equal(result.terminal.local, 'error')
  if (!clean) {
    assert.ok(ctx.snapshot.styleChangeTimes > 0)
    assert.equal(result.terminal.callbackStarted, false)
  }
  return { timeline, terminal: result.terminal }
}
extend('TOOLBAR-CALLER-EFFECTS', async parent => {
  for (const file of [
    'src/components/dashboard/DbToolbar.vue',
    'src/components/data-visualization/DvToolbar.vue'
  ])
    for (const mode of mutation === 'toolbar' ? ['legacy'] : ['managed', 'legacy'])
      for (const kind of ['clean', 'identity', 'none', 'unknown', 'publish-reject'])
        await fresh(
          parent,
          file + '/' + mode + '/' + kind,
          async ctx => {
            ctx.subtraces.push({
              kind,
              ...(await toolbarTrajectory(ctx, file, { managed: mode === 'managed', kind }))
            })
          },
          { managed: mode === 'managed' }
        )
  await fresh(parent, 'clean-no-publish', async ctx => {
    ctx.subtraces.push(
      await toolbarTrajectory(ctx, 'src/components/dashboard/DbToolbar.vue', { withPublish: false })
    )
  })
  await fresh(parent, 'mobile-failure-preserves-dirty', async ctx => {
    ctx.snapshot.styleChangeTimes = 6
    const gate = deferred()
    ctx.port.request = () => gate.promise
    let messages = 0
    const mobile = await extractSfcFunction(
      'src/views/dashboard/MobileConfigPanel.vue',
      'saveCanvasWithCheckFromMobile',
      {
        snapshotStore: ctx.snapshot,
        canvasSave: cb => {
          const promise = ctx.api.canvasSave(cb)
          promise.catch(() => undefined)
          return promise
        },
        ElMessage: {
          success() {
            messages++
          }
        },
        t: x => x
      }
    )
    mobile()
    await drain(ctx.api)
    assert.equal(ctx.snapshot.styleChangeTimes, 6)
    gate.reject(Error('network'))
    await drain(ctx.api)
    assert.equal(ctx.snapshot.styleChangeTimes, 6)
    assert.equal(messages, 0)
  })
})
extend('LOCAL-THROW', async parent => {
  for (const failure of ['http', 'callback'])
    await fresh(
      parent,
      'legacy-early-public/' + failure,
      async ctx => {
        const gate = deferred()
        ctx.port.request = () => gate.promise
        let callback = 0
        const e = start(ctx, () => {
          callback++
          return Promise.reject(Error('async callback rejection'))
        })
        let publicValue = await e.publicCompletion
        assert.equal(publicValue, undefined)
        if (failure === 'http') gate.reject(Error('network failure'))
        else gate.resolve({ data: 'server-id' })
        const r = await finish(e)
        assert.equal(r.error, undefined)
        assert.equal(r.terminal.remote, failure === 'http' ? 'unknown' : 'success')
        assert.equal(r.terminal.local, failure === 'http' ? 'ok' : 'error')
        assert.equal(callback, failure === 'http' ? 0 : 1)
        assert.equal(ctx.port.messages.length, 1)
      },
      { managed: false }
    )
})
extend('SAVE-COMPATIBILITY', async parent => {
  for (const invalidName of ['   ', 'x'.repeat(65)])
    for (const app of [false, true])
      for (const repeat of [false, true])
        await fresh(
          parent,
          'legacy-name/' + invalidName.length + '/' + app + '/' + repeat,
          async ctx => {
            ctx.dv.dvInfo.name = invalidName
            ctx.dv.appData = app ? { datasetFolderPid: 'f', datasetFolderName: 'd' } : null
            ctx.port.request = async o => {
              ctx.port.requests.push(clone(o))
              return { data: repeat ? 'repeat' : 'success' }
            }
            const e = start(ctx)
            const r = await finish(e)
            assert.equal(saveRequests(ctx).length, 0)
            assert.equal(ctx.port.requests.length, app ? 1 : 0)
            assert.equal(!!r.error, !(app && repeat))
            assert.equal(ctx.port.messages.length, 1)
          },
          { managed: false }
        )
  await fresh(parent, 'real-update-api-transform', async ctx => {
    await makeUpdate(ctx)
    ctx.dv.setCanvasViewInfo({ chart: { xAxis: [{ extField: 2, originName: '测试' }] } })
    await finish(start(ctx))
    const request = saveRequests(ctx).at(-1)
    assert.equal(request.url, '/dataVisualization/updateCanvas')
    assert.equal(request.loading, true)
    assert.equal(
      request.data.canvasViewInfo.chart.xAxis[0].originName,
      Buffer.from('测试').toString('base64')
    )
    assert.equal(ctx.dv.canvasViewInfo.chart.xAxis[0].originName, '测试')
  })
})
extend('LOCAL-THROW', async parent =>
  fresh(parent, 'ignored-old-wrapper-no-unhandled', async ctx => {
    const unhandled = []
    const listener = error => unhandled.push(error)
    process.on('unhandledRejection', listener)
    try {
      ctx.api.canvasSave(() => {
        throw Error('ignored callback failure')
      })
      await drain(ctx.api)
      await new Promise(resolve => setImmediate(resolve))
      assert.deepEqual(unhandled, [])
      assert.equal(ctx.port.messages.length, 1)
    } finally {
      process.off('unhandledRejection', listener)
    }
  })
)
for (const timing of ['PRECHECK', 'INFLIGHT'])
  extend(timing + '-TARGET', async parent =>
    fresh(parent, 'actual-load-exits-query-and-preserves-old-save', async ctx => {
      seedUpdate(ctx)
      const gate = deferred(),
        original = ctx.port.request
      ctx.dv.appData =
        timing === 'PRECHECK' ? { datasetFolderPid: 'f', datasetFolderName: 'd' } : null
      const query = { ...clone(ctx.dv.componentData[0]), id: 'loaded-query' }
      const loaded = {
        ...clone(ctx.dv.dvInfo),
        id: 'loaded-resource',
        checkVersion: null,
        componentData: JSON.stringify([query]),
        canvasStyleData: JSON.stringify({
          dashboard: { gap: 'no' },
          component: {},
          fontFamily: 'fixture'
        }),
        canvasViewInfo: {},
        version: 3
      }
      ctx.port.request = o =>
        o.url.endsWith('/findById')
          ? Promise.resolve({ data: loaded })
          : o.url.endsWith(timing === 'PRECHECK' ? '/appCanvasNameCheck' : '/updateCanvas')
          ? gate.promise
          : original(o)
      let callback = 0
      const e = start(ctx, () => callback++)
      await drain(ctx.api)
      globalThis.document = { documentElement: { style: { setProperty() {} } } }
      const generation = ctx.api.readCanvasSaveActivation().generation
      await ctx.api.initCanvasData(
        'loaded-resource',
        { busiFlag: 'dashboard', resourceTable: 'snapshot' },
        () => {}
      )
      await drain(ctx.api)
      assert.ok(ctx.api.readCanvasSaveActivation().generation > generation)
      assert.equal(state(ctx).phase, 'unmanaged')
      assert.equal(ctx.dv.querySingleSelectAllows(ctx.dv.componentData[0]), true)
      assert.equal(ctx.dv.componentData[0].id, 'loaded-query')
      const current = clone(ctx.dv.dvInfo)
      gate.resolve({ data: timing === 'PRECHECK' ? 'success' : { status: 2 } })
      await finish(e)
      assert.equal(callback, 0)
      assert.deepEqual(clone(ctx.dv.dvInfo), current)
      assert.deepEqual(state(ctx).pending, [])
    })
  )
extend('QUALITY-EXTENSION', async parent => {
  const old = Object.getOwnPropertyDescriptor(globalThis, '__s048Harness')
  const h = await createHarness({ scopeOptions: { cleanupFailure: true } })
  const ctx = h.setup()
  ctx.mount()
  ctx.mount()
  setTimeout(() => {
    throw Error('unowned timer')
  }, 10000)
  await assert.rejects(h.cleanup(), /HARNESS_CLEANUP_FAILURE/)
  assert.equal(h.scope.report.unmount_attempts, 2)
  assert.equal(h.scope.report.temp_removed, true)
  assert.equal(h.scope.report.descriptors_restored, true)
  assert.equal(h.scope.report.cancelled_timers, 1)
  assert.deepEqual(Object.getOwnPropertyDescriptor(globalThis, '__s048Harness'), old)
  parent.subtraces.push({ label: 'cleanup-error-continues', report: h.scope.report })
})
extend('CREATE-SCALAR', async parent =>
  fresh(parent, 'copy-create-narrow-adoption', async ctx => {
    ctx.dv.dvInfo.id = 'copy-source'
    ctx.dv.dvInfo.optType = 'copy'
    let callbacks = 0
    const before = ctx.api.readCanvasSaveActivation?.().generation
    const e = start(ctx, () => callbacks++)
    const generation = ctx.api.readCanvasSaveActivation().generation
    await finish(e)
    assert.equal(ctx.dv.dvInfo.id, 'server-id')
    assert.equal(state(ctx).targetId, 'server-id')
    assert.equal(ctx.dv.dvInfo.optType, null)
    assert.equal(ctx.api.readCanvasSaveActivation().generation, generation)
    assert.equal(callbacks, 1)
    await finish(start(ctx))
    assert.equal(saveRequests(ctx).at(-1).url, '/dataVisualization/updateCanvas')
    assert.equal(state(ctx).dirty, false)
  })
)
extend('MANIFEST-OWNERSHIP', async parent =>
  fresh(parent, 'different-epoch-manifest-rejected', async ctx => {
    ctx.snapshot.recordSnapshot('old')
    const old = ctx.api.toRaw(ctx.snapshot.snapshotData[0])
    ctx.dv.invalidateQuerySingleSelectSession()
    assert.equal(
      ctx.dv.beginQuerySingleSelectSession({
        resourceId: null,
        isTemplate: false,
        createInitCompleted: true,
        rootEmpty: true
      }).ok,
      true
    )
    ctx.dv.registerPendingQuerySingleSelect(ctx.dv.componentData[0])
    ctx.confirm()
    assert.equal(
      ctx.dv.prepareQuerySingleSelectHistory(old, ctx.dv.dvInfo).reason,
      'MANIFEST_UNAVAILABLE'
    )
  })
)
for (const fault of ['manifest', 'register', 'publish'])
  extend('INFLIGHT-CREATE-CONFIRM', async parent =>
    fresh(parent, 'query-only-failure/' + fault, async ctx => {
      const gate = deferred()
      ctx.port.request = o => {
        ctx.port.requests.push(clone(o))
        return gate.promise
      }
      let callbacks = 0
      const e = start(ctx, () => callbacks++)
      await drain(ctx.api)
      if (fault === 'manifest') {
        const fake = { dvInfo: clone(ctx.dv.dvInfo), componentData: clone(ctx.dv.componentData) }
        assert.equal(
          ctx.dv.prepareQuerySingleSelectHistory(fake, ctx.dv.dvInfo).reason,
          'MANIFEST_UNAVAILABLE'
        )
      }
      if (fault === 'register')
        assert.equal(
          ctx.dv.registerPendingQuerySingleSelect({ id: 'wrong', component: 'VText' }).ok,
          false
        )
      if (fault === 'publish') {
        const before = state(ctx),
          p = ctx.dv.prepareQuerySingleSelectConfirmation({
            component: ctx.dv.componentData[0],
            queryRoot: clone(fixtures.query),
            outerRoot: clone(ctx.dv.componentData),
            componentId: 'query-1',
            expectedRevision: before.revision
          })
        assert.throws(() =>
          ctx.dv.commitQuerySingleSelectConfirmation(p, before.revision, {
            replaceRoot: r => ctx.dv.setComponentData(r),
            select: c => ctx.dv.setCurComponent({ component: c, index: 0 }),
            publishEvents() {
              throw Error('controlled query publish failure')
            }
          })
        )
      }
      assert.equal(state(ctx).phase, 'unmanaged')
      assert.equal(state(ctx).saveAuthenticated, true)
      gate.resolve({ data: 'server-id' })
      await finish(e)
      assert.equal(ctx.dv.dvInfo.id, 'server-id')
      assert.equal(state(ctx).targetId, 'server-id')
      assert.equal(callbacks, 0)
      assert.equal(state(ctx).dirty, true)
      assert.deepEqual(state(ctx).pending, [])
    })
  )
extend('UPDATE-OVERLAP-ORDERS', async parent =>
  fresh(parent, 'forward-order-does-not-prove-server-order', async ctx => {
    await makeUpdate(ctx)
    const gates = [deferred(), deferred()]
    let n = 0,
      calls = 0
    ctx.port.request = o =>
      o.url.endsWith('/updateCanvas') ? gates[n++].promise : Promise.resolve({ data: 'success' })
    const a = start(ctx, () => calls++),
      b = start(ctx, () => calls++)
    await drain(ctx.api)
    gates[0].resolve({ data: { status: 2 } })
    await finish(a)
    gates[1].resolve({ data: { status: 2 } })
    await finish(b)
    assert.equal(calls, 0)
    assert.equal(state(ctx).dirty, true)
    assert.equal(state(ctx).saveOrderUncertain, true)
    assert.deepEqual(state(ctx).pending, [])
  })
)
extend('CREATE-SCALAR', async parent =>
  fresh(parent, 'adoption-does-not-hide-unexpected-identity-transition', async ctx => {
    ctx.snapshot.styleChangeTimes = 5
    const gate = deferred()
    ctx.port.request = () => gate.promise
    let callbacks = 0
    const e = start(ctx, () => callbacks++)
    await drain(ctx.api)
    const before = ctx.api.readCanvasSaveActivation().generation
    const unsubscribe = ctx.dv.$subscribe(
      () => {
        if (ctx.dv.dvInfo.id === 'server-id' && ctx.user.uid === 'user-a')
          ctx.user.setUid('other-user')
      },
      { flush: 'sync' }
    )
    try {
      gate.resolve({ data: 'server-id' })
      const r = await finish(e)
      assert.equal(r.terminal.application, 'none')
      assert.ok(ctx.api.readCanvasSaveActivation().generation > before)
      assert.equal(callbacks, 0)
      assert.equal(state(ctx).dirty, true)
      assert.equal(ctx.snapshot.styleChangeTimes, 5)
    } finally {
      unsubscribe()
    }
  })
)
extend('INFLIGHT-IDENTITY', async parent =>
  fresh(
    parent,
    'clear-hook-precedes-throwing-cleanup',
    async ctx => {
      const gate = deferred()
      ctx.port.request = () => gate.promise
      let callbacks = 0
      const e = start(ctx, () => callbacks++)
      await drain(ctx.api)
      const before = ctx.api.readCanvasSaveActivation().generation
      assert.throws(() => ctx.user.clear(), /controlled_cleanup/)
      assert.ok(ctx.api.readCanvasSaveActivation().generation > before)
      gate.resolve({ data: 'server-id' })
      await finish(e)
      assert.equal(callbacks, 0)
      assert.equal(ctx.dv.dvInfo.id, null)
      assert.deepEqual(state(ctx).pending, [])
    },
    {},
    {
      boundaryOverrides: {
        '@/custom-component/filter-copy/mvp-chart-filter-copy':
          "export const invalidateMvpFilterSession=()=>{throw Error('controlled_cleanup')}"
      }
    }
  )
)
extend('TOOLBAR-CALLER-EFFECTS', async parent =>
  fresh(parent, 'dv-unmount-before-nextTick-releases-lease', async ctx => {
    let queued,
      lease = 0,
      releases = 0
    const lifecycle = { active: true }
    const save = await extractSfcFunction(
      'src/components/data-visualization/DvToolbar.vue',
      'saveResource',
      {
        styleChangeTimes: { value: 5 },
        eventBus: { emit() {} },
        permissionStore: { getCurrentPath: 'isolated' },
        tryShowLoading: () => lease++,
        tryHideLoading: () => {
          lease--
          releases++
        },
        saveToolbarState: lifecycle,
        nextTick: fn => {
          queued = fn
          return Promise.resolve()
        },
        canvasSaveWithCompletion: () => {
          throw Error('must-not-start')
        }
      }
    )
    save({ withPublish: true, status: 1 })
    assert.equal(lease, 1)
    lifecycle.active = false
    queued()
    await drain(ctx.api)
    assert.equal(lease, 0)
    assert.equal(releases, 1)
    assert.equal(saveRequests(ctx).length, 0)
  })
)
extend('UNKNOWN-SCOPE', async parent =>
  fresh(parent, 'same-source-inflight-reentry-cannot-create-twice', async ctx => {
    const gate = deferred()
    ctx.port.request = o => {
      ctx.port.requests.push(clone(o))
      return gate.promise
    }
    const first = start(ctx)
    await drain(ctx.api)
    ctx.dv.invalidateQuerySingleSelectSession()
    const second = start(ctx)
    await drain(ctx.api)
    try {
      assert.equal(saveRequests(ctx).length, 1)
    } finally {
      gate.resolve({ data: 'server-id' })
      await finish(first)
      await finish(second)
    }
  })
)
extend('UNKNOWN-UPDATE', async parent =>
  fresh(parent, 'saved-resource-reentry-does-not-clean-old-unknown', async ctx => {
    await makeUpdate(ctx)
    ctx.port.request = async o => {
      if (o.url.endsWith('/updateCanvas')) throw Error('unknown update')
      return { data: 'success' }
    }
    await finish(start(ctx))
    assert.equal(state(ctx).outcomeUnknown.length, 1)
    ctx.dv.invalidateQuerySingleSelectSession()
    ctx.dv.updateCurDvInfo({ ...clone(ctx.dv.dvInfo), pid: 'moved-parent' })
    ctx.dv.setComponentData(clone(ctx.dv.componentData))
    ctx.snapshot.styleChangeTimes = 5
    ctx.port.request = async () => ({ data: { status: 2 } })
    let callbacks = 0
    await finish(start(ctx, () => callbacks++))
    assert.equal(callbacks, 0)
    assert.equal(ctx.snapshot.styleChangeTimes, 5)
    assert.equal(state(ctx).outcomeUnknown.length, 1)
    assert.equal(ctx.dv.querySingleSelectAllows(ctx.dv.componentData[0]), true)
  })
)
extend('QUALITY-EXTENSION', async parent => {
  const { mkdtemp, mkdir, copyFile, symlink, rm } = await import('node:fs/promises')
  const { tmpdir } = await import('node:os')
  const { executeEntry } = await import('../run.mjs')
  const temp = await mkdtemp(path.join(tmpdir(), 's048-evolution-negative-'))
  const record = fixtures.creation_regression_evolution_r001
  const mapping = record.mappings[0]
  const contractPath = mapping.contract.path
  const contract = JSON.parse(await readFile(path.join(root, contractPath), 'utf8'))
  const runner =
    'core/core-frontend/tests/filter-copy-query-saved-canvas-owner/saved-canvas-owner.test.mjs'
  const fixture = 'core/core-frontend/tests/quality/s048-lifecycle-save/fixtures-r001.json'
  const selected = new Set([
    runner,
    fixture,
    contractPath,
    mapping.path,
    mapping.original_bytes.path,
    ...mapping.scope_sources.map(x => x.path),
    fixtures.source,
    ...contract.execution_identity.creation_regression_dependencies.map(x => x.path),
    'core/core-frontend/src/custom-component/filter-copy/query-single-select-saved-canvas-owner.ts',
    'core/core-frontend/src/custom-component/filter-copy/query-single-select-session.ts',
    'core/core-frontend/src/custom-component/filter-copy/query-single-select-carrier.ts',
    'core/core-frontend/src/custom-component/filter-copy/query-json-data.ts',
    'core/core-frontend/src/custom-component/filter-copy/query-single-select-value-state.ts',
    'core/core-frontend/src/utils/canvasSaveActivation.ts',
    'core/core-frontend/package.json'
  ])
  const feature = path.dirname(contractPath)
  selected.add(path.join(feature, 'QuerySingleSelectSavedCanvasOwnerCases-r004.json'))
  const pristine = new Map()
  try {
    for (const name of selected) {
      const destination = path.join(temp, name)
      await mkdir(path.dirname(destination), { recursive: true })
      await copyFile(path.join(root, name), destination)
      pristine.set(name, await readFile(destination))
    }
    await symlink(
      path.join(frontend, 'node_modules'),
      path.join(temp, 'core/core-frontend/node_modules'),
      'dir'
    )
    const run = mode =>
      executeEntry(
        {
          path: runner,
          entry_command: [
            'node',
            'tests/filter-copy-query-saved-canvas-owner/saved-canvas-owner.test.mjs',
            '--mode',
            mode
          ]
        },
        path.join(temp, 'core/core-frontend')
      )
    const normal = run('green')
    assert.equal(normal.exit, 0, normal.stderr)
    const green = JSON.parse(normal.stdout)
    assert.equal(green.case_results.length, 40)
    assert.equal(green.creation_regression.status, 0)
    const trials = []
    for (const fault of [
      'missing-record',
      'dependency-byte',
      'wrong-old',
      'wrong-new',
      'wrong-scope-source',
      'wrong-original-bytes',
      'unknown-second-mapping',
      'scope-byte',
      'missing-source'
    ]) {
      for (const [name, bytes] of pristine) await writeFile(path.join(temp, name), bytes)
      const changed = clone(fixtures)
      if (fault === 'missing-record') delete changed.creation_regression_evolution_r001
      if (fault === 'wrong-old')
        changed.creation_regression_evolution_r001.mappings[0].old_sha256 = '0'.repeat(64)
      if (fault === 'wrong-new')
        changed.creation_regression_evolution_r001.mappings[0].new_sha256 = '0'.repeat(64)
      if (fault === 'wrong-scope-source')
        changed.creation_regression_evolution_r001.mappings[0].scope_sources[0].path =
          'wrong-source.md'
      if (fault === 'unknown-second-mapping')
        changed.creation_regression_evolution_r001.mappings.push(clone(mapping))
      await writeFile(path.join(temp, fixture), JSON.stringify(changed))
      if (fault === 'dependency-byte')
        await writeFile(path.join(temp, mapping.path), String(pristine.get(mapping.path)) + '\n')
      if (fault === 'wrong-original-bytes')
        await writeFile(
          path.join(temp, mapping.original_bytes.path),
          String(pristine.get(mapping.original_bytes.path)) + '\n'
        )
      if (fault === 'scope-byte')
        await writeFile(
          path.join(temp, mapping.scope_sources[0].path),
          String(pristine.get(mapping.scope_sources[0].path)) + '\n'
        )
      if (fault === 'missing-source') await rm(path.join(temp, mapping.scope_sources[0].path))
      const result = run('green')
      assert.notEqual(result.exit, 0, fault)
      assert.match(result.stderr, /EVOLUTION_|ENOENT/, fault)
      trials.push({ fault, exit: result.exit, stderr: result.stderr.slice(0, 1200) })
    }
    for (const [name, bytes] of pristine) await writeFile(path.join(temp, name), bytes)
    const red = run('red')
    assert.notEqual(red.exit, 0)
    assert.match(red.stderr, /historical RED retains original/)
    parent.subtraces.push({
      label: 'dependency-evolution-positive-and-negative',
      normal: {
        exit: normal.exit,
        case_count: green.case_results.length,
        creation_regression: green.creation_regression
      },
      trials,
      historical_red_mapping_rejected: true
    })
  } finally {
    await rm(temp, { recursive: true, force: true })
  }
})
extend('CONFIRM-MANAGED-REJECT', async parent => {
  for (const variant of [
    'removed',
    'stale-multiple',
    'removed-date',
    'duplicate-id',
    'numeric-display',
    'string-field-type'
  ])
    await fresh(parent, variant, async ctx => {
      const q = clone(fixtures.query.propValue)
      if (variant === 'stale-multiple') {
        q[0].multiple = true
        q[0].defaultValueCheck = false
        q[0].defaultMapValue = []
      }
      if (variant === 'removed-date') {
        q[0].displayType = '1'
        q[0].field.deType = 1
        q[0].defaultValueCheck = false
      }
      if (variant === 'numeric-display') {
        q[0].displayType = 1
        q[0].defaultValueCheck = false
      }
      if (variant === 'string-field-type') q[0].field.deType = '1'
      const mounted = ctx.mount(q)
      if (variant === 'removed' || variant === 'removed-date') ctx.dv.setComponentData([])
      if (variant === 'stale-multiple') ctx.confirm()
      if (variant === 'duplicate-id')
        ctx.dv.setComponentData([ctx.dv.componentData[0], clone(ctx.dv.componentData[0])])
      const before = clone(ctx.dv.componentData)
      mounted.click()
      await drain(ctx.api)
      mounted.click()
      await drain(ctx.api)
      assert.equal(mounted.state.dialogVisible, true)
      assert.deepEqual(clone(ctx.dv.componentData), before)
      assert.equal(ctx.port.events.length, 0)
      assert.ok(ctx.port.messages.length > 0)
    })
})
extend('CONFIRM-MULTI-CONDITION', async parent =>
  fresh(parent, 'legal-empty-condition-clears-current-config', async ctx => {
    const mounted = ctx.mount()
    mounted.state.addOperation('del', mounted.state.conditions[0], 0)
    assert.equal(mounted.state.conditions.length, 0)
    assert.equal(mounted.state.curComponent, null)
    const errors = []
    const listener = error => errors.push(error.message)
    process.on('unhandledRejection', listener)
    try {
      mounted.click()
      await drain(ctx.api)
      await new Promise(resolve => setImmediate(resolve))
      ctx.subtraces.push({
        label: 'actual-delete-last-then-confirm',
        unhandled_errors: errors,
        events: clone(ctx.port.events)
      })
      assert.deepEqual(errors, [], 'EMPTY_CONFIRM_NULL_CLEANUP_FAILURE')
      assert.equal(mounted.state.dialogVisible, false)
      assert.equal(ctx.dv.componentData[0].propValue.length, 0)
      assert.deepEqual(ctx.port.events, ['reRenderAll', 'queryData'])
    } finally {
      process.off('unhandledRejection', listener)
    }
  })
)
// Repair matrices only label business RED after an actual original entry/terminal was observed.
const repairMatrix = async (parent, finding, variants, scenario, settingsFor = () => ({})) => {
  const failures = []
  for (const variant of variants) {
    let proof
    try {
      await fresh(
        parent,
        finding + '/' + JSON.stringify(variant),
        async ctx => {
          await scenario(ctx, variant, evidence => {
            ctx.repairEvidence = evidence
            proof = evidence
          })
        },
        settingsFor(variant)
      )
    } catch (error) {
      if (error.code !== 'ERR_ASSERTION' || !proof) throw error
      failures.push({ variant, actual: error.message, actual_execution: proof })
    }
  }
  if (failures.length) {
    try {
      assert.equal(failures.length, 0, finding + '_BUSINESS_ORACLE_FAILURE')
    } catch (error) {
      error.s048BusinessOracle = { finding, failures }
      throw error
    }
  }
}
const ordinaryDraft = shape => {
  const q = clone(fixtures.query.propValue)
  if (shape === 'date') {
    q[0].displayType = '1'
    q[0].field.deType = 1
    q[0].defaultValueCheck = false
  }
  if (shape === 'multiple') {
    q[0].multiple = true
    q[0].defaultValueCheck = false
    q[0].defaultMapValue = []
  }
  if (shape === 'multi') q.push({ ...clone(q[0]), id: 'repair-q2' })
  return q
}
extend('CONFIRM-MANAGED-REJECT', async parent => {
  const variants = []
  for (const shape of ['date', 'multiple', 'multi', 'cascade'])
    for (const fault of ['unknown-display', 'numeric-display', 'string-deType', 'unknown-deType'])
      for (const index of shape === 'multi' ? [0, 1] : [0]) variants.push({ shape, fault, index })
  await repairMatrix(parent, 'S048-VR-B01', variants, async (ctx, v, mark) => {
    const q = ordinaryDraft(v.shape)
    if (v.fault === 'unknown-display') q[v.index].displayType = 'not-known'
    if (v.fault === 'numeric-display') q[v.index].displayType = 1
    if (v.fault === 'string-deType') q[v.index].field.deType = '1'
    if (v.fault === 'unknown-deType') q[v.index].field.deType = 999
    const m = ctx.mount(q)
    if (v.shape === 'cascade')
      m.state.cascadeArr = [[{ datasetId: '201--q1', selectValue: [], currentSelectValue: [] }]]
    const before = clone(ctx.dv.componentData)
    m.click()
    await drain(ctx.api)
    mark({
      event: 'original_confirm_button_executed',
      submitted: q,
      dialog: m.state.dialogVisible,
      events: clone(ctx.port.events),
      messages: clone(ctx.port.messages),
      actual_root: clone(ctx.dv.componentData)
    })
    assert.equal(m.state.dialogVisible, true)
    assert.deepEqual(clone(ctx.dv.componentData), before)
    assert.deepEqual(ctx.port.events, [])
    assert.ok(ctx.port.messages.length > 0)
  })
})
extend('CONFIRM-MULTI-CONDITION', async parent => {
  for (const shape of ['date', 'multiple', 'multi', 'cascade'])
    await fresh(parent, 'ordinary-extra-field-compatible/' + shape, async ctx => {
      const q = ordinaryDraft(shape)
      q[0].ordinaryExtraField = { retain: true }
      if (q[1]) q[1].ordinaryExtraField = 'second'
      const m = ctx.mount(q)
      if (shape === 'cascade')
        m.state.cascadeArr = [[{ datasetId: '201--q1', selectValue: [], currentSelectValue: [] }]]
      m.click()
      await drain(ctx.api)
      assert.equal(m.state.dialogVisible, false)
      assert.deepEqual(ctx.port.events, ['reRenderAll', 'queryData'])
      assert.deepEqual(ctx.dv.componentData[0].propValue[0].ordinaryExtraField, { retain: true })
      if (q[1]) assert.equal(ctx.dv.componentData[0].propValue[1].ordinaryExtraField, 'second')
    })
})
extend('LOCAL-THROW', async parent => {
  const variants = []
  for (const mode of ['managed', 'legacy'])
    for (const asynchronous of [false, true])
      for (const faultKind of ['string', 'response-object', 'timeout-message'])
        variants.push({ mode, asynchronous, faultKind })
  await repairMatrix(
    parent,
    'S048-VR-B02',
    variants,
    async (ctx, v, mark) => {
      const fault =
        v.faultKind === 'string'
          ? 'local failure'
          : v.faultKind === 'response-object'
          ? { response: {}, message: 'local failure' }
          : Error('local timeout of unrelated operation')
      const logs = []
      const descriptor = Object.getOwnPropertyDescriptor(console, 'error')
      console.error = (...args) => logs.push(args)
      let callbacks = 0
      try {
        const e = start(ctx, () => {
          callbacks++
          if (v.asynchronous) return Promise.reject(fault)
          throw fault
        })
        const result = await finish(e)
        mark({
          event: 'actual_save_and_local_terminal',
          terminal: result.terminal,
          messages: clone(ctx.port.messages),
          console: clone(logs),
          callbacks,
          public_rejected: result.error === fault
        })
        assert.equal(result.terminal.remote, 'success')
        assert.equal(result.terminal.local, 'error')
        assert.equal(callbacks, 1)
        assert.equal(ctx.port.messages.length, 1)
        assert.equal(logs.length, 1)
        assert.deepEqual(state(ctx).pending ?? [], [])
        assert.deepEqual(state(ctx).outcomeUnknown ?? [], [])
        assert.equal(result.error === fault, v.mode === 'managed' && !v.asynchronous)
        assert.equal(
          ctx.trace.filter(x => x.action === 'settleQuerySingleSelectSave' && x.event === 'end')
            .length,
          v.mode === 'managed' ? 1 : 0
        )
      } finally {
        Object.defineProperty(console, 'error', descriptor)
      }
    },
    v => ({ managed: v.mode === 'managed' })
  )
})
extend('SAVE-COMPATIBILITY', async parent => {
  for (const mode of ['managed', 'legacy'])
    for (const stage of ['precheck', 'http'])
      for (const faultKind of ['string', 'response-object', 'timeout-message'])
        await fresh(
          parent,
          'request-already-reported/' + mode + '/' + stage + '/' + faultKind,
          async ctx => {
            if (stage === 'precheck')
              ctx.dv.appData = { datasetFolderPid: 'folder', datasetFolderName: 'datasets' }
            const fault =
              faultKind === 'string'
                ? 'server rejection'
                : faultKind === 'response-object'
                ? { response: {}, message: 'server rejection' }
                : Error('timeout of request')
            const original = ctx.port.request
            ctx.port.request = async o => {
              if (o.url.endsWith(stage === 'precheck' ? '/appCanvasNameCheck' : '/saveCanvas')) {
                ctx.port.messages.push(['request-layer-reported'])
                throw fault
              }
              return original(o)
            }
            const result = await finish(start(ctx))
            assert.equal(ctx.port.messages.length, 1)
            assert.equal(result.terminal.remote, stage === 'precheck' ? 'not_sent' : 'unknown')
            assert.equal(result.terminal.local, 'ok')
          },
          { managed: mode === 'managed' }
        )
})
extend('UNKNOWN-SCOPE', async parent => {
  const variants = []
  for (const axis of ['uid', 'oid', 'type', 'resource', 'copy'])
    for (const order of ['B_then_A', 'A_then_B'])
      for (const outcomeA of ['success', 'unknown']) variants.push({ axis, order, outcomeA })
  await repairMatrix(parent, 'S048-VR-B03', variants, async (ctx, v, mark) => {
    const aGate = deferred(),
      bGate = deferred()
    let n = 0,
      callbackA = 0,
      callbackB = 0
    ctx.port.request = o => {
      ctx.port.requests.push(clone(o))
      if (/\/(saveCanvas|updateCanvas)$/.test(o.url))
        return ++n === 1 ? aGate.promise : bGate.promise
      return Promise.resolve({ data: 'success' })
    }
    const a = start(ctx, () => callbackA++)
    await drain(ctx.api)
    const seqA = state(ctx).pending[0]
    if (v.axis === 'uid') ctx.user.setUid('user-b')
    if (v.axis === 'oid') ctx.user.setOid('org-b')
    if (v.axis === 'type') ctx.dv.dvInfo.type = 'dataV'
    if (v.axis === 'resource') ctx.dv.dvInfo.id = 'B-resource'
    if (v.axis === 'copy') {
      ctx.dv.dvInfo.id = 'copy-source'
      ctx.dv.dvInfo.optType = 'copy'
    }
    const b = start(ctx, () => callbackB++)
    await drain(ctx.api)
    assert.equal(n, 2, 'CROSS_SCOPE_FIXTURE_MUST_SEND_BOTH_REQUESTS')
    const finishA = async () => {
      if (v.outcomeA === 'success') aGate.resolve({ data: 'A-id' })
      else aGate.reject(Error('A transport unknown'))
      return finish(a)
    }
    const finishB = async () => {
      bGate.resolve({ data: v.axis === 'resource' ? { status: 2 } : 'B-id' })
      return finish(b)
    }
    let ar, br, afterFirst
    if (v.order === 'B_then_A') {
      br = await finishB()
      afterFirst = clone(state(ctx))
      ar = await finishA()
    } else {
      ar = await finishA()
      afterFirst = clone(state(ctx))
      br = await finishB()
    }
    const final = clone(state(ctx))
    mark({
      event: 'both_actual_requests_terminated',
      axis: v.axis,
      order: v.order,
      outcomeA: v.outcomeA,
      callbackA,
      callbackB,
      terminalA: ar.terminal,
      terminalB: br.terminal,
      afterFirst,
      final,
      dvInfo: clone(ctx.dv.dvInfo)
    })
    assert.equal(br.terminal.remote, 'success')
    assert.equal(br.terminal.application, 'clean')
    assert.equal(callbackB, 1)
    assert.equal(callbackA, 0)
    assert.equal(final.dirty, false)
    assert.equal(final.saveOrderUncertain, false)
    assert.equal(final.targetId, v.axis === 'resource' ? 'B-resource' : 'B-id')
    assert.deepEqual(final.pending, [])
    assert.equal(final.hasUnsettledSaveInScope, false)
    assert.equal(final.outcomeUnknown.includes(seqA), v.outcomeA === 'unknown')
    if (v.outcomeA === 'success') assert.ok(final.archivedAckSeqs.includes(seqA))
  })
})
extend('UNKNOWN-SCOPE', async parent => {
  for (const axis of ['uid', 'oid', 'type', 'resource', 'copy'])
    await fresh(parent, 'cross-scope-next-independent-save/' + axis, async ctx => {
      const gate = deferred()
      let n = 0,
        callbackA = 0,
        callbackB = 0
      ctx.port.request = o => {
        ctx.port.requests.push(clone(o))
        if (/\/(saveCanvas|updateCanvas)$/.test(o.url))
          return ++n === 1
            ? gate.promise
            : Promise.resolve({ data: o.url.endsWith('/saveCanvas') ? 'B-id' : { status: 2 } })
        return Promise.resolve({ data: 'success' })
      }
      const a = start(ctx, () => callbackA++)
      await drain(ctx.api)
      if (axis === 'uid') ctx.user.setUid('user-b')
      if (axis === 'oid') ctx.user.setOid('org-b')
      if (axis === 'type') ctx.dv.dvInfo.type = 'dataV'
      if (axis === 'resource') ctx.dv.dvInfo.id = 'B-resource'
      if (axis === 'copy') {
        ctx.dv.dvInfo.id = 'copy-source'
        ctx.dv.dvInfo.optType = 'copy'
      }
      assert.equal(state(ctx).saveOrderUncertain, false)
      assert.equal(state(ctx).targetId, axis === 'resource' ? 'B-resource' : null)
      try {
        await finish(start(ctx, () => callbackB++))
        assert.equal(callbackB, 1)
        assert.equal(state(ctx).dirty, false)
        assert.equal(state(ctx).pending.length, 1)
        ctx.dv.markQuerySingleSelectDocumentEdited()
        await finish(start(ctx, () => callbackB++))
        assert.equal(callbackB, 2)
        assert.equal(state(ctx).dirty, false)
        assert.equal(state(ctx).saveOrderUncertain, false)
      } finally {
        gate.resolve({ data: 'A-id' })
        await finish(a)
      }
      assert.equal(callbackA, 0)
      assert.equal(state(ctx).dirty, false)
      assert.deepEqual(state(ctx).pending, [])
    })
  for (const field of ['name', 'pid'])
    await fresh(parent, 'same-source-metadata-cannot-create-again/' + field, async ctx => {
      const gate = deferred()
      let requests = 0,
        callbacks = 0
      ctx.port.request = o => {
        if (/\/(saveCanvas|updateCanvas)$/.test(o.url)) {
          requests++
          return gate.promise
        }
        return Promise.resolve({ data: 'success' })
      }
      const a = start(ctx, () => callbacks++)
      await drain(ctx.api)
      ctx.dv.dvInfo[field] = field === 'name' ? 'Changed name' : 'changed-folder'
      const b = start(ctx, () => callbacks++)
      await finish(b)
      assert.equal(requests, 1)
      gate.resolve({ data: 'server-id' })
      await finish(a)
      assert.equal(callbacks, 0)
      assert.equal(state(ctx).dirty, true)
      assert.equal(ctx.dv.dvInfo.id, 'server-id')
    })
})
extend('UPDATE-OVERLAP-ORDERS', async parent => {
  for (const axis of ['uid', 'oid', 'type', 'resource', 'copy'])
    for (const order of ['old-first', 'new-first'])
      await fresh(parent, 'same-scope-ABA-cohort/' + axis + '/' + order, async ctx => {
        await makeUpdate(ctx)
        const gates = [deferred(), deferred()]
        let n = 0,
          calls = 0
        ctx.port.request = o =>
          o.url.endsWith('/updateCanvas')
            ? n < 2
              ? gates[n++].promise
              : Promise.resolve({ data: { status: 2 } })
            : Promise.resolve({ data: 'success' })
        const a = start(ctx, () => calls++)
        await drain(ctx.api)
        if (axis === 'uid') {
          ctx.user.setUid('temp-user')
          ctx.user.setUid('user-a')
        }
        if (axis === 'oid') {
          ctx.user.setOid('temp-org')
          ctx.user.setOid('org-a')
        }
        if (axis === 'type') {
          ctx.dv.dvInfo.type = 'dataV'
          ctx.dv.dvInfo.type = 'dashboard'
        }
        if (axis === 'resource') {
          ctx.dv.dvInfo.id = 'temporary'
          ctx.dv.dvInfo.id = 'server-id'
        }
        if (axis === 'copy') {
          ctx.dv.dvInfo.optType = 'copy'
          ctx.dv.dvInfo.optType = null
        }
        const b = start(ctx, () => calls++)
        await drain(ctx.api)
        assert.equal(n, 2)
        if (order === 'old-first') {
          gates[0].resolve({ data: { status: 2 } })
          await finish(a)
          gates[1].resolve({ data: { status: 2 } })
          await finish(b)
        } else {
          gates[1].resolve({ data: { status: 2 } })
          await finish(b)
          gates[0].resolve({ data: { status: 2 } })
          await finish(a)
        }
        assert.equal(calls, 0)
        assert.equal(state(ctx).dirty, true)
        assert.equal(state(ctx).saveOrderUncertain, true)
        assert.deepEqual(state(ctx).pending, [])
        await finish(start(ctx, () => calls++))
        assert.equal(calls, 1)
        assert.equal(state(ctx).dirty, false)
        assert.equal(state(ctx).saveOrderUncertain, false)
      })
})
extend('UNKNOWN-SCOPE', async parent => {
  await repairMatrix(
    parent,
    'S048-VR-B03-ORIGIN',
    ['clear', 'invalidate', 'uid-aba', 'other-scope-and-back', 'reenter-begin'],
    async (ctx, variant, mark) => {
      const origin = clone(ctx.dv.dvInfo)
      let requests = 0,
        callbacks = 0,
        callbackOther = 0
      ctx.port.request = async o => {
        if (/\/(saveCanvas|updateCanvas)$/.test(o.url)) {
          requests++
          throw Error('origin unknown')
        }
        return { data: 'success' }
      }
      await finish(start(ctx))
      assert.equal(state(ctx).outcomeUnknown.length, 1)
      ctx.dv.dvInfo.pid = 'edited-folder'
      ctx.dv.dvInfo.name = 'Edited name'
      if (variant === 'clear') ctx.user.clear()
      if (variant === 'invalidate') ctx.dv.invalidateQuerySingleSelectSession()
      if (variant === 'uid-aba') {
        ctx.user.setUid('temporary-user')
        ctx.user.setUid('user-a')
      }
      ctx.port.request = async o => {
        if (/\/(saveCanvas|updateCanvas)$/.test(o.url)) requests++
        return { data: o.url.endsWith('/updateCanvas') ? { status: 2 } : 'other-id' }
      }
      if (variant === 'other-scope-and-back') {
        ctx.user.setUid('user-b')
        await finish(start(ctx, () => callbackOther++))
        assert.equal(callbackOther, 1)
        ctx.user.setUid('user-a')
        ctx.dv.updateCurDvInfo({ ...origin, pid: 'edited-folder', name: 'Edited name' })
      }
      let beginResult, directCapture
      if (variant === 'reenter-begin') {
        ctx.dv.createInit('dashboard', null, 'edited-folder', null, 'Draft')
        beginResult = ctx.dv.beginQuerySingleSelectSession({
          resourceId: null,
          isTemplate: false,
          createInitCompleted: true,
          rootEmpty: true
        })
      }
      if (variant === 'clear' || variant === 'uid-aba' || variant === 'other-scope-and-back') {
        directCapture = captured(ctx)
        if (directCapture.ok)
          ctx.dv.settleQuerySingleSelectSave(directCapture.token, {
            status: 'definitely_not_written'
          })
      }
      const before = clone(state(ctx))
      const response = await finish(start(ctx, () => callbacks++))
      mark({
        event: 'unknown_origin_resave_after_metadata_and_generation',
        variant,
        requests,
        callbacks,
        callbackOther,
        beginResult,
        directCapture,
        before,
        terminal: response.terminal,
        final: clone(state(ctx))
      })
      if (beginResult) {
        assert.equal(beginResult.ok, false)
        assert.equal(beginResult.reason, 'OUTCOME_UNKNOWN_PRESERVED')
      }
      if (directCapture) {
        assert.equal(directCapture.ok, false)
        assert.equal(directCapture.reason, 'BUSY_CREATE_OUTCOME_UNKNOWN')
      }
      assert.equal(before.blocksCreate, true)
      assert.equal(callbacks, 0)
      assert.equal(requests, variant === 'other-scope-and-back' ? 2 : 1)
      assert.equal(state(ctx).outcomeUnknown.length, 1)
    }
  )
  for (const axis of ['uid', 'oid', 'type', 'resource', 'copy'])
    await fresh(parent, 'origin-guard-keeps-real-scope-separate/' + axis, async ctx => {
      let requests = 0,
        calls = 0
      ctx.port.request = async o => {
        if (o.url.endsWith('/saveCanvas')) {
          requests++
          throw Error('A unknown')
        }
        return { data: 'success' }
      }
      await finish(start(ctx))
      ctx.dv.dvInfo.pid = 'edited-folder'
      if (axis === 'uid') ctx.user.setUid('user-b')
      if (axis === 'oid') ctx.user.setOid('org-b')
      if (axis === 'type') ctx.dv.dvInfo.type = 'dataV'
      if (axis === 'resource') ctx.dv.dvInfo.id = 'B-resource'
      if (axis === 'copy') {
        ctx.dv.dvInfo.id = 'copy-source'
        ctx.dv.dvInfo.optType = 'copy'
      }
      ctx.port.request = async o => {
        if (/\/(saveCanvas|updateCanvas)$/.test(o.url)) requests++
        return { data: o.url.endsWith('/updateCanvas') ? { status: 2 } : 'B-id' }
      }
      const result = await finish(start(ctx, () => calls++))
      assert.equal(requests, 2)
      assert.equal(calls, 1)
      assert.equal(result.terminal.application, 'clean')
      assert.equal(state(ctx).dirty, false)
      assert.equal(state(ctx).outcomeUnknown.length, 1)
    })
})
const observations = ctx => ({
  subtraces: ctx.subtraces,
  repairEvidence: ctx.repairEvidence ?? null,
  actions: ctx.trace,
  requests: clone(ctx.port.requests),
  messages: clone(ctx.port.messages),
  events: clone(ctx.port.events),
  owner: clone(state(ctx)),
  dvInfo: clone(ctx.dv.dvInfo),
  componentData: clone(ctx.dv.componentData),
  selected_same_raw: ctx.api.toRaw(ctx.dv.curComponent) === ctx.api.toRaw(ctx.dv.componentData[0]),
  history_index: ctx.snapshot.snapshotIndex,
  history_length: ctx.snapshot.snapshotData.length,
  activation: ctx.api.readCanvasSaveActivation?.()
})
validateCaseRegistry(tests)
const results = []
const mutationIndex = process.argv.indexOf('--mutation')
const mutation = mutationIndex < 0 ? null : process.argv[mutationIndex + 1]
const mutations = {
  identity: {
    case: 'S048-PRECHECK-TARGET',
    file: 'canvasSaveActivation.ts',
    from: "invalidateCanvasSaveActivation('semantic_identity_changed')",
    to: 'void 0'
  },
  unknown: {
    case: 'S048-UNKNOWN-CREATE',
    file: 'query-single-select-session.ts',
    from: 'unknown.set(active.seq, active)',
    to: 'void 0'
  },
  callback: {
    case: 'S048-INFLIGHT-CREATE-CONFIRM',
    file: 'canvasUtils.ts',
    from: "if (outcome.application === 'clean')",
    to: "if (outcome.application !== 'invalid')"
  },
  toolbar: { case: 'S048-TOOLBAR-CALLER-EFFECTS' }
}
if (mutation && !mutations[mutation]) throw Error('UNKNOWN_MUTATION')
const baseline = process.argv.includes('--baseline')
const baselineSources = new Map()
if (baseline)
  for (const name of ['baseline-r001', 'baseline-extra-r001', 'baseline-final-r001']) {
    const manifest = JSON.parse(
      await readFile(
        path.join(
          root,
          'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s048',
          name,
          'manifest.json'
        ),
        'utf8'
      )
    )
    for (const entry of manifest.entries)
      if (entry.path.startsWith('core/core-frontend/src/'))
        baselineSources.set(
          path.join(root, entry.path),
          await readFile(path.join(root, entry.backup), 'utf8')
        )
  }
const onlyCaseIndex = process.argv.indexOf('--case')
const onlyCase = onlyCaseIndex < 0 ? null : process.argv[onlyCaseIndex + 1]
if (onlyCase) assert.ok(frozenIds.includes(onlyCase), 'UNKNOWN_CASE_SELECTION')
const selectedCases = cases.filter(
  c => (!mutation || c.id === mutations[mutation].case) && (!onlyCase || c.id === onlyCase)
)
assert.ok(selectedCases.length > 0, 'EMPTY_CASE_SELECTION')
for (const c of selectedCases) {
  const transform = (file, text) => {
    if (baseline) return baselineSources.get(file) || text
    const m = mutations[mutation]
    if (m?.file && file.endsWith(m.file)) {
      assert.ok(text.includes(m.from), 'MUTATION_ANCHOR_DRIFT')
      return text.replace(m.from, m.to)
    }
    return text
  }
  let harness, ctx
  try {
    harness = await createHarness({ transform })
    ctx = harness.setup()
    await tests.get(c.id)(ctx)
    results.push({
      id: c.id,
      contract_valid: true,
      execution_ok: true,
      verdict: 'GREEN',
      expected_fingerprint: c.expected_failure_fingerprint,
      observations: observations(ctx)
    })
  } catch (error) {
    results.push({
      id: c.id,
      contract_valid: true,
      execution_ok: error.s048BusinessOracle
        ? true
        : mutation &&
          error.code === 'ERR_ASSERTION' &&
          ctx &&
          ctx.trace.some(x => x.action === 'captureQuerySingleSelectSave' && x.event === 'end')
        ? true
        : null,
      evidence_classification: error.s048BusinessOracle
        ? 'business_oracle_failure'
        : mutation && error.code === 'ERR_ASSERTION'
        ? 'bounded_negative_control_assertion'
        : error.code === 'ERR_ASSERTION'
        ? 'witness_assertion_unclassified'
        : ctx
        ? 'execution_error'
        : 'harness_error',
      repair_business_evidence: error.s048BusinessOracle ?? null,
      verdict:
        error.code === 'ERR_ASSERTION' && ctx ? 'RED' : ctx ? 'EXECUTION_ERROR' : 'HARNESS_ERROR',
      expected_fingerprint: c.expected_failure_fingerprint,
      actual: error.message,
      observations: ctx ? observations(ctx) : null,
      stack: error.stack?.split('\n').slice(0, 4)
    })
  } finally {
    await harness?.cleanup()
  }
}
assert.deepEqual(
  results.map(r => r.id),
  selectedCases.map(c => c.id),
  'CASE_REACHABILITY_MISMATCH'
)
const report = {
  mutation,
  classification_note:
    'RED只表示当前断言失败；业务RED须有显式实际入口/终态证据，不能由ctx存在推导；历史输出不改写',
  schema_version: 's048_builder_witness_v1',
  case_sha256: createHash('sha256').update(casesBytes).digest('hex'),
  implemented: tests.size,
  denominator: 39,
  layer:
    'real Pinia/store/snapshot/SFC confirm button shell/canvasUtils/dataVisualization API to request boundary; no browser/persistence proof',
  results
}
const out = process.argv.indexOf('--output')
if (out >= 0)
  await writeFile(path.resolve(process.argv[out + 1]), JSON.stringify(report, null, 2) + '\n')
console.log(JSON.stringify(report, null, 2))
process.exitCode = results.every(r => r.verdict === 'GREEN') && tests.size === 39 ? 0 : 1

