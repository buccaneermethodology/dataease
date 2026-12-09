import assert from 'node:assert/strict'
import { readFile, lstat, realpath } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const SOURCE_PATH = 'core/core-frontend/tests/quality/s048-lifecycle-save/check.mjs'
const OLD_SHA = '77f257b4767f11beef33c1918aa5e77c9095902c9c8e74a346751cca47757c09'
const NEW_SHA = 'e153448473e1be73efc0f5ed4a54f979f6ee88f8fdc5b2dc849cfd9b6e35dacc'
const READBACK_PATH =
  'Dashboard/Artifacts/Stage-Plan-SP-007/execution/s049/s048-final-count-readback-r001.json'
const READBACK_SHA = 'c48d10c81c1734a87d5e0351c3ab40e48f4b8fa6f7337435fb6be424a8c6e59a'
const RECORD_SHA = '2f99a7d1ff4efe971594d5298e5e7df4e8f492b2be425dcdfa71ec0e00e6bee1'
const sha = value => createHash('sha256').update(value).digest('hex')
const demand = (condition, detail) => assert.ok(condition, 'S048_SOURCE_DRIFT:' + detail)

async function readLocal(root, relative, detail) {
  demand(typeof relative === 'string' && !path.isAbsolute(relative), detail + '_PATH')
  demand(!relative.split(/[\\/]/).includes('..'), detail + '_PATH')
  const filename = path.resolve(root, relative)
  try {
    const stat = await lstat(filename)
    demand(stat.isFile() && !stat.isSymbolicLink(), detail + '_FILE')
    const canonicalRoot = await realpath(root)
    demand((await realpath(filename)).startsWith(canonicalRoot + path.sep), detail + '_ROOT')
    return await readFile(filename)
  } catch (error) {
    if (error.code === 'ENOENT') demand(false, detail + '_MISSING')
    throw error
  }
}

/** Resolves one fixed maintenance evolution while preserving the frozen parent object. */
export async function resolveS048SourceBinding(root, original) {
  demand(
    original.source.path === SOURCE_PATH && original.source.sha256 === OLD_SHA,
    'PARENT_SOURCE'
  )
  demand(
    original.readback.path === READBACK_PATH && original.readback.sha256 === READBACK_SHA,
    'PARENT_READBACK'
  )
  const parentBytes = await readLocal(root, READBACK_PATH, 'READBACK')
  demand(sha(parentBytes) === READBACK_SHA, 'READBACK_BYTES')
  const parent = JSON.parse(parentBytes)
  demand(parent.source.path === SOURCE_PATH && parent.source.sha256 === OLD_SHA, 'READBACK_SOURCE')
  const bytes = await readLocal(root, SOURCE_PATH, 'SOURCE')
  const actualSha = sha(bytes)
  const actualSource = { path: SOURCE_PATH, sha256: actualSha }
  const parentRef = { path: READBACK_PATH, sha256: READBACK_SHA }
  if (actualSha === OLD_SHA) {
    return {
      source: actualSource,
      source_refs: [actualSource, parentRef],
      identity: {
        version: 's048-original',
        parent_source: original.source,
        executed_source: actualSource
      }
    }
  }
  demand(actualSha === NEW_SHA, 'UNKNOWN_BYTES')
  const recordPath = path
    .relative(root, fileURLToPath(new URL('./s048-source-evolution-r001.json', import.meta.url)))
    .split(path.sep)
    .join('/')
  const recordBytes = await readLocal(root, recordPath, 'EVOLUTION_RECORD')
  demand(sha(recordBytes) === RECORD_SHA, 'EVOLUTION_RECORD_IDENTITY')
  const record = JSON.parse(recordBytes)
  demand(
    record.schema_version === 's049_s048_source_evolution_v1' &&
      record.source_path === SOURCE_PATH &&
      record.old_sha256 === OLD_SHA &&
      record.new_sha256 === NEW_SHA,
    'EVOLUTION_BINDING'
  )
  const refs = [actualSource, parentRef, { path: recordPath, sha256: RECORD_SHA }]
  for (const ref of [
    record.original_bytes,
    record.before_manifest,
    record.patch,
    ...record.authorization_refs
  ]) {
    demand(ref.serialization === 'raw_bytes', 'REF_SERIALIZATION')
    const refBytes = await readLocal(root, ref.path, 'EVOLUTION_REF')
    demand(sha(refBytes) === ref.sha256, 'EVOLUTION_REF_BYTES')
    refs.push({ path: ref.path, sha256: ref.sha256 })
  }
  const originalBytes = await readLocal(root, record.original_bytes.path, 'ORIGINAL')
  demand(sha(originalBytes) === OLD_SHA, 'ORIGINAL_BYTES')
  const anchor = Buffer.from(record.change.anchor_line)
  const insertion = Buffer.from(record.change.insert_line)
  const position = originalBytes.indexOf(anchor)
  demand(position >= 0 && originalBytes.indexOf(anchor, position + 1) === -1, 'INSERT_ANCHOR')
  demand(record.change.insertions === 1 && record.change.deletions === 0, 'INSERT_COUNT')
  const expectedNew = Buffer.concat([
    originalBytes.subarray(0, position + anchor.length),
    insertion,
    originalBytes.subarray(position + anchor.length)
  ])
  demand(sha(expectedNew) === NEW_SHA && bytes.equals(expectedNew), 'EXACT_ONE_LINE')
  return {
    source: actualSource,
    source_refs: refs,
    identity: {
      version: record.evolution_id,
      parent_source: original.source,
      executed_source: actualSource,
      record: { path: recordPath, sha256: RECORD_SHA },
      exact_one_line: true
    }
  }
}
