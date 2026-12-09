import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { executeEntry } from '../../../../../../core/core-frontend/tests/quality/run.mjs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const output = path.dirname(fileURLToPath(import.meta.url))
const repo = path.resolve(output, '../../../../../..')
const frontend = path.join(repo, 'core/core-frontend')
const inventory = JSON.parse(await readFile(path.join(frontend, 'tests/quality/inventory-r001.json'), 'utf8'))
const entry = inventory.entries[0]
assert.equal(entry.path, 'tests/c2-refresh-disposal/check.mjs')
const startedAt = new Date().toISOString()
const started = performance.now()
const result = executeEntry(entry, frontend)
const elapsedSeconds = (performance.now() - started) / 1000
await writeFile(path.join(output, 'logs/after-default.stdout'), result.stdout)
await writeFile(path.join(output, 'logs/after-default.stderr'), result.stderr)
assert.deepEqual(result.execution_limits, { timeout_ms: 120000, max_buffer_bytes: 16777216 })
assert.equal(result.error, null)
assert.equal(result.signal, null)
assert.equal(result.exit, 1)
const report = JSON.parse(result.stdout)
assert.equal(report.mapping_count, 50)
assert.equal(report.trace_count, 86)
assert.equal(report.contract_version, 's049-v1')
assert.equal(report.original_case_count, 50)
assert.equal(report.current_trace_count, 86)
assert.equal(report.historical_binding, null)
assert.equal(report.results.filter(row => row.execution_verdict === 'ok').length, 86)
assert.equal(report.results.filter(row => row.behavior_verdict === 'pass').length, 32)
assert.equal(report.results.filter(row => row.behavior_verdict === 'fail').length, 54)
const observation = {
  argv: result.argv,
  cwd: frontend,
  started_at: startedAt,
  elapsed_seconds: elapsedSeconds,
  execution_limits: result.execution_limits,
  exit: result.exit,
  error: result.error,
  error_code: result.error_code,
  signal: result.signal,
  stdout_bytes: Buffer.byteLength(result.stdout),
  stderr_bytes: Buffer.byteLength(result.stderr),
  stdout_sha256: createHash('sha256').update(result.stdout).digest('hex'),
  full_json_parse: true,
  mapping_count: report.mapping_count,
  trace_count: report.trace_count,
  execution_ok: 86,
  behavior_pass: 32,
  behavior_fail: 54,
  contract_version: report.contract_version
}
await writeFile(path.join(output, 'after-default-capture.json'), JSON.stringify(observation, null, 2) + '\n')
console.log(JSON.stringify(observation))
