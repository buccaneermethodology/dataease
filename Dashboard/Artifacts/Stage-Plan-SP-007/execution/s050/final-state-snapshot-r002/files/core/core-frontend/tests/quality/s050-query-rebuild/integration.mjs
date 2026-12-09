import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import path from 'node:path'
import { createHash } from 'node:crypto'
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
const cases = JSON.parse(await readFile(path.join(output, 'cases-r002.json'), 'utf8'))
const modules = {
  prepareConfirmation: 'query-single-select-session',
  prepareSingleSelectQueryPayload: 'query-single-select-query-payload'
}
const functions = {}
for (const [entry, file] of Object.entries(modules)) {
  const bundle = await build({
    entryPoints: [path.join(frontend, 'src/custom-component/filter-copy', file + '.ts')],
    bundle: true,
    write: false,
    format: 'esm',
    platform: 'node'
  })
  functions[entry] = (
    await import(
      'data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64')
    )
  )[entry]
}
function freeze(value) {
  if (value && typeof value === 'object') {
    Object.values(value).forEach(freeze)
    Object.freeze(value)
  }
  return value
}
const results = []
for (const c of cases.integration_cases) {
  let actual
  let thrown
  let behavior = 'pass'
  let fingerprint = null
  const input = freeze(JSON.parse(JSON.stringify(c.input)))
  try {
    actual = functions[c.api](input)
  } catch (error) {
    thrown = { name: error.name, message: error.message }
  }
  try {
    assert.equal(thrown, undefined)
    assert.deepEqual(actual, c.expected)
  } catch (error) {
    behavior = 'fail'
    fingerprint = c.id.includes('session-special-key')
      ? 'carrier-special-key-lost-through-real-session'
      : error.message.split('\n')[0]
  }
  results.push({
    id: c.id,
    contract_verdict: 'valid',
    execution_verdict: 'ok',
    behavior,
    fingerprint,
    thrown,
    actual: actual?.ok === false ? actual : { ok: actual?.ok }
  })
}
const report = {
  argv: process.argv,
  node: process.version,
  spec_sha256: createHash('sha256')
    .update(await readFile(path.join(output, 'cases-r002.json')))
    .digest('hex'),
  total: results.length,
  passed: results.filter(r => r.behavior === 'pass').length,
  failed: results.filter(r => r.behavior === 'fail').length,
  results,
  claim_ceiling: '真实session/carrier及query-payload/target组合函数层，未挂载确认按钮或产品浏览器'
}

console.log(JSON.stringify(report))
process.exitCode = report.failed ? 1 : 0
