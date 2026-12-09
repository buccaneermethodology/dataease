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
const root = repoRoot
const frontend = path.join(root, 'core/core-frontend')
const output = frozenRoot
const { build } = await import(
  pathToFileURL(path.join(frontend, 'node_modules/esbuild/lib/main.js'))
)
const cases = JSON.parse(await readFile(path.join(output, 'cases-r002.json'), 'utf8'))
const fixtureText = await readFile(
  path.join(output, 'design-output-r002/fixtures-compatibility-r002.json'),
  'utf8'
)
const sha = value => createHash('sha256').update(value).digest('hex')
assert.equal(sha(fixtureText), cases.compatibility_fixture_digest.sha256)
const fixtures = JSON.parse(fixtureText).fixtures
const originalFixtures = JSON.parse(
  await readFile(path.join(output, 'design-output-r001/fixtures-r001.json'), 'utf8')
).fixtures
const modules = {
  ordinary: ['query-ordinary-select-rebuild', 'rebuildOrdinarySelectConfig'],
  single: ['query-single-select-rebuild', 'rebuildSingleSelectConfig'],
  default: ['query-single-select-default-copy', 'copySingleSelectDefaultConfig'],
  carrier: ['query-single-select-carrier', 'prepareQuerySingleSelectCarrier'],
  target: ['query-single-select-target-rebuild', 'rebuildSingleSelectTarget']
}
const functions = {}
const mutants = {}
const sources = []
const load = async (source, entry, contents) => {
  const options =
    contents === undefined
      ? { entryPoints: [source] }
      : { stdin: { contents, loader: 'ts', resolveDir: path.dirname(source) } }
  const result = await build({
    ...options,
    bundle: true,
    write: false,
    format: 'esm',
    platform: 'node'
  })
  return (
    await import(
      'data:text/javascript;base64,' + Buffer.from(result.outputFiles[0].text).toString('base64')
    )
  )[entry]
}
for (const [module, [file, entry]] of Object.entries(modules)) {
  const source = path.join(frontend, 'src/custom-component/filter-copy', file + '.ts')
  const text = await readFile(source, 'utf8')
  functions[module] = await load(source, entry)
  sources.push({ path: path.relative(root, source), serialization: 'raw_bytes', sha256: sha(text) })
  if (['ordinary', 'single', 'default'].includes(module)) {
    const corePath = path.join(frontend, 'src/custom-component/filter-copy/query-select-rebuild.ts')
    const coreText = await readFile(corePath, 'utf8')
    const fieldStart = coreText.indexOf(
      '  for (const condition of sourceConditions)',
      coreText.indexOf('// Unknown or incomplete')
    )
    const fieldEnd = coreText.indexOf('  for (const chain of sourceNodes)', fieldStart)
    const shapeStart = coreText.indexOf(
      '  for (const condition of sourceConditions)',
      coreText.indexOf('// The supported slice')
    )
    const shapeEnd = coreText.indexOf('  for (const chain of sourceNodes)', shapeStart)
    assert.ok(fieldStart > 0 && shapeStart > fieldEnd, 'MUTATION_ANCHOR_DRIFT')
    const fieldLoop = coreText.slice(fieldStart, fieldEnd)
    const shapeLoop = coreText.slice(shapeStart, shapeEnd)
    const combined =
      fieldLoop.slice(0, fieldLoop.lastIndexOf('  }')) +
      shapeLoop.slice(shapeLoop.indexOf('{') + 1, shapeLoop.lastIndexOf('  }')) +
      '  }\n'
    const mutation =
      coreText.slice(0, fieldStart) +
      combined +
      coreText.slice(fieldEnd, shapeStart) +
      coreText.slice(shapeEnd)
    const mutantCore = await load(corePath, 'rebuildSelectConfig', mutation)
    mutants[module] = input => mutantCore(input, module)
  }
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
function applyRepresentation(input, representation) {
  for (const change of representation) {
    if (change.kind === 'null-prototype') {
      const parent = change.path.slice(0, -1).reduce((value, key) => value[key], input)
      const key = change.path.at(-1)
      parent[key] = Object.assign(Object.create(null), parent[key])
    } else if (change.kind === 'alias') {
      const value = change.from.reduce((current, key) => current[key], input)
      const parent = change.to.slice(0, -1).reduce((current, key) => current[key], input)
      parent[change.to.at(-1)] = value
    } else throw Error('UNKNOWN_COMPATIBILITY_REPRESENTATION')
  }
}
function freeze(value, seen = new Set()) {
  if (!value || typeof value !== 'object' || seen.has(value)) return
  seen.add(value)
  for (const descriptor of Object.values(Object.getOwnPropertyDescriptors(value)))
    if ('value' in descriptor) freeze(descriptor.value, seen)
  Object.freeze(value)
}
function collect(value, result = new Set()) {
  if (!value || typeof value !== 'object' || result.has(value)) return result
  result.add(value)
  Object.values(value).forEach(child => collect(child, result))
  return result
}
const invoke = (fn, input) => {
  try {
    return { result: fn(input) }
  } catch (error) {
    return { thrown: { name: error.name, message: error.message } }
  }
}
const results = []
const killed = []
for (const item of cases.compatibility_cases) {
  const fixture = fixtures.find(value => value.id === item.fixture_id)
  assert.ok(fixture, 'FIXTURE_MISSING')
  assert.equal(sha(canonical(fixture)), item.fixture_sha256)
  const input = JSON.parse(JSON.stringify(fixture.input))
  applyRepresentation(input, fixture.representation)
  freeze(input)
  const before = JSON.stringify(input)
  const actual = invoke(functions[item.module], input)
  assert.deepEqual(actual, { result: fixture.expected }, item.id)
  assert.equal(JSON.stringify(input), before, 'INPUT_MUTATION')
  if (actual.result.ok) {
    if (item.id.endsWith('-whole-empty'))
      assert.notEqual(
        actual.result.value.propValue,
        actual.result.value.cascade,
        'EMPTY_OUTPUT_ARRAYS_SHARE'
      )
    if (item.id === 'S050-COMPAT-default-shared-reference')
      assert.notEqual(
        actual.result.value.propValue[0].mapValue,
        actual.result.value.propValue[0].defaultMapValue,
        'OUTPUT_ALIAS_PRESERVED'
      )
    const inputs = collect(input)
    const outputs = collect(actual.result.value)
    assert.equal(
      [...outputs].some(value => inputs.has(value)),
      false,
      'SHARED_OUTPUT'
    )
    if (actual.result.value.design) {
      const design = collect(actual.result.value.design)
      assert.equal(
        [...collect(actual.result.value.runtime)].some(value => design.has(value)),
        false,
        'SHARED_CARRIERS'
      )
    }
  }
  let mutated
  if (mutants[item.module]) {
    mutated = invoke(mutants[item.module], input)
    if (JSON.stringify(mutated) !== JSON.stringify(actual)) {
      assert.deepEqual(
        actual,
        { result: { ok: false, reason: 'UNSUPPORTED_FIELD' } },
        'CONTROL_ORIGINAL_FINGERPRINT'
      )
      assert.deepEqual(
        mutated,
        { result: { ok: false, reason: 'UNSUPPORTED_SHAPE' } },
        'CONTROL_MUTANT_FINGERPRINT'
      )
      killed.push(item.id)
    }
  }
  results.push({
    id: item.id,
    contract_verdict: 'valid',
    execution_verdict: 'ok',
    behavior: 'pass',
    actual,
    mutated
  })
}
for (const module of ['ordinary', 'single', 'default'])
  assert.ok(
    killed.includes('S050-COMPAT-' + module + '-condition-shape--condition-field'),
    'CROSS_ARRAY_MUTATION_NOT_REJECTED'
  )
const report = {
  argv: process.argv,
  node: process.version,
  cases_sha256: sha(await readFile(path.join(output, 'cases-r002.json'))),
  sources,
  count: results.length,
  pass: results.length,
  mutant_rejected_ids: killed,
  results
}

console.log(JSON.stringify(report))
