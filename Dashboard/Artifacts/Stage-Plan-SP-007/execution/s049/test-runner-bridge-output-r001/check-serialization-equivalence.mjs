import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const output = path.dirname(fileURLToPath(import.meta.url))
const repo = path.resolve(output, '../../../../../..')
const require = createRequire(path.join(repo, 'core/core-frontend/package.json'))
const { parse } = require('@babel/parser')
const relative = 'core/core-frontend/tests/c2-refresh-disposal/check.mjs'
const oldSource = await readFile(path.join(output, 'baseline', relative), 'utf8')
const newSource = await readFile(path.join(repo, relative), 'utf8')
const before = parse(oldSource, { sourceType: 'module' })
const after = parse(newSource, { sourceType: 'module' })
let changedCalls = 0
function removePrettyArguments(node) {
  if (!node || typeof node !== 'object') return
  if (node.type === 'CallExpression' && node.callee.type === 'MemberExpression' &&
      node.callee.object.name === 'JSON' && node.callee.property.name === 'stringify' &&
      node.arguments.length === 3) {
    assert.equal(node.arguments[1].type, 'NullLiteral')
    assert.equal(node.arguments[2].value, 2)
    node.arguments = [node.arguments[0]]
    changedCalls++
  }
  for (const value of Object.values(node)) {
    if (Array.isArray(value)) value.forEach(removePrettyArguments)
    else removePrettyArguments(value)
  }
}
removePrettyArguments(before)
assert.equal(changedCalls, 1)
const omitted = new Set(['start', 'end', 'loc', 'extra', 'leadingComments', 'innerComments', 'trailingComments'])
function semanticAst(value) {
  if (Array.isArray(value)) return value.map(semanticAst)
  if (!value || typeof value !== 'object') return value
  return Object.fromEntries(Object.entries(value).filter(([key]) => !omitted.has(key)).map(([key, child]) => [key, semanticAst(child)]))
}
assert.deepEqual(semanticAst(before), semanticAst(after), 'UNEXPECTED_BRIDGE_LOGIC_CHANGE')
const filename = path.join(repo, 'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s049/test-builder-output-r002/bridge-before-r001/stdout')
const raw = await readFile(filename, 'utf8')
const report = JSON.parse(raw)
const compact = JSON.stringify(report) + '\n'
assert.deepEqual(JSON.parse(compact), report)
assert.equal(JSON.stringify(JSON.parse(compact)), JSON.stringify(report), 'FIELD_VALUE_OR_ORDER_DRIFT')
assert.equal(Buffer.byteLength(raw), 17600525)
assert.equal(Buffer.byteLength(compact), 8829885)
const result = {
  source_semantics: 'exactly one JSON.stringify call removes null/2; all remaining AST identical',
  changed_serialization_calls: changedCalls,
  same_before_object_all_fields_values_order_equal: true,
  before_pretty_bytes: Buffer.byteLength(raw),
  same_object_compact_bytes: Buffer.byteLength(compact),
  original_limit_bytes: 16777216,
  fields_removed: 0,
  fields_reordered: false,
  mapping_count: report.mapping_count,
  trace_count: report.trace_count,
  contract_version: report.contract_version
}
await writeFile(path.join(output, 'serialization-equivalence.json'), JSON.stringify(result, null, 2) + '\n')
console.log(JSON.stringify(result))
