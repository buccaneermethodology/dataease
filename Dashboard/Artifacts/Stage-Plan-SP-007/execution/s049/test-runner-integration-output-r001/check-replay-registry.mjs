import assert from 'node:assert/strict'
import { readFile, lstat, readlink } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import path from 'node:path'

const tree = path.resolve(process.argv[2])
const entry = path.join(tree, 'core/core-frontend/tests/quality/s049-paste-reliability/registry.mjs')
const { loadRegistry, canonicalSha, root, sha } = await import(pathToFileURL(entry).href)
assert.equal(root, tree, 'REGISTRY_ROOT_OUTSIDE_REPLAY')
const registry = await loadRegistry()
const inputs = JSON.parse(await readFile(path.join(tree, 'core/core-frontend/tests/quality/replay-inputs-r001.json'), 'utf8'))
const group = inputs.s049_r005_inputs_r001
assert.equal(registry.cases.length, 89)
assert.equal(registry.traces.length, 733)
assert.equal(Object.keys(registry.materialized_fixtures).length, 51)
assert.equal(canonicalSha(registry.traces), group.materialized_registry_sha256)
assert.equal(canonicalSha(registry.materialized_fixtures), group.materialized_fixtures_sha256)
const observedInputs = []
for (const record of group.files) {
  const filename = path.join(tree, record.path)
  assert.equal((await lstat(filename)).isSymbolicLink(), false)
  const actual = sha(await readFile(filename))
  assert.equal(actual, record.sha256)
  observedInputs.push({ path: record.path, sha256: actual })
}
const s048 = registry.s048_regression
assert.equal(s048.case_count, 39)
assert.equal(s048.top_level_subtrace_count, 184)
assert.equal(s048.cases.length, 39)
assert.equal(s048.cases.reduce((total, row) => total + row.subtrace_count, 0), 184)
assert.equal(s048.cases.reduce((total, row) => total + row.labels.length, 0), 184)
assert.equal(sha(await readFile(path.join(tree, s048.source.path))), s048.source.sha256)
console.log(JSON.stringify({
  replay_root: root,
  cases: registry.cases.length,
  traces: registry.traces.length,
  fixtures: Object.keys(registry.materialized_fixtures).length,
  registry_sha256: canonicalSha(registry.traces),
  fixtures_sha256: canonicalSha(registry.materialized_fixtures),
  formal_traces_executed: 0,
  s048: { cases: s048.cases.length, top_level_subtraces: s048.top_level_subtrace_count, labels: 184, readback: s048.readback, source: s048.source },
  input_files: observedInputs,
  node_modules_link: await readlink(path.join(tree, 'core/core-frontend/node_modules'))
}, null, 2))
