import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { pathToFileURL } from 'node:url'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
const testDir = path.dirname(fileURLToPath(import.meta.url))
const frontendRoot = path.resolve(testDir, '../../..')
const repoRoot = path.resolve(frontendRoot, '../..')
const frozenRoot = path.join(repoRoot, 'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s050')
const repo = repoRoot
const frontend = path.join(repo, 'core/core-frontend')
const output = frozenRoot
const { build } = await import(
  pathToFileURL(path.join(frontend, 'node_modules/esbuild/lib/main.js')).href
)
const sha = value => createHash('sha256').update(value).digest('hex')
const specText = await readFile(path.join(output, 'cases-r002.json'), 'utf8')
const spec = JSON.parse(specText)
const fixtureText = await readFile(
  path.join(output, 'design-output-r001/fixtures-r001.json'),
  'utf8'
)
assert.equal(sha(fixtureText), spec.fixtures_sha256)
const fixture = JSON.parse(fixtureText)
const modules = {
  ordinary: ['query-ordinary-select-rebuild', 'rebuildOrdinarySelectConfig'],
  single: ['query-single-select-rebuild', 'rebuildSingleSelectConfig'],
  default: ['query-single-select-default-copy', 'copySingleSelectDefaultConfig'],
  carrier: ['query-single-select-carrier', 'prepareQuerySingleSelectCarrier'],
  target: ['query-single-select-target-rebuild', 'rebuildSingleSelectTarget']
}
const functions = {}
const sources = []
for (const [name, [file, entry]] of Object.entries(modules)) {
  const source = path.join(frontend, 'src/custom-component/filter-copy', file + '.ts')
  const bundle = await build({
    entryPoints: [source],
    bundle: true,
    write: false,
    platform: 'node',
    format: 'esm'
  })
  functions[name] = (
    await import(
      'data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64')
    )
  )[entry]
  sources.push({ path: path.relative(repo, source), sha256: sha(await readFile(source)) })
}
function objects(value, set = new Set()) {
  if (value && typeof value === 'object' && !set.has(value)) {
    set.add(value)
    for (const child of Object.values(value)) objects(child, set)
  }
  return set
}
function prototypeCheck(value) {
  if (!value || typeof value !== 'object') return
  assert.equal(
    Object.getPrototypeOf(value),
    Array.isArray(value) ? Array.prototype : Object.prototype
  )
  for (const child of Object.values(value)) prototypeCheck(child)
}
function canonical(value) {
  if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']'
  if (value && typeof value === 'object')
    return (
      '{' +
      Object.keys(value)
        .sort()
        .map(key => JSON.stringify(key) + ':' + canonical(value[key]))
        .join(',') +
      '}'
    )
  return JSON.stringify(value)
}
function deepFreezeData(value, seen = new Set()) {
  if (!value || typeof value !== 'object' || seen.has(value)) return
  seen.add(value)
  for (const descriptor of Object.values(Object.getOwnPropertyDescriptors(value)))
    if ('value' in descriptor) deepFreezeData(descriptor.value, seen)
  Object.freeze(value)
}
const results = []
for (const c of spec.cases) {
  const fx = fixture.fixtures.find(f => f.id === c.fixture_id)
  assert.ok(fx, 'MISSING_FIXTURE')
  assert.equal(sha(canonical(fx)), c.fixture_sha256, 'FIXTURE_DRIFT')
  const input = JSON.parse(JSON.stringify(fx.input))
  let getterCalls = 0
  for (const change of fx.representation) {
    const condition = input.source.propValue[0]
    switch (change.kind) {
      case 'getter':
        Object.defineProperty(condition, 'name', {
          enumerable: true,
          get() {
            getterCalls++
            return 'name'
          }
        })
        break
      case 'symbol':
        condition[Symbol('bad')] = 1
        break
      case 'sparse-array':
        input.source.cascade = new Array(1)
        break
      case 'undefined':
        condition.name = undefined
        break
      case 'cycle':
        condition.self = condition
        break
      case 'null-prototype':
        input.source.propValue[0] = Object.assign(Object.create(null), condition)
        break
      default:
        throw Error('UNKNOWN_REPRESENTATION')
    }
  }
  deepFreezeData(input)
  const wholeInputBefore = fx.representation.length === 0 ? JSON.stringify(input) : null
  const before = Object.getOwnPropertyDescriptors(input.source?.propValue[0] || input.propValue[0])
  let actual
  let thrown
  try {
    actual = functions[c.module](input)
  } catch (error) {
    thrown = { name: error.name, message: error.message }
  }
  let passed = false
  let mismatch
  try {
    assert.equal(thrown, undefined, 'UNEXPECTED_THROW')
    assert.deepEqual(actual, fx.expected)
    assert.deepEqual(
      Object.getOwnPropertyDescriptors(input.source?.propValue[0] || input.propValue[0]),
      before
    )
    assert.equal(getterCalls, 0)
    if (wholeInputBefore !== null)
      assert.equal(JSON.stringify(input), wholeInputBefore, 'INPUT_MUTATION')
    if (actual.ok) {
      const inputs = objects(input)
      const outputs = objects(actual.value)
      assert.equal(
        [...outputs].some(x => inputs.has(x)),
        false
      )
      prototypeCheck(actual.value)
      if (actual.value.design) {
        const design = objects(actual.value.design)
        assert.equal(
          [...objects(actual.value.runtime)].some(x => design.has(x)),
          false
        )
      }
    }
    passed = true
  } catch (error) {
    mismatch = error.message.split('\n')[0]
  }
  results.push({
    id: c.id,
    fixture_id: c.fixture_id,
    contract_verdict: 'valid',
    execution_verdict: 'ok',
    behavior: passed ? 'pass' : 'fail',
    fingerprint: passed
      ? null
      : thrown
      ? 'empty-reference-TypeError'
      : c.id.includes('STRUCT')
      ? 'object-key-order-rejected'
      : c.id.includes('carrier-source-__proto__')
      ? 'own-special-key-lost'
      : c.id.includes('EMPTY')
      ? 'empty-shape-rejection-order'
      : mismatch,
    thrown,
    actual: actual?.ok === false ? actual : actual?.ok === true ? { ok: true } : null
  })
}
const report = {
  schema_version: 'de_quality_s050_design_probe_v1',
  at: new Date().toISOString(),
  argv: [process.execPath, ...process.argv.slice(1)],
  node: process.version,
  spec_sha256: sha(specText),
  fixtures_sha256: sha(fixtureText),
  sources,
  total: results.length,
  passed: results.filter(r => r.behavior === 'pass').length,
  failed: results.filter(r => r.behavior === 'fail').length,
  results,
  claim_ceiling: '真实公开导出函数的最小设计核查，历史fixtures派生oracle；独立验收待后续',
  exit_policy: '合同有效且执行正常的语义反例使用非零退出，明细另记函数本身TypeError'
}

console.log(JSON.stringify(report))
process.exitCode = report.failed ? 1 : 0
