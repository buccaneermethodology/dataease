import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'
import { createHash } from 'node:crypto'
import { parse, compileScript } from '@vue/compiler-sfc'
import ts from 'typescript'
import { parse as parseAst } from '@babel/parser'
import { frontend as root, root as repository, sha, canonicalSha } from './registry.mjs'
import * as lodash from 'lodash-es'
import { createResourceLedger, observeCleanupCallback } from './observation-evidence.mjs'
const require = createRequire(import.meta.url)
const artifacts = path.resolve(root, '../../Dashboard/Artifacts')
const owner = (await fs.readdir(artifacts)).find(n => n.startsWith('DT_DM-478391'))
const artifact = path.join(artifacts, owner, 'S02-F01/MVP-20261027')
const fixtures = JSON.parse(
  await fs.readFile(path.join(artifact, 'UiC234ConcreteFixtures-r001.json'), 'utf8')
)
const files = {
  g2: 'src/views/chart/components/views/components/ChartComponentG2Plot.vue',
  s2: 'src/views/chart/components/views/components/ChartComponentS2.vue',
  indicator: 'src/custom-component/indicator/DeIndicator.vue',
  'rich-text': 'src/custom-component/rich-text/DeRichTextView.vue',
  'picture-group': 'src/custom-component/picture-group/Component.vue'
}
const mapClasses = {
  'flow-map': ['flow-map', 'FlowMap'],
  'heat-map': ['heat-map', 'HeatMap'],
  'symbolic-map': ['symbolic-map', 'SymbolicMap'],
  map: ['map', 'Map'],
  'bubble-map': ['bubble-map', 'BubbleMap']
}

const snapshots = new Map()
const before = false
const sleep = ms => new Promise(r => setTimeout(r, ms))
const noop = () => undefined
// getMapScene使用当前生产完整函数体，SDK/其余设施仍为明确double。
const commonFile = path.join(root, 'src/views/chart/components/js/panel/common/common_antv.ts')
const commonSource = await fs.readFile(commonFile, 'utf8')
const commonAst = ts.createSourceFile(commonFile, commonSource, ts.ScriptTarget.Latest, true)
const mapSceneFunction = commonAst.statements
  .find(s => ts.isFunctionDeclaration(s) && s.name?.text === 'getMapScene')
  .getText(commonAst)
  .replace(/^export\s+/, '')
const mapSceneCode =
  ts.transpileModule('const selected = ' + mapSceneFunction, {
    compilerOptions: { target: ts.ScriptTarget.ES2022 }
  }).outputText + '\nselected'
function fillMissing(target, defaults, added = [], prefix = '') {
  for (const [key, value] of Object.entries(defaults)) {
    const field = prefix ? prefix + '.' + key : key
    if (!Object.hasOwn(target, key)) {
      target[key] = lodash.cloneDeep(value)
      added.push(field)
    } else if (
      target[key] &&
      value &&
      typeof target[key] === 'object' &&
      typeof value === 'object' &&
      !Array.isArray(target[key]) &&
      !Array.isArray(value)
    )
      fillMissing(target[key], value, added, field)
  }
  return target
}

export function instrumentCleanupInspection(contents, filename, bridge = {}) {
  const cleanup = filename.endsWith('mvp-filter-paste-cleanup.ts')
  const g2 = filename.endsWith('g2-render-attempt.ts')
  if (!cleanup && !g2) return contents
  if (cleanup) {
    const dispatchAst = parseAst(contents, { sourceType: 'module', plugins: ['typescript'] })
    const calls = []
    const visitDispatch = node => {
      if (!node || typeof node !== 'object') return
      if (
        ['CallExpression', 'OptionalCallExpression'].includes(node.type) &&
        node.callee.object?.name === 'item' &&
        node.callee.property?.name === 'release'
      )
        calls.push(node)
      for (const [key, value] of Object.entries(node)) {
        if (['loc', 'start', 'end', 'extra'].includes(key)) continue
        if (Array.isArray(value)) value.forEach(visitDispatch)
        else if (value && typeof value === 'object') visitDispatch(value)
      }
    }
    visitDispatch(dispatchAst)
    assert.equal(calls.length, 1, 'CLEANUP_ITEM_DISPATCH_ANCHOR')
    const call = calls[0],
      original = contents.slice(call.start, call.end)
    const observer = bridge.observeItemEntry || '__s049ObserveCleanupItemEntry'
    contents =
      contents.slice(0, call.start) +
      observer +
      '(report,item,()=>(' +
      original +
      '))' +
      contents.slice(call.end)
  }
  const ast = parseAst(contents, { sourceType: 'module', plugins: ['typescript'] })
  const objects = []
  const cleanupLoops = []
  const visit = node => {
    if (!node || typeof node !== 'object') return
    if (
      cleanup &&
      node.type === 'FunctionDeclaration' &&
      node.id.name === 'createFilterPasteCleanupScope'
    ) {
      for (const statement of node.body.body)
        if (statement.type === 'ReturnStatement' && statement.argument?.type === 'ObjectExpression')
          objects.push(statement.argument)
    }
    if (
      g2 &&
      node.type === 'VariableDeclarator' &&
      node.id.name === 'scope' &&
      node.init?.type === 'ObjectExpression' &&
      node.init.properties.some(property => property.key?.name === 'cleanupReport')
    )
      objects.push(node.init)
    if (
      cleanup &&
      node.type === 'ForOfStatement' &&
      node.left?.declarations?.[0]?.id?.name === 'item' &&
      node.right?.type === 'ArrayExpression' &&
      node.right.elements?.[0]?.type === 'SpreadElement' &&
      node.right.elements[0].argument.name === 'items'
    )
      cleanupLoops.push(node)
    for (const [key, value] of Object.entries(node)) {
      if (['loc', 'start', 'end', 'extra'].includes(key)) continue
      if (Array.isArray(value)) value.forEach(visit)
      else if (value && typeof value === 'object') visit(value)
    }
  }
  visit(ast)
  assert.equal(objects.length, 1, 'CLEANUP_PRIVATE_INSPECTION_ANCHOR:' + filename)
  const at = objects[0].start + 1
  const getter = cleanup
    ? 'get __retainedCleanupCallbacks(){return items.filter(item=>item.release!==null).map(item=>item.release)},get __cleanupItems(){return items.map(item=>({id:item.id,retained:item.release!==null,callback:item.release}))},get __cleanupState(){return {queued,running,retained_callbacks:items.filter(item=>item.release!==null).length}},'
    : 'get __cleanupScopeObjects(){return [...cleanups.values(),...retired,instanceCleanup]},get __retainedCleanups(){return [...cleanups.values(),...retired,instanceCleanup].flatMap(scope=>scope.__retainedCleanupCallbacks||[])},get __cleanupScopes(){return [...cleanups.values(),...retired,instanceCleanup].map(scope=>scope.__cleanupState)},'
  const observed = contents.slice(0, at) + getter + contents.slice(at)
  if (!cleanup) return observed
  const end = objects[0].end + getter.length
  let captured =
    observed.slice(0, objects[0].start) +
    (bridge.captureScope || '__s049CaptureCleanupScope') +
    '(' +
    observed.slice(objects[0].start, end) +
    ')' +
    observed.slice(end)
  assert.equal(cleanupLoops.length, 1, 'CLEANUP_ITEM_TRANSITION_ANCHOR:' + filename)
  const transitionAt = cleanupLoops[0].body.end - 1
  const transition =
    (bridge.observeTransition || '__s049ObserveCleanupTransition') +
    '({id:item.id,retained:item.release!==null,report:report(),scope_reader:report,queued,running});'
  captured = captured.slice(0, transitionAt) + transition + captured.slice(transitionAt)
  return captured
}

export function instrumentProductionCatches(contents, filename) {
  if (!filename.endsWith('ChartComponentG2Plot.vue') && !filename.endsWith('g2-render-attempt.ts'))
    return contents
  const ast = parseAst(contents, { sourceType: 'module', plugins: ['typescript'] })
  const insertions = []
  let sequence = 0
  const visit = (node, ancestors = []) => {
    if (!node || typeof node !== 'object') return
    if (node.type === 'CatchClause') {
      const owner = [...ancestors]
        .reverse()
        .find(
          parent =>
            parent.type === 'VariableDeclarator' ||
            parent.type === 'FunctionDeclaration' ||
            parent.type === 'ClassMethod'
        )
      const parameter =
        node.param?.type === 'Identifier' ? node.param.name : `__s049Caught${++sequence}`
      if (!node.param) insertions.push({ at: node.body.start, text: `(${parameter}) ` })
      if (!node.param || node.param.type === 'Identifier')
        insertions.push({
          at: node.body.start + 1,
          text: `__s049ObserveProductionError(${JSON.stringify({
            path: filename,
            function: owner?.id?.name || owner?.key?.name || 'anonymous',
            offset: node.start
          })},${parameter});`
        })
    }
    for (const [key, value] of Object.entries(node)) {
      if (['loc', 'start', 'end', 'extra'].includes(key)) continue
      if (Array.isArray(value)) value.forEach(child => visit(child, [...ancestors, node]))
      else if (value && typeof value === 'object') visit(value, [...ancestors, node])
    }
  }
  visit(ast)
  for (const insertion of insertions.sort((left, right) => right.at - left.at))
    contents = contents.slice(0, insertion.at) + insertion.text + contents.slice(insertion.at)
  return contents
}

export function instrumentRetirementCalls(contents, bridge) {
  const ast = parseAst(contents, { sourceType: 'module', plugins: ['typescript'] })
  const edits = []
  const insertions = []
  const visit = (node, ancestors = []) => {
    if (!node || typeof node !== 'object') return
    if (
      node.type === 'CallExpression' &&
      node.callee.type === 'Identifier' &&
      node.callee.name === 'runFilterPasteRetirement'
    ) {
      assert.equal(node.arguments[0]?.type, 'Identifier', 'RETIREMENT_HANDLE_CAPTURE_ANCHOR')
      edits.push({
        start: node.start,
        end: node.end,
        wrap: body =>
          bridge.observeRetirement + '(' + node.arguments[0].name + ',()=>(' + body + '))'
      })
    }
    if (
      node.type === 'CallExpression' &&
      node.callee.type === 'Identifier' &&
      node.callee.name === 'retireFilterPasteHandle' &&
      bridge.observeInvoke
    ) {
      assert.ok(node.arguments[0], 'RETIREMENT_INVOKE_HANDLE_ANCHOR')
      const handle = contents.slice(node.arguments[0].start, node.arguments[0].end)
      edits.push({
        start: node.start,
        end: node.end,
        wrap: body => bridge.observeInvoke + '(' + handle + ',()=>(' + body + '))'
      })
    }
    if (
      node.type === 'FunctionDeclaration' &&
      node.id?.name === 'runFilterPasteRetirement' &&
      bridge.captureRecord
    ) {
      const next = node.body.body.find(
        statement =>
          statement.type === 'IfStatement' &&
          statement.test.type === 'Identifier' &&
          statement.test.name === 'onTerminal'
      )
      assert.ok(next, 'RETIREMENT_RECORD_CAPTURE_ANCHOR')
      insertions.push({
        start: next.start,
        end: next.start,
        wrap: () => bridge.captureRecord + '(handle,record,()=>retirementReport(record));'
      })
    }
    if (
      node.type === 'FunctionDeclaration' &&
      node.id?.name === 'runRetirementRound' &&
      bridge.observeTransition
    ) {
      throw Error('RETIREMENT_ROUND_DECLARATION_SHAPE_CHANGED')
    }
    if (
      node.type === 'VariableDeclarator' &&
      node.id?.name === 'runRetirementRound' &&
      bridge.observeTransition
    ) {
      assert.equal(node.init.type, 'ArrowFunctionExpression', 'RETIREMENT_ROUND_ANCHOR')
      const next = node.init.body.body.find(
        statement =>
          statement.type === 'IfStatement' &&
          contents.slice(statement.test.start, statement.test.end).includes('record.queued')
      )
      assert.ok(next, 'RETIREMENT_ROUND_TRANSITION_ANCHOR')
      insertions.push({
        start: next.start,
        end: next.start,
        wrap: () => bridge.observeTransition + '(record,retirementReport(record));'
      })
    }
    if (
      node.type === 'CallExpression' &&
      node.callee.type === 'MemberExpression' &&
      node.callee.object.name === 'handle' &&
      node.callee.property.name === 'dispose' &&
      ancestors.some(
        parent =>
          parent.type === 'FunctionDeclaration' && parent.id?.name === 'retireFilterPasteHandle'
      )
    )
      edits.push({
        start: node.start,
        end: node.end,
        wrap: body => bridge.observeHandleEntry + '(handle,()=>(' + body + '))'
      })
    for (const [key, value] of Object.entries(node)) {
      if (['loc', 'start', 'end', 'extra'].includes(key)) continue
      if (Array.isArray(value)) value.forEach(child => visit(child, [...ancestors, node]))
      else if (value && typeof value === 'object') visit(value, [...ancestors, node])
    }
  }
  visit(ast)
  const apply = (start, end, pending) => {
    let output = '',
      cursor = start
    while (pending.length) {
      const outer = pending.shift(),
        nested = []
      while (pending.length && pending[0].start < outer.end) nested.push(pending.shift())
      assert.ok(outer.start >= cursor && outer.end <= end, 'RETIREMENT_OBSERVER_OVERLAP')
      output +=
        contents.slice(cursor, outer.start) + outer.wrap(apply(outer.start, outer.end, nested))
      cursor = outer.end
    }
    return output + contents.slice(cursor, end)
  }
  return apply(
    0,
    contents.length,
    [...edits, ...insertions].sort((a, b) => a.start - b.start || b.end - a.end)
  )
}

export function instrumentRenderPreparationRegistration(contents) {
  const ast = parseAst(contents, { sourceType: 'module', plugins: ['typescript'] })
  const calls = []
  const visit = node => {
    if (!node || typeof node !== 'object') return
    if (
      node.type === 'CallExpression' &&
      node.callee.type === 'MemberExpression' &&
      node.callee.object.name === 'renderPreparations' &&
      node.callee.property.name === 'add'
    )
      calls.push(node)
    for (const [key, value] of Object.entries(node)) {
      if (['loc', 'start', 'end', 'extra'].includes(key)) continue
      if (Array.isArray(value)) value.forEach(visit)
      else if (value && typeof value === 'object') visit(value)
    }
  }
  visit(ast)
  if (!calls.length) return contents
  assert.equal(calls.length, 1, 'THIN_PREPARATION_REGISTRATION_ANCHOR')
  const call = calls[0]
  assert.equal(call.arguments[0]?.type, 'Identifier', 'THIN_PREPARATION_IDENTITY_ANCHOR')
  const original = contents.slice(call.start, call.end)
  return (
    contents.slice(0, call.start) +
    'globalThis.__s049Harness.observeRenderPreparation(' +
    call.arguments[0].name +
    ',()=>(' +
    original +
    '))' +
    contents.slice(call.end)
  )
}

export function createRetirementInspection() {
  const scopes = [],
    cleanupTransitions = [],
    events = [],
    handleEntries = [],
    reports = []
  const records = new WeakMap(),
    recordHandles = new WeakMap(),
    ids = new WeakMap()
  let sequence = 0
  const identity = handle => {
    if (!handle || !['object', 'function'].includes(typeof handle)) return null
    if (!ids.has(handle)) ids.set(handle, ++sequence)
    return ids.get(handle)
  }
  const port = {
    observeCleanupItemEntry(_report, _item, run) {
      return run()
    },
    captureCleanupScope(scope) {
      scopes.push(scope)
      return scope
    },
    observeCleanupTransition(transition) {
      cleanupTransitions.push(transition)
    },
    captureRetirementRecord(handle, record, read) {
      records.set(handle, { record, read })
      recordHandles.set(record, identity(handle))
    },
    observeRetirementTransition(record, report) {
      const event = {
        kind: 'round',
        handle_id: recordHandles.get(record) ?? null,
        report: structuredClone(report),
        invoke_retained: record.invoke !== null,
        queued: record.queued,
        listener_count: record.listeners.size
      }
      events.push(event)
      reports.push(report)
    },
    observeRetirement(handle, run) {
      const event = { kind: 'caller', handle_id: identity(handle) }
      events.push(event)
      try {
        const report = run()
        event.report = structuredClone(report)
        if (report?.items) reports.push(report)
        return report
      } catch (error) {
        event.error = { name: error.name, message: error.message }
        throw error
      }
    },
    observeRetirementInvoke(_handle, run) {
      return run()
    },
    observeHandleEntry(handle, run) {
      const event = { handle_id: identity(handle), entered: true, returned: false }
      handleEntries.push(event)
      try {
        const value = run()
        event.returned = true
        if (value?.items) {
          event.report = structuredClone(value)
          reports.push(value)
        }
        return value
      } catch (error) {
        event.error = { name: error.name, message: error.message }
        throw error
      }
    }
  }
  return {
    port,
    scopeIdentity: scope => scopes.indexOf(scope) + 1,
    scopeStates: isActive =>
      scopes.map((scope, index) => ({
        scope_identity: index + 1,
        report: scope.report(),
        items: scope.__cleanupItems,
        state: scope.__cleanupState,
        active_reference: isActive ? isActive(scope) : null
      })),
    cleanupTransitions: () =>
      cleanupTransitions.map(transition => ({
        ...transition,
        scope_identity: scopes.findIndex(scope => scope.report === transition.scope_reader) + 1
      })),
    reports: () => [
      ...reports,
      ...scopes.map(scope => scope.report()),
      ...events.filter(event => event.kind === 'round').map(event => event.report)
    ],
    observations: () => ({
      events: structuredClone(events),
      handle_entries: structuredClone(handleEntries)
    }),
    forHandle(handle) {
      const found = handle && records.get(handle)
      return {
        handle_id: identity(handle),
        observed_entries: handleEntries.filter(event => event.handle_id === identity(handle))
          .length,
        report: found?.read() ?? null,
        invoke_retained: found ? found.record.invoke !== null : null,
        listener_count: found?.record.listeners.size ?? null,
        transitions: events.filter(
          event => event.kind === 'round' && event.handle_id === identity(handle)
        )
      }
    }
  }
}

export const retirementInspectionBridge = {
  observeRetirement: 'globalThis.__s049Harness.observeRetirement',
  observeHandleEntry: 'globalThis.__s049Harness.observeHandleEntry',
  observeInvoke: 'globalThis.__s049Harness.observeRetirementInvoke',
  captureRecord: 'globalThis.__s049Harness.captureRetirementRecord',
  observeTransition: 'globalThis.__s049Harness.observeRetirementTransition'
}

export function instrumentMapOwnerInspection(contents, filename) {
  if (!filename.endsWith('ChartComponentG2Plot.vue')) return contents
  const ast = parseAst(contents, { sourceType: 'module', plugins: ['typescript'] })
  const readers = [],
    owners = [],
    componentReports = []
  const visit = node => {
    if (!node || typeof node !== 'object') return
    if (
      node.type === 'CallExpression' &&
      node.callee.object?.name === 'mapRefreshReports' &&
      node.callee.property?.name === 'push'
    )
      readers.push(node)
    if (
      node.type === 'AssignmentExpression' &&
      node.left?.name === 'ownerCleanup' &&
      node.right?.name === 'instanceCleanup'
    )
      owners.push(node)
    if (
      node.type === 'CallExpression' &&
      node.callee.name === 'mergeFilterPasteCleanupReports' &&
      node.arguments[0]?.type === 'ArrayExpression' &&
      node.arguments[0].elements.some(
        element =>
          element?.type === 'SpreadElement' &&
          element.argument.callee?.object?.name === 'reports' &&
          element.argument.callee?.property?.name === 'map'
      )
    )
      componentReports.push(node)
    for (const [key, value] of Object.entries(node)) {
      if (['loc', 'start', 'end', 'extra'].includes(key)) continue
      if (Array.isArray(value)) value.forEach(visit)
      else if (value && typeof value === 'object') visit(value)
    }
  }
  visit(ast)
  assert.equal(readers.length, 1, 'MAP_REFRESH_REPORT_READER_ANCHOR')
  assert.equal(readers[0].arguments.length, 1, 'MAP_REFRESH_REPORT_READER_ARGUMENT')
  assert.equal(owners.length, 1, 'MAP_REFRESH_OWNER_SCOPE_ANCHOR')
  assert.equal(componentReports.length, 1, 'MAP_COMPONENT_COMPOSITE_REPORT_ANCHOR')
  const reader = readers[0].arguments[0],
    owner = owners[0],
    componentReport = componentReports[0]
  const edits = [
    {
      start: componentReport.start,
      end: componentReport.end,
      text:
        '__s049ObserveMapComponentReport(cleanup,reports,' +
        contents.slice(componentReport.start, componentReport.end) +
        ')'
    },
    {
      start: reader.start,
      end: reader.end,
      text:
        '__s049CaptureMapRefreshReader(cleanup,' + contents.slice(reader.start, reader.end) + ')'
    },
    {
      start: owner.start,
      end: owner.end,
      text:
        '__s049ObserveMapRefreshOwner(cleanup,(' +
        contents.slice(owner.start, owner.end) +
        '),owner,owner && mapOwnerCleanup.get(owner))'
    }
  ]
  for (const edit of edits.sort((left, right) => right.start - left.start))
    contents = contents.slice(0, edit.start) + edit.text + contents.slice(edit.end)
  return contents
}

export function instrumentExpressions(contents, filename, plans) {
  const relevant = plans.filter(plan =>
    filename.endsWith(plan.path.replace('core/core-frontend/', ''))
  )
  if (!relevant.length) return { contents, sites: [] }
  const ast = parseAst(contents, { sourceType: 'module', plugins: ['typescript'] })
  const nodes = []
  const visit = node => {
    if (!node || typeof node !== 'object') return
    if (
      [
        'CallExpression',
        'OptionalCallExpression',
        'AssignmentExpression',
        'UnaryExpression'
      ].includes(node.type)
    )
      nodes.push(node)
    for (const [key, value] of Object.entries(node)) {
      if (['loc', 'start', 'end'].includes(key)) continue
      if (Array.isArray(value)) value.forEach(visit)
      else if (value && typeof value === 'object') visit(value)
    }
  }
  visit(ast)
  const replacements = []
  for (const plan of relevant) {
    const callbacks = []
    const directCallbacks = []
    if (plan.producer_roles?.length)
      for (const node of nodes) {
        if (
          node.type !== 'CallExpression' ||
          node.callee.type !== 'MemberExpression' ||
          node.callee.property.name !== 'add'
        )
          continue
        const identifier = node.arguments[0]
        const role =
          identifier?.type === 'StringLiteral'
            ? identifier.value
            : identifier?.type === 'TemplateLiteral'
            ? identifier.quasis[0]?.value.cooked
            : null
        const callback = node.arguments[1]
        if (
          role &&
          (!plan.producer_role_suffix ||
            (identifier.type === 'TemplateLiteral'
              ? identifier.quasis.at(-1)?.value.cooked
              : role
            )?.endsWith(plan.producer_role_suffix)) &&
          plan.producer_roles.some(expected =>
            expected.endsWith(':')
              ? role.startsWith(expected)
              : role === expected ||
                (identifier.type === 'TemplateLiteral' &&
                  role.split(':').length > 2 &&
                  expected.startsWith(role))
          )
        ) {
          if (callback?.type === 'ArrowFunctionExpression') callbacks.push(callback.body)
          else if (callback?.type === 'Identifier') directCallbacks.push(callback)
        }
      }
    if (plan.requireUniqueCallback)
      assert.equal(
        callbacks.length + directCallbacks.length,
        1,
        'AMBIGUOUS_CLEANUP_CALLBACK:' + plan.id
      )
    if (directCallbacks.length && !callbacks.length) {
      assert.equal(directCallbacks.length, 1, 'AMBIGUOUS_DIRECT_CLEANUP_CALLBACK:' + plan.id)
      const callback = directCallbacks[0],
        source = contents.slice(callback.start, callback.end)
      replacements.push({
        start: callback.start,
        end: callback.end,
        text:
          'function(...args){return __resourceInvoke(' +
          JSON.stringify(plan.id) +
          ',()=>Reflect.apply(' +
          source +
          ',this,args),' +
          source +
          ')}',
        id: plan.id,
        anchor: plan.anchor
      })
      continue
    }
    const scoped = callbacks.length
      ? nodes.filter(node =>
          callbacks.some(body => node.start >= body.start && node.end <= body.end)
        )
      : nodes
    let candidates = scoped.filter(node =>
      contents.slice(node.start, node.end).includes(plan.anchor)
    )
    if (!candidates.length && callbacks.length && !plan.requireExactAnchor) {
      candidates = scoped.filter(
        node =>
          ['CallExpression', 'OptionalCallExpression'].includes(node.type) &&
          node.callee.property?.name !== 'enterVendor'
      )
      const innermost = candidates.filter(
        node =>
          !candidates.some(
            other => other !== node && other.start >= node.start && other.end <= node.end
          )
      )
      assert.equal(innermost.length, 1, 'AMBIGUOUS_PRODUCTION_CLEANUP_ANCHOR:' + plan.id)
      candidates = innermost
    }
    const matches = candidates.filter(
      node =>
        !candidates.some(
          other => other !== node && other.start >= node.start && other.end <= node.end
        )
    )
    if (plan.requireExactAnchor)
      assert.equal(matches.length, 1, 'PRODUCTION_CLEANUP_ANCHOR_NOT_UNIQUE:' + plan.id)
    for (const node of matches) {
      const source = contents.slice(node.start, node.end)
      let resource = 'undefined'
      if (['CallExpression', 'OptionalCallExpression'].includes(node.type)) {
        const callee = node.callee
        if (callee.type === 'Identifier') {
          resource =
            node.arguments[0]?.type === 'Identifier'
              ? contents.slice(node.arguments[0].start, node.arguments[0].end)
              : callee.name
        } else if (
          callee.type === 'MemberExpression' &&
          ['call', 'apply'].includes(callee.property.name)
        ) {
          assert.ok(node.arguments[0], 'CLEANUP_CALL_RECEIVER_REQUIRED:' + plan.id)
          resource = contents.slice(node.arguments[0].start, node.arguments[0].end)
        } else if (
          callee.object &&
          ([
            'Identifier',
            'MemberExpression',
            'OptionalMemberExpression',
            'ThisExpression'
          ].includes(callee.object.type) ||
            (plan.allowCallReceiver && callee.object.type === 'CallExpression'))
        )
          resource = contents.slice(callee.object.start, callee.object.end)
        if (
          callee.type === 'MemberExpression' &&
          callee.property.name === 'remove' &&
          callee.object.type === 'MemberExpression' &&
          callee.object.property.name === 'editorManager' &&
          node.arguments[0]
        )
          resource = contents.slice(node.arguments[0].start, node.arguments[0].end)
        if (
          plan.callbackIdentity &&
          callee.type === 'MemberExpression' &&
          callee.property.name === 'off' &&
          node.arguments[1]?.type === 'Identifier'
        )
          resource = contents.slice(node.arguments[1].start, node.arguments[1].end)
      } else if (node.left?.object)
        resource = contents.slice(node.left.object.start, node.left.object.end)
      else if (node.argument?.object)
        resource = contents.slice(node.argument.object.start, node.argument.object.end)
      const callbackBody = plan.beforeVendorEntry
        ? callbacks.find(
            body =>
              body.type === 'BlockStatement' && node.start >= body.start && node.end <= body.end
          )
        : null
      if (callbackBody && plan.anchor === 'invocation.enterVendor()') {
        const releases = scoped.filter(
          value =>
            value.type === 'CallExpression' &&
            value.callee.type === 'Identifier' &&
            value.callee.name === 'cleanup' &&
            value.start >= callbackBody.start &&
            value.end <= callbackBody.end
        )
        assert.equal(releases.length, 1, 'MAP_VENDOR_CALLBACK_IDENTITY_ANCHOR:' + plan.id)
        resource = contents.slice(releases[0].callee.start, releases[0].callee.end)
      }
      const observedSource = callbackBody
        ? contents.slice(callbackBody.start + 1, callbackBody.end - 1)
        : source
      replacements.push({
        start: callbackBody?.start ?? node.start,
        end: callbackBody?.end ?? node.end,
        text: callbackBody
          ? '{return __resourceInvoke(' +
            JSON.stringify(plan.id) +
            ',()=>{' +
            observedSource +
            '},' +
            resource +
            ')}'
          : '__resourceInvoke(' +
            JSON.stringify(plan.id) +
            ',()=>(' +
            source +
            '),' +
            resource +
            ')',
        id: plan.id,
        anchor: plan.anchor
      })
    }
  }
  const selected = replacements.filter(
    item =>
      !replacements.some(
        other =>
          other !== item &&
          other.start <= item.start &&
          other.end >= item.end &&
          (other.start !== item.start || other.end !== item.end)
      )
  )
  for (const item of selected.sort((a, b) => b.start - a.start))
    contents = contents.slice(0, item.start) + item.text + contents.slice(item.end)
  return {
    contents,
    sites: selected.map(({ id, anchor, start, end }) => ({
      id,
      anchor,
      start,
      end,
      path: filename
    }))
  }
}

function instrumentNamedTimers(contents, selectedIds) {
  if (!selectedIds?.length) return contents
  const functions = new Map([
    ['setEdit', 'richtext/setEdit-timer'],
    ['editCursor', 'richtext/editCursor-timer']
  ])
  const ast = parseAst(contents, { sourceType: 'module', plugins: ['typescript'] })
  const replacements = []
  const visit = node => {
    if (!node || typeof node !== 'object') return
    if (
      node.type === 'VariableDeclarator' &&
      functions.has(node.id?.name) &&
      selectedIds.includes(functions.get(node.id.name))
    ) {
      const calls = []
      const collect = value => {
        if (!value || typeof value !== 'object') return
        if (
          value.type === 'CallExpression' &&
          ['setTimeout', 'scheduleRichTimer'].includes(value.callee?.name)
        )
          calls.push(value)
        for (const [key, child] of Object.entries(value)) {
          if (['loc', 'start', 'end'].includes(key)) continue
          if (Array.isArray(child)) child.forEach(collect)
          else if (child && typeof child === 'object') collect(child)
        }
      }
      collect(node.init)
      assert.equal(calls.length, 1, 'ANONYMOUS_TIMER_SOURCE_ANCHOR:' + node.id.name)
      const call = calls[0]
      replacements.push({
        start: call.start,
        end: call.end,
        text:
          '__resourceTimer(' +
          JSON.stringify(functions.get(node.id.name)) +
          ',(...args)=>' +
          call.callee.name +
          '(...args),' +
          call.arguments.map(arg => contents.slice(arg.start, arg.end)).join(',') +
          ')'
      })
    }
    for (const [key, value] of Object.entries(node)) {
      if (['loc', 'start', 'end'].includes(key)) continue
      if (Array.isArray(value)) value.forEach(visit)
      else if (value && typeof value === 'object') visit(value)
    }
  }
  visit(ast)
  assert.equal(replacements.length, selectedIds.length, 'ANONYMOUS_TIMER_REGISTRATION_NOT_FOUND')
  for (const replacement of replacements.sort((left, right) => right.start - left.start))
    contents =
      contents.slice(0, replacement.start) + replacement.text + contents.slice(replacement.end)
  return contents
}

export async function createTinyManagerPort({ eventPort, eventFault } = {}) {
  const relative = 'core/core-frontend/node_modules/tinymce/tinymce.js'
  const source = await fs.readFile(path.join(repository, relative), 'utf8')
  const ast = ts.createSourceFile(relative, source, ts.ScriptTarget.Latest, true)
  const declarations = new Map()
  const visit = node => {
    if (
      ts.isVariableDeclaration(node) &&
      ['removeEditorFromList', 'EditorManager'].includes(node.name.getText(ast))
    )
      declarations.set(node.name.getText(ast), node)
    ts.forEachChild(node, visit)
  }
  visit(ast)
  const object = declarations.get('EditorManager')?.initializer
  assert.ok(object && ts.isObjectLiteralExpression(object), 'TINY_MANAGER_OBJECT_ANCHOR')
  const methods = ['get', 'add', 'remove'].map(name => {
    const method = object.properties.find(node => node.name?.getText(ast) === name)
    assert.ok(method, 'TINY_MANAGER_METHOD_ANCHOR:' + name)
    return method.getText(ast)
  })
  const removeFromList = declarations.get('removeEditorFromList')?.initializer?.getText(ast)
  assert.ok(removeFromList, 'TINY_MANAGER_REMOVE_FROM_LIST_ANCHOR')
  const events = [],
    identities = new WeakMap()
  let sequence = 0,
    phase = 'setup',
    managerDepth = 0
  const identity = value => {
    if (!value || typeof value !== 'object') return null
    if (!identities.has(value)) identities.set(value, ++sequence)
    return identities.get(value)
  }
  const record = event => events.push({ phase, manager_depth: managerDepth, ...event })
  const manager = new Function(
    'dispatch',
    'window',
    'toggleGlobalEvents',
    `
    let editors = [];
    let beforeUnloadDelegate;
    const isString = value => typeof value === 'string';
    const isNumber = value => typeof value === 'number';
    const isNull = value => value === null;
    const filter$5 = (items, predicate) => items.filter(predicate);
    const find$2 = (items, predicate) => ({ getOr: fallback => items.find(predicate) ?? fallback });
    const each = (items, callback) => items.forEach(callback);
    const DOM = { select: selector => { throw new Error('TINY_SELECTOR_BOUNDARY_UNUSED:' + selector) } };
    const EditorManager = {
      activeEditor: null, focusedEditor: null, dispatch,
      ${methods.join(',\n')}
    };
    const removeEditorFromList = ${removeFromList};
    return EditorManager;
  `
  )(
    function (name, payload) {
      record({
        kind: 'manager-event',
        name,
        editor_identity: identity(payload?.editor),
        registry: readRegistry().map(editor => ({ id: editor.id, identity: identity(editor) }))
      })
      eventFault?.(name, payload)
      return {}
    },
    {
      addEventListener(name, callback) {
        record({ kind: 'manager-window-add', name })
        eventPort?.addEventListener(name, callback)
      },
      removeEventListener(name, callback) {
        record({ kind: 'manager-window-remove', name })
        eventPort?.removeEventListener(name, callback)
      }
    },
    enabled => record({ kind: 'manager-global-events', enabled })
  )
  const readRegistry = manager.get.bind(manager)
  for (const name of ['get', 'add', 'remove']) {
    const original = manager[name]
    manager[name] = function (...args) {
      managerDepth++
      const event = {
        kind: 'manager-' + name,
        phase,
        manager_depth: managerDepth,
        argument_id: args[0]?.id ?? args[0] ?? null,
        argument_identity: identity(args[0]),
        registry_before: readRegistry().map(editor => ({
          id: editor.id,
          identity: identity(editor)
        }))
      }
      events.push(event)
      try {
        const value = Reflect.apply(original, this, args)
        event.returned_identity = identity(value)
        event.returned_null = value === null
        event.registry_after = readRegistry().map(editor => ({
          id: editor.id,
          identity: identity(editor)
        }))
        return value
      } catch (error) {
        event.error = { name: error.name, message: error.message }
        event.registry_after = readRegistry().map(editor => ({
          id: editor.id,
          identity: identity(editor)
        }))
        throw error
      } finally {
        managerDepth--
      }
    }
  }
  return {
    manager,
    identity,
    events,
    phase: () => phase,
    setPhase: value => {
      phase = value
    },
    withPhase(value, run) {
      const previous = phase
      phase = value
      try {
        return run()
      } finally {
        phase = previous
      }
    },
    registry: () => readRegistry().map(editor => ({ id: editor.id, identity: identity(editor) })),
    source_refs: [
      {
        path: relative,
        sha256: sha(source),
        anchors: ['EditorManager.get/add/remove', 'removeEditorFromList']
      }
    ],
    extracted_method_sha256: {
      get: sha(methods[0]),
      add: sha(methods[1]),
      remove: sha(methods[2]),
      removeEditorFromList: sha(removeFromList)
    }
  }
}

export async function createRendererHarness({
  storeHarness,
  fixture: materialized,
  binding: providedBinding,
  key = 'candidate-1',
  options = {}
}) {
  assert.ok(storeHarness?.api?.createRenderer && storeHarness?.dv?.$id, 'REAL_STORE_REQUIRED')
  const Vue = storeHarness.api
  const activePinia = Vue.getActivePinia()
  const bundle_identity = {
    store_to_refs_export: typeof Vue.storeToRefs,
    active_pinia_present: !!activePinia,
    stores: Object.fromEntries(
      [storeHarness.dv, storeHarness.snapshot, storeHarness.user].map(store => [
        store.$id,
        activePinia?._s.get(store.$id) === store
      ])
    )
  }
  assert.ok(
    Object.values(bundle_identity.stores).every(Boolean),
    'REAL_PINIA_STORE_IDENTITY_MISMATCH'
  )
  const fixtureId =
    options.historicalFixture ||
    (materialized.library === 'rich-text'
      ? 'tiny-normal'
      : materialized.library === 'picture-group'
      ? materialized.query.kind === 'static-picture'
        ? 'picture-off'
        : 'picture-on'
      : undefined) ||
    (fixtures.fixtures[materialized.selector] ? materialized.selector : undefined) ||
    {
      'flow-map': 'map-flow',
      'heat-map': 'map-heat',
      'symbolic-map': 'map-symbolic',
      map: 'map-polygon',
      'bubble-map': 'bubble-map-polygon'
    }[materialized.chart.type] ||
    materialized.selector
  const fault = options.fault
  const manualReady = options.manualReady === true
  const kind = ['g2', 'l7', 'l7plot'].includes(materialized.library) ? 'g2' : materialized.library
  const source_refs = []
  bundle_identity.packages = []
  for (const name of ['vue', 'pinia']) {
    const filename = path.join(root, 'node_modules', name, 'package.json')
    const bytes = await fs.readFile(filename)
    const metadata = JSON.parse(bytes)
    const ref = { path: path.relative(repository, filename), sha256: sha(bytes) }
    source_refs.push(ref)
    bundle_identity.packages.push({ ...ref, name, version: metadata.version })
  }
  const timer_schedule_ms = []
  const namedTimers = []
  let onNamedTimerRegistered
  const uiEffects = {
    content_writes: 0,
    editor_inits: 0,
    range_calls: 0,
    selection_changes: 0,
    focus_calls: 0
  }
  const imageNodes = []
  let imageComplete = !(options.manualImage || options.stall === 'image'),
    imageFaultArmed = false,
    decodeResolve,
    replaceEditor
  const imageRemovals = []
  const localResources = { observers: [], timers: new Set(), intervals: new Set(), listeners: [] }
  const resourceLedger = createResourceLedger()
  const cleanupReports = []
  const cleanupReportReaders = new Set()
  const cleanupScheduling = { scheduled: 0, executed: 0, pending: 0 }
  const cleanupScopes = []
  const cleanupTransitions = []
  const sdkCleanupEntries = []
  const observedCompositeScopes = []
  const mapRefreshReaders = []
  const mapRefreshOwners = []
  const mapComponentReports = []
  let currentCleanupItem = null
  const observedCarouselOwners = []
  const productionErrors = []
  const observedQueueMicrotask = callback => {
    cleanupScheduling.scheduled++
    cleanupScheduling.pending++
    queueMicrotask(() => {
      try {
        callback()
      } finally {
        cleanupScheduling.executed++
        cleanupScheduling.pending--
      }
    })
  }
  const sdk_capability_setup = []
  const schedule = (fn, ms) => {
    timer_schedule_ms.push(ms)
    let timer
    const callback = () => {
      localResources.timers.delete(timer)
      fn()
    }
    if (options.clock?.controls(ms))
      timer = options.clock.schedule(callback, ms, 'renderer-component')
    else
      timer = setTimeout(
        () => {
          localResources.timers.delete(timer)
          fn()
        },
        options.clock
          ? ms
          : ms >= 10000
          ? options.clockScale
            ? ms * options.clockScale
            : 1200
          : ms >= 300
          ? options.keepCarouselTimers
            ? 25
            : 0
          : ms
      )
    localResources.timers.add(timer)
    resourceLedger.register(timer, 'timeout', { delay_ms: ms ?? null }, () =>
      localResources.timers.has(timer)
    )
    options.onTimerRegistered?.({ requested_ms: ms, timer })
    return timer
  }
  const scheduleNamed = (id, register, callback, ...rest) => {
    const record = {
      id,
      delay_ms: rest[0] ?? null,
      callback_entered: 0,
      callback_completed: 0,
      cancel_calls: 0,
      error: null
    }
    const timer = register((...args) => {
      record.callback_entered++
      try {
        callback(...args)
        record.callback_completed++
      } catch (error) {
        record.error = error.message
        throw error
      }
    }, ...rest)
    record.timer = timer
    namedTimers.push(record)
    onNamedTimerRegistered?.(id)
    return timer
  }
  const scheduleInterval = (callback, ms) => {
    const timer = setInterval(callback, ms)
    localResources.intervals.add(timer)
    resourceLedger.register(
      timer,
      'interval',
      { delay_ms: ms },
      () => !timer._destroyed && localResources.intervals.has(timer)
    )
    return timer
  }
  const cancelInterval = timer => {
    resourceLedger.attempt(timer, 'interval')
    localResources.intervals.delete(timer)
    clearInterval(timer)
  }
  const cancel = timer => {
    resourceLedger.attempt(timer, 'timeout')
    for (const record of namedTimers) if (record.timer === timer) record.cancel_calls++
    localResources.timers.delete(timer)
    if (options.clock?.owns(timer)) options.clock.clear(timer)
    else clearTimeout(timer)
  }
  const injection = { planned: options.instrument || [], hit_count: 0, sites: [], records: [] }
  let injectionArmed = false
  const attempts = new Map()
  const ordinalResources = new Map()
  const targetResources = new Map()
  const resourceIdentities = new Map()
  const invokeResource = (id, run, resource) => {
    const plan = injection.planned.find(item => item.id === id)
    if (
      !injectionArmed ||
      !plan ||
      plan.role === 'creation-observer-only' ||
      resource === undefined ||
      resource === null
    )
      return run()
    if (plan.resourceOrdinal) {
      const values = ordinalResources.get(id) || []
      if (!values.includes(resource)) values.push(resource)
      ordinalResources.set(id, values)
      if (values.indexOf(resource) + 1 !== plan.resourceOrdinal) return run()
    }
    if (targetResources.has(id) && targetResources.get(id) !== resource) return run()
    if (resource !== undefined && resource !== null && !targetResources.has(id))
      targetResources.set(id, resource)
    const attempt = (attempts.get(id) || 0) + 1
    attempts.set(id, attempt)
    injection.hit_count++
    if (resource !== undefined && resource !== null && !resourceIdentities.has(resource))
      resourceIdentities.set(resource, resourceIdentities.size + 1)
    const record = {
      id,
      attempt,
      resource_present: resource !== undefined && resource !== null,
      resource_identity: resourceIdentities.get(resource) || null,
      entered: false,
      cleanup_item_entry: currentCleanupItem !== null,
      cleanup_scope_identity: currentCleanupItem
        ? cleanupScopes.findIndex(scope => scope.report === currentCleanupItem.reader) + 1
        : null,
      cleanup_item_id: currentCleanupItem?.id ?? null,
      original_api_invoked: false,
      fault_boundary: 'before_original_api_expression',
      returned: false,
      error: null
    }
    const ownership = snapshot()
    record.owner_myChart_null =
      ownership && Object.hasOwn(ownership, 'myChart') ? ownership.myChart === null : null
    record.owner_active_scope_null =
      ownership && Object.hasOwn(ownership, 'activeG2Scope')
        ? ownership.activeG2Scope === null
        : null
    injection.records.push(record)
    if (plan.throws === 'always' || attempt <= (plan.throws || 0)) {
      record.error = 'RESOURCE_BEFORE_EFFECT_SENTINEL'
      record.failure_sequence = resourceLedger.mark()
      record.registered_at_failure = resourceLedger.capture()
      throw sentinel
    }
    record.entered = true
    record.original_api_invoked = true
    try {
      const value = run()
      record.returned = true
      return value
    } catch (error) {
      record.error = error === sentinel ? 'RESOURCE_SENTINEL' : error.message
      throw error
    }
  }
  const isG2 = fixtureId === 'bar' || fixtureId === 'line'
  const sourceFixtureId = isG2
    ? 'map-polygon'
    : fixtures.fixtures[fixtureId]
    ? fixtureId
    : 'map-polygon'
  const fixture = lodash.cloneDeep(fixtures.fixtures[sourceFixtureId])
  if (isG2) {
    fixture.view_assignments.type = fixtureId
    fixture.view_assignments.id = 'g2-' + fixtureId
    fixture.response_assignments.type = fixtureId
    fixture.response_assignments.id = 'g2-' + fixtureId
    fixture.view_assignments['customAttr.tooltip.carousel'] = { enable: false }
    fixture.response_data.data = [{ value: 1 }]
  }
  const RealmError = vm.runInNewContext('Error')
  const sentinel = new RealmError('C2_RD_DESTROY_SENTINEL')
  let snapshot = () => ({ myChart: null, activeG2Scope: null })
  let sampling = false
  const sdkSamples = [],
    wrapperSamples = [],
    warnings = [],
    scopeResults = []
  const sample = object => ({
    object,
    current: snapshot().myChart,
    activeScope: snapshot().activeG2Scope
  })
  const geo = lodash.cloneDeep(
    fixtures.geojson[fixture.geo_ref?.split('/').at(-1)] || fixtures.geojson.polygon
  )
  const effects = [],
    trace = [],
    nodes = new Map()
  let current = true
  let armed = false
  let releaseDraw
  let drawOptions
  class Node {
    constructor(tag = 'div', text = '') {
      this.tag = tag
      if (tag === 'img') imageNodes.push(this)
      this.text = text
      this.children = []
      this.parent = null
      this.props = {}
      this.style = {}
      this.isRoot = false
    }
    get textContent() {
      return this.text + this.children.map(n => n.textContent).join('')
    }
    set textContent(value) {
      this.text = value
      this.children = []
    }
    appendChild(child) {
      child.remove()
      child.parent = this
      this.children.push(child)
      return child
    }
    setAttribute(key, value) {
      this.props[key] = value
    }
    getAttribute(key) {
      return this.props[key]
    }
    get classList() {
      return {
        contains: value => this.props.class?.split(' ').includes(value) || false,
        add: value => {
          this.props.class = ((this.props.class || '') + ' ' + value).trim()
        }
      }
    }
    querySelectorAll(selector) {
      return this.children
        .flatMap(n => [
          n.tag === selector || n.props.class?.split(' ').includes(selector.slice(1)) ? n : null,
          ...n.querySelectorAll(selector)
        ])
        .filter(Boolean)
    }
    getBBox() {
      return { x: 0, y: 0, width: this.textContent.length * 8, height: 14 }
    }
    get isConnected() {
      return this.isRoot || !!this.parent?.isConnected
    }

    get complete() {
      return imageComplete
    }
    get naturalWidth() {
      return 32
    }
    get naturalHeight() {
      return 32
    }
    decode() {
      return options.manualDecode
        ? new Promise(resolve => {
            decodeResolve = resolve
          })
        : Promise.resolve()
    }
    addEventListener(name, callback, eventOptions) {
      const capture = typeof eventOptions === 'boolean' ? eventOptions : !!eventOptions?.capture
      this.eventRegistrations ??= []
      if (
        !this.eventRegistrations.some(
          item =>
            item.name === name &&
            item.callback === callback &&
            item.capture === capture &&
            item.active
        )
      ) {
        const registration = { name, callback, capture, active: true }
        this.eventRegistrations.push(registration)
        resourceLedger.register(
          registration,
          'dom-listener',
          { name, capture },
          () => registration.active
        )
      }
      this.events ??= new Map()
      this.events.set(name, callback)
    }
    removeEventListener(name, callback, eventOptions) {
      const capture = typeof eventOptions === 'boolean' ? eventOptions : !!eventOptions?.capture
      this.eventRemovalAttempts ??= []
      this.eventRemovalAttempts.push({ name, callback, capture })
      for (const registration of this.eventRegistrations || [])
        if (
          registration.name === name &&
          registration.callback === callback &&
          registration.capture === capture
        )
          resourceLedger.attempt(registration, 'dom-listener')
      if (this.tag === 'img') {
        imageRemovals.push({ name, callback })
        if (imageFaultArmed && options.imageRemoveFailure && imageRemovals.length === 1)
          throw sentinel
      }
      for (const registration of this.eventRegistrations || [])
        if (
          registration.name === name &&
          registration.callback === callback &&
          registration.capture === capture
        )
          registration.active = false
      const remaining = (this.eventRegistrations || []).filter(
        item => item.name === name && item.active
      )
      if (remaining.length) this.events?.set(name, remaining.at(-1).callback)
      else this.events?.delete(name)
    }
    get clientWidth() {
      return 640
    }
    get clientHeight() {
      return 360
    }
    get offsetWidth() {
      return 640
    }
    get offsetHeight() {
      return 360
    }
    get childNodes() {
      return this.children
    }
    focus() {
      uiEffects.focus_calls++
    }
    get parentNode() {
      return this.parent
    }
    get attributes() {
      return this.props
    }
    getRenderBounds() {
      return { width: 100, height: 100, min: [0, 0], max: [100, 100] }
    }
    getBoundingClientRect() {
      return { width: 640, height: 360, x: 0, y: 60, left: 0, right: 640, top: 60, bottom: 420 }
    }
    querySelector(selector) {
      return (
        this.children.find(n => n.props.class?.split(' ').includes(selector.slice(1))) ||
        this.children.map(n => n.querySelector(selector)).find(Boolean)
      )
    }
    contains(node) {
      return node === this || this.children.some(child => child.contains(node))
    }
    closest(selector) {
      if (this.tag === selector || this.props.class?.split(' ').includes(selector.slice(1)))
        return this
      return this.parent?.closest(selector) || null
    }
    remove() {
      if (this.parent) this.parent.children = this.parent.children.filter(n => n !== this)
      this.parent = null
    }
  }
  const renderer = Vue.createRenderer({
    createElement: tag => new Node(tag),
    createText: text => new Node('#text', text),
    createComment: text => new Node('#comment', text),
    setText: (n, text) => {
      n.text = text
    },
    setElementText: (n, text) => {
      if (armed && fault === 'vue') throw new Error('fixture:vue')
      n.text = text
      n.children = []
    },
    insert: (n, parent, anchor) => {
      n.remove()
      n.parent = parent
      const i = parent.children.indexOf(anchor)
      parent.children.splice(i < 0 ? parent.children.length : i, 0, n)
    },
    remove: n => n.remove(),
    parentNode: n => n.parent,
    nextSibling: n => n.parent?.children[n.parent.children.indexOf(n) + 1],
    patchProp: (n, key, old, value) => {
      n.props[key] = value
      if (key === 'id') nodes.set(value, n)
    }
  })
  const store = storeHarness.dv
  if (!store.canvasStyleData.component)
    store.setCanvasStyle({
      ...store.canvasStyleData,
      dashboard: store.canvasStyleData.dashboard || {},
      component: { seniorStyleSetting: { pagerColor: '#ffffff', pagerSize: 14 } }
    })
  const g2Instances = []
  const layers = [],
    plots = [],
    dots = [],
    scenes = []
  let host
  const resizeCallbacks = []
  class Events {
    constructor() {
      this.events = new Map()
      this.destroyed = false
      this.destroyCount = 0
      resourceLedger.register(
        this,
        'sdk-instance',
        { constructor: this.constructor.name },
        () => !this.destroyed
      )
    }
    on(key, callback) {
      if (key.includes(' ')) {
        key.split(' ').forEach(k => this.on(k, callback))
        return this
      }
      const a = this.events.get(key) || []
      const registration = { callback, once: false }
      a.push(registration)
      resourceLedger.register(registration, 'sdk-listener', { key }, () =>
        (this.events.get(key) || []).includes(registration)
      )
      this.events.set(key, a)
      return this
    }
    once(key, callback) {
      const a = this.events.get(key) || []
      const registration = { callback, once: true }
      a.push(registration)
      resourceLedger.register(registration, 'sdk-listener', { key }, () =>
        (this.events.get(key) || []).includes(registration)
      )
      this.events.set(key, a)
      return this
    }
    off(key, callback) {
      if (key.includes(' ')) {
        key.split(' ').forEach(k => this.off(k, callback))
        return this
      }
      for (const registration of this.events.get(key) || [])
        if (registration.callback === callback) resourceLedger.attempt(registration, 'sdk-listener')
      this.events.set(
        key,
        (this.events.get(key) || []).filter(x => x.callback !== callback)
      )
      return this
    }
    emit(key, ...args) {
      for (const x of [...(this.events.get(key) || [])]) {
        if (x.once) this.off(key, x.callback)
        x.callback(...args)
      }
    }
    destroy() {
      resourceLedger.attempt(this, 'sdk-instance')
      if (sampling && (scenes.includes(this) || plots.includes(this) || g2Instances.includes(this)))
        sdkSamples.push(sample(this))
      this.destroyCount++
      this.destroyed = true
      this.emit('destroy')
      trace.push('destroy')
      this.events.clear()
    }
  }
  class Layer extends Events {
    constructor(options = {}) {
      super()
      this.options = options
      layers.push(this)
      if (!manualReady) setTimeout(() => this.emit('inited'), 3)
    }
    source(data, options = {}) {
      this.sourceOption = { data: lodash.cloneDeep(data), ...lodash.cloneDeep(options) }
      return this
    }
  }
  for (const key of [
    'size',
    'shape',
    'color',
    'style',
    'active',
    'animate',
    'select',
    'filter',
    'scale',
    'texture'
  ])
    Layer.prototype[key] = function (...args) {
      this[key + 'Args'] = args
      return this
    }
  class Scene extends Events {
    constructor() {
      super()
      this.loaded = fault !== 'scene-wait'
      this.layers = []
      scenes.push(this)
      this.map = new Events()
      const sceneHost = host
      Object.assign(this.map, {
        getContainer: () => sceneHost,
        getCanvasContainer: () => sceneHost,
        _canvasContainer: { lastElementChild: { style: {} } },
        keyboard: { disable: noop },
        fitBounds: noop,
        getZoom: () => 7,
        getCenter: () => ({ lng: 113.5, lat: 22.5 })
      })
    }
    addLayer(layer) {
      trace.push('addLayer')
      this.layers.push(layer)
    }
    getLayers() {
      return this.layers
    }
    async removeAllLayer() {
      for (const layer of [...this.layers]) layer.destroy()
      this.layers = []
    }
    setPitch() {
      return undefined
    }
    setMapStyle() {
      return undefined
    }
    setZoomAndCenter() {
      return undefined
    }
    lngLatToContainer([lng, lat]) {
      return { x: 80 + (lng - 112.5) * 240, y: 300 - (lat - 21.5) * 100 }
    }
    getMapService() {
      return this.map
    }
  }
  class Plot extends Events {
    destroy() {
      super.destroy()
      this.scene.destroy()
    }
    constructor(container, options) {
      super()
      this.options = options
      this.source = { data: { dataArray: lodash.cloneDeep(options.source?.data || []) } }
      this.scene = new Scene()
      this.currentDistrictData = lodash.cloneDeep(geo)
      this.tooltip = { hideTooltip: noop }
      plots.push(this)
      if (!manualReady) setTimeout(() => this.emit('loaded'), 3)
    }
  }
  class Dot extends Events {
    constructor(options) {
      super()
      this.options = options
      this.tooltip = { hideTooltip: noop }
      dots.push(this)
      if (!manualReady)
        setTimeout(() => {
          this.emit('add')
          this.emit('loaded')
        }, 3)
    }
    addToScene(scene) {
      trace.push('dot.addToScene')
      this.scene = scene
      this.addHadListeners =
        (this.events.get('add') || []).length > 0 && (this.events.get('loaded') || []).length > 0
      return this
    }
  }
  const instance = null
  let callbackFault = fault === 'callback'
  const completedCallback = () => {
    trace.push('callback')
    if (callbackFault) {
      callbackFault = false
      throw new Error('fixture:map_callback')
    }
  }
  const mapStore = {
    mapKeyLoaded: true,
    mapKey: { mapType: 'amap', key: '', securityCode: '' },
    mapCache: { 156: geo }
  }
  class G2Chart extends Events {
    constructor() {
      super()
      this.containerNode =
        [...nodes.values()].find(node => node.props.id?.startsWith('container-')) || host
      g2Instances.push(this)
      if (materialized.features.tiled) {
        const view = new Node('div')
        view.props.class = 'view'
        const foreign = new Node('foreignObject')
        const legend = new Node('div')
        legend.props.class = 'dataease-tiled-legend'
        legend.style.transform = 'translate(-50%, -50%)'
        const plot = new Node('rect')
        plot.props.class = 'plot'
        plot.style.pointerEvents = 'auto'
        view.appendChild(foreign)
        foreign.appendChild(legend)
        view.appendChild(plot)
        this.getContainer().appendChild(view)
      }
      this.navigators = materialized.features.paginated
        ? [0, 1].map(() => ({
            attributes: { orientation: 'vertical' },
            totalPages: 2,
            currPage: 0,
            parentNode: {},
            getContainer: () => host,
            goTo() {
              return { finished: Promise.resolve() }
            }
          }))
        : []
      this.elements = [
        { field: 'first', city: '北京', value: 1 },
        { field: 'second', city: '北京', value: 2 }
      ].map((data, index) => {
        const node = new Node('rect')
        node.markType = materialized.chart.type === 'bar' ? 'interval' : 'point'
        node.__data__ = {
          data,
          points: [
            [index * 50, 0],
            [index * 50 + 20, 100]
          ]
        }
        return node
      })
      this.sliderTarget = new Node('slider-handle')
      this.slider = {
        onDragEnd: () => trace.push('slider-drag-end'),
        getElementsByClassName: () => [this.sliderTarget]
      }
    }
    async render() {
      if (options.stall === 'layout')
        await new Promise(resolve => {
          releaseDraw = resolve
        })
      this.emit('layout')
      return undefined
    }
    emit(key, ...args) {
      super.emit(key, ...args)
      if (key === 'element:highlight') {
        const background = new Node('rect')
        background.props.x = 0
        this.getContainer().appendChild(background)
        this.nativeBackground = background
      }
    }
    getCanvasElement() {
      return null
    }
    getContainer() {
      return this.containerNode || host
    }
    async forceFit() {
      return undefined
    }
    options(value) {
      if (value) this.spec = value
      return this.spec || { children: [] }
    }
    facet = { timer: { stop: noop }, cancelScrollFrame: noop }
    getContext() {
      return {
        canvas: {
          document: {
            getElementsByClassName: name =>
              name === 'legend-category'
                ? [{ children: this.navigators }]
                : name === 'element'
                ? this.elements
                : name === 'element-background' && this.nativeBackground?.parent
                ? [this.nativeBackground]
                : name === 'slider' && materialized.features.slider_drag
                ? [this.slider]
                : []
          },
          getContextService: () => ({ getDomElement: () => host }),
          render: noop
        },
        views: []
      }
    }
  }
  const g2View = {
    library: materialized.library === 's2' ? 'S2' : 'g2',
    drawChart: drawOptions => {
      const instance = new G2Chart()
      if (materialized.features.adopted_carousel) configureRefreshSdk(instance, drawOptions.chart)
      if (options.stall === 'draw')
        return new Promise(resolve => {
          releaseDraw = () => resolve(instance)
        })
      if (
        materialized.features.adopted_carousel &&
        drawOptions.chart.customAttr?.tooltip?.carousel?.enable
      ) {
        const Carousel = moduleAt(
          path.join(root, 'src/views/chart/components/js/G2TooltipCarousel.ts')
        ).default
        new Carousel(instance, drawOptions.chart, drawOptions.chart.data?.data || [])
      }
      return instance
    },
    afterRender: async () => undefined,
    applyThemeFont: noop,
    optimizeLargeData: noop,
    updateData: async () => false
  }
  const helper = {
    listenerTooltipShow: noop,
    applyG2TiledLegend: value => value,
    installG2AssistLineVisibility: () => noop,
    installG2TiledLegendStateAdapter: () => noop,
    installG2SliderAdapter: () => noop,
    installG2SideLegendPaginationAdapter: () => noop,
    replayG2TiledLegendSelection: noop
  }
  const documentListeners = new Map()
  const documentPort = {
    addEventListener(name, callback) {
      const registration = { name, callback, active: true }
      localResources.listeners.push(registration)
      resourceLedger.register(
        registration,
        'document-listener',
        { name },
        () => registration.active
      )
      documentListeners.set(name, callback)
    },
    removeEventListener(name, callback) {
      for (const registration of localResources.listeners)
        if (registration.name === name && registration.callback === callback) {
          resourceLedger.attempt(registration, 'document-listener')
          registration.active = false
        }
      if (documentListeners.get(name) === callback) documentListeners.delete(name)
    },
    querySelectorAll: () => [],
    createElement: () => ({
      innerHTML: '',
      textContent: '',
      querySelectorAll: () => [],
      isEqualNode(other) {
        return this.innerHTML === other.innerHTML
      },
      get value() {
        return this.innerHTML
      }
    })
  }
  const tinyPort =
    kind === 'rich-text' ? await createTinyManagerPort({ eventPort: documentPort }) : null
  if (tinyPort) {
    source_refs.push(...tinyPort.source_refs)
    const tinyVuePath =
      'core/core-frontend/node_modules/@tinymce/tinymce-vue/lib/es2015/main/ts/components/Editor.js'
    const tinyVueSource = await fs.readFile(path.join(repository, tinyVuePath), 'utf8')
    assert.ok(
      /onBeforeUnmount[\s\S]*?getTinymce\(\)\.remove\(vueEditor\)/.test(tinyVueSource),
      'TINY_VUE_MANAGER_UNMOUNT_ANCHOR'
    )
    source_refs.push({
      path: tinyVuePath,
      sha256: sha(tinyVueSource),
      anchor: 'onBeforeUnmount/getTinymce().remove(vueEditor)'
    })
  }
  let vendorOwnerPhase = 'not_set'
  const Editor = Vue.defineComponent({
    props: ['init', 'id', 'modelValue', 'disabled'],
    setup(props) {
      const createEditor = () => {
        const body = {
          innerHTML: '',
          isConnected: true,
          getBoundingClientRect: () => ({ width: 640, height: 360 }),
          querySelectorAll: () => [],
          addEventListener: documentPort.addEventListener,
          removeEventListener: documentPort.removeEventListener
        }
        const editor = new Events()
        Object.assign(editor, {
          id: props.id,
          editorManager: tinyPort.manager,
          removed: false,
          initialized: false,
          getBody: () => body,
          getDoc: () => documentPort,
          getContent: () => body.innerHTML,
          dom: { select: () => [] },
          selection: { getNode: () => body, select: noop },
          insertContent: noop,
          setContent(html) {
            uiEffects.content_writes++
            body.innerHTML = html
            if (options.stall !== 'content') this.emit('SetContent', { content: html })
          },
          remove() {
            if (this.removed) return
            this.removed = true
            this.emit('remove')
            body.isConnected = false
            this.editorManager.remove(this)
          },
          destroy() {
            this.remove()
          }
        })
        return editor
      }
      let editor = createEditor()
      tinyPort.manager.add(editor)
      props.init.setup(editor)
      replaceEditor = () => {
        tinyPort.withPhase('tiny-vue-replace-manager', () => tinyPort.manager.remove(editor))
        const replacement = createEditor()
        tinyPort.manager.add(replacement)
        editor = replacement
        props.init.setup(replacement)
        return replacement
      }
      Vue.onMounted(() => {
        if (options.stall !== 'editor') {
          editor.initialized = true
          editor.emit('init')
        }
      })
      Vue.onBeforeUnmount(() =>
        tinyPort.withPhase('tiny-vue-unmount-manager', () => tinyPort.manager.remove(editor))
      )
      return () => Vue.h('div', { id: props.id })
    }
  })
  const editorSideEffects = new Set([
    'tinymce/tinymce',
    'tinymce/models/dom',
    'tinymce/themes/silver',
    'tinymce/icons/default',
    'tinymce-i18n/langs6/zh-Hans.js',
    'tinymce/themes/silver/theme',
    'tinymce/plugins/code',
    'tinymce/plugins/advlist',
    'tinymce/plugins/autolink',
    'tinymce/plugins/link',
    'tinymce/plugins/image',
    'tinymce/plugins/lists',
    'tinymce/plugins/charmap',
    'tinymce/plugins/media',
    'tinymce/plugins/wordcount',
    'tinymce/plugins/table',
    'tinymce/plugins/directionality',
    'tinymce/plugins/nonbreaking',
    'tinymce/plugins/pagebreak',
    './plugins'
  ])
  function configureRefreshSdk(instance, chart) {
    const api = moduleAt(
      path.join(root, 'src/views/chart/components/js/panel/types/impl/g2-data-refresh.ts')
    )
    const chartName = chart.type
    const classFile = path.join(
      root,
      'src/views/chart/components/js/panel/charts/g2',
      chartName,
      chartName + '.ts'
    )
    const classSource = require('node:fs').readFileSync(classFile, 'utf8')
    source_refs.push({
      path: path.relative(repository, classFile),
      sha256: sha(classSource),
      anchor: 'constructor registration'
    })
    const parsed = ts.createSourceFile(classFile, classSource, ts.ScriptTarget.Latest, true)
    let constructor
    const find = node => {
      if (ts.isConstructorDeclaration(node)) constructor = node
      ts.forEachChild(node, find)
    }
    find(parsed)
    const registration = constructor.body.statements.find(node => ts.isIfStatement(node))
    const registrationCode = ts.transpileModule(
      'const selected=function(name){' + registration.getText(parsed) + '};',
      { compilerOptions: { target: ts.ScriptTarget.ES2022 } }
    ).outputText
    new Function('registerChartRefreshAdapter', registrationCode + ';return selected')(
      api.registerChartRefreshAdapter
    ).call({}, chartName)
    const baseFile = path.join(root, 'src/views/chart/components/js/panel/types/impl/g2.ts')
    const baseSource = require('node:fs').readFileSync(baseFile, 'utf8')
    source_refs.push({
      path: path.relative(repository, baseFile),
      sha256: sha(baseSource),
      anchor: 'configureDataRefresh'
    })
    const ast = ts.createSourceFile(baseFile, baseSource, ts.ScriptTarget.Latest, true)
    let method
    const visit = node => {
      if (ts.isMethodDeclaration(node) && node.name?.getText(ast) === 'configureDataRefresh')
        method = node
      ts.forEachChild(node, visit)
    }
    visit(ast)
    const marks =
      chartName === 'bar' ? [{ type: 'interval' }] : [{ type: 'line' }, { type: 'point' }]
    const spec = { type: 'view', children: marks, data: chart.data.data }
    const owner = { name: chartName, refreshCharts: new WeakMap() }
    const configure = new Function(
      ...Object.keys(api),
      'cloneDeep',
      'return function(instance,chart,options)' + method.body.getText(ast)
    )(...Object.values(api), lodash.cloneDeep)
    configure.call(owner, instance, chart, spec)
    instance.options(spec)
    sdk_capability_setup.push({
      chart_type: chartName,
      incremental_enabled: api.isInstanceDataRefreshEnabled(instance),
      unsupported_reason: api.getRefreshUnsupportedReason(
        chart,
        api.getChartRefreshAdapter(chartName)
      )
    })
  }
  const cache = new Map()
  function moduleAt(filename, extractName) {
    const cacheKey = filename + (extractName ? '#' + extractName : '')
    if (cache.has(cacheKey)) return cache.get(cacheKey)
    const source = require('node:fs').readFileSync(filename, 'utf8')
    source_refs.push({ path: path.relative(repository, filename), sha256: sha(source) })
    let contents = filename.endsWith('.vue')
      ? compileScript(parse(source).descriptor, {
          id: 'finite-disposal-witness',
          inlineTemplate: true
        }).content
      : source
    if (extractName) {
      const ast = parseAst(source, { sourceType: 'module', plugins: ['typescript'] })
      const declaration = ast.program.body.find(
        node =>
          node.type === 'ExportNamedDeclaration' &&
          node.declaration?.declarations?.some(item => item.id.name === extractName)
      )
      assert.ok(declaration, 'LOCAL_EXPORT_NOT_FOUND:' + extractName)
      const cleanupImports = ast.program.body.filter(
        node =>
          node.type === 'ImportDeclaration' &&
          node.source.value === '@/custom-component/filter-copy/mvp-filter-paste-cleanup'
      )
      assert.equal(cleanupImports.length, 1, 'EXTRACTED_CLEANUP_IMPORT_ANCHOR:' + extractName)
      contents =
        cleanupImports.map(node => source.slice(node.start, node.end)).join('\n') +
        '\n' +
        source.slice(declaration.start, declaration.end)
    }
    if (
      Object.values(files).some(file => filename === path.join(root, file)) &&
      kind !== 'indicator'
    ) {
      const ast = parseAst(contents, { sourceType: 'module', plugins: ['typescript'] })
      const exposed = []
      const visit = node => {
        if (!node || typeof node !== 'object') return
        if (
          node.type === 'CallExpression' &&
          node.callee?.name === '__expose' &&
          node.arguments[0]?.type === 'ObjectExpression'
        )
          exposed.push(node.arguments[0])
        for (const [key, value] of Object.entries(node)) {
          if (['loc', 'start', 'end'].includes(key)) continue
          if (Array.isArray(value)) value.forEach(visit)
          else if (value && typeof value === 'object') visit(value)
        }
      }
      visit(ast)
      // 仅在AST唯一定位的实际expose对象插入只读getter，原SFC所有字节保持次序。
      if (exposed.length !== 1) throw new Error('HARNESS_EXPOSE_ANCHOR_NOT_UNIQUE')
      const at = exposed[0].start + 1
      contents =
        contents.slice(0, at) +
        {
          g2: 'get __c2Snapshot() { return { myChart, activeG2Scope, chartComponentUnmounted, g2RenderQueue,mapPasteInstance,mapPasteReady,cancelMapPreparation,finishG2Schedule,currentResizeCleanup,resizeCleanupReports,mapTimer,g2Timer,preparedComponentCleanup } },',
          s2: 'get __c2Snapshot(){return {myChart,chartComponentUnmounted,cancelS2Wait,strictS2Render,resizeObserver,timer,scrollTimer,renderChartResolvers}},',
          'rich-text':
            'get __c2Snapshot(){return {richAlive,richEditor,editorWaiters,documentCleanups,paragraphTimer,pendingPreparationFailure,fieldChannel}},',
          'picture-group':
            'get __c2Snapshot(){return {pictureAlive,cancelImageWait,carouselTimer,innerRefreshTimer}},'
        }[kind] +
        contents.slice(at)
    }
    if (filename === path.join(root, files['rich-text']))
      contents = instrumentNamedTimers(contents, options.namedTimerIds)
    if (options.holdComponentAfterMapReady && filename.endsWith('ChartComponentG2Plot.vue')) {
      const anchor = '        resolve()\n      } catch (error)'
      assert.equal(contents.split(anchor).length, 2, 'MAP_COMPONENT_GATE_ANCHOR')
      contents = contents.replace(anchor, '        await __controlledComponentGate()\n' + anchor)
    }
    contents = instrumentProductionCatches(
      instrumentMapOwnerInspection(instrumentCleanupInspection(contents, filename), filename),
      filename
    )
    const instrumented = instrumentExpressions(contents, filename, injection.planned)
    contents = instrumented.contents
    for (const site of instrumented.sites) {
      const raw_anchor_lines = []
      let cursor = source.indexOf(site.anchor)
      while (cursor >= 0) {
        raw_anchor_lines.push(source.slice(0, cursor).split('\n').length)
        cursor = source.indexOf(site.anchor, cursor + site.anchor.length)
      }
      injection.sites.push({
        ...site,
        path: path.relative(repository, site.path),
        source_sha256: sha(source),
        offset_basis: filename.endsWith('.vue') ? 'compileScript原SFC脚本' : '原模块脚本',
        raw_anchor_lines
      })
    }
    const code = ts.transpileModule(contents.replaceAll('import.meta.env.DEV', 'false'), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 }
    }).outputText
    const m = { exports: {} }
    cache.set(cacheKey, m.exports)
    const importModule = spec => {
      if (['@turf/centroid', 'crypto-js'].includes(spec)) return require(spec)
      if (spec === '@antv/dom-util/esm/create-dom')
        return { default: () => new Node(), __esModule: true }
      if (spec === '@antv/l7plot-component/dist/esm/legend/category/constants')
        return { CONTAINER_TPL: '', ITEM_TPL: '', LIST_CLASS: '', VALUE_CLASS: '' }
      if (spec === 'vue') return Vue
      if (spec === '@tinymce/tinymce-vue') return { default: Editor, __esModule: true }
      if (spec === 'tinymce/tinymce')
        return {
          default: {
            get: (...args) => tinyPort.manager.get(...args),
            remove: (...args) => tinyPort.manager.remove(...args),
            init: () => {
              uiEffects.editor_inits++
              return Promise.resolve([])
            }
          },
          __esModule: true
        }
      if (editorSideEffects.has(spec)) return {}
      if (spec.endsWith('/appearance'))
        return { useAppearanceStoreWithOut: () => ({ fontList: [], setCurrentFont: noop }) }
      if (spec.endsWith('/utils/url'))
        return { formatDataEaseBi: x => x, getResourceBaseUrl: () => '' }
      if (spec.endsWith('/form/util')) return { guid: () => key }
      if (spec.endsWith('/common/common_table'))
        return {
          mappingColorCustom: (value, defaultValue, field) => ({
            color:
              field.conditions.find(item => item.term === 'default')?.url ||
              field.conditions[0]?.url ||
              ''
          })
        }
      if (spec.endsWith('/eventBus'))
        return { default: storeHarness.port.emitter, __esModule: true }
      if (spec.endsWith('/imgUtils')) return { imgUrlTrans: x => x }
      if (spec.endsWith('/resourceImageCache'))
        return { waitForResourceImages: async () => undefined }
      if (spec === '@antv/g2')
        return { ChartEvent: { AFTER_RENDER: 'afterrender', BEFORE_RENDER: 'beforerender' } }
      if (spec === 'lodash-es') return lodash
      if (spec === 'pinia') {
        assert.equal(typeof Vue.storeToRefs, 'function', 'REAL_PINIA_EXPORT_REQUIRED')
        return { storeToRefs: Vue.storeToRefs }
      }
      if (spec.endsWith('/js/panel'))
        return {
          default: {
            getChartView: (render, type) => {
              if (type === 'bar' || type === 'line' || materialized.library === 's2') return g2View
              const n = mapClasses[type]
              if (!n) throw new Error('fixture:unknown-map-type')
              return new (moduleAt(
                path.join(root, 'src/views/chart/components/js/panel/charts/map/' + n[0] + '.ts')
              )[n[1]])()
            }
          },
          __esModule: true
        }
      if (spec.endsWith('/useI18n')) return { useI18n: () => ({ t: value => value }) }
      if (spec.endsWith('/dvMain')) return { dvMainStoreWithOut: () => store }
      if (spec.endsWith('/snapshot')) return { snapshotStoreWithOut: () => storeHarness.snapshot }
      if (spec.endsWith('/user')) return { useUserStoreWithOut: () => storeHarness.user }
      if (spec.endsWith('/modules/map')) return { useMapStoreWithOut: () => mapStore }
      if (spec.endsWith('/modules/app')) return { useAppStoreWithOut: () => ({}) }
      if (spec.endsWith('/useEmitt'))
        return {
          useEmitt: option => {
            const emitter = storeHarness.port.emitter
            if (option) {
              emitter.on(option.name, option.callback)
              Vue.onBeforeUnmount(() => emitter.off(option.name, option.callback))
            }
            return { emitter }
          }
        }
      if (spec.endsWith('/api/chart'))
        return {
          getData: async () => {
            effects.push(['query'])
            if (!before) throw new Error('fixture:unexpected-query')
            return lodash.cloneDeep(response)
          }
        }
      if (spec.endsWith('/api/map'))
        return {
          getCustomGeoArea: () => {
            throw new Error('fixture:unexpected-custom-geo-query')
          }
        }
      if (spec.endsWith('/sysParameter'))
        return {
          queryMapKeyApi: () => {
            throw new Error('fixture:unexpected-key-query')
          }
        }
      if (spec.endsWith('/utils/utils'))
        return {
          getLocale: () => 'zh-CN',
          deepCopy: lodash.cloneDeep,
          isMobile: () => false,
          isISOMobile: () => false
        }
      if (spec.endsWith('/canvasUtils'))
        return { isDashboard: () => true, isTabCanvas: () => false, trackBarStyleCheck: noop }
      if (spec.endsWith('/canvasStyle'))
        return { recursionTransObj: noop, customAttrTrans: {}, customStyleTrans: {} }
      if (spec === '@antv/s2') return { S2Event: { LAYOUT_AFTER_RENDER: 'layout' } }
      if (spec === 'element-plus-secondary')
        return { ElMessage: { error: noop, warning: noop }, ElPagination: { render: () => null } }
      if (spec.endsWith('/types/impl/s2')) return { S2ChartView: class {} }
      if (spec.endsWith('/js/formatter') || spec === '../../../formatter')
        return { valueFormatter: value => String(value) }
      if (spec.endsWith('/js/util') || spec === '../../../util')
        return {
          parseJson: value => (typeof value === 'string' ? JSON.parse(value) : value),
          flow:
            (...steps) =>
            (chart, options, context, thisArg) =>
              steps.reduce((o, f) => f.call(thisArg, chart, o, context), options),
          hexColorToRGBA: value => value,
          getGeoJsonFile: async id => {
            if (id !== '156') throw new Error('fixture:unexpected-geo-id')
            trace.push('getGeoJsonFile')
            return lodash.cloneDeep(geo)
          }
        }
      if (spec.endsWith('/common_antv'))
        return {
          configAxisTitleOverflowTooltip: noop,
          installG2SliderAdapter: (...args) =>
            moduleAt(commonFile, 'installG2SliderAdapter').installG2SliderAdapter(...args),
          toLinearGradient: x => x,
          getMapCenter: () => [113.5, 22.5],
          getMapStyle: () => 'normal',
          getMapScene: options.realScene
            ? (...args) =>
                vm.runInNewContext(mapSceneCode, {
                  CUSTOM_TILE_MAP_TYPE: 'customTile',
                  isCustomOnlineMapScene: () => false,
                  Scene,
                  mapRendering: noop,
                  mapRendered: noop,
                  getMapObject: () => ({})
                })(...args)
            : async () => new Scene(),
          mapRendering: noop,
          mapRendered: completedCallback,
          qqMapRendered: completedCallback,
          configL7Zoom: noop,
          configL7PlotZoom: noop,
          configL7Label: () => ({ field: '_DE_LABEL_' }),
          configL7Tooltip: () => ({ showComponent: false }),
          configL7Style: () => ({}),
          configL7Legend: () => ({}),
          handleGeoJson: noop,
          bindMapHoverTooltipRefresh: noop,
          substitute: text => text,
          configEmptyDataStyle: noop
        }
      if (spec.endsWith('/tooltip-carousel'))
        return { configCarouselTooltip: noop, escapeTooltipHtml: value => value }
      if (spec === '@antv/l7-scene') return { Scene }
      if (spec === '@antv/l7-layers' || spec === '@antv/l7')
        return {
          LineLayer: Layer,
          PointLayer: Layer,
          HeatmapLayer: Layer,
          LayerPopup: class {},
          Popup: class {}
        }
      if (spec === '@antv/l7plot' || spec === '@antv/l7plot/dist/esm/plots/choropleth')
        return { Dot, Choropleth: Plot }
      if (spec.endsWith('/G2TooltipCarousel'))
        return moduleAt(path.join(root, 'src/views/chart/components/js/G2TooltipCarousel.ts'))
      if (spec === './chart-refresh-mock') return { createChartRefreshMock: () => undefined }
      if (
        new Set([
          '@/components/visualization/ViewTrackBar.vue',
          '@/views/chart/components/views/components/ChartError.vue',
          '@/views/chart/components/views/components/ChartEmptyInfo.vue'
        ]).has(spec)
      )
        return { default: { render: () => null }, __esModule: true }
      if (spec.endsWith('/barUtil'))
        return {
          listenerTooltipShow: noop,
          getTooltipDisplayMode: () => 'carousel',
          getTooltipWrapper: () => host,
          getThemeContrastColor: () => '#000',
          switchTooltipWrapperHost: noop,
          TOOLTIP_HOVER_LEAVE_EVENT: 'tooltip-hover-leave'
        }
      if (spec.endsWith('/impl/g2')) return { G2ChartView: class {} }
      const resolved = spec.startsWith('@/')
        ? path.join(root, 'src', spec.slice(2))
        : spec.startsWith('.')
        ? path.resolve(path.dirname(filename), spec)
        : null
      if (resolved) {
        const full = path.extname(resolved)
          ? resolved
          : require('node:fs').existsSync(resolved + '/index.ts')
          ? resolved + '/index.ts'
          : resolved + '.ts'
        if (require('node:fs').existsSync(full)) return moduleAt(full)
      }
      throw Error('UNKNOWN_RENDERER_IMPORT:' + spec + ' FROM:' + filename)
    }
    vm.runInNewContext(`(function(require,module,exports){${code}\n})`, {
      Error: RealmError,
      performance,
      ChartEvent: { AFTER_RENDER: 'afterrender', BEFORE_RENDER: 'beforerender' },
      Element: Node,
      queueMicrotask: observedQueueMicrotask,
      getComputedStyle: node => ({
        width: String(node.clientWidth),
        height: String(node.clientHeight)
      }),
      __resourceInvoke: invokeResource,
      __s049CaptureMapRefreshReader: (parent, reader) => {
        assert.equal(typeof reader, 'function', 'MAP_REFRESH_ACTUAL_REPORT_READER')
        mapRefreshReaders.push({ parent, reader })
        return reader
      },
      __s049ObserveMapRefreshOwner: (parent, child, owner, weakMapScope) => {
        if (child) {
          assert.equal(child, weakMapScope, 'MAP_REFRESH_ACTUAL_WEAKMAP_SCOPE')
          assert.ok(owner, 'MAP_REFRESH_ACTUAL_OWNER')
          assert.equal(mapRefreshReaders.filter(record => record.parent === parent).length, 1)
          mapRefreshOwners.push({ parent, child, owner })
        }
        return child
      },
      __s049ObserveMapComponentReport: (parent, readers, report) => {
        mapComponentReports.push({ parent, readers: [...readers], report })
        return report
      },
      __s049CaptureCleanupScope: scope => {
        cleanupScopes.push(scope)
        return scope
      },
      __s049ObserveProductionError: (site, error) => {
        productionErrors.push({ site, error })
      },
      __s049ObserveCleanupTransition: transition => cleanupTransitions.push(transition),
      __s049ObserveCleanupItemEntry: (reader, item, run) => {
        const previous = currentCleanupItem
        currentCleanupItem = { reader, id: item.id }
        try {
          return run()
        } finally {
          currentCleanupItem = previous
        }
      },
      __resourceTimer: scheduleNamed,
      __controlledComponentGate: () => options.componentGate?.() || Promise.resolve(),
      console: {
        ...console,
        warn: (...args) => warnings.push(args),
        error: (...args) => trace.push(['error', ...args])
      },
      setTimeout: schedule,
      clearTimeout: cancel,
      setInterval: scheduleInterval,
      clearInterval: cancelInterval,
      requestAnimationFrame: fn => schedule(fn, 0),
      cancelAnimationFrame: cancel,
      window: {
        AMap: {},
        setTimeout: schedule,
        clearTimeout: cancel,
        innerHeight: 900,
        innerWidth: 1200,
        getSelection: () => ({
          removeAllRanges() {
            uiEffects.selection_changes++
          },
          addRange() {
            uiEffects.selection_changes++
          }
        })
      },
      document: {
        getElementById: id => nodes.get(id),
        ...documentPort,
        createRange: () => {
          uiEffects.range_calls++
          return { setStart: noop, collapse: noop }
        },
        createElementNS: (ns, tag) => new Node(tag)
      },
      SVGSVGElement: class {},
      ResizeObserver: class {
        constructor(callback) {
          resizeCallbacks.push(callback)
          this.disconnectCount = 0
          localResources.observers.push(this)
          resourceLedger.register(this, 'observer', {}, () => this.disconnectCount === 0)
        }
        observe() {
          return undefined
        }
        disconnect() {
          resourceLedger.attempt(this, 'observer')
          this.disconnectCount = (this.disconnectCount || 0) + 1
          return undefined
        }
      },
      IntersectionObserver: class {
        constructor(callback) {
          this.callback = callback
          this.disconnectCount = 0
          localResources.observers.push(this)
          resourceLedger.register(this, 'observer', {}, () => this.disconnectCount === 0)
        }
        observe(target) {
          this.target = target
          return undefined
        }
        disconnect() {
          resourceLedger.attempt(this, 'observer')
          this.disconnectCount = (this.disconnectCount || 0) + 1
          return undefined
        }
      },
      Node
    })(importModule, m, m.exports)
    return m.exports
  }
  const component = moduleAt(path.join(root, files[kind])).default
  const base = moduleAt(
    path.join(root, 'src/views/chart/components/editor/util/chart.ts')
  ).BASE_VIEW_CONFIG
  const hydration = []
  const prepare_inputs = []
  const hydration_sources = [
    {
      ...source_refs.find(ref => ref.path.endsWith('/editor/util/chart.ts')),
      anchor: 'BASE_VIEW_CONFIG'
    },
    {
      path: path.relative(repository, fileURLToPath(import.meta.url)),
      sha256: sha(await fs.readFile(fileURLToPath(import.meta.url))),
      anchor: 'hydrateData封闭字段默认表'
    }
  ]
  if (
    mapClasses[materialized.chart.type] ||
    ['g2', 'rich-text', 'picture-group'].includes(materialized.library)
  )
    hydration_sources.push({
      path: path.relative(repository, path.join(artifact, 'UiC234ConcreteFixtures-r001.json')),
      sha256: sha(await fs.readFile(path.join(artifact, 'UiC234ConcreteFixtures-r001.json'))),
      source_fixture_id: sourceFixtureId,
      materialized_selector: materialized.selector
    })
  function hydrateData(value) {
    const defaults = lodash.defaultsDeep(
      mapClasses[materialized.chart.type] ||
        ['rich-text', 'picture-group'].includes(materialized.library)
        ? lodash.cloneDeep(fixture.response_data)
        : {},
      {
        fields: materialized.fields || [],
        sourceFields: materialized.fields || [],
        data: [{ city: '北京', value: 1 }],
        tableRow: [],
        series: [{ data: [1] }]
      }
    )
    if (materialized.features.adopted_carousel)
      defaults.data = [
        { field: 'first', city: '北京', value: 1 },
        { field: 'second', city: '北京', value: 2 }
      ]
    defaults.fields = materialized.fields || []
    defaults.sourceFields = materialized.fields || []
    const result = fillMissing(lodash.cloneDeep(value || {}), defaults, hydration, 'response.data')
    return result
  }
  function hydrateInput(input) {
    if (options.hydrate === false || input.kind !== 'queried') return input
    const response = fillMissing(
      lodash.cloneDeep(input.response),
      lodash.cloneDeep(view),
      hydration,
      'response'
    )
    response.data = hydrateData(input.response.data)
    return { ...input, response }
  }
  function observeInput(input) {
    const hydrated = hydrateInput(input)
    prepare_inputs.push({
      input: lodash.cloneDeep(hydrated),
      sha256: canonicalSha(hydrated),
      added_keys: [...new Set(hydration)],
      sources: hydration_sources
    })
    return hydrated
  }
  const fixtureViewDefaults = {}
  if (
    mapClasses[materialized.chart.type] ||
    ['g2', 'rich-text', 'picture-group'].includes(materialized.library)
  ) {
    for (const [field, value] of Object.entries(fixture.view_assignments)) {
      lodash.set(fixtureViewDefaults, field, lodash.cloneDeep(value))
    }
  }
  const view = fillMissing(
    providedBinding?.current.value.view || lodash.cloneDeep(materialized.chart),
    fixtureViewDefaults,
    hydration,
    'view'
  )
  fillMissing(view, lodash.cloneDeep(base), hydration, 'view')
  if (materialized.features.assist && !lodash.has(materialized.chart, 'senior.assistLineCfg')) {
    view.senior.assistLineCfg = {
      assistLine: [
        { followField: true, field: '0', name: 'fixed', color: '#ff0000', lineType: 'solid' }
      ]
    }
    hydration.push('view.senior.assistLineCfg')
  }
  if (materialized.features.tiled) {
    view.customStyle.legend.displayMode = 'tile'
    view.customStyle.legend.show = true
  }
  if (materialized.features.adopted_carousel) {
    view.customAttr.tooltip.show = true
    view.customAttr.tooltip.carousel = { enable: true, stayTime: 2, intervalTime: 1 }
    hydration.push('view.customAttr.tooltip.carousel')
  }
  const response = lodash.cloneDeep(view)
  response.data = hydrateData(materialized.prepared_data)
  const elementDefaults = ['rich-text', 'picture-group'].includes(materialized.library)
    ? lodash.cloneDeep(fixture.element)
    : { propValue: { textValue: '', urlList: [] }, actionSelection: {} }
  delete elementDefaults.id
  const element = fillMissing(
    providedBinding?.current.value.element || { id: 'element' },
    elementDefaults,
    hydration,
    'element'
  )
  const binding = providedBinding || {
    current: Vue.shallowRef({ phase: 'candidate', view, element })
  }
  const mount = ({ binding: mountBinding = binding, key: mountKey = key, wrapDefinition } = {}) => {
    fillMissing(mountBinding.current.value.view, lodash.cloneDeep(view), hydration, 'mount.view')
    fillMissing(
      mountBinding.current.value.element,
      lodash.cloneDeep(element),
      hydration,
      'mount.element'
    )
    host = new Node()
    host.isRoot = true
    let vueError = null
    const app = renderer.createApp(wrapDefinition ? wrapDefinition(component) : component, {
      ...options.mountProps,
      pasteBinding: mountBinding,
      view: mountBinding.current.value.view,
      element: mountBinding.current.value.element,
      suffixId: mountKey
    })
    options.configureApp?.(app, component)
    app.config.errorHandler = error => {
      vueError = error
    }
    app.config.warnHandler = noop
    app.provide('chartExtRequest', Vue.shallowRef({}))
    const proxy = storeHarness.scope.mount(app, host)
    snapshot = () => proxy.__c2Snapshot
    armed = true
    let mounted = true
    return {
      definition: component,
      mount,
      namedTimerControls: {
        onRegistered: callback => {
          onNamedTimerRegistered = callback
        },
        armFailure(id) {
          const record = namedTimers.find(record => record.id === id)
          assert.ok(record?.timer, 'NAMED_TIMER_FAULT_TARGET_NOT_REGISTERED:' + id)
          targetResources.set(id, record.timer)
          injectionArmed = true
        },
        snapshot: () =>
          namedTimers.map(({ timer, ...record }) => ({
            ...record,
            pending: localResources.timers.has(timer)
          }))
      },
      uiEffects,
      editorControls: { replace: () => replaceEditor?.() },
      imageControls: {
        wait() {
          imageComplete = false
        },
        nodes: imageNodes,
        removals: imageRemovals,
        armCleanup() {
          imageFaultArmed = true
        },
        complete() {
          imageComplete = true
        },
        fire(name) {
          return imageNodes.at(-1)?.events?.get(name)?.()
        },
        releaseDecode() {
          decodeResolve?.()
        }
      },
      localResources,
      resourceLedger,
      get cleanupReports() {
        return [...cleanupReports, ...[...cleanupReportReaders].map(read => read())]
      },
      cleanupScheduling,
      cleanupTransitions: () =>
        cleanupTransitions.map(transition => ({
          ...transition,
          scope_identity:
            cleanupScopes.findIndex(scope => scope.report === transition.scope_reader) + 1
        })),
      setVendorOwnerPhase: phase => {
        vendorOwnerPhase = phase
        tinyPort?.setPhase(phase)
      },
      currentVendorOwnerPhase: () => tinyPort?.phase() ?? vendorOwnerPhase,
      tinyManagerObservations: () =>
        tinyPort && {
          events: tinyPort.events,
          registry: tinyPort.registry(),
          extracted_method_sha256: tinyPort.extracted_method_sha256,
          framework: '实际Tiny Vue卸载调用形状；完整Tiny Vue/浏览器仍待独立运行'
        },
      tinyEditorIdentity: editor => tinyPort?.identity(editor) ?? null,
      productionErrors: () =>
        productionErrors.map(({ site, error }) => ({
          site,
          name: error?.name,
          message: error?.message,
          stack: error?.stack,
          cause: error?.cause && {
            name: error.cause.name,
            message: error.cause.message,
            stack: error.cause.stack
          },
          original_error: error?.originalError && {
            name: error.originalError.name,
            message: error.originalError.message,
            stack: error.originalError.stack
          }
        })),
      cleanupScopeStates: () =>
        cleanupScopes.map((scope, index) => ({
          scope_identity: index + 1,
          report: scope.report(),
          items: scope.__cleanupItems,
          state: scope.__cleanupState
        })),
      injection,
      sliderRegistrations: () =>
        g2Instances.map(instance => ({
          target: instance.sliderTarget,
          callback: instance.sliderTarget.eventRegistrations?.find(
            item => item.name === 'pointerdown' && item.active
          )?.callback,
          capture: true
        })),
      carouselControls: {
        visible() {
          for (const observer of localResources.observers)
            if (observer.callback && observer.target)
              observer.callback([
                { target: observer.target, isIntersecting: true, intersectionRatio: 1 }
              ])
        },
        state() {
          const Carousel = moduleAt(
            path.join(root, 'src/views/chart/components/js/G2TooltipCarousel.ts')
          ).default
          const current = Carousel.getInstanceByContainerId(
            [...nodes.keys()].find(id => id.startsWith('container-'))
          )
          if (current && !observedCarouselOwners.includes(current))
            observedCarouselOwners.push(current)
          return current
            ? {
                type: current.chart.type,
                visible: current.chartIsVisible,
                timers: { ...current.timers },
                selection_frames: current.columnSelectionFrameIds.length,
                background_present: !!current.carouselBackground,
                scroll_cancel_present: typeof current.cancelTooltipScroll === 'function'
              }
            : null
        },
        hover() {
          ;[...nodes.values()]
            .find(node => node.props.id?.startsWith('container-'))
            ?.events?.get('mouseleave')?.()
        },
        scroll() {
          documentListeners.get('scroll')?.({ target: host })
        }
      },
      startCarousel: () => {
        const Carousel = moduleAt(
          path.join(root, 'src/views/chart/components/js/G2TooltipCarousel.ts')
        ).default
        for (const instance of g2Instances) {
          const container = instance.getContainer().props.id
          Carousel.getInstanceByContainerId(container)?.resume(true)
        }
      },
      startSliderDrag: () => {
        for (const instance of g2Instances)
          instance.sliderTarget.events?.get('pointerdown')?.({ pointerType: 'mouse' })
      },
      armInjection: () => {
        injectionArmed = true
      },
      disarmInjection: () => {
        injectionArmed = false
      },
      component: proxy,
      observations: {
        trace,
        effects,
        sdkSamples,
        wrapperSamples,
        warnings,
        hydration,
        hydration_sources,
        prepare_inputs,
        timer_schedule_ms,
        bundle_identity,
        sdk_capability_setup
      },
      source_refs,
      proxy,
      snapshot,
      sentinel,
      sdkSamples,
      wrapperSamples,
      warnings,
      scopeResults,
      g2Instances,
      setSampling: () => {
        sampling = true
      },
      instrument: (object, label, throws = false) => {
        const original = object.destroy
        let entries = 0
        object.destroy = function (...args) {
          entries++
          wrapperSamples.push({ ...sample(object), label })
          sdkCleanupEntries.push({
            target: object,
            label,
            item_id: currentCleanupItem?.id ?? null,
            scope_identity: currentCleanupItem
              ? cleanupScopes.findIndex(scope => scope.report === currentCleanupItem.reader) + 1
              : null
          })
          if (throws) throw sentinel
          return original.apply(this, args)
        }
        return () => entries
      },
      cleanupErrorObservations: () =>
        cleanupScopes
          .map((scope, index) => ({
            scope_identity: index + 1,
            api: 'CleanupScope.errors()',
            errors: scope.errors(),
            report: scope.report()
          }))
          .filter(observation => observation.errors.length),
      sdkCleanupObservations: targets => {
        const entries = sdkCleanupEntries.filter(entry => targets.includes(entry.target))
        const targetedPlans = injection.records.filter(record =>
          targets.includes(targetResources.get(record.id))
        )
        const bindings = [
          ...entries,
          ...targetedPlans.map(record => ({
            scope_identity: record.cleanup_scope_identity,
            item_id: record.cleanup_item_id
          }))
        ].filter(entry => entry.scope_identity && entry.item_id)
        const unique = [
          ...new Map(
            bindings.map(binding => [binding.scope_identity + '/' + binding.item_id, binding])
          ).values()
        ]
        return unique.map(binding => {
          const targetScope = cleanupScopes[binding.scope_identity - 1]
          const mapOwners = mapRefreshOwners.filter(record => record.child === targetScope)
          const mapReaders = mapOwners.map(
            record => mapRefreshReaders.find(value => value.parent === record.parent).reader
          )
          const componentHistory = mapComponentReports.filter(record =>
            record.readers.some(reader => mapReaders.includes(reader))
          )
          const componentOwners = [
            ...new Map(componentHistory.map(record => [record.parent, record])).values()
          ]
          const ownerReports = [
            ...observedCompositeScopes
              .filter(scope => scope.__cleanupScopeObjects?.includes(targetScope))
              .map(scope => scope.cleanupReport()),
            ...componentOwners.map(record => record.report)
          ]
          return {
            scope_identity: binding.scope_identity,
            item_id: binding.item_id,
            report: cleanupScopes[binding.scope_identity - 1].report(),
            owner_reports: ownerReports,
            component_report_sources: componentOwners.flatMap(component =>
              mapOwners.map(owner => {
                const reader = mapRefreshReaders.find(record => record.parent === owner.parent)
                return {
                  component_parent_scope_identity: cleanupScopes.indexOf(component.parent) + 1,
                  refresh_parent_scope_identity: cleanupScopes.indexOf(owner.parent) + 1,
                  child_scope_identity: binding.scope_identity,
                  original_reader_absorbed: component.readers.includes(reader.reader),
                  owner_report_index: ownerReports.indexOf(component.report)
                }
              })
            ),
            owner_report_history: componentHistory.map(record => ({
              parent_scope_identity: cleanupScopes.indexOf(record.parent) + 1,
              report: record.report
            })),
            ownership_edges: mapOwners.map(record => ({
              parent_scope_identity: cleanupScopes.indexOf(record.parent) + 1,
              child_scope_identity: binding.scope_identity,
              actual_weakmap_owner: targets.includes(record.owner),
              parent_report: record.parent.report(),
              component_parent_scope_identities: componentOwners.map(
                component => cleanupScopes.indexOf(component.parent) + 1
              )
            })),
            sdk_entries: entries.filter(
              entry =>
                entry.scope_identity === binding.scope_identity && entry.item_id === binding.item_id
            ).length,
            injected_attempts: targetedPlans.filter(
              entry =>
                entry.cleanup_scope_identity === binding.scope_identity &&
                entry.cleanup_item_id === binding.item_id
            ).length
          }
        })
      },
      observeScope: scope => {
        if (!observedCompositeScopes.includes(scope)) observedCompositeScopes.push(scope)
        const original = scope.dispose
        if (typeof scope.cleanupReport === 'function')
          cleanupReportReaders.add(() => scope.cleanupReport())
        scope.dispose = observeCleanupCallback(original, result => {
          scopeResults.push(result)
          if (typeof scope.cleanupReport === 'function') cleanupReports.push(scope.cleanupReport())
        })
      },
      proxy,
      resize: (width = 900, height = 700) =>
        resizeCallbacks[0]([{ borderBoxSize: [{ inlineSize: width, blockSize: height }] }]),
      setStall: value => {
        options.stall = value
      },
      targetResource: id => targetResources.get(id),
      targetRetention: (id, observed) => {
        const target = targetResources.get(id)
        const paths = Object.entries(observed)
          .filter(([, value]) => target != null && value === target)
          .map(([key]) => key)
        if (target != null && observed.activeG2Scope?.instance === target)
          paths.push('activeG2Scope.instance')
        for (const [key, scope] of observed.documentCleanups || [])
          if (scope.__retainedCleanupCallbacks.includes(target))
            paths.push('documentCleanups.' + key)
        for (const carousel of observedCarouselOwners) {
          if (carousel.columnSelectionFrameIds.includes(target))
            paths.push('carousel.columnSelectionFrameIds')
          if (target != null && carousel.carouselBackground === target)
            paths.push('carousel.carouselBackground')
        }
        const plan = injection.planned.find(plan => plan.id === id)
        const roles = plan?.report_roles || plan?.producer_roles || []
        const failedItems = cleanupScopes.flatMap(scope => {
          const report = scope.report()
          return report.items
            .filter(
              item =>
                item.firstErrorCode &&
                roles.some(role =>
                  role.endsWith(':') ? item.id.startsWith(role) : item.id === role
                )
            )
            .map(item => ({
              ...item,
              retained: scope.__cleanupItems.find(raw => raw.id === item.id)?.retained
            }))
        })
        if (failedItems.length === 1 && failedItems[0].retained)
          paths.push('actualCleanupScope.' + failedItems[0].id)
        const firstFailure =
          failedItems.length === 1
            ? cleanupTransitions.find(
                transition =>
                  transition.id === failedItems[0].id &&
                  transition.retained &&
                  transition.report.items.some(
                    item =>
                      item.id === transition.id &&
                      item.attempts === 1 &&
                      item.callEntered === false &&
                      item.completion === 'retryable_failed'
                  )
              )
            : null
        return {
          identity_observed: target != null,
          target_kind:
            typeof target === 'function' ? 'function' : target?.constructor?.name ?? null,
          target_terminal_observations: {
            native_timer_destroyed:
              typeof target?._destroyed === 'boolean' ? target._destroyed : null,
            timer_in_harness_pending_set: localResources.timers.has(target),
            interval_in_harness_pending_set: localResources.intervals.has(target),
            observer_disconnect_count:
              typeof target?.disconnectCount === 'number' ? target.disconnectCount : null
          },
          direct_owner_paths: paths,
          retained: paths.length ? true : 'not_observed',
          failed_cleanup_items: failedItems,
          first_failure_transition: firstFailure ?? null,
          retained_at_first_failure: firstFailure?.retained,
          nested_vendor_graph: 'not_observed'
        }
      },
      targetIsRetained: (id, observed) => {
        const target = targetResources.get(id)
        return (
          target !== undefined &&
          (Object.values(observed).includes(target) ||
            observed.activeG2Scope?.instance === target ||
            localResources.timers.has(target) ||
            [...(observed.documentCleanups?.values() || [])].some(scope =>
              scope.__retainedCleanupCallbacks.includes(target)
            ))
        )
      },
      legacyDraw: async chartObj => {
        const [file, name] = mapClasses[response.type]
        const handler = new (moduleAt(
          path.join(root, 'src/views/chart/components/js/panel/charts/map/' + file + '.ts')
        )[name])()
        const wrapper = await handler.drawChart({
          chartObj,
          container: [...nodes.keys()].find(n => n.startsWith('container-')),
          chart: { ...lodash.cloneDeep(response), data: lodash.cloneDeep(response.data) },
          action: {}
        })
        wrapper.render()
        return wrapper
      },
      layers,
      plots,
      dots,
      scenes,
      mapStore,
      view,
      response,
      binding: mountBinding,
      instance,
      trace,
      effects,
      host,
      drawOptions: () => drawOptions,
      releaseDraw: () => releaseDraw?.(),
      error: () => vueError,
      invalidate: () => {
        current = false
      },
      hydrateInput: observeInput,
      prepare: async (
        input = { kind: 'queried', request: view, response },
        isCurrent = () => current
      ) => {
        const ready = await proxy.prepareFilterPaste(observeInput(input), mountBinding, isCurrent)
        if (ready.ok && ready.handle && !ready.handle.__reportObserved) {
          const dispose = ready.handle.dispose
          Object.defineProperty(ready.handle, '__reportObserved', { value: true })
          if (typeof dispose.cleanupReport === 'function')
            cleanupReportReaders.add(() => dispose.cleanupReport())
          ready.handle.dispose = observeCleanupCallback(dispose, returned => {
            if (returned && typeof returned === 'object' && !Array.isArray(returned))
              cleanupReports.push(returned)
          })
        }
        return ready
      },
      unmount: () => {
        if (mounted) {
          mounted = false
          app.unmount()
        }
      }
    }
  }
  return options.deferMount ? { definition: component, mount, source_refs } : mount()
}

export { sleep, root, artifact }

export async function installVendorMethod(object, adapter, evidence, outcome, observation = {}) {
  assert.ok(object, 'VENDOR_OBJECT_NOT_CREATED')
  const filename = path.join(repository, evidence.method_source.path)
  const source = await fs.readFile(filename, 'utf8')
  assert.equal(sha(source), evidence.method_source.sha256, 'VENDOR_METHOD_SOURCE_DRIFT')
  const ast = ts.createSourceFile(filename, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS)
  let node
  const visit = value => {
    if (
      !node &&
      ((adapter === 'tinymce' &&
        ts.isVariableDeclaration(value) &&
        value.name.getText(ast) === 'remove$1' &&
        value.initializer?.getText(ast).includes('editor.removed = true')) ||
        (adapter !== 'tinymce' &&
          ts.isMethodDeclaration(value) &&
          value.name?.getText(ast) === 'destroy'))
    )
      node = value
    ts.forEachChild(value, visit)
  }
  visit(ast)
  assert.ok(node, 'VENDOR_METHOD_ANCHOR_NOT_FOUND:' + adapter)
  const records = {
    entries: 0,
    body_entries: 0,
    returns: 0,
    errors: [],
    inner_calls: [],
    entry_events: [],
    owner_phase: 'not_set',
    call_depth: 0,
    sentinel: Error('VENDOR_INNER_SENTINEL')
  }
  const seam =
    name =>
    (...args) => {
      records.inner_calls.push(name)
      if (outcome === 'partial-internal-throw' && records.inner_calls.length === 1)
        throw records.sentinel
      return args[0]
    }
  let method
  if (adapter === 's2-sdk') {
    method = new Function(
      'S2Event',
      'removeOffscreenCanvas',
      'return function destroy()' + node.body.getText(ast)
    )({ LAYOUT_DESTROY: 'layout-destroy' }, seam('offscreen-canvas'))
    Object.assign(object, {
      destroyed: false,
      restoreOverscrollBehavior: seam('restore-overscroll'),
      emit: seam('emit'),
      stickyHeaderController: { destroy: seam('sticky') },
      facet: { ...object.facet, destroy: seam('facet') },
      hdAdapter: { destroy: seam('hd-adapter') },
      interaction: { destroy: seam('interaction') },
      store: { clear: seam('store') },
      destroyTooltip: seam('tooltip'),
      clearCanvasEvent: seam('canvas-event'),
      unmountSheetInstance: seam('unmount-sheet'),
      container: { destroy: seam('container') }
    })
  } else if (adapter === 'tinymce') {
    assert.ok(
      typeof object.editorManager?.remove === 'function' &&
        typeof object.editorManager?.get === 'function',
      'TINY_REAL_MANAGER_PORT_REQUIRED'
    )
    const remove = new Function(
      'isNonNullable',
      'DOM$8',
      'fireRemove',
      'restoreOriginalStyles',
      'fireDetach',
      'safeDestroy',
      'return (' + node.initializer.getText(ast) + ')'
    )(
      value => value !== null && value !== undefined,
      { remove: seam('dom-remove') },
      seam('fire-remove'),
      seam('styles'),
      seam('detach'),
      value => value?.destroy?.()
    )
    method = function () {
      return remove(this)
    }
    Object.assign(object, {
      removed: false,
      destroyed: false,
      getElement: () => null,
      save: seam('save'),
      unbindAllNativeEvents: seam('unbind'),
      getContainer: () => ({}),
      destroy() {
        records.inner_calls.push('tail-destroy')
        this.destroyed = true
      }
    })
  } else if (adapter === 'g2-sdk') {
    method = new Function(
      'event_1',
      'runtime_1',
      'utils_2',
      'return function destroy()' + node.body.getText(ast)
    )(
      { ChartEvent: { BEFORE_DESTROY: 'before-destroy', AFTER_DESTROY: 'after-destroy' } },
      { destroy: seam('runtime-destroy') },
      { REMOVE_FLAG: 'remove', removeContainer: seam('container-remove') }
    )
    Object.assign(object, {
      emit: seam('emit'),
      _unbindAutoFit: seam('unbind-auto-fit'),
      _reset: seam('reset'),
      _context: {},
      _container: { remove: true }
    })
  } else if (adapter === 'l7plot') {
    const Base = class {
      off() {
        seam('off')()
      }
    }
    const Vendor = new Function('Base', 'return class extends Base{' + node.getText(ast) + '}')(
      Base
    )
    method = Vendor.prototype.destroy
    Object.assign(object, {
      removeScaleControl: seam('scale-control'),
      removeZoomControl: seam('zoom-control'),
      removeLayerMenuControl: seam('layer-control'),
      removeLegendControl: seam('legend-control'),
      tooltip: { destroy: seam('tooltip') },
      scene: { destroy: seam('scene-destroy') }
    })
  } else if (adapter === 'l7-scene') {
    method = new Function('setTimeout', 'return function destroy()' + node.body.getText(ast))(
      setTimeout
    )
    Object.assign(object, {
      inited: true,
      resizeDetector: { removeListener: seam('resize-detector') },
      pickingService: { destroy: seam('picking') },
      layerService: { destroy: seam('layer') },
      interactionService: { destroy: seam('interaction') },
      controlService: { destroy: seam('control') },
      markerService: { destroy: seam('marker') },
      fontService: { destroy: seam('font') },
      iconService: { destroy: seam('icon') },
      rendererService: { destroy: seam('async-renderer') },
      removeAllListeners: seam('listeners'),
      map: { destroy: seam('map') },
      $container: {
        removeChild: seam('canvas-remove'),
        parentNode: { removeChild: seam('container-remove') }
      },
      emit: seam('emit')
    })
  } else throw Error('UNKNOWN_VENDOR_ADAPTER:' + adapter)
  const key = adapter === 'tinymce' ? 'remove' : 'destroy'
  object[key] = function (...args) {
    records.entries++
    const bodyEntered = adapter !== 'tinymce' || this.removed !== true
    if (bodyEntered) records.body_entries++
    const event = {
      entry: records.entries,
      owner_phase: observation.ownerPhase?.() ?? records.owner_phase,
      depth: records.call_depth + 1,
      object_identity: observation.identity?.(this) ?? null,
      object_id: this.id ?? null,
      removed_guard_at_entry: adapter === 'tinymce' ? this.removed : null,
      body_entered: bodyEntered,
      returned: false,
      error: null
    }
    records.entry_events.push(event)
    records.call_depth++
    try {
      const result = method.apply(this, args)
      records.returns++
      event.returned = true
      return result
    } catch (error) {
      records.errors.push(error)
      event.error = error === records.sentinel ? 'VENDOR_INNER_SENTINEL' : error.message
      throw error
    } finally {
      records.call_depth--
    }
  }
  return {
    records,
    source_refs: [
      {
        path: evidence.method_source.path,
        sha256: sha(source),
        anchor: adapter === 'tinymce' ? 'remove$1' : 'destroy'
      }
    ]
  }
}

export async function loadG2Scope(kind = 'g2') {
  const relative =
    kind === 'map'
      ? 'core/core-frontend/src/views/chart/components/js/panel/charts/map/filter-paste-ready.ts'
      : 'core/core-frontend/src/views/chart/components/views/components/g2-render-attempt.ts'
  const cleanupPath =
    'core/core-frontend/src/custom-component/filter-copy/mvp-filter-paste-cleanup.ts'
  const sourceRefs = []
  const sources = new Map()
  for (const name of [relative, cleanupPath]) {
    const source = await fs.readFile(path.join(repository, name), 'utf8')
    sources.set(name, source)
    sourceRefs.push({ path: name, sha256: sha(source) })
  }
  const cache = new Map()
  const scheduling = { scheduled: 0, executed: 0, pending: 0 }
  const cleanupScopes = []
  const cleanupTransitions = []
  const observedQueueMicrotask = callback => {
    scheduling.scheduled++
    scheduling.pending++
    queueMicrotask(() => {
      try {
        callback()
      } finally {
        scheduling.executed++
        scheduling.pending--
      }
    })
  }
  const load = name => {
    if (cache.has(name)) return cache.get(name).exports
    if (!sources.has(name)) throw Error('UNKNOWN_SCOPE_MODULE:' + name)
    const observed = instrumentCleanupInspection(sources.get(name), name)
    const compiled = ts.transpileModule(observed, {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 }
    }).outputText
    const module = { exports: {} }
    cache.set(name, module)
    vm.runInNewContext('(function(module,exports,require){' + compiled + '\n})', {
      Error,
      setTimeout,
      clearTimeout,
      queueMicrotask: observedQueueMicrotask,
      __s049CaptureCleanupScope: scope => {
        cleanupScopes.push(scope)
        return scope
      },
      __s049ObserveCleanupTransition: transition => cleanupTransitions.push(transition),
      __s049ObserveCleanupItemEntry: (_reader, _item, run) => run()
    })(module, module.exports, spec => {
      if (spec === '@/custom-component/filter-copy/mvp-filter-paste-cleanup')
        return load(cleanupPath)
      if (spec === '@/store/modules/map')
        return {
          useMapStoreWithOut: () => {
            throw Error('MAP_STORE_UNUSED_BOUNDARY_CALLED')
          }
        }
      throw Error('UNKNOWN_SCOPE_IMPORT:' + spec)
    })
    return module.exports
  }
  return {
    api: load(relative),
    cleanup_api: load(cleanupPath),
    source_refs: sourceRefs,
    scheduling,
    cleanupTransitions: () => cleanupTransitions.map(transition => ({ ...transition })),
    cleanupScopeStates: () =>
      cleanupScopes.map(scope => ({
        report: scope.report(),
        items: scope.__cleanupItems,
        state: scope.__cleanupState
      }))
  }
}
