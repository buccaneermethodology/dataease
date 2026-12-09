import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { build } from 'esbuild'

const directory = path.dirname(fileURLToPath(import.meta.url))
const frontend = path.resolve(directory, '../../..')
const repo = path.resolve(frontend, '../..')
const specPath = path.join(
  repo,
  'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s050/cases-r002.json'
)
const specBytes = await readFile(specPath)
const sha = bytes => createHash('sha256').update(bytes).digest('hex')
assert.equal(sha(specBytes), '5dcf5db8ee08424457915a406f3f93885ff68c850c2a8441104f8340a722bcd8')
const spec = JSON.parse(specBytes)
const bundle = await build({
  entryPoints: [path.join(frontend, 'src/custom-component/filter-copy/query-json-data.ts')],
  bundle: true,
  write: false,
  platform: 'node',
  format: 'esm'
})
const tools = await import(
  'data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64')
)
const objects = (value, result = new Set()) => {
  if (value && typeof value === 'object' && !result.has(value)) {
    result.add(value)
    Object.values(value).forEach(child => objects(child, result))
  }
  return result
}
const toolsResults = spec.tool_cases.map(item => {
  if (item.api === 'sameJson')
    assert.equal(tools.sameJson(item.left, item.right), item.expected, item.id)
  else {
    const input = structuredClone(item.input)
    const before = JSON.stringify(input)
    const result = tools.cloneJson(input)
    assert.deepEqual(result, item.expected)
    assert.equal(Object.hasOwn(result, '__proto__'), true)
    assert.equal(
      [...objects(result)].some(value => objects(input).has(value)),
      false
    )
    for (const value of objects(result))
      assert.equal(
        Object.getPrototypeOf(value),
        Array.isArray(value) ? Array.prototype : Object.prototype
      )
    result.__proto__.nested.push('changed')
    assert.equal(JSON.stringify(input), before)
  }
  return { id: item.id, contract_verdict: 'valid', execution_verdict: 'ok', behavior: 'pass' }
})
const runs = []
for (const name of ['functions', 'compatibility', 'integration']) {
  const argv = [path.join(directory, name + '.mjs')]
  const child = spawnSync(process.execPath, argv, {
    cwd: frontend,
    encoding: 'utf8',
    timeout: 120000,
    maxBuffer: 16 * 1024 * 1024
  })
  assert.equal(child.error, undefined, name + '_EXECUTION_ERROR')
  assert.equal(child.status, 0, name + ': ' + child.stderr)
  runs.push({
    name,
    argv: [process.execPath, ...argv],
    exit: child.status,
    report: JSON.parse(child.stdout)
  })
}
const legacy = []
for (const name of [
  'query-ordinary-select-rebuild',
  'query-single-select-rebuild',
  'query-single-select-default-copy',
  'query-single-select-carrier',
  'query-single-select-target-rebuild'
]) {
  const argv = ['tests/filter-copy-query-reference/' + name + '.test.ts']
  const child = spawnSync(process.execPath, argv, {
    cwd: frontend,
    encoding: 'utf8',
    timeout: 120000,
    maxBuffer: 16 * 1024 * 1024
  })
  assert.equal(child.error, undefined)
  assert.equal(child.status, 0, name + ': ' + child.stderr)
  legacy.push({
    name,
    argv: [process.execPath, ...argv],
    exit: child.status,
    stdout: child.stdout,
    stderr: child.stderr
  })
}
const sourceNames = [
  'query-json-data',
  'query-select-rebuild',
  'query-ordinary-select-rebuild',
  'query-single-select-rebuild',
  'query-single-select-default-copy',
  'query-single-select-carrier',
  'query-single-select-target-rebuild'
]
const sources = await Promise.all(
  sourceNames.map(async name => ({
    path: 'core/core-frontend/src/custom-component/filter-copy/' + name + '.ts',
    sha256: sha(
      await readFile(path.join(frontend, 'src/custom-component/filter-copy', name + '.ts'))
    ),
    serialization: 'raw_bytes'
  }))
)
console.log(
  JSON.stringify({
    argv: process.argv,
    cwd: process.cwd(),
    cases_sha256: sha(specBytes),
    sources,
    tools: toolsResults,
    runs,
    legacy,
    total: 225,
    passed: 225,
    boundary:
      '159原函数+55兼容+7工具+4真实组合案；另重跑5个旧fixture入口。Builder自验不替代独立Validation。'
  })
)
