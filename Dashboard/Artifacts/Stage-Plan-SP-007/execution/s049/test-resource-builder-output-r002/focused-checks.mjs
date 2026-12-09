import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { pathToFileURL, fileURLToPath } from 'node:url'
import { spawnSync } from 'node:child_process'
import path from 'node:path'
const root = fileURLToPath(new URL('../../../../../../', import.meta.url))
const base = path.join(root, 'core/core-frontend/tests/quality/s049-paste-reliability')
const { runNegativeProbe } = await import(pathToFileURL(path.join(base, 'check-harness.mjs')))
const { sha } = await import(pathToFileURL(path.join(base, 'registry.mjs')))
const names = ['resource-harness.mjs', 'resource-traces.mjs', 'c2-current.mjs']
const sources = await Promise.all(names.map(async name => ({ path: path.relative(root, path.join(base, name)), sha256: sha(await readFile(path.join(base, name))) })))
const controls = []
for (const variant of ['load', 'mount', 'cleanup', 'assertion', 'report', 'unknown-import', 'trace-omission', 'trace-duplicate']) {
  const child = await runNegativeProbe(variant)
  assert.notEqual(child.exit, 0, 'NEGATIVE_ACCEPTED:' + variant)
  assert.ok(child.report.error, 'NEGATIVE_ERROR_NOT_RETAINED:' + variant)
  assert.equal(child.report.cleanup.temp_removed, true)
  assert.equal(child.report.cleanup.descriptors_restored, true)
  assert.equal(child.report.cleanup.registered, child.report.cleanup.unmount_attempts)
  controls.push({ variant, verdict: 'pass', ...child })
}
const checks = []
for (const name of names) {
  const syntax = spawnSync(process.execPath, ['--check', path.join(base, name)], { cwd: root, encoding: 'utf8' })
  assert.equal(syntax.status, 0, syntax.stderr)
  checks.push({ argv: ['node', '--check', path.relative(root, path.join(base, name))], exit: syntax.status, stdout: syntax.stdout, stderr: syntax.stderr })
}
const lintArgv = names.map(name => 'tests/quality/s049-paste-reliability/' + name)
const lint = spawnSync(path.join(root, 'core/core-frontend/node_modules/.bin/eslint'), lintArgv, { cwd: path.join(root, 'core/core-frontend'), encoding: 'utf8' })
assert.equal(lint.status, 0, lint.stdout + lint.stderr)
checks.push({ argv: ['./node_modules/.bin/eslint', ...lintArgv], cwd: 'core/core-frontend', exit: lint.status, stdout: lint.stdout, stderr: lint.stderr })
for (const source of sources) assert.equal(sha(await readFile(path.join(root, source.path))), source.sha256, 'CHECK_SOURCE_DRIFT')
await writeFile(new URL('./focused-checks-r001.json', import.meta.url), JSON.stringify({ schema_version: 's049_resource_checks_r005_v1', candidate_sources: sources, controls, checks, source_stable: true }, null, 2) + '\n')
console.log(JSON.stringify({ controls: controls.length, checks: checks.length, all_pass: true }))
