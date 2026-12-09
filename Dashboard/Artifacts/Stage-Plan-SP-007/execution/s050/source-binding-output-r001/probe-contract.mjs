import assert from 'node:assert/strict'
import { readFile, writeFile, mkdir, copyFile, mkdtemp, rm, symlink } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { fileURLToPath, pathToFileURL } from 'node:url'
import path from 'node:path'

const root = process.cwd()
const output = path.dirname(fileURLToPath(import.meta.url))
const cases = JSON.parse(await readFile(path.join(output, '../source-binding-cases-r001.json'), 'utf8'))
const recordBytes = await readFile(path.join(output, 'prototype/s048-source-evolution-r001.json'))
const record = JSON.parse(recordBytes)
const sha = value => createHash('sha256').update(value).digest('hex')
assert.equal(sha(recordBytes), cases.record.sha256)
const oldBytes = await readFile(path.join(root, record.original_bytes.path))
const newBytes = await readFile(path.join(root, record.source_path))
const parent = { source: { path: record.source_path, sha256: record.old_sha256 }, readback: { path: record.parent_readback.path, sha256: record.parent_readback.sha256 } }
const temp = await mkdtemp(path.join(output, '.binding-contract-'))
const moduleRelative = 'core/core-frontend/tests/quality/s049-paste-reliability/s048-source-binding.mjs'
const recordRelative = path.posix.join(path.posix.dirname(moduleRelative), 's048-source-evolution-r001.json')
const pristine = new Map()
const results = []
let cleaned = false
try {
  for (const ref of [record.parent_readback, record.original_bytes, record.before_manifest, record.patch, ...record.authorization_refs]) pristine.set(ref.path, await readFile(path.join(root, ref.path)))
  pristine.set(moduleRelative, await readFile(path.join(output, 'prototype/s048-source-binding.mjs')))
  pristine.set(recordRelative, recordBytes)
  for (const [relative, bytes] of pristine) {
    await mkdir(path.dirname(path.join(temp, relative)), { recursive: true })
    await writeFile(path.join(temp, relative), bytes)
  }
  await mkdir(path.dirname(path.join(temp, record.source_path)), { recursive: true })
  const { resolveS048SourceBinding } = await import(pathToFileURL(path.join(temp, moduleRelative)))
  for (const item of cases.cases) {
    for (const [relative, bytes] of pristine) {
      await rm(path.join(temp, relative), { force: true })
      await writeFile(path.join(temp, relative), bytes)
    }
    await rm(path.join(temp, record.source_path), { force: true })
    await writeFile(path.join(temp, record.source_path), item.source_variant === 'old' ? oldBytes : newBytes)
    const original = structuredClone(parent)
    const mutation = item.mutation
    if (mutation) {
      let relative
      if (mutation.target === 'source') relative = record.source_path
      else if (mutation.target === 'record') relative = recordRelative
      else if (mutation.target === 'readback') relative = record.parent_readback.path
      else if (mutation.target.startsWith('authorization_refs.')) relative = record.authorization_refs[Number(mutation.target.split('.')[1])].path
      else if (mutation.target !== 'parent') relative = record[mutation.target].path
      const filename = relative && path.join(temp, relative)
      if (mutation.operation === 'delete') await rm(filename)
      else if (mutation.operation === 'append-newline') await writeFile(filename, Buffer.concat([await readFile(filename), Buffer.from('\n')]))
      else if (mutation.operation === 'replace') {
        const text = await readFile(filename, 'utf8')
        assert.equal(text.split(mutation.old).length, 2, 'MUTATION_ANCHOR_DRIFT')
        await writeFile(filename, text.replace(mutation.old, mutation.new))
      } else if (mutation.operation === 'json-set') {
        const value = mutation.target === 'parent' ? original : JSON.parse(await readFile(filename))
        const target = mutation.path.slice(0, -1).reduce((current, key) => current[key], value)
        target[mutation.path.at(-1)] = mutation.value
        if (mutation.target !== 'parent') await writeFile(filename, JSON.stringify(value))
      } else if (mutation.operation === 'symlink-same-bytes') {
        const bytes = await readFile(filename)
        const target = filename + '.same-bytes-target'
        await writeFile(target, bytes)
        await rm(filename)
        await symlink(target, filename)
      } else throw Error('UNKNOWN_MUTATION')
    }
    const parentBefore = JSON.stringify(original)
    let accepted
    let error
    try { accepted = await resolveS048SourceBinding(temp, original) } catch (caught) { error = caught }
    assert.equal(JSON.stringify(original), parentBefore, 'PARENT_MUTATION')
    if (item.expected.accepted) {
      assert.equal(error, undefined, item.id)
      assert.equal(accepted.source.sha256, item.expected.source_sha256)
      assert.equal(accepted.identity.version, item.expected.version)
      if (item.expected.exact_one_line) assert.equal(accepted.identity.exact_one_line, true)
      for (const ref of accepted.source_refs) assert.equal(sha(await readFile(path.join(temp, ref.path))), ref.sha256)
    } else {
      assert.ok(error, item.id + ':MISSING_REJECTION')
      assert.ok(error.message.includes(item.expected.error_prefix + item.expected.error_detail), error.message)
    }
    results.push({ id: item.id, contract_verdict: 'valid', execution_verdict: 'ok', behavior_verdict: 'pass', actual: accepted ? { accepted: true, identity: accepted.identity } : { accepted: false, error_name: error.name, fingerprint: error.message } })
  }
} finally {
  await rm(temp, { recursive: true, force: true })
  cleaned = true
}
const report = { argv: process.argv, node: process.version, cases_sha256: sha(await readFile(path.join(output, '../source-binding-cases-r001.json'))), executed: results.length, passed: results.length, results, cleanup: { temp_removed: cleaned } }
await writeFile(path.join(output, 'contract-result.json'), JSON.stringify(report, null, 2) + '\n')
console.log(JSON.stringify({ executed: report.executed, passed: report.passed, temp_removed: cleaned }))
