import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { createDiagnosticHarness, drain, fixture, source, root, sha } from './harness.mjs'
import { validateInventory } from '../run.mjs'
import { selectCurrentEntries } from '../check-runner.mjs'
const frozen = path.join(root, 'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s051')
const bound = [
  ['cases-r003.json', '4db8b1d9d865729813518285a996e085b3773603b3f8a7124c37ed8ab2a58f0a'],
  ['design-r003.md', '3d88ebc4d12fe42332e0638aa95b97a1b942d788d7da9be984b8a7e69c312a11'],
  ['source-trace-r003.json', 'f8f50a2a7d301ecbfd9ef4c04831d4c46d5db294cffc85d48625ad152ebb6152']
]
for (const [name, digest] of bound)
  assert.equal(sha(await readFile(path.join(frozen, name))), digest, 'FROZEN_INPUT_DRIFT:' + name)
const spec = JSON.parse(await readFile(path.join(frozen, 'cases-r003.json')))
const report = {
  schema_version: 's051_maintenance_v1',
  argv: process.argv,
  node: process.version,
  execution_ok: false,
  classification: null,
  observation_layer:
    '真实Vue/Pinia/hook/copy模块/当前editor details模板；custom renderer及声明cache/route/field/timer seam；非浏览器/生产性能基准',
  frozen_inputs: bound,
  results: [],
  cleanups: [],
  source_refs: [],
  anchors: [],
  caller_bindings: [],
  repair_results: [],
  repair_controls: []
}
const record = (id, evidence = {}) => report.results.push({ id, verdict: 'pass', ...evidence })
const counts = (h, before, read, serialize, light) => {
  const d = h.delta(before)
  assert.equal(d.observation_read_clone, read, 'OBSERVATION_READ_COUNT')
  assert.equal(d.diagnostic_serialize, serialize, 'HEAVY_SERIALIZE_COUNT')
  if (light !== undefined)
    assert.equal(d.light_projection_serialize, light, 'LIGHT_SERIALIZE_COUNT')
  return d
}
const zero = (h, b) => counts(h, b, 0, 0)
async function withHarness(fn, options = {}) {
  let h, primary
  try {
    h = await createDiagnosticHarness(options)
    await fn(h)
  } catch (e) {
    primary = e
    if (e.qualityReport) report.cleanups.push(e.qualityReport)
  } finally {
    if (h) {
      report.caller_bindings.push(h.callerBinding)
      report.source_refs.push(...h.source_refs)
      report.anchors.push(...h.anchors)
      try {
        report.cleanups.push(await h.cleanup(primary))
      } catch (e) {
        primary = e
        if (e.qualityReport) report.cleanups.push(e.qualityReport)
      }
    }
  }
  if (primary) throw primary
}
const seed = async h => {
  assert.equal(h.api.copyMvpChartFilter(source(), true, 'allow', h.now), null)
  const token = h.api.beginMvpPasteObservation('target', 1)
  h.api.observeMvpPasteQuery(token, 'queried', h.view.value)
  h.api.observeMvpPasteResponse(token, fixture())
  h.api.settleMvpPasteObservation(token, { ok: true })
  await drain(h.api)
  return token
}
const parsed = h => JSON.parse(h.hook.diagnostic.value)
const ctrl = process.argv.find(x => x.startsWith('--control='))?.slice(10)
async function positive(h, counter) {
  await seed(h)
  if (counter === 'observation_read_clone') {
    const b = h.snap()
    h.api.getMvpPasteObservation('target')
    h.api.getMvpPasteObservation('target')
    assert.equal(h.delta(b)[counter], 2, 'COUNTER_POSITIVE:' + counter)
  }
  if (counter === 'response_capture_clone') {
    const t = h.api.beginMvpPasteObservation('target', 2),
      b = h.snap()
    h.api.observeMvpPasteResponse(t, fixture())
    assert.equal(h.delta(b)[counter], 1, 'COUNTER_POSITIVE:' + counter)
  }
  if (counter === 'diagnostic_serialize') {
    const b = h.snap()
    await h.toggle(true)
    assert.equal(h.delta(b)[counter], 1, 'COUNTER_POSITIVE:' + counter)
  }
  record('S051-C10-positive-' + counter)
}
const repairBytes = await readFile(path.join(frozen, 'repair-cases-r001.json'))
assert.equal(
  sha(repairBytes),
  '396cf30645106d9c444f130cc93004f3dcb1162c48b198a4bdbf85cc0f321d1b',
  'REPAIR_FROZEN_CASE_DRIFT'
)
const repairSpec = JSON.parse(repairBytes)
const beforeAttrBytes = await readFile(path.join(root, repairSpec.callers[1].before.path))
assert.equal(
  sha(beforeAttrBytes),
  repairSpec.callers[1].before.sha256,
  'ATTR_BEFORE_RAW_BYTE_DRIFT'
)
const originalPictureRedBytes = await readFile(
  path.join(frozen, 'validation-r001/independent-probe-result-r001.json')
)
assert.equal(
  sha(originalPictureRedBytes),
  '49a633306e9c19fd99591dd052c79e664cab0154df60655666f0e4cc5e679cc5',
  'PICTURE_RED_RAW_BYTE_DRIFT'
)
const originalPictureRed = JSON.parse(originalPictureRedBytes)
assert.equal(originalPictureRed.execution_ok, true, 'PICTURE_RED_EXECUTION')
const pictureRed = originalPictureRed.results.find(row => row.id === 'V-Picture-folded-response')
assert.deepEqual(
  [
    pictureRed.counts.observation_read_clone,
    pictureRed.counts.diagnostic_serialize,
    pictureRed.counts.response_capture_clone
  ],
  [1, 1, 1],
  'PICTURE_RED_1_1_CAPTURE1'
)
report.repair_basis = {
  case_sha256: sha(repairBytes),
  before_attr_sha256: sha(beforeAttrBytes),
  original_red_sha256: sha(originalPictureRedBytes),
  original_red_counts: pictureRed.counts
}

async function pictureTrajectory(h, selectedControl) {
  const { api } = h
  assert.equal(api.copyMvpChartFilter(source(), true, 'allow', h.now), null)
  const token = api.beginMvpPasteObservation('target', 301)
  await drain(api)
  const before = h.snap()
  api.observeMvpPasteResponse(token, fixture())
  await drain(api)
  await h.advance(h.now + 1000)
  const closed = h.delta(before)
  assert.equal(closed.observation_read_clone, 0, 'PICTURE_CLOSED_RESPONSE_READ')
  assert.equal(closed.diagnostic_serialize, 0, 'PICTURE_CLOSED_RESPONSE_SERIALIZE')
  assert.equal(closed.response_capture_clone, 1, 'PICTURE_REQUIRED_CAPTURE')
  assert.ok(!h.detail().children.some(node => node.type === 'pre'), 'PICTURE_CLOSED_PRE')
  assert.deepEqual(api.getMvpPasteObservation('target').responseData, fixture())
  if (!selectedControl)
    report.repair_results.push({
      id: 'S051-PG-CLOSED-RESPONSE',
      verdict: 'pass',
      counts: closed,
      public_getter_after_window: '完整响应另计读取',
      fixture_sha256: sha(JSON.stringify(fixture())),
      window_ms: 1000
    })
  const first = h.snap()
  await h.toggle(true)
  const firstCounts = counts(h, first, 1, 1)
  assert.ok(
    h.detail().children.some(node => node.type === 'pre'),
    'PICTURE_OPEN_PRE'
  )
  const next = fixture()
  next.rows[0][0] = 's051-open-current'
  const refreshed = h.snap()
  api.observeMvpPasteResponse(token, next)
  await drain(api)
  const refreshedCounts = counts(h, refreshed, 1, 1)
  assert.equal(
    JSON.parse(h.hook.diagnostic.value).queryObservation.responseData.rows[0][0],
    's051-open-current'
  )
  await h.toggle(false)
  const changed = fixture()
  changed.rows[0][0] = 's051-closed-current'
  const folded = h.snap()
  api.observeMvpPasteResponse(token, changed)
  await drain(api)
  const foldedCounts = counts(h, folded, 0, 0)
  assert.equal(foldedCounts.response_capture_clone, 1)
  const reopen = h.snap()
  await h.toggle(true)
  const reopenCounts = counts(h, reopen, 1, 1)
  assert.equal(
    JSON.parse(h.hook.diagnostic.value).queryObservation.responseData.rows[0][0],
    's051-closed-current'
  )
  await h.toggle(false)
  const stable = h.snap()
  await h.toggle(true)
  const stableCounts = counts(h, stable, 0, 0)
  assert.equal(
    JSON.parse(h.hook.diagnostic.value).queryObservation.responseData.rows[0][0],
    's051-closed-current'
  )
  if (!selectedControl)
    report.repair_results.push({
      id: 'S051-PG-OPEN-REFRESH-REOPEN',
      verdict: 'pass',
      first: firstCounts,
      open_revision: refreshedCounts,
      closed_revision: foldedCounts,
      reopen: reopenCounts,
      stable_reopen: stableCounts
    })
  await h.toggle(false)
  const session = api.getMvpFilterSessionToken()
  h.app.unmount()
  assert.equal(h.timers.size, 0, 'PICTURE_UNMOUNT_TIMERS')
  assert.ok(api.getMvpFilterClipboard(), 'PICTURE_SESSION_CLIP_PRESERVED')
  assert.deepEqual(api.getMvpFilterSessionToken(), session)
  const afterUnmount = h.snap()
  api.observeMvpPasteResponse(token, fixture())
  await drain(api)
  const afterCounts = counts(h, afterUnmount, 0, 0)
  assert.equal(afterCounts.response_capture_clone, 1)
  if (!selectedControl)
    report.repair_results.push({
      id: 'S051-PG-OWNERSHIP-CLEANUP',
      verdict: 'pass',
      timers: 0,
      session_preserved: true,
      unmounted_hook_heavy: afterCounts
    })
}
try {
  if (ctrl === 'picture-gate' || ctrl === 'picture-toggle') {
    await withHarness(h => pictureTrajectory(h, true), {
      caller: 'picture',
      templateMutation: ctrl === 'picture-gate' ? 'gate' : 'toggle'
    })
    throw Error('PICTURE_NEGATIVE_DID_NOT_FAIL:' + ctrl)
  } else if (ctrl) {
    const disconnect = ctrl.startsWith('disconnect-') ? ctrl.slice(11) : null
    await withHarness(
      h => positive(h, disconnect || 'diagnostic_serialize'),
      disconnect
        ? { disconnect }
        : ctrl === 'unknown-import'
        ? { extraImport: 'test:s051_unknown' }
        : ctrl === 'load'
        ? { failAt: 'load' }
        : ctrl === 'anchor'
        ? { missingAnchor: true }
        : ctrl === 'cleanup'
        ? { cleanupFailure: true }
        : {}
    )
    if (!ctrl.startsWith('positive')) throw Error('CONTROL_DID_NOT_FAIL:' + ctrl)
  } else {
    await withHarness(async h => {
      const { api } = h
      await seed(h)
      const baseline = JSON.parse(
        await readFile(path.join(frozen, 'design-output-r001/probe-result-r002-red.json'))
      )
      assert.equal(sha(JSON.stringify(fixture())), baseline.fixture.sha256, 'C01_FIXTURE_IDENTITY')
      assert.deepEqual(
        spec.fixture,
        JSON.parse(await readFile(path.join(frozen, 'cases-r002.json'))).fixture,
        'C01_FROZEN_FIXTURE_FIELDS'
      )
      assert.equal(baseline.execution_ok, true, 'ORIGINAL_RED_EXECUTION')
      assert.equal(
        baseline.results[0].actual_failure_fingerprint,
        'FOLDED_DIAGNOSTIC_RECLONED_AND_SERIALIZED_WITHOUT_REVISION',
        'ORIGINAL_RED_FINGERPRINT'
      )
      const b = h.snap()
      await h.advance(h.now + 1000)
      zero(h, b)
      assert.equal(Boolean(h.detail().props.open), false)
      assert.ok(!h.detail().children.some(x => x.type === 'pre'))
      record('S051-C01', {
        counts: h.delta(b),
        fixture_sha256: sha(JSON.stringify(fixture())),
        window_ms: 1000,
        original_red_fingerprint: baseline.results[0].actual_failure_fingerprint
      })
      const first = h.snap()
      await h.toggle(true)
      const firstCounts = counts(h, first, 1, 1)
      const current = parsed(h)
      assert.deepEqual(current.queryObservation, api.getMvpPasteObservation('target'))
      const publicClip = api.getMvpFilterClipboard()
      assert.deepEqual(
        current,
        JSON.parse(
          JSON.stringify({
            permissions: { ...h.hook.permissions },
            source: api.describeMvpFilterTree(h.view.value.customFilter),
            clipboard: publicClip
              ? {
                  ...api.describeMvpFilterTree(publicClip.tree),
                  tableId: publicClip.tableId,
                  createdAt: publicClip.createdAt,
                  revision: publicClip.revision
                }
              : null,
            session: api.getMvpFilterSessionToken(),
            fieldsReady: h.hook.diagnosticFieldsReady.value,
            copyReason: h.hook.copyReason.value,
            pasteReason: h.hook.pasteReason.value,
            queryObservation: api.getMvpPasteObservation('target')
          })
        ),
        'PUBLIC_GETTER_PROJECTION_JSON_EQUIVALENCE'
      )

      const stable = h.snap()
      await h.advance(h.now + 1000)
      const receiver = api.registerMvpPasteReceiver('unrelated', () => {})
      receiver()
      await drain(api)
      counts(h, stable, 0, 0, 0)
      await h.toggle(false)
      const reopen = h.snap()
      await h.toggle(true)
      counts(h, reopen, 0, 0, 0)
      record('S051-C02-T01', { first_counts: firstCounts, stable_counts: h.delta(reopen) })
      for (const p of ['deny', 'unknown', 'allow']) {
        const b = h.snap()
        h.hook.permission.value = p
        await drain(api)
        zero(h, b)
        assert.equal(parsed(h).permissions['read-source'], p)
      }
      for (const mutate of [
        () => (h.view.value.customFilter.logic = 'or'),
        () => h.view.value.customFilter.items.push(source().tree.items[0]),
        () => (h.view.value.render = 'custom'),
        () => (h.view.value.render = 'antv'),
        () => (h.view.value.type = 'line'),
        () => (h.view.value.tableId = 'dataset-next'),
        () => (h.view.value.tableId = 'dataset')
      ]) {
        const b = h.snap()
        mutate()
        await drain(api)
        zero(h, b)
        assert.deepEqual(
          parsed(h).source.tree,
          JSON.parse(JSON.stringify(h.view.value.customFilter))
        )
      }
      for (const mutate of [
        () => (h.hook.diagnosticFieldsReady.value = false),
        () => (h.hook.diagnosticFieldsReady.value = true),
        () => (h.hook.diagnosticFields.value[0].deType = 1),
        () => (h.hook.diagnosticFields.value[0].deType = 0),
        () => (h.hook.busy.value = true),
        () => (h.hook.busy.value = false)
      ]) {
        const b = h.snap()
        mutate()
        await drain(api)
        zero(h, b)
        assert.equal(parsed(h).fieldsReady, h.hook.diagnosticFieldsReady.value)
      }
      record('S051-C06-T01', {
        permissions: ['deny', 'unknown', 'allow'],
        source_deep: true,
        table_type_render: true
      })
      await h.toggle(false)
      const originalId = h.view.value.id
      const btarget = h.snap()
      h.view.value.id = 'B'
      await drain(api)
      h.view.value.id = originalId
      await drain(api)
      zero(h, btarget)
      const comeback = h.snap()
      await h.toggle(true)
      counts(h, comeback, 1, 1)
      assert.equal(parsed(h).queryObservation.targetId, 'target')
      record('S051-C02-T02-closed-A-B-A', { counts: h.delta(comeback) })
      h.view.value.id = 'B'
      await drain(api)
      assert.equal(parsed(h).queryObservation, null)
      h.view.value.id = 'target'
      await drain(api)
      assert.equal(parsed(h).queryObservation.targetId, 'target')
      record('S051-C02-T02-open-A-B-A')
      const pending = api.beginMvpPasteObservation('target', 2)
      api.observeMvpPasteResponse(pending, fixture())
      await drain(api)
      const same = h.snap()
      api.observeMvpPasteResponse(pending, fixture())
      await drain(api)
      const d = counts(h, same, 1, 1)
      assert.equal(d.response_capture_clone, 1)
      const unrelated = h.snap()
      const stop = api.registerMvpPasteReceiver('unrelated', () => {})
      stop()
      await drain(api)
      counts(h, unrelated, 0, 0, 0)
      await h.toggle(false)
      const closed = h.snap()
      api.observeMvpPasteResponse(pending, fixture())
      await drain(api)
      const closedCounts = zero(h, closed)
      assert.equal(closedCounts.response_capture_clone, 1)
      const opened = h.snap()
      await h.toggle(true)
      counts(h, opened, 1, 1)
      record('S051-C05-U17', {
        open_counts: d,
        closed_counts: closedCounts,
        reopen_counts: h.delta(opened)
      })
      const original = fixture()
      const cap = h.snap()
      api.observeMvpPasteResponse(pending, original)
      original.rows[0][0] = 'input-mutated'
      const rb = h.snap()
      const got = api.getMvpPasteObservation('target')
      assert.notEqual(got.responseData.rows[0][0], 'input-mutated')
      got.responseData.rows[0][0] = 'getter-mutated'
      assert.notEqual(
        api.getMvpPasteObservation('target').responseData.rows[0][0],
        'getter-mutated'
      )
      assert.equal(h.delta(rb).observation_read_clone, 2)
      assert.equal(h.delta(cap).response_capture_clone, 1)
      const clip = api.getMvpFilterClipboard()
      assert.ok(
        Object.isFrozen(clip) &&
          Object.isFrozen(clip.tree) &&
          Object.isFrozen(clip.tree.items[0].enumValue)
      )
      const meta = api.getMvpFilterDiagnosticMeta()
      assert.ok(Object.values(meta).every(x => x === null || typeof x !== 'object'))
      assert.ok(!JSON.stringify(meta).includes('synthetic'))
      record('S051-C07', {
        capture_clone: 1,
        public_getter_clone: 2,
        recursive_clipboard_frozen: true,
        metadata_scalars_only: true
      })
      // 观测状态转移：窗口排除断言getter，版本先于通知。
      let notices = 0,
        seen = []
      const off = api.subscribeMvpFilterClipboard(() => {
        notices++
        seen.push(api.getMvpFilterDiagnosticMeta().observationRevision)
      })
      const transition = async (id, fn, dv, dn, check) => {
        const v = api.getMvpFilterDiagnosticMeta().observationRevision,
          n = notices
        fn()
        assert.equal(api.getMvpFilterDiagnosticMeta().observationRevision - v, dv, id + ':version')
        assert.equal(notices - n, dn, id + ':notify')
        if (dn) assert.ok(seen.at(-1) >= v + dv)
        await drain(api)
        check?.()
        record(id, { version_delta: dv, notification_rounds: dn })
      }
      let t
      await transition(
        'S051-C05-U01',
        () => (t = api.beginMvpPasteObservation('target', 10)),
        1,
        1,
        () => assert.equal(parsed(h).queryObservation.queryPlan, 'not-dispatched')
      )
      await transition(
        'S051-C05-U02',
        () => assert.equal(api.beginMvpPasteObservation('target', 10, true), t),
        0,
        0
      )
      await transition(
        'S051-C05-U03',
        () => {
          const old = t
          t = api.beginMvpPasteObservation('target', 10)
          assert.notEqual(t, old)
        },
        1,
        1
      )
      await transition(
        'S051-C05-U04',
        () => api.observeMvpPasteQuery(t, 'queried', h.view.value),
        1,
        1,
        () => assert.equal(parsed(h).queryObservation.logicalGetDataCalls, 1)
      )
      t = api.beginMvpPasteObservation('target', 11)
      const bad = {
        get id() {
          throw Error('CONTROLLED_REQUEST_GETTER')
        }
      }
      await transition(
        'S051-C05-U05',
        () => api.observeMvpPasteQuery(t, 'queried', bad),
        1,
        1,
        () => {
          const x = parsed(h).queryObservation
          assert.equal(x.logicalGetDataCalls, 1)
          assert.equal(x.queryPlan, 'queried')
          assert.equal(x.request, null)
        }
      )
      api.observeMvpPasteResponse(t, { value: 'A' })
      await drain(api)
      const badResponse = {
        get nested() {
          throw Error('CONTROLLED_RESPONSE_CLONE')
        }
      }
      await transition(
        'S051-C05-U06',
        () => api.observeMvpPasteResponse(t, badResponse),
        0,
        0,
        () => assert.deepEqual(parsed(h).queryObservation.responseData, { value: 'A' })
      )
      await transition(
        'S051-C05-U07',
        () => api.observeMvpPasteResponse(t, { value: 'B' }),
        1,
        1,
        () => assert.deepEqual(parsed(h).queryObservation.responseData, { value: 'B' })
      )
      for (const [label, value] of [
        ['null', null],
        ['undefined', undefined],
        ['false', false],
        ['true', true],
        ['zero', 0],
        ['negative-zero', -0],
        ['NaN', NaN],
        ['empty-string', ''],
        ['same-string', 'same'],
        ['bigint', 1n],
        ['symbol', Symbol.for('s051-synthetic')],
        ['function', () => 1]
      ]) {
        t = api.beginMvpPasteObservation('target', 12)
        api.observeMvpPasteResponse(t, value)
        const before = api.getMvpPasteObservation('target')
        const b = h.snap()
        await transition('S051-C05-U15-' + label, () => api.observeMvpPasteResponse(t, value), 1, 1)
        assert.equal(h.delta(b).response_capture_clone, 1)
        assert.deepEqual(api.getMvpPasteObservation('target'), before)
      }
      t = api.beginMvpPasteObservation('target', 13)
      const warn = console.warn
      const failing = api.subscribeMvpFilterClipboard(() => {
        throw Error('CONTROLLED_LISTENER')
      })
      console.warn = () => {
        throw Error('CONTROLLED_REPORTER')
      }
      try {
        await transition(
          'S051-C05-U08',
          () => api.observeMvpPasteQuery(t, 'queried', h.view.value),
          1,
          1
        )
        await transition('S051-C05-U16', () => api.observeMvpPasteResponse(t, null), 1, 1)
      } finally {
        console.warn = warn
        failing()
      }
      for (const old of [null, t - 1])
        for (const fn of [
          () => api.observeMvpPasteQuery(old, 'queried', h.view.value),
          () => api.observeMvpPasteResponse(old, {}),
          () => api.settleMvpPasteObservation(old, { ok: true })
        ])
          await transition('S051-C05-U09-' + String(old) + '-' + report.results.length, fn, 0, 0)
      for (const [label, result, outcome, reason] of [
        ['cancelled', { ok: false, reason: 'paste_cancelled' }, 'cancelled', 'paste_cancelled'],
        ['success', { ok: true }, 'success', null],
        ['failure', { ok: false, reason: 'controlled' }, 'failure', 'controlled']
      ]) {
        t = api.beginMvpPasteObservation('target', 14)
        await transition(
          'S051-C05-' + (label === 'cancelled' ? 'U11' : 'U12') + '-' + label,
          () => api.settleMvpPasteObservation(t, result),
          1,
          1,
          () => {
            assert.equal(parsed(h).queryObservation.outcome, outcome)
            assert.equal(parsed(h).queryObservation.reason, reason)
          }
        )
        for (const fn of [
          () => api.observeMvpPasteQuery(t, 'queried', h.view.value),
          () => api.observeMvpPasteResponse(t, {}),
          () => api.settleMvpPasteObservation(t, { ok: true })
        ])
          await transition('S051-C05-U10-' + label + '-' + report.results.length, fn, 0, 0)
      }
      t = api.beginMvpPasteObservation('target', 15)
      await transition(
        'S051-C05-static-partial-first',
        () => api.observeMvpPasteQuery(t, 'static-picture', bad),
        1,
        1
      )
      await transition(
        'S051-C05-static-partial-repeat',
        () => api.observeMvpPasteQuery(t, 'static-picture', bad),
        0,
        0
      )
      await transition(
        'S051-C05-U13',
        () => api.invalidateMvpFilterSession(),
        1,
        1,
        () => assert.equal(parsed(h).queryObservation, null)
      )
      await transition('S051-C05-U14', () => api.syncMvpFilterSession(null, false, null), 0, 0)
      off()
    })
    await withHarness(async h => {
      await seed(h)
      const { api } = h
      const fail = api.subscribeMvpFilterClipboard(() => {
        throw Error('CONTROLLED_FIRST_LISTENER')
      })
      const downstream = h.mount()
      await drain(api)
      downstream.hook.permission.value = 'allow'
      await downstream.toggle(true)
      const warn = console.warn
      console.warn = () => {
        throw Error('CONTROLLED_REPORTER')
      }
      let healthy = 0,
        seenVersion
      const stop = api.subscribeMvpFilterClipboard(() => {
        healthy++
        seenVersion = api.getMvpFilterDiagnosticMeta().observationRevision
      })
      try {
        const t = api.beginMvpPasteObservation('target', 101)
        for (const mutate of [
          () => api.observeMvpPasteQuery(t, 'queried', h.view.value),
          () => api.observeMvpPasteResponse(t, null),
          () => api.observeMvpPasteResponse(t, null),
          () => api.settleMvpPasteObservation(t, { ok: true })
        ]) {
          const v = api.getMvpFilterDiagnosticMeta().observationRevision,
            n = healthy
          mutate()
          assert.equal(healthy - n, 1)
          assert.equal(seenVersion, v + 1)
          await drain(api)
          assert.deepEqual(
            JSON.parse(downstream.hook.diagnostic.value).queryObservation,
            api.getMvpPasteObservation('target')
          )
        }
        record('S051-C05-U08-U16-listener-before-downstream-hook', {
          downstream_current: true,
          reporter_throw_isolated: true
        })
      } finally {
        console.warn = warn
        stop()
        fail()
      }
    })
    // C03 独立单调deadline：不推进整个30分钟的interval循环。
    await withHarness(async h => {
      await seed(h)
      const { api } = h
      const initial = api.getMvpFilterClipboard()
      const deadline = initial.createdAt + 1800000
      const timeouts = () => [...h.timers.values()].filter(x => !x.repeat)
      assert.equal(timeouts().length, 1)
      const old = timeouts()[0].fn
      for (const value of [-1, NaN, Infinity]) assert.equal(api.getMvpFilterClipboard(value), null)
      h.setNow(deadline - 1)
      assert.ok(api.getMvpFilterClipboard())
      assert.equal(h.hook.pasteReason.value, 'preparation_unavailable')
      const created = api.getMvpFilterClipboard().createdAt
      h.setNow(deadline)
      assert.equal(api.getMvpFilterClipboard(), null)
      const timeout = [...h.timers].find(([, t]) => !t.repeat)
      h.timers.delete(timeout[0])
      timeout[1].fn()
      await drain(api)
      assert.equal(h.hook.pasteReason.value, 'clipboard_expired')
      h.setNow(deadline + 1)
      assert.equal(api.getMvpFilterClipboard(), null)
      assert.equal(created, initial.createdAt)
      api.copyMvpChartFilter(source(), true, 'allow', h.now)
      await drain(api)
      old()
      const deadlineA = api.getMvpFilterDiagnosticMeta().expiresAt
      const callbackA = timeouts()[0].fn
      h.setNow(h.now + 1)
      api.copyMvpChartFilter(source(), true, 'allow', h.now)
      h.setNow(deadlineA)
      callbackA()
      assert.ok(api.getMvpFilterClipboard())
      assert.equal(timeouts().length, 1)
      record('S051-C03', {
        deadline_before_at_after: true,
        invalid_time_rejected: true,
        old_callback_does_not_expire_new_copy: true,
        maximum_live_timeout: 1
      })
    })
    // C04 所有冻结身份行 + 必需项两侧变动、资源/route/edit同步和主动sync。
    await withHarness(async h => {
      const { api, user, port, dv } = h
      const defaults = spec.identity_contract.required_default_cache_and_store
      const setRequired = (cache, store) => {
        for (const k of Object.keys(defaults)) {
          if (Object.hasOwn(cache, k)) port.cache.set('user.' + k, cache[k])
          else port.cache.delete('user.' + k)
          user[k] = store[k]
        }
      }
      const reset = async proxy => {
        setRequired(defaults, defaults)
        port.cache.set('user.proxyInfo', proxy)
        user.proxyInfo = proxy
        dv.dvInfo.id = 'resource'
        dv.editMode = 'edit'
        port.route.path = '/dashboard'
        await h.advance(h.now + 250)
        await seed(h)
      }
      for (const row of spec.identity_contract.cases) {
        const norm = row.initial_tuple === '同本行三元组已建立' ? row.cache_proxy : undefined
        await reset(norm)
        const before = api.getMvpFilterSessionToken()
        const build = side => {
          if (!row[side + '_proxy_present']) return undefined
          const p = { ...(row[side + '_proxy'] || {}) }
          for (const key of row[side + '_own_undefined_keys'] || []) p[key] = undefined
          return p
        }
        setRequired(row.cache_required || defaults, row.store_required || defaults)
        port.cache.set('user.proxyInfo', build('cache'))
        user.proxyInfo = build('store')
        await h.advance(h.now + 250)
        if (row.expected.startsWith('allow_')) {
          assert.ok(api.getMvpFilterClipboard(), row.id)
          assert.deepEqual(api.getMvpFilterSessionToken(), before, row.id)
          assert.ok(api.getMvpPasteObservation('target'))
        } else {
          assert.equal(api.getMvpFilterClipboard(), null, row.id)
          assert.notDeepEqual(api.getMvpFilterSessionToken(), before, row.id)
          assert.equal(api.getMvpPasteObservation('target'), null)
        }
        record(row.id)
      }
      for (const key of Object.keys(defaults))
        for (const side of ['cache', 'store'])
          for (const invalid of [undefined, null, '', false, key === 'time' ? 0 : 'changed']) {
            await reset()
            if (side === 'cache') port.cache.set('user.' + key, invalid)
            else user[key] = invalid
            if (side === 'store')
              assert.equal(api.getMvpFilterClipboard(), null, 'STORE_SYNC:' + key)
            await h.advance(h.now + 250)
            assert.equal(api.getMvpFilterClipboard(), null)
            record('S051-C04-' + side + '-' + key + '-' + String(invalid))
          }
      for (const key of ['proxy', 'proxyOid', 'proxySecret'])
        for (const side of ['cache', 'store'])
          for (const missing of ['missing', 'undefined', 'null']) {
            const proxy = { proxy: true, proxyOid: 'proxy-org-a', proxySecret: 'synthetic-proxy-a' }
            await reset(proxy)
            const next = { ...proxy }
            if (missing === 'missing') delete next[key]
            else next[key] = missing === 'undefined' ? undefined : null
            if (side === 'cache') port.cache.set('user.proxyInfo', next)
            else user.proxyInfo = next
            if (side === 'store') assert.equal(api.getMvpFilterClipboard(), null)
            await h.advance(h.now + 250)
            assert.equal(api.getMvpFilterClipboard(), null)
            record('S051-C04-' + side + '-' + key + '-' + missing)
          }
      for (const key of ['proxy', 'proxyOid', 'proxySecret'])
        for (const side of ['cache', 'store']) {
          await reset()
          const next = {
            proxy: false,
            proxyOid: null,
            proxySecret: null,
            [key]: key === 'proxy' ? true : 'changed'
          }
          if (side === 'cache') port.cache.set('user.proxyInfo', next)
          else user.proxyInfo = next
          await h.advance(h.now + 250)
          assert.equal(api.getMvpFilterClipboard(), null)
          record('S051-C04-' + side + '-' + key)
        }
      for (const [name, fn] of [
        ['resource', () => (dv.dvInfo.id = 'other')],
        ['editMode', () => (dv.editMode = 'view')],
        ['route', () => (port.route.path = '/other')]
      ]) {
        await reset()
        fn()
        assert.equal(api.getMvpFilterClipboard(), null)
        record('S051-C04-sync-' + name)
      }
      for (const action of ['copy', 'paste']) {
        await reset()
        port.cache.set('user.token', 'drift')
        await h.hook[action]()
        assert.equal(api.getMvpFilterClipboard(), null)
        record('S051-C04-active-' + action)
      }
    })
    // C08 metadata完整政策，含closed失效、恢复及同步重入边界。
    await withHarness(async h => {
      await seed(h)
      await h.toggle(true)
      const { api } = h
      for (const [id, fault] of [
        ['null', () => null],
        ['undefined', () => undefined],
        ['shape', () => ({})],
        ['version', x => ({ ...x, observationRevision: NaN })],
        [
          'throw',
          () => {
            throw Error('META_FAILURE')
          }
        ]
      ]) {
        h.probe.meta = fault
        h.hook.retryDiagnostic()
        const value = parsed(h)
        assert.deepEqual(value.queryObservation, api.getMvpPasteObservation('target'))
        record('S051-C08-M04-' + id)
        h.probe.meta = x => x
        h.hook.retryDiagnostic()
        await drain(api)
        assert.equal(parsed(h).queryObservation.targetId, 'target')
      }
      for (const key of [
        'identityEpoch',
        'editSessionId',
        'revision',
        'observationRevision',
        'clipRevision'
      ])
        for (const bad of [-1, NaN, Infinity, 0.5, Number.MAX_SAFE_INTEGER + 1, '1', undefined]) {
          h.probe.meta = x => ({ ...x, [key]: bad })
          h.hook.retryDiagnostic()
          const b = h.snap()
          assert.equal(parsed(h).queryObservation.targetId, 'target')
          assert.equal(h.delta(b).observation_read_clone, 1)
          record('S051-C08-M04-' + key + '-' + String(bad))
          h.probe.meta = x => x
          h.hook.retryDiagnostic()
          await drain(api)
        }
      let reads = 0
      h.probe.meta = x => ({ ...x, observationRevision: x.observationRevision + (reads++ % 2) })
      h.hook.retryDiagnostic()
      assert.equal(h.hook.diagnostic.value, '')
      h.probe.meta = x => x
      h.hook.retryDiagnostic()
      assert.equal(parsed(h).queryObservation.targetId, 'target')
      record('S051-C08-M05-M06', { bounded_resample: true })
      const live = api.beginMvpPasteObservation('target', 31)
      api.observeMvpPasteResponse(live, { current: 'before-reentry' })
      let changed = false
      h.probe.readObservation = value => {
        if (!changed) {
          changed = true
          api.observeMvpPasteResponse(live, { current: 'after-reentry' })
        }
        return value
      }
      h.hook.retryDiagnostic()
      assert.equal(parsed(h).queryObservation.responseData.current, 'after-reentry')
      api.observeMvpPasteResponse(live, { current: 'invalidate-before-reentry' })
      h.probe.readObservation = value => {
        api.observeMvpPasteResponse(live, { current: 'continually-changing' })
        return value
      }
      h.hook.retryDiagnostic()
      const retryBefore = h.snap()
      assert.equal(h.hook.diagnostic.value, '')
      assert.equal(h.delta(retryBefore).observation_read_clone, 2)
      h.probe.readObservation = value => value
      h.hook.retryDiagnostic()
      assert.equal(parsed(h).queryObservation.responseData.current, 'continually-changing')
      record('S051-C08-M05-actual-payload-notification-reentry', {
        maximum_samples: 2,
        stale_candidate_discarded: true
      })
      await h.toggle(false)
      h.probe.meta = () => null
      const t = api.beginMvpPasteObservation('target', 22)
      const b = h.snap()
      api.observeMvpPasteResponse(t, fixture())
      await drain(api)
      zero(h, b)
      h.probe.meta = x => x
      const reopened = h.snap()
      await h.toggle(true)
      counts(h, reopened, 1, 1)
      record('S051-C08-closed-metadata-recovery')
      h.view.value.id = 'missing'
      await drain(api)
      assert.equal(parsed(h).queryObservation, null)
      record('S051-C08-M02')
      h.view.value.id = 'target'
      await drain(api)
      h.setNow(h.now + 1800000)
      h.hook.retryDiagnostic()
      assert.equal(parsed(h).clipboard, null)
      assert.equal(parsed(h).queryObservation.targetId, 'target')
      record('S051-C08-M03-expired-observation-retained')
      api.invalidateMvpFilterSession()
      const failure = api.beginMvpPasteObservation('target', 23)
      api.settleMvpPasteObservation(failure, { ok: false, reason: 'identity_unknown' })
      await drain(api)
      assert.equal(parsed(h).queryObservation.reason, 'identity_unknown')
      record('S051-C08-M03-session-unavailable-observation-retained')
      api.invalidateMvpFilterSession()
      await drain(api)
      assert.equal(parsed(h).queryObservation, null)
      record('S051-C08-M01')
      const big = api.beginMvpPasteObservation('target', 24)
      api.observeMvpPasteResponse(big, 1n)
      await drain(api)
      assert.equal(h.hook.diagnostic.value, '')
      assert.doesNotThrow(() => api.settleMvpPasteObservation(big, { ok: true }))
      record('S051-C08-serialization-isolated')
    })
    for (const environment of [
      { DEV: true, flag: 'false' },
      { DEV: false, flag: 'true' },
      { DEV: false, flag: 'false' },
      { DEV: true, flag: true },
      { DEV: true, flag: 'true' }
    ])
      await withHarness(
        async h => {
          const enabled = environment.DEV && environment.flag === 'true'
          assert.equal(h.hook.enabled, enabled)
          const token = h.api.beginMvpPasteObservation('target', 1)
          assert.equal(token === null, !enabled)
          if (!enabled) assert.equal(h.hook.diagnostic.value, '')
          if (!environment.DEV) assert.equal(h.timers.size, 0)
          record('S051-C08-env-' + JSON.stringify(environment))
        },
        { environment }
      )
    await withHarness(async h => {
      await seed(h)
      const session = h.api.getMvpFilterSessionToken()
      await h.toggle(true)
      const oldCallback = [...h.timers.values()].find(x => !x.repeat).fn
      h.app.unmount()
      assert.equal(h.timers.size, 0)
      assert.ok(h.api.getMvpFilterClipboard())
      assert.deepEqual(h.api.getMvpFilterSessionToken(), session)
      oldCallback()
      assert.equal(h.timers.size, 0)
      const again = h.mount()
      await drain(h.api)
      again.hook.permission.value = 'allow'
      const b = h.snap()
      await again.toggle(true)
      counts(h, b, 1, 1)
      h.port.route.path = '/exit'
      assert.equal(h.api.getMvpFilterClipboard(), null)
      again.app.unmount()
      again.app.unmount()
      assert.equal(h.timers.size, 0)
      record('S051-C09', {
        same_session_clip_preserved: true,
        new_hook_epoch: true,
        route_scope_preserved: true
      })
    })
    for (const c of ['observation_read_clone', 'response_capture_clone', 'diagnostic_serialize'])
      await withHarness(h => positive(h, c))
    for (const control of [
      'disconnect-observation_read_clone',
      'disconnect-response_capture_clone',
      'disconnect-diagnostic_serialize',
      'unknown-import',
      'load',
      'anchor',
      'cleanup'
    ]) {
      const child = spawnSync(
        process.execPath,
        [fileURLToPath(import.meta.url), '--control=' + control],
        {
          encoding: 'utf8',
          cwd: path.join(root, 'core/core-frontend'),
          timeout: 120000,
          maxBuffer: 16 * 1024 * 1024
        }
      )
      assert.equal(child.status, 2, control + ':must fail closed')
      const result = JSON.parse(child.stdout.trim().split('\n').at(-1))
      assert.equal(result.execution_ok, false)
      assert.equal(result.classification, 'execution_failure')
      assert.match(
        result.error,
        control.startsWith('disconnect-')
          ? /COUNTER_POSITIVE/
          : control === 'unknown-import'
          ? /UNKNOWN_IMPORT/
          : control === 'load'
          ? /CONTROLLED_LOAD_FAILURE/
          : control === 'anchor'
          ? /INSTRUMENT_ANCHOR/
          : /HARNESS_CLEANUP_FAILURE/
      )
      record('S051-C10-' + control, {
        argv: [process.execPath, fileURLToPath(import.meta.url), '--control=' + control],
        exit: child.status,
        classification: result.classification,
        error: result.error,
        cleanup: result.cleanups
      })
    }
    await withHarness(h => positive(h, 'diagnostic_serialize'))
    record('S051-C10-recovery')
    const { loadRegistry } = await import('../s049-paste-reliability/registry.mjs')
    const { executeTrace } = await import('../s049-paste-reliability/check.mjs')
    const registry = await loadRegistry()
    const affected = registry.traces.filter(
      trace =>
        trace.case_id.startsWith('S049-NOTIFY-') ||
        trace.case_id.startsWith('S049-POSITIVE-') ||
        trace.case_id.startsWith('S049-LIFECYCLE-') ||
        ['S049-PREP-QUERY', 'S049-POST-ADOPT-ERRORS'].includes(trace.case_id)
    )
    const actual = []
    for (const trace of affected) {
      const row = await executeTrace(
        trace,
        registry.materialized_fixtures[trace.fixture_id],
        registry
      )
      actual.push(row)
      assert.equal(row.execution_verdict, 'ok', trace.id + ':' + JSON.stringify(row.error))
      assert.equal(row.behavior_verdict, 'pass', trace.id + ':' + JSON.stringify(row.violations))
    }
    report.s049_affected_results = actual
    record('S051-C11', {
      selected: actual.length,
      original_denominator: 733,
      trace_ids: actual.map(row => row.id),
      scope: '通知全族/8种positive路径/生命周期/prepare-query/发布后错误；非完整733'
    })
    const inventory = JSON.parse(
      await readFile(path.join(root, 'core/core-frontend/tests/quality/inventory-r001.json'))
    )
    const old = selectCurrentEntries(inventory, 's050-v1'),
      now = selectCurrentEntries(inventory, 's051-v1')
    assert.equal(old.length, 57)
    assert.equal(now.length, 58)
    assert.deepEqual(now.slice(0, -1), old)
    assert.throws(() => validateInventory(inventory, { version: 'unknown' }))
    record('S051-C12-selection', { old_entries: 57, new_entries: 58, old_prefix_unchanged: true })
    const original = JSON.parse(
      await readFile(path.join(frozen, 'validation-r001/independent-focused-r001.json'))
    )
    assert.equal(report.results.length, 203, 'ORIGINAL_203_RECORDS')
    assert.equal(new Set(report.results.map(row => row.id)).size, 202, 'ORIGINAL_202_DISTINCT_IDS')
    assert.deepEqual(
      report.results.map(row => row.id),
      original.results.map(row => row.id),
      'ORIGINAL_RECORD_ID_SEQUENCE'
    )
    assert.deepEqual(
      report.s049_affected_results.map(row => [row.id, row.fixture_sha256]),
      original.s049_affected_results.map(row => [row.id, row.fixture_sha256]),
      'ORIGINAL_48_TRACE_IDENTITIES'
    )
    await withHarness(h => pictureTrajectory(h), { caller: 'picture' })
    const callers = [...new Map(report.caller_bindings.map(row => [row.path, row])).values()]
    assert.equal(callers.length, 2, 'ACTUAL_TWO_CALLERS')
    const sourceCallerScan = spawnSync(
      'rg',
      ['-l', 'useChartFilterCopyMvp\\(', 'src', '--glob', '*.vue'],
      { encoding: 'utf8', cwd: path.join(root, 'core/core-frontend') }
    )
    assert.equal(sourceCallerScan.status, 0)
    assert.deepEqual(
      sourceCallerScan.stdout.trim().split('\n').sort(),
      callers.map(row => row.path.replace('core/core-frontend/', '')).sort(),
      'ACTUAL_CALLER_SCAN'
    )
    for (const control of ['picture-gate', 'picture-toggle']) {
      const child = spawnSync(
        process.execPath,
        [fileURLToPath(import.meta.url), '--control=' + control],
        {
          encoding: 'utf8',
          cwd: path.join(root, 'core/core-frontend'),
          timeout: 120000,
          maxBuffer: 16 * 1024 * 1024
        }
      )
      assert.equal(child.status, 1, 'PICTURE_NEGATIVE_EXIT')
      const result = JSON.parse(child.stdout.trim().split('\n').at(-1))
      assert.equal(result.classification, 'bounded_negative_control_assertion')
      assert.equal(result.execution_ok, true)
      assert.ok(
        result.cleanups.every(
          row => row.descriptors_restored && row.temp_removed && !row.cleanup_errors.length
        )
      )
      report.repair_controls.push({
        id: control,
        argv: [process.execPath, fileURLToPath(import.meta.url), '--control=' + control],
        exit: child.status,
        classification: result.classification,
        error: result.error,
        cleanup: result.cleanups
      })
    }
    report.repair_results.push({
      id: 'S051-TWO-CALLERS-ACTUAL-BINDINGS',
      verdict: 'pass',
      callers,
      controls: report.repair_controls.map(row => row.id)
    })
    assert.deepEqual(
      report.repair_results.map(row => row.id),
      repairSpec.cases.map(row => row.id),
      'REPAIR_FOUR_CASE_IDENTITY'
    )
  }
  report.execution_ok = true
  report.classification = 'green'
} catch (error) {
  report.error = { message: error.message, stack: error.stack }
  const expectedPictureFailure =
    (ctrl === 'picture-gate' || ctrl === 'picture-toggle') &&
    error instanceof assert.AssertionError &&
    /PICTURE_CLOSED_RESPONSE_READ|OBSERVATION_READ_COUNT/.test(error.message)
  report.classification = expectedPictureFailure
    ? 'bounded_negative_control_assertion'
    : 'execution_failure'
  report.execution_ok = expectedPictureFailure
  process.exitCode = expectedPictureFailure ? 1 : 2
}
report.source_refs = [...new Map(report.source_refs.map(x => [x.path, x])).values()]
report.anchors = [...new Map(report.anchors.map(x => [x.path + ':' + x.anchor, x])).values()]
const output = process.argv.find(x => x.startsWith('--report='))?.slice(9)
if (output) await writeFile(output, JSON.stringify(report, null, 2) + '\n')
console.log(
  JSON.stringify({
    execution_ok: report.execution_ok,
    classification: report.classification,
    passed: report.results.length,
    repair_passed: report.repair_results.length,
    repair_controls: report.repair_controls.length,
    error: report.error?.message,
    cleanups: report.cleanups.map(x => ({
      descriptors_restored: x.descriptors_restored,
      temp_removed: x.temp_removed,
      cleanup_errors: x.cleanup_errors,
      remaining_pinia_store_ids: x.remaining_pinia_store_ids,
      module_cache_removed: x.module_cache_removed,
      vue_setters_restored: x.vue_setters_restored
    })),
    results: ctrl ? report.results : undefined
  })
)
