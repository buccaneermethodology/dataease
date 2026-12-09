import { canonicalSha } from './registry.mjs'

export function evaluatePredicates(expected, actual, unavailable = {}) {
  const predicates = Object.entries(expected).map(([predicate, value]) => {
    const detail = unavailable[predicate]
    if (detail || !Object.hasOwn(actual, predicate))
      return {
        predicate,
        expected: value,
        status: 'not_observed',
        reason:
          typeof detail === 'string' ? detail : detail?.reason || '驱动未提供该原谓词的实际观察',
        gap_kind: detail?.kind || 'test_observer_missing',
        future_entry: detail?.future_entry,
        actual_source: null
      }
    const observed = actual[predicate]
    const maximum = [
      'max_retryable_attempts',
      'known_before_effect_retry_max',
      'compensation_per_owned_slot_max'
    ].includes(predicate)
    const passed =
      maximum && typeof value === 'number' && typeof observed === 'number'
        ? observed <= value
        : canonicalSha({ value }) === canonicalSha({ value: observed })
    return {
      predicate,
      expected: value,
      actual: observed,
      status: passed ? 'pass' : 'fail',
      comparison: maximum ? 'at_most' : 'equal',
      actual_source: '$.observations.' + predicate,
      source_refs_field: '$.source_refs'
    }
  })
  return {
    predicate_results: predicates,
    violations: predicates
      .filter(item => item.status === 'fail')
      .map(({ predicate, expected, actual }) => ({ predicate, expected, actual })),
    observation_gaps: predicates.filter(item => item.status === 'not_observed')
  }
}

export function applyPredicateApplicability(trace, result) {
  const matrixFields = [
    'g2_s2_component_ms',
    'default_renderer_ms',
    'default_request_ms',
    'map_bridge_ms',
    'map_component_ms',
    'map_renderer_ms',
    'map_ui_ms',
    'map_not_prewarmed_query_count'
  ]
  const policyFields = [
    'vendor_internal_failure_completion',
    'terminal_report_preserves_unconfirmed'
  ]
  for (const predicate of result.predicate_results || []) {
    const u02Untriggered =
      trace.case_id === 'S049-U02' &&
      (predicate.predicate === 'infinite_recovery_promised' ||
        (trace.parameters.outcome !== 'partial-internal-throw' &&
          [
            'vendor_partial_exception',
            'subsequent_noop_not_released',
            'final_report_unknown_retained',
            'entered_partial_vendor_reinvocation'
          ].includes(predicate.predicate)))
    predicate.applicability =
      trace.case_id === 'S049-CAPABILITY-TIMEOUT' && matrixFields.includes(predicate.predicate)
        ? 'case_matrix'
        : policyFields.includes(predicate.predicate) || u02Untriggered
        ? 'conditional_policy'
        : 'current_sequence'
    if (policyFields.includes(predicate.predicate) || u02Untriggered) {
      predicate.status = 'not_observed'
      delete predicate.actual
      predicate.gap_kind = 'condition_not_triggered'
      predicate.reason = '本序列没有制造该跨场景政策条件，保留原expected及真实条件场景关联'
      result.violations = result.violations.filter(item => item.predicate !== predicate.predicate)
    }
    predicate.contribution =
      predicate.status === 'not_observed' && predicate.applicability !== 'current_sequence'
        ? 'not_contributed_by_this_sequence'
        : 'observed_in_this_sequence'
  }
  result.applicable_observation_gaps = (result.predicate_results || []).filter(
    item => item.applicability === 'current_sequence' && item.status === 'not_observed'
  )
  result.observation_gaps = (result.predicate_results || []).filter(
    item => item.status === 'not_observed'
  )
  result.policy_obligations = (result.predicate_results || []).filter(
    item => item.applicability !== 'current_sequence'
  )
  return result
}

export function collectPolicyCoverage(registry, selected, rows) {
  const coverage = []
  const timeout = rows.filter(row => row.case_id === 'S049-CAPABILITY-TIMEOUT')
  if (timeout.length) {
    const trace = registry.traces.find(value => value.case_id === 'S049-CAPABILITY-TIMEOUT')
    for (const [predicate, expected] of Object.entries(trace.expected)) {
      if (predicate === 'late_publish') continue
      const witnesses = timeout
        .filter(row => {
          const identity = registry.traces.find(value => value.id === row.id)
          const check = row.observations?.predicate_checks?.[predicate]
          const boundary = row.observations?.controlled_clock
          return (
            check?.status === 'pass' &&
            (predicate === 'map_not_prewarmed_query_count' ||
              (identity.parameters.deadline_ms === expected &&
                boundary?.before_deadline.fired === false &&
                boundary?.at_deadline.fired === true &&
                row.observations.predicate_checks?.deadline_minus_one_pending?.status === 'pass' &&
                row.observations.predicate_checks?.deadline_settlement_observed?.status ===
                  'pass' &&
                row.observations.predicate_checks?.late_publish?.status === 'pass'))
          )
        })
        .map(row => ({
          trace_id: row.id,
          run_id: row.run_id,
          test_source_fingerprint: row.test_source_fingerprint,
          predicate,
          actual: row.observations[predicate],
          source: '$.observations.controlled_clock及predicate_checks'
        }))
      coverage.push({
        kind: 'timeout_matrix',
        predicate,
        expected,
        status: witnesses.length ? 'pass' : 'not_observed',
        witnesses
      })
    }
  }
  const policyNeeded = rows.some(row =>
    row.policy_obligations?.some(item => item.applicability === 'conditional_policy')
  )
  if (policyNeeded) {
    const adapters = registry.adapter_evidence.map(value => value.id)
    for (const adapter of adapters) {
      const witnesses = rows
        .filter(row => {
          const trace = registry.traces.find(value => value.id === row.id)
          return (
            trace.case_id === 'S049-U02' &&
            trace.parameters.adapter === adapter &&
            trace.parameters.outcome === 'partial-internal-throw'
          )
        })
        .map(row => ({
          trace_id: row.id,
          run_id: row.run_id,
          test_source_fingerprint: row.test_source_fingerprint,
          real_vendor_body_entries: row.observations?.api_body_entries,
          real_error_count: row.observations?.error_count,
          production_report_present: row.observations?.terminal_report_present,
          report_completion: row.observations?.vendor_partial_exception,
          report_retains_unknown: row.observations?.final_report_unknown_retained,
          source: '$.observations与该行绑定vendor方法source_refs'
        }))
      const confirmed = witnesses.some(
        value =>
          value.real_vendor_body_entries > 0 &&
          value.real_error_count > 0 &&
          value.production_report_present === true &&
          value.report_completion === 'partial_unknown' &&
          value.report_retains_unknown === true
      )
      coverage.push({
        kind: 'vendor_internal_failure_policy',
        adapter,
        predicates: ['vendor_internal_failure_completion', 'terminal_report_preserves_unconfirmed'],
        status: confirmed ? 'pass' : 'not_observed',
        witnesses,
        reason: confirmed ? undefined : '真实内部失败及其生产终结报告/未知保留尚未同时观察'
      })
    }
  }
  const remainingPolicyNames = [
    ...new Set(
      rows.flatMap(row =>
        (row.policy_obligations || [])
          .filter(
            item =>
              item.applicability === 'conditional_policy' &&
              ![
                'vendor_internal_failure_completion',
                'terminal_report_preserves_unconfirmed'
              ].includes(item.predicate)
          )
          .map(item => item.predicate)
      )
    )
  ]
  for (const predicate of remainingPolicyNames) {
    const witnesses = rows
      .filter(row =>
        row.predicate_results?.some(
          item =>
            item.predicate === predicate &&
            item.status === 'pass' &&
            item.contribution === 'observed_in_this_sequence'
        )
      )
      .map(row => ({
        trace_id: row.id,
        run_id: row.run_id,
        test_source_fingerprint: row.test_source_fingerprint,
        predicate
      }))
    coverage.push({
      kind: 'declared_conditional_policy',
      predicate,
      status: witnesses.length ? 'pass' : 'not_observed',
      witnesses
    })
  }
  return {
    scope:
      selected.length === registry.traces.length
        ? 'full_frozen_contract'
        : 'selected_sequences_and_available_policy_witnesses',
    entries: coverage,
    unobserved: coverage.filter(item => item.status === 'not_observed'),
    cross_trace_actuals_copied_into_local_rows: false
  }
}

export function recordPredicateCheck(observations, violations, predicate, actual, expected) {
  observations[predicate] = actual
  observations.predicate_checks ??= {}
  const status =
    canonicalSha({ value: actual }) === canonicalSha({ value: expected }) ? 'pass' : 'fail'
  observations.predicate_checks[predicate] = {
    predicate,
    actual,
    oracle_expected: expected,
    status,
    actual_source: '$.observations.' + predicate
  }
  if (status === 'fail') violations.push({ predicate, expected, actual })
}

export function completeRecordedPredicates(trace, result) {
  if (result.predicate_results) return result
  const checks = result.observations?.predicate_checks || {}
  const direct = evaluatePredicates(
    trace.expected,
    result.observations || {},
    result.unavailable_predicates
  )
  const predicates = Object.entries(trace.expected).map(([predicate, expected]) =>
    checks[predicate]
      ? {
          ...checks[predicate],
          expected,
          mapping: '冻结谓词由该具名check的实际条件与oracle_expected求值'
        }
      : direct.predicate_results.find(item => item.predicate === predicate)
  )
  const violations = [...(result.violations || [])]
  for (const { predicate, expected, actual, status } of predicates)
    if (status === 'fail' && !violations.some(item => item.predicate === predicate))
      violations.push({ predicate, expected, actual })
  return {
    ...result,
    violations,
    predicate_results: predicates,
    observation_gaps: predicates.filter(item => item.status === 'not_observed')
  }
}

export function observedFingerprint(trace, violations) {
  if (!violations.length) return null
  const witnesses = violations.map(({ predicate, expected, actual }) => ({
    predicate,
    expected,
    actual
  }))
  return {
    value: 'observed-violations-sha256:' + canonicalSha(witnesses),
    observed_predicates: witnesses.map(item => item.predicate),
    expected_contract_label: trace.failure_fingerprint,
    mapping: '实际具名违例集合对应当前trace的冻结合同，语义标签与观察摘要分列',
    expected_label_match: 'not_comparable'
  }
}

export function createResourceLedger() {
  const records = []
  let sequence = 0
  return {
    register(resource, kind, details, active) {
      const record = {
        identity: records.length + 1,
        resource,
        kind,
        details,
        active,
        release_attempts: 0
      }
      records.push(record)
      return record
    },
    attempt(resource, kind) {
      for (const record of records)
        if (record.resource === resource && (!kind || record.kind === kind)) {
          record.release_attempts++
          record.last_release_sequence = ++sequence
        }
    },
    mark() {
      return ++sequence
    },
    capture() {
      return records.map(record => ({
        identity: record.identity,
        kind: record.kind,
        details: record.details,
        active: record.active(),
        release_attempts: record.release_attempts,
        last_release_sequence: record.last_release_sequence || 0
      }))
    },
    audit(before, excludedResource) {
      const selected = before.filter(item => {
        const record = records.find(value => value.identity === item.identity)
        return item.active && record.resource !== excludedResource
      })
      const after = this.capture()
      const items = selected.map(item => ({
        ...item,
        after: after.find(value => value.identity === item.identity)
      }))
      return {
        items,
        registered_count: items.length,
        missing_attempts: items
          .filter(item => item.after.release_attempts === item.release_attempts)
          .map(item => item.identity),
        inactive_without_release_entry: items
          .filter(
            item => !item.after.active && item.after.release_attempts === item.release_attempts
          )
          .map(item => item.identity),
        active_without_release_entry: items
          .filter(
            item => item.after.active && item.after.release_attempts === item.release_attempts
          )
          .map(item => item.identity),
        scope: '本次真实SDK/DOM/timer/observer登记身份，生产cleanup item注册表另行核对'
      }
    }
  }
}

export function cleanupReportObservations(reports, slotId) {
  const report = reports.filter(value => value && typeof value === 'object').at(-1)
  if (!report) return { actual: {}, unavailable: '真实dispose尚未返回CleanupReport' }
  const entries = report.items || report.slots
  const items = entries instanceof Map ? [...entries.values()] : entries
  if (!Array.isArray(items) || !items.length)
    return {
      actual: {},
      unavailable: '实际报告尚无可逐身份核对的资源项',
      report_phase: report.phase || report.status
    }
  const identity = value => value.id || value.slot || value.slotId
  const item = items.find(value => identity(value) === slotId)
  const actual = {}
  const terminal =
    report.phase === 'terminal' || report.status === 'terminal' || report.terminal === true
  const attemptRecords = Array.isArray(item?.attempts) ? item.attempts : []
  if (attemptRecords.length && attemptRecords[0].callEntered === false && attemptRecords[0].error)
    actual.retry_policy = 'before-effect-confirmed'
  const otherItems = items.filter(value => identity(value) !== slotId)
  if (
    otherItems.length &&
    otherItems.every(value => Array.isArray(value.attempts) || Number.isInteger(value.attempts))
  )
    actual.all_other_slots_attempted = otherItems.every(value =>
      Array.isArray(value.attempts) ? value.attempts.length > 0 : value.attempts > 0
    )
  return {
    actual,
    report_phase: report.phase || report.status,
    terminal,
    vendor_failure_witnesses: items
      .filter(value => value.firstError?.callEntered === true)
      .map(value => ({ id: identity(value), completion: value.completion, terminal })),
    items: items.map(value => ({
      id: identity(value),
      completion: value.completion,
      callEntered: value.callEntered,
      attempts: Array.isArray(value.attempts) ? value.attempts.length : value.attempts,
      first_error_present: !!(value.firstError || value.error)
    })),
    unavailable: '当前实际CleanupReport资源项未提供该谓词所需事实'
  }
}
