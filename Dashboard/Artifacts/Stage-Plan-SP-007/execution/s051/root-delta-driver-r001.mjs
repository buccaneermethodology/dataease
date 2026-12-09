import assert from 'node:assert/strict'
import {readFile, writeFile, mkdir} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import path from 'node:path'
import {pathToFileURL} from 'node:url'
const [repo, outputRelative, candidateRelative] = process.argv.slice(2)
assert.ok(path.isAbsolute(repo) && outputRelative && candidateRelative, 'ARGS_REPO_OUTPUT_CANDIDATE_REQUIRED')
const frontend = path.join(repo, 'core/core-frontend')
const output = path.join(repo, outputRelative)
const parent = path.join(repo, 'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s051/root-regression-r001')
const sha = bytes => createHash('sha256').update(bytes).digest('hex')
const reference = async filename => ({path:path.relative(repo, filename), sha256:sha(await readFile(filename))})
const json = async filename => JSON.parse(await readFile(filename, 'utf8'))
const prior = await json(path.join(parent, 'logs/results.json'))
const priorReadback = await json(path.join(parent, 'root-readback-r001.json'))
assert.equal(priorReadback.process_exit, 0)
assert.equal(prior.passed, 58)
assert.equal(process.version, prior.node, 'NODE_VERSION_DRIFT')
assert.equal(priorReadback.S049.passed, 733)
const reusePath = 'tests/quality/s049-paste-reliability/check.mjs'
const {executeEntry} = await import(pathToFileURL(path.join(frontend, 'tests/quality/run.mjs')))
const {selectCurrentEntries} = await import(pathToFileURL(path.join(frontend, 'tests/quality/check-runner.mjs')))
const entries = selectCurrentEntries(await json(path.join(frontend, 'tests/quality/inventory-r001.json')), 's051-v1')
assert.deepEqual(entries.map(entry => entry.path), prior.results.map(entry => entry.path), 'DEFAULT58_SELECTION_DRIFT')
const proof = async () => {
  const rows = []
  for (const source of priorReadback.actual_source_refs) {
    const actual = sha(await readFile(path.join(repo, source.path)))
    assert.equal(actual, source.sha256, 'S049_REUSE_SOURCE_DRIFT:' + source.path)
    rows.push({...source, actual_sha256:actual})
  }
  assert.equal(rows.length, 102)
  return rows
}
const beforeProof = await proof()
const candidate = await json(path.join(repo, candidateRelative))
const candidateCheck = async () => {
  for (const file of candidate.files)
    assert.equal(sha(await readFile(path.join(repo, file.path))), file.sha256, 'CANDIDATE_DRIFT:' + file.path)
}
await candidateCheck()
await mkdir(output, {recursive:false})
const startedAt = new Date().toISOString()
const results = []
for (const [index, entry] of entries.entries()) {
  const stem = String(index + 1).padStart(2, '0') + '-' + entry.path.replaceAll('/', '_')
  if (entry.path === reusePath) {
    const original = prior.results[index]
    assert.deepEqual(original.argv, entry.entry_command, 'S049_REUSE_ARGV_DRIFT')
    assert.equal(original.exit, 0)
    assert.equal(original.error, null)
    assert.equal(original.signal, null)
    assert.deepEqual(original.execution_limits, entry.execution_limits, 'S049_REUSE_LIMITS_DRIFT')
    const row = {...original, execution_mode:'reused_prior_execution', reused_from:await reference(path.join(parent, 'root-readback-r001.json'))}
    await writeFile(path.join(output, stem + '.reused.json'), JSON.stringify(row, null, 2) + '\n')
    results.push(row)
  } else {
    const result = executeEntry(entry, frontend)
    await writeFile(path.join(output, stem + '.stdout'), result.stdout)
    await writeFile(path.join(output, stem + '.stderr'), result.stderr)
    const {stdout, stderr, ...record} = result
    results.push({...record, execution_mode:'fresh_execution'})
  }
  console.log(JSON.stringify({index:index+1, path:entry.path, mode:results.at(-1).execution_mode, exit:results.at(-1).exit}))
}
const afterProof = await proof()
await candidateCheck()
const passed = results.filter(row => row.exit === 0 && !row.error && !row.signal).length
const report = {
  schema_version:'quality_delta_suite_result_v1',
  session_id:'DE-EXEC-S051',
  started_at:startedAt,
  ended_at:new Date().toISOString(),
  argv:process.argv,
  node:process.version,
  selected:results.length,
  fresh_executed:results.filter(row => row.execution_mode === 'fresh_execution').length,
  reused:results.filter(row => row.execution_mode === 'reused_prior_execution').length,
  passed,
  results,
  candidate:await reference(path.join(repo, candidateRelative)),
  reuse_proof:{before:beforeProof, after:afterProof, prior_readback:await reference(path.join(parent, 'root-readback-r001.json')), prior_log_index:await reference(path.join(parent, 'log-index-r001.json')), scope:'原733全部102实际读取来源/冻结身份/argv/限额保持；仅该单项复用，其余57本次重新执行'},
  claim_ceiling:'修复后当前58覆盖矩阵，57新执行与1同源复用分别披露；不宣称58全部本次执行或独立验收'
}
await writeFile(path.join(output, 'results.json'), JSON.stringify(report, null, 2) + '\n')
console.log(JSON.stringify({selected:report.selected, fresh_executed:report.fresh_executed, reused:report.reused, passed}))
process.exitCode = passed === 58 ? 0 : 1
