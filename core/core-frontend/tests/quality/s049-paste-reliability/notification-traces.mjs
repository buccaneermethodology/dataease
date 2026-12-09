import { recordPredicateCheck } from './observation-evidence.mjs'
import assert from 'node:assert/strict'
import { createStoreHarness, drain } from './harness.mjs'

const equal = (left, right) => {
  try {
    assert.deepEqual(left, right)
    return true
  } catch {
    return false
  }
}
export async function runNotificationTrace(trace, fixture) {
  const harness = await createStoreHarness(fixture)
  const { api, user, dv, port } = harness
  const observations = {},
    violations = [],
    stops = [],
    reports = []
  const injection = { planned: trace.parameters, hit_count: 0, sites: [] }
  const warn = console.warn,
    error = console.error
  const check = (predicate, actual, expected) => {
    observations[predicate] = actual
    if (!equal(actual, expected)) violations.push({ predicate, expected, actual })
  }
  let primary, result
  console.warn = (...values) => reports.push(values.map(value => String(value)))
  console.error = (...values) => reports.push(values.map(value => String(value)))
  try {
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
      'CLIPBOARD_FIXTURE'
    )
    const calls = []
    const fail = label => {
      calls.push(label)
      injection.hit_count++
      injection.sites.push(label)
      throw Error('CONTROLLED_SUBSCRIBER_FAILURE')
    }
    let escaped = false
    const invoke = action => {
      try {
        return action()
      } catch (caught) {
        escaped = true
        observations.caller_error = caught.message
      }
    }
    const receiver =
      trace.case_id.includes('RECEIVER') || trace.parameters.channel?.startsWith('receiver-')
    const channel =
      trace.parameters.channel ||
      (trace.case_id.includes('OBSERVATION')
        ? 'clipboard-observation'
        : trace.case_id.includes('UNREGISTER')
        ? 'receiver-unregister'
        : receiver
        ? 'receiver-register'
        : 'clipboard-business')
    const subscribe = channel.startsWith('receiver-')
      ? api.subscribeMvpPasteReceivers
      : api.subscribeMvpFilterClipboard
    let targetSequence = 0,
      unregister
    let nextUnregister
    if (channel === 'receiver-unregister') {
      unregister = api.registerMvpPasteReceiver('receiver-0', () => {
        return undefined
      })
      if (trace.case_id === 'S049-NOTIFY-SNAPSHOT')
        nextUnregister = api.registerMvpPasteReceiver('receiver-1', () => undefined)
      stops.push(unregister)
      if (nextUnregister) stops.push(nextUnregister)
    }
    const emit = () => {
      if (channel === 'clipboard-observation' || channel === 'observation')
        return api.beginMvpPasteObservation(fixture.target_id, ++targetSequence)
      if (channel === 'receiver-register' || channel === 'register') {
        const stop = api.registerMvpPasteReceiver('receiver-' + ++targetSequence, () => {
          return undefined
        })
        if (stop) stops.push(stop)
        return stop
      }
      if (channel === 'receiver-unregister' || channel === 'unregister') return unregister?.()
      if (channel === 'sync')
        return api.syncMvpFilterSession('next-resource', true, ['synthetic-next'])
      return api.invalidateMvpFilterSession()
    }
    if (trace.case_id === 'S049-RECEIVER-HANDLE') {
      const stopOther = api.registerMvpPasteReceiver('other-target', () => {
        return undefined
      })
      stops.push(stopOther)
      const stop = api.registerMvpPasteReceiver(fixture.target_id, () => {
        return undefined
      })
      check(
        'register_returns_handle',
        typeof stop === 'function',
        trace.expected.register_returns_handle
      )
      check(
        'after_register_has_receiver',
        api.hasMvpPasteReceiver(fixture.target_id),
        trace.expected.after_register_has_receiver
      )
      assert.equal(typeof stop, 'function', 'MISSING_RECEIVER_HANDLE')
      stop()
      stop()
      check(
        'after_unregister_has_receiver',
        api.hasMvpPasteReceiver(fixture.target_id),
        trace.expected.after_unregister_has_receiver
      )
      check(
        'other_targets_unchanged',
        api.hasMvpPasteReceiver('other-target'),
        trace.expected.other_targets_unchanged
      )
      const next = api.registerMvpPasteReceiver(fixture.target_id, () => {
        return undefined
      })
      stops.push(next)
      check(
        'register_new_succeeds',
        typeof next === 'function',
        trace.expected.register_new_succeeds
      )
      check(
        'unregister_is_idempotent',
        api.hasMvpPasteReceiver(fixture.target_id),
        trace.expected.unregister_is_idempotent
      )
    } else if (trace.case_id === 'S049-NOTIFY-SNAPSHOT') {
      let round = 1,
        appended = false,
        middleStop
      stops.push(
        subscribe(() => {
          calls.push([round, 'first'])
          middleStop()
          if (!appended) {
            appended = true
            stops.push(subscribe(() => calls.push([round, 'new'])))
          }
          if (trace.parameters.first_throws) fail('fault-first')
        })
      )
      middleStop = subscribe(() => calls.push([round, 'middle']))
      stops.push(
        middleStop,
        subscribe(() => calls.push([round, 'last']))
      )
      invoke(emit)
      round = 2
      if (nextUnregister) unregister = nextUnregister
      invoke(emit)
      const roundOne = calls
        .filter(value => Array.isArray(value) && value[0] === 1)
        .map(value => value[1])
      check('first_round', roundOne, trace.expected.first_round)
      check(
        'new_listener_first_called_round',
        calls.find(value => Array.isArray(value) && value[1] === 'new')?.[0] ?? null,
        trace.expected.new_listener_first_called_round
      )
      check('unbounded_iteration', calls.length > 20, trace.expected.unbounded_iteration)
    } else if (trace.case_id === 'S049-NOTIFY-REPORTER') {
      if (channel === 'unregister')
        unregister = api.registerMvpPasteReceiver('reporter-target', () => {
          return undefined
        })
      const sub = ['register', 'unregister'].includes(channel)
        ? api.subscribeMvpPasteReceivers
        : api.subscribeMvpFilterClipboard
      let reportCalls = 0
      console.warn = console.error = () => {
        reportCalls++
        throw Error('CONTROLLED_REPORTER_FAILURE')
      }
      stops.push(
        sub(() => fail('first')),
        sub(() => calls.push('last'))
      )
      invoke(emit)
      check('caller_escape', escaped, trace.expected.caller_escape)
      check('recursive_report', reportCalls > 1, trace.expected.recursive_report)
      check('other_listeners_called', calls.includes('last'), trace.expected.other_listeners_called)
      observations.reporter_calls = reportCalls
    } else if (trace.case_id === 'S049-IDENTITY-CLEAR') {
      const before = api.getMvpFilterSessionToken()
      const activation = api.readCanvasSaveActivation()
      api.beginMvpPasteObservation(fixture.target_id, 1)
      stops.push(
        api.subscribeMvpFilterClipboard(() => fail('first')),
        api.subscribeMvpFilterClipboard(() => calls.push('last'))
      )
      port.deletedKeys.length = 0
      invoke(() => user.clear())
      check('clipboard', api.getMvpFilterClipboard(), trace.expected.clipboard)
      check(
        'observation',
        api.getMvpPasteObservation(fixture.target_id),
        trace.expected.observation
      )
      check(
        'identity_epoch_incremented',
        api.getMvpFilterSessionToken().identityEpoch > before.identityEpoch,
        trace.expected.identity_epoch_incremented
      )
      check(
        'canvas_save_activation_invalidated',
        api.readCanvasSaveActivation().generation > activation.generation,
        trace.expected.canvas_save_activation_invalidated
      )
      check('binding_clear_count', port.bindingClears, trace.expected.binding_clear_count)
      check(
        'resource_image_clear_count',
        port.imageClears,
        trace.expected.resource_image_clear_count
      )
      check(
        'deleted_user_keys',
        port.deletedKeys.map(key => key.replace('user.', '')),
        trace.expected.deleted_user_keys
      )
      check('caller_escape', escaped, trace.expected.caller_escape)
    } else if (trace.case_id === 'S049-IDENTITY-SWITCH') {
      dv.dvInfo.id = 'resource'
      dv.setEditMode('edit')
      const renderer = api.createRenderer({
        createElement: type => ({ type }),
        insert() {
          return undefined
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
      const app = renderer.createApp({
        setup() {
          api.useChartFilterCopyMvp(
            api.ref({
              id: fixture.target_id,
              tableId: fixture.dataset_id,
              type: 'bar',
              render: 'antv',
              customFilter: fixture.old_filter
            })
          )
          return () => api.h('div')
        }
      })
      harness.scope.mount(app, {})
      api.copyMvpChartFilter(
        {
          tableId: fixture.dataset_id,
          fields: fixture.fields,
          fieldsReady: true,
          tree: fixture.copied_filter
        },
        true,
        'allow'
      )
      const beforeRevision = api.getMvpFilterClipboard()?.revision
      assert.ok(beforeRevision, 'IDENTITY_CLIPBOARD_SETUP')
      stops.push(
        api.subscribeMvpFilterClipboard(() => fail('first')),
        api.subscribeMvpFilterClipboard(() => calls.push('last'))
      )
      const change = {
        uid: () => user.setUid('user-b'),
        oid: () => user.setOid('org-b'),
        token: () => user.setToken('synthetic-session-b'),
        time: () => user.setTime(2),
        proxy: () => user.setProxyInfo({ proxy: true, proxyOid: 'org-b', proxySecret: null }),
        resource: () => {
          dv.dvInfo.id = 'resource-b'
        },
        'edit-mode': () => dv.setEditMode('preview'),
        route: () => {
          port.route.path = '/another'
        }
      }[trace.variant_id]
      invoke(change)
      check(
        'old_clipboard_reusable',
        api.getMvpFilterClipboard()?.revision === beforeRevision,
        trace.expected.old_clipboard_reusable
      )
      check('later_listeners_called', calls.includes('last'), trace.expected.later_listeners_called)
      check(
        'new_session_established_when_valid',
        ['edit-mode', 'route'].includes(trace.variant_id) ||
          invoke(() => api.syncMvpFilterSession('resource-b', true, ['synthetic-only-b'])) === true,
        trace.expected.new_session_established_when_valid
      )
      check(
        'credential_output',
        reports.some(values => /synthetic-session|synthetic-only/.test(JSON.stringify(values))),
        trace.expected.credential_output
      )
      invoke(() => {
        port.route.path = '/closed'
      })
    } else {
      for (const label of ['first', 'middle', 'last'])
        stops.push(
          subscribe(() => {
            if (label === trace.parameters.fault_listener) fail(label)
            else calls.push(label)
          })
        )
      invoke(emit)
      assert.equal(injection.hit_count, 1, 'NOTIFICATION_INJECTION_MISSED')
      check(
        'all_snapshot_listeners_called_once',
        equal(calls, ['first', 'middle', 'last']),
        trace.expected.all_snapshot_listeners_called_once
      )
      check('caller_escape', escaped, trace.expected.caller_escape)
      check(
        'safe_error_report',
        reports.length > 0 &&
          reports.every(values => !values.some(value => value.includes('synthetic-'))),
        trace.expected.safe_error_report
      )
      check(
        'credentials_or_clipboard_in_report',
        reports.some(values => /北京|synthetic-session/.test(JSON.stringify(values))),
        trace.expected.credentials_or_clipboard_in_report
      )
    }
    observations.listener_calls = calls
    observations.safe_reports = reports.map(values =>
      values.map(value => value.replace(/synthetic-[\w-]+/g, '[redacted]'))
    )
    await drain(api)
    result = { observations, violations, injection, source_refs: harness.source_refs }
  } catch (error) {
    primary = error
  } finally {
    for (const stop of stops.reverse()) {
      try {
        stop?.()
      } catch {}
    }
    try {
      port.route.path = '/closed'
    } catch {}
    port.emitter.all.clear()
    console.warn = warn
    console.error = error
    try {
      await harness.cleanup(primary)
    } catch (caught) {
      primary = caught
    }
  }
  if (primary) throw primary
  result.cleanup = harness.scope.report
  return result
}
