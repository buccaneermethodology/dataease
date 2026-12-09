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

const sharedCaseVariants = {
  'S049-CAPABILITY-QUERY-ADAPTER': {
    static_picture_queries: ['static-picture'],
    threshold_picture_wire: ['threshold-picture'],
    picture_response_restored_type: ['threshold-picture'],
    rich_without_compare: ['rich-normal'],
    rich_compare_original_result_mode: ['rich-compare'],
    s2_general_page_default: ['s2-general'],
    calParams_truthy_semantics: ['calParams-falsy'],
    response_identity_before_metadata_check: ['metadata-mismatch']
  },
  'S049-CAPABILITY-DEV-PERMISSION': {
    production_or_flag_false_dispatch: ['production', 'dev-flag-false'],
    unknown_or_deny_dispatch: ['unknown', 'deny'],
    all_three_allow_dev_supported_dispatch: ['all-allow'],
    real_permission_service_added: ['production', 'dev-flag-false', 'unknown', 'deny', 'all-allow'],
    deferred_modules_wired: ['production', 'dev-flag-false', 'unknown', 'deny', 'all-allow']
  },
  'S049-NEGATIVE-CONTROLS': {
    original_4_controls: ['identity', 'unknown', 'callback', 'toolbar'],
    injected_request_store_snapshot_writes_rejected: [
      'request-contamination',
      'store-contamination',
      'snapshot-contamination'
    ],
    s048_omission_rejected: ['s048-omission'],
    s049_omission_rejected: ['s049-omission'],
    unknown_extension_schema_rejected: ['unknown-schema'],
    duplicate_path_rejected: ['duplicate-path']
  },
  'S049-REGRESSION-RESOURCE-HISTORY': {
    historical_originals_preserved: ['c2-current50'],
    normal_success_once: ['c2-current50'],
    failure_retry: ['c2-current50'],
    original_40_7_9: ['owner40', 'shape7', 'evolution9'],
    case_evolution_count: ['c2-current50'],
    sentinel_identity_in_report: ['c2-current50']
  }
}

export function recordBoundedRecoveryCheck(observations, violations, evidence) {
  observations.recovery_budget_evidence = evidence
  const { attempts, finite_limit, pending_recovery, terminal, unbounded_schedule } = evidence
  if (unbounded_schedule === true) {
    recordPredicateCheck(observations, violations, 'bounded_recovery', false, true)
    return
  }
  if (
    !Number.isInteger(attempts) ||
    attempts < 0 ||
    !Number.isInteger(finite_limit) ||
    finite_limit < 0
  )
    return
  if (attempts > finite_limit || (terminal === true && pending_recovery > 0)) {
    recordPredicateCheck(observations, violations, 'bounded_recovery', false, true)
    return
  }
  if (terminal === true && pending_recovery === 0 && unbounded_schedule === false)
    recordPredicateCheck(observations, violations, 'bounded_recovery', true, true)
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
    const u01ErrorSeparation =
      trace.case_id === 'S049-U01' &&
      predicate.predicate === 'main_and_compensation_errors_separate'
    const u01ErrorsUntriggered =
      u01ErrorSeparation &&
      trace.parameters.failure !== 'compensation-persistent' &&
      !result.observations?.owner_edit_runs?.some(run => run.callback_result?.errors?.length > 1)
    const u01AckApplication =
      trace.case_id === 'S049-U01' &&
      predicate.predicate === 'post_compensation_ack_application' &&
      !!trace.parameters.compensation_scenario
    const u01AckUntriggered =
      u01AckApplication &&
      !trace.parameters.compensation_scenario.order.includes('after-compensation')
    const sourceConstraint =
      trace.case_id === 'S049-CAPABILITY-DEV-PERMISSION' &&
      predicate.predicate === 'deferred_modules_wired'
    const u02Untriggered =
      trace.case_id === 'S049-U02' &&
      trace.parameters.outcome !== 'partial-internal-throw' &&
      [
        'vendor_partial_exception',
        'subsequent_noop_not_released',
        'final_report_unknown_retained',
        'entered_partial_vendor_reinvocation'
      ].includes(predicate.predicate)
    predicate.applicability =
      (trace.case_id === 'S049-CAPABILITY-TIMEOUT' && matrixFields.includes(predicate.predicate)) ||
      Object.hasOwn(sharedCaseVariants[trace.case_id] || {}, predicate.predicate)
        ? 'case_matrix'
        : policyFields.includes(predicate.predicate) ||
          u02Untriggered ||
          u01ErrorSeparation ||
          u01AckApplication ||
          (trace.case_id === 'S049-U02' && predicate.predicate === 'infinite_recovery_promised')
        ? 'conditional_policy'
        : 'current_sequence'
    predicate.required_in_current_sequence =
      sharedCaseVariants[trace.case_id]?.[predicate.predicate]?.includes(trace.variant_id) === true
    if (u01ErrorSeparation)
      predicate.condition_source =
        '原U01主错与补偿错分别保留；只有本序列真实产生两类Error时贡献identity分离见证'
    if (u01AckApplication)
      predicate.condition_source =
        '原U01补偿后ACK窗口；未调用补偿后ACK的序列只观察已有保存事实，不贡献该ACK调用的应用结果'
    if (sourceConstraint) {
      predicate.evidence_role = 'source_constraint'
      predicate.applicability = 'source_constraint'
      predicate.required_in_current_sequence = false
      predicate.status = 'not_observed'
      delete predicate.actual
      predicate.actual_source = null
      predicate.gap_kind = 'independent_source_review_pending'
      predicate.reason =
        '原非扩范围约束由实际source/diff/接线独立审查承担，当前Node只贡献实际装载、能力分派与请求事实'
      predicate.source_constraint_status = 'pending_independent_source_review'
      predicate.authority_refs = [
        'Dashboard/Artifacts/Stage-Plan-SP-007/source-request.md',
        'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s049/source-constraint-role-clarification-r001.md'
      ]
      predicate.review_owner = 'S049生产准入及最终独立source/diff/接线审查，S053完整包对账'
      predicate.review_checkpoints = [
        'S049生产实现准入及最终独立核对',
        '每次生产源码变更后重新绑定',
        'S053完整包对账'
      ]
      predicate.node_contribution_fields = [
        '$.observations.actual_dispatch_count',
        '$.observations.production_permission_service_calls',
        '$.observations.capability_source_versions'
      ]
      predicate.future_entry = '同一原约束的当前源码、实际diff和相关接线独立结论'
      result.violations = result.violations.filter(item => item.predicate !== predicate.predicate)
    }
    if (
      policyFields.includes(predicate.predicate) ||
      u02Untriggered ||
      u01ErrorsUntriggered ||
      u01AckUntriggered
    ) {
      predicate.status = 'not_observed'
      delete predicate.actual
      predicate.gap_kind = 'condition_not_triggered'
      predicate.reason = '本序列没有制造该跨场景政策条件，保留原expected及真实条件场景关联'
      result.violations = result.violations.filter(item => item.predicate !== predicate.predicate)
    }
    predicate.contribution =
      predicate.evidence_role === 'source_constraint'
        ? 'node_runtime_facts_only_source_review_pending'
        : predicate.status === 'not_observed'
        ? predicate.applicability === 'current_sequence'
          ? 'not_observed_in_this_sequence'
          : 'not_contributed_by_this_sequence'
        : 'observed_in_this_sequence'
  }
  result.applicable_observation_gaps = (result.predicate_results || []).filter(
    item =>
      (item.applicability === 'current_sequence' || item.required_in_current_sequence) &&
      item.status === 'not_observed'
  )
  result.observation_gaps = (result.predicate_results || []).filter(
    item => item.status === 'not_observed'
  )
  result.policy_obligations = (result.predicate_results || []).filter(
    item => item.applicability !== 'current_sequence' && item.applicability !== 'source_constraint'
  )
  const sourceConstraints = (result.predicate_results || []).filter(
    item => item.evidence_role === 'source_constraint'
  )
  if (sourceConstraints.length) result.source_constraints = sourceConstraints
  return result
}

export function collectPolicyCoverage(registry, selected, rows) {
  const provenance = new Set(rows.map(row => row.run_id + '/' + row.test_source_fingerprint))
  if (provenance.size > 1) throw Error('POLICY_CROSS_RUN_OR_SOURCE')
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
  for (const [caseId, fields] of Object.entries(sharedCaseVariants)) {
    const currentRows = rows.filter(row => row.case_id === caseId)
    if (!currentRows.length) continue
    for (const [predicate, variants] of Object.entries(fields)) {
      if (caseId === 'S049-CAPABILITY-DEV-PERMISSION' && predicate === 'deferred_modules_wired')
        continue
      const witnesses = currentRows.flatMap(row => {
        const identity = registry.traces.find(value => value.id === row.id)
        const result =
          row.predicate_results?.find(item => item.predicate === predicate) ||
          row.observations?.predicate_checks?.[predicate]
        if (!variants.includes(identity.variant_id) || !result || result.status === 'not_observed')
          return []
        return [
          {
            trace_id: row.id,
            variant_id: identity.variant_id,
            run_id: row.run_id,
            test_source_fingerprint: row.test_source_fingerprint,
            status: result.status,
            actual: result.actual,
            actual_source: result.actual_source,
            source_refs_field: '$.source_refs'
          }
        ]
      })
      const missing = variants.filter(
        variant => !witnesses.some(value => value.variant_id === variant)
      )
      coverage.push({
        kind: 'shared_case_matrix',
        case_id: caseId,
        predicate,
        required_variants: variants,
        missing_variants: missing,
        witnesses,
        status: witnesses.some(value => value.status === 'fail')
          ? 'fail'
          : missing.length
          ? 'not_observed'
          : 'pass'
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
            ['pass', 'fail'].includes(item.status) &&
            item.contribution === 'observed_in_this_sequence'
        )
      )
      .map(row => ({
        trace_id: row.id,
        run_id: row.run_id,
        test_source_fingerprint: row.test_source_fingerprint,
        predicate,
        status: row.predicate_results.find(item => item.predicate === predicate).status
      }))
    coverage.push({
      kind: 'declared_conditional_policy',
      predicate,
      status: witnesses.some(item => item.status === 'fail')
        ? 'fail'
        : witnesses.length
        ? 'pass'
        : 'not_observed',
      witnesses
    })
  }
  return {
    scope:
      selected.length === registry.traces.length
        ? 'full_frozen_runtime_contract'
        : 'selected_runtime_sequences_and_available_policy_witnesses',
    entries: coverage,
    unobserved: coverage.filter(item => item.status === 'not_observed'),
    failures: coverage.filter(item => item.status === 'fail'),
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
  const aliases = {
    ...(trace.case_id.startsWith('S049-POSITIVE-') ? { customFilter: 'canonical_filter' } : {}),
    ...(trace.case_id === 'S049-POST-ADOPT-ERRORS'
      ? { cleanup_errors: 'cleanup_errors_reported_without_sensitive_data' }
      : {}),
    ...(trace.case_id === 'S049-CAPABILITY-QUERY-ADAPTER'
      ? { calParams_truthy_semantics: 'falsy_parameter_uses_server' }
      : {}),
    ...(trace.case_id === 'S049-U02' ? { infinite_recovery_promised: 'bounded_recovery' } : {}),
    ...(trace.case_id === 'S049-REGRESSION-S048' ? { traces: 'original_184_subtrace_count' } : {}),
    ...(trace.case_id === 'S049-REGRESSION-RESOURCE-HISTORY'
      ? { failure_retry: 'failure_retry_observed' }
      : {})
  }
  const unavailable = { ...result.unavailable_predicates }
  for (const predicate of Object.keys(trace.expected)) {
    const observed =
      checks[aliases[predicate] || predicate] || Object.hasOwn(result.observations || {}, predicate)
    if (
      !observed &&
      !unavailable[predicate] &&
      (trace.case_id.startsWith('S049-OWNER-') || trace.case_id === 'S049-U01')
    )
      unavailable[predicate] = {
        kind:
          trace.case_id === 'S049-U01' &&
          result.observations?.compensation_fault_reachable === false
            ? 'production_recovery_not_reached'
            : 'composite_witness_incomplete',
        reason:
          '原复合义务' +
          predicate +
          '尚无覆盖所有owner/外部字段/保存事实条件的同次联合check，已有子观察单列',
        future_entry:
          '同身份真实恢复/事件完成后，将当前before/after、owner、保存与外部字段子观察联合求值'
      }
    if (
      Object.hasOwn(sharedCaseVariants[trace.case_id] || {}, predicate) &&
      !checks[aliases[predicate] || predicate] &&
      !Object.hasOwn(result.observations || {}, predicate) &&
      !unavailable[predicate]
    )
      unavailable[predicate] = {
        kind: sharedCaseVariants[trace.case_id][predicate].includes(trace.variant_id)
          ? 'matrix_witness_incomplete'
          : 'other_variant_in_same_case',
        reason: sharedCaseVariants[trace.case_id][predicate].includes(trace.variant_id)
          ? '本条应贡献该共享表字段，实际联合见证尚未齐备'
          : '本条steps执行自己的variant，此共享表字段由同源对应variant贡献',
        future_entry: sharedCaseVariants[trace.case_id][predicate].join(', ')
      }
    if (result.structural_gap)
      unavailable[predicate] = {
        kind: 'production_structure_absent',
        reason: '原阶段类型尚不存在，实际TypeScript诊断保留',
        future_entry: '实际PasteAdoptionOutcome类型及原合法/非法阶段编译入口'
      }
  }
  const direct = evaluatePredicates(trace.expected, result.observations || {}, unavailable)
  const predicates = Object.entries(trace.expected).map(([predicate, expected]) => {
    const checkName = checks[predicate] ? predicate : aliases[predicate]
    const check = checks[checkName]
    if (!check) return direct.predicate_results.find(item => item.predicate === predicate)
    return {
      ...check,
      predicate,
      expected,
      check_predicate: checkName,
      mapping:
        checkName === predicate
          ? '冻结谓词由该具名check的实际条件与oracle_expected求值'
          : '原expected保留描述语义，具名check的actual与oracle_expected承担该子义务比较',
      source_refs_field: '$.source_refs'
    }
  })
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

// These are observer-side correspondences to production responsibilities, never producer IDs.
export function productionCleanupRoles(slotId) {
  const [family, slot] = slotId.split('/')
  if (family === 'wrapper' && slot !== 'receiver-unregister') return ['retirement:handle']
  if (family === 'filter-renderer')
    return slot === 'late-ready-handle' ? ['retirement:handle'] : ['renderer:' + slot]
  if (family === 'wrapper' && slot === 'receiver-unregister') return ['wrapper:receiver']
  const direct = {
    'g2-timer': ['chart:g2-delay'],
    'finish-schedule': ['chart:g2-settle'],
    'render-error-reject': ['chart:g2-settle'],
    'resize-timer': ['resize:timer'],
    'resize-queue': ['resize:queue'],
    'resize-observer': [family === 's2' ? 's2:observer' : 'chart:resize-observer'],
    'intersection-observer': ['chart:intersection-observer'],
    'instance-destroy': [family === 'g2-owned' ? 'g2:sdk' : 'chart:sdk'],
    'map-schedule-500ms': ['chart:map-delay'],
    'map-render-reject': ['chart:map-cancel'],
    'ready-timeout-30000ms': ['map:ready-timeout'],
    'ready-listener-off': ['map:listener:'],
    'scene-destroy': ['map:resource:'],
    'view-destroy': ['map:resource:'],
    'dot-layer-destroy': ['map:resource:'],
    'cancel-layout-wait': ['s2:layout-settle'],
    'strict-render-reject': ['s2:strict-settle'],
    'resolve-render-chart': ['s2:render-settle'],
    'debounce-cancel': ['s2:debounce'],
    'render-timer': ['s2:render-timer'],
    'scroll-timer': ['s2:scroll-timer'],
    'facet-timer-stop': ['s2:facet-timer'],
    'facet-scroll-cancel': ['s2:scroll-frame'],
    'mouse-move-clear': ['s2:scroll-timer'],
    'layout-after-render-off': ['s2:layout-off'],
    'chart-destroy': ['s2:sdk'],
    'cancel-image-wait': ['picture:wait-settle'],
    'image-wait-timer': ['picture:wait-timer'],
    'image-load-off': ['picture:load-off'],
    'image-error-off': ['picture:error-off'],
    'inner-refresh-interval': ['picture:refresh'],
    'preparation-reject': ['rich:preparation-settle'],
    'editor-waiters': ['rich:waiter-settle'],
    'content-timer': ['rich:content-timer'],
    'stopContent-off': ['rich:content-off'],
    'field-channel-off': ['rich:field-off'],
    'editor-remove': ['rich:sdk'],
    'paragraph-timer': ['rich:timer:'],
    'setEdit-timer': ['rich:timer:'],
    'editCursor-timer': ['rich:timer:'],
    'document-cleanup-first': ['rich:editor-listener:'],
    'document-cleanup-middle': ['rich:editor-listener:'],
    'document-cleanup-last': ['rich:editor-listener:'],
    'slider-move-off': ['slider:pointermove-off'],
    'slider-up-off': ['slider:pointerup-off'],
    'slider-cancel-off': ['slider:pointercancel-off'],
    'slider-leave-off': ['slider:pointerleave-off'],
    'slider-drag-end': ['slider:drag-end'],
    'slider-afterrender-off': ['slider:after-render-off'],
    'slider-pointerdown-off': ['slider:pointerdown-off:'],
    'carousel-scroll-cancel': ['carousel:tooltip-scroll'],
    'carousel-interval': [family === 'picture' ? 'picture:carousel' : 'carousel:timer:interval'],
    'carousel-next-item': ['carousel:timer:nextItem'],
    'carousel-hover-timer': ['carousel:timer:hoverLeave'],
    'carousel-mouseenter-off': ['carousel:mouseenter-off'],
    'carousel-mouseleave-off': ['carousel:mouseleave-off'],
    'carousel-tooltip-off': ['carousel:tooltip-leave-off'],
    'carousel-visibility-off': ['carousel:visibility-off'],
    'carousel-observer': ['carousel:observer'],
    'carousel-start-dequeue': ['carousel:start-queue'],
    'carousel-instance-delete': ['carousel:cache'],
    'carousel-page-scroll-off': ['carousel:page-scroll-off'],
    'carousel-page-scroll-timer': ['carousel:page-scroll-timer'],
    'carousel-start-queue-timer': ['carousel:page-start-timer'],
    'carousel-selection-raf': ['carousel:tooltip-hide'],
    'carousel-background-node': ['carousel:tooltip-hide'],
    'tiled-afterrender-off': ['tiled:afterrender-off'],
    'tiled-observer': ['tiled:observer'],
    'tiled-svg-registry': ['tiled:svg-references'],
    'tiled-plot-style': ['tiled:plot-style:'],
    'tiled-filter-off': ['tiled:filter-off'],
    'tiled-focus-off': ['tiled:focus-off'],
    'tiled-reset-off': ['tiled:reset-off'],
    'label-scene-off': ['label:scene-destroy-off'],
    'label-raf-cancel': ['label:frame'],
    'label-observer': ['label:observer'],
    'label-move-off': ['label:move-off'],
    'label-resize-off': ['label:resize-off'],
    'label-svg-remove': ['label:svg']
  }
  if (direct[slot]) return direct[slot]
  if (slot?.startsWith('assist-')) return ['assist:' + slot.slice(7)]
  if (slot?.startsWith('pagination-')) {
    const name = slot.slice(11)
    if (name === 'before-off') return ['pagination:before-render-off']
    if (name === 'after-off') return ['pagination:after-render-off']
    if (name.startsWith('nav-restore-')) return ['pagination:navigator-restore:']
    if (name === 'nav-state-delete') return ['pagination:navigator-state:']
    return ['pagination:' + name]
  }
  return []
}

export function observeCleanupCallback(callback, collect) {
  const observed = function (...args) {
    const value = Reflect.apply(callback, this, args)
    collect(value)
    return value
  }
  if (typeof callback.cleanupReport === 'function')
    Object.defineProperty(observed, 'cleanupReport', {
      value: (...args) => Reflect.apply(callback.cleanupReport, callback, args)
    })
  return observed
}

export function cleanupReportObservations(reports, slotId, evidence = {}) {
  const publicReports = reports.filter(
    value =>
      value && typeof value === 'object' && !Array.isArray(value) && Array.isArray(value.items)
  )
  const scopeReports = evidence.scope_reports || []
  const structured = [...publicReports, ...scopeReports]
  const roles = productionCleanupRoles(slotId)
  const matches = item =>
    roles.some(role => (role.endsWith(':') ? item.id.startsWith(role) : item.id === role))
  const latestPublic = [...publicReports].reverse()
  const latestScopes = [...scopeReports].reverse()
  const publicFailed = latestPublic.find(value =>
    value.items.some(item => matches(item) && item.firstErrorCode)
  )
  const actualFailedScopes = latestScopes.filter(value =>
    value.items.some(item => matches(item) && item.firstErrorCode)
  )
  const uniqueActualScope =
    actualFailedScopes.length === 1 &&
    actualFailedScopes[0].items.filter(item => matches(item) && item.firstErrorCode).length === 1
      ? actualFailedScopes[0]
      : null
  const report =
    uniqueActualScope ||
    (publicFailed?.items.filter(item => matches(item) && item.firstErrorCode).length === 1
      ? publicFailed
      : null) ||
    publicFailed ||
    latestScopes.find(value => value.items.some(item => matches(item) && item.firstErrorCode)) ||
    latestPublic.find(value => value.items.some(matches)) ||
    latestScopes.find(value => value.items.some(matches))
  if (!report)
    return {
      actual: {},
      mapping: { slot_id: slotId, producer_roles: roles },
      unavailable: '未观察到与本次slot生产职责对应的实际CleanupReport.items'
    }
  const items = report.items
  const candidates = items.filter(matches)
  const failed = candidates.filter(item => item.firstErrorCode)
  const selected = failed.length === 1 ? failed : candidates
  const actual = {}
  const firstFault = evidence.fault_records?.[0]
  const transitionReports = (evidence.transitions || []).map(transition => transition.report)
  if (
    selected.length === 1 &&
    selected[0].firstErrorCode &&
    firstFault?.error === 'RESOURCE_BEFORE_EFFECT_SENTINEL' &&
    [...structured, ...transitionReports].some(value =>
      value.items.some(
        item =>
          item.id === selected[0].id &&
          item.attempts === 1 &&
          item.callEntered === false &&
          item.firstErrorCode
      )
    )
  )
    actual.retry_policy = 'before-effect-confirmed'
  const others = (
    scopeReports.length ? scopeReports.flatMap(report => report.items) : items
  ).filter(item => !selected.includes(item))
  if (
    selected.length === 1 &&
    others.length &&
    others.every(item => Number.isInteger(item.attempts))
  )
    actual.all_other_slots_attempted = others.every(item => item.attempts > 0)
  return {
    actual,
    mapping: {
      slot_id: slotId,
      producer_roles: roles,
      matched_ids: selected.map(item => item.id),
      candidate_ids: candidates.map(item => item.id),
      unambiguous_item: selected.length === 1,
      report_entry: scopeReports.includes(report)
        ? '真实scope只读report'
        : '真实公开dispose/cleanupReport',
      scope_identity:
        evidence.scope_records?.find(scope => scope.report === report)?.scope_identity ?? null,
      public_failed_item_alias_count:
        publicFailed?.items.filter(item => matches(item) && item.firstErrorCode).length ?? 0
    },
    report_time: scopeReports.includes(report)
      ? 'post-actions-current-scope'
      : 'returned-report-snapshot',
    public_report_history: publicReports
      .filter(value => value.items.some(matches))
      .map(value => ({
        terminal: value.terminal,
        inProgress: value.inProgress,
        items: value.items.filter(matches).map(item => ({ ...item }))
      })),
    terminal: report.terminal,
    liveness: report.liveness,
    inProgress: report.inProgress,
    selected_items: selected.map(item => ({ ...item })),
    other_scope_items: others.map(item => ({ id: item.id, attempts: item.attempts })),
    vendor_failure_witnesses: items
      .filter(
        item =>
          item.callEntered === true &&
          item.firstErrorCode &&
          ['partial_unknown', 'unconfirmed_async'].includes(item.completion)
      )
      .map(item => ({ id: item.id, completion: item.completion, terminal: report.terminal })),
    items: items.map(item => ({ ...item })),
    unavailable: Object.keys(actual).length
      ? null
      : '实际报告已读取，逐slot尝试/副作用及调度关联仍需对应运行观察'
  }
}

export function vendorCleanupObservation(reports, roles = [], evidence = {}) {
  const structured = reports.filter(
    value =>
      value && typeof value === 'object' && !Array.isArray(value) && Array.isArray(value.items)
  )
  const matches = item =>
    roles.length
      ? roles.some(role => (role.endsWith(':') ? item.id.startsWith(role) : item.id === role))
      : item.callEntered === true
  const bindings = evidence.target_bindings
  if (bindings && bindings.length !== 1)
    return {
      report_present: structured.length > 0,
      role_ids: roles,
      unavailable: '当前SDK target尚无唯一真实scope/item调用绑定',
      target_binding_count: bindings.length
    }
  const binding = bindings?.[0]
  const ownershipEdges = binding?.ownership_edges || []
  const dynamicMapSDK = /^chart:map-refresh:\d+:sdk$/.test(binding?.item_id || '')
  const componentSources = binding?.component_report_sources || []
  if (
    dynamicMapSDK &&
    (ownershipEdges.length !== 1 ||
      !Array.isArray(ownershipEdges[0].component_parent_scope_identities) ||
      ownershipEdges[0].component_parent_scope_identities.length !== 1 ||
      componentSources.length !== 1 ||
      binding.owner_reports?.length !== 1 ||
      componentSources[0].original_reader_absorbed !== true ||
      componentSources[0].owner_report_index !== 0 ||
      componentSources[0].component_parent_scope_identity !==
        ownershipEdges[0].component_parent_scope_identities[0] ||
      componentSources[0].refresh_parent_scope_identity !==
        ownershipEdges[0].parent_scope_identity ||
      componentSources[0].child_scope_identity !== binding.scope_identity)
  )
    return {
      report_present: structured.length > 0,
      role_ids: roles,
      unavailable_code: 'MAP_COMPONENT_ANCESTRY_MISSING',
      unavailable: '动态map SDK缺失唯一组件祖先链或组件原reader吸收来源'
    }
  if (
    ownershipEdges.some(
      edge =>
        edge.parent_scope_identity <= 0 ||
        edge.child_scope_identity !== binding.scope_identity ||
        edge.actual_weakmap_owner !== true ||
        edge.component_parent_scope_identities.some(identity => identity <= 0)
    )
  )
    return {
      report_present: structured.length > 0,
      role_ids: roles,
      unavailable: 'map实际父子scope或WeakMap owner与当前SDK target不一致'
    }
  const latest = [...structured].reverse()
  const scopeItem = binding?.report.items.find(item => item.id === binding.item_id)
  if (binding && (!scopeItem || (roles.length && !matches(scopeItem))))
    return {
      report_present: structured.length > 0,
      role_ids: roles,
      unavailable: '当前SDK scope/item绑定与实际职责不一致'
    }
  const owners = (binding?.owner_reports || []).filter(report => {
    const matches = report.items.filter(item => item.id === binding.item_id)
    return matches.length === 1 && canonicalSha(matches[0]) === canonicalSha(scopeItem)
  })
  if (owners.length > 1)
    return {
      report_present: true,
      role_ids: roles,
      unavailable: '当前SDK对应多个实际父scope复合报告，保留歧义'
    }
  if (dynamicMapSDK && owners.length !== 1)
    return {
      report_present: structured.length > 0,
      role_ids: roles,
      unavailable_code: 'MAP_COMPONENT_REPORT_TARGET_MISMATCH',
      unavailable: '动态map SDK组件汇总报告与当前目标scope/item不一致'
    }
  const report =
    (owners.length === 1 ? owners[0] : null) ||
    binding?.report ||
    latest.find(value => value.items.some(item => matches(item) && item.firstErrorCode)) ||
    latest.find(value => value.items.some(matches))
  if (!report)
    return {
      report_present: false,
      role_ids: roles,
      unavailable: '未观察到对应真实vendor职责项的CleanupReport'
    }
  const candidates = report.items.filter(item =>
    binding ? item.id === binding.item_id : matches(item)
  )
  const failed = candidates.filter(item => item.firstErrorCode || item.errorCode)
  const entered = candidates.filter(item => item.callEntered === true)
  const item =
    failed.length === 1
      ? failed[0]
      : entered.length === 1
      ? entered[0]
      : candidates.length === 1
      ? candidates[0]
      : null
  const others = item ? report.items.filter(value => value !== item) : []
  return {
    report_present: true,
    scope_identity: binding?.scope_identity ?? null,
    report_entry: binding
      ? owners.length === 1
        ? '真实父scope及实际子scope对象关系的复合report'
        : '真实目标scope.report()'
      : '真实公开dispose/cleanupReport',
    target_item_binding: binding
      ? {
          item_id: binding.item_id,
          scope_identity: binding.scope_identity,
          sdk_entries: binding.sdk_entries,
          injected_attempts: binding.injected_attempts
        }
      : null,
    actual_ownership_edges: ownershipEdges,
    component_report_sources: componentSources,
    target_scope_current_report: binding?.report ?? null,
    owner_report_snapshot_history: binding?.owner_report_history || [],
    terminal: report.terminal,
    inProgress: report.inProgress,
    liveness: report.liveness,
    item: item && { ...item },
    candidate_ids: candidates.map(value => value.id),
    selection_witness: binding
      ? '真实SDK target调用栈与cleanup scope/item绑定'
      : failed.length === 1
      ? '唯一实际失败职责项'
      : entered.length === 1
      ? '同作用域唯一callEntered为true的实际vendor职责项'
      : candidates.length === 1
      ? '唯一实际职责项'
      : '同职责多项保留歧义',
    other_items_attempted:
      others.length && others.every(value => Number.isInteger(value.attempts))
        ? others.every(value => value.attempts > 0)
        : undefined,
    max_attempts: Math.max(
      0,
      ...report.items.map(value => (typeof value.attempts === 'number' ? value.attempts : 0))
    ),
    items: report.items.map(value => ({ ...value })),
    unavailable: item ? null : '多个同职责资源项尚未与目标ledger唯一对上，completion保留未知'
  }
}
