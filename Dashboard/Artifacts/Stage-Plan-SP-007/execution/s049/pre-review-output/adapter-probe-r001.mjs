import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import path from 'node:path'
import { createHash } from 'node:crypto'
const frontend = path.resolve('core/core-frontend')
const require = createRequire(path.join(frontend, 'package.json'))
const ts = require('typescript')
const rows = []
const sourceRefs = []
async function source(relative) {
  const file = path.join(frontend, relative)
  const code = await readFile(file, 'utf8')
  sourceRefs.push({ path: 'core/core-frontend/' + relative, sha256: createHash('sha256').update(code).digest('hex') })
  return { code, ast: ts.createSourceFile(file, code, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS) }
}
function find(ast, predicate) {
  let result
  function visit(node) {
    if (!result && predicate(node)) result = node
    if (!result) ts.forEachChild(node, visit)
  }
  visit(ast)
  assert.ok(result, 'REAL_METHOD_NOT_FOUND')
  return result
}
{
  const { ast } = await source('node_modules/@antv/s2/esm/sheet-type/spread-sheet.js')
  const method = find(ast, node => ts.isMethodDeclaration(node) && node.name?.getText(ast) === 'destroy')
  const destroy = new Function('S2Event', 'removeOffscreenCanvas', 'return function destroy() ' + method.body.getText(ast))({ LAYOUT_DESTROY: 'layout-destroy' }, () => {})
  const calls = []
  let fail = true
  const sheet = {
    destroyed: false,
    restoreOverscrollBehavior() { calls.push('restoreOverscrollBehavior'); if (fail) throw Error('CONTROLLED_FIRST_INNER_FAILURE') },
    emit() { calls.push('emit') },
    facet: { destroy() { calls.push('facet-destroy') } },
    destroyTooltip() { calls.push('tooltip') }, clearCanvasEvent() { calls.push('canvas-event') },
    unmountSheetInstance() { calls.push('unmount-sheet') },
    container: { destroy() { calls.push('container-destroy') } }
  }
  assert.throws(() => destroy.call(sheet), /CONTROLLED_FIRST_INNER_FAILURE/)
  fail = false
  destroy.call(sheet)
  assert.equal(sheet.destroyed, true)
  assert.deepEqual(calls, ['restoreOverscrollBehavior'])
  rows.push({ id: 'S049-REVIEW-S2-PARTIAL-DESTROY', execution_verdict: 'ok', fingerprint: 'RETRY_RETURNS_WITHOUT_RELEASING_REMAINING_S2_RESOURCES', calls, destroyed: sheet.destroyed, second_call_returned_normally: true, facet_destroy_count: 0, container_destroy_count: 0, evidence_layer: 'installed @antv/s2 2.7.2 exact destroy method extracted by AST; controlled inner resource seams; no SDK construction or browser' })
}
{
  const { ast } = await source('node_modules/tinymce/tinymce.js')
  const declaration = find(ast, node => ts.isVariableDeclaration(node) && node.name.getText(ast) === 'remove$1' && node.initializer?.getText(ast).includes('editor.removed = true'))
  const remove = new Function('return (' + declaration.initializer.getText(ast) + ')')()
  const calls = []
  let fail = true
  const editor = {
    removed: false, destroyed: false,
    getBody() { calls.push('getBody'); return null }, getElement() { calls.push('getElement'); return null },
    unbindAllNativeEvents() { calls.push('unbind'); if (fail) throw Error('CONTROLLED_UNBIND_FAILURE') }
  }
  assert.throws(() => remove(editor), /CONTROLLED_UNBIND_FAILURE/)
  fail = false
  remove(editor)
  assert.equal(editor.removed, true)
  assert.equal(editor.destroyed, false)
  assert.deepEqual(calls, ['getBody', 'getElement', 'unbind'])
  rows.push({ id: 'S049-REVIEW-TINYMCE-PARTIAL-REMOVE', execution_verdict: 'ok', fingerprint: 'REMOVED_FLAG_PREVENTS_RETRY_AFTER_PARTIAL_REMOVE', calls, removed: true, destroyed: false, second_call_returned_normally: true, evidence_layer: 'installed TinyMCE exact remove function extracted by AST; controlled editor boundary; no editor construction or DOM' })
}
const report = { schema_version: 's049_independent_adapter_probe_v1', producer: '/root/s049_pre_review', rows, sourceRefs, cleanup: { globals_modified: false, sdk_instances_created: 0, timers_created: 0, files_written: ['adapter-probe-r001.mjs', 'adapter-result-r001.json'], production_modified: false } }
await writeFile(new URL('./adapter-result-r001.json', import.meta.url), JSON.stringify(report, null, 2) + '\n')
console.log(JSON.stringify({ execution: 'ok', probes: rows.length, fingerprints: rows.map(row => row.fingerprint) }))
