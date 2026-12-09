import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { createHash } from 'node:crypto'
import path from 'node:path'
const frontend = path.resolve('core/core-frontend')
const require = createRequire(path.join(frontend, 'package.json'))
const ts = require('typescript')
const relative = 'src/views/chart/components/js/panel/charts/map/label-layout.ts'
const bytes = await readFile(path.join(frontend, relative), 'utf8')
const ast = ts.createSourceFile(relative, bytes, ts.ScriptTarget.Latest, true)
const declaration = ast.statements.find(node => ts.isFunctionDeclaration(node) && node.name?.text === 'attachMapLabels')
assert.ok(declaration)
const code = ts.transpileModule(declaration.getText(ast).replace(/^export\s+/, ''), { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText
const calls = []
const element = tag => ({ tag, style: {}, classList: { add() {} }, setAttribute() {}, appendChild() {}, remove() { calls.push(tag + '-remove') } })
const doc = { createElementNS: (_ns, tag) => element(tag) }
const host = { appendChild() {}, clientWidth: 100, clientHeight: 100 }
const map = { getContainer: () => host, on(name) { calls.push('map-on-' + name) }, off(name) { calls.push('map-off-' + name) } }
let fail = true
const scene = { map, on(name) { calls.push('scene-on-' + name) }, off(name) { calls.push('scene-off-' + name); if (fail) throw Error('CONTROLLED_SCENE_OFF_FAILURE') } }
class Observer { observe() { calls.push('observe') } disconnect() { calls.push('disconnect') } }
const attach = new Function('NS', 'document', 'ResizeObserver', 'requestAnimationFrame', 'cancelAnimationFrame', code + '\nreturn attachMapLabels')('svg-ns', doc, Observer, () => 1, () => calls.push('cancel-frame'))
const cleanup = attach(scene, [], { fontSize: 12, color: '#000', fullDisplay: false })
const setupCalls = [...calls]
calls.length = 0
assert.throws(cleanup, /CONTROLLED_SCENE_OFF_FAILURE/)
fail = false
cleanup()
assert.deepEqual(calls, ['scene-off-destroy'])
const report = { schema_version: 's049_independent_label_cleanup_probe_v1', producer: '/root/s049_pre_review', execution_verdict: 'ok', fingerprint: 'MAP_LABEL_DESTROYED_GATE_SKIPS_OBSERVER_LISTENERS_SVG_AND_RETRY', source: { path: 'core/core-frontend/' + relative, sha256: createHash('sha256').update(bytes).digest('hex') }, setup_calls: setupCalls, cleanup_calls: calls, observer_disconnect_count: 0, map_off_count: 0, svg_remove_count: 0, second_cleanup_returned_normally: true, evidence_layer: 'exact production attachMapLabels function AST compiled; explicit empty-label DOM/scene seams; no real browser/SDK', cleanup: { globals_modified: false, timers_created: 0, native_observers_created: 0, production_modified: false } }
await writeFile(new URL('./map-label-result-r001.json', import.meta.url), JSON.stringify(report, null, 2) + '\n')
console.log(JSON.stringify({ execution: 'ok', fingerprint: report.fingerprint }))
