import assert from 'node:assert/strict'
import { readFile, writeFile, mkdir, mkdtemp, rm, symlink, realpath } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { fileURLToPath, pathToFileURL } from 'node:url'
import path from 'node:path'

import { tmpdir } from 'node:os'

export async function runS048SourceBindingControls(root) {
  const casesBytes = await readFile(
    path.join(
      root,
      'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s050/source-binding-cases-r001.json'
    ),
    'utf8'
  )
  assert.equal(
    createHash('sha256').update(casesBytes).digest('hex'),
    '6cefafd4b1e66b549e6e97eb1a294446f754f685c19f2308a35411367fc1a87d',
    'FROZEN_BINDING_CASE_DRIFT'
  )
  const cases = JSON.parse(casesBytes)
  const recordBytes = await readFile(
    fileURLToPath(new URL('./s048-source-evolution-r001.json', import.meta.url))
  )
  const record = JSON.parse(recordBytes)
  const sha = value => createHash('sha256').update(value).digest('hex')
  assert.equal(sha(recordBytes), cases.record.sha256)
  const oldBytes = await readFile(path.join(root, record.original_bytes.path))
  const anchor = Buffer.from(record.change.anchor_line)
  const position = oldBytes.indexOf(anchor)
  assert.ok(position >= 0 && oldBytes.indexOf(anchor, position + 1) === -1, 'FROZEN_NEW_ANCHOR')
  const newBytes = Buffer.concat([
    oldBytes.subarray(0, position + anchor.length),
    Buffer.from(record.change.insert_line),
    oldBytes.subarray(position + anchor.length)
  ])
  assert.equal(sha(newBytes), record.new_sha256, 'FROZEN_NEW_BYTES')
  const parent = {
    source: { path: record.source_path, sha256: record.old_sha256 },
    readback: { path: record.parent_readback.path, sha256: record.parent_readback.sha256 }
  }
  const moduleRelative =
    'core/core-frontend/tests/quality/s049-paste-reliability/s048-source-binding.mjs'
  const recordRelative = path.posix.join(
    path.posix.dirname(moduleRelative),
    's048-source-evolution-r001.json'
  )
  const pristine = new Map()
  const results = []
  const persistentFiles = [
    fileURLToPath(import.meta.url),
    fileURLToPath(new URL('./s048-source-binding.mjs', import.meta.url)),
    fileURLToPath(new URL('./s048-source-evolution-r001.json', import.meta.url)),
    path.join(
      root,
      'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s050/source-binding-cases-r001.json'
    ),
    ...[
      record.parent_readback,
      record.original_bytes,
      record.before_manifest,
      record.patch,
      ...record.authorization_refs
    ].map(ref => path.join(root, ref.path))
  ]
  const sourceRefs = []
  for (const filename of new Set(persistentFiles))
    sourceRefs.push({ path: path.relative(root, filename), sha256: sha(await readFile(filename)) })
  const testedHelper = sourceRefs.find(ref => ref.path.endsWith('/s048-source-binding.mjs'))
  const rawTemp = await mkdtemp(path.join(tmpdir(), 's049-source-binding-controls-'))
  let temp = rawTemp
  let currentCase
  let currentInputSha
  let failure
  let cleaned = false
  try {
    temp = await realpath(rawTemp)
    for (const ref of [
      record.parent_readback,
      record.original_bytes,
      record.before_manifest,
      record.patch,
      ...record.authorization_refs
    ])
      pristine.set(ref.path, await readFile(path.join(root, ref.path)))
    pristine.set(
      moduleRelative,
      await readFile(fileURLToPath(new URL('./s048-source-binding.mjs', import.meta.url)))
    )
    pristine.set(recordRelative, recordBytes)
    for (const [relative, bytes] of pristine) {
      await mkdir(path.dirname(path.join(temp, relative)), { recursive: true })
      await writeFile(path.join(temp, relative), bytes)
    }
    await mkdir(path.dirname(path.join(temp, record.source_path)), { recursive: true })
    const { resolveS048SourceBinding } = await import(
      pathToFileURL(path.join(temp, moduleRelative))
    )
    for (const item of cases.cases) {
      currentCase = item.id
      for (const [relative, bytes] of pristine) {
        await rm(path.join(temp, relative), { force: true })
        await writeFile(path.join(temp, relative), bytes)
      }
      await rm(path.join(temp, record.source_path), { force: true })
      await writeFile(
        path.join(temp, record.source_path),
        item.source_variant === 'old' ? oldBytes : newBytes
      )
      const original = structuredClone(parent)
      const mutation = item.mutation
      if (mutation) {
        let relative
        if (mutation.target === 'source') relative = record.source_path
        else if (mutation.target === 'record') relative = recordRelative
        else if (mutation.target === 'readback') relative = record.parent_readback.path
        else if (mutation.target.startsWith('authorization_refs.'))
          relative = record.authorization_refs[Number(mutation.target.split('.')[1])].path
        else if (mutation.target !== 'parent') relative = record[mutation.target].path
        const filename = relative && path.join(temp, relative)
        if (mutation.operation === 'delete') await rm(filename)
        else if (mutation.operation === 'append-newline')
          await writeFile(filename, Buffer.concat([await readFile(filename), Buffer.from('\n')]))
        else if (mutation.operation === 'replace') {
          const text = await readFile(filename, 'utf8')
          assert.equal(text.split(mutation.old).length, 2, 'MUTATION_ANCHOR_DRIFT')
          await writeFile(filename, text.replace(mutation.old, mutation.new))
        } else if (mutation.operation === 'json-set') {
          const value =
            mutation.target === 'parent' ? original : JSON.parse(await readFile(filename))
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
      currentInputSha = sha(await readFile(path.join(temp, record.source_path)))
      const parentBefore = JSON.stringify(original)
      let accepted
      let error
      try {
        accepted = await resolveS048SourceBinding(temp, original)
      } catch (caught) {
        error = caught
      }
      assert.equal(JSON.stringify(original), parentBefore, 'PARENT_MUTATION')
      if (item.expected.accepted) {
        assert.equal(error, undefined, item.id)
        assert.equal(accepted.source.sha256, item.expected.source_sha256)
        assert.equal(accepted.identity.version, item.expected.version)
        if (item.expected.exact_one_line) assert.equal(accepted.identity.exact_one_line, true)
        for (const ref of accepted.source_refs)
          assert.equal(sha(await readFile(path.join(temp, ref.path))), ref.sha256)
      } else {
        assert.ok(error, item.id + ':MISSING_REJECTION')
        assert.ok(
          error.message.includes(item.expected.error_prefix + item.expected.error_detail),
          error.message
        )
      }
      results.push({
        id: item.id,
        input_sha256: currentInputSha,
        contract_verdict: 'valid',
        execution_verdict: 'ok',
        behavior_verdict: 'pass',
        actual: accepted
          ? { accepted: true, identity: accepted.identity }
          : { accepted: false, error_name: error.name, fingerprint: error.message }
      })
    }
  } catch (error) {
    failure = error
    results.push({
      id: currentCase,
      input_sha256: currentInputSha,
      contract_verdict: 'valid',
      execution_verdict: 'ok',
      behavior_verdict: 'fail',
      fingerprint: error.message
    })
  } finally {
    await rm(rawTemp, { recursive: true, force: true })
    cleaned = true
  }

  const report = {
    expected_count: 23,
    executed: results.length,
    passed: results.filter(row => row.behavior_verdict === 'pass').length,
    results,
    tested_helper: testedHelper,
    source_refs: sourceRefs,
    fixture_new_sha256: sha(newBytes),
    cleanup: { temp_removed: cleaned }
  }
  for (const ref of sourceRefs)
    assert.equal(
      sha(await readFile(path.join(root, ref.path))),
      ref.sha256,
      'CONTROL_PERSISTENT_SOURCE_DRIFT'
    )
  if (failure) {
    failure.observations = { s048_source_binding_controls: report }
    failure.qualityReport = report.cleanup
    failure.sourceRefs = sourceRefs
    throw failure
  }
  assert.equal(report.executed, 23, 'SOURCE_BINDING_CONTROL_OMISSION')
  assert.equal(report.passed, 23, 'SOURCE_BINDING_CONTROL_FAILED')
  return report
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../../..')
  try {
    console.log(JSON.stringify(await runS048SourceBindingControls(root)))
  } catch (error) {
    console.error(error)
    console.error(JSON.stringify(error.observations || {}))
    process.exitCode = 1
  }
}
