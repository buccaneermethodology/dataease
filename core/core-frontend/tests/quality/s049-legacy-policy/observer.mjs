import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { randomUUID, createHash } from 'node:crypto'
import ts from 'typescript'
import { build } from 'esbuild'

const projection = JSON.parse(
  await readFile(new URL('./current-oracles.json', import.meta.url), 'utf8')
)
assert.equal(
  projection.source_sha256,
  'd4faab5574a383bbf6ada9ada19396466a64d21fda61c0f782e5be2491c77721'
)
const sourceBytes = await readFile(
  new URL(
    '../../../../../Dashboard/Artifacts/Stage-Plan-SP-007/execution/s049/legacy-policy-candidate-r003.json',
    import.meta.url
  )
)
assert.equal(
  createHash('sha256').update(sourceBytes).digest('hex'),
  projection.source_sha256,
  'FROZEN_POLICY_SOURCE_DRIFT'
)
const sourcePolicy = JSON.parse(sourceBytes)
assert.deepEqual(
  projection.entries,
  sourcePolicy.entries.map(({ id, new_oracle_identity, proposed_current }) => ({
    id,
    new_oracle_identity,
    proposed_current
  })),
  'exact reviewed oracle projection'
)
assert.deepEqual(projection.observer_contract, sourcePolicy.observer_contract)
assert.deepEqual(projection.required_negative_controls, sourcePolicy.required_negative_controls)
const policies = new Map(projection.entries.map(entry => [entry.id, entry.proposed_current]))
const originalCases = new Map(
  sourcePolicy.entries.map(entry => [entry.id, entry.original_oracle || entry.original_fixture])
)
const sha = bytes => createHash('sha256').update(bytes).digest('hex')
const labelError = (state, error) =>
  error == null ? null : state.errorId(error) || `UNKNOWN:${error?.name}:${error?.message}`

function transform(source, filename) {
  const ast = ts.createSourceFile(filename, source, ts.ScriptTarget.Latest, true)
  const edits = []
  const wrap = (node, prefix, suffix) =>
    edits.push({ start: node.getStart(ast), end: node.end, prefix, suffix })
  const insert = (at, text) => edits.push({ start: at, end: at, prefix: text, suffix: '' })
  const cleanup = filename.endsWith('mvp-filter-paste-cleanup.ts')
  const visit = node => {
    if (cleanup) {
      if (
        ts.isVariableStatement(node) &&
        node.declarationList.declarations.some(
          declaration => declaration.name.getText(ast) === 'queued'
        )
      )
        insert(node.end, '\nconst __reader=()=>({closed,running,queued,items});\n')
      if (
        ts.isReturnStatement(node) &&
        node.expression &&
        ts.isObjectLiteralExpression(node.expression) &&
        node.expression.properties.some(property => property.name?.getText(ast) === 'add')
      )
        wrap(node.expression, '__legacyObserve.scope(__reader,', ')')
      if (ts.isCallExpression(node) && node.expression.getText(ast) === 'items.push')
        wrap(node, '__legacyObserve.register(__reader,()=>(', '))')
      if (ts.isCallExpression(node) && node.expression.getText(ast) === 'item.release') {
        wrap(node, '__legacyObserve.invoke(__reader,item,()=>(', '))')
        assert.equal(node.arguments.length, 1)
        wrap(node.arguments[0], '__legacyObserve.argument(__reader,item,', ')')
      }
      if (ts.isCatchClause(node) && node.block.getText(ast).includes('item.failed'))
        insert(node.block.getStart(ast) + 1, '__legacyObserve.caught(__reader,item,error);')
      if (ts.isCallExpression(node) && node.expression.getText(ast) === 'queueMicrotask') {
        const callback = node.arguments[0]
        assert.ok(ts.isArrowFunction(callback) && ts.isBlock(callback.body))
        wrap(callback.body, '{return __legacyObserve.queued(()=>', ')}')
      }
    } else {
      if (
        ts.isVariableDeclaration(node) &&
        ['replaceCleanup', 'removeCleanup', 'dispose'].includes(node.name.getText(ast)) &&
        ts.isArrowFunction(node.initializer)
      ) {
        const action = { replaceCleanup: 'replace', removeCleanup: 'remove', dispose: 'dispose' }[
          node.name.getText(ast)
        ]
        const key = action === 'dispose' ? 'undefined' : 'key'
        const callback = action === 'replace' ? 'cleanup' : 'undefined'
        wrap(
          node.initializer.body,
          `{return __legacyObserve.api(${JSON.stringify(
            action
          )},${key},${callback},()=>closed,()=>`,
          ')}'
        )
      }
      if (
        ts.isVariableStatement(node) &&
        node.declarationList.declarations.some(
          declaration => declaration.name.getText(ast) === 'ownedInstance'
        )
      )
        insert(node.end, '\n__legacyObserve.instance(ownedInstance);\n')
      if (ts.isCallExpression(node) && node.expression.getText(ast) === 'options.setup')
        insert(node.getStart(ast), '__legacyObserve.outer(scope);')
      if (ts.isCallExpression(node) && node.expression.getText(ast) === 'options.onCleanupErrors') {
        wrap(node, '__legacyObserve.notify(errors,()=>(', '))')
        assert.equal(node.arguments.length, 1)
        wrap(node.arguments[0], '__legacyObserve.notificationArgument(', ')')
      }
    }
    ts.forEachChild(node, visit)
  }
  visit(ast)
  const apply = (start, end, pending) => {
    let text = '',
      cursor = start
    while (pending.length) {
      const next = pending.shift(),
        children = []
      while (pending.length && pending[0].start < next.end) children.push(pending.shift())
      assert.ok(next.start >= cursor && next.end <= end, 'OBSERVER_EDIT_OVERLAP')
      text +=
        source.slice(cursor, next.start) +
        next.prefix +
        apply(next.start, next.end, children) +
        next.suffix
      cursor = next.end
    }
    return text + source.slice(cursor, end)
  }
  return apply(
    0,
    source.length,
    edits.sort((a, b) => a.start - b.start || b.end - a.end)
  )
}

class LegacyObserver {
  begin(id, original) {
    if (original && originalCases.has(id))
      assert.deepEqual(original, originalCases.get(id), 'original frozen fixture/actions')
    this.state = {
      id,
      phase: id.startsWith('G2OWN') ? 'attempt_release_initial' : 'initial_open',
      readyObserved: false,
      errorId: () => null,
      callbacks: new WeakMap(),
      families: new Map(),
      scopes: [],
      registrations: [],
      apiStack: [],
      active: null,
      events: [],
      phaseLedger: [],
      notifications: [],
      notificationStack: [],
      apiReturns: [],
      apiLabel: null,
      nestedDepth: 0,
      channels: {},
      instance: null,
      outer: null
    }
    return this
  }
  policy(id = this.state?.id) {
    return policies.get(id)
  }
  setErrors(errorId) {
    this.state.errorId = errorId
  }
  phase(value) {
    this.state.phase = value
  }
  ready() {
    this.state.readyObserved = true
  }
  label(callback, family) {
    this.state.callbacks.set(callback, family)
    return callback
  }
  withLabel(label, run) {
    const previous = this.state.apiLabel
    this.state.apiLabel = label
    try {
      return run()
    } finally {
      this.state.apiLabel = previous
    }
  }
  nested(run) {
    this.state.nestedDepth++
    try {
      return run()
    } finally {
      this.state.nestedDepth--
    }
  }
  channel(name, value) {
    this.state.channels[name] = value
  }
  scope(reader, scope) {
    this.state.scopes.push({ reader, scope })
    return scope
  }
  instance(instance) {
    this.state.instance = instance
  }
  outer(scope) {
    this.state.outer = scope
  }
  api(action, key, callback, closed, run) {
    const state = this.state
    const family = callback && (state.callbacks.get(callback) || callback.name || 'UNLABELLED')
    const serial = family ? (state.families.get(family) || 0) + 1 : null
    if (family) state.families.set(family, serial)
    const registration = callback
      ? {
          id: `${family}-${serial}`,
          family,
          parent: state.active
            ? { registration: state.active.registration.id, attempt: state.active.item.attempts }
            : state.apiLabel
            ? { api: state.apiLabel }
            : null,
          callback,
          scope: null,
          item: null,
          attempts: []
        }
      : null
    if (registration) state.registrations.push(registration)
    const frame = {
      action,
      key,
      callback,
      registration,
      outerClosed: closed(),
      label: state.apiLabel,
      nested: state.nestedDepth > 0,
      phase: state.phase
    }
    state.apiStack.push(frame)
    try {
      const returned = run()
      state.apiReturns.push({ frame, returned })
      return returned
    } finally {
      assert.equal(state.apiStack.pop(), frame)
    }
  }
  register(reader, run) {
    const returned = run(),
      state = this.state,
      item = reader().items.at(-1)
    const frame = [...state.apiStack].reverse().find(frame => frame.callback === item.release)
    const registration =
      item.id === 'g2:sdk'
        ? { id: 'SDK', family: 'SDK', parent: null, callback: item.release, attempts: [] }
        : frame?.registration
    assert.ok(registration, 'ACTUAL_REGISTRATION_WITHOUT_API_ARGUMENT')
    assert.equal(registration.callback, item.release, 'ORIGINAL_CALLBACK_REFERENCE_CHANGED')
    registration.reader = reader
    registration.scope = state.scopes.find(scope => scope.reader === reader)?.scope
    registration.item = item
    if (registration.id === 'SDK') state.registrations.push(registration)
    return returned
  }
  argument(_reader, item, argument) {
    const attempt = this.state.active
    assert.equal(attempt.item, item)
    attempt.arguments = [argument]
    return argument
  }
  invoke(reader, item, run) {
    const state = this.state
    const registration = state.registrations.find(
      registration => registration.item === item && registration.reader === reader
    )
    assert.ok(registration, 'ACTUAL_ITEM_WITHOUT_REGISTRATION')
    const previous = state.active
    const attempt = {
      registration,
      item,
      attempt: item.attempts,
      callback: item.release,
      receiver: item,
      phase: state.phase,
      outerClosed: state.outer?.closed ?? false,
      returned: false,
      thrown: null,
      caught: null,
      arguments: null
    }
    registration.attempts.push(attempt)
    state.active = attempt
    state.events.push({
      registration: registration.id,
      attempt: item.attempts,
      family: registration.family,
      kind: 'callback'
    })
    state.phaseLedger.push({
      registration: registration.id,
      attempt: item.attempts,
      phase: state.phase
    })
    try {
      const value = run()
      attempt.returned = true
      attempt.value = value
      return value
    } catch (error) {
      attempt.thrown = error
      throw error
    } finally {
      state.active = previous
    }
  }
  caught(reader, item, error) {
    const registration = this.state.registrations.find(
      registration => registration.item === item && registration.reader === reader
    )
    registration.attempts.at(-1).caught = error
  }
  notify(_errors, run) {
    const state = this.state,
      batch = { called: false, reporterThrown: null }
    state.notificationStack.push(batch)
    try {
      return run()
    } catch (error) {
      batch.reporterThrown = error
      throw error
    } finally {
      assert.equal(state.notificationStack.pop(), batch)
    }
  }
  notificationArgument(errors) {
    const state = this.state,
      batch = state.notificationStack.at(-1),
      helper = state.id.startsWith('G2OWN')
    assert.ok(batch && !batch.called)
    Object.assign(batch, {
      called: true,
      id: `B${state.notifications.length}`,
      phase: helper ? 'original_release_return' : state.phase,
      errors: [...errors]
    })
    state.notifications.push(batch)
    state.events.push({ kind: 'notification', id: batch.id, errors: batch.errors })
    state.phaseLedger.push({
      notification: batch.id,
      phase: helper
        ? state.phase === 'replace_open'
          ? 'replace_report_open'
          : 'release_error_report'
        : state.phase
    })
    return errors
  }
  queued(run) {
    const state = this.state,
      previous = state.phase
    state.phase = state.id.startsWith('G2OWN')
      ? state.readyObserved
        ? 'microtask_final'
        : 'queued_final_before_result_observation'
      : state.phase === 'initial_setup' && !state.readyObserved
      ? 'open/attempt_await_before_ready'
      : 'microtask_final'
    try {
      return run()
    } finally {
      state.phase = previous
    }
  }
  projection(helper) {
    const selector = this.policy()?.projection_selector
    return this.state.events.flatMap(event => {
      if (event.kind === 'notification')
        return helper && event.id === 'B0'
          ? event.errors.map(error => 'notify:' + labelError(this.state, error))
          : []
      if (
        event.registration !== 'SDK' &&
        (!selector.registration_ids.includes(event.registration) || event.attempt !== 1)
      )
        return []
      return [
        event.registration === 'SDK' ? 'destroy' : helper ? 'cleanup:' + event.family : event.family
      ]
    })
  }
  async drain() {
    for (let turn = 0; turn < 16; turn++) await Promise.resolve()
  }
  snapshot() {
    const state = this.state
    return {
      id: state.id,
      registrations: state.registrations
        .filter(registration => registration.id !== 'SDK')
        .map(registration => ({
          id: registration.id,
          family: registration.family,
          parent: registration.parent,
          scope_identity: state.scopes.findIndex(scope => scope.reader === registration.reader) + 1,
          item_id: registration.item.id,
          completion: registration.item.completion,
          first_error: labelError(state, registration.item.firstError),
          first_error_identity:
            registration.item.firstError ===
            registration.attempts.find(attempt => attempt.thrown)?.thrown,
          attempts: registration.attempts.map(attempt => ({
            attempt: attempt.attempt,
            phase: attempt.phase,
            outer_closed: attempt.outerClosed,
            original_callback_reference: attempt.callback === registration.callback,
            original_receiver: attempt.receiver === registration.item,
            argument_count: attempt.arguments?.length,
            invocation_argument: typeof attempt.arguments?.[0]?.enterVendor === 'function',
            thrown: labelError(state, attempt.thrown),
            caught: labelError(state, attempt.caught),
            thrown_equals_caught: attempt.thrown === attempt.caught,
            returned: attempt.returned
          }))
        })),
      scopes: state.scopes.map(({ reader, scope }, index) => ({
        scope_identity: index + 1,
        closed: reader().closed,
        running: reader().running,
        queued: reader().queued,
        terminal: scope.report().terminal,
        items: reader().items.map(item => ({
          id: item.id,
          attempts: item.attempts,
          completion: item.completion,
          retained: item.release !== null
        }))
      })),
      SDK: state.registrations
        .filter(registration => registration.id === 'SDK')
        .map(registration => ({
          attempts: registration.item.attempts,
          delegate_entries: registration.attempts.length,
          scope_identity: state.scopes.findIndex(scope => scope.reader === registration.reader) + 1,
          completion: registration.item.completion,
          callEntered: registration.item.callEntered
        })),
      raw_notifications: state.notifications.map(batch => ({
        id: batch.id,
        phase: batch.phase,
        errors: batch.errors.map(error => labelError(state, error)),
        reporter_throw: labelError(state, batch.reporterThrown)
      })),
      nested_returns: state.apiReturns
        .filter(({ frame }) => frame.action === 'replace' && frame.nested)
        .map(({ frame, returned }) => ({
          argument: frame.registration.id,
          outer_scope: frame.outerClosed ? 'closed' : 'open',
          returns: returned.map(error => labelError(state, error))
        })),
      channels: Object.fromEntries(
        Object.entries(state.channels).map(([name, errors]) => [
          name,
          errors.map(error => labelError(state, error))
        ])
      ),
      phase_ledger: state.phaseLedger,
      terminal: {
        outer_closed: state.outer?.closed ?? null,
        all_items_terminal: state.scopes.every(({ scope }) => scope.report().terminal),
        queued: state.scopes.filter(({ reader }) => reader().queued).length,
        retained: state.scopes
          .flatMap(({ reader }) => reader().items)
          .filter(item => item.release !== null).length
      },
      public_instance_identity: state.outer?.instance === state.instance
    }
  }
  verify() {
    const snapshot = this.snapshot()
    verifySnapshot(snapshot, this.policy())
    return snapshot
  }
}

export function verifySnapshot(snapshot, expected) {
  assert.ok(expected, 'FROZEN_CURRENT_POLICY_REQUIRED')
  assert.deepEqual(
    snapshot.registrations.map(row => row.id).sort(),
    expected.registrations.map(row => row.id).sort(),
    'registration set'
  )
  const scopeIdentities = [
    ...snapshot.registrations.map(row => row.scope_identity),
    ...snapshot.SDK.map(row => row.scope_identity)
  ]
  assert.equal(
    new Set(scopeIdentities).size,
    scopeIdentities.length,
    'independent actual registration scopes'
  )
  assert.equal(snapshot.scopes.length, scopeIdentities.length, 'exact actual scope inventory')
  for (const oracle of expected.registrations) {
    const row = snapshot.registrations.find(row => row.id === oracle.id)
    assert.deepEqual(row.parent, oracle.parent, `${row.id}: parent registration/attempt`)
    const scope = snapshot.scopes.find(scope => scope.scope_identity === row.scope_identity)
    assert.ok(scope, 'actual registration scope identity')
    const item = scope.items.find(item => item.id === row.item_id)
    assert.ok(item, 'actual registration item identity')
    assert.equal(item.attempts, row.attempts.length, 'actual item/entry attempt agreement')
    assert.equal(item.completion, row.completion, 'actual item completion agreement')
    assert.equal(row.attempts.length, oracle.attempts, `${row.id}: attempt budget/count`)
    assert.equal(row.completion, oracle.completion, `${row.id}: completion`)
    assert.equal(
      row.first_error,
      oracle.throw_sentinels_per_attempt.find(id => id !== null) ?? null,
      'first Error sentinel'
    )
    assert.equal(row.first_error_identity, true, 'first Error identity')
    assert.deepEqual(
      row.attempts.map(attempt => attempt.thrown),
      oracle.throw_sentinels_per_attempt,
      `${row.id}: every throw sentinel`
    )
    const children = Object.fromEntries(
      [
        ...new Set(
          snapshot.registrations
            .filter(child => child.parent?.registration === row.id)
            .map(child => child.parent.attempt)
        )
      ].map(attempt => [
        String(attempt),
        snapshot.registrations
          .filter(
            child => child.parent?.registration === row.id && child.parent.attempt === attempt
          )
          .map(child => child.id)
      ])
    )
    assert.deepEqual(
      children,
      oracle.children_by_attempt,
      row.id + ': child registrations per attempt'
    )
    row.attempts.forEach((attempt, index) => {
      assert.equal(attempt.attempt, index + 1, `${row.id}: attempt ordinal`)
      assert.equal(attempt.original_callback_reference, true, 'original callback reference')
      assert.equal(attempt.original_receiver, true, 'original callback receiver')
      assert.equal(attempt.argument_count, 1, 'original callback argument count')
      assert.equal(attempt.invocation_argument, true, 'original invocation argument')
      assert.equal(attempt.thrown_equals_caught, true, 'actual production catch identity')
      assert.equal(
        attempt.returned,
        oracle.throw_sentinels_per_attempt[index] === null,
        'callback return/throw'
      )
    })
  }
  const expectedChannels = Object.fromEntries(
    Object.entries({
      result: expected.result_cleanup_errors,
      outer_replace: expected.initial_outer_replace_return,
      final: expected.final_dispose_return,
      repeat: expected.repeat_dispose_return,
      post_terminal: expected.post_terminal_dispose_return,
      ...Object.fromEntries(
        Object.entries(expected.operation_returns || {}).map(([name, errors]) => [
          'operation:' + name,
          errors
        ])
      )
    }).filter(([, errors]) => errors !== undefined)
  )
  assert.deepEqual(snapshot.channels, expectedChannels, 'all Error[] return channels')
  assert.equal(snapshot.SDK.length, 1)
  assert.deepEqual(
    {
      attempts: snapshot.SDK[0].attempts,
      delegate_entries: snapshot.SDK[0].delegate_entries,
      completion: snapshot.SDK[0].completion,
      callEntered: snapshot.SDK[0].callEntered
    },
    { attempts: 1, delegate_entries: 1, completion: 'api_returned', callEntered: true },
    'SDK once/API completion'
  )
  for (const scope of snapshot.scopes) {
    assert.equal(scope.closed, true, 'internal resource scope closed')
    assert.equal(scope.running, false, 'resource scope not running')
    assert.equal(scope.queued, false, 'resource scope queue empty')
    assert.equal(scope.terminal, true, 'resource scope terminal')
    assert.ok(
      scope.items.every(item => item.retained === false),
      'actual release callbacks detached'
    )
  }
  if (expected.inner_retry_outer_phase) {
    const retry = snapshot.registrations.find(row => row.family === 'inner').attempts[1]
    const open = expected.inner_retry_outer_phase.startsWith('open/')
    assert.equal(retry.outer_closed, !open, 'inner retry outer closed phase')
    assert.equal(
      retry.phase,
      open ? 'open/attempt_await_before_ready' : 'final_dispose_closed',
      'inner retry API boundary'
    )
  }
  const batches = expected.all_raw_notifications || expected.raw_notifications
  assert.deepEqual(
    snapshot.raw_notifications.map(({ id, phase, errors }) => ({ id, phase, errors })),
    batches.map(({ id, phase, raw_sentinel_ids }) => ({ id, phase, errors: raw_sentinel_ids })),
    'full raw notification batches'
  )
  assert.deepEqual(
    snapshot.raw_notifications.map(batch => batch.reporter_throw),
    batches.map(() => expected.reporter_throw_sentinel),
    'reporter Error outside raw batches'
  )
  if (expected.nested_returns_in_completion_order)
    assert.deepEqual(
      snapshot.nested_returns,
      expected.nested_returns_in_completion_order,
      'nested completion returns'
    )
  if (expected.fixed_callback_phase_ledger) {
    const actual = snapshot.phase_ledger.filter(
      row =>
        row.registration ||
        expected.fixed_callback_phase_ledger.some(value => value.notification === row.notification)
    )
    assert.deepEqual(
      actual,
      expected.fixed_callback_phase_ledger,
      'fixed callback/notification phase ledger'
    )
  }
  assert.deepEqual(
    snapshot.terminal,
    { outer_closed: true, all_items_terminal: true, queued: 0, retained: 0 },
    'actual terminal private state'
  )
  assert.equal(snapshot.public_instance_identity, true, 'public original instance identity')
}

export async function loadObservedG2({ sourcePath, frontendRoot, extraImport } = {}) {
  const observer = new LegacyObserver(),
    slot = '__legacyPolicy_' + randomUUID().replaceAll('-', '')
  const sources = [],
    old = Object.getOwnPropertyDescriptor(globalThis, slot)
  globalThis[slot] = observer
  const cleanupPath = path.join(
    frontendRoot,
    'src/custom-component/filter-copy/mvp-filter-paste-cleanup.ts'
  )
  try {
    const bundle = await build({
      entryPoints: [sourcePath],
      bundle: true,
      write: false,
      platform: 'node',
      format: 'esm',
      target: 'node18',
      logLevel: 'silent',
      plugins: [
        {
          name: 'actual-legacy-policy-reader',
          setup(builder) {
            builder.onResolve({ filter: /.*/ }, args => {
              if (args.kind === 'entry-point') return undefined
              if (args.path === '@/custom-component/filter-copy/mvp-filter-paste-cleanup')
                return { path: cleanupPath }
              throw Error('UNKNOWN_LEGACY_POLICY_IMPORT:' + args.path)
            })
            builder.onLoad({ filter: /\.ts$/ }, async args => {
              assert.ok(
                [sourcePath, cleanupPath].includes(args.path),
                'UNDECLARED_LEGACY_POLICY_SOURCE'
              )
              const bytes = await readFile(args.path),
                raw = bytes.toString('utf8')
              const observed =
                'const __legacyObserve=globalThis[' +
                JSON.stringify(slot) +
                '];\n' +
                transform(raw, args.path) +
                (extraImport ? '\nimport ' + JSON.stringify(extraImport) : '')
              sources.push({
                path: path.relative(frontendRoot, args.path),
                sha256: sha(bytes),
                observed_sha256: sha(observed)
              })
              return { contents: observed, loader: 'ts', resolveDir: path.dirname(args.path) }
            })
          }
        }
      ]
    })
    const module = await import(
      'data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64')
    )
    return { ...module, observer, sources, bundle_sha256: sha(bundle.outputFiles[0].text) }
  } finally {
    if (old) Object.defineProperty(globalThis, slot, old)
    else delete globalThis[slot]
  }
}
